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
 * ElectroLab fault injection (docs/SEMANTICS.md, section 12). A node can carry a `fault`: {kind: 'open'} detaches one pin
 * of the part, {kind: 'short'} joins two pins with a wire, {kind: 'drift', factor} multiplies the main value of the part.
 * The fault is applied to a copy of the circuit before any analysis; the drawing and the inspector of a student do not show
 * it. Mirrored by qtype_electrolab\local\faults; keep both in step.
 *
 * @module     filter_electrolab/engine/faults
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

export const FAULT_KINDS = ['open', 'short', 'drift'];

// Parts that can have an open or short fault, with their pins in the order used for the defaults: open detaches the second
// pin, short joins the first two pins.
export const FAULT_PINS = {
    RESISTOR: ['a', 'b'],
    POTENTIOMETER: ['a', 'w', 'b'],
    LAMP: ['a', 'b'],
    FUSE: ['a', 'b'],
    SWITCH: ['a', 'b'],
    LED: ['a', 'k'],
    LDR: ['a', 'b'],
    PHOTODIODE: ['a', 'k'],
    PHOTOTRANSISTOR: ['c', 'e'],
    SCR: ['a', 'k', 'g'],
    TRIAC: ['mt1', 'mt2', 'g'],
    DIAC: ['a', 'b'],
    CAPACITOR: ['a', 'b'],
    INDUCTOR: ['a', 'b'],
    DIODE: ['a', 'k'],
    SCHOTTKY: ['a', 'k'],
    ZENER: ['a', 'k'],
    NPN: ['b', 'c', 'e'],
    PNP: ['b', 'c', 'e'],
    NMOS: ['g', 'd', 's'],
    PMOS: ['g', 'd', 's'],
    NJFET: ['g', 'd', 's'],
    PJFET: ['g', 'd', 's'],
    VOLTAGE_SOURCE: ['p', 'n'],
    WAVE_SOURCE: ['p', 'n'],
    OPAMP: ['inp', 'inn', 'out'],
    REGULATOR: ['in', 'out'],
    BATTERY: ['p', 'n'],
    THREE_PHASE_SOURCE: ['a', 'b', 'c', 'n'],
    THREE_PHASE_LOAD: ['a', 'b', 'c', 'n'],
};

// Sources cannot be shorted (the solver would have a loop of ideal sources).
const NO_SHORT = ['VOLTAGE_SOURCE', 'WAVE_SOURCE', 'THREE_PHASE_SOURCE', 'REGULATOR', 'BATTERY'];

// The value a drift fault multiplies: property key and the range the result is kept in.
export const FAULT_DRIFT = {
    RESISTOR: ['resistance', 0.1, 10000000],
    POTENTIOMETER: ['resistance', 1, 10000000],
    LAMP: ['resistance', 0.1, 100000],
    CAPACITOR: ['capacitance', 1e-12, 1],
    INDUCTOR: ['inductance', 1e-9, 100],
    VOLTAGE_SOURCE: ['voltage', 0, 100],
    WAVE_SOURCE: ['amplitude', 0, 1000],
    THREE_PHASE_LOAD: ['resistance', 0.1, 10000000],
    THREE_PHASE_SOURCE: ['vline', 1, 1000],
    ZENER: ['vz', 0.5, 200],
    LED: ['vf', 0.1, 10],
    BATTERY: ['rint', 0.001, 10000],
};

export const FAULT_FACTOR = [0.01, 100];

// Resistance by which a floating op-amp input leaks to ground.
const LEAK = 1e9;

/**
 * Check the fault of one node.
 *
 * @param {object} node circuit node
 * @returns {boolean} true when the node has no fault or a valid one
 */
export function faultValid(node) {
    const f = node.fault;
    if (f === undefined) {
        return true;
    }
    if (!f || typeof f !== 'object' || Array.isArray(f) || !FAULT_KINDS.includes(f.kind)) {
        return false;
    }
    const pins = FAULT_PINS[node.type];
    if (f.kind === 'drift') {
        return !!FAULT_DRIFT[node.type] && typeof f.factor === 'number' && Number.isFinite(f.factor) &&
            f.factor >= FAULT_FACTOR[0] && f.factor <= FAULT_FACTOR[1];
    }
    if (!pins || (f.kind === 'short' && NO_SHORT.includes(node.type))) {
        return false;
    }
    if (f.pin !== undefined && !pins.includes(f.pin)) {
        return false;
    }
    if (f.kind === 'short') {
        return f.pin2 === undefined || (pins.includes(f.pin2) && f.pin2 !== (f.pin === undefined ? pins[0] : f.pin));
    }
    return true;
}

// Two-terminal parts: an open fault turns them into an open switch, so the terminals stay connected to the board and a
// meter wired to them still reads the voltage across the broken part. The second pin of a diode is called k, of a switch b.
const TWO_TERMINAL = ['RESISTOR', 'LAMP', 'FUSE', 'SWITCH', 'LED', 'CAPACITOR', 'INDUCTOR', 'DIODE', 'SCHOTTKY',
    'ZENER', 'DIAC', 'LDR',
    'PHOTODIODE'];

/**
 * Apply the faults of the nodes to a circuit.
 *
 * An open fault of a two-terminal part replaces it by an open switch. An open fault of another part inserts an open switch
 * between the pin and the wires that end on it. A short fault adds a wire between two pins of the part. A drift fault
 * multiplies the main value of the part.
 *
 * @param {object} circuit validated circuit
 * @param {function(object): object} propsOf property values of a node with the defaults filled in
 * @returns {object} the same circuit when no node has a fault, otherwise a modified copy (the `fault` keys stay)
 */
export function applyFaults(circuit, propsOf) {
    if (!circuit.nodes.some((n) => n.fault)) {
        return circuit;
    }
    const moved = new Map();
    const extra = [];
    const added = [];
    const ground = circuit.nodes.find((n) => n.type === 'GROUND');
    const nodes = circuit.nodes.map((node) => {
        const f = node.fault;
        if (!f) {
            return node;
        }
        if (f.kind === 'drift') {
            const [key, min, max] = FAULT_DRIFT[node.type];
            const value = Math.min(max, Math.max(min, propsOf(node)[key] * f.factor));
            return {...node, props: {...(node.props || {}), [key]: value}};
        }
        const pins = FAULT_PINS[node.type];
        if (f.kind === 'short') {
            const first = f.pin === undefined ? pins[0] : f.pin;
            const second = f.pin2 === undefined ? pins.find((p) => p !== first) : f.pin2;
            extra.push({id: node.id + '_fault', from: node.id + ':' + first, to: node.id + ':' + second});
            return node;
        }
        if (TWO_TERMINAL.includes(node.type)) {
            moved.set(node.id + ':' + pins[1], node.id + ':b');
            return {...node, type: 'SWITCH', props: {closed: 0}};
        }
        const pin = node.id + ':' + (f.pin === undefined ? pins[1] : f.pin);
        const gap = node.id + '_open';
        moved.set(pin, gap + ':a');
        added.push({id: gap, type: 'SWITCH', props: {closed: 0}});
        extra.push({id: node.id + '_fault', from: gap + ':b', to: pin});
        if (node.type === 'OPAMP' && (f.pin || pins[1]) !== 'out' && ground) {
            // A floating input would leave the matrix without a DC path: it leaks to ground through 1 GOhm.
            added.push({id: node.id + '_leak', type: 'RESISTOR', props: {resistance: LEAK}});
            extra.push({id: node.id + '_leakw', from: node.id + '_leak:a', to: pin});
            extra.push({id: node.id + '_leakg', from: node.id + '_leak:b', to: ground.id + ':gnd'});
        }
        return node;
    });
    const wires = circuit.wires.map((w) => ({...w, from: moved.get(w.from) || w.from, to: moved.get(w.to) || w.to}));
    return {...circuit, nodes: nodes.concat(added), wires: wires.concat(extra)};
}
