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
 * Logic gate with the voltage levels of a logic family: a behavioural model whose inputs keep their logic level between
 * the thresholds, and whose output is a voltage source against ground behind a resistance.
 * Mirrored by qtype_electrolab\local\logic_model; keep both in step.
 *
 * @module     filter_electrolab/engine/logic-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

export const LOGIC_TYPES = ['LOGIC_GATE'];
export const LOGIC_PINS = {LOGIC_GATE: ['a', 'b', 'y']};
export const LOGIC_DEFAULTS = {LOGIC_GATE: {kind: 3, family: 0, vcc: 5}};
export const LOGIC_RANGES = {LOGIC_GATE: {kind: [0, 6], family: [0, 2], vcc: [2, 15]}};
export const LOGIC_KINDS = ['NOT', 'AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'];
export const LOGIC_FAMILIES = ['74HC', '74LS', '4000'];

// Supply range of every family.
const SUPPLY = [[2, 6], [4.5, 5.5], [3, 15]];
// Input pull-up resistance of the TTL family: it sources about 0.4 mA from a low input and lets an open input read high.
const TTL_PULL = 11500;
const EPS = 1e-9;

/**
 * Whether kind and family are whole numbers and the supply voltage suits the family.
 *
 * @param {object} p properties with defaults applied, already inside their ranges
 * @returns {boolean}
 */
export function logicOk(p) {
    if (!Number.isInteger(p.kind) || !Number.isInteger(p.family)) {
        return false;
    }
    const [min, max] = SUPPLY[p.family];
    return p.vcc >= min && p.vcc <= max;
}

/**
 * Voltage levels and resistances of a gate.
 *
 * @param {object} p properties
 * @returns {{vil: number, vih: number, vol: number, voh: number, rol: number, roh: number, pull: number}}
 */
export function logicLevels(p) {
    if (p.family === 1) {
        return {vil: 0.8, vih: 2, vol: 0.25, voh: p.vcc - 1.6, rol: 25, roh: 120, pull: 1 / TTL_PULL};
    }
    const r = p.family === 0 ? 50 : 400;
    return {vil: 0.3 * p.vcc, vih: 0.7 * p.vcc, vol: 0, voh: p.vcc, rol: r, roh: r, pull: 0};
}

/**
 * Initial state: both inputs read low.
 *
 * @returns {{a: number, b: number}}
 */
export function newGate() {
    return {a: 0, b: 0};
}

/**
 * Logic function of a gate.
 *
 * @param {number} kind index into LOGIC_KINDS
 * @param {{a: number, b: number}} st input levels
 * @returns {number} 0 or 1
 */
export function gateOutput(kind, st) {
    const and = Math.min(st.a, st.b);
    const or = Math.max(st.a, st.b);
    const xor = or - and;
    return [1 - st.a, and, or, 1 - and, 1 - or, xor, 1 - xor][kind];
}

const inputsOf = (p) => (p.kind === 0 ? ['a'] : ['a', 'b']);

/**
 * Branches of a gate in its present state, each {pin, g, v}: a source of v volts against ground behind the conductance g.
 *
 * @param {object} p properties
 * @param {{a: number, b: number}} st state
 * @returns {Array<{pin: string, g: number, v: number}>}
 */
export function gateBranches(p, st) {
    const l = logicLevels(p);
    const high = gateOutput(p.kind, st) === 1;
    const out = [{pin: 'y', g: 1 / (high ? l.roh : l.rol), v: high ? l.voh : l.vol}];
    if (l.pull > 0) {
        inputsOf(p).forEach((pin) => out.push({pin, g: l.pull, v: p.vcc}));
    }
    return out;
}

/**
 * Take over the input levels of a solution; a voltage between the thresholds keeps the previous level.
 *
 * @param {object} p properties
 * @param {{a: number, b: number}} st state, mutated
 * @param {function(string): number} vOf voltage of a pin against ground
 * @returns {boolean} whether the state changed
 */
export function updateGate(p, st, vOf) {
    const l = logicLevels(p);
    let changed = false;
    inputsOf(p).forEach((pin) => {
        const v = vOf(pin);
        let next = st[pin];
        if (v >= l.vih - EPS) {
            next = 1;
        } else if (v <= l.vil + EPS) {
            next = 0;
        }
        changed = changed || next !== st[pin];
        st[pin] = next;
    });
    return changed;
}

/**
 * Readings of a gate at the solved voltages: the output voltage and current, and how each input voltage classifies.
 *
 * @param {object} p properties
 * @param {{a: number, b: number}} st state
 * @param {function(string): number} vOf voltage of a pin against ground
 * @returns {{v: number, i: number, inputs: string[], output: number}} inputs are '0', '1' or 'x' (between the thresholds)
 */
export function readGate(p, st, vOf) {
    const l = logicLevels(p);
    const [y] = gateBranches(p, st);
    const v = vOf('y');
    const inputs = inputsOf(p).map((pin) => {
        if (vOf(pin) >= l.vih - EPS) {
            return '1';
        }
        return vOf(pin) <= l.vil + EPS ? '0' : 'x';
    });
    return {v, i: (y.v - v) * y.g, inputs, output: gateOutput(p.kind, st)};
}
