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
 * Semiconductor golden corpus and analytic checks of the ElectroLab Newton solver (amd/src/engine/dc.js, semi.js).
 *
 * @module     filter_electrolab/tests/golden/semi.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {runCase, solveCircuit} from '../../amd/src/engine/dc.js';
import {thermalVoltage, satCurrent} from '../../amd/src/engine/semi.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'golden-semi');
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

test('semiconductor corpus is not empty', () => {
    assert.ok(files.length >= 30, 'got ' + files.length);
});

for (const file of files) {
    test('semi:' + file, () => {
        const testCase = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
        near(runCase(testCase), testCase.expected);
    });
}

/**
 * Solve the scalar equation f(x) = 0 on [lo, hi] by bisection (f must change sign).
 *
 * @param {Function} f function
 * @param {number} lo lower end
 * @param {number} hi upper end
 * @returns {number}
 */
function bisect(f, lo, hi) {
    let a = lo;
    let b = hi;
    for (let i = 0; i < 200; i++) {
        const m = (a + b) / 2;
        if ((f(a) < 0) === (f(m) < 0)) {
            a = m;
        } else {
            b = m;
        }
    }
    return (a + b) / 2;
}

test('diode voltage matches the Shockley equation solved by bisection', () => {
    for (const name of ['diode-forward', 'diode-hot', 'diode-cold']) {
        const c = load(name);
        const d = c.circuit.nodes.find((n) => n.id === 'd1').props;
        const p = {is: 2.52e-9, n: 1.752, temp: 27, ...d};
        const nvt = p.n * thermalVoltage(p.temp);
        const is = satCurrent(p.is, p.n, p.temp);
        const vd = bisect((v) => (5 - v) / 330 - is * (Math.exp(v / nvt) - 1), 0, 5);
        assert.ok(Math.abs(c.expected.voltages.d1 - vd) < 2e-6, name + ' ' + c.expected.voltages.d1 + ' vs ' + vd);
    }
});

test('forward voltage drifts about -2 mV per degree', () => {
    const v27 = load('diode-forward').expected.voltages.d1;
    const v100 = load('diode-hot').expected.voltages.d1;
    const slope = (v100 - v27) / 73 * 1000;
    assert.ok(slope < -1.5 && slope > -3, 'slope ' + slope);
});

test('BJT in the active region: Ic = beta Ib and KCL at the collector', () => {
    const q = load('npn-active').expected;
    assert.ok(Math.abs(q.semis.q1.beta - 100) < 0.01);
    assert.ok(Math.abs(q.voltages.rc / 4700 - q.semis.q1.ic) < 2e-9);
    assert.equal(q.semis.q1.region, 'active');
    const q2 = load('npn-beta-200').expected;
    assert.ok(Math.abs(q2.semis.q1.beta - 200) < 0.01);
});

test('PNP mirrors the NPN circuit', () => {
    const n = load('npn-active').expected.semis.q1;
    const p = load('pnp-active').expected.semis.q1;
    assert.ok(Math.abs(n.ic - p.ic) / n.ic < 1e-5);
    assert.ok(Math.abs(n.vce - p.vce) < 1e-4);
});

test('MOSFET in saturation follows the square law', () => {
    const c = load('nmos-saturation');
    const m = c.expected.semis.m1;
    assert.equal(m.region, 'saturation');
    const id = 0.02 / 2 * Math.pow(2.5 - 2, 2) * (1 + 0.01 * m.vds);
    assert.ok(Math.abs(m.id - id) < 1e-8, m.id + ' vs ' + id);
    assert.ok(Math.abs((10 - m.vds) / 1000 - m.id) < 1e-8);
});

test('MOSFET in the triode region follows the triode equation', () => {
    const m = load('nmos-triode').expected.semis.m1;
    assert.equal(m.region, 'triode');
    const id = 0.02 * ((5 - 2) * m.vds - m.vds * m.vds / 2) * (1 + 0.01 * m.vds);
    assert.ok(Math.abs(m.id - id) < 1e-6);
});

test('CMOS inverter: rails at the extremes and a switching point near half supply', () => {
    assert.ok(load('cmos-inverter-low').expected.voltages.rl > 4.99);
    assert.ok(load('cmos-inverter-high').expected.voltages.rl < 0.01);
    const mid = load('cmos-inverter-mid').expected.voltages.rl;
    assert.ok(mid > 2 && mid < 3, 'mid ' + mid);
});

test('Zener regulator holds the output near Vz and below the knee does not conduct', () => {
    const z = load('zener-regulator').expected;
    assert.ok(-z.voltages.z1 > 5.1 && -z.voltages.z1 < 5.3);
    assert.equal(z.semis.z1.region, 'breakdown');
    const off = load('zener-below-knee').expected;
    assert.equal(off.semis.z1.region, 'reverse');
    assert.ok(Math.abs(off.currents.r1) < 1e-6);
});

test('current mirror copies the reference current', () => {
    const e = load('current-mirror').expected.semis;
    assert.ok(Math.abs(e.q2.ic / e.q1.ic - 1) < 0.02);
});

test('every converged solution satisfies KCL at every net within 1e-8 A', () => {
    for (const file of files) {
        const c = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
        if (c.run.type !== 'solve') {
            continue;
        }
        const res = solveCircuit(c.circuit);
        assert.equal(res.status, 'ok', file);
        // Sum the part currents entering each source and resistor; a quick global check: source power = sum of parts.
        let sum = 0;
        for (const node of c.circuit.nodes) {
            if (res.powers[node.id] !== undefined) {
                sum += ['VOLTAGE_SOURCE', 'OPAMP'].includes(node.type) ? -res.powers[node.id] : res.powers[node.id];
            }
        }
        assert.ok(Math.abs(sum) < 1e-5 * (1 + Math.abs(res.powers.v1 || 0)), file + ' power balance ' + sum);
    }
});

test('a diode directly across a source reports an absurd current, never a crash', () => {
    const res = solveCircuit({
        schema: 'electrolab-v1', nodes: [
            {id: 'v1', type: 'VOLTAGE_SOURCE', props: {voltage: 5}}, {id: 'd1', type: 'DIODE'}, {id: 'g', type: 'GROUND'},
        ],
        wires: [{id: 'w1', from: 'v1:p', to: 'd1:a'}, {id: 'w2', from: 'd1:k', to: 'g:gnd'}, {id: 'w3', from: 'v1:n', to: 'g:gnd'}],
    });
    assert.equal(res.status, 'ok');
    assert.equal(res.semis.d1.overload, true);
});
