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
 * Thyristor, triac and diac as triggered state models: a piecewise linear gate diode and a main path that is either
 * blocking or conducting. Mirrored by qtype_electrolab\local\thyristor_model.
 *
 * @module     filter_electrolab/engine/thyristor-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

export const THY_TYPES = ['SCR', 'TRIAC', 'DIAC'];
export const THY_PINS = {SCR: ['a', 'k', 'g'], TRIAC: ['mt1', 'mt2', 'g'], DIAC: ['a', 'b']};

export const THY_DEFAULTS = {
    SCR: {igt: 0.0002, ih: 0.005, vbo: 400, vt: 1, ron: 0.05, vgt: 0.7, rg: 50},
    TRIAC: {igt: 0.005, ih: 0.01, vbo: 600, vt: 1.1, ron: 0.05, vgt: 0.7, rg: 50},
    DIAC: {vbo: 32, dv: 5, ih: 0.001, ron: 10},
};

const GATE_RANGES = {igt: [1e-6, 1], ih: [1e-6, 1], vbo: [1, 1000], vt: [0, 5], ron: [0.001, 1000], vgt: [0.1, 5], rg: [1, 10000]};

export const THY_RANGES = {
    SCR: GATE_RANGES,
    TRIAC: GATE_RANGES,
    DIAC: {vbo: [5, 200], dv: [0, 50], ih: [1e-6, 1], ron: [0.1, 1000]},
};

export const THY_MODELS = {
    SCR: {
        '2N5064': {igt: 0.0002, ih: 0.005, vbo: 200, vt: 1, ron: 0.1},
        'C106D': {igt: 0.0002, ih: 0.003, vbo: 400, vt: 1.2, ron: 0.1},
        'BT151': {igt: 0.002, ih: 0.007, vbo: 500, vt: 1.1, ron: 0.025},
    },
    TRIAC: {
        'BT136': {igt: 0.011, ih: 0.005, vbo: 600, vt: 1.2, ron: 0.05},
        'BT137': {igt: 0.012, ih: 0.007, vbo: 600, vt: 1.1, ron: 0.03},
    },
    DIAC: {
        DB3: {vbo: 32, dv: 5, ih: 0.001, ron: 10},
    },
};

const R_BLOCKING = 1e8;
const EPS = 1e-9;

/**
 * The two main terminals: the voltage is measured from the first to the second.
 *
 * @param {string} type part type
 * @returns {string[]}
 */
export function mainPins(type) {
    return {SCR: ['a', 'k'], TRIAC: ['mt2', 'mt1'], DIAC: ['a', 'b']}[type];
}

/**
 * Pin the gate current returns through, or null for a diac.
 *
 * @param {string} type part type
 * @returns {string|null}
 */
function gateReturn(type) {
    return {SCR: 'k', TRIAC: 'mt1'}[type] || null;
}

/**
 * Initial state: main path blocking, gate diode open.
 *
 * @returns {{on: number, gate: number}} on and gate are 0, 1 (forward) or -1 (reverse)
 */
export function newThyristor() {
    return {on: 0, gate: 0};
}

/**
 * Voltage the conducting main path drops at zero current.
 *
 * @param {string} type part type
 * @param {object} p properties
 * @returns {number}
 */
function drop(type, p) {
    return type === 'DIAC' ? Math.max(0, p.vbo - p.dv) : p.vt;
}

/**
 * Current through the main path from the first main terminal to the second.
 *
 * @param {string} type part type
 * @param {object} p properties
 * @param {{on: number}} st state
 * @param {number} v voltage across the main path
 * @returns {number}
 */
function mainCurrent(type, p, st, v) {
    return st.on === 0 ? v / R_BLOCKING : (v - st.on * drop(type, p)) / p.ron;
}

/**
 * Current into the gate.
 *
 * @param {object} p properties
 * @param {{gate: number}} st state
 * @param {number} vg gate voltage
 * @returns {number}
 */
function gateCurrent(p, st, vg) {
    return st.gate === 0 ? 0 : (vg - st.gate * p.vgt) / p.rg;
}

/**
 * Piecewise linear branches of a part in its present state, each {from, to, g, offset}: the current from `from` to `to`
 * is g * (V(from) - V(to) - offset).
 *
 * @param {string} type part type
 * @param {object} p properties
 * @param {{on: number, gate: number}} st state
 * @returns {Array<{from: string, to: string, g: number, offset: number}>}
 */
export function thyristorBranches(type, p, st) {
    const [from, to] = mainPins(type);
    const out = [st.on === 0 ? {from, to, g: 1 / R_BLOCKING, offset: 0} :
        {from, to, g: 1 / p.ron, offset: st.on * drop(type, p)}];
    if (st.gate !== 0) {
        out.push({from: 'g', to: gateReturn(type), g: 1 / p.rg, offset: st.gate * p.vgt});
    }
    return out;
}

/**
 * Next state of the gate diode.
 *
 * @param {string} type part type
 * @param {object} p properties
 * @param {{gate: number}} st state
 * @param {number} vg gate voltage
 * @returns {number}
 */
function nextGate(type, p, st, vg) {
    if (st.gate !== 0) {
        return st.gate * gateCurrent(p, st, vg) < -EPS ? 0 : st.gate;
    }
    if (vg > p.vgt + EPS) {
        return 1;
    }
    return type === 'TRIAC' && vg < -p.vgt - EPS ? -1 : 0;
}

/**
 * Direction a blocking part turns on in, or 0: by breakover, or by gate current (a triac in quadrants I to III, so not
 * with a negative main voltage and a positive gate current).
 *
 * @param {string} type part type
 * @param {object} p properties
 * @param {number} v voltage across the main path
 * @param {number} ig gate current
 * @returns {number}
 */
function triggerDirection(type, p, v, ig) {
    const dir = v < 0 ? -1 : 1;
    if (type === 'SCR') {
        return v >= p.vbo || (v > EPS && ig >= p.igt) ? 1 : 0;
    }
    if (Math.abs(v) >= p.vbo) {
        return dir;
    }
    if (type !== 'TRIAC' || Math.abs(ig) < p.igt || Math.abs(v) <= EPS) {
        return 0;
    }
    return v > 0 || ig < 0 ? dir : 0;
}

/**
 * Update the gate diode and turn a blocking part on.
 *
 * @param {object} part {id, type, p, vOf} where vOf gives the voltage between two pins
 * @param {object} st state, mutated
 * @param {Set<string>} blocked parts that already dropped out in this solve, as id and direction
 * @returns {boolean} whether the state changed
 */
export function triggerThyristor(part, st, blocked) {
    const {id, type, p, vOf} = part;
    const ref = gateReturn(type);
    const vg = ref ? vOf('g', ref) : 0;
    if (ref) {
        const gate = nextGate(type, p, st, vg);
        if (gate !== st.gate) {
            st.gate = gate;
            return true;
        }
    }
    if (st.on !== 0) {
        return false;
    }
    const dir = triggerDirection(type, p, vOf(...mainPins(type)), ref ? gateCurrent(p, st, vg) : 0);
    if (dir === 0 || blocked.has(id + ':' + dir)) {
        return false;
    }
    st.on = dir;
    return true;
}

/**
 * Turn a conducting part off when its current is below the holding current. Called only when nothing else changed, so
 * that the rest of the circuit has settled around the conducting part.
 *
 * @param {object} part {id, type, p, vOf}
 * @param {object} st state, mutated
 * @param {Set<string>} blocked parts that dropped out in this solve, mutated
 * @returns {boolean} whether the state changed
 */
export function releaseThyristor(part, st, blocked) {
    const {id, type, p, vOf} = part;
    if (st.on === 0 || st.on * mainCurrent(type, p, st, vOf(...mainPins(type))) >= p.ih) {
        return false;
    }
    blocked.add(id + ':' + st.on);
    st.on = 0;
    return true;
}

/**
 * Readings of a part at the solved voltages.
 *
 * @param {string} type part type
 * @param {object} p properties
 * @param {{on: number, gate: number}} st state
 * @param {function} vOf voltage between two pins
 * @returns {{v: number, i: number, ig: number, power: number, on: boolean}}
 */
export function readThyristorValues(type, p, st, vOf) {
    const v = vOf(...mainPins(type));
    const i = mainCurrent(type, p, st, v);
    const ref = gateReturn(type);
    const vg = ref ? vOf('g', ref) : 0;
    const ig = ref ? gateCurrent(p, st, vg) : 0;
    return {v, i, ig, power: v * i + vg * ig, on: st.on !== 0};
}
