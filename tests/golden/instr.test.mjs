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
 * Golden corpus golden-instr for the laboratory instruments.
 *
 * @module     filter_electrolab/tests/golden/instr.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {runCase} from '../../amd/src/engine/dc.js';
import {runAcCase} from '../../amd/src/engine/ac.js';
import {runTranCase} from '../../amd/src/engine/tran.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'golden-instr');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
const load = (name) => JSON.parse(fs.readFileSync(path.join(dir, files.find((f) => f.endsWith('-' + name + '.json'))), 'utf8'));
const near = (a, b) => assert.ok(Math.abs(a - b) <= 1e-9 + 1e-4 * Math.abs(b), a + ' != ' + b);

for (const file of files) {
    test('instr:' + file, () => {
        const testCase = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
        const runners = {point: runAcCase, lcr: runAcCase, tran: runTranCase};
        assert.deepEqual((runners[testCase.run.type] || runCase)(testCase), testCase.expected);
    });
}

test('the accuracy class gives the absolute error from the range', () => {
    const meter = load('voltmeter-loading').expected.meters.vm;
    near(meter.absError, 0.15);
    near(meter.relError, 3.75);
    assert.equal(load('voltmeter-over').expected.meters.vm.over, true);
    assert.equal(load('voltmeter-zero').expected.meters.vm.relError, null);
});

test('capacitors in series carry the same charge', () => {
    const last = load('cap-series-tran').expected.samples.at(-1).voltages;
    near(last.c1, 7.2);
    near(last.c2, 4.8);
    near(load('cap-parallel-dc').expected.energies.c2, 0.000216);
});

test('the LCR meter reports the equivalent capacitance and inductance', () => {
    near(load('lcr-mixed').expected.capacitance, 6.9e-6 / 7.9);
    near(load('lcr-picofarad').expected.capacitance, 22e-12);
    near(load('lcr-coil').expected.inductance, 0.01);
    near(load('lcr-coil').expected.r, 10);
    near(load('lcr-source-off').expected.r, 500);
});

test('the counter needs a run at least as long as its gate', () => {
    assert.equal(load('counter').expected.counters.fc1.frequency, 500);
    assert.equal(load('counter-short').expected.counters.fc1.frequency, null);
});
