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
 * Golden corpus golden-opto and hand calculations for the optoelectronic parts.
 *
 * @module     filter_electrolab/tests/golden/opto.test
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
import {ldrResistance, OPTO_DEFAULTS} from '../../amd/src/engine/opto-lazy.js';
import {getPreset} from '../../amd/src/ui/presets-lazy.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'golden-opto');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
const load = (name) => JSON.parse(fs.readFileSync(path.join(dir, files.find((f) => f.endsWith('-' + name + '.json'))), 'utf8'));
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, a + ' vs ' + b);
const out = (name) => load(name).expected;

for (const file of files) {
    test('opto:' + file, () => {
        const testCase = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
        const run = testCase.run.type === 'point' ? runAcCase : runCase;
        assert.deepEqual(run(testCase), testCase.expected);
    });
}

test('the resistance of an LDR follows the power law', () => {
    const at = (lux) => ldrResistance({...OPTO_DEFAULTS.LDR, lux});
    near(at(10), 10000, 1e-9);
    near(at(1000), 10000 * Math.pow(100, -0.7), 1e-9);
    assert.equal(at(0), 1000000);
});

test('the photocurrent is proportional to the light', () => {
    near(out('photodiode-reverse').currents.pd, -7e-5, 1e-8);
    near(out('phototransistor-lit').currents.pt, 400 * 5e-9 * 500, 2e-5);
    assert.ok(out('phototransistor-saturated').voltages.pt < 0.3);
});

test('the optocoupler transfers the LED current', () => {
    const on = out('optocoupler-linear');
    near(on.currents.ok / on.currents['ok.led'], 1, 0.01);
    assert.ok(out('optocoupler-saturated').voltages.ok < 0.3);
    assert.equal(out('optocoupler-off').currents.ok, 0);
});

test('the night light switches the LED off in daylight', () => {
    const circuit = getPreset('ldr_night_light');
    assert.ok(solveCircuit(circuit).currents.d1 > 0.01);
    circuit.nodes.find((n) => n.id === 'ld').props.lux = 500;
    assert.ok(solveCircuit(circuit).currents.d1 < 0.0001);
});
