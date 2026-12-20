// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * The oscilloscope of the ElectroLab workspace: runs the transient analysis of the circuit, draws up to four probes
 * with cursors and lists their measurements.
 *
 * @module     filter_electrolab/ui/scope
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import Templates from 'core/templates';
import Notification from 'core/notification';
import {runTransient, validateOptions, signal, measure, valueAt} from '../engine/tran';
import {THREE_TYPES, threeProps} from '../engine/three';
import {isTransformer} from '../engine/parts-lazy';
import {formatSI} from './symbols-lazy';
import {drawPlot} from './plot-lazy';
import {t} from './strings-lazy';

export const DYNAMIC = ['CAPACITOR', 'INDUCTOR', 'WAVE_SOURCE', 'SWITCH_TIMED'];
const MAX_PROBES = 4;
const COLOURS = ['#0072b2', '#d55e00', '#009e73', '#cc79a7'];
const DASHES = [[], [7, 3], [2, 2], [9, 3, 2, 3]];
const GRID_X = 10;
const GRID_Y = 8;

/**
 * Does the circuit have parts that change with time?
 *
 * @param {object} circuit circuit
 * @returns {boolean}
 */
export function isDynamic(circuit) {
    return circuit.nodes.some((n) => DYNAMIC.includes(n.type) || n.type === 'THREE_PHASE_SOURCE');
}

/**
 * Signals a probe can show: the voltage across and the current through every part that has readings.
 *
 * @param {object} circuit circuit
 * @returns {{spec: string, label: string, unit: string}[]}
 */
export function probeOptions(circuit) {
    const out = [];
    circuit.nodes.filter((n) => !['GROUND', 'JUNCTION', 'NOTE', 'OHMMETER', 'LCR_METER'].includes(n.type)).forEach((n) => {
        const name = n.label || n.id;
        if (THREE_TYPES.includes(n.type)) {
            // Three-phase parts run as three expanded elements, one per phase (ids ID_a, ID_ra, ...).
            const tags = threeProps(n).delta === 1 ? ['ab', 'bc', 'ca'] : ['a', 'b', 'c'];
            tags.forEach((tag) => {
                if (n.type === 'THREE_PHASE_SOURCE') {
                    out.push({spec: 'v:' + n.id + '_' + tag, label: 'V(' + name + ' ' + tag + ')', unit: 'V'});
                }
                out.push({spec: 'i:' + n.id + '_' + (n.type === 'THREE_PHASE_SOURCE' ? '' : 'r') + tag,
                    label: 'I(' + name + ' ' + tag + ')', unit: 'A'});
            });
            return;
        }
        if (isTransformer(n)) {
            ['', ':s'].forEach((side) => {
                const winding = name + (side ? ' 2' : ' 1');
                out.push({spec: 'v:' + n.id + side, label: 'V(' + winding + ')', unit: 'V'});
                out.push({spec: 'i:' + n.id + side, label: 'I(' + winding + ')', unit: 'A'});
            });
            return;
        }
        out.push({spec: 'v:' + n.id, label: 'V(' + name + ')', unit: 'V'});
        if (n.type !== 'VOLTMETER' && n.type !== 'FREQ_COUNTER') {
            out.push({spec: 'i:' + n.id, label: 'I(' + name + ')', unit: 'A'});
        }
    });
    return out;
}

/**
 * Run settings of a circuit: the saved ones, completed with defaults and a sensible choice of probes.
 *
 * @param {object} circuit circuit
 * @returns {{tstop: number, dt: number, method: string, ic: string, probes: string[], vdiv: number, tdiv: number}}
 */
export function settingsOf(circuit) {
    const saved = (circuit.meta && circuit.meta.tran) || {};
    const defaults = {tstop: 0.005, dt: 5e-6, method: 'be', ic: 'zero', probes: [], vdiv: 0, tdiv: 0};
    const three = circuit.nodes.find((n) => n.type === 'THREE_PHASE_SOURCE');
    if (three) {
        // Two periods of the supply, 200 steps per period.
        const f = threeProps(three).frequency;
        Object.assign(defaults, {tstop: 2 / f, dt: 1 / (200 * f), method: 'trap'});
    }
    const settings = Object.assign(defaults, saved);
    const known = probeOptions(circuit).map((o) => o.spec);
    settings.probes = settings.probes.filter((s) => known.includes(s)).slice(0, MAX_PROBES);
    if (!settings.probes.length) {
        const pick = (types, kind) => circuit.nodes.filter((n) => types.includes(n.type)).map((n) => kind + ':' + n.id);
        settings.probes = [...pick(['WAVE_SOURCE'], 'v'), ...pick(['CAPACITOR'], 'v'), ...pick(['INDUCTOR'], 'i')]
            .slice(0, MAX_PROBES);
        const sources = circuit.nodes.filter((n) => n.type === 'THREE_PHASE_SOURCE').map((n) => 'v:' + n.id + '_');
        const three = known.filter((s) => /^v:[^:]+_(a|b|c|ab|bc|ca)$/.test(s) && sources.some((prefix) => s.startsWith(prefix)));
        if (three.length) {
            settings.probes = three.slice(0, MAX_PROBES);
        }
    }
    return settings;
}

/**
 * A round number at or above a value: 1, 2, 5 times a power of ten.
 *
 * @param {number} x positive value
 * @returns {number}
 */
function niceCeil(x) {
    const exp = Math.pow(10, Math.floor(Math.log10(x)));
    const m = x / exp;
    return ([1, 2, 5].find((step) => m <= step) || 10) * exp;
}

/**
 * Is a series monotone (within a small tolerance)? Rise time and time constant mean something only then.
 *
 * @param {number[]} y samples
 * @returns {boolean}
 */
export function isMonotone(y) {
    const span = Math.max(...y) - Math.min(...y);
    let up = false;
    let down = false;
    for (let k = 1; k < y.length; k++) {
        up = up || y[k] - y[k - 1] > span * 1e-3;
        down = down || y[k - 1] - y[k] > span * 1e-3;
    }
    return span > 0 && !(up && down);
}

export class Scope {
    /**
     * @param {Element} region element to fill
     * @param {object} options onSettings(tran) is called when the user changes a setting
     */
    constructor(region, options) {
        this.region = region;
        this.options = options;
        this.circuit = null;
        this.run = null;
        this.settings = null;
        this.signature = '';
        this.cursors = [null, null];
        this.token = 0;
        this.region.addEventListener('change', (e) => this.onChange(e));
        this.region.addEventListener('click', (e) => this.onClick(e));
        this.region.addEventListener('keydown', (e) => this.onKey(e));
    }

    /**
     * Show the scope for a circuit: simulate and draw. Hidden when the circuit has no time-dependent part.
     *
     * @param {object} circuit circuit
     * @returns {Promise<void>}
     */
    async update(circuit) {
        this.circuit = circuit;
        const dynamic = isDynamic(circuit);
        this.region.hidden = !dynamic;
        if (!dynamic) {
            this.run = null;
            return;
        }
        this.settings = settingsOf(circuit);
        this.error = validateOptions(this.settings);
        this.run = this.error ? null : runTransient(circuit, this.settings);
        const signature = JSON.stringify([probeOptions(circuit).map((o) => o.spec + o.label), this.settings.probes]);
        if (signature !== this.signature || !this.region.querySelector('[data-region="scope-plot"]')) {
            this.signature = signature;
            await this.renderFrame();
        }
        this.syncInputs();
        await this.renderMeasurements();
        this.draw();
    }

    /**
     * Render the controls and the plot frame.
     *
     * @returns {Promise<void>}
     */
    async renderFrame() {
        const s = this.settings;
        const options = probeOptions(this.circuit);
        const full = s.probes.length >= MAX_PROBES;
        const context = {
            probes: options.map((o) => {
                const index = s.probes.indexOf(o.spec);
                return {
                    spec: o.spec, label: o.label, checked: index >= 0, disabled: full && index < 0,
                    colour: index >= 0 ? COLOURS[index] : 'transparent', dash: index >= 0 ? DASHES[index].join(' ') : '',
                };
            }),
            methods: ['be', 'trap'].map((m) => ({value: m, label: t('scope_method_' + m), selected: s.method === m})),
            initials: ['zero', 'dc', 'explicit'].map((m) => ({value: m, label: t('scope_ic_' + m), selected: s.ic === m})),
            plotLabel: t('scope_plot_label'),
            xy: !!s.xy,
        };
        try {
            const {html, js} = await Templates.renderForPromise('filter_electrolab/scope', context);
            Templates.replaceNodeContents(this.region, html, js);
        } catch (e) {
            Notification.exception(e);
        }
    }

    /**
     * Put the current settings into the number inputs, without disturbing one that has the focus.
     */
    syncInputs() {
        const s = this.settings;
        const values = {
            tstop: s.tstop * 1e3, dt: s.dt * 1e6, vdiv: s.vdiv || '', tdiv: s.tdiv ? s.tdiv * 1e3 : '',
        };
        Object.keys(values).forEach((key) => {
            const input = this.region.querySelector(`[data-scope="${key}"]`);
            if (input && input !== document.activeElement) {
                input.value = values[key] === '' ? '' : Number(Number(values[key]).toPrecision(6));
            }
        });
        const error = this.region.querySelector('[data-region="scope-error"]');
        if (error) {
            let message = '';
            if (this.error) {
                message = t('scope_error_' + this.error);
            } else if (this.run && this.run.status !== 'ok') {
                message = t('scope_status_' + this.run.status);
            }
            error.textContent = message;
        }
    }

    /**
     * Render the table of measurements of the probes.
     *
     * @returns {Promise<void>}
     */
    async renderMeasurements() {
        const target = this.region.querySelector('[data-region="scope-measure"]');
        if (!target) {
            return;
        }
        const rows = [];
        if (this.run && this.run.status === 'ok') {
            this.traces().forEach((trace) => {
                const m = measure(this.run.t, trace.y);
                const f = (v) => formatSI(v, trace.unit);
                const monotone = isMonotone(trace.y);
                rows.push({
                    label: trace.label, min: f(m.min), max: f(m.max), pp: f(m.pp), mean: f(m.mean), rms: f(m.rms),
                    'final': f(m.final),
                    rise: monotone && m.riseTime !== null ? formatSI(m.riseTime, 's') : '',
                    tau: monotone && m.tau !== null ? formatSI(m.tau, 's') : '',
                });
            });
        }
        const token = ++this.token;
        try {
            const context = {rows, hasRows: rows.length > 0};
            const {html, js} = await Templates.renderForPromise('filter_electrolab/scope_measure', context);
            if (token === this.token) {
                Templates.replaceNodeContents(target, html, js);
            }
        } catch (e) {
            Notification.exception(e);
        }
    }

    /**
     * The probes that are switched on, with their samples.
     *
     * @returns {{spec: string, label: string, unit: string, y: number[], colour: string, dash: number[]}[]}
     */
    traces() {
        if (!this.run || this.run.status !== 'ok') {
            return [];
        }
        const options = probeOptions(this.circuit);
        const out = [];
        this.settings.probes.forEach((spec, index) => {
            const option = options.find((o) => o.spec === spec);
            const y = signal(this.run, spec);
            if (option && y) {
                out.push({...option, y, colour: COLOURS[index], dash: DASHES[index]});
            }
        });
        return out;
    }

    /**
     * Value range of the traces of one unit, widened to round numbers; null without traces.
     *
     * @param {object[]} traces traces
     * @param {string} unit V or A
     * @param {number} perDiv fixed value per division, or 0 for automatic
     * @returns {{lo: number, hi: number}|null}
     */
    range(traces, unit, perDiv) {
        const own = traces.filter((tr) => tr.unit === unit);
        if (!own.length) {
            return null;
        }
        if (perDiv > 0) {
            return {lo: -perDiv * GRID_Y / 2, hi: perDiv * GRID_Y / 2};
        }
        let lo = Math.min(0, ...own.map((tr) => Math.min(...tr.y)));
        let hi = Math.max(0, ...own.map((tr) => Math.max(...tr.y)));
        if (hi - lo < 1e-12) {
            hi = lo + 1;
        }
        const step = niceCeil((hi - lo) / GRID_Y);
        lo = Math.floor(lo / step) * step;
        hi = Math.max(Math.ceil(hi / step) * step, lo + step * GRID_Y);
        return {lo, hi};
    }

    /**
     * Draw the plot: grid, traces, cursors and axis labels.
     */
    draw() {
        const canvas = this.region.querySelector('canvas');
        if (!canvas || !this.run) {
            return;
        }
        const ratio = window.devicePixelRatio || 1;
        const width = canvas.clientWidth || 600;
        const height = 280;
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        const ctx = canvas.getContext('2d');
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        const css = getComputedStyle(canvas);
        const ink = css.color || '#212529';
        const box = {x: 62, y: 10, w: width - 62 - 62, h: height - 10 - 28};
        ctx.clearRect(0, 0, width, height);
        ctx.font = '11px sans-serif';
        const traces = this.traces();
        if (this.settings.xy && traces.length > 1) {
            this.drawXy(canvas, traces);
            return;
        }
        const tmax = this.settings.tdiv > 0 ? this.settings.tdiv * GRID_X : this.settings.tstop;
        this.plot = {box, tmax};
        ctx.strokeStyle = ink;
        ctx.globalAlpha = 0.18;
        ctx.lineWidth = 1;
        for (let i = 0; i <= GRID_X; i++) {
            ctx.beginPath();
            ctx.moveTo(box.x + box.w * i / GRID_X, box.y);
            ctx.lineTo(box.x + box.w * i / GRID_X, box.y + box.h);
            ctx.stroke();
        }
        for (let j = 0; j <= GRID_Y; j++) {
            ctx.beginPath();
            ctx.moveTo(box.x, box.y + box.h * j / GRID_Y);
            ctx.lineTo(box.x + box.w, box.y + box.h * j / GRID_Y);
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = ink;
        ctx.textAlign = 'center';
        for (let i = 0; i <= GRID_X; i += 2) {
            ctx.fillText(formatSI(tmax * i / GRID_X, 's'), box.x + box.w * i / GRID_X, box.y + box.h + 16);
        }
        const rv = this.range(traces, 'V', this.settings.vdiv);
        const ra = this.range(traces, 'A', 0);
        this.axis(ctx, box, rv, 'V', 'right');
        this.axis(ctx, box, ra, 'A', 'left');
        traces.forEach((trace) => {
            const r = trace.unit === 'V' ? rv : ra;
            this.trace(ctx, box, trace, r, tmax);
        });
        this.drawCursors(ctx, box, tmax, ink);
        canvas.setAttribute('aria-label', t('scope_plot_label'));
    }

    /**
     * XY mode: the first probe on the horizontal axis, the others (of the unit of the second) on the vertical one.
     *
     * @param {HTMLCanvasElement} canvas plot
     * @param {object[]} traces probes that are switched on
     */
    drawXy(canvas, traces) {
        const [first, ...others] = traces;
        const series = others.filter((tr) => tr.unit === others[0].unit)
            .map((tr) => ({x: first.y, y: tr.y, colour: tr.colour, dash: tr.dash}));
        this.plot = null;
        drawPlot(canvas, {series, xUnit: first.unit, yUnit: others[0].unit});
        canvas.setAttribute('aria-label', t('scope_xy_label', {x: first.label, y: others[0].label}));
    }

    /**
     * Draw the value labels of one axis.
     *
     * @param {CanvasRenderingContext2D} ctx context
     * @param {object} box plot rectangle
     * @param {{lo: number, hi: number}|null} range value range
     * @param {string} unit unit symbol
     * @param {string} side right (labels on the left of the plot) or left (labels on the right)
     */
    axis(ctx, box, range, unit, side) {
        if (!range) {
            return;
        }
        ctx.textAlign = side === 'right' ? 'right' : 'left';
        const x = side === 'right' ? box.x - 6 : box.x + box.w + 6;
        for (let j = 0; j <= GRID_Y; j += 2) {
            const value = range.hi - (range.hi - range.lo) * j / GRID_Y;
            ctx.fillText(formatSI(Math.abs(value) < 1e-12 ? 0 : value, unit), x, box.y + box.h * j / GRID_Y + 4);
        }
    }

    /**
     * Draw one trace.
     *
     * @param {CanvasRenderingContext2D} ctx context
     * @param {object} box plot rectangle
     * @param {object} trace trace with y, colour and dash
     * @param {{lo: number, hi: number}} range value range
     * @param {number} tmax time at the right edge
     */
    trace(ctx, box, trace, range, tmax) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(box.x, box.y, box.w, box.h);
        ctx.clip();
        ctx.strokeStyle = trace.colour;
        ctx.lineWidth = 2;
        ctx.setLineDash(trace.dash);
        ctx.beginPath();
        const times = this.run.t;
        times.forEach((time, k) => {
            const x = box.x + box.w * time / tmax;
            const y = box.y + box.h * (range.hi - trace.y[k]) / (range.hi - range.lo);
            if (k === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        });
        ctx.stroke();
        ctx.restore();
    }

    /**
     * Draw the two cursors.
     *
     * @param {CanvasRenderingContext2D} ctx context
     * @param {object} box plot rectangle
     * @param {number} tmax time at the right edge
     * @param {string} ink text colour
     */
    drawCursors(ctx, box, tmax, ink) {
        ctx.strokeStyle = ink;
        ctx.fillStyle = ink;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 3]);
        this.cursors.forEach((time, i) => {
            if (time === null || time > tmax) {
                return;
            }
            const x = box.x + box.w * time / tmax;
            ctx.beginPath();
            ctx.moveTo(x, box.y);
            ctx.lineTo(x, box.y + box.h);
            ctx.stroke();
            ctx.textAlign = 'center';
            ctx.fillText(i === 0 ? 'A' : 'B', x, box.y + 10);
        });
        ctx.setLineDash([]);
    }

    /**
     * Update the cursor readout under the plot.
     */
    renderCursors() {
        const target = this.region.querySelector('[data-region="scope-cursors"]');
        if (!target) {
            return;
        }
        target.textContent = '';
        const [a, b] = this.cursors;
        // The cursors measure along the time axis, which the XY mode does not have.
        if (this.settings.xy && this.traces().length > 1) {
            return;
        }
        if (a === null) {
            target.textContent = t('scope_hint');
            return;
        }
        const table = document.createElement('table');
        table.className = 'table table-sm electrolab-table';
        const head = table.createTHead().insertRow();
        const cells = [t('col_signal'), 'A (' + formatSI(a, 's') + ')'];
        if (b !== null) {
            cells.push('B (' + formatSI(b, 's') + ')', 'Δ (' + formatSI(Math.abs(b - a), 's') + ')');
        }
        cells.forEach((text) => {
            const th = document.createElement('th');
            th.scope = 'col';
            th.textContent = text;
            head.appendChild(th);
        });
        const body = table.createTBody();
        this.traces().forEach((trace) => {
            const row = body.insertRow();
            const va = valueAt(this.run.t, trace.y, a);
            row.insertCell().textContent = trace.label;
            row.insertCell().textContent = formatSI(va, trace.unit);
            if (b !== null) {
                const vb = valueAt(this.run.t, trace.y, b);
                row.insertCell().textContent = formatSI(vb, trace.unit);
                row.insertCell().textContent = formatSI(vb - va, trace.unit);
            }
        });
        target.appendChild(table);
        if (b !== null && b !== a) {
            const p = document.createElement('p');
            p.textContent = t('scope_frequency', formatSI(1 / Math.abs(b - a), 'Hz'));
            target.appendChild(p);
        }
    }

    /**
     * Clicks on the plot place the cursors: first A, then B, then start again.
     *
     * @param {MouseEvent} e event
     */
    onClick(e) {
        const canvas = e.target.closest('canvas');
        if (!canvas || !this.plot) {
            return;
        }
        const rect = canvas.getBoundingClientRect();
        const {box, tmax} = this.plot;
        const x = (e.clientX - rect.left) * (canvas.clientWidth / rect.width);
        const time = Math.max(0, Math.min(tmax, (x - box.x) / box.w * tmax));
        if (this.cursors[0] === null || this.cursors[1] !== null) {
            this.cursors = [time, null];
        } else {
            this.cursors[1] = time;
        }
        canvas.focus();
        this.draw();
        this.renderCursors();
    }

    /**
     * Arrow keys move the cursor placed last; Escape removes both.
     *
     * @param {KeyboardEvent} e event
     */
    onKey(e) {
        if (!e.target.closest('canvas') || !this.plot) {
            return;
        }
        const index = this.cursors[1] !== null ? 1 : 0;
        const tmax = this.plot.tmax;
        if (e.key === 'Escape') {
            this.cursors = [null, null];
        } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && this.cursors[0] !== null) {
            const step = tmax / (e.shiftKey ? 20 : 200) * (e.key === 'ArrowLeft' ? -1 : 1);
            this.cursors[index] = Math.max(0, Math.min(tmax, this.cursors[index] + step));
        } else {
            return;
        }
        e.preventDefault();
        this.draw();
        this.renderCursors();
    }

    /**
     * Changes of the settings and of the probe check boxes.
     *
     * @param {Event} e event
     */
    onChange(e) {
        const field = e.target.closest('[data-scope]');
        if (!field || !this.settings) {
            return;
        }
        const tran = JSON.parse(JSON.stringify(this.settings));
        const number = Number(field.value);
        const key = field.dataset.scope;
        if (key === 'probe') {
            const spec = field.dataset.spec;
            tran.probes = tran.probes.filter((s) => s !== spec);
            if (field.checked && tran.probes.length < MAX_PROBES) {
                tran.probes.push(spec);
            }
        } else if (key === 'xy') {
            tran.xy = field.checked;
        } else if (key === 'method' || key === 'ic') {
            tran[key] = field.value;
        } else if (key === 'tstop' || key === 'dt' || key === 'tdiv') {
            tran[key] = field.value === '' ? 0 : number * (key === 'dt' ? 1e-6 : 1e-3);
        } else if (key === 'vdiv') {
            tran.vdiv = field.value === '' ? 0 : number;
        }
        this.cursors = [null, null];
        this.options.onSettings(tran);
    }
}
