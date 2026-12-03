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
 * Transient golden corpus and closed-form checks of the ElectroLab time stepping (amd/src/engine/tran.js).
 *
 * @module     filter_electrolab/tests/golden/tran.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {runTransient, runTranCase, signal, valueAt, measure, crossing, validateOptions} from '../../amd/src/engine/tran.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'golden-tran');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
const load = (name) => JSON.parse(fs.readFileSync(path.join(dir, files.find((f) => f.includes(name))), 'utf8'));

/**
 * Deep comparison where numbers may differ by 1e-9 absolute plus 1e-5 relative (the PHP mirror uses the same rule).
 *
 * @param {*} actual value
 * @param {*} expected value
 * @param {string} where path for the message
 */
function near(actual, expected, where = '') {
    if (typeof expected === 'number' && typeof actual === 'number') {
        assert.ok(Math.abs(actual - expected) <= 1e-9 + 1e-5 * Math.abs(expected), where + ': ' + actual + ' vs ' + expected);
    } else if (expected && typeof expected === 'object') {
        assert.deepEqual(Object.keys(actual).sort(), Object.keys(expected).sort(), where);
        Object.keys(expected).forEach((k) => near(actual[k], expected[k], where + '.' + k));
    } else {
        assert.equal(actual, expected, where);
    }
}

test('transient corpus is not empty', () => {
    assert.ok(files.length >= 20, 'got ' + files.length);
});

for (const file of files) {
    test('tran:' + file, () => {
        const testCase = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
        near(runTranCase(testCase), testCase.expected);
    });
}

/**
 * Compare a sampled series with a closed form within an error bound.
 *
 * @param {object} testCase golden case
 * @param {string} spec signal
 * @param {Function} f closed form f(t)
 * @param {number} bound absolute error bound in the signal unit
 */
function closedForm(testCase, spec, f, bound) {
    const run = runTransient(testCase.circuit, testCase.run);
    assert.equal(run.status, 'ok');
    const y = signal(run, spec);
    let worst = 0;
    run.t.forEach((t, k) => {
        worst = Math.max(worst, Math.abs(y[k] - f(t)));
    });
    assert.ok(worst <= bound, spec + ' worst error ' + worst + ' > ' + bound);
}

test('RC charge follows V (1 - exp(-t / RC)) (trapezoidal, 1e-4 V)', () => {
    closedForm(load('rc-charge-trap'), 'v:c1', (t) => 5 * (1 - Math.exp(-t / 1e-3)), 1e-4);
});

test('RC charge with backward Euler stays within 0.5 percent of the final value', () => {
    closedForm(load('rc-charge-be'), 'v:c1', (t) => 5 * (1 - Math.exp(-t / 1e-3)), 0.025);
});

test('RC discharge follows V0 exp(-t / RC)', () => {
    closedForm(load('rc-discharge'), 'v:c1', (t) => 5 * Math.exp(-t / 1e-3), 1e-4);
});

test('RC reaches 63.2 percent after one time constant', () => {
    const run = runTransient(load('rc-charge-trap').circuit, {tstop: 0.01, dt: 1e-5, method: 'trap', ic: 'zero'});
    const y = signal(run, 'v:c1');
    assert.ok(Math.abs(valueAt(run.t, y, 1e-3) - 5 * (1 - Math.exp(-1))) < 1e-4);
    assert.ok(Math.abs(crossing(run.t, y, 5 * (1 - Math.exp(-1))) - 1e-3) < 1e-6);
    assert.ok(Math.abs(measure(run.t, y).riseTime - 1e-3 * Math.log(9)) < 3e-5);
});

test('RL current follows (V / R) (1 - exp(-R t / L))', () => {
    closedForm(load('rl-rise'), 'i:l1', (t) => 0.05 * (1 - Math.exp(-t / 1e-3)), 1e-6);
});

test('underdamped series RLC follows the damped cosine', () => {
    const a = 10 / (2 * 0.01);
    const wd = Math.sqrt(1 / (0.01 * 1e-5) - a * a);
    closedForm(load('rlc-underdamped'), 'v:c1',
        (t) => 5 * (1 - Math.exp(-a * t) * (Math.cos(wd * t) + a / wd * Math.sin(wd * t))), 2e-4);
});

test('overdamped series RLC follows the two-exponential form', () => {
    const r = 200;
    const a = r / (2 * 0.01);
    const w = Math.sqrt(a * a - 1 / (0.01 * 1e-5));
    const [s1, s2] = [-a + w, -a - w];
    closedForm(load('rlc-overdamped'), 'v:c1',
        (t) => 5 * (1 + (s2 * Math.exp(s1 * t) - s1 * Math.exp(s2 * t)) / (s1 - s2)), 1e-3);
});

test('an RC low pass at its corner frequency has gain 0.707 in steady state', () => {
    const c = load('rc-sine').circuit;
    const run = runTransient(c, {tstop: 0.05, dt: 2e-5, method: 'trap', ic: 'zero'});
    const out = signal(run, 'v:c1').slice(Math.round(0.04 / 2e-5));
    const peak = Math.max(...out);
    assert.ok(Math.abs(peak - 5 / Math.SQRT2) < 0.01, 'peak ' + peak);
});

test('the DC operating point start has no transient', () => {
    const run = runTransient(load('rc-dc-start').circuit, load('rc-dc-start').run);
    const y = signal(run, 'v:c1');
    assert.ok(Math.abs(y[0] - 5) < 1e-6 && Math.abs(y[y.length - 1] - 5) < 1e-6);
});

test('the half-wave rectifier peak is the source peak minus one diode drop', () => {
    const run = runTransient(load('half-wave-rectifier').circuit, load('half-wave-rectifier').run);
    const m = measure(run.t, signal(run, 'v:r1'));
    assert.ok(m.max > 9.2 && m.max < 9.4, 'peak ' + m.max);
    assert.ok(m.pp > 0);
});

test('the flyback diode current decays with L / R toward minus one diode drop over R', () => {
    const run = runTransient(load('flyback-diode').circuit, load('flyback-diode').run);
    const i = signal(run, 'i:l1');
    const [a, b] = [valueAt(run.t, i, 0.003), valueAt(run.t, i, 0.005)];
    const drop = 0.75 / 40;
    assert.ok(Math.abs(b - ((a + drop) * Math.exp(-0.002 / 1.25e-3) - drop)) < 1e-3, a + ' ' + b);
});

test('the timed switch toggles at the scheduled times', () => {
    const run = runTransient(load('timed-switch').circuit, load('timed-switch').run);
    const y = signal(run, 'v:r1');
    assert.deepEqual([0, 0.0009, 0.001, 0.002, 0.003, 0.004].map((t) => Math.round(valueAt(run.t, y, t))), [0, 0, 0, 5, 5, 0]);
});

test('settings are validated', () => {
    assert.equal(validateOptions({tstop: 1, dt: 1e-3, method: 'be', ic: 'zero'}), null);
    assert.equal(validateOptions({tstop: 1, dt: 2, method: 'be', ic: 'zero'}), 'bad_tran');
    assert.equal(validateOptions({tstop: 1, dt: 1e-6}), 'too_many_steps');
});

test('three-phase source in a transient run: 326.6 V peak, the three line currents sum to zero without a neutral', () => {
    const c = load('three-phase-star').circuit;
    const run = runTransient(c, {tstop: 0.02, dt: 1e-4, method: 'trap', ic: 'zero'});
    const at = (id, t) => valueAt(run.t, run.currents[id], t);
    assert.ok(Math.abs(valueAt(run.t, run.voltages.s_a, 0.005) - 400 * Math.SQRT2 / Math.sqrt(3)) < 1e-6);
    [0.003, 0.0071, 0.0133, 0.02].forEach((t) => {
        assert.ok(Math.abs(at('s_a', t) + at('s_b', t) + at('s_c', t)) < 5e-6, 'sum at ' + t);
    });
});
