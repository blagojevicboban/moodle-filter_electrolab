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
 * The measurement table: the readings of chosen signals are recorded point by point, as in a laboratory report, drawn as
 * a graph and downloaded. Stored in circuit.meta.table.
 *
 * @module     filter_electrolab/ui/tablepanel-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import Templates from 'core/templates';
import Notification from 'core/notification';
import {signalList, labelOf, unitOf, readSignal, snapshot} from './signals';
import {drawPlot, downloadCsv, downloadPlot, COLOURS} from './plot-lazy';
import {formatSI} from './symbols-lazy';
import {t} from './strings-lazy';

export const MAX_ROWS = 100;
const MAX_COLUMNS = 6;
const METERS = {VOLTMETER: 'v', AMMETER: 'i', WATTMETER: 'p'};

/**
 * The table of a circuit: the saved one, or an empty one with the readings of its meters as columns.
 *
 * @param {object} circuit circuit
 * @returns {{columns: string[], rows: {set: object, values: number[]}[]}}
 */
export function tableOf(circuit) {
    const saved = circuit.meta && circuit.meta.table;
    if (saved && Array.isArray(saved.columns) && Array.isArray(saved.rows)) {
        return saved;
    }
    const columns = circuit.nodes.filter((n) => METERS[n.type]).map((n) => METERS[n.type] + ':' + n.id).slice(0, MAX_COLUMNS);
    return {columns, rows: []};
}

export class TablePanel {
    /**
     * @param {Element} region element to fill
     * @param {object} options onSettings(table) is called when the table changes
     */
    constructor(region, options) {
        this.region = region;
        this.options = options;
        this.circuit = null;
        this.result = null;
        this.signature = '';
        this.open = false;
        this.region.addEventListener('change', (e) => this.onChange(e));
        this.region.addEventListener('click', (e) => this.onClick(e));
    }

    /**
     * Show the table for a circuit and its present DC solution.
     *
     * @param {object} circuit circuit
     * @param {object} result result of solveCircuit
     * @returns {Promise<void>}
     */
    async update(circuit, result) {
        this.circuit = circuit;
        this.result = result;
        const specs = signalList(circuit);
        this.region.hidden = !specs.length;
        if (this.region.hidden) {
            return;
        }
        this.table = tableOf(circuit);
        this.open = this.open || this.table.rows.length > 0;
        const signature = JSON.stringify([specs.map((s) => s + labelOf(circuit, s)), this.table]);
        if (signature !== this.signature) {
            this.signature = signature;
            await this.renderFrame();
        }
        this.draw();
    }

    /**
     * Render the column choice and the rows.
     *
     * @returns {Promise<void>}
     */
    async renderFrame() {
        const {columns, rows} = this.table;
        const context = {
            open: this.open,
            choices: signalList(this.circuit, columns).map((spec) => ({spec, label: labelOf(this.circuit, spec),
                checked: columns.includes(spec), disabled: columns.length >= MAX_COLUMNS && !columns.includes(spec)})),
            heads: columns.map((spec) => labelOf(this.circuit, spec)),
            rows: rows.map((row, index) => ({
                index, number: index + 1,
                cells: columns.map((spec, k) => formatSI(row.values[k], unitOf(this.circuit, spec))),
            })),
            hasRows: rows.length > 0, hasGraph: rows.length > 1 && columns.length > 1,
            full: rows.length >= MAX_ROWS || !columns.length, plotLabel: t('table_plot_label'),
        };
        try {
            const {html, js} = await Templates.renderForPromise('filter_electrolab/measuretable', context);
            Templates.replaceNodeContents(this.region, html, js);
        } catch (e) {
            Notification.exception(e);
            return;
        }
        const box = this.region.querySelector('details');
        box.addEventListener('toggle', () => {
            this.open = box.open;
            this.draw();
        });
    }

    /**
     * The graph of the table: the first column on X, the others of the same unit as the second on Y.
     *
     * @returns {object|null} settings for drawPlot
     */
    graph() {
        const {columns, rows} = this.table;
        if (rows.length < 2 || columns.length < 2) {
            return null;
        }
        const sorted = rows.slice().sort((a, b) => a.values[0] - b.values[0]);
        const x = sorted.map((r) => r.values[0]);
        const yUnit = unitOf(this.circuit, columns[1]);
        const series = columns.map((spec, k) => ({spec, k})).slice(1)
            .filter(({spec}) => unitOf(this.circuit, spec) === yUnit)
            .map(({spec, k}, i) => ({x, y: sorted.map((r) => r.values[k]), label: labelOf(this.circuit, spec),
                colour: COLOURS[i], markers: true}));
        return {series, xUnit: unitOf(this.circuit, columns[0]), yUnit};
    }

    /**
     * Draw the graph when it is visible.
     */
    draw() {
        const canvas = this.region.querySelector('canvas');
        const graph = canvas && this.open ? this.graph() : null;
        if (graph) {
            drawPlot(canvas, graph);
        }
    }

    /**
     * Add the present readings as a new row.
     */
    record() {
        const values = this.table.columns.map((spec) => readSignal(this.result, spec));
        const error = this.region.querySelector('[data-region="table-error"]');
        if (values.some((v) => v === null) || !values.length) {
            if (error) {
                error.textContent = t('table_no_reading');
            }
            return;
        }
        const rows = this.table.rows.concat([{set: snapshot(this.circuit), values}]).slice(0, MAX_ROWS);
        this.options.onSettings({columns: this.table.columns, rows});
    }

    /**
     * Buttons of the table.
     *
     * @param {MouseEvent} e event
     */
    onClick(e) {
        const button = e.target.closest('[data-table-action]');
        if (!button || !this.table) {
            return;
        }
        const action = button.dataset.tableAction;
        const {columns, rows} = this.table;
        if (action === 'record') {
            this.record();
        } else if (action === 'clear') {
            this.options.onSettings({columns, rows: []});
        } else if (action === 'remove') {
            this.options.onSettings({columns, rows: rows.filter((r, i) => i !== Number(button.dataset.index))});
        } else if (action === 'csv') {
            downloadCsv(columns.map((spec) => labelOf(this.circuit, spec)), rows.map((r) => r.values), 'measurements');
        } else if (action === 'png' && this.graph()) {
            downloadPlot(this.graph(), 'measurements');
        }
    }

    /**
     * Choice of the columns; recorded rows belong to the old columns and are removed.
     *
     * @param {Event} e event
     */
    onChange(e) {
        const field = e.target.closest('[data-column]');
        if (!field) {
            return;
        }
        const spec = field.dataset.column;
        const columns = this.table.columns.filter((c) => c !== spec);
        if (field.checked && columns.length < MAX_COLUMNS) {
            columns.push(spec);
        }
        this.options.onSettings({columns, rows: []});
    }
}
