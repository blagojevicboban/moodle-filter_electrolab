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
 * ElectroLab three-phase parts (docs/SEMANTICS.md, section 10). A THREE_PHASE_SOURCE and a THREE_PHASE_LOAD are macros: before
 * any analysis they are expanded into ordinary sine sources, resistors, inductors and capacitors, and the wires that end on
 * them are moved to the expanded pins. Mirrored by qtype_electrolab\local\three_phase; keep both in step.
 *
 * @module     filter_electrolab/engine/three
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

export const THREE_TYPES = ['THREE_PHASE_SOURCE', 'THREE_PHASE_LOAD'];

export const THREE_PINS = {
    THREE_PHASE_SOURCE: ['a', 'b', 'c', 'n'],
    THREE_PHASE_LOAD: ['a', 'b', 'c', 'n'],
};

// Source: line voltage in volts RMS, frequency, sequence 0 = a-b-c (positive) and 1 = a-c-b, delta 0 = star and 1 = delta.
// Load: impedance of every phase as a series R, L and C (0 = absent), delta 0 = star and 1 = delta.
export const THREE_DEFAULTS = {
    THREE_PHASE_SOURCE: {vline: 400, frequency: 50, sequence: 0, delta: 0},
    THREE_PHASE_LOAD: {resistance: 100, inductance: 0, capacitance: 0, delta: 0},
};

export const THREE_RANGES = {
    THREE_PHASE_SOURCE: {vline: [1, 1000], frequency: [0.001, 1e6]},
    THREE_PHASE_LOAD: {resistance: [0.1, 10000000], inductance: [0, 100], capacitance: [0, 1]},
};

// Properties that must be 0 or 1.
export const THREE_SWITCHES = {THREE_PHASE_SOURCE: ['sequence', 'delta'], THREE_PHASE_LOAD: ['delta']};

const SQRT2 = Math.SQRT2;
const WINDING = 1e-5;
const SQRT3 = Math.sqrt(3);
const PHASES = ['a', 'b', 'c'];
const SIDES = ['ab', 'bc', 'ca'];

/**
 * Property values of a three-phase node with defaults filled in.
 *
 * @param {object} node circuit node
 * @returns {object}
 */
export function threeProps(node) {
    const defaults = THREE_DEFAULTS[node.type] || {};
    const p = node.props || {};
    const out = {};
    Object.keys(defaults).forEach((key) => {
        out[key] = p[key] === undefined ? defaults[key] : p[key];
    });
    return out;
}

/**
 * Expansion of a source: three sine sources in star (a-n, b-n, c-n) or in delta (a-b, b-c, c-a).
 *
 * @param {object} node THREE_PHASE_SOURCE node
 * @returns {{nodes: object[], wires: string[][], map: Object<string, string>, tags: string[]}}
 */
function expandSource(node) {
    const p = threeProps(node);
    const id = node.id;
    const delta = p.delta === 1;
    const tags = delta ? SIDES : PHASES;
    // Phase angles of a-b-c; a-c-b swaps b and c.
    const angles = p.sequence === 0 ? [0, -120, 120] : [0, 120, -120];
    const peak = delta ? p.vline * SQRT2 : p.vline * SQRT2 / SQRT3;
    // Delta source k lies between line k and line k + 1: V(k) - V(k + 1) is 30 degrees (a-b-c) or -30 degrees ahead of V(k).
    const ahead = p.sequence === 0 ? 30 : -30;
    const lineAngle = (k) => angles[k] + (delta ? ahead : 0);
    const nodes = tags.map((tag, k) => ({
        id: id + '_' + tag, type: 'WAVE_SOURCE', label: (node.label || id) + tag,
        props: {shape: 0, amplitude: peak, offset: 0, frequency: p.frequency, duty: 0.5, phase: lineAngle(k)},
    }));
    const wires = [];
    let map;
    if (delta) {
        // A closed loop of ideal sources has no unique solution: every winding gets a resistance of 10 uOhm in series.
        tags.forEach((tag) => {
            nodes.push({id: id + '_r' + tag, type: 'RESISTOR', label: (node.label || id) + tag, props: {resistance: WINDING}});
            wires.push([id + '_r' + tag + ':b', id + '_' + tag + ':p']);
        });
        map = {a: id + '_rab:a', b: id + '_rbc:a', c: id + '_rca:a', n: ''};
        wires.push([id + '_rbc:a', id + '_ab:n'], [id + '_rca:a', id + '_bc:n'], [id + '_rab:a', id + '_ca:n']);
    } else {
        map = {a: id + '_a:p', b: id + '_b:p', c: id + '_c:p', n: id + '_a:n'};
        wires.push([id + '_a:n', id + '_b:n'], [id + '_a:n', id + '_c:n']);
    }
    return {nodes, wires, map, tags};
}

/**
 * Expansion of a load: a series R, L and C in every phase, connected in star or delta.
 *
 * @param {object} node THREE_PHASE_LOAD node
 * @returns {{nodes: object[], wires: string[][], map: Object<string, string>, tags: string[]}}
 */
function expandLoad(node) {
    const p = threeProps(node);
    const id = node.id;
    const delta = p.delta === 1;
    const tags = delta ? SIDES : PHASES;
    const nodes = [];
    const wires = [];
    const ends = [];
    const starts = [];
    tags.forEach((tag) => {
        const chain = [{id: id + '_r' + tag, type: 'RESISTOR', props: {resistance: p.resistance}}];
        if (p.inductance > 0) {
            chain.push({id: id + '_l' + tag, type: 'INDUCTOR', props: {inductance: p.inductance}});
        }
        if (p.capacitance > 0) {
            chain.push({id: id + '_c' + tag, type: 'CAPACITOR', props: {capacitance: p.capacitance}});
        }
        chain.forEach((el, i) => {
            nodes.push({...el, label: (node.label || id) + tag});
            if (i > 0) {
                wires.push([chain[i - 1].id + ':b', el.id + ':a']);
            }
        });
        starts.push(chain[0].id + ':a');
        ends.push(chain[chain.length - 1].id + ':b');
    });
    let map;
    if (delta) {
        // Phase ab: a to b, bc: b to c, ca: c to a.
        map = {a: starts[0], b: starts[1], c: starts[2], n: ''};
        wires.push([ends[0], starts[1]], [ends[1], starts[2]], [ends[2], starts[0]]);
    } else {
        map = {a: starts[0], b: starts[1], c: starts[2], n: ends[0]};
        wires.push([ends[0], ends[1]], [ends[0], ends[2]]);
    }
    return {nodes, wires, map, tags};
}

/**
 * Replace the three-phase parts of a validated circuit by their expansion.
 *
 * @param {object} circuit validated circuit
 * @returns {object} the same circuit when it has no three-phase part, otherwise an expanded copy with the `three`
 *     descriptions of the parts (id, kind, delta, tags and pin map) in `meta.three`
 */
export function expandThree(circuit) {
    if (!circuit.nodes.some((n) => THREE_TYPES.includes(n.type))) {
        return circuit;
    }
    const maps = new Map();
    const info = [];
    const nodes = [];
    const wires = [];
    circuit.nodes.forEach((node) => {
        if (!THREE_TYPES.includes(node.type)) {
            nodes.push(node);
            return;
        }
        const e = node.type === 'THREE_PHASE_SOURCE' ? expandSource(node) : expandLoad(node);
        maps.set(node.id, e.map);
        info.push({id: node.id, kind: node.type === 'THREE_PHASE_SOURCE' ? 'source' : 'load', delta: threeProps(node).delta === 1,
            tags: e.tags, map: e.map});
        nodes.push(...e.nodes);
        e.wires.forEach((pair, i) => wires.push({id: node.id + '_w' + (i + 1), from: pair[0], to: pair[1]}));
    });
    const move = (key) => {
        const [id, pin] = String(key).split(':');
        return maps.has(id) ? maps.get(id)[pin] : key;
    };
    circuit.wires.forEach((wire) => {
        const from = move(wire.from);
        const to = move(wire.to);
        if (from && to && from !== to) {
            wires.push({...wire, from, to});
        }
    });
    return {...circuit, nodes, wires, meta: {...(circuit.meta || {}), three: info}};
}
