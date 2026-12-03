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

export const TYPES = [
    'VOLTAGE_SOURCE', 'CURRENT_SOURCE', 'GROUND', 'RESISTOR', 'POTENTIOMETER', 'SWITCH', 'SWITCH_SPDT', 'LAMP',
    'FUSE', 'LED', 'VOLTMETER', 'AMMETER', 'WATTMETER', 'OHMMETER',
];

// Parts that carry a measured or source current through a branch row of the MNA matrix.
const BRANCH_PINS = {
    VOLTAGE_SOURCE: ['p', 'n'],
    AMMETER: ['p', 'n'],
    WATTMETER: ['ip', 'in'],
};

// Parts whose power is the product of their voltage and current readings.
const POWER_TYPES = [
    'VOLTAGE_SOURCE', 'CURRENT_SOURCE', 'RESISTOR', 'SWITCH', 'SWITCH_SPDT', 'LAMP', 'FUSE', 'LED', 'WATTMETER',
];

const PINS = {
    VOLTAGE_SOURCE: ['p', 'n'],
    CURRENT_SOURCE: ['p', 'n'],
    GROUND: ['gnd'],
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
    RESISTOR: {resistance: 1000},
    POTENTIOMETER: {resistance: 10000, position: 0.5},
    SWITCH: {closed: 1},
    SWITCH_SPDT: {pos: 0},
    LAMP: {resistance: 60, ratedPower: 2.4},
    FUSE: {ratedCurrent: 0.5},
    LED: {vf: 2, rOn: 20, maxCurrent: 0.03},
};

// Allowed range [min, max] of every numeric property; switch positions must be 0 or 1.
const RANGES = {
    VOLTAGE_SOURCE: {voltage: [0, 100]},
    CURRENT_SOURCE: {current: [0, 10]},
    RESISTOR: {resistance: [0.1, 10000000]},
    POTENTIOMETER: {resistance: [1, 10000000], position: [0, 1]},
    LAMP: {resistance: [0.1, 100000], ratedPower: [0.001, 10000]},
    FUSE: {ratedCurrent: [0.001, 100]},
    LED: {vf: [0.1, 10], rOn: [1, 10000], maxCurrent: [0.001, 1]},
};
const SWITCH_PROPS = {SWITCH: 'closed', SWITCH_SPDT: 'pos'};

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
    return sw && p[sw] !== 0 && p[sw] !== 1 ? 'bad_prop' : null;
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
 * Stamp the conductances and sources of every non-branch part.
 *
 * @param {object} ctx solver context {a, b, pinNet, leds, fuses}
 * @param {object} node circuit node
 */
function stampNode(ctx, node) {
    const {a, b, pinNet} = ctx;
    const net = (pin) => pinNet.get(node.id + ':' + pin);
    const p = propsOf(node);
    const gClosed = 1 / R_SWITCH_CLOSED;
    switch (node.type) {
        case 'RESISTOR':
            stampConductance(a, net('a'), net('b'), 1 / p.resistance);
            break;
        case 'LAMP':
            stampConductance(a, net('a'), net('b'), 1 / p.resistance);
            break;
        case 'POTENTIOMETER':
            stampConductance(a, net('a'), net('w'), 1 / Math.max(p.resistance * p.position, R_SWITCH_CLOSED));
            stampConductance(a, net('w'), net('b'), 1 / Math.max(p.resistance * (1 - p.position), R_SWITCH_CLOSED));
            break;
        case 'SWITCH':
            if (p.closed === 1) {
                stampConductance(a, net('a'), net('b'), gClosed);
            }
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
            break;
    }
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
 * @returns {number[]|null} solution vector [V1..VN, Ib0..IbM-1] or null
 */
function solveStep(circuit, pinNet, netCount, branches, leds, fuses, probe = null) {
    const size = netCount + branches.length;
    const a = Array.from({length: size}, () => new Array(size).fill(0));
    const b = new Array(size).fill(0);
    for (let i = 0; i < netCount; i++) {
        a[i][i] += GMIN;
    }
    const ctx = {a, b, pinNet, leds, fuses, zero: probe !== null};
    for (const node of circuit.nodes) {
        stampNode(ctx, node);
    }
    branches.forEach((node, idx) => {
        const row = netCount + idx;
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
        b[row] = node.type === 'VOLTAGE_SOURCE' && !probe ? propsOf(node).voltage : 0;
    });
    if (probe) {
        stampCurrent(b, probe.p, probe.n, 1);
    }
    return solveLinear(a, b);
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
    const sol = solveStep(circuit, ctx.pinNet, ctx.netCount, ctx.branches, ctx.leds, ctx.fuses, probe);
    if (!sol) {
        return 0;
    }
    const r = netVoltage(sol, probe.p) - netVoltage(sol, probe.n);
    return Math.abs(r) > OHM_OPEN ? null : Math.round(Math.max(0, r) * 1e3) / 1e3;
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
            return {v: round6(vOf('p', 'n')), i: round6(-sol[branchIdx.get(node.id)])};
        case 'AMMETER':
            return {v: round6(vOf('p', 'n')), i: round6(sol[branchIdx.get(node.id)])};
        case 'VOLTMETER':
            return {v: round6(vOf('p', 'n')), i: 0};
        case 'WATTMETER':
            return {v: round6(vOf('vp', 'vn')), i: round6(sol[branchIdx.get(node.id)])};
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
        case 'SWITCH':
            return {v: round6(vOf('a', 'b')), i: p.closed === 1 ? round6(vOf('a', 'b') / R_SWITCH_CLOSED) : 0};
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
    };
    for (const node of circuit.nodes) {
        if (node.type === 'OHMMETER') {
            out.resistances[node.id] = measureResistance(circuit, ctx, node);
            continue;
        }
        const r = readPart(ctx, node);
        if (!r) {
            continue;
        }
        const p = propsOf(node);
        out.voltages[node.id] = r.v;
        out.currents[node.id] = r.i;
        if (r.power !== undefined) {
            out.powers[node.id] = r.power;
        } else if (POWER_TYPES.includes(node.type)) {
            out.powers[node.id] = round6(r.v * r.i);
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
 * Update the LED and fuse states from a solution.
 *
 * @param {object} circuit validated DC circuit
 * @param {Map<string, number>} pinNet net index by pin key
 * @param {number[]} sol solution vector
 * @param {Map<string, boolean>} leds LED states (mutated)
 * @param {Map<string, boolean>} fuses fuse states (mutated)
 * @returns {boolean} whether any state changed
 */
function updateStates(circuit, pinNet, sol, leds, fuses) {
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
        } else if (node.type === 'FUSE' && !fuses.get(node.id)) {
            if (Math.abs(vOf('a', 'b') / R_SWITCH_CLOSED) > p.ratedCurrent * (1 + FUSE_EPS)) {
                fuses.set(node.id, true);
                changed = true;
            }
        }
    }
    return changed;
}

/**
 * Solve a validated DC circuit.
 *
 * @param {object} circuit validated DC circuit
 * @returns {object} {status, voltages, currents, powers, pinVoltages, leds, lamps, fuses}
 */
export function solveCircuit(circuit) {
    const empty = (status) => ({
        status, voltages: {}, currents: {}, powers: {}, pinVoltages: {}, leds: {}, lamps: {}, fuses: {}, resistances: {},
    });
    const {hasGround, pinNet, netCount} = buildNets(circuit);
    if (!hasGround) {
        return empty('no_ground');
    }
    const branches = circuit.nodes.filter((n) => BRANCH_PINS[n.type]);
    const leds = new Map(circuit.nodes.filter((n) => n.type === 'LED').map((n) => [n.id, false]));
    const fuses = new Map(circuit.nodes.filter((n) => n.type === 'FUSE').map((n) => [n.id, false]));
    const maxIter = Math.max(20, 2 * (leds.size + fuses.size) + 4);
    let sol = null;
    for (let iter = 0; iter < maxIter; iter++) {
        sol = solveStep(circuit, pinNet, netCount, branches, leds, fuses);
        if (!sol) {
            return empty('short_circuit');
        }
        if (!updateStates(circuit, pinNet, sol, leds, fuses)) {
            break;
        }
    }
    if (sol.slice(0, netCount).some((v) => Math.abs(v) > OPEN_VOLTAGE)) {
        return empty('open_circuit');
    }
    const branchIdx = new Map(branches.map((n, i) => [n.id, netCount + i]));
    return collectResults(circuit, {pinNet, sol, branchIdx, leds, fuses, netCount, branches});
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
    return out;
}
