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
 * What the measuring instruments show: the needle and the error of a meter with a range, the LCR meter and the frequency
 * counter.
 *
 * @module     filter_electrolab/ui/instruments-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {lcrReading} from '../engine/ac';
import {runTransient} from '../engine/tran';
import {propsOf} from '../engine/dc';
import {accuracy, precise} from '../engine/instruments-lazy';
import {settingsOf} from './scope';
import {formatSI} from './symbols-lazy';
import {t} from './strings-lazy';

/**
 * Add the readings that need their own analysis to a solved result. A circuit with meta.readings = 'tran' shows the values
 * at the end of its oscilloscope run instead of the DC solution, with the charge and energy of the capacitors.
 *
 * @param {object} circuit circuit
 * @param {object} result solver result with status ok
 * @returns {object} the result, with lcr and counters when the circuit has such instruments
 */
export function withInstruments(circuit, result) {
    const of = (type) => circuit.nodes.filter((n) => n.type === type);
    const out = Object.assign({}, result);
    if (of('LCR_METER').length) {
        out.lcr = {};
        of('LCR_METER').forEach((n) => {
            out.lcr[n.id] = lcrReading(circuit, n.id);
        });
    }
    const atEnd = !!circuit.meta && circuit.meta.readings === 'tran';
    if (!atEnd && !of('FREQ_COUNTER').length) {
        return out;
    }
    const run = runTransient(circuit, settingsOf(circuit));
    if (run.status !== 'ok') {
        return out;
    }
    out.counters = run.counters || {};
    if (atEnd) {
        ['voltages', 'currents', 'powers'].forEach((key) => {
            out[key] = Object.assign({}, out[key]);
            Object.keys(run[key]).forEach((id) => {
                out[key][id] = run[key][id][run[key][id].length - 1];
            });
        });
        out.charges = {};
        out.energies = {};
        of('CAPACITOR').forEach((n) => {
            const charge = propsOf(n).capacitance * out.voltages[n.id];
            out.charges[n.id] = precise(charge);
            out.energies[n.id] = precise(charge * out.voltages[n.id] / 2);
        });
    }
    return out;
}

/**
 * Reading of an LCR meter or a frequency counter.
 *
 * @param {object} node circuit node
 * @param {object} result solver result with status ok
 * @returns {string}
 */
export function instrumentReading(node, result) {
    if (node.type === 'FREQ_COUNTER') {
        const info = result.counters ? result.counters[node.id] : null;
        return info && info.frequency !== null ? formatSI(info.frequency, 'Hz') : '—';
    }
    const info = result.lcr ? result.lcr[node.id] : null;
    if (!info || !['ok', 'open'].includes(info.status)) {
        return '—';
    }
    if (info.status === 'open') {
        return 'OL';
    }
    if (info.capacitance !== null) {
        return formatSI(info.capacitance, 'F');
    }
    return info.inductance !== null ? formatSI(info.inductance, 'H') : formatSI(info.r, 'Ω');
}

/**
 * Accuracy of the value a voltmeter or ammeter shows.
 *
 * @param {object} node circuit node
 * @param {object} result solver result with status ok
 * @returns {object|null} see accuracy() of the engine; null without a measuring range
 */
export function meterAccuracy(node, result) {
    if (!['VOLTMETER', 'AMMETER'].includes(node.type)) {
        return null;
    }
    const values = node.type === 'VOLTMETER' ? result.voltages : result.currents;
    return accuracy(propsOf(node), values[node.id] || 0);
}

/**
 * The error of a meter as text, for example ±150 mV (3 %).
 *
 * @param {object} node meter node
 * @param {object} info result of meterAccuracy()
 * @returns {string}
 */
export function errorText(node, info) {
    if (info.over) {
        return t('meter_over');
    }
    const abs = '±' + formatSI(info.absError, node.type === 'VOLTMETER' ? 'V' : 'A');
    return info.relError === null ? abs : abs + ' (' + Number(info.relError.toPrecision(3)) + ' %)';
}

/**
 * State text of an instrument or a capacitor for the analysis table.
 *
 * @param {object} node circuit node
 * @param {object} result solver result with status ok
 * @returns {{state: string, warn: boolean}|null} null for other parts
 */
export function instrumentState(node, result) {
    if (node.type === 'CAPACITOR' && result.charges) {
        return {state: 'Q = ' + formatSI(result.charges[node.id], 'C') + ', W = ' + formatSI(result.energies[node.id], 'J'),
            warn: false};
    }
    if (node.type === 'LCR_METER') {
        const info = result.lcr ? result.lcr[node.id] : null;
        const series = info && info.status === 'ok' ? ', R = ' + formatSI(info.r, 'Ω') + ', |Z| = ' + formatSI(info.mag, 'Ω') : '';
        return {state: instrumentReading(node, result) + series + ' @ ' + formatSI(propsOf(node).f, 'Hz'), warn: false};
    }
    if (node.type === 'FREQ_COUNTER') {
        const info = result.counters ? result.counters[node.id] : null;
        const step = info ? ' (±' + formatSI(info.resolution, 'Hz') + ')' : '';
        return {state: instrumentReading(node, result) + step, warn: false};
    }
    const info = meterAccuracy(node, result);
    return info ? {state: errorText(node, info), warn: info.over} : null;
}
