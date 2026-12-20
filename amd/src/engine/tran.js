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
 * ElectroLab transient solver: fixed-step time stepping with companion models of capacitors and inductors
 * (backward Euler or trapezoidal), see docs/SEMANTICS.md.
 *
 * @module     filter_electrolab/engine/tran
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {validateCircuit, prepare, newStates, settle, collect, propsOf, expandCircuit} from './dc';
import {isTransformer, windingPins} from './parts-lazy';
import {countFrequency} from './instruments-lazy';

export const MAX_STEPS = 20000;
const START_FRACTION = 1e-6;
const METHODS = ['be', 'trap'];
const INITIALS = ['zero', 'dc', 'explicit'];

/**
 * Check the run settings.
 *
 * @param {object} opts {tstop, dt, method, ic}
 * @returns {string|null} error code or null
 */
export function validateOptions(opts) {
    const ok = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
    if (!opts || !ok(opts.tstop) || !ok(opts.dt) || opts.dt > opts.tstop) {
        return 'bad_tran';
    }
    if (!METHODS.includes(opts.method || 'be') || !INITIALS.includes(opts.ic || 'zero')) {
        return 'bad_tran';
    }
    return Math.round(opts.tstop / opts.dt) > MAX_STEPS ? 'too_many_steps' : null;
}

/**
 * Initial current of a transformer winding: in the DC operating point the windings are 1 mOhm wires.
 *
 * @param {object|null} dc operating point {setup, sol}, or null for zero initial conditions
 * @param {object} node TRANSFORMER node
 * @param {string} a first pin of the winding
 * @param {string} b second pin
 * @returns {number}
 */
function windingCurrent(dc, node, a, b) {
    if (!dc) {
        return 0;
    }
    const v = (pin) => {
        const net = dc.setup.pinNet.get(node.id + ':' + pin);
        return net === 0 ? 0 : dc.sol[net - 1];
    };
    return (v(a) - v(b)) / 0.001;
}

/**
 * Initial capacitor voltages and inductor currents.
 *
 * @param {object} circuit validated circuit
 * @param {string} ic zero, dc (operating point at t = 0) or explicit (properties v0 and i0)
 * @returns {{cap: Map, ind: Map, status: string, start: object|null}} start holds the LED, fuse, op-amp and junction
 *     states of the operating point, which the first time point starts from (a stiff first step does not find them)
 */
function initialStates(circuit, ic) {
    const cap = new Map();
    const ind = new Map();
    const tr = new Map();
    let dc = null;
    if (ic === 'dc') {
        const setup = prepare(circuit, false);
        const states = newStates(circuit);
        const r = settle(circuit, setup, states);
        if (r.status !== 'ok') {
            return {cap, ind, tr, status: r.status};
        }
        dc = {setup, sol: r.sol, states};
    }
    for (const node of circuit.nodes) {
        const p = propsOf(node);
        if (node.type === 'CAPACITOR') {
            let v = ic === 'explicit' ? p.v0 : 0;
            if (dc) {
                const [na, nb] = [dc.setup.pinNet.get(node.id + ':a'), dc.setup.pinNet.get(node.id + ':b')];
                v = (na === 0 ? 0 : dc.sol[na - 1]) - (nb === 0 ? 0 : dc.sol[nb - 1]);
            }
            cap.set(node.id, {v, i: 0});
        } else if (node.type === 'INDUCTOR') {
            const explicit = ic === 'explicit' ? p.i0 : 0;
            ind.set(node.id, {v: 0, i: dc ? dc.sol[dc.setup.branchIdx.get(node.id)] : explicit});
        } else if (isTransformer(node)) {
            const [p1, p2, s1, s2] = windingPins(node);
            tr.set(node.id, {v1: 0, v2: 0, i1: windingCurrent(dc, node, p1, p2), i2: windingCurrent(dc, node, s1, s2)});
        }
    }
    return {cap, ind, tr, status: 'ok', start: dc ? dc.states : null};
}

/**
 * Store the capacitor and inductor states of the step that was just solved.
 *
 * @param {object} tran transient context (updated in place)
 * @param {object} res collected results of the step
 * @param {object} circuit circuit
 * @param {Map<string, number>} pinNet net index by pin key
 * @param {number[]} sol solution vector of the step
 */
function advance(tran, res, circuit, pinNet, sol) {
    for (const node of circuit.nodes) {
        if (node.type === 'OPAMP') {
            const net = pinNet.get(node.id + ':out');
            tran.op.set(node.id, net === 0 ? 0 : sol[net - 1]);
        }
        if (node.type === 'CAPACITOR') {
            tran.cap.set(node.id, {v: res.voltages[node.id], i: res.currents[node.id]});
        } else if (node.type === 'INDUCTOR') {
            tran.ind.set(node.id, {v: res.voltages[node.id], i: res.currents[node.id]});
        } else if (isTransformer(node)) {
            tran.tr.set(node.id, {
                v1: res.voltages[node.id], i1: res.currents[node.id],
                v2: res.voltages[node.id + ':s'], i2: res.currents[node.id + ':s'],
            });
        }
    }
}

/**
 * Run a transient analysis.
 *
 * @param {object} input circuit (electrolab-v1)
 * @param {{tstop: number, dt: number, method: string, ic: string}} opts run settings
 * @returns {object} {status, t, voltages, currents, powers, net, netOfPin, final, failedAt}; each series is an array per time point
 */
export function runTransient(input, opts) {
    const empty = (status) => ({status, t: [], voltages: {}, currents: {}, powers: {}, net: [], netOfPin: {}, 'final': null});
    const error = validateCircuit(input) || validateOptions(opts);
    if (error) {
        return {...empty('invalid'), error};
    }
    const circuit = expandCircuit(input);
    const setup = prepare(circuit, true);
    if (!setup) {
        return empty('no_ground');
    }
    const init = initialStates(circuit, opts.ic || 'zero');
    if (init.status !== 'ok') {
        return empty(init.status);
    }
    const steps = Math.round(opts.tstop / opts.dt);
    const tran = {
        t: 0, ts: 0, dt: opts.dt * START_FRACTION, trap: false, cap: init.cap, ind: init.ind, tr: init.tr,
        op: new Map(), init: true,
    };
    const states = {...newStates(circuit), ...(init.start ? {
        leds: init.start.leds, fuses: init.start.fuses, nl: init.start.nl, ops: init.start.ops, regs: init.start.regs,
        thy: init.start.thy,
    } : {}), tran};
    const out = {...empty('ok'), dt: opts.dt, method: opts.method || 'be'};
    setup.pinNet.forEach((net, key) => {
        out.netOfPin[key] = net;
    });
    for (let k = 0; k <= setup.netCount; k++) {
        out.net.push([]);
    }
    circuit.nodes.forEach((node) => {
        if (['GROUND', 'JUNCTION', 'NOTE', 'OHMMETER'].includes(node.type)) {
            return;
        }
        (isTransformer(node) ? [node.id, node.id + ':s'] : [node.id]).forEach((key) => {
            out.voltages[key] = [];
            out.currents[key] = [];
            out.powers[key] = [];
        });
    });
    for (let n = 0; n <= steps; n++) {
        tran.t = n * opts.dt;
        tran.ts = Math.max(0, (n - 1) * opts.dt);
        if (n > 0) {
            tran.init = false;
            tran.dt = opts.dt;
            tran.trap = out.method === 'trap';
        }
        const r = settle(circuit, setup, states);
        if (r.status !== 'ok') {
            return {...out, status: r.status, problem: r.problem, failedAt: tran.t};
        }
        const res = collect(circuit, setup, states, r.sol);
        out.t.push(tran.t);
        out.net[0].push(0);
        for (let k = 1; k <= setup.netCount; k++) {
            out.net[k].push(r.sol[k - 1]);
        }
        Object.keys(out.voltages).forEach((id) => {
            out.voltages[id].push(res.voltages[id]);
            out.currents[id].push(res.currents[id]);
            out.powers[id].push(res.powers[id] === undefined ? 0 : res.powers[id]);
        });
        advance(tran, res, circuit, setup.pinNet, r.sol);
        out.final = res;
    }
    circuit.nodes.filter((n) => n.type === 'FREQ_COUNTER').forEach((node) => {
        out.counters = out.counters || {};
        out.counters[node.id] = countFrequency(out.t, out.voltages[node.id], propsOf(node).gate);
    });
    return out;
}

/**
 * The series a signal specification names.
 *
 * @param {object} run result of runTransient
 * @param {string} spec v:ID (voltage across a part), i:ID (current through it), p:ID (power) or n:ID:PIN (pin potential);
 *     the secondary of a transformer is v:ID:s, i:ID:s and p:ID:s
 * @returns {number[]|null} samples or null for an unknown signal
 */
export function signal(run, spec) {
    const [kind, id, pin] = String(spec).split(':');
    if (kind === 'n') {
        const net = run.netOfPin[id + ':' + pin];
        return net === undefined ? null : run.net[net];
    }
    const table = {v: run.voltages, i: run.currents, p: run.powers}[kind];
    const key = pin === 's' ? id + ':s' : id;
    return table && table[key] ? table[key] : null;
}

/**
 * Value of a series at time t, interpolated linearly between samples and clamped at the ends.
 *
 * @param {number[]} t sample times
 * @param {number[]} y samples
 * @param {number} at time
 * @returns {number}
 */
export function valueAt(t, y, at) {
    if (at <= t[0]) {
        return y[0];
    }
    const last = t.length - 1;
    if (at >= t[last]) {
        return y[last];
    }
    let lo = 0;
    let hi = last;
    while (hi - lo > 1) {
        const mid = Math.floor((lo + hi) / 2);
        if (t[mid] <= at) {
            lo = mid;
        } else {
            hi = mid;
        }
    }
    return y[lo] + (y[hi] - y[lo]) * (at - t[lo]) / (t[hi] - t[lo]);
}

/**
 * First time the series crosses a level, interpolated; null when it never does.
 *
 * @param {number[]} t sample times
 * @param {number[]} y samples
 * @param {number} level threshold
 * @returns {number|null}
 */
export function crossing(t, y, level) {
    for (let k = 1; k < y.length; k++) {
        if ((y[k - 1] - level) * (y[k] - level) <= 0 && y[k - 1] !== y[k]) {
            return t[k - 1] + (t[k] - t[k - 1]) * (level - y[k - 1]) / (y[k] - y[k - 1]);
        }
    }
    return null;
}

/**
 * Time at which a series leaves its first value (by more than 0.01 percent of its total change, at least 3e-6): the
 * start of a step response that begins after a delay.
 *
 * @param {number[]} t sample times
 * @param {number[]} y samples
 * @returns {number}
 */
function departure(t, y) {
    const level = Math.max(1e-4 * Math.abs(y[y.length - 1] - y[0]), 3e-6);
    let k = 0;
    while (k < y.length - 1 && Math.abs(y[k + 1] - y[0]) <= level) {
        k++;
    }
    if (k >= y.length - 1) {
        return t[0];
    }
    const side = Math.sign(y[k + 1] - y[0]);
    return t[k] + (t[k + 1] - t[k]) * (y[0] + side * level - y[k]) / (y[k + 1] - y[k]);
}

/**
 * Measurements of a series: min, max, peak to peak, mean, rms, final value, rise time (10 to 90 percent of the way from
 * the first to the last value) and time constant (time to reach 63.2 percent of that way, counted from the moment
 * the series leaves its first value).
 *
 * @param {number[]} t sample times
 * @param {number[]} y samples
 * @returns {object}
 */
export function measure(t, y) {
    const n = y.length;
    let min = Infinity;
    let max = -Infinity;
    let area = 0;
    let sq = 0;
    for (let k = 0; k < n; k++) {
        min = Math.min(min, y[k]);
        max = Math.max(max, y[k]);
        if (k > 0) {
            const w = t[k] - t[k - 1];
            area += w * (y[k] + y[k - 1]) / 2;
            sq += w * (y[k] * y[k] + y[k - 1] * y[k - 1]) / 2;
        }
    }
    const span = t[n - 1] - t[0];
    const [first, last] = [y[0], y[n - 1]];
    const at = (f) => crossing(t, y, first + (last - first) * f);
    const [t10, t90, t632] = [at(0.1), at(0.9), at(1 - Math.exp(-1))];
    const start = departure(t, y);
    return {
        min, max, pp: max - min, mean: span > 0 ? area / span : first, rms: span > 0 ? Math.sqrt(sq / span) : Math.abs(first),
        'final': last, riseTime: t10 !== null && t90 !== null ? t90 - t10 : null, tau: t632 === null ? null : t632 - start,
    };
}

/**
 * Run one transient golden test case: the expected output holds the status, the number of steps and the voltages and
 * currents of every part at the listed times.
 *
 * @param {{circuit: object, run: object}} testCase golden case
 * @returns {object}
 */
export function runTranCase(testCase) {
    const error = validateCircuit(testCase.circuit) || validateOptions(testCase.run);
    if (error) {
        return {valid: false, error};
    }
    if (testCase.run.type === 'validate') {
        return {valid: true};
    }
    const run = runTransient(testCase.circuit, testCase.run);
    const out = {status: run.status, steps: run.t.length, samples: []};
    for (const at of testCase.run.at || []) {
        const sample = {t: at, voltages: {}, currents: {}};
        Object.keys(run.voltages).forEach((id) => {
            sample.voltages[id] = valueAt(run.t, run.voltages[id], at);
            sample.currents[id] = valueAt(run.t, run.currents[id], at);
        });
        out.samples.push(sample);
    }
    if (run.counters) {
        out.counters = run.counters;
    }
    return out;
}
