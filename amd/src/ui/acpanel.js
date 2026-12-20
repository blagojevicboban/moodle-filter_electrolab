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
 * The AC panel of the ElectroLab workspace: phasors, impedances and powers of a circuit at one frequency, the phasor
 * diagram, the power triangle and the Bode plot of a frequency sweep.
 *
 * @module     filter_electrolab/ui/acpanel
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import Templates from 'core/templates';
import Notification from 'core/notification';
import {analyzeAc, sweepAc, phasorOf, validateOptions, admittanceOf} from '../engine/ac';
import {propsOf} from '../engine/dc';
import {THREE_TYPES, threeProps} from '../engine/three';
import {isTransformer} from '../engine/parts-lazy';
import {formatSI} from './symbols-lazy';
import {t} from './strings-lazy';

const NONLINEAR = ['LED'];
const REACTIVE = ['CAPACITOR', 'INDUCTOR', 'TRANSFORMER', 'AUTOTRANSFORMER'];
const MAX_PHASORS = 4;
const COLOURS = ['#0072b2', '#d55e00', '#009e73', '#cc79a7'];
const OMEGA = 'Ω';

/**
 * Does the AC panel apply: a sine generator, a reactive part and no part that needs an operating point?
 *
 * @param {object} circuit circuit
 * @returns {boolean}
 */
export function isAc(circuit) {
    return (circuit.nodes.some((n) => n.type === 'WAVE_SOURCE' && propsOf(n).shape === 0) &&
        circuit.nodes.some((n) => REACTIVE.includes(n.type)) || circuit.nodes.some((n) => n.type === 'THREE_PHASE_SOURCE')) &&
        !circuit.nodes.some((n) => NONLINEAR.includes(n.type));
}

/**
 * Signals the panel can show: voltage across and current through every part, the secondary of a transformer.
 *
 * @param {object} circuit circuit
 * @returns {{spec: string, label: string, unit: string}[]}
 */
export function signalOptions(circuit) {
    const out = [];
    circuit.nodes.filter((n) => !['GROUND', 'JUNCTION', 'NOTE', 'OHMMETER'].includes(n.type)).forEach((n) => {
        const name = n.label || n.id;
        if (THREE_TYPES.includes(n.type)) {
            const add = (kind, tag, label, unit) => out.push({spec: kind + ':' + n.id + ':' + tag, label, unit});
            ['ab', 'bc', 'ca'].forEach((side) => add('v', side, 'V(' + name + ' ' + side + ')', 'V'));
            ['a', 'b', 'c'].forEach((tag) => add('v', tag, 'V(' + name + ' ' + tag + ' phase)', 'V'));
            ['a', 'b', 'c', 'n'].forEach((tag) => add('i', tag, 'I(' + name + ' ' + tag + ')', 'A'));
            return;
        }
        out.push({spec: 'v:' + n.id, label: 'V(' + name + ')', unit: 'V'});
        if (isTransformer(n)) {
            out.push({spec: 'v:' + n.id + ':s', label: 'V(' + name + ' sec)', unit: 'V'});
        }
        if (n.type !== 'VOLTMETER') {
            out.push({spec: 'i:' + n.id, label: 'I(' + name + ')', unit: 'A'});
            if (isTransformer(n)) {
                out.push({spec: 'i:' + n.id + ':s', label: 'I(' + name + ' sec)', unit: 'A'});
            }
        }
    });
    return out;
}

/**
 * Settings of a circuit: the saved ones completed with defaults.
 *
 * @param {object} circuit circuit
 * @returns {{frequency: number, rms: boolean, fstart: number, fstop: number, perDecade: number, out: string, phasors: string[]}}
 */
export function settingsOf(circuit) {
    const saved = (circuit.meta && circuit.meta.ac) || {};
    const source = circuit.nodes.find((n) => n.type === 'WAVE_SOURCE');
    const three = circuit.nodes.find((n) => n.type === 'THREE_PHASE_SOURCE');
    const known = signalOptions(circuit);
    let frequency = source ? propsOf(source).frequency : 1000;
    if (three) {
        frequency = threeProps(three).frequency;
    }
    const settings = Object.assign({
        frequency, rms: !!three, fstart: 10, fstop: 1e6, perDecade: 20, out: '',
        phasors: [],
    }, saved);
    const specs = known.map((o) => o.spec);
    settings.phasors = settings.phasors.filter((s) => specs.includes(s)).slice(0, MAX_PHASORS);
    if (!settings.phasors.length && three) {
        // The classic diagram: the three phase voltages and the current of phase a.
        settings.phasors = ['v:' + three.id + ':a', 'v:' + three.id + ':b', 'v:' + three.id + ':c', 'i:' + three.id + ':a'];
    }
    if (!settings.phasors.length) {
        settings.phasors = known.filter((o) => o.spec.startsWith('v:') && !o.spec.endsWith(':s')).map((o) => o.spec)
            .slice(0, MAX_PHASORS);
    }
    if (!specs.includes(settings.out)) {
        const part = circuit.nodes.find((n) => ['CAPACITOR', 'RESISTOR'].includes(n.type)) || circuit.nodes[0];
        settings.out = specs.includes('v:' + part.id) ? 'v:' + part.id : specs[0];
    }
    return settings;
}

/**
 * Format an angle in degrees.
 *
 * @param {number} deg angle
 * @returns {string}
 */
function formatDeg(deg) {
    return Number(deg.toFixed(1)) + '°';
}

/**
 * Format a complex impedance or admittance as a + jb and in polar form.
 *
 * @param {{re: number, im: number, mag: number, deg: number}} z complex value
 * @param {string} unit unit symbol
 * @returns {string}
 */
function formatComplex(z, unit) {
    const sign = z.im < 0 ? '−' : '+';
    const rect = formatSI(z.re, unit) + ' ' + sign + ' j' + formatSI(Math.abs(z.im), unit);
    return rect + ' = ' + formatSI(z.mag, unit) + ' ∠ ' + formatDeg(z.deg);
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
 * Prepare a canvas for drawing at the device pixel ratio.
 *
 * @param {HTMLCanvasElement} canvas canvas
 * @param {number} height css height
 * @returns {{ctx: CanvasRenderingContext2D, width: number, height: number, ink: string}}
 */
function prepareCanvas(canvas, height) {
    const ratio = window.devicePixelRatio || 1;
    const width = canvas.clientWidth || 400;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.font = '11px sans-serif';
    const ink = getComputedStyle(canvas).color || '#212529';
    return {ctx, width, height, ink};
}

export class AcPanel {
    /**
     * @param {Element} region element to fill
     * @param {object} options onSettings(ac) is called when the user changes a setting
     */
    constructor(region, options) {
        this.region = region;
        this.options = options;
        this.circuit = null;
        this.settings = null;
        this.point = null;
        this.sweep = null;
        this.signature = '';
        this.cursor = null;
        this.token = 0;
        this.region.addEventListener('change', (e) => this.onChange(e));
        this.region.addEventListener('click', (e) => this.onClick(e));
        this.region.addEventListener('keydown', (e) => this.onKey(e));
    }

    /**
     * Show the panel for a circuit: analyse and draw. Hidden when the AC analysis does not apply.
     *
     * @param {object} circuit circuit
     * @returns {Promise<void>}
     */
    async update(circuit) {
        this.circuit = circuit;
        const applies = isAc(circuit);
        this.region.hidden = !applies;
        if (!applies) {
            this.point = null;
            this.sweep = null;
            return;
        }
        const s = settingsOf(circuit);
        this.settings = s;
        this.error = validateOptions({frequency: s.frequency}) || validateOptions({type: 'sweep', ...s});
        this.point = this.error ? null : analyzeAc(circuit, {frequency: s.frequency});
        this.sweep = this.error ? null : sweepAc(circuit, {fstart: s.fstart, fstop: s.fstop, perDecade: s.perDecade, out: s.out});
        const signature = JSON.stringify([signalOptions(circuit).map((o) => o.spec + o.label), s.phasors, s.out, s.rms]);
        if (signature !== this.signature || !this.region.querySelector('[data-region="ac-bode"]')) {
            this.signature = signature;
            await this.renderFrame();
        }
        this.syncInputs();
        await this.renderTable();
        this.draw();
    }

    /**
     * Render the controls and the plot frames.
     *
     * @returns {Promise<void>}
     */
    async renderFrame() {
        const s = this.settings;
        const options = signalOptions(this.circuit);
        const full = s.phasors.length >= MAX_PHASORS;
        const context = {
            phasors: options.map((o) => {
                const index = s.phasors.indexOf(o.spec);
                return {
                    spec: o.spec, label: o.label, checked: index >= 0, disabled: full && index < 0,
                    colour: index >= 0 ? COLOURS[index] : 'transparent', dash: o.unit === 'A' ? '6 3' : '',
                };
            }),
            outputs: options.filter((o) => o.unit === 'V')
                .map((o) => ({value: o.spec, label: o.label, selected: o.spec === s.out})),
            units: [false, true].map((r) => ({
                value: r ? 'rms' : 'peak', label: t(r ? 'ac_rms' : 'ac_peak'), selected: s.rms === r,
            })),
            phasorLabel: t('ac_phasor_label'),
            bodeLabel: t('ac_bode_label'),
            triangleLabel: t('ac_triangle_label'),
        };
        try {
            const {html, js} = await Templates.renderForPromise('filter_electrolab/acpanel', context);
            Templates.replaceNodeContents(this.region, html, js);
        } catch (e) {
            Notification.exception(e);
        }
    }

    /**
     * Put the settings into the number inputs, without disturbing one that has the focus, and show errors.
     */
    syncInputs() {
        const s = this.settings;
        const values = {frequency: s.frequency, fstart: s.fstart, fstop: s.fstop};
        Object.keys(values).forEach((key) => {
            const input = this.region.querySelector(`[data-ac="${key}"]`);
            if (input && input !== document.activeElement) {
                input.value = Number(values[key].toPrecision(6));
            }
        });
        const error = this.region.querySelector('[data-region="ac-error"]');
        if (error) {
            let message = '';
            if (this.error) {
                message = t('ac_error_' + this.error);
            } else if (this.sweep && this.sweep.error) {
                message = t('ac_error_' + this.sweep.error);
            } else if (this.point && this.point.status !== 'ok') {
                message = this.point.error ? t('ac_error_' + this.point.error) : t('ac_status_' + this.point.status);
            } else if (this.point && this.point.saturated) {
                message = t('ac_opamp_saturated');
            }
            error.textContent = message;
        }
    }

    /**
     * Scale of the displayed voltages and currents: 1 for peak values, 1 / sqrt 2 for rms values.
     *
     * @returns {number}
     */
    scale() {
        return this.settings.rms ? Math.SQRT1_2 : 1;
    }

    /**
     * Render the table of phasors, impedances and powers.
     *
     * @returns {Promise<void>}
     */
    async renderTable() {
        const target = this.region.querySelector('[data-region="ac-table"]');
        if (!target) {
            return;
        }
        const rows = [];
        const k = this.scale();
        if (this.point && this.point.status === 'ok') {
            this.circuit.nodes.forEach((n) => {
                if (THREE_TYPES.includes(n.type)) {
                    rows.push(...this.threeRows(n, k));
                    return;
                }
                const v = this.point.voltages[n.id];
                const i = this.point.currents[n.id];
                if (!v || !i) {
                    return;
                }
                const z = this.point.impedances[n.id];
                const y = admittanceOf(z);
                const pw = this.point.powers[n.id];
                rows.push({
                    label: n.label || n.id,
                    voltage: formatSI(v.mag * k, 'V') + ' ∠ ' + formatDeg(v.deg),
                    current: formatSI(i.mag * k, 'A') + ' ∠ ' + formatDeg(i.deg),
                    impedance: z ? formatComplex(z, OMEGA) : '',
                    admittance: y ? formatComplex(y, 'S') : '',
                    p: formatSI(pw.p, 'W'), q: formatSI(pw.q, 'var'), s: formatSI(pw.s, 'VA'),
                    pf: pw.s > 1e-15 ? Number(pw.pf.toFixed(3)) + this.phaseWord(pw.q) : '',
                });
            });
        }
        const token = ++this.token;
        try {
            const context = {rows, hasRows: rows.length > 0};
            const {html, js} = await Templates.renderForPromise('filter_electrolab/acpanel_table', context);
            if (token === this.token) {
                Templates.replaceNodeContents(target, html, js);
            }
        } catch (e) {
            Notification.exception(e);
        }
    }

    /**
     * Table rows of a three-phase part: every phase (phase voltage, line current, phase power), the line voltages, the
     * neutral current and the total power.
     *
     * @param {object} n three-phase node
     * @param {number} k scale of the phasor magnitudes (1 for peak, 1 / sqrt 2 for RMS)
     * @returns {object[]} rows of the table
     */
    threeRows(n, k) {
        const name = n.label || n.id;
        const {voltages, currents, powers} = this.point;
        const phasor = (ph, unit) => (ph ? formatSI(ph.mag * k, unit) + ' ∠ ' + formatDeg(ph.deg) : '');
        const power = (pw) => ({
            p: formatSI(pw.p, 'W'), q: formatSI(pw.q, 'var'), s: formatSI(pw.s, 'VA'),
            pf: pw.s > 1e-15 ? Number(pw.pf.toFixed(3)) + this.phaseWord(pw.q) : '',
        });
        const blank = {voltage: '', current: '', impedance: '', admittance: '', p: '', q: '', s: '', pf: ''};
        const rows = [];
        ['a', 'b', 'c'].forEach((tag) => {
            const pw = powers[n.id + ':' + tag];
            rows.push(Object.assign({}, blank, {
                label: name + ' ' + tag, voltage: phasor(voltages[n.id + ':' + tag], 'V'),
                current: phasor(currents[n.id + ':' + tag], 'A'),
            }, pw ? power(pw) : {}));
        });
        ['ab', 'bc', 'ca'].forEach((side) => {
            rows.push(Object.assign({}, blank, {label: name + ' ' + side, voltage: phasor(voltages[n.id + ':' + side], 'V')}));
        });
        rows.push(Object.assign({}, blank, {label: name + ' ' + t('three_neutral'), current: phasor(currents[n.id + ':n'], 'A')}));
        const total = powers[n.id + ':total'];
        rows.push(Object.assign({}, blank, {label: name + ' ' + t('three_total')}, total ? power(total) : {}));
        return rows;
    }

    /**
     * The word that tells whether a load is inductive (current lags) or capacitive (current leads).
     *
     * @param {number} q reactive power
     * @returns {string} text with a leading space, or an empty string for a resistive load
     */
    phaseWord(q) {
        if (Math.abs(q) < 1e-12) {
            return '';
        }
        return ' ' + t(q > 0 ? 'ac_lagging' : 'ac_leading');
    }

    /**
     * Draw the three plots.
     */
    draw() {
        this.drawPhasors();
        this.drawTriangle();
        this.drawBode();
    }

    /**
     * The selected phasors with their colours.
     *
     * @returns {{label: string, unit: string, ph: object, colour: string}[]}
     */
    selectedPhasors() {
        if (!this.point || this.point.status !== 'ok') {
            return [];
        }
        const options = signalOptions(this.circuit);
        const out = [];
        this.settings.phasors.forEach((spec, index) => {
            const option = options.find((o) => o.spec === spec);
            const ph = phasorOf(this.point, spec);
            if (option && ph) {
                out.push({...option, ph, colour: COLOURS[index]});
            }
        });
        return out;
    }

    /**
     * Draw the phasor diagram: voltages and currents are scaled separately, currents are dashed.
     */
    drawPhasors() {
        const canvas = this.region.querySelector('[data-region="ac-phasors"]');
        if (!canvas) {
            return;
        }
        const {ctx, width, height, ink} = prepareCanvas(canvas, 300);
        const [cx, cy] = [width / 2, height / 2];
        const radius = Math.min(width, height) / 2 - 26;
        ctx.strokeStyle = ink;
        ctx.fillStyle = ink;
        ctx.globalAlpha = 0.2;
        ctx.lineWidth = 1;
        [0.5, 1].forEach((f) => {
            ctx.beginPath();
            ctx.arc(cx, cy, radius * f, 0, 2 * Math.PI);
            ctx.stroke();
        });
        ctx.beginPath();
        ctx.moveTo(cx - radius - 8, cy);
        ctx.lineTo(cx + radius + 8, cy);
        ctx.moveTo(cx, cy - radius - 8);
        ctx.lineTo(cx, cy + radius + 8);
        ctx.stroke();
        ctx.globalAlpha = 1;
        const list = this.selectedPhasors();
        const maxOf = (unit) => Math.max(1e-15, ...list.filter((p) => p.unit === unit).map((p) => p.ph.mag));
        const scale = {V: maxOf('V'), A: maxOf('A')};
        list.forEach((p) => {
            const len = radius * p.ph.mag / scale[p.unit];
            const ang = p.ph.deg * Math.PI / 180;
            const [x, y] = [cx + len * Math.cos(ang), cy - len * Math.sin(ang)];
            ctx.strokeStyle = p.colour;
            ctx.fillStyle = p.colour;
            ctx.lineWidth = 2.5;
            ctx.setLineDash(p.unit === 'A' ? [6, 3] : []);
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(x, y);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x - 10 * Math.cos(ang - 0.35), y + 10 * Math.sin(ang - 0.35));
            ctx.lineTo(x - 10 * Math.cos(ang + 0.35), y + 10 * Math.sin(ang + 0.35));
            ctx.closePath();
            ctx.fill();
            ctx.textAlign = Math.cos(ang) >= 0 ? 'left' : 'right';
            ctx.fillText(p.label, x + (Math.cos(ang) >= 0 ? 6 : -6), y + (Math.sin(ang) > 0 ? -4 : 12));
        });
        ctx.fillStyle = ink;
        ctx.textAlign = 'left';
        ctx.fillText('Re', cx + radius + 4, cy - 4);
        ctx.fillText('Im', cx + 4, cy - radius - 10);
        canvas.setAttribute('aria-label', t('ac_phasor_label'));
    }

    /**
     * Draw the power triangle of the first source: P along the real axis, Q up, S the hypotenuse.
     */
    drawTriangle() {
        const canvas = this.region.querySelector('[data-region="ac-triangle"]');
        if (!canvas) {
            return;
        }
        const {ctx, width, height, ink} = prepareCanvas(canvas, 180);
        const source = this.circuit.nodes.find((n) => n.type === 'WAVE_SOURCE' || n.type === 'THREE_PHASE_SOURCE');
        let key = source ? source.id : '';
        if (source && source.type === 'THREE_PHASE_SOURCE') {
            key += ':total';
        }
        const pw = this.point && this.point.status === 'ok' && source ? this.point.powers[key] : null;
        if (!pw || pw.s < 1e-15) {
            return;
        }
        const unit = Math.min((width - 90) / Math.max(Math.abs(pw.p), 1e-300), (height - 56) / Math.max(Math.abs(pw.q), 1e-300));
        const [x0, y0] = [40, pw.q >= 0 ? height - 28 : 28];
        const [x1, y1] = [x0 + Math.abs(pw.p) * unit, y0];
        const [x2, y2] = [x1, y0 - pw.q * unit];
        ctx.lineWidth = 2;
        ctx.strokeStyle = COLOURS[0];
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        ctx.strokeStyle = COLOURS[1];
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.strokeStyle = COLOURS[2];
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.fillStyle = ink;
        ctx.textAlign = 'center';
        ctx.fillText('P = ' + formatSI(pw.p, 'W'), (x0 + x1) / 2, y0 + (pw.q >= 0 ? 16 : -8));
        ctx.textAlign = 'left';
        ctx.fillText('Q = ' + formatSI(pw.q, 'var'), x1 + 6, (y1 + y2) / 2 + 4);
        ctx.textAlign = 'right';
        ctx.fillText('S = ' + formatSI(pw.s, 'VA'), (x0 + x2) / 2 - 4, (y0 + y2) / 2 - 4);
        ctx.textAlign = 'left';
        ctx.fillText('φ = ' + formatDeg(Math.atan2(pw.q, pw.p) * 180 / Math.PI) + ', cos φ = ' + Number(pw.pf.toFixed(3)), x0, 14);
        canvas.setAttribute('aria-label', t('ac_triangle_label'));
    }

    /**
     * Draw the Bode plot: gain in dB above and phase below, with the -3 dB frequencies and the cursor.
     */
    drawBode() {
        const canvas = this.region.querySelector('[data-region="ac-bode"]');
        const sw = this.sweep;
        if (!canvas || !sw || sw.status !== 'ok') {
            return;
        }
        const {ctx, width, ink} = prepareCanvas(canvas, 380);
        const box = {x: 62, w: width - 62 - 16, top: {y: 10, h: 160}, bottom: {y: 214, h: 130}};
        const f0 = Math.log10(sw.f[0]);
        const f1 = Math.log10(sw.f[sw.f.length - 1]);
        const xOf = (f) => box.x + box.w * (Math.log10(f) - f0) / (f1 - f0);
        this.plot = {box, f0, f1, xOf};
        const topDb = Math.ceil(Math.max(...sw.db) / 10) * 10 + (Math.max(...sw.db) % 10 === 0 ? 10 : 0);
        const lowDb = Math.max(Math.floor(Math.min(...sw.db) / 10) * 10, topDb - 80);
        const phLo = Math.floor(Math.min(...sw.phase, 0) / 45) * 45;
        const phHi = Math.max(Math.ceil(Math.max(...sw.phase, 0) / 45) * 45, phLo + 90);
        this.plotAxes(ctx, box.top, [lowDb, topDb], 10, 'dB', ink, f0, f1);
        this.plotAxes(ctx, box.bottom, [phLo, phHi], 45, '°', ink, f0, f1);
        ctx.fillStyle = ink;
        for (let e = Math.ceil(f0); e <= f1; e++) {
            ctx.textAlign = e === f1 ? 'right' : 'center';
            ctx.fillText(formatSI(Math.pow(10, e), 'Hz'), xOf(Math.pow(10, e)), box.bottom.y + box.bottom.h + 16);
        }
        const curve = (series, area, lo, hi, colour) => {
            ctx.save();
            ctx.beginPath();
            ctx.rect(box.x, area.y, box.w, area.h);
            ctx.clip();
            ctx.strokeStyle = colour;
            ctx.lineWidth = 2;
            ctx.beginPath();
            sw.f.forEach((f, k) => {
                const y = area.y + area.h * (hi - Math.max(lo - 5, Math.min(hi + 5, series[k]))) / (hi - lo);
                if (k === 0) {
                    ctx.moveTo(xOf(f), y);
                } else {
                    ctx.lineTo(xOf(f), y);
                }
            });
            ctx.stroke();
            ctx.restore();
        };
        curve(sw.db, box.top, lowDb, topDb, COLOURS[0]);
        curve(sw.phase, box.bottom, phLo, phHi, COLOURS[1]);
        ctx.setLineDash([5, 3]);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1;
        const level = sw.peak.db - 3.0103;
        const yLevel = box.top.y + box.top.h * (topDb - level) / (topDb - lowDb);
        if (level > lowDb) {
            ctx.beginPath();
            ctx.moveTo(box.x, yLevel);
            ctx.lineTo(box.x + box.w, yLevel);
            ctx.stroke();
        }
        sw.cutoffs.forEach((f) => {
            ctx.beginPath();
            ctx.moveTo(xOf(f), box.top.y);
            ctx.lineTo(xOf(f), box.bottom.y + box.bottom.h);
            ctx.stroke();
            ctx.textAlign = 'center';
            ctx.fillText(formatSI(f, 'Hz'), xOf(f), box.top.y + 10);
        });
        if (this.cursor !== null) {
            ctx.strokeStyle = COLOURS[2];
            ctx.setLineDash([]);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(xOf(this.cursor), box.top.y);
            ctx.lineTo(xOf(this.cursor), box.bottom.y + box.bottom.h);
            ctx.stroke();
        }
        ctx.setLineDash([]);
        canvas.setAttribute('aria-label', t('ac_bode_label'));
        this.renderSummary();
    }

    /**
     * Draw the grid and the value labels of one Bode plot.
     *
     * @param {CanvasRenderingContext2D} ctx context
     * @param {{y: number, h: number}} area plot area
     * @param {number[]} range [lo, hi] of the value axis
     * @param {number} stepHint spacing of the horizontal lines
     * @param {string} unit unit symbol
     * @param {string} ink text colour
     * @param {number} f0 log10 of the first frequency
     * @param {number} f1 log10 of the last frequency
     */
    plotAxes(ctx, area, range, stepHint, unit, ink, f0, f1) {
        const {box} = this.plot;
        const [lo, hi] = range;
        ctx.strokeStyle = ink;
        ctx.fillStyle = ink;
        ctx.globalAlpha = 0.18;
        ctx.lineWidth = 1;
        const span = hi - lo;
        const step = span / stepHint > 8 ? stepHint * niceCeil(span / stepHint / 8) : stepHint;
        ctx.textAlign = 'right';
        for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) {
            const y = area.y + area.h * (hi - v) / span;
            ctx.globalAlpha = 0.18;
            ctx.beginPath();
            ctx.moveTo(box.x, y);
            ctx.lineTo(box.x + box.w, y);
            ctx.stroke();
            ctx.globalAlpha = 1;
            ctx.fillText(Number(v.toFixed(2)) + ' ' + unit, box.x - 6, y + 4);
        }
        for (let e = Math.ceil(f0); e <= f1; e++) {
            const x = box.x + box.w * (e - f0) / (f1 - f0);
            ctx.globalAlpha = 0.18;
            ctx.beginPath();
            ctx.moveTo(x, area.y);
            ctx.lineTo(x, area.y + area.h);
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.strokeRect(box.x, area.y, box.w, area.h);
    }

    /**
     * Value of a sweep series at a frequency, interpolated in log frequency.
     *
     * @param {number[]} series values
     * @param {number} at frequency
     * @returns {number}
     */
    interpolate(series, at) {
        const f = this.sweep.f;
        let k = 1;
        while (k < f.length - 1 && f[k] < at) {
            k++;
        }
        const x = Math.max(0, Math.min(1, Math.log(at / f[k - 1]) / Math.log(f[k] / f[k - 1])));
        return series[k - 1] + (series[k] - series[k - 1]) * x;
    }

    /**
     * Text under the Bode plot: -3 dB frequencies, resonance, bandwidth, Q and the cursor readout.
     */
    renderSummary() {
        const target = this.region.querySelector('[data-region="ac-summary"]');
        const sw = this.sweep;
        if (!target || !sw || sw.status !== 'ok') {
            return;
        }
        const lines = [];
        if (sw.cutoffs.length) {
            lines.push(t('ac_f3db', sw.cutoffs.map((f) => formatSI(f, 'Hz')).join(', ')));
        } else {
            lines.push(t('ac_no_f3db'));
        }
        lines.push(t('ac_peak_at', formatSI(sw.peak.f, 'Hz') + ', ' + Number(sw.peak.db.toFixed(2)) + ' dB'));
        if (sw.bandwidth !== null) {
            lines.push(t('ac_bandwidth', formatSI(sw.bandwidth, 'Hz') + ', Q = ' + Number(sw.q.toFixed(2))));
        }
        if (this.cursor !== null) {
            lines.push(t('ac_cursor', formatSI(this.cursor, 'Hz') + ': ' + Number(this.interpolate(sw.db, this.cursor).toFixed(2)) +
                ' dB, ' + formatDeg(this.interpolate(sw.phase, this.cursor))));
        } else {
            lines.push(t('ac_hint'));
        }
        target.textContent = '';
        lines.forEach((text) => {
            const p = document.createElement('p');
            p.textContent = text;
            target.appendChild(p);
        });
    }

    /**
     * A click on the Bode plot places the frequency cursor.
     *
     * @param {MouseEvent} e event
     */
    onClick(e) {
        const canvas = e.target.closest('[data-region="ac-bode"]');
        if (!canvas || !this.plot) {
            return;
        }
        const rect = canvas.getBoundingClientRect();
        const {box, f0, f1} = this.plot;
        const x = (e.clientX - rect.left) * (canvas.clientWidth / rect.width);
        this.cursor = Math.pow(10, f0 + Math.max(0, Math.min(1, (x - box.x) / box.w)) * (f1 - f0));
        canvas.focus();
        this.drawBode();
    }

    /**
     * Arrow keys move the cursor, Escape removes it.
     *
     * @param {KeyboardEvent} e event
     */
    onKey(e) {
        if (!e.target.closest('[data-region="ac-bode"]') || !this.plot) {
            return;
        }
        const {f0, f1} = this.plot;
        if (e.key === 'Escape') {
            this.cursor = null;
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            const at = this.cursor === null ? Math.pow(10, (f0 + f1) / 2) : this.cursor;
            const step = (e.shiftKey ? 0.1 : 0.01) * (e.key === 'ArrowLeft' ? -1 : 1);
            this.cursor = Math.pow(10, Math.max(f0, Math.min(f1, Math.log10(at) + step)));
        } else {
            return;
        }
        e.preventDefault();
        this.drawBode();
    }

    /**
     * Changes of the settings, the phasor check boxes and the output signal.
     *
     * @param {Event} e event
     */
    onChange(e) {
        const field = e.target.closest('[data-ac]');
        if (!field || !this.settings) {
            return;
        }
        const ac = JSON.parse(JSON.stringify(this.settings));
        const key = field.dataset.ac;
        if (key === 'phasor') {
            const spec = field.dataset.spec;
            ac.phasors = ac.phasors.filter((s) => s !== spec);
            if (field.checked && ac.phasors.length < MAX_PHASORS) {
                ac.phasors.push(spec);
            }
        } else if (key === 'out') {
            ac.out = field.value;
        } else if (key === 'unit') {
            ac.rms = field.value === 'rms';
        } else if (['frequency', 'fstart', 'fstop'].includes(key)) {
            ac[key] = Number(field.value);
        }
        this.cursor = null;
        this.options.onSettings(ac);
    }
}
