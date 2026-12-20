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
 * Golden corpus golden-sweep, hand calculations and the measurements on a curve.
 *
 * @module     filter_electrolab/tests/golden/sweep.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {runSweep, runSweepCase, sweepSignal, sweepMeasure, pointCount} from '../../amd/src/engine/dcsweep.js';
import {getPreset} from '../../amd/src/ui/presets-lazy.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'golden-sweep');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
const load = (name) => JSON.parse(fs.readFileSync(path.join(dir, files.find((f) => f.endsWith('-' + name + '.json'))), 'utf8'));
const values = (name, curve = 0, signal = 0) => load(name).expected.curves[curve].values[signal];
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, a + ' vs ' + b);
const run = (id) => {
    const circuit = getPreset(id);
    const settings = circuit.meta.dcsweep;
    const result = runSweep(circuit, settings);
    assert.equal(result.status, 'ok');
    return (spec, curve = 0) => sweepSignal(result, curve, spec);
};

for (const file of files) {
    test('sweep:' + file, () => {
        const testCase = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
        assert.deepEqual(runSweepCase(testCase), testCase.expected);
    });
}

test('linear circuits sweep along their equations', () => {
    near(values('resistor', 0, 1)[1], 0.05, 1e-9);
    near(values('potentiometer')[2], 4, 1e-6);
    near(values('current-source')[2], 9.4, 1e-6);
    near(values('battery')[2], 8, 1e-6);
    // Three equal resistors: V(R3) = (V1 + V2) / 3.
    near(values('family', 2, 0)[1], 3, 1e-6);
    assert.equal(pointCount({start: 0, stop: 1, step: 0.1}), 11);
    assert.equal(pointCount({start: 0, stop: 1, step: 0.3}), 4);
});

test('states carry from point to point', () => {
    assert.deepEqual(values('fuse-stays-blown').slice(2), [0, 0]);
    assert.equal(values('comparator-rising')[2], 12);
    assert.equal(values('comparator-falling')[2], -12);
});

test('measurements interpolate between the points', () => {
    const x = [0, 1, 2, 3];
    const y = [0, 2, 4, 4];
    assert.equal(sweepMeasure(x, y, {measure: 'at', at: 1.5}), 3);
    assert.equal(sweepMeasure(x, y, {measure: 'slope', at: 0.5}), 2);
    assert.equal(sweepMeasure(x, y, {measure: 'crossing', level: 1}), 0.5);
    assert.equal(sweepMeasure(x, y, {measure: 'max'}), 4);
    assert.equal(sweepMeasure(x, y, {measure: 'min'}), 0);
    assert.equal(sweepMeasure(x, y, {measure: 'at', at: 4}), null);
    assert.equal(sweepMeasure(x, y, {measure: 'crossing', level: 5}), null);
});

test('characteristic presets give the values in their descriptions', () => {
    const diode = run('char_diode');
    near(sweepMeasure(diode('v:d1'), diode('i:d1'), {measure: 'crossing', level: 0.001}), 0.55, 0.01);
    near(sweepMeasure(diode('v:d1'), diode('i:d1'), {measure: 'crossing', level: 0.01}), 0.66, 0.01);
    const zener = run('char_zener');
    near(sweepMeasure(zener('n:z1:k'), zener('i:r1'), {measure: 'crossing', level: 0.005}), 5.1, 0.01);
    const bjt = run('char_bjt_output');
    near(sweepMeasure(bjt('semi:q1:vce', 2), bjt('semi:q1:ic', 2), {measure: 'at', at: 5}) / 30e-6, 316, 2);
    const amp = run('opamp_transfer');
    near(sweepMeasure(amp('n:rv:w'), amp('n:u1:out'), {measure: 'slope', at: 0.1}), -10, 0.05);
    const ce = run('char_ce_transfer');
    assert.ok(ce('n:q1:c')[0] > 9.9 && ce('n:q1:c')[100] < 0.2);
});
