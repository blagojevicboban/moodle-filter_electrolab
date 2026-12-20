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
 * Optoelectronic parts: light dependent resistor, phototransistor, optocoupler and the LED colour models. They are
 * replaced by ordinary parts before an analysis (the photodiode is a semiconductor of its own, see engine/semi).
 * Mirrored by qtype_electrolab\local\opto_model; keep both in step.
 *
 * @module     filter_electrolab/engine/opto-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

export const OPTO_TYPES = ['LDR', 'PHOTOTRANSISTOR', 'OPTOCOUPLER'];
export const OPTO_PINS = {LDR: ['a', 'b'], PHOTOTRANSISTOR: ['c', 'e'], OPTOCOUPLER: ['a', 'k', 'c', 'e']};

export const OPTO_DEFAULTS = {
    LDR: {r10: 10000, gamma: 0.7, rdark: 1000000, lux: 100},
    PHOTOTRANSISTOR: {is: 1e-14, bf: 400, br: 1, va: 0, temp: 27, s: 5e-9, lux: 100},
    OPTOCOUPLER: {vf: 1.2, rOn: 15, maxCurrent: 0.05, ctr: 1, is: 1e-14, bf: 300, br: 1, va: 0, temp: 27},
};

const BJT_RANGES = {is: [1e-18, 1e-6], bf: [5, 1000], br: [0.05, 100], va: [0, 1000], temp: [-55, 150]};

export const OPTO_RANGES = {
    LDR: {r10: [10, 10000000], gamma: [0.1, 1.5], rdark: [1000, 1000000000], lux: [0, 10000]},
    PHOTOTRANSISTOR: {...BJT_RANGES, s: [1e-12, 0.001], lux: [0, 10000]},
    OPTOCOUPLER: {...BJT_RANGES, vf: [0.1, 10], rOn: [1, 10000], maxCurrent: [0.001, 1], ctr: [0.01, 10]},
};

export const OPTO_MODELS = {
    LDR: {GL5528: {r10: 10000, gamma: 0.7, rdark: 1000000}},
    PHOTOTRANSISTOR: {SFH309: {bf: 400, s: 5e-9}},
    OPTOCOUPLER: {
        'PC817': {vf: 1.2, rOn: 15, maxCurrent: 0.05, ctr: 1, bf: 300},
        '4N35': {vf: 1.15, rOn: 12, maxCurrent: 0.06, ctr: 0.7, bf: 200},
    },
};

export const LED_MODELS = {
    red: {vf: 1.8}, yellow: {vf: 2}, green: {vf: 2.1}, blue: {vf: 3}, white: {vf: 3.1}, infrared: {vf: 1.2},
};

const MIN_RESISTANCE = 0.1;

/**
 * Resistance of a light dependent resistor: R10 (E / 10 lx) ^ -gamma, never above the dark resistance.
 *
 * @param {object} p properties with defaults applied
 * @returns {number} ohms
 */
export function ldrResistance(p) {
    if (p.lux <= 0) {
        return p.rdark;
    }
    return Math.max(MIN_RESISTANCE, Math.min(p.rdark, p.r10 * Math.pow(p.lux / 10, -p.gamma)));
}

const bjtProps = (p) => ({is: p.is, bf: p.bf, br: p.br, va: p.va, temp: p.temp});

/**
 * Parts and wires that replace one optoelectronic part. The transistor keeps the id of the part, so that its readings are
 * those of the part. `moved` maps a pin of the part to the pin the outer wires go to.
 *
 * @param {object} node optoelectronic part
 * @param {object} p its properties with defaults applied
 * @returns {{nodes: object[], wires: string[][], moved: object}}
 */
function replacement(node, p) {
    const {id} = node;
    if (node.type === 'LDR') {
        return {nodes: [{id, type: 'RESISTOR', props: {resistance: ldrResistance(p)}}], wires: [], moved: {}};
    }
    const transistor = {id, type: 'NPN', props: bjtProps(p)};
    if (node.type === 'PHOTOTRANSISTOR') {
        // The photocurrent is the base current; it leaves through the emitter, so both leads carry the same current.
        const source = {id: id + '.ph', type: 'CURRENT_SOURCE', props: {current: p.s * p.lux}};
        return {nodes: [transistor, source], wires: [[id + '.ph:p', id + ':b'], [id + '.ph:n', id + ':e']], moved: {}};
    }
    // The LED current is measured by a current controlled source that drives CTR / beta of it into the base.
    const led = {id: id + '.led', type: 'LED', props: {vf: p.vf, rOn: p.rOn, maxCurrent: p.maxCurrent}};
    const source = {id: id + '.f', type: 'CCCS', props: {beta: p.ctr / p.bf}};
    return {
        nodes: [transistor, led, source],
        wires: [[id + '.led:k', id + '.f:cp'], [id + '.f:p', id + ':e'], [id + '.f:n', id + ':b']],
        moved: {a: id + '.led:a', k: id + '.f:cn'},
    };
}

/**
 * Replace the light dependent resistors, phototransistors and optocouplers of a circuit by ordinary parts.
 *
 * @param {object} circuit validated circuit
 * @param {function(object): object} propsOf property values of a node with the defaults filled in
 * @returns {object} the same circuit when it has no such part, otherwise a modified copy
 */
export function expandOpto(circuit, propsOf) {
    if (!circuit.nodes.some((n) => OPTO_TYPES.includes(n.type))) {
        return circuit;
    }
    const nodes = [];
    const added = [];
    const moved = new Map();
    circuit.nodes.forEach((node) => {
        if (!OPTO_TYPES.includes(node.type)) {
            nodes.push(node);
            return;
        }
        const r = replacement(node, propsOf(node));
        nodes.push(...r.nodes);
        r.wires.forEach(([from, to], i) => added.push({id: node.id + '.w' + (i + 1), from, to}));
        Object.keys(r.moved).forEach((pin) => moved.set(node.id + ':' + pin, r.moved[pin]));
    });
    const wires = circuit.wires.map((w) => ({...w, from: moved.get(w.from) || w.from, to: moved.get(w.to) || w.to}));
    return {...circuit, nodes, wires: wires.concat(added)};
}
