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
 * DC sweep: one source or potentiometer is stepped and the DC operating point is solved at every value, optionally for
 * several values of a second one (a family of curves). Mirrored by qtype_electrolab\local\dcsweep_simulator, see
 * docs/SEMANTICS.md.
 *
 * @module     filter_electrolab/engine/dcsweep
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {validateCircuit, prepare, newStates, settle, collect, expandCircuit} from './dc';
import {signal} from './tran';

export const MAX_POINTS = 2000;
export const MAX_CURVES = 10;
export const MEASURES = ['at', 'slope', 'crossing', 'min', 'max'];

// The quantity that can be stepped, by part type: property name and its range.
export const SWEEPABLE = {
    VOLTAGE_SOURCE: ['voltage', 0, 100],
    CURRENT_SOURCE: ['current', 0, 10],
    POTENTIOMETER: ['position', 0, 1],
    BATTERY: ['emf', 0, 100],
};

const finite = (v) => typeof v === 'number' && Number.isFinite(v);
const round12 = (v) => Math.round(v * 1e12) / 1e12;

/**
 * The stepped quantity of a part, or null when the part cannot be swept.
 *
 * @param {object} circuit circuit
 * @param {string} id node id
 * @returns {Array|null} [property, minimum, maximum]
 */
function sweepableOf(circuit, id) {
    const node = circuit.nodes.find((n) => n.id === id);
    return node && SWEEPABLE[node.type] ? SWEEPABLE[node.type] : null;
}

/**
 * Check the second parameter of a sweep.
 *
 * @param {object} circuit circuit
 * @param {object} opts sweep settings
 * @returns {boolean} true without a parameter or with a valid one
 */
function paramOk(circuit, opts) {
    const p = opts.param;
    if (p === undefined || p === null) {
        return true;
    }
    const range = p.id !== opts.source ? sweepableOf(circuit, p.id) : null;
    if (!range || !Array.isArray(p.values) || p.values.length < 1 || p.values.length > MAX_CURVES) {
        return false;
    }
    return p.values.every((v) => finite(v) && v >= range[1] && v <= range[2]);
}

/**
 * Number of points of a sweep.
 *
 * @param {{start: number, stop: number, step: number}} opts sweep settings
 * @returns {number}
 */
export function pointCount(opts) {
    return Math.floor((opts.stop - opts.start) / opts.step + 1e-9) + 1;
}

/**
 * Check the settings of a sweep.
 *
 * @param {object} circuit circuit
 * @param {{source: string, start: number, stop: number, step: number, param: object}} opts settings
 * @returns {string|null} error code or null
 */
export function validateSweep(circuit, opts) {
    const range = opts ? sweepableOf(circuit, opts.source) : null;
    if (!range) {
        return 'bad_sweep';
    }
    const inside = (v) => finite(v) && v >= range[1] && v <= range[2];
    if (!inside(opts.start) || !inside(opts.stop) || !finite(opts.step) || !((opts.stop - opts.start) / opts.step > 0)) {
        return 'bad_sweep';
    }
    if (!paramOk(circuit, opts)) {
        return 'bad_sweep';
    }
    return pointCount(opts) > MAX_POINTS ? 'too_many_points' : null;
}

/**
 * Add the readings of one point to a curve.
 *
 * @param {object} curve curve being filled
 * @param {object} res collected results of the point
 * @param {number[]} sol solution vector
 */
function record(curve, res, sol) {
    Object.keys(curve.voltages).forEach((id) => {
        curve.voltages[id].push(res.voltages[id]);
        curve.currents[id].push(res.currents[id]);
        curve.powers[id].push(res.powers[id] === undefined ? 0 : res.powers[id]);
    });
    curve.net.forEach((series, k) => series.push(k === 0 ? 0 : sol[k - 1]));
    Object.keys(res.semis).forEach((id) => {
        const own = curve.semis[id] || (curve.semis[id] = {});
        Object.keys(res.semis[id]).filter((key) => typeof res.semis[id][key] === 'number').forEach((key) => {
            (own[key] || (own[key] = [])).push(res.semis[id][key]);
        });
    });
}

/**
 * An empty curve for the parts that have readings.
 *
 * @param {object} res results of the first point
 * @param {object} setup result of prepare()
 * @param {Object<string, number>} netOfPin net index by pin key
 * @returns {object}
 */
function emptyCurve(res, setup, netOfPin) {
    const curve = {param: null, voltages: {}, currents: {}, powers: {}, net: [], netOfPin, semis: {}};
    Object.keys(res.voltages).forEach((id) => {
        curve.voltages[id] = [];
        curve.currents[id] = [];
        curve.powers[id] = [];
    });
    for (let k = 0; k <= setup.netCount; k++) {
        curve.net.push([]);
    }
    return curve;
}

/**
 * Solve all points of one curve. Each point starts from the states of the previous one, so a fuse stays blown, a
 * comparator keeps its hysteresis and the iteration of the semiconductors continues from the last solution.
 *
 * @param {object} circuit private copy of the expanded circuit, its swept properties are overwritten
 * @param {object} setup result of prepare()
 * @param {object} opts sweep settings
 * @param {number[]} xs values of the swept quantity
 * @param {number|null} param value of the second quantity
 * @returns {{status: string, problem: string, failedAt: number, curve: object}}
 */
function runCurve(circuit, setup, opts, xs, param) {
    const set = (id, value) => {
        const node = circuit.nodes.find((n) => n.id === id);
        node.props = {...(node.props || {}), [SWEEPABLE[node.type][0]]: value};
    };
    if (param !== null) {
        set(opts.param.id, param);
    }
    let states = newStates(circuit);
    let curve = null;
    const netOfPin = {};
    setup.pinNet.forEach((net, key) => {
        netOfPin[key] = net;
    });
    for (const x of xs) {
        set(opts.source, x);
        let r = settle(circuit, setup, states);
        if (r.status !== 'ok') {
            // The previous point is a bad starting guess after a jump: try once more from scratch.
            states = newStates(circuit);
            r = settle(circuit, setup, states);
        }
        if (r.status !== 'ok') {
            return {status: r.status, problem: r.problem, failedAt: x, curve: null};
        }
        const res = collect(circuit, setup, states, r.sol);
        curve = curve || emptyCurve(res, setup, netOfPin);
        record(curve, res, r.sol);
    }
    curve.param = param;
    return {status: 'ok', problem: '', failedAt: 0, curve};
}

/**
 * Run a DC sweep.
 *
 * @param {object} input circuit (electrolab-v1)
 * @param {{source: string, start: number, stop: number, step: number, param: {id: string, values: number[]}}} opts settings
 * @returns {object} {status, x, curves, error, problem, failedAt}; a curve has param, voltages, currents, powers, net,
 *     netOfPin and semis, each series with one value per point
 */
export function runSweep(input, opts) {
    const empty = (status) => ({status, x: [], curves: []});
    const error = validateCircuit(input) || validateSweep(input, opts);
    if (error) {
        return {...empty('invalid'), error};
    }
    const circuit = JSON.parse(JSON.stringify(expandCircuit(input)));
    const setup = prepare(circuit);
    if (!setup) {
        return empty('no_ground');
    }
    const range = sweepableOf(input, opts.source);
    const xs = [];
    for (let k = 0; k < pointCount(opts); k++) {
        xs.push(Math.min(range[2], Math.max(range[1], round12(opts.start + k * opts.step))));
    }
    const out = {...empty('ok'), x: xs};
    for (const param of opts.param ? opts.param.values : [null]) {
        const r = runCurve(circuit, setup, opts, xs, param);
        if (r.status !== 'ok') {
            return {...empty(r.status), problem: r.problem, failedAt: r.failedAt};
        }
        out.curves.push(r.curve);
    }
    return out;
}

/**
 * The series a signal specification names on one curve: `x` (the stepped quantity), v:ID, i:ID, p:ID, n:ID:PIN, or
 * semi:ID:KEY (ib, ic, vbe, vce, id, vgs, vds of a semiconductor).
 *
 * @param {object} run result of runSweep
 * @param {number} index curve index
 * @param {string} spec signal
 * @returns {number[]|null} samples or null for an unknown signal
 */
export function sweepSignal(run, index, spec) {
    const curve = run.curves[index];
    if (!curve) {
        return null;
    }
    if (spec === 'x') {
        return run.x;
    }
    const [kind, id, key] = String(spec).split(':');
    if (kind === 'semi') {
        return (curve.semis[id] && curve.semis[id][key]) || null;
    }
    return signal(curve, spec);
}

/**
 * Interpolate B where the series A first reaches a value.
 *
 * @param {number[]} a series searched
 * @param {number[]} b series read
 * @param {number} value value of A
 * @returns {{y: number, slope: number}|null} B and dB/dA there, or null when A never reaches the value
 */
function locate(a, b, value) {
    for (let k = 1; k < a.length; k++) {
        if ((a[k - 1] - value) * (a[k] - value) <= 0 && a[k - 1] !== a[k]) {
            const slope = (b[k] - b[k - 1]) / (a[k] - a[k - 1]);
            return {y: b[k - 1] + slope * (value - a[k - 1]), slope};
        }
    }
    return null;
}

/**
 * A measurement on a curve y(x): `at` (y where x is `at`), `slope` (dy/dx there), `crossing` (x where y reaches
 * `level`), `min` and `max` of y. Everything is interpolated linearly between the points.
 *
 * @param {number[]} x abscissa
 * @param {number[]} y ordinate
 * @param {{measure: string, at: number, level: number}} what measurement
 * @returns {number|null} the value, or null when it does not exist on this curve
 */
export function sweepMeasure(x, y, what) {
    if (!x || !y || !x.length) {
        return null;
    }
    if (what.measure === 'min' || what.measure === 'max') {
        return Math[what.measure](...y);
    }
    if (what.measure === 'crossing') {
        const hit = locate(y, x, what.level);
        return hit ? hit.y : null;
    }
    const hit = locate(x, y, what.at);
    if (!hit) {
        return null;
    }
    return what.measure === 'slope' ? hit.slope : hit.y;
}

/**
 * Run one golden test case: the values of the listed signals at the listed point indices of every curve.
 *
 * @param {{circuit: object, run: object}} testCase golden case; run is {source, start, stop, step, param, points, signals}
 * @returns {object}
 */
export function runSweepCase(testCase) {
    const run = runSweep(testCase.circuit, testCase.run);
    if (run.status !== 'ok') {
        return {status: run.status, ...(run.error ? {error: run.error} : {})};
    }
    const points = testCase.run.points || [0, run.x.length - 1];
    return {
        status: 'ok',
        count: run.x.length,
        x: points.map((k) => run.x[k]),
        curves: run.curves.map((curve, i) => ({
            param: curve.param,
            values: testCase.run.signals.map((spec) => {
                const series = sweepSignal(run, i, spec);
                // Adding 0 turns -0 into 0, which is how it is read back from JSON.
                return series ? points.map((k) => series[k] + 0) : null;
            }),
        })),
    };
}
