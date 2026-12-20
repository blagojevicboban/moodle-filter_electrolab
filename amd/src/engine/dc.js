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
 * ElectroLab DC solver: validation and Modified Nodal Analysis (MNA) solver (docs/DC_SEMANTICS.md).
 *
 * @module     filter_electrolab/engine/dc
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {
    SEMI_TYPES, SEMI_PINS, SEMI_DEFAULTS, SEMI_RANGES, diodeEval, diodeLimit, bjtEval, bjtLimit, bjtRegion, mosEval,
    jfetEval, jfetLimit, TWO_JUNCTION_PINS,
    steplim,
} from './semi';
import {
    THY_TYPES, THY_PINS, THY_DEFAULTS, THY_RANGES, newThyristor, thyristorBranches, triggerThyristor, releaseThyristor,
    readThyristorValues,
} from './thyristor-lazy';
import {
    LOGIC_TYPES, LOGIC_PINS, LOGIC_DEFAULTS, LOGIC_RANGES, logicOk, newGate, gateBranches, updateGate, readGate,
} from './logic-lazy';
import {
    INSTRUMENT_TYPES, INSTRUMENT_PINS, INSTRUMENT_DEFAULTS, INSTRUMENT_RANGES, accuracy, precise, meterCurrent,
} from './instruments-lazy';
import {OPTO_TYPES, OPTO_PINS, OPTO_DEFAULTS, OPTO_RANGES, expandOpto} from './opto-lazy';
import {
    OPAMP_TYPES, OPAMP_PINS, OPAMP_DEFAULTS, OPAMP_RANGES, OPAMP_SWITCHES, opampGain, opampLagFactor, opampNextState,
    opampRailsOk,
} from './opamp';
import {
    REGULATOR_TYPES, REGULATOR_PINS, REGULATOR_DEFAULTS, REGULATOR_RANGES, REG_OFF, REG_ON, REG_DROPOUT, REG_LIMIT, REG_NAMES,
    regulatorOk, regulatorSign, regulatorNextState,
} from './regulator-lazy';
import {
    THREE_TYPES, THREE_PINS, THREE_DEFAULTS, THREE_RANGES, THREE_SWITCHES, expandThree,
} from './three';
import {
    PART_TYPES, PART_PINS, PART_DEFAULTS, PART_RANGES, EXTRA_DEFAULTS, EXTRA_RANGES, derivedOk, applyDerived, isTransformer,
    windingPins, windingProps,
} from './parts-lazy';
import {
    DEPENDENT_TYPES, DEPENDENT_PINS, DEPENDENT_DEFAULTS, DEPENDENT_RANGES, DEPENDENT_BRANCH_PINS, stampDependent, dependentCurrent,
} from './dependent-lazy';
import {applyFaults, faultValid} from './faults';

const SCHEMA = 'electrolab-v1';
const LIMITS = {nodes: 500, wires: 1000};
const GMIN = 1e-12;
const R_SWITCH_CLOSED = 0.001;
const PIVOT_EPS = 1e-12;
const LED_EPS = 1e-9;
const FUSE_EPS = 1e-9;
const LAMP_OVERLOAD = 1.2;
const OPEN_VOLTAGE = 1e6;
const OHM_OPEN = 1e9;
const MAX_NEWTON = 100;
const VNTOL = 1e-9;
// The first point of a transient run holds the capacitors with a very large conductance; the solve is then so
// ill-conditioned that the junction voltages carry noise of about a microvolt, so they get a looser tolerance there.
const VNTOL_INIT = 1e-5;
const RELTOL = 1e-9;
const FORWARD_CURRENT = 1e-5;

export const TYPES = [
    'VOLTAGE_SOURCE', 'CURRENT_SOURCE', 'GROUND', 'RESISTOR', 'POTENTIOMETER', 'SWITCH', 'SWITCH_SPDT', 'LAMP',
    'FUSE', 'LED', 'VOLTMETER', 'AMMETER', 'WATTMETER', 'OHMMETER', 'CAPACITOR', 'INDUCTOR', 'WAVE_SOURCE',
    'SWITCH_TIMED', 'TRANSFORMER', 'JUNCTION', ...OPAMP_TYPES, ...REGULATOR_TYPES, ...SEMI_TYPES,
    ...PART_TYPES, ...DEPENDENT_TYPES, ...THREE_TYPES, ...THY_TYPES,
    ...OPTO_TYPES, ...LOGIC_TYPES, ...INSTRUMENT_TYPES,
];

// Parts that carry a measured or source current through a branch row of the MNA matrix.
const BRANCH_PINS = {
    VOLTAGE_SOURCE: ['p', 'n'],
    AMMETER: ['p', 'n'],
    WATTMETER: ['ip', 'in'],
    WAVE_SOURCE: ['p', 'n'],
    INDUCTOR: ['a', 'b'],
    OPAMP: ['out', null],
    REGULATOR: ['in', 'out'],
    BATTERY: ['p', 'n'],
    ...DEPENDENT_BRANCH_PINS,
};

// Parts whose power is the product of their voltage and current readings.
const POWER_TYPES = [
    'VOLTAGE_SOURCE', 'CURRENT_SOURCE', 'RESISTOR', 'SWITCH', 'SWITCH_SPDT', 'LAMP', 'FUSE', 'LED', 'WATTMETER',
    'CAPACITOR', 'INDUCTOR', 'WAVE_SOURCE', 'SWITCH_TIMED', 'OPAMP', 'BATTERY',
    ...DEPENDENT_TYPES,
];

const PINS = {
    VOLTAGE_SOURCE: ['p', 'n'],
    CURRENT_SOURCE: ['p', 'n'],
    GROUND: ['gnd'],
    // A branching point of wires: it has no equations, the wires on its pin are one net.
    JUNCTION: ['n'],
    RESISTOR: ['a', 'b'],
    POTENTIOMETER: ['a', 'w', 'b'],
    SWITCH: ['a', 'b'],
    SWITCH_SPDT: ['c', 'a', 'b'],
    LAMP: ['a', 'b'],
    FUSE: ['a', 'b'],
    LED: ['a', 'k'],
    VOLTMETER: ['p', 'n'],
    AMMETER: ['p', 'n'],
    WATTMETER: ['vp', 'vn', 'ip', 'in'],
    OHMMETER: ['p', 'n'],
    CAPACITOR: ['a', 'b'],
    INDUCTOR: ['a', 'b'],
    WAVE_SOURCE: ['p', 'n'],
    SWITCH_TIMED: ['a', 'b'],
    TRANSFORMER: ['p1', 'p2', 's1', 's2'],
    ...OPAMP_PINS,
    ...REGULATOR_PINS,
    ...SEMI_PINS,
    ...THREE_PINS,
    ...PART_PINS,
    ...DEPENDENT_PINS,
    ...THY_PINS,
    ...OPTO_PINS,
    ...LOGIC_PINS,
    ...INSTRUMENT_PINS,
};

/**
 * Pins of a DC component, or null if not a DC component with pins.
 *
 * @param {object} node circuit node
 * @returns {string[]|null}
 */
export function pinsOf(node) {
    return (node && PINS[node.type]) ? PINS[node.type] : null;
}

const DEFAULT_PROPS = {
    VOLTAGE_SOURCE: {voltage: 5},
    CURRENT_SOURCE: {current: 0.01},
    RESISTOR: {resistance: 1000, ...EXTRA_DEFAULTS.RESISTOR},
    POTENTIOMETER: {resistance: 10000, position: 0.5},
    SWITCH: {closed: 1},
    SWITCH_SPDT: {pos: 0},
    LAMP: {resistance: 60, ratedPower: 2.4},
    FUSE: {ratedCurrent: 0.5},
    LED: {vf: 2, rOn: 20, maxCurrent: 0.03},
    CAPACITOR: {capacitance: 1e-6, v0: 0},
    INDUCTOR: {inductance: 1e-3, i0: 0, ...EXTRA_DEFAULTS.INDUCTOR},
    WAVE_SOURCE: {shape: 0, amplitude: 5, offset: 0, frequency: 1000, duty: 0.5, phase: 0},
    SWITCH_TIMED: {closed: 0, t1: 0.001, t2: -1},
    TRANSFORMER: {l1: 0.1, ratio: 1, k: 0.99, ideal: 0},
    OHMMETER: {mode: 0},
    ...OPAMP_DEFAULTS,
    ...REGULATOR_DEFAULTS,
    ...SEMI_DEFAULTS,
    ...THREE_DEFAULTS,
    ...PART_DEFAULTS,
    ...DEPENDENT_DEFAULTS,
    ...THY_DEFAULTS,
    ...OPTO_DEFAULTS,
    ...LOGIC_DEFAULTS,
    ...INSTRUMENT_DEFAULTS,
};

// Allowed range [min, max] of every numeric property; switch positions must be 0 or 1.
const RANGES = {
    VOLTAGE_SOURCE: {voltage: [0, 100]},
    CURRENT_SOURCE: {current: [0, 10]},
    RESISTOR: {resistance: [0.1, 10000000], ...EXTRA_RANGES.RESISTOR},
    POTENTIOMETER: {resistance: [1, 10000000], position: [0, 1]},
    LAMP: {resistance: [0.1, 100000], ratedPower: [0.001, 10000]},
    FUSE: {ratedCurrent: [0.001, 100]},
    LED: {vf: [0.1, 10], rOn: [1, 10000], maxCurrent: [0.001, 1]},
    CAPACITOR: {capacitance: [1e-12, 1], v0: [-1000, 1000]},
    INDUCTOR: {inductance: [1e-9, 100], i0: [-100, 100], ...EXTRA_RANGES.INDUCTOR},
    WAVE_SOURCE: {
        shape: [0, 3], amplitude: [0, 1000], offset: [-100, 100], frequency: [0.001, 1e8], duty: [0, 1], phase: [-360, 360],
    },
    SWITCH_TIMED: {t1: [-1, 1e6], t2: [-1, 1e6]},
    TRANSFORMER: {l1: [1e-9, 100], ratio: [0.01, 100], k: [0.01, 0.9999]},
    ...OPAMP_RANGES,
    ...REGULATOR_RANGES,
    ...SEMI_RANGES,
    ...THREE_RANGES,
    ...PART_RANGES,
    ...DEPENDENT_RANGES,
    ...THY_RANGES,
    ...OPTO_RANGES,
    ...LOGIC_RANGES,
    ...INSTRUMENT_RANGES,
};
const SWITCH_PROPS = {
    SWITCH: 'closed', SWITCH_SPDT: 'pos', SWITCH_TIMED: 'closed', TRANSFORMER: 'ideal', AUTOTRANSFORMER: 'ideal', OHMMETER: 'mode',
    VOLTMETER: 'display', AMMETER: 'display',
};
const WAVE_SHAPES = ['sine', 'square', 'triangle', 'pulse'];

/**
 * Default property values for a DC node.
 *
 * @param {object} node circuit node
 * @returns {object}
 */
export function propsOf(node) {
    const defaults = node && DEFAULT_PROPS[node.type];
    if (!defaults) {
        return {};
    }
    const p = node.props || {};
    const out = {};
    Object.keys(defaults).forEach((key) => {
        out[key] = p[key] === undefined ? defaults[key] : p[key];
    });
    return out;
}

/**
 * Check a finite numeric property against bounds.
 *
 * @param {*} value candidate
 * @param {number} min minimum
 * @param {number} max maximum
 * @returns {boolean}
 */
function inRange(value, min, max) {
    return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

/**
 * Validate properties of one DC node.
 *
 * @param {object} node circuit node
 * @returns {string|null} error code or null
 */
function checkProps(node) {
    const p = propsOf(node);
    const ranges = RANGES[node.type] || {};
    for (const key of Object.keys(ranges)) {
        if (!inRange(p[key], ranges[key][0], ranges[key][1])) {
            return 'bad_prop';
        }
    }
    const sw = SWITCH_PROPS[node.type];
    if (node.type === 'WAVE_SOURCE' && !Number.isInteger(p.shape)) {
        return 'bad_prop';
    }
    const flags = (THREE_SWITCHES[node.type] || OPAMP_SWITCHES[node.type] || []).concat(sw ? [sw] : []);
    if ((node.type === 'OPAMP' && !opampRailsOk(p)) || (node.type === 'REGULATOR' && !regulatorOk(p)) ||
            (node.type === 'LOGIC_GATE' && !logicOk(p)) || !derivedOk(node.type, p)) {
        return 'bad_prop';
    }
    return flags.some((key) => p[key] !== 0 && p[key] !== 1) ? 'bad_prop' : null;
}

/**
 * Structural validation of a DC circuit.
 *
 * @param {object} circuit parsed circuit
 * @returns {string|null} error code or null
 */
export function validateCircuit(circuit) {
    if (!circuit || circuit.schema !== SCHEMA ||
            !Array.isArray(circuit.nodes) || !Array.isArray(circuit.wires)) {
        return 'schema';
    }
    if (circuit.nodes.length > LIMITS.nodes || circuit.wires.length > LIMITS.wires) {
        return 'limit';
    }
    const byId = new Map();
    for (const node of circuit.nodes) {
        if (!PINS[node.type] && node.type !== 'NOTE') {
            return 'unknown_type';
        }
        if (byId.has(node.id)) {
            return 'duplicate_id';
        }
        byId.set(node.id, node);
        const propErr = checkProps(node);
        if (propErr) {
            return propErr;
        }
        if (!faultValid(node)) {
            return 'bad_fault';
        }
    }
    const wireIds = new Set();
    for (const wire of circuit.wires) {
        if (wireIds.has(wire.id)) {
            return 'duplicate_id';
        }
        wireIds.add(wire.id);
        if (wire.from === wire.to) {
            return 'bad_pin';
        }
        const [fromId, fromPin] = String(wire.from).split(':');
        const [toId, toPin] = String(wire.to).split(':');
        const fromPins = PINS[byId.get(fromId)?.type];
        const toPins = PINS[byId.get(toId)?.type];
        if (!fromPins || !toPins || !fromPins.includes(fromPin) || !toPins.includes(toPin)) {
            return 'bad_pin';
        }
    }
    return null;
}

/**
 * Instantaneous value of a wave source.
 *
 * @param {object} p wave source properties
 * @param {number} t time in seconds
 * @returns {number} volts
 */
export function waveValue(p, t) {
    const x = p.frequency * t + p.phase / 360;
    const frac = x - Math.floor(x);
    switch (WAVE_SHAPES[p.shape]) {
        case 'square':
            return p.offset + (frac < p.duty ? p.amplitude : -p.amplitude);
        case 'triangle':
            return p.offset + p.amplitude * (frac < 0.5 ? 4 * frac - 1 : 3 - 4 * frac);
        case 'pulse':
            return p.offset + (frac < p.duty ? p.amplitude : 0);
        default:
            return p.offset + p.amplitude * Math.sin(2 * Math.PI * x);
    }
}

/**
 * Whether a switch conducts: a plain switch by its property, a timed one by its schedule at the start of the step.
 *
 * @param {object} node SWITCH or SWITCH_TIMED node
 * @param {object|null} tran transient context or null
 * @returns {boolean}
 */
function switchClosed(node, tran) {
    const p = propsOf(node);
    let closed = p.closed === 1;
    if (node.type === 'SWITCH_TIMED') {
        const t = tran ? tran.ts : 0;
        closed = (p.t1 >= 0 && t >= p.t1) ? !closed : closed;
        closed = (p.t2 >= 0 && t >= p.t2) ? !closed : closed;
    }
    return closed;
}

/**
 * Round to 6 decimal places and normalise -0 to 0.
 *
 * @param {number} v number
 * @returns {number}
 */
function round6(v) {
    const r = Math.round(v * 1e6) / 1e6;
    return r === 0 ? 0 : r;
}

/**
 * Build electrical nets using union-find; net 0 is ground.
 *
 * @param {object} circuit validated DC circuit
 * @returns {{hasGround: boolean, pinNet: Map<string, number>, netCount: number}}
 */
function buildNets(circuit) {
    const parent = new Map();
    const find = (k) => {
        let cur = k;
        while (parent.get(cur) !== cur) {
            cur = parent.get(cur);
        }
        let p = k;
        while (p !== cur) {
            const nxt = parent.get(p);
            parent.set(p, cur);
            p = nxt;
        }
        return cur;
    };
    const union = (a, b) => {
        const ra = find(a);
        const rb = find(b);
        if (ra !== rb) {
            parent.set(rb, ra);
        }
    };
    const allPins = [];
    const grounds = [];
    for (const node of circuit.nodes) {
        const pins = PINS[node.type] || [];
        for (const pin of pins) {
            const key = node.id + ':' + pin;
            parent.set(key, key);
            allPins.push(key);
            if (node.type === 'GROUND') {
                grounds.push(key);
            }
        }
    }
    if (!grounds.length) {
        return {hasGround: false, pinNet: new Map(), netCount: 0};
    }
    for (let i = 1; i < grounds.length; i++) {
        union(grounds[0], grounds[i]);
    }
    for (const wire of circuit.wires) {
        union(wire.from, wire.to);
    }
    const gndRoot = find(grounds[0]);
    const rootToNet = new Map([[gndRoot, 0]]);
    let nextNet = 1;
    const pinNet = new Map();
    for (const key of allPins) {
        const r = find(key);
        if (!rootToNet.has(r)) {
            rootToNet.set(r, nextNet++);
        }
        pinNet.set(key, rootToNet.get(r));
    }
    return {hasGround: true, pinNet, netCount: nextNet - 1};
}

/**
 * Gaussian elimination with partial pivoting on an S x S matrix A and vector b.
 *
 * @param {number[][]} a matrix (mutated)
 * @param {number[]} b right-hand side (mutated)
 * @returns {number[]|null} solution vector or null when singular
 */
function solveLinear(a, b) {
    const n = b.length;
    for (let k = 0; k < n; k++) {
        let pivot = k;
        let best = Math.abs(a[k][k]);
        for (let i = k + 1; i < n; i++) {
            const val = Math.abs(a[i][k]);
            if (val > best) {
                best = val;
                pivot = i;
            }
        }
        if (best < PIVOT_EPS) {
            return null;
        }
        if (pivot !== k) {
            const tmpRow = a[k];
            a[k] = a[pivot];
            a[pivot] = tmpRow;
            const tmpB = b[k];
            b[k] = b[pivot];
            b[pivot] = tmpB;
        }
        const diag = a[k][k];
        for (let i = k + 1; i < n; i++) {
            const factor = a[i][k] / diag;
            if (factor === 0) {
                continue;
            }
            for (let j = k + 1; j < n; j++) {
                a[i][j] -= factor * a[k][j];
            }
            b[i] -= factor * b[k];
        }
    }
    const x = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
        let sum = b[i];
        for (let j = i + 1; j < n; j++) {
            sum -= a[i][j] * x[j];
        }
        x[i] = sum / a[i][i];
    }
    return x;
}

/**
 * Stamp a conductance G between nets na and nb (0 = ground).
 *
 * @param {number[][]} a MNA matrix
 * @param {number} na net index of terminal a
 * @param {number} nb net index of terminal b
 * @param {number} g conductance in Siemens
 */
function stampConductance(a, na, nb, g) {
    if (na > 0) {
        a[na - 1][na - 1] += g;
    }
    if (nb > 0) {
        a[nb - 1][nb - 1] += g;
    }
    if (na > 0 && nb > 0) {
        a[na - 1][nb - 1] -= g;
        a[nb - 1][na - 1] -= g;
    }
}

/**
 * Stamp a current of i amperes flowing out of net na into net nb through an ideal source.
 *
 * @param {number[]} b right-hand side
 * @param {number} na net the current leaves (current flows out of this terminal into the circuit)
 * @param {number} nb net the current returns to
 * @param {number} i current in amperes
 */
function stampCurrent(b, na, nb, i) {
    if (na > 0) {
        b[na - 1] += i;
    }
    if (nb > 0) {
        b[nb - 1] -= i;
    }
}

/**
 * Stamp one row of a nonlinear device: current into the terminal at net row = ieq + sum g * (V_p - V_n).
 *
 * @param {object} ctx solver context
 * @param {number} row net index of the terminal (0 = ground, nothing to stamp)
 * @param {Array<{p: number, n: number, g: number}>} terms linearised dependencies on voltage differences
 * @param {number} ieq constant part of the linearised current
 */
function stampTerminal(ctx, row, terms, ieq) {
    if (row <= 0) {
        return;
    }
    for (const t of terms) {
        if (t.p > 0) {
            ctx.a[row - 1][t.p - 1] += t.g;
        }
        if (t.n > 0) {
            ctx.a[row - 1][t.n - 1] -= t.g;
        }
    }
    ctx.b[row - 1] -= ieq;
}

/**
 * Polarity of a transistor: +1 for NPN, NMOS and NJFET, -1 for PNP, PMOS and PJFET.
 *
 * @param {string} type part type
 * @returns {number}
 */
function polarity(type) {
    return type === 'PNP' || type === 'PMOS' || type === 'PJFET' ? -1 : 1;
}

/**
 * Currents and derivatives of a bipolar or junction field-effect transistor at its two junction voltages.
 *
 * @param {object} node NPN, PNP, NJFET or PJFET node
 * @param {number[]} v junction voltages normalised to NPN / N-channel polarity
 * @returns {object} result of bjtEval or jfetEval
 */
function twoJunctionEval(node, v) {
    if (node.type === 'NPN' || node.type === 'PNP') {
        return bjtEval(propsOf(node), v[0], v[1]);
    }
    return jfetEval(propsOf(node), polarity(node.type), v[0], v[1]);
}

/**
 * Stamp the Newton companion model of a diode, bipolar or field-effect transistor at its junction voltages.
 *
 * @param {object} ctx solver context with the nl map of junction voltages
 * @param {object} node circuit node
 * @param {Function} net pin name to net index
 */
function stampSemi(ctx, node, net) {
    const {a, b} = ctx;
    const p = propsOf(node);
    const v = ctx.nl.get(node.id);
    const s = polarity(node.type);
    if (SEMI_PINS[node.type].length === 2) {
        const ev = diodeEval(node.type, p, v[0]);
        stampConductance(a, net('a'), net('k'), ev.g);
        stampCurrent(b, net('a'), net('k'), -(ev.i - ev.g * v[0]));
    } else if (TWO_JUNCTION_PINS[node.type]) {
        // Names of the bipolar transistor: base, collector and emitter stand for gate, drain and source of a JFET.
        const ev = twoJunctionEval(node, v);
        const [nb, nc, ne] = TWO_JUNCTION_PINS[node.type].map(net);
        const be = {p: nb, n: ne};
        const bc = {p: nb, n: nc};
        const ieqC = s * (ev.ic - ev.dIcBe * v[0] - ev.dIcBc * v[1]);
        const ieqB = s * (ev.ib - ev.dIbBe * v[0] - ev.dIbBc * v[1]);
        stampTerminal(ctx, nc, [{...be, g: ev.dIcBe}, {...bc, g: ev.dIcBc}], ieqC);
        stampTerminal(ctx, nb, [{...be, g: ev.dIbBe}, {...bc, g: ev.dIbBc}], ieqB);
        stampTerminal(ctx, ne, [{...be, g: -(ev.dIcBe + ev.dIbBe)}, {...bc, g: -(ev.dIcBc + ev.dIbBc)}], -(ieqC + ieqB));
    } else {
        const ev = mosEval(p, v[0], v[1]);
        const [ng, nd, ns] = [net('g'), net('d'), net('s')];
        const ieq = s * (ev.ids - ev.gm * v[0] - ev.gds * v[1]);
        const gs = {p: ng, n: ns};
        const ds = {p: nd, n: ns};
        stampTerminal(ctx, nd, [{...gs, g: ev.gm}, {...ds, g: ev.gds}], ieq);
        stampTerminal(ctx, ns, [{...gs, g: -ev.gm}, {...ds, g: -ev.gds}], -ieq);
    }
}

/**
 * Companion coefficients of a capacitor or inductor for the current time step.
 *
 * @param {object} tran transient context {dt, trap, cap, ind}
 * @param {object} p part properties
 * @param {boolean} isCap true for a capacitor
 * @returns {{g: number, trap: boolean}}
 */
function companion(tran, p, isCap) {
    const k = tran.trap ? 2 : 1;
    return {g: isCap ? k * p.capacitance / tran.dt : tran.dt / (k * p.inductance), trap: tran.trap};
}

/**
 * Stamp the companion model of a capacitor: open in DC, conductance plus current source in a transient step.
 *
 * @param {object} ctx solver context
 * @param {object} node CAPACITOR node
 * @param {Function} net pin name to net index
 */
function stampCapacitor(ctx, node, net) {
    if (!ctx.tran) {
        return;
    }
    const st = ctx.tran.cap.get(node.id);
    const {g, trap} = companion(ctx.tran, propsOf(node), true);
    stampConductance(ctx.a, net('a'), net('b'), g);
    stampCurrent(ctx.b, net('a'), net('b'), g * st.v + (trap ? st.i : 0));
}

/**
 * Stamp the companion model of an inductor in a transient step (in DC it is a branch row, see solveStep).
 *
 * @param {object} ctx solver context
 * @param {object} node INDUCTOR node
 * @param {Function} net pin name to net index
 */
function stampInductor(ctx, node, net) {
    if (!ctx.tran) {
        return;
    }
    const st = ctx.tran.ind.get(node.id);
    const {g, trap} = companion(ctx.tran, propsOf(node), false);
    stampConductance(ctx.a, net('a'), net('b'), g);
    stampCurrent(ctx.b, net('a'), net('b'), -(st.i + (trap ? g * st.v : 0)));
}

const G_SECONDARY = 1e-8;

/**
 * Companion model of the coupled coils of a transformer in a transient step: i = ieq + g v for the two windings.
 *
 * @param {object} tran transient context {dt, trap, tr}
 * @param {object} node TRANSFORMER node
 * @returns {{g11: number, g12: number, g22: number, i1: number, i2: number}}
 */
function coupled(tran, node) {
    const p = windingProps(node, propsOf(node));
    const l2 = p.l1 / (p.ratio * p.ratio);
    const m = p.k * Math.sqrt(p.l1 * l2);
    const h = (tran.trap ? tran.dt / 2 : tran.dt) / (p.l1 * l2 - m * m);
    const g11 = h * l2;
    const g12 = -h * m;
    const g22 = h * p.l1;
    const st = tran.tr.get(node.id);
    const t = tran.trap ? 1 : 0;
    return {g11, g12, g22, i1: st.i1 + t * (g11 * st.v1 + g12 * st.v2), i2: st.i2 + t * (g12 * st.v1 + g22 * st.v2)};
}

/**
 * Stamp a transformer: plain wire in DC, coupled coils in a transient step (the ideal model is a branch row, see
 * stampIdealTransformer).
 *
 * @param {object} ctx solver context
 * @param {object} node transformer node
 * @param {Function} net pin name to net index
 */
function stampTransformer(ctx, node, net) {
    const [p1, p2, s1, s2] = windingPins(node);
    if (!ctx.tran) {
        stampConductance(ctx.a, net(p1), net(p2), 1 / R_SWITCH_CLOSED);
        stampConductance(ctx.a, net(s1), net(s2), 1 / R_SWITCH_CLOSED);
        return;
    }
    if (propsOf(node).ideal === 1) {
        return;
    }
    const c = coupled(ctx.tran, node);
    const windings = [[p1, p2], [s1, s2]];
    stampConductance(ctx.a, net(p1), net(p2), c.g11);
    stampConductance(ctx.a, net(s1), net(s2), c.g22);
    // An isolated secondary has no defined potential while the parts behind it block: a weak path to ground fixes it.
    [s1, s2].forEach((pin) => stampConductance(ctx.a, net(pin), 0, G_SECONDARY));
    // The mutual terms: the current of one winding that the voltage of the other one drives.
    windings.forEach(([from, to], k) => {
        const [cp, cn] = windings[1 - k];
        [[net(from), 1], [net(to), -1]].forEach(([row, rs]) => {
            [[net(cp), 1], [net(cn), -1]].forEach(([col, cs]) => {
                if (row > 0 && col > 0) {
                    ctx.a[row - 1][col - 1] += rs * cs * c.g12;
                }
            });
        });
    });
    stampCurrent(ctx.b, net(p1), net(p2), -c.i1);
    stampCurrent(ctx.b, net(s1), net(s2), -c.i2);
}

/**
 * Branch row of an ideal transformer in a transient step: V1 = n V2 and the secondary current is -n times the primary one.
 *
 * @param {object} ctx solver context {a, pinNet}
 * @param {object} node TRANSFORMER node
 * @param {number} row index of its branch row (the primary current)
 */
function stampIdealTransformer(ctx, node, row) {
    const n = windingProps(node, propsOf(node)).ratio;
    const [p1, p2, s1, s2] = windingPins(node);
    [[p1, 1], [p2, -1], [s1, -n], [s2, n]].forEach(([pin, k]) => {
        const net = ctx.pinNet.get(node.id + ':' + pin);
        if (net > 0) {
            ctx.a[net - 1][row] += k;
            ctx.a[row][net - 1] += k;
        }
    });
}

/**
 * Stamp the output branch of a regulator (from `in` to `out`) and its quiescent current from `in` to `gnd`.
 *
 * @param {object} ctx solver context {a, b, pinNet}
 * @param {object} node REGULATOR node
 * @param {number} row index of its branch row (the output current)
 * @param {number} state regulator state
 * @param {boolean} zeroed true when all sources are zeroed (ohmmeter probe): the regulator is then open
 */
function stampRegulator(ctx, node, row, state, zeroed) {
    const {a, b, pinNet} = ctx;
    const p = propsOf(node);
    const s = regulatorSign(p);
    const [vin, vgnd, vout] = ['in', 'gnd', 'out'].map((pin) => pinNet.get(node.id + ':' + pin));
    const add = (r, c, k) => {
        if (r >= 0 && c >= 0) {
            a[r][c] += k;
        }
    };
    add(vin - 1, row, 1);
    add(vout - 1, row, -1);
    const use = zeroed ? REG_OFF : state;
    if (use === REG_ON) {
        add(row, vout - 1, 1);
        add(row, vgnd - 1, -1);
        b[row] = p.vout;
    } else if (use === REG_DROPOUT) {
        add(row, vout - 1, 1);
        add(row, vin - 1, -1);
        b[row] = -s * p.vdrop;
    } else {
        a[row][row] = 1;
        b[row] = use === REG_LIMIT ? s * p.ilim : 0;
    }
    if (use !== REG_OFF) {
        stampCurrent(b, vgnd, vin, s * p.iq);
    }
}

/**
 * Stamp the branches of a thyristor, triac or diac in its present state; blocking when there are no states.
 *
 * @param {object} ctx solver context {a, b, thy}
 * @param {object} node circuit node
 * @param {Function} net net index of a pin
 * @param {object} p properties
 */
function stampThyristor(ctx, node, net, p) {
    const st = ctx.thy ? ctx.thy.get(node.id) : newThyristor();
    for (const branch of thyristorBranches(node.type, p, st)) {
        stampConductance(ctx.a, net(branch.from), net(branch.to), branch.g);
        stampCurrent(ctx.b, net(branch.from), net(branch.to), branch.g * branch.offset);
    }
}

/**
 * Stamp the output of a logic gate and the pull-ups of its TTL inputs; with all sources zeroed only the resistances.
 *
 * @param {object} ctx solver context {a, b, thy, zero}
 * @param {object} node circuit node
 * @param {Function} net net index of a pin
 * @param {object} p properties
 */
function stampGate(ctx, node, net, p) {
    const st = ctx.thy ? ctx.thy.get(node.id) : newGate();
    for (const branch of gateBranches(p, st)) {
        stampConductance(ctx.a, net(branch.pin), 0, branch.g);
        if (!ctx.zero) {
            stampCurrent(ctx.b, net(branch.pin), 0, branch.g * branch.v);
        }
    }
}

/**
 * Stamp a transformer, thyristor, triac, diac or logic gate.
 *
 * @param {object} ctx solver context
 * @param {object} node circuit node
 * @param {Function} net net index of a pin
 * @param {object} p properties
 * @returns {boolean} false for another part
 */
function stampCoupled(ctx, node, net, p) {
    if (isTransformer(node)) {
        stampTransformer(ctx, node, net);
    } else if (THY_TYPES.includes(node.type)) {
        stampThyristor(ctx, node, net, p);
    } else if (node.type === 'LOGIC_GATE') {
        stampGate(ctx, node, net, p);
    } else {
        return false;
    }
    return true;
}

/**
 * Stamp the conductances and sources of every non-branch part.
 *
 * @param {object} ctx solver context {a, b, pinNet, leds, fuses, nl, zero}
 * @param {object} node circuit node
 */
function stampNode(ctx, node) {
    const {a, b, pinNet} = ctx;
    const net = (pin) => pinNet.get(node.id + ':' + pin);
    const p = propsOf(node);
    const gClosed = 1 / R_SWITCH_CLOSED;
    const fixed = fixedConductance(node.type, p);
    if (fixed) {
        stampConductance(a, net(fixed[0]), net(fixed[1]), fixed[2]);
        return;
    }
    if (stampCoupled(ctx, node, net, p)) {
        return;
    }
    switch (node.type) {
        case 'POTENTIOMETER':
            stampConductance(a, net('a'), net('w'), 1 / Math.max(p.resistance * p.position, R_SWITCH_CLOSED));
            stampConductance(a, net('w'), net('b'), 1 / Math.max(p.resistance * (1 - p.position), R_SWITCH_CLOSED));
            break;
        case 'SWITCH':
        case 'SWITCH_TIMED':
            if (switchClosed(node, ctx.tran)) {
                stampConductance(a, net('a'), net('b'), gClosed);
            }
            break;
        case 'CAPACITOR':
            stampCapacitor(ctx, node, net);
            break;
        case 'INDUCTOR':
            stampInductor(ctx, node, net);
            break;
        case 'SWITCH_SPDT':
            stampConductance(a, net('c'), net(p.pos === 0 ? 'a' : 'b'), gClosed);
            break;
        case 'FUSE':
            if (!ctx.fuses.get(node.id)) {
                stampConductance(a, net('a'), net('b'), gClosed);
            }
            break;
        case 'CURRENT_SOURCE':
            if (!ctx.zero) {
                stampCurrent(b, net('p'), net('n'), p.current);
            }
            break;
        case 'LED':
            if (ctx.leds.get(node.id)) {
                stampConductance(a, net('a'), net('k'), 1 / p.rOn);
                stampCurrent(b, net('a'), net('k'), p.vf / p.rOn);
            }
            break;
        default:
            if (SEMI_TYPES.includes(node.type) && ctx.nl && !ctx.zero) {
                stampSemi(ctx, node, net);
            }
            break;
    }
}

/**
 * The conductance of a part that is only a resistance: a resistor, a lamp or a voltmeter with an internal resistance.
 *
 * @param {string} type part type
 * @param {object} p properties
 * @returns {Array|null} [pin, pin, conductance] or null for other parts
 */
function fixedConductance(type, p) {
    if (type === 'VOLTMETER') {
        return ['p', 'n', meterCurrent(1, p.rv)];
    }
    return type === 'RESISTOR' || type === 'LAMP' ? ['a', 'b', 1 / p.resistance] : null;
}

/**
 * Assemble and solve the linear MNA system for given LED ON states and blown fuses.
 *
 * @param {object} circuit validated DC circuit
 * @param {Map<string, number>} pinNet net index by pin key
 * @param {number} netCount number of non-ground nets
 * @param {object[]} branches nodes that need a branch current row
 * @param {Map<string, boolean>} leds whether each LED is conducting
 * @param {Map<string, boolean>} fuses whether each fuse is blown
 * @param {{p: number, n: number}|null} probe nets to inject a 1 A test current into (all sources zeroed), or null
 * @param {Map<string, number[]>|null} nl junction voltages of the nonlinear parts, or null when there are none
 * @param {number} shunt extra conductance from every net to ground (Gmin stepping)
 * @param {object|null} tran transient context {t, ts, dt, trap, cap, ind, op, init} or null for a DC solution
 * @param {Map<string, number>|null} ops state of each op-amp: 0 linear, 1 saturated high, -1 saturated low
 * @param {number} unit when not negative: solve for a unit right-hand side in this row only (response of the circuit to a
 *     small voltage added to that op-amp's controlled source), used to test the stability of a linear op-amp
 * @param {Map<string, number>|null} regs state of each voltage regulator
 * @param {Map<string, object>|null} thy state of each thyristor, triac and diac
 * @returns {number[]|null} solution vector [V1..VN, Ib0..IbM-1] or null
 */
function solveStep(circuit, pinNet, netCount, branches, leds, fuses, probe = null, nl = null, shunt = 0,
        tran = null, ops = null, unit = -1, regs = null, thy = null) {
    const size = netCount + branches.length;
    const a = Array.from({length: size}, () => new Array(size).fill(0));
    const b = new Array(size).fill(0);
    for (let i = 0; i < netCount; i++) {
        a[i][i] += GMIN + shunt;
    }
    const ctx = {a, b, pinNet, leds, fuses, nl, tran, thy, zero: probe !== null};
    for (const node of circuit.nodes) {
        stampNode(ctx, node);
        if (node.type === 'VCCS') {
            stampDependent(a, pinNet, node, propsOf(node));
        }
    }
    branches.forEach((node, idx) => {
        const row = netCount + idx;
        if (node.type === 'OPAMP') {
            stampOpamp(ctx, node, row, ops ? ops.get(node.id) : 0, probe !== null);
            return;
        }
        if (node.type === 'REGULATOR') {
            stampRegulator(ctx, node, row, regs ? regs.get(node.id) : REG_ON, probe !== null);
            return;
        }
        if (isTransformer(node)) {
            stampIdealTransformer(ctx, node, row);
            return;
        }
        const [pinP, pinN] = BRANCH_PINS[node.type];
        const np = pinNet.get(node.id + ':' + pinP);
        const nn = pinNet.get(node.id + ':' + pinN);
        if (np > 0) {
            a[np - 1][row] += 1;
            a[row][np - 1] += 1;
        }
        if (nn > 0) {
            a[nn - 1][row] -= 1;
            a[row][nn - 1] -= 1;
        }
        b[row] = probe ? 0 : sourceVoltage(node, tran);
        if (node.type === 'BATTERY') {
            // The terminal voltage is the EMF minus the drop on the internal resistance.
            a[row][row] -= propsOf(node).rint;
        }
        if (node.type === 'AMMETER') {
            a[row][row] -= propsOf(node).ri;
        }
        stampDependent(a, pinNet, node, propsOf(node), row);
    });
    if (probe) {
        stampCurrent(b, probe.p, probe.n, 1);
    }
    if (unit >= 0) {
        b.fill(0);
        b[unit] = 1;
    }
    return solveLinear(a, b);
}

/**
 * Stamp the output branch of an op-amp: the output current is the branch unknown and the row is the controlled source
 * equation (linear region, with a backward-Euler lag in a transient step) or a fixed rail voltage.
 *
 * @param {object} ctx solver context {a, b, pinNet, tran}
 * @param {object} node OPAMP node
 * @param {number} row index of its branch row
 * @param {number} state 0 linear, 1 saturated high, -1 saturated low
 * @param {boolean} zeroed true when all sources are zeroed (ohmmeter probe)
 */
function stampOpamp(ctx, node, row, state, zeroed) {
    const {a, b, pinNet} = ctx;
    const p = propsOf(node);
    const [inp, inn, out] = ['inp', 'inn', 'out'].map((pin) => pinNet.get(node.id + ':' + pin));
    if (out > 0) {
        a[out - 1][row] += 1;
        a[row][out - 1] += 1;
    }
    if (state !== 0) {
        const rail = state > 0 ? p.vpos : p.vneg;
        b[row] = zeroed ? 0 : rail;
        return;
    }
    const gain = opampGain(p);
    const k = opampLagFactor(p, ctx.tran);
    if (out > 0) {
        a[row][out - 1] = 1 + k;
    }
    const slope = k === 0 ? gain : k * gain;
    if (inp > 0) {
        a[row][inp - 1] -= slope;
    }
    if (inn > 0) {
        a[row][inn - 1] += slope;
    }
    b[row] = k === 0 ? 0 : ctx.tran.op.get(node.id);
}

/**
 * Voltage a branch-row part forces: the set value of a battery, the waveform of a generator, 0 for meters and inductors.
 *
 * @param {object} node branch part
 * @param {object|null} tran transient context
 * @returns {number}
 */
function sourceVoltage(node, tran) {
    if (node.type === 'VOLTAGE_SOURCE' || node.type === 'BATTERY') {
        const p = propsOf(node);
        return node.type === 'BATTERY' ? p.emf : p.voltage;
    }
    return node.type === 'WAVE_SOURCE' ? waveValue(propsOf(node), tran ? tran.t : 0) : 0;
}

/**
 * Resistance an ohmmeter sees between its pins: every source is zeroed and a 1 A test current is driven in.
 *
 * @param {object} circuit validated DC circuit
 * @param {object} ctx {pinNet, netCount, branches, leds, fuses}
 * @param {object} node OHMMETER node
 * @returns {number|null} ohms, or null when the pins are not connected through anything
 */
function measureResistance(circuit, ctx, node) {
    const probe = {p: ctx.pinNet.get(node.id + ':p'), n: ctx.pinNet.get(node.id + ':n')};
    const sol = solveStep(circuit, ctx.pinNet, ctx.netCount, ctx.branches, ctx.leds, ctx.fuses, probe, null, 0, null, ctx.ops);
    if (!sol) {
        return 0;
    }
    const r = netVoltage(sol, probe.p) - netVoltage(sol, probe.n);
    return Math.abs(r) > OHM_OPEN ? null : Math.round(Math.max(0, r) * 1e3) / 1e3;
}

// The diode test of a multimeter: 3 V behind 2 kOhm; readings above 2.5 V show as open.
const TEST_VOLTAGE = 3;
const TEST_RESISTANCE = 2000;
const TEST_LIMIT = 2.5;
const SOURCE_ZERO = {
    VOLTAGE_SOURCE: ['voltage'], CURRENT_SOURCE: ['current'], BATTERY: ['emf'], WAVE_SOURCE: ['amplitude', 'offset'],
};

/**
 * Reading of an ohmmeter in diode test mode: every source is zeroed, a 3 V test source behind 2 kOhm is connected to the
 * pins and the circuit is solved with its semiconductors.
 *
 * @param {object} circuit validated, expanded circuit
 * @param {object} node OHMMETER node
 * @returns {number|null} volts across the pins, or null (open) above 2.5 V and when the circuit cannot be solved
 */
function diodeTest(circuit, node) {
    const zeroed = (n) => {
        const off = Object.fromEntries((SOURCE_ZERO[n.type] || []).map((key) => [key, 0]));
        return SOURCE_ZERO[n.type] ? {...n, props: {...(n.props || {}), ...off}} : n;
    };
    const source = node.id + '_test';
    const resistor = node.id + '_testr';
    const test = {
        ...circuit,
        nodes: circuit.nodes.map(zeroed).concat([
            {id: source, type: 'CURRENT_SOURCE', props: {current: TEST_VOLTAGE / TEST_RESISTANCE}},
            {id: resistor, type: 'RESISTOR', props: {resistance: TEST_RESISTANCE}},
        ]),
        wires: circuit.wires.concat([[source + ':p', 'p'], [source + ':n', 'n'], [resistor + ':a', 'p'], [resistor + ':b', 'n']]
            .map(([from, pin], k) => ({id: source + 'w' + k, from, to: node.id + ':' + pin}))),
    };
    const setup = prepare(test);
    const r = setup ? settle(test, setup, newStates(test)) : null;
    if (!r || r.status !== 'ok') {
        return null;
    }
    const v = netVoltage(r.sol, setup.pinNet.get(node.id + ':p')) - netVoltage(r.sol, setup.pinNet.get(node.id + ':n'));
    return v > TEST_LIMIT ? null : Math.round(Math.max(0, v) * 1e3) / 1e3;
}

/**
 * Read voltage of a net from a solution vector (net 0 is ground = 0 V).
 *
 * @param {number[]} sol solution vector
 * @param {number} net net index
 * @returns {number}
 */
function netVoltage(sol, net) {
    return net === 0 ? 0 : sol[net - 1];
}

/**
 * Round to 9 decimal places (currents of semiconductors) and normalise -0 to 0.
 *
 * @param {number} v number
 * @returns {number}
 */
function round9(v) {
    const r = Math.round(v * 1e9) / 1e9;
    return r === 0 ? 0 : r;
}

/**
 * Readings of a diode, bipolar or field-effect transistor at the solved node voltages.
 *
 * @param {object} node circuit node
 * @param {Function} vOf voltage between two named pins of the node
 * @returns {{v: number, i: number, power: number, semi: object}}
 */
function readSemi(node, vOf) {
    const p = propsOf(node);
    const s = polarity(node.type);
    if (node.type === 'NPN' || node.type === 'PNP') {
        const vbe = s * vOf('b', 'e');
        const vbc = s * vOf('b', 'c');
        const vce = s * vOf('c', 'e');
        const ev = bjtEval(p, vbe, vbc);
        const ie = ev.ic + ev.ib;
        return {
            v: round6(vce),
            i: round9(ev.ic),
            power: round9(vbe * ev.ib + vce * ev.ic),
            semi: {
                ib: round9(ev.ib), ic: round9(ev.ic), ie: round9(ie), vbe: round6(vbe), vce: round6(vce),
                beta: ev.ib > 1e-12 ? Math.round(ev.ic / ev.ib * 1e3) / 1e3 : null,
                region: bjtRegion(vbe, vbc),
            },
        };
    }
    if (node.type === 'NJFET' || node.type === 'PJFET') {
        const vgs = s * vOf('g', 's');
        const vds = s * vOf('d', 's');
        const ev = jfetEval(p, s, vgs, s * vOf('g', 'd'));
        return {
            v: round6(vds),
            i: round9(ev.ic),
            power: round9(vgs * ev.ib + vds * ev.ic),
            semi: {id: round9(ev.ic), ig: round9(ev.ib), vgs: round6(vgs), vds: round6(vds), region: ev.region},
        };
    }
    if (node.type === 'NMOS' || node.type === 'PMOS') {
        const vgs = s * vOf('g', 's');
        const vds = s * vOf('d', 's');
        const ev = mosEval(p, vgs, vds);
        return {
            v: round6(vds),
            i: round9(ev.ids),
            power: round9(vds * ev.ids),
            semi: {id: round9(ev.ids), vgs: round6(vgs), vds: round6(vds), region: ev.region},
        };
    }
    const vd = vOf('a', 'k');
    const i = diodeEval(node.type, p, vd).i;
    let region = 'reverse';
    if (i >= FORWARD_CURRENT) {
        region = 'forward';
    } else if (node.type === 'ZENER' && i <= -FORWARD_CURRENT) {
        region = 'breakdown';
    }
    const power = vd * i;
    const overload = node.type === 'ZENER' ? power > p.maxPower : i > p.maxCurrent;
    return {v: round6(vd), i: round9(i), power: round9(power), semi: {region, overload}};
}

/**
 * Current through a capacitor or inductor: from the companion model in a transient step, from the branch row (inductor)
 * or zero (capacitor) in DC.
 *
 * @param {object} ctx {sol, branchIdx, tran}
 * @param {object} node CAPACITOR or INDUCTOR node
 * @param {number} v present voltage across the part (unrounded)
 * @returns {number} amperes from pin a to pin b
 */
function reactiveCurrent(ctx, node, v) {
    const cap = node.type === 'CAPACITOR';
    if (!ctx.tran) {
        return cap ? 0 : ctx.sol[ctx.branchIdx.get(node.id)];
    }
    const {g, trap} = companion(ctx.tran, propsOf(node), cap);
    if (cap) {
        const st = ctx.tran.cap.get(node.id);
        return g * (v - st.v) - (trap ? st.i : 0);
    }
    const st = ctx.tran.ind.get(node.id);
    return st.i + g * (v + (trap ? st.v : 0));
}

/**
 * Readings of the switches, the fuse and the LED.
 *
 * @param {object} ctx {tran, leds, fuses}
 * @param {object} node circuit node
 * @param {Function} vOf voltage between two named pins of the node
 * @returns {{v: number, i: number}|null} readings or null for another type of part
 */
function readSwitching(ctx, node, vOf) {
    const p = propsOf(node);
    switch (node.type) {
        case 'SWITCH':
        case 'SWITCH_TIMED':
            return {v: round6(vOf('a', 'b')), i: switchClosed(node, ctx.tran) ? round6(vOf('a', 'b') / R_SWITCH_CLOSED) : 0};
        case 'SWITCH_SPDT': {
            const to = p.pos === 0 ? 'a' : 'b';
            return {v: round6(vOf('c', to)), i: round6(vOf('c', to) / R_SWITCH_CLOSED)};
        }
        case 'FUSE':
            return {v: round6(vOf('a', 'b')), i: ctx.fuses.get(node.id) ? 0 : round6(vOf('a', 'b') / R_SWITCH_CLOSED)};
        case 'LED': {
            const v = vOf('a', 'k');
            const on = ctx.leds.get(node.id);
            return {v: round6(v), i: round6(on ? Math.max(0, (v - p.vf) / p.rOn) : 0)};
        }
        default:
            return null;
    }
}

/**
 * Readings of a dependent source: output voltage and current.
 *
 * @param {object} node circuit node
 * @param {object} p its properties
 * @param {Function} vOf voltage between two named pins of the node
 * @param {number|undefined} branch current of its branch row
 * @returns {{v: number, i: number}|null} readings, or null for another part
 */
function readDependent(node, p, vOf, branch) {
    if (!DEPENDENT_PINS[node.type]) {
        return null;
    }
    return {v: round6(vOf('p', 'n')), i: round9(dependentCurrent(node, p, vOf('cp', 'cn'), branch))};
}

/**
 * Voltage, current and special results of one part from a converged solution.
 *
 * @param {object} ctx {pinNet, sol, branchIdx, leds, fuses}
 * @param {object} node circuit node
 * @returns {{v: number, i: number, extra: object|null}|null} readings or null for parts without any
 */
function readPart(ctx, node) {
    const {pinNet, sol, branchIdx} = ctx;
    const vOf = (pa, pb) => netVoltage(sol, pinNet.get(node.id + ':' + pa)) - netVoltage(sol, pinNet.get(node.id + ':' + pb));
    const p = propsOf(node);
    switch (node.type) {
        case 'VOLTAGE_SOURCE':
        case 'WAVE_SOURCE':
        case 'BATTERY':
            return {v: round6(vOf('p', 'n')), i: round6(-sol[branchIdx.get(node.id)])};
        case 'CAPACITOR':
        case 'INDUCTOR':
            return {v: round6(vOf('a', 'b')), i: round9(reactiveCurrent(ctx, node, vOf('a', 'b')))};
        case 'AMMETER':
            return {v: round6(vOf('p', 'n')), i: round6(sol[branchIdx.get(node.id)])};
        case 'OPAMP':
            return {v: round6(netVoltage(sol, pinNet.get(node.id + ':out'))), i: round6(-sol[branchIdx.get(node.id)])};
        case 'WATTMETER':
            return {v: round6(vOf('vp', 'vn')), i: round6(sol[branchIdx.get(node.id)])};
        case 'REGULATOR':
            return readRegulator(ctx, node);
        case 'TRANSFORMER':
        case 'AUTOTRANSFORMER':
            return readTransformer(ctx, node);
        case 'CURRENT_SOURCE':
            return {v: round6(vOf('p', 'n')), i: round6(p.current)};
        case 'RESISTOR':
        case 'LAMP':
            return {v: round6(vOf('a', 'b')), i: round6(vOf('a', 'b') / p.resistance)};
        case 'POTENTIOMETER': {
            const vaw = round6(vOf('a', 'w'));
            const vwb = round6(vOf('w', 'b'));
            const iaw = round6(vOf('a', 'w') / Math.max(p.resistance * p.position, R_SWITCH_CLOSED));
            const iwb = round6(vOf('w', 'b') / Math.max(p.resistance * (1 - p.position), R_SWITCH_CLOSED));
            return {v: round6(vOf('a', 'b')), i: iaw, power: round6(round6(vaw * iaw) + round6(vwb * iwb)), wiper: iwb};
        }
        default:
            return readProbe(node, p, vOf) ||
                readSwitching(ctx, node, vOf) || (SEMI_TYPES.includes(node.type) ? readSemi(node, vOf) :
                readDependent(node, p, vOf, sol[branchIdx.get(node.id)]));
    }
}

/**
 * Readings of a part that only looks at the voltage across its pins: a voltmeter, an LCR meter or a frequency counter.
 *
 * @param {object} node circuit node
 * @param {object} p properties
 * @param {Function} vOf voltage between two pins
 * @returns {{v: number, i: number}|null} null for other parts
 */
function readProbe(node, p, vOf) {
    if (node.type !== 'VOLTMETER' && !INSTRUMENT_TYPES.includes(node.type)) {
        return null;
    }
    return {v: round6(vOf('p', 'n')), i: round9(meterCurrent(vOf('p', 'n'), p.rv))};
}

/**
 * Input difference, output and state of an op-amp.
 *
 * @param {object} ctx {pinNet, sol, ops}
 * @param {object} node OPAMP node
 * @returns {{state: string, vd: number, vout: number}}
 */
function readOpamp(ctx, node) {
    const v = (pin) => netVoltage(ctx.sol, ctx.pinNet.get(node.id + ':' + pin));
    const state = ctx.ops.get(node.id);
    const names = {'1': 'sat_high', '0': 'linear', '-1': 'sat_low'};
    return {
        state: names[state],
        vd: round9(v('inp') - v('inn')),
        vout: round6(v('out')),
    };
}

/**
 * Readings of a regulator: output voltage and current, and the power it dissipates.
 *
 * @param {object} ctx {pinNet, sol, branchIdx, regs}
 * @param {object} node REGULATOR node
 * @returns {{v: number, i: number, power: number, regulator: object}}
 */
function readRegulator(ctx, node) {
    const v = (pin) => netVoltage(ctx.sol, ctx.pinNet.get(node.id + ':' + pin));
    const p = propsOf(node);
    const state = ctx.regs.get(node.id);
    const io = ctx.sol[ctx.branchIdx.get(node.id)];
    const vin = v('in') - v('gnd');
    const vout = v('out') - v('gnd');
    const iq = state === REG_OFF ? 0 : regulatorSign(p) * p.iq;
    return {
        v: round6(vout),
        i: round6(io),
        power: round6((v('in') - v('out')) * io + vin * iq),
        regulator: {state: REG_NAMES[state], vin: round6(vin), vout: round6(vout), iout: round6(io)},
    };
}

/**
 * Winding readings of a transformer in a transient step; DC reports none (the windings are wire).
 *
 * @param {object} ctx {pinNet, sol, branchIdx, tran}
 * @param {object} node TRANSFORMER node
 * @returns {{v: number, i: number, secondary: object}|null}
 */
function readTransformer(ctx, node) {
    if (!ctx.tran) {
        return null;
    }
    const v = (pin) => netVoltage(ctx.sol, ctx.pinNet.get(node.id + ':' + pin));
    const [p1, p2, s1, s2] = windingPins(node);
    const p = windingProps(node, propsOf(node));
    const v1 = v(p1) - v(p2);
    const v2 = v(s1) - v(s2);
    let i1;
    let i2;
    if (p.ideal === 1) {
        i1 = ctx.sol[ctx.branchIdx.get(node.id)];
        i2 = -p.ratio * i1;
    } else {
        const c = coupled(ctx.tran, node);
        i1 = c.i1 + c.g11 * v1 + c.g12 * v2;
        i2 = c.i2 + c.g12 * v1 + c.g22 * v2;
    }
    return {v: round6(v1), i: round9(i1), secondary: {v: round6(v2), i: round9(i2)}};
}

/**
 * Readings of a thyristor, triac or diac, added to the result.
 *
 * @param {object} out result, mutated
 * @param {object} ctx {pinNet, sol, thy}
 * @param {object} node circuit node
 */
function collectThyristor(out, ctx, node) {
    const vOf = (pa, pb) => netVoltage(ctx.sol, ctx.pinNet.get(node.id + ':' + pa)) -
        netVoltage(ctx.sol, ctx.pinNet.get(node.id + ':' + pb));
    const r = readThyristorValues(node.type, propsOf(node), ctx.thy.get(node.id), vOf);
    out.voltages[node.id] = round6(r.v);
    out.currents[node.id] = round9(r.i);
    out.powers[node.id] = round9(r.power);
    out.thyristors = out.thyristors || {};
    out.thyristors[node.id] = {state: r.on ? 'on' : 'off', ia: round9(r.i), ig: round9(r.ig), vak: round6(r.v)};
}

/**
 * Add the charge and energy of a capacitor and the accuracy of a meter with a measuring range to the result.
 *
 * @param {object} out result, mutated
 * @param {object} node circuit node
 * @param {object} p its properties
 * @param {{v: number, i: number}} r readings
 */
function collectStored(out, node, p, r) {
    if (node.type === 'CAPACITOR') {
        out.charges = out.charges || {};
        out.energies = out.energies || {};
        out.charges[node.id] = precise(p.capacitance * r.v);
        out.energies[node.id] = precise(p.capacitance * r.v * r.v / 2);
        return;
    }
    const info = ['VOLTMETER', 'AMMETER'].includes(node.type) ? accuracy(p, node.type === 'VOLTMETER' ? r.v : r.i) : null;
    if (info) {
        out.meters = out.meters || {};
        out.meters[node.id] = info;
    }
}

/**
 * Readings of a logic gate, added to the result.
 *
 * @param {object} out result, mutated
 * @param {object} ctx {pinNet, sol, thy}
 * @param {object} node circuit node
 */
function collectGate(out, ctx, node) {
    const r = readGate(propsOf(node), ctx.thy.get(node.id), (pin) => netVoltage(ctx.sol, ctx.pinNet.get(node.id + ':' + pin)));
    out.voltages[node.id] = round6(r.v);
    out.currents[node.id] = round9(r.i);
    out.powers[node.id] = round9(r.v * r.i);
    out.gates = out.gates || {};
    out.gates[node.id] = {inputs: r.inputs, output: r.output, vout: round6(r.v)};
}

/**
 * Extract component voltages, currents, powers, pin potentials and part states from a converged solution.
 *
 * @param {object} circuit validated DC circuit
 * @param {object} ctx {pinNet, sol, branchIdx, leds, fuses}
 * @returns {object} result with status ok
 */
function collectResults(circuit, ctx) {
    const pinVoltages = {};
    ctx.pinNet.forEach((net, key) => {
        pinVoltages[key] = round6(netVoltage(ctx.sol, net));
    });
    const out = {
        status: 'ok', voltages: {}, currents: {}, powers: {}, pinVoltages, leds: {}, lamps: {}, fuses: {}, resistances: {},
        semis: {}, opamps: {}, regulators: {},
    };
    for (const node of circuit.nodes) {
        if (THY_TYPES.includes(node.type)) {
            collectThyristor(out, ctx, node);
            continue;
        }
        if (node.type === 'LOGIC_GATE') {
            collectGate(out, ctx, node);
            continue;
        }
        if (node.type === 'OHMMETER') {
            if (!ctx.tran) {
                // In diode test mode the reading is in volts.
                out.resistances[node.id] = propsOf(node).mode === 1 ? diodeTest(circuit, node) :
                    measureResistance(circuit, ctx, node);
            }
            continue;
        }
        const r = readPart(ctx, node);
        if (!r) {
            continue;
        }
        if (r.secondary) {
            out.voltages[node.id + ':s'] = r.secondary.v;
            out.currents[node.id + ':s'] = r.secondary.i;
            out.powers[node.id + ':s'] = round6(r.secondary.v * r.secondary.i);
            out.powers[node.id] = round6(r.v * r.i);
        }
        if (r.regulator) {
            out.regulators[node.id] = r.regulator;
        }
        const p = propsOf(node);
        out.voltages[node.id] = r.v;
        out.currents[node.id] = r.i;
        collectStored(out, node, p, r);
        if (r.semi) {
            out.semis[node.id] = r.semi;
        }
        if (r.power !== undefined) {
            out.powers[node.id] = r.power;
        } else if (POWER_TYPES.includes(node.type)) {
            out.powers[node.id] = round6(r.v * r.i);
        }
        if (node.type === 'OPAMP') {
            out.opamps[node.id] = readOpamp(ctx, node);
        }
        if (node.type === 'LED') {
            out.leds[node.id] = {on: ctx.leds.get(node.id), lit: r.i >= 0.001, overcurrent: r.i > p.maxCurrent};
        } else if (node.type === 'LAMP') {
            out.lamps[node.id] = {
                brightness: round6(Math.min(1, out.powers[node.id] / p.ratedPower)),
                overload: out.powers[node.id] > LAMP_OVERLOAD * p.ratedPower,
            };
        } else if (node.type === 'FUSE') {
            out.fuses[node.id] = {blown: ctx.fuses.get(node.id)};
        }
    }
    return out;
}

/**
 * Whether the linear operating point of an op-amp is stable: raising the voltage of its controlled source must raise
 * its output (negative feedback). With positive feedback the response is negative.
 *
 * @param {object} circuit validated circuit
 * @param {object} setup result of prepare()
 * @param {object} states {leds, fuses, ops, nl, tran}
 * @param {object} node OPAMP node
 * @returns {boolean}
 */
function opampStable(circuit, setup, states, node) {
    const out = setup.pinNet.get(node.id + ':out');
    if (out === 0) {
        return true;
    }
    const sol = solveStep(circuit, setup.pinNet, setup.netCount, setup.branches, states.leds, states.fuses, null,
        states.nl.size ? states.nl : null, 0, states.tran || null, states.ops, setup.branchIdx.get(node.id), states.regs,
        states.thy);
    return !sol || sol[out - 1] > 0;
}

/**
 * Update the state of one regulator from a solution.
 *
 * @param {string} id node id
 * @param {object} p properties with defaults applied
 * @param {function} vOf voltage between two pins of the node
 * @param {number} current output current of the present solution
 * @param {Map<string, number>} regs state of each regulator, mutated
 * @returns {boolean} whether the state changed
 */
function updateRegulator(id, p, vOf, current, regs) {
    const s = regulatorSign(p);
    const next = regulatorNextState(p, regs.get(id), s * vOf('in', 'gnd'), s * vOf('out', 'gnd'), s * current);
    if (next === regs.get(id)) {
        return false;
    }
    regs.set(id, next);
    return true;
}

/**
 * Update the state of one op-amp from a solution.
 *
 * @param {object} circuit validated DC circuit
 * @param {object} setup result of prepare()
 * @param {number[]} sol solution vector
 * @param {object} states element states, the op-amp map is mutated
 * @param {object} node the op-amp
 * @returns {boolean} whether the state changed
 */
function updateOpamp(circuit, setup, sol, states, node) {
    const {ops} = states;
    const tran = states.tran || null;
    const v = (pin) => netVoltage(sol, setup.pinNet.get(node.id + ':' + pin));
    const vd = v('inp') - v('inn');
    const was = ops.get(node.id);
    let next = opampNextState(propsOf(node), was, vd, v('out'), tran, tran ? tran.op.get(node.id) : 0);
    if (was === 0 && !opampStable(circuit, setup, states, node)) {
        // A linear solution with net positive feedback exists on paper but is not stable: the output goes to a rail.
        next = vd >= 0 ? 1 : -1;
    } else if (was !== 0 && next === 0) {
        // A rail that is not consistent: the linear region is the next guess unless it is unstable (positive
        // feedback), then the other rail is.
        ops.set(node.id, 0);
        next = opampStable(circuit, setup, states, node) ? 0 : -was;
        ops.set(node.id, was);
    }
    if (next === ops.get(node.id)) {
        return false;
    }
    ops.set(node.id, next);
    return true;
}

/**
 * Update the LED, fuse and op-amp states from a solution.
 *
 * @param {object} circuit validated DC circuit
 * @param {object} setup result of prepare()
 * @param {number[]} sol solution vector
 * @param {object} states {leds, fuses, ops, nl, tran}: the LED, fuse and op-amp maps are mutated
 * @returns {boolean} whether any state changed
 */
function updateStates(circuit, setup, sol, states) {
    const {pinNet} = setup;
    const {leds, fuses} = states;
    let changed = false;
    for (const node of circuit.nodes) {
        const p = propsOf(node);
        const vOf = (pa, pb) => netVoltage(sol, pinNet.get(node.id + ':' + pa)) - netVoltage(sol, pinNet.get(node.id + ':' + pb));
        if (node.type === 'LED') {
            const vd = vOf('a', 'k');
            const isOn = leds.get(node.id);
            if (!isOn && vd > p.vf + LED_EPS) {
                leds.set(node.id, true);
                changed = true;
            } else if (isOn && (vd - p.vf) / p.rOn < -LED_EPS) {
                leds.set(node.id, false);
                changed = true;
            }
        } else if (node.type === 'OPAMP') {
            changed = updateOpamp(circuit, setup, sol, states, node) || changed;
        } else if (node.type === 'REGULATOR') {
            changed = updateRegulator(node.id, p, vOf, sol[setup.branchIdx.get(node.id)], states.regs) || changed;
        } else if (node.type === 'FUSE' && !fuses.get(node.id)) {
            if (Math.abs(vOf('a', 'b') / R_SWITCH_CLOSED) > p.ratedCurrent * (1 + FUSE_EPS)) {
                fuses.set(node.id, true);
                changed = true;
            }
        }
    }
    changed = updateGates(circuit, setup, sol, states) || changed;
    return updateThyristors(circuit, setup, sol, states, changed);
}

/**
 * Let the first logic gate whose input levels changed take them over. One gate per pass, so that cross-coupled gates
 * settle in a fixed order.
 *
 * @param {object} circuit validated circuit
 * @param {object} setup result of prepare()
 * @param {number[]} sol solution vector
 * @param {object} states {thy}: mutated
 * @returns {boolean} whether a state changed
 */
function updateGates(circuit, setup, sol, states) {
    return circuit.nodes.some((node) => node.type === 'LOGIC_GATE' && updateGate(propsOf(node), states.thy.get(node.id),
        (pin) => netVoltage(sol, setup.pinNet.get(node.id + ':' + pin))));
}

/**
 * Update the thyristor, triac and diac states: gates and turn-on first, turn-off only when nothing else changed.
 *
 * @param {object} circuit validated circuit
 * @param {object} setup result of prepare()
 * @param {number[]} sol solution vector
 * @param {object} states {thy, blocked}: mutated
 * @param {boolean} before whether another state already changed in this pass
 * @returns {boolean} whether any state changed
 */
function updateThyristors(circuit, setup, sol, states, before) {
    const parts = circuit.nodes.filter((n) => THY_TYPES.includes(n.type)).map((node) => ({
        id: node.id,
        type: node.type,
        p: propsOf(node),
        vOf: (pa, pb) => netVoltage(sol, setup.pinNet.get(node.id + ':' + pa)) -
            netVoltage(sol, setup.pinNet.get(node.id + ':' + pb)),
    }));
    let changed = before;
    for (const part of parts) {
        changed = triggerThyristor(part, states.thy.get(part.id), states.blocked) || changed;
    }
    if (changed) {
        return true;
    }
    for (const part of parts) {
        changed = releaseThyristor(part, states.thy.get(part.id), states.blocked) || changed;
    }
    return changed;
}

/**
 * Junction voltages of a nonlinear part, normalised to NPN / NMOS polarity, from a solution vector.
 *
 * @param {object} node circuit node
 * @param {Map<string, number>} pinNet net index by pin key
 * @param {number[]} sol solution vector
 * @returns {number[]}
 */
function junctionVoltages(node, pinNet, sol) {
    const vOf = (pa, pb) => netVoltage(sol, pinNet.get(node.id + ':' + pa)) - netVoltage(sol, pinNet.get(node.id + ':' + pb));
    const s = polarity(node.type);
    if (TWO_JUNCTION_PINS[node.type]) {
        const [control, output, common] = TWO_JUNCTION_PINS[node.type];
        return [s * vOf(control, common), s * vOf(control, output)];
    }
    if (node.type === 'NMOS' || node.type === 'PMOS') {
        return [s * vOf('g', 's'), s * vOf('d', 's')];
    }
    return [vOf('a', 'k')];
}

/**
 * Limit the change of the junction voltages of one part between two Newton iterations.
 *
 * @param {object} node circuit node
 * @param {number[]} vnew voltages from the latest solution
 * @param {number[]} vold voltages the latest solution was linearised at
 * @returns {number[]}
 */
function limitJunctions(node, vnew, vold) {
    const p = propsOf(node);
    if (node.type === 'NPN' || node.type === 'PNP') {
        return bjtLimit(p, vnew, vold);
    }
    if (node.type === 'NJFET' || node.type === 'PJFET') {
        return jfetLimit(p, vnew, vold);
    }
    if (node.type === 'NMOS' || node.type === 'PMOS') {
        return [steplim(vnew[0], vold[0]), steplim(vnew[1], vold[1])];
    }
    return [diodeLimit(node.type, p, vnew[0], vold[0])];
}

/**
 * Move the op-amps between linear and saturated states between Newton iterations, so that a high-gain loop around a
 * transistor does not have to be solved in the linear region far outside the rails.
 *
 * @param {object} circuit validated circuit
 * @param {Map<string, number>} pinNet net index by pin key
 * @param {number[]} sol latest solution
 * @param {object} states {ops, tran}
 * @returns {boolean} true when no state changed
 */
function stepOpamps(circuit, pinNet, sol, states) {
    let steady = true;
    for (const node of circuit.nodes) {
        if (node.type !== 'OPAMP') {
            continue;
        }
        const v = (pin) => netVoltage(sol, pinNet.get(node.id + ':' + pin));
        const tran = states.tran || null;
        const next = opampNextState(propsOf(node), states.ops.get(node.id), v('inp') - v('inn'), v('out'), tran,
            tran ? tran.op.get(node.id) : 0);
        if (next !== states.ops.get(node.id)) {
            states.ops.set(node.id, next);
            steady = false;
        }
    }
    return steady;
}

/**
 * Newton-Raphson iteration of the nonlinear parts for fixed LED and fuse states.
 *
 * @param {object} circuit validated DC circuit
 * @param {object} base {pinNet, netCount, branches}
 * @param {object} states {leds, fuses, ops, nl}: nl holds the junction voltages and is updated in place
 * @param {number} shunt extra conductance from every net to ground
 * @returns {{sol: number[]|null, noConv: boolean, problem: string}}
 */
function newtonSolve(circuit, base, states, shunt) {
    const {pinNet, netCount, branches} = base;
    const {leds, fuses, nl, ops} = states;
    const parts = circuit.nodes.filter((n) => nl.has(n.id));
    const vntol = states.tran && states.tran.init ? VNTOL_INIT : VNTOL;
    let problem = '';
    for (let iter = 0; iter < MAX_NEWTON; iter++) {
        const sol = solveStep(circuit, pinNet, netCount, branches, leds, fuses, null, nl, shunt, states.tran || null, ops, -1,
            states.regs, states.thy);
        if (!sol) {
            return {sol: null, noConv: false, problem: ''};
        }
        let done = true;
        let worst = 0;
        for (const node of parts) {
            const vold = nl.get(node.id);
            const vnew = junctionVoltages(node, pinNet, sol);
            const vlim = limitJunctions(node, vnew, vold);
            for (let k = 0; k < vnew.length; k++) {
                const change = Math.abs(vnew[k] - vold[k]);
                const moving = vlim[k] !== vnew[k] || change > vntol + RELTOL * Math.max(Math.abs(vnew[k]), Math.abs(vold[k]));
                done = done && !moving;
                if (moving && change > worst) {
                    worst = change;
                    problem = node.id;
                }
            }
            nl.set(node.id, vlim);
        }
        if (!stepOpamps(circuit, pinNet, sol, states)) {
            done = false;
        }
        if (done) {
            return {sol, noConv: false, problem: ''};
        }
    }
    return {sol: null, noConv: true, problem};
}

/**
 * Newton solve with Gmin stepping as the fallback when the direct start does not settle.
 *
 * @param {object} circuit validated DC circuit
 * @param {object} base {pinNet, netCount, branches}
 * @param {object} states {leds, fuses, nl}
 * @returns {{sol: number[]|null, noConv: boolean, problem: string}}
 */
function solveNonlinear(circuit, base, states) {
    let r = newtonSolve(circuit, base, states, 0);
    if (r.sol || !r.noConv) {
        return r;
    }
    states.nl.forEach((v, id) => states.nl.set(id, v.map(() => 0)));
    for (let e = -2; e >= -11; e--) {
        r = newtonSolve(circuit, base, states, Math.pow(10, e));
        if (!r.sol) {
            return r;
        }
    }
    return newtonSolve(circuit, base, states, 0);
}

/**
 * Net structure and branch rows of a circuit. A transient run has no branch row for inductors (companion model).
 *
 * @param {object} circuit validated circuit
 * @param {boolean} transient true when the inductors use the companion model
 * @returns {object|null} {pinNet, netCount, branches, branchIdx} or null without a ground
 */
export function prepare(circuit, transient = false) {
    const {hasGround, pinNet, netCount} = buildNets(circuit);
    if (!hasGround) {
        return null;
    }
    const branches = circuit.nodes.filter((n) => (BRANCH_PINS[n.type] && !(transient && n.type === 'INDUCTOR')) ||
        (transient && isTransformer(n) && propsOf(n).ideal === 1));
    const branchIdx = new Map(branches.map((n, i) => [n.id, netCount + i]));
    return {pinNet, netCount, branches, branchIdx};
}

/**
 * Initial LED, fuse and semiconductor states of a circuit.
 *
 * @param {object} circuit validated circuit
 * @returns {{leds: Map, fuses: Map, nl: Map, ops: Map}}
 */
export function newStates(circuit) {
    const leds = new Map(circuit.nodes.filter((n) => n.type === 'LED').map((n) => [n.id, false]));
    const fuses = new Map(circuit.nodes.filter((n) => n.type === 'FUSE').map((n) => [n.id, false]));
    const nl = new Map(circuit.nodes.filter((n) => SEMI_TYPES.includes(n.type)).map((n) => [n.id,
        SEMI_PINS[n.type].length === 3 ? [0, 0] : [0]]));
    const ops = new Map(circuit.nodes.filter((n) => n.type === 'OPAMP').map((n) => [n.id, 0]));
    const regs = new Map(circuit.nodes.filter((n) => n.type === 'REGULATOR').map((n) => [n.id, REG_ON]));
    // The states of the thyristors, triacs, diacs and logic gates.
    const thy = new Map(circuit.nodes.filter((n) => THY_TYPES.includes(n.type)).map((n) => [n.id, newThyristor()]));
    circuit.nodes.filter((n) => LOGIC_TYPES.includes(n.type)).forEach((n) => thy.set(n.id, newGate()));
    return {leds, fuses, nl, ops, regs, thy, blocked: new Set()};
}

/**
 * Find the state-consistent solution of one solve (DC, or one transient time point).
 *
 * @param {object} circuit validated circuit
 * @param {object} setup result of prepare()
 * @param {object} states {leds, fuses, nl, tran}: updated in place
 * @returns {{status: string, sol: number[]|null, problem: string}} status ok, short_circuit, no_convergence or open_circuit
 */
export function settle(circuit, setup, states) {
    const {pinNet, netCount, branches} = setup;
    const {leds, fuses, nl, ops, regs} = states;
    const maxIter = Math.max(20, 2 * (leds.size + fuses.size + ops.size + regs.size) + 4 * states.thy.size + 4);
    states.blocked.clear();
    let sol = null;
    for (let iter = 0; iter < maxIter; iter++) {
        if (nl.size) {
            const r = solveNonlinear(circuit, {pinNet, netCount, branches}, states);
            if (r.noConv) {
                return {status: 'no_convergence', sol: null, problem: r.problem};
            }
            sol = r.sol;
        } else {
            sol = solveStep(circuit, pinNet, netCount, branches, leds, fuses, null, null, 0, states.tran || null, ops, -1, regs,
                states.thy);
        }
        if (!sol) {
            return {status: 'short_circuit', sol: null, problem: ''};
        }
        if (!updateStates(circuit, setup, sol, states)) {
            break;
        }
    }
    if (sol.slice(0, netCount).some((v) => Math.abs(v) > OPEN_VOLTAGE)) {
        return {status: 'open_circuit', sol: null, problem: ''};
    }
    return {status: 'ok', sol, problem: ''};
}

/**
 * Voltages, currents, powers and states of every part from a solution of settle().
 *
 * @param {object} circuit validated circuit
 * @param {object} setup result of prepare()
 * @param {object} states {leds, fuses, tran}
 * @param {number[]} sol solution vector
 * @returns {object} result with status ok
 */
export function collect(circuit, setup, states, sol) {
    return collectResults(circuit, {
        pinNet: setup.pinNet, sol, branchIdx: setup.branchIdx, leds: states.leds, fuses: states.fuses, ops: states.ops,
        regs: states.regs, thy: states.thy,
        netCount: setup.netCount, branches: setup.branches, tran: states.tran || null,
    });
}

/**
 * Small-signal conductance rows of a diode, bipolar or field-effect transistor at its operating point: for every
 * terminal, the current into the terminal as a sum of g * (V(p) - V(n)) terms.
 *
 * @param {object} node circuit node
 * @param {number[]} v junction voltages normalised to NPN / NMOS polarity (see junctionVoltages)
 * @returns {Array<{pin: string, terms: Array<{p: string, n: string, g: number}>}>}
 */
function smallSignalRows(node, v) {
    const p = propsOf(node);
    if (TWO_JUNCTION_PINS[node.type]) {
        const ev = twoJunctionEval(node, v);
        const [control, output, common] = TWO_JUNCTION_PINS[node.type];
        const be = {p: control, n: common};
        const bc = {p: control, n: output};
        return [
            {pin: output, terms: [{...be, g: ev.dIcBe}, {...bc, g: ev.dIcBc}]},
            {pin: control, terms: [{...be, g: ev.dIbBe}, {...bc, g: ev.dIbBc}]},
            {pin: common, terms: [{...be, g: -(ev.dIcBe + ev.dIbBe)}, {...bc, g: -(ev.dIcBc + ev.dIbBc)}]},
        ];
    }
    if (node.type === 'NMOS' || node.type === 'PMOS') {
        const ev = mosEval(p, v[0], v[1]);
        const gs = {p: 'g', n: 's'};
        const ds = {p: 'd', n: 's'};
        return [
            {pin: 'd', terms: [{...gs, g: ev.gm}, {...ds, g: ev.gds}]},
            {pin: 's', terms: [{...gs, g: -ev.gm}, {...ds, g: -ev.gds}]},
        ];
    }
    const g = diodeEval(node.type, p, v[0]).g;
    const ak = {p: 'a', n: 'k'};
    return [{pin: 'a', terms: [{...ak, g}]}, {pin: 'k', terms: [{...ak, g: -g}]}];
}

/**
 * Operating point for a small-signal (AC) analysis: the DC solution with every generator at its offset, the
 * small-signal rows of the semiconductors and the op-amps that sit at a rail.
 *
 * @param {object} circuit validated, expanded circuit
 * @returns {{status: string, small: Map<string, Array>, saturated: string[]}}
 */
export function biasPoint(circuit) {
    const quiet = {
        ...circuit,
        nodes: circuit.nodes.map((n) => (n.type === 'WAVE_SOURCE' ? {...n, props: {...n.props, amplitude: 0}} : n)),
    };
    const setup = prepare(quiet, false);
    if (!setup) {
        return {status: 'no_ground', small: new Map(), saturated: []};
    }
    const states = newStates(quiet);
    const r = settle(quiet, setup, states);
    if (r.status !== 'ok') {
        return {status: r.status, small: new Map(), saturated: []};
    }
    const small = new Map();
    for (const node of quiet.nodes) {
        if (SEMI_TYPES.includes(node.type)) {
            small.set(node.id, smallSignalRows(node, junctionVoltages(node, setup.pinNet, r.sol)));
        }
    }
    const saturated = quiet.nodes.filter((n) => n.type === 'OPAMP' && states.ops.get(n.id) !== 0).map((n) => n.id);
    return {status: 'ok', small, saturated, regs: states.regs};
}

/**
 * Prepare a validated circuit for an analysis: apply the faults of its parts, then expand the three-phase parts.
 *
 * @param {object} input validated circuit
 * @returns {object} circuit the analyses run on
 */
export function expandCircuit(input) {
    return expandThree(expandOpto(applyFaults(applyDerived(input, propsOf), propsOf), propsOf));
}

/**
 * Solve a validated DC circuit.
 *
 * @param {object} input validated DC circuit
 * @returns {object} {status, voltages, currents, powers, pinVoltages, leds, lamps, fuses, resistances, semis, problem}
 */
export function solveCircuit(input) {
    const circuit = expandCircuit(input);
    const empty = (status) => ({
        status, voltages: {}, currents: {}, powers: {}, pinVoltages: {}, leds: {}, lamps: {}, fuses: {}, resistances: {},
        semis: {}, opamps: {}, regulators: {}, problem: '',
    });
    const setup = prepare(circuit);
    if (!setup) {
        return empty('no_ground');
    }
    const states = newStates(circuit);
    const r = settle(circuit, setup, states);
    if (r.status !== 'ok') {
        return {...empty(r.status), problem: r.problem};
    }
    return collect(circuit, setup, states, r.sol);
}

/**
 * Run one DC golden test case.
 *
 * @param {{circuit: object, run: object}} testCase golden case
 * @returns {object}
 */
export function runCase(testCase) {
    const error = validateCircuit(testCase.circuit);
    if (error) {
        return {valid: false, error};
    }
    if (testCase.run.type === 'validate') {
        return {valid: true};
    }
    const res = solveCircuit(testCase.circuit);
    const out = {
        status: res.status,
        voltages: res.voltages,
        currents: res.currents,
        powers: res.powers,
        leds: res.leds,
        lamps: res.lamps,
        fuses: res.fuses,
    };
    if (Object.keys(res.resistances).length) {
        out.resistances = res.resistances;
    }
    if (Object.keys(res.semis).length) {
        out.semis = res.semis;
    }
    if (Object.keys(res.opamps).length) {
        out.opamps = res.opamps;
    }
    if (Object.keys(res.regulators).length) {
        out.regulators = res.regulators;
    }
    if (res.thyristors) {
        out.thyristors = res.thyristors;
    }
    if (res.gates) {
        out.gates = res.gates;
    }
    if (res.meters) {
        out.meters = res.meters;
    }
    if (testCase.run.stored && res.charges) {
        out.charges = res.charges;
        out.energies = res.energies;
    }
    return out;
}
