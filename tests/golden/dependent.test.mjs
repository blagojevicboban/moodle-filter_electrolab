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
 * Golden corpus golden-dependent and hand calculations for the dependent sources.
 *
 * @module     filter_electrolab/tests/golden/dependent.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {runCase} from '../../amd/src/engine/dc.js';
import {runTranCase} from '../../amd/src/engine/tran.js';
import {runAcCase, analyzeAc} from '../../amd/src/engine/ac.js';
import {getPreset} from '../../amd/src/ui/presets-lazy.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'golden-dependent');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
const load = (name) => JSON.parse(fs.readFileSync(path.join(dir, files.find((f) => f.endsWith('-' + name + '.json'))), 'utf8'));
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, a + ' vs ' + b);

for (const file of files) {
    test('dependent:' + file, () => {
        const testCase = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
        const run = testCase.run;
        const out = run.tstop ? runTranCase(testCase) : (run.type === 'point' ? runAcCase(testCase) : runCase(testCase));
        assert.deepEqual(out, testCase.expected);
    });
}

test('dependent sources follow their equations', () => {
    near(load('vcvs-dc').expected.voltages.rl, 10, 1e-6);
    near(load('vccs-dc').expected.voltages.rl, -1, 1e-6);
    // The control current is 1 V / 2 kohm.
    near(load('cccs-dc').expected.voltages.rl, -2.5, 1e-6);
    near(load('vcvs-negative').expected.voltages.rl, -5, 1e-6);
    // 1 / (1 / 1000 + 0.009): the source draws a current proportional to the voltage across the resistor.
    near(load('vccs-ohmmeter').expected.resistances.om, 100, 1e-3);
    assert.equal(load('vccs-invalid-gm').expected.error, 'bad_prop');
});

test('equivalent circuit presets give the values in their descriptions', () => {
    const gain = (id) => analyzeAc(getPreset(id), {frequency: 1000});
    near(gain('hybrid_pi_ce').voltages.rl.mag, 1.84, 0.01);
    near(gain('hybrid_pi_ce').voltages.rl.mag, gain('ce_amplifier').voltages.rl.mag, 0.01);
    const out = (s1, s2) => {
        const c = getPreset('amp_rin_rout');
        c.nodes.find((n) => n.id === 's1').props.closed = s1;
        c.nodes.find((n) => n.id === 's2').props.closed = s2;
        return analyzeAc(c, {frequency: 1000}).voltages.vm1.mag;
    };
    near(out(1, 0), 10, 1e-4);
    near(out(0, 0), 5, 1e-4);
    near(out(1, 1), 5, 1e-4);
});
