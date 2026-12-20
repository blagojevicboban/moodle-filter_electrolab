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
 * Golden corpus golden-thy and hand calculations for the thyristor, triac and diac.
 *
 * @module     filter_electrolab/tests/golden/thy.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {runCase} from '../../amd/src/engine/dc.js';
import {analyzeAc, runAcCase} from '../../amd/src/engine/ac.js';
import {runTranCase, runTransient, signal} from '../../amd/src/engine/tran.js';
import {getPreset} from '../../amd/src/ui/presets-lazy.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'golden-thy');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
const load = (name) => JSON.parse(fs.readFileSync(path.join(dir, files.find((f) => f.endsWith('-' + name + '.json'))), 'utf8'));
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, a + ' vs ' + b);
const state = (name, id = 't1') => load(name).expected.thyristors[id].state;

for (const file of files) {
    test('thy:' + file, () => {
        const testCase = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
        const runners = {point: runAcCase, tran: runTranCase};
        const out = (runners[testCase.run.type] || runCase)(testCase);
        assert.deepEqual(out, testCase.expected);
    });
}

test('a thyristor needs gate current and holding current', () => {
    assert.equal(state('scr-off'), 'off');
    assert.equal(state('scr-triggered'), 'on');
    near(load('scr-triggered').expected.currents.t1, (12 - 1.2) / 120.1, 1e-8);
    assert.equal(state('scr-weak-gate'), 'off');
    assert.equal(state('scr-below-holding'), 'off');
    assert.equal(state('scr-breakover'), 'on');
    assert.equal(state('scr-reverse'), 'off');
    assert.equal(state('scr-led-load'), 'on');
    assert.equal(state('diac-fires-scr'), 'on');
    const ac = load('nonlinear-ac');
    assert.equal(analyzeAc(ac.circuit, ac.run).error, 'nonlinear_ac');
});

test('a triac triggers in quadrants I to III', () => {
    assert.deepEqual(['q1', 'q2', 'q3', 'q4'].map((q) => state('triac-' + q)), ['on', 'on', 'on', 'off']);
    assert.ok(load('triac-q3').expected.currents.t1 < -0.18);
    assert.equal(state('triac-breakover'), 'on');
});

test('a diac breaks over symmetrically', () => {
    assert.equal(state('diac-off', 'di'), 'off');
    const on = load('diac-on').expected;
    near(on.currents.di, (40 - 27) / 1010, 1e-8);
    near(load('diac-reverse').expected.currents.di, -on.currents.di, 1e-8);
});

test('the transient presets latch, oscillate and dim', () => {
    const run = (id, position) => {
        const c = getPreset(id);
        if (position !== undefined) {
            c.nodes.find((n) => n.id === 'rv').props.position = position;
        }
        return runTransient(c, c.meta.tran);
    };
    const latch = signal(run('scr_latch'), 'i:l1');
    near(latch[400], 0.09, 0.001);
    near(latch[750], 0, 1e-4);
    const saw = signal(run('diac_relaxation'), 'v:c1').slice(2500);
    near(Math.max(...saw), 32, 0.2);
    near(Math.min(...saw), 27.1, 0.3);
    const power = (position) => signal(run('triac_dimmer', position), 'p:l1').reduce((a, b) => a + b, 0);
    assert.ok(power(0.05) > power(0.5) && power(0.5) > power(1));
});
