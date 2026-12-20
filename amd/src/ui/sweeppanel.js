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
 * The characteristic panel: settings of a DC sweep, its graph with two cursors, a load line and the downloads.
 *
 * @module     filter_electrolab/ui/sweeppanel
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import Templates from 'core/templates';
import Notification from 'core/notification';
import {runSweep, sweepSignal, sweepMeasure, validateSweep} from '../engine/dcsweep';
import {sweepables, signalList, labelOf, unitOf} from './signals';
import {drawPlot, downloadCsv, downloadPlot, COLOURS, DASHES} from './plot-lazy';
import {formatSI} from './symbols-lazy';
import {t} from './strings-lazy';

const MAX_Y = 4;

/**
 * Sweep settings of a circuit: the saved ones completed with defaults.
 *
 * @param {object} circuit circuit with at least one part that can be swept
 * @returns {object}
 */
export function sweepSettings(circuit) {
    const saved = (circuit.meta && circuit.meta.dcsweep) || {};
    const list = sweepables(circuit);
    const source = list.find((s) => s.id === saved.source) || list[0];
    const top = source.type === 'POTENTIOMETER' ? 1 : Math.min(source.max, 2 * source.value || (source.max > 10 ? 10 : 0.01));
    const resistor = circuit.nodes.find((n) => n.type === 'RESISTOR');
    const defaults = {start: 0, stop: top, step: Number((top / 100).toPrecision(3)), x: 'x', logy: false,
        y: [resistor ? 'i:' + resistor.id : 'i:' + source.id]};
    return Object.assign(defaults, saved, {source: source.id});
}

/**
 * Change the second parameter of the settings or its values.
 *
 * @param {object} s sweep settings, changed in place
 * @param {string} key `param` or `values`
 * @param {string} text new content of the field
 */
function changeParam(s, key, text) {
    const param = s.param || {id: '', values: []};
    if (key === 'param') {
        param.id = text;
    } else {
        param.values = text.split(';').map((v) => v.trim().replace(',', '.')).filter((v) => v !== '').map(Number)
            .filter((v) => Number.isFinite(v));
    }
    s.param = param;
    if (!param.id) {
        delete s.param;
    }
}

/**
 * Change the load line of the settings.
 *
 * @param {object} s sweep settings, changed in place
 * @param {string} key `loadv` or `loadr`
 * @param {number} number new value
 */
function changeLoad(s, key, number) {
    const load = s.load || {v: 0, r: 0};
    load[key === 'loadv' ? 'v' : 'r'] = number;
    load.r = load.r > 0 ? load.r : 0;
    s.load = load;
}

/**
 * Change one of the other settings.
 *
 * @param {object} s sweep settings, changed in place
 * @param {string} key setting
 * @param {HTMLInputElement|HTMLSelectElement} field changed field
 */
function changeSetting(s, key, field) {
    if (key === 'y') {
        const spec = field.dataset.spec;
        s.y = s.y.filter((v) => v !== spec);
        if (field.checked && s.y.length < MAX_Y) {
            s.y.push(spec);
        }
    } else if (key === 'logy') {
        s.logy = field.checked;
    } else if (key === 'x') {
        s.x = field.value;
    } else if (key === 'source') {
        // The range of another source starts over.
        s.source = field.value;
        s.x = 'x';
        delete s.start;
        delete s.stop;
        delete s.step;
        delete s.param;
    } else {
        s[key] = Number(field.value);
    }
}

export class SweepPanel {
    /**
     * @param {Element} region element to fill
     * @param {object} options onSettings(dcsweep) is called when the user changes a setting
     */
    constructor(region, options) {
        this.region = region;
        this.options = options;
        this.circuit = null;
        this.run = null;
        this.settings = null;
        this.signature = '';
        this.open = null;
        this.cursors = [null, null];
        this.region.addEventListener('change', (e) => this.onChange(e));
        this.region.addEventListener('click', (e) => this.onClick(e));
    }

    /**
     * Show the panel for a circuit. Hidden when nothing in it can be swept.
     *
     * @param {object} circuit circuit
     * @returns {Promise<void>}
     */
    async update(circuit) {
        const preset = circuit.meta && circuit.meta.preset;
        if (this.open === null || preset !== this.preset) {
            this.open = !!(circuit.meta && circuit.meta.dcsweep);
            this.preset = preset;
            this.signature = '';
        }
        this.circuit = circuit;
        this.region.hidden = !sweepables(circuit).length;
        if (this.region.hidden) {
            return;
        }
        this.settings = sweepSettings(circuit);
        const signature = JSON.stringify([sweepables(circuit).map((s) => s.id + s.label), signalList(circuit), this.settings,
            this.open]);
        if (signature !== this.signature) {
            this.signature = signature;
            await this.renderFrame();
        }
        this.simulate();
    }

    /**
     * Render the controls.
     *
     * @returns {Promise<void>}
     */
    async renderFrame() {
        const s = this.settings;
        const list = sweepables(this.circuit);
        const specs = signalList(this.circuit, [s.x].concat(s.y));
        const option = (value, label, selected) => ({value, label, selected});
        const param = s.param || {id: '', values: []};
        const context = {
            open: this.open,
            sources: list.map((p) => option(p.id, p.label, p.id === s.source)),
            params: [option('', t('sweep_none'), !param.id)].concat(list.filter((p) => p.id !== s.source)
                .map((p) => option(p.id, p.label, p.id === param.id))),
            start: s.start, stop: s.stop, step: s.step, values: (param.values || []).join('; '),
            xs: [option('x', t('sweep_swept', labelOf(this.circuit, 'x', s.source)), s.x === 'x')]
                .concat(specs.map((spec) => option(spec, labelOf(this.circuit, spec), s.x === spec))),
            ys: specs.map((spec) => ({spec, label: labelOf(this.circuit, spec), checked: s.y.includes(spec),
                disabled: s.y.length >= MAX_Y && !s.y.includes(spec)})),
            logy: s.logy, loadv: s.load ? s.load.v : '', loadr: s.load ? s.load.r : '', plotLabel: t('sweep_plot_label'),
        };
        try {
            const {html, js} = await Templates.renderForPromise('filter_electrolab/sweep', context);
            Templates.replaceNodeContents(this.region, html, js);
        } catch (e) {
            Notification.exception(e);
            return;
        }
        const box = this.region.querySelector('details');
        box.addEventListener('toggle', () => {
            if (this.open !== box.open) {
                this.open = box.open;
                this.simulate();
            }
        });
    }

    /**
     * Run the sweep and draw it, when the panel is open.
     */
    simulate() {
        if (!this.open || !this.settings) {
            return;
        }
        const error = validateSweep(this.circuit, this.settings);
        this.run = error ? null : runSweep(this.circuit, this.settings);
        const target = this.region.querySelector('[data-region="sweep-error"]');
        if (target) {
            let message = '';
            if (error) {
                message = t('sweep_error_' + error);
            } else if (this.run.status !== 'ok') {
                message = t('scope_status_' + this.run.status);
            }
            target.textContent = message;
        }
        this.draw();
        this.renderReadout();
    }

    /**
     * The curves to draw: every selected signal on every curve of the family.
     *
     * @returns {object|null} settings for drawPlot, or null when there is nothing to draw
     */
    graph() {
        if (!this.run || this.run.status !== 'ok') {
            return null;
        }
        const s = this.settings;
        const series = [];
        this.run.curves.forEach((curve, c) => {
            const x = sweepSignal(this.run, c, s.x);
            s.y.forEach((spec, k) => {
                const y = sweepSignal(this.run, c, spec);
                if (!x || !y) {
                    return;
                }
                let label = labelOf(this.circuit, spec);
                if (curve.param !== null) {
                    label += ' @ ' + labelOf(this.circuit, 'x', s.param.id) + ' = ' +
                        formatSI(curve.param, unitOf(this.circuit, 'x', s.param.id));
                }
                const index = this.run.curves.length > 1 ? c : k;
                series.push({x, y, label, spec, colour: COLOURS[index % COLOURS.length],
                    dash: this.run.curves.length > 1 ? DASHES[k] : []});
            });
        });
        if (!series.length) {
            return null;
        }
        const yUnit = unitOf(this.circuit, series[0].spec);
        return {series, xUnit: unitOf(this.circuit, s.x, s.source), yUnit, logy: !!s.logy, cursors: this.cursors,
            load: s.load || null};
    }

    /**
     * Draw the graph.
     */
    draw() {
        const canvas = this.region.querySelector('canvas');
        const graph = this.graph();
        if (!canvas) {
            return;
        }
        canvas.hidden = !graph;
        this.view = graph ? drawPlot(canvas, graph) : null;
    }

    /**
     * Cursor values, the slope between the cursors and the operating point on the load line.
     */
    renderReadout() {
        const target = this.region.querySelector('[data-region="sweep-readout"]');
        if (!target) {
            return;
        }
        target.textContent = '';
        const graph = this.graph();
        if (!graph) {
            return;
        }
        const line = (text) => {
            const p = document.createElement('p');
            p.textContent = text;
            target.appendChild(p);
        };
        const [a, b] = this.cursors;
        if (a === null) {
            line(t('sweep_hint'));
        }
        graph.series.forEach((series) => {
            const unit = unitOf(this.circuit, series.spec);
            const value = (at) => sweepMeasure(series.x, series.y, {measure: 'at', at});
            const show = (at, y) => formatSI(at, graph.xUnit) + ': ' + (y === null ? '-' : formatSI(y, unit));
            if (a !== null) {
                const ya = value(a);
                let text = series.label + ' | A ' + show(a, ya);
                if (b !== null) {
                    const yb = value(b);
                    text += ' | B ' + show(b, yb);
                    if (ya !== null && yb !== null && b !== a) {
                        text += ' | ' + t('sweep_slope', Number(((yb - ya) / (b - a)).toPrecision(4)) + ' ' + unit + '/' +
                            (graph.xUnit || '1'));
                        if (graph.xUnit === 'V' && unit === 'A' && yb !== ya) {
                            text += ' | r = ' + formatSI((b - a) / (yb - ya), 'Ω');
                        }
                    }
                }
                line(text);
            }
            if (graph.load && graph.xUnit === 'V' && unit === 'A') {
                const difference = series.y.map((y, k) => y - (graph.load.v - series.x[k]) / graph.load.r);
                const u = sweepMeasure(series.x, difference, {measure: 'crossing', level: 0});
                if (u !== null) {
                    line(series.label + ' | ' + t('sweep_operating', formatSI(u, 'V') + ', ' + formatSI(value(u), 'A')));
                }
            }
        });
    }

    /**
     * Clicks: place the cursors, or download.
     *
     * @param {MouseEvent} e event
     */
    onClick(e) {
        const button = e.target.closest('[data-sweep-action]');
        const graph = this.graph();
        if (button && graph) {
            if (button.dataset.sweepAction === 'png') {
                downloadPlot(Object.assign({}, graph, {cursors: [null, null]}), 'characteristic');
                return;
            }
            const header = [labelOf(this.circuit, this.settings.x, this.settings.source)];
            const columns = [graph.series[0].x];
            let abscissa = columns[0];
            graph.series.forEach((series) => {
                // A quantity on X other than the swept one has its own values on every curve of a family.
                if (series.x.some((v, k) => v !== abscissa[k])) {
                    abscissa = series.x;
                    header.push(header[0] + ' (' + series.label + ')');
                    columns.push(abscissa);
                }
                header.push(series.label);
                columns.push(series.y);
            });
            downloadCsv(header, columns[0].map((v, k) => columns.map((c) => c[k])), 'characteristic');
            return;
        }
        const canvas = e.target.closest('canvas');
        if (!canvas || !this.view) {
            return;
        }
        const rect = canvas.getBoundingClientRect();
        const {box, ax} = this.view;
        const share = Math.max(0, Math.min(1, ((e.clientX - rect.left) * (canvas.clientWidth / rect.width) - box.x) / box.w));
        const value = ax.lo + share * (ax.hi - ax.lo);
        this.cursors = this.cursors[0] === null || this.cursors[1] !== null ? [value, null] : [this.cursors[0], value];
        this.draw();
        this.renderReadout();
    }

    /**
     * Changes of the settings.
     *
     * @param {Event} e event
     */
    onChange(e) {
        const field = e.target.closest('[data-sweep]');
        if (!field || !this.settings) {
            return;
        }
        const s = JSON.parse(JSON.stringify(this.settings));
        const key = field.dataset.sweep;
        if (key === 'param' || key === 'values') {
            changeParam(s, key, field.value);
        } else if (key === 'loadv' || key === 'loadr') {
            changeLoad(s, key, Number(field.value));
        } else {
            changeSetting(s, key, field);
        }
        this.cursors = [null, null];
        this.options.onSettings(s);
    }
}
