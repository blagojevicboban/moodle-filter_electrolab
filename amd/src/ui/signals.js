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
 * Names, units and readings of the signals of a DC solution, and the adjustable quantities of a circuit.
 *
 * @module     filter_electrolab/ui/signals
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {SWEEPABLE} from '../engine/dcsweep';
import {propsOf} from '../engine/dc';

const SEMI_SIGNALS = {NPN: ['vbe', 'vce', 'ib', 'ic'], PNP: ['vbe', 'vce', 'ib', 'ic'], NMOS: ['vgs', 'vds', 'id'],
    PMOS: ['vgs', 'vds', 'id'], NJFET: ['vgs', 'vds', 'id', 'ig'], PJFET: ['vgs', 'vds', 'id', 'ig']};
const KIND_UNITS = {v: 'V', n: 'V', i: 'A', p: 'W'};

/**
 * Parts whose value can be stepped by a sweep.
 *
 * @param {object} circuit circuit
 * @returns {{id: string, label: string, type: string, min: number, max: number, value: number}[]}
 */
export function sweepables(circuit) {
    return circuit.nodes.filter((n) => SWEEPABLE[n.type]).map((n) => {
        const [key, min, max] = SWEEPABLE[n.type];
        return {id: n.id, label: n.label || n.id, type: n.type, min, max, value: propsOf(n)[key]};
    });
}

/**
 * Unit of a signal; `x` is the stepped quantity of the sweep source.
 *
 * @param {object} circuit circuit
 * @param {string} spec signal
 * @param {string} source id of the swept part
 * @returns {string}
 */
export function unitOf(circuit, spec, source = '') {
    if (spec === 'x') {
        const node = circuit.nodes.find((n) => n.id === source);
        if (!node || node.type === 'POTENTIOMETER') {
            return '';
        }
        return node.type === 'CURRENT_SOURCE' ? 'A' : 'V';
    }
    const [kind, , key] = spec.split(':');
    if (kind === 'semi') {
        return String(key).charAt(0) === 'v' ? 'V' : 'A';
    }
    return KIND_UNITS[kind] || '';
}

/**
 * Short name of a signal.
 *
 * @param {object} circuit circuit
 * @param {string} spec signal
 * @param {string} source id of the swept part
 * @returns {string}
 */
export function labelOf(circuit, spec, source = '') {
    const name = (id) => {
        const node = circuit.nodes.find((n) => n.id === id);
        return node ? node.label || node.id : id;
    };
    if (spec === 'x') {
        return name(source);
    }
    const [kind, id, key] = spec.split(':');
    if (kind === 'semi') {
        return String(key).charAt(0).toUpperCase() + String(key).slice(1) + '(' + name(id) + ')';
    }
    if (kind === 'n') {
        return 'V(' + name(id) + '.' + key + ')';
    }
    return kind.toUpperCase() + '(' + name(id) + (key === 's' ? ' 2' : '') + ')';
}

/**
 * Signals a graph or table can show.
 *
 * @param {object} circuit circuit
 * @param {string[]} extra signals already in use, listed even when they are not among the usual ones
 * @returns {string[]}
 */
export function signalList(circuit, extra = []) {
    const out = [];
    circuit.nodes.filter((n) => !['GROUND', 'JUNCTION', 'NOTE', 'OHMMETER', 'TRANSFORMER', 'AUTOTRANSFORMER'].includes(n.type) &&
            !n.type.startsWith('THREE_')).forEach((n) => {
        if (SEMI_SIGNALS[n.type]) {
            SEMI_SIGNALS[n.type].forEach((key) => out.push('semi:' + n.id + ':' + key));
            return;
        }
        out.push('v:' + n.id);
        if (n.type !== 'VOLTMETER') {
            out.push('i:' + n.id);
        }
    });
    extra.filter((s) => s && s !== 'x' && !out.includes(s)).forEach((s) => out.push(s));
    return out;
}

/**
 * Value of a signal in a DC solution.
 *
 * @param {object} result result of solveCircuit
 * @param {string} spec signal
 * @returns {number|null}
 */
export function readSignal(result, spec) {
    const [kind, id, key] = spec.split(':');
    if (!result || result.status !== 'ok') {
        return null;
    }
    let value;
    if (kind === 'semi') {
        value = result.semis[id] ? result.semis[id][key] : undefined;
    } else if (kind === 'n') {
        value = result.pinVoltages[id + ':' + key];
    } else {
        value = ({v: result.voltages, i: result.currents, p: result.powers}[kind] || {})[id];
    }
    return typeof value === 'number' ? value : null;
}

/**
 * The adjustable state of a circuit, stored with a measured point: source values, potentiometer positions and switches.
 *
 * @param {object} circuit circuit
 * @returns {Object<string, number>} value by part id
 */
export function snapshot(circuit) {
    const out = {};
    sweepables(circuit).forEach((s) => {
        out[s.id] = s.value;
    });
    circuit.nodes.filter((n) => n.type === 'SWITCH' || n.type === 'SWITCH_SPDT').forEach((n) => {
        const p = propsOf(n);
        out[n.id] = n.type === 'SWITCH' ? p.closed : p.pos;
    });
    return out;
}
