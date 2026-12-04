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
 * Golden corpus golden-logic for the logic gate with voltage levels.
 *
 * @module     filter_electrolab/tests/golden/logic.test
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

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'golden-logic');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
const load = (name) => JSON.parse(fs.readFileSync(path.join(dir, files.find((f) => f.endsWith('-' + name + '.json'))), 'utf8'));
const output = (name, id = 'u1') => load(name).expected.gates[id].output;

for (const file of files) {
    test('logic:' + file, () => {
        const testCase = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
        const runners = {point: runAcCase, tran: runTranCase};
        assert.deepEqual((runners[testCase.run.type] || runCase)(testCase), testCase.expected);
    });
}

test('the gates follow their truth tables', () => {
    const names = ['not', 'and', 'or', 'nand', 'nor', 'xor', 'xnor'];
    assert.deepEqual(names.map((n) => output(n + '-10')), [0, 0, 1, 1, 0, 1, 0]);
    assert.deepEqual(names.map((n) => output(n + '-11')), [0, 1, 1, 0, 0, 0, 1]);
});

test('the thresholds depend on the family', () => {
    assert.equal(output('hc-between'), 1);
    assert.deepEqual(load('hc-between').expected.gates.u1.inputs, ['x']);
    assert.equal(output('ls-high'), 0);
    assert.equal(output('ls-open-input'), 0);
    assert.ok(Math.abs(load('ls-input-current').expected.currents.am - 5 / 11500) < 1e-6);
    assert.ok(load('ls-loaded').expected.voltages.u1 < 3.4);
    assert.equal(output('latch', 'u1'), 1);
    assert.equal(output('latch', 'u2'), 0);
});
