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
 * Golden corpus golden-parts and hand calculations for the real generator, the temperature dependence of resistors, the
 * inductance of a coil and the autotransformer.
 *
 * @module     filter_electrolab/tests/golden/parts.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {runCase, solveCircuit} from '../../amd/src/engine/dc.js';
import {runTranCase, runTransient, signal} from '../../amd/src/engine/tran.js';
import {runAcCase, analyzeAc} from '../../amd/src/engine/ac.js';
import {resistanceAt, inductanceOf} from '../../amd/src/engine/parts-lazy.js';
import {getPreset} from '../../amd/src/ui/presets-lazy.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'golden-parts');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
const load = (name) => JSON.parse(fs.readFileSync(path.join(dir, files.find((f) => f.endsWith('-' + name + '.json'))), 'utf8'));
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, a + ' vs ' + b);

for (const file of files) {
    test('parts:' + file, () => {
        const testCase = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
        const run = testCase.run;
        const out = run.tstop ? runTranCase(testCase) : (run.type === 'point' ? runAcCase(testCase) : runCase(testCase));
        assert.deepEqual(out, testCase.expected);
    });
}

test('real generator: terminal voltage, matched load and the worn cell', () => {
    near(load('battery-load').expected.currents.g1, 1, 1e-5);
    near(load('battery-load').expected.voltages.g1, 10, 1e-5);
    near(load('battery-matched').expected.powers.r1, 18, 1e-5);
    near(load('battery-ohmmeter').expected.resistances.om, 4.7, 1e-3);
    near(load('battery-drift').expected.currents.g1, 0.45, 1e-5);
    // (12 / 1 + 9 / 2) / (1 / 1 + 1 / 2 + 1 / 10) V across the common load.
    near(load('battery-parallel').expected.voltages.r1, 16.5 / 1.6, 1e-5);
    assert.equal(load('battery-invalid-short').expected.error, 'bad_fault');
});

test('resistance and inductance follow their formulas', () => {
    near(resistanceAt({resistance: 100, alpha: 0.0039, temp: 80, beta: 0}), 123.4, 1e-9);
    near(resistanceAt({resistance: 1000, alpha: 0, temp: 25, beta: 3950}), 1000, 1e-9);
    near(load('resistor-copper').expected.currents.r1, 10 / 123.4, 1e-6);
    near(load('resistor-ntc').expected.currents.r1, 0.07872, 1e-5);
    near(inductanceOf({turns: 500, area: 4e-4, length: 0.1, mur: 500}), 0.6283185, 1e-6);
    near(inductanceOf({turns: 0, inductance: 0.002}), 0.002, 0);
});

test('ideal autotransformer: voltage by the ratio, current against it, in AC and in a transient', () => {
    const c = getPreset('autotransformer_ratio');
    c.nodes.find((n) => n.id === 't1').props.ideal = 1;
    const ac = analyzeAc(c, {frequency: 50});
    near(ac.voltages.rl.mag, 50, 1e-6);
    near(ac.currents.am1.mag, 0.25, 1e-6);
    near(Math.max(...signal(runTransient(c, c.meta.tran), 'v:rl')), 50, 1e-3);
});

test('presets of the real parts give the values in their descriptions', () => {
    const dc = (id) => solveCircuit(getPreset(id));
    near(dc('generator_modes').voltages.vm1, 10, 1e-3);
    near(dc('generator_internal_r').voltages.vm1, 3.375, 1e-3);
    near(dc('generators_series_parallel').currents.am1, 0.5, 1e-5);
    near(dc('generators_series_parallel').currents.am2, 0.2857, 1e-4);
    near(dc('resistor_temperature').currents.am1, 0.081, 1e-4);
    near(dc('resistor_temperature').currents.am2, 0.079, 5e-4);
    near(dc('resistor_temperature').currents.am3, 0.025, 1e-5);
    const coil = getPreset('inductor_geometry');
    near(analyzeAc(coil, {frequency: 100}).voltages.vm1.mag, 7.7, 0.05);
    near(analyzeAc(getPreset('autotransformer_ratio'), {frequency: 50}).voltages.rl.mag, 50, 0.01);
});
