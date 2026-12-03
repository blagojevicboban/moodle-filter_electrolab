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
 * Analytic checks of the ElectroLab operational amplifier: closed-loop gain formulas, saturation, Schmitt thresholds
 * and the integrator slope, compared with textbook values rather than with stored corpus numbers.
 *
 * @module     filter_electrolab/tests/golden/opamp.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runCase} from '../../amd/src/engine/dc.js';
import {runTransient, signal, valueAt} from '../../amd/src/engine/tran.js';

const wire = (from, to, i) => ({id: 'w' + i, from, to});
const circuit = (nodes, pairs) => ({
    schema: 'electrolab-v1', meta: {title: 't'}, nodes, wires: pairs.map((p, i) => wire(p[0], p[1], i + 1)),
});
const res = (id, r) => ({id, type: 'RESISTOR', label: id, props: {resistance: r}});
const src = (id, v) => ({id, type: 'VOLTAGE_SOURCE', label: id, props: {voltage: v}});
const amp = (props = {}) => ({id: 'u1', type: 'OPAMP', label: 'U1', props});
const gnd = {id: 'gnd', type: 'GROUND'};
const solve = (c) => runCase({circuit: c, run: {type: 'solve'}});
const close = (actual, expected, rel, what) => {
    assert.ok(Math.abs(actual - expected) <= rel * Math.abs(expected), what + ': ' + actual + ' vs ' + expected);
};

test('inverting amplifier: Vout = -(Rf / Rin) * Vin for an ideal op-amp', () => {
    const c = circuit([src('v1', 0.5), res('r1', 2200), res('r2', 33000), amp({ideal: 1}), gnd], [
        ['v1:p', 'r1:a'], ['r1:b', 'u1:inn'], ['r2:a', 'u1:inn'], ['r2:b', 'u1:out'], ['u1:inp', 'gnd:gnd'], ['v1:n', 'gnd:gnd'],
    ]);
    close(solve(c).voltages.u1, -0.5 * 33000 / 2200, 1e-6, 'vout');
});

test('non-inverting amplifier: Vout = (1 + Rf / Rg) * Vin', () => {
    const c = circuit([src('v1', 0.3), res('r1', 1000), res('r2', 4700), amp({ideal: 1}), gnd], [
        ['v1:p', 'u1:inp'], ['v1:n', 'gnd:gnd'], ['r1:a', 'gnd:gnd'], ['r1:b', 'u1:inn'], ['r2:a', 'u1:inn'], ['r2:b', 'u1:out'],
    ]);
    close(solve(c).voltages.u1, 0.3 * (1 + 4.7), 1e-6, 'vout');
});

test('finite open-loop gain: the closed-loop gain is A / (1 + A * beta)', () => {
    const gain = 1000;
    const c = circuit([src('v1', 0.01), res('r1', 1000), res('r2', 9000), amp({gain}), gnd], [
        ['v1:p', 'u1:inp'], ['v1:n', 'gnd:gnd'], ['r1:a', 'gnd:gnd'], ['r1:b', 'u1:inn'], ['r2:a', 'u1:inn'], ['r2:b', 'u1:out'],
    ]);
    const beta = 1000 / 10000;
    close(solve(c).voltages.u1, 0.01 * gain / (1 + gain * beta), 1e-6, 'vout');
});

test('output saturates at the rail and the state says so', () => {
    const c = circuit([src('v1', 2), res('r1', 1000), res('r2', 10000), amp({ideal: 0}), gnd], [
        ['v1:p', 'r1:a'], ['r1:b', 'u1:inn'], ['r2:a', 'u1:inn'], ['r2:b', 'u1:out'], ['u1:inp', 'gnd:gnd'], ['v1:n', 'gnd:gnd'],
    ]);
    const out = solve(c);
    close(out.voltages.u1, -12, 1e-9, 'vout');
    assert.equal(out.opamps.u1.state, 'sat_low');
});

test('Schmitt trigger: switches at plus and minus Vsat * R1 / (R1 + R2)', () => {
    const run = runTransient(circuit([
        {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', props: {shape: 0, amplitude: 10, frequency: 100}},
        res('r1', 1000), res('r2', 3000), amp(), gnd,
    ], [
        ['w1:p', 'u1:inn'], ['w1:n', 'gnd:gnd'], ['u1:out', 'r2:b'], ['r2:a', 'u1:inp'], ['r1:b', 'u1:inp'], ['r1:a', 'gnd:gnd'],
    ]), {tstop: 0.02, dt: 1e-5, method: 'be', ic: 'zero'});
    const vin = signal(run, 'v:w1');
    const vout = signal(run, 'v:u1');
    const threshold = 12 * 1000 / 4000;
    let flips = 0;
    for (let i = 1; i < run.t.length; i++) {
        if (Math.sign(vout[i] - 0) !== Math.sign(vout[i - 1] - 0) && Math.abs(vout[i] - vout[i - 1]) > 20) {
            flips++;
            // A flip happens only after the input passed the threshold of the previous output level.
            close(Math.abs(vin[i]), threshold, 0.02, 'threshold at t=' + run.t[i]);
        }
    }
    assert.ok(flips >= 3, 'flips ' + flips);
});

test('integrator: a constant input gives a ramp with slope -Vin / (R * C)', () => {
    const r = 10000;
    const cap = 1e-7;
    const run = runTransient(circuit([
        src('v1', 1), res('r1', r), {id: 'c1', type: 'CAPACITOR', label: 'C1', props: {capacitance: cap}}, amp(), gnd,
    ], [
        ['v1:p', 'r1:a'], ['r1:b', 'u1:inn'], ['c1:a', 'u1:inn'], ['c1:b', 'u1:out'], ['u1:inp', 'gnd:gnd'], ['v1:n', 'gnd:gnd'],
    ]), {tstop: 0.005, dt: 1e-5, method: 'trap', ic: 'zero'});
    const y = signal(run, 'v:u1');
    const slope = (valueAt(run.t, y, 0.004) - valueAt(run.t, y, 0.002)) / 0.002;
    close(slope, -1 / (r * cap), 1e-3, 'slope');
});
