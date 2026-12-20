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
 * Golden corpus golden-jfet and hand calculations for the junction field-effect transistors and the diode test.
 *
 * @module     filter_electrolab/tests/golden/jfet.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {runCase, solveCircuit} from '../../amd/src/engine/dc.js';
import {runAcCase} from '../../amd/src/engine/ac.js';
import {runSweep, sweepSignal} from '../../amd/src/engine/dcsweep.js';
import {getPreset} from '../../amd/src/ui/presets-lazy.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'golden-jfet');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
const load = (name) => JSON.parse(fs.readFileSync(path.join(dir, files.find((f) => f.endsWith('-' + name + '.json'))), 'utf8'));
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, a + ' vs ' + b);

for (const file of files) {
    test('jfet:' + file, () => {
        const testCase = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
        const out = testCase.run.type === 'point' ? runAcCase(testCase) : runCase(testCase);
        assert.deepEqual(out, testCase.expected);
    });
}

test('the JFET follows the square law', () => {
    const zero = load('zero-gate').expected;
    near(zero.currents.j1, 0.004, 1e-8);
    const r = load('saturation').expected;
    // IDSS (1 - Vgs / Vp)^2 (1 + lambda Vds) with Vgs = -1 V.
    near(r.currents.j1, 0.004 * 0.25 * (1 + 0.01 * r.voltages.j1), 1e-8);
    near(load('p-channel').expected.currents.j1, r.currents.j1, 1e-8);
    near(load('cutoff').expected.currents.j1, 0, 1e-8);
});

test('the diode test reads junctions, opens and shorts', () => {
    const reading = (name) => load(name).expected.resistances.om;
    near(reading('test-be'), 0.71, 0.02);
    assert.equal(reading('test-eb'), null);
    assert.equal(reading('test-ce'), null);
    assert.equal(reading('test-open-lead'), null);
    assert.equal(reading('test-short'), 0);
    // Below the test current of 5 mA the voltage is a little under 2.4 V.
    near(reading('test-zener'), 2.27, 0.05);
});

test('JFET and tester presets give the values in their descriptions', () => {
    const transfer = getPreset('char_jfet_transfer');
    const run = runSweep(transfer, transfer.meta.dcsweep);
    const id = sweepSignal(run, 0, 'semi:j1:id');
    near(id[0], 0.003, 0.0002);
    near(id[40], 0, 1e-6);
    near(solveCircuit(getPreset('bjt_test')).resistances.om1, 0.71, 0.02);
    assert.equal(solveCircuit(getPreset('bjt_test_fault_open')).resistances.om1, null);
});
