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
 * Golden corpus of voltage regulators and transient transformers, with hand calculations.
 *
 * @module     filter_electrolab/tests/golden/power.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {runCase, solveCircuit} from '../../amd/src/engine/dc.js';
import {runTranCase, runTransient, signal, measure} from '../../amd/src/engine/tran.js';
import {analyzeAc} from '../../amd/src/engine/ac.js';
import {getPreset} from '../../amd/src/ui/presets-lazy.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'golden-power');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
const load = (name) => JSON.parse(fs.readFileSync(path.join(dir, files.find((f) => f.includes(name))), 'utf8'));
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, a + ' vs ' + b);

for (const file of files) {
    test('power:' + file, () => {
        const testCase = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
        const out = testCase.run.tstop ? runTranCase(testCase) : runCase(testCase);
        assert.deepEqual(out, testCase.expected);
    });
}

test('regulator states follow the hand calculation', () => {
    const state = (name) => load(name).expected.regulators.u1;
    near(state('reg-regulating').vout, 5, 1e-6);
    near(load('reg-regulating').expected.currents.v1, 0.055, 1e-6);
    near(state('reg-dropout').vout, 4, 1e-6);
    assert.equal(state('reg-off').state, 'off');
    near(state('reg-limit').iout, 1.5, 1e-6);
    near(state('reg-negative').vout, -5, 1e-6);
    // 5 mA of quiescent current through 200 ohm raise the gnd pin by 1 V.
    near(load('reg-raised-gnd').expected.voltages.r1, 6, 1e-5);
});

test('a transient transformer agrees with the AC analysis in the steady state', () => {
    for (const name of ['trafo-ideal', 'trafo-coupled-trap']) {
        const {circuit} = load(name);
        const run = runTransient(circuit, {tstop: 0.2, dt: 2e-5, method: 'trap'});
        const ac = analyzeAc(circuit, {frequency: 1000});
        near(Math.max(...signal(run, 'v:t1:s').slice(-500)), ac.voltages['t1:s'].mag, 0.02);
    }
});

test('the complete supply holds 5 V with the ripple of its description', () => {
    const c = getPreset('power_supply_full');
    const run = runTransient(c, c.meta.tran);
    assert.equal(run.status, 'ok');
    const from = run.t.findIndex((x) => x >= 0.06);
    const of = (s) => measure(run.t.slice(from), signal(run, s).slice(from));
    near(of('v:rl').min, 5, 1e-5);
    near(of('v:c1').min, 14.4, 0.1);
    near(of('v:c1').max, 15.3, 0.1);
    near(of('v:t1:s').max, 17, 0.1);
    const d = getPreset('regulator_dropout');
    near(solveCircuit(d).currents.am1, 0.055, 1e-6);
});
