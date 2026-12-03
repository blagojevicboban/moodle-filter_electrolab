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
 * Transient golden corpus and closed-form checks of the ElectroLab time stepping (amd/src/engine/tran.js).
 *
 * @module     filter_electrolab/tests/golden/tran.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {analyzeAc, sweepAc, sweepMeasure, runAcCase, validateOptions} from '../../amd/src/engine/ac.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'golden-ac');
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

const close = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, what + ': ' + a + ' vs ' + b);

test('AC corpus is not empty', () => {
    assert.ok(files.length >= 20, 'got ' + files.length);
});

for (const file of files) {
    test('ac:' + file, () => {
        const testCase = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
        near(runAcCase(testCase), testCase.expected);
    });
}

test('RC low-pass at the cutoff has gain 1 / sqrt 2 and phase -45 degrees', () => {
    const r = analyzeAc(load('rc-at-cutoff').circuit, {frequency: 1 / (2 * Math.PI * 1000 * 1e-7)});
    close(r.voltages.c1.mag, Math.SQRT1_2, 1e-9, 'gain');
    close(r.voltages.c1.deg, -45, 1e-6, 'phase');
});

test('series RLC at resonance: current V / R in phase, capacitor voltage Q times the source', () => {
    const c = load('rlc-resonance').circuit;
    const f0 = 1 / (2 * Math.PI * Math.sqrt(0.01 * 1e-6));
    const r = analyzeAc(c, {frequency: f0});
    close(r.currents.r1.mag, 1, 1e-6, 'current');
    close(r.currents.r1.deg, 0, 1e-5, 'phase');
    const q = Math.sqrt(0.01 / 1e-6) / 10;
    close(r.voltages.c1.mag, 10 * q, 1e-4, 'capacitor voltage');
});

test('coil at 50 Hz: Z = R + jwL, cos phi and the power triangle', () => {
    const c = load('inductive-load').circuit;
    const r = analyzeAc(c, {frequency: 50});
    const x = 2 * Math.PI * 50 * 0.1;
    const z = Math.hypot(30, x);
    close(r.currents.v1.mag, 325 / z, 1e-6, 'current');
    close(r.powers.v1.pf, 30 / z, 1e-8, 'pf');
    close(r.powers.v1.p, 0.5 * (325 / z) ** 2 * 30, 1e-5, 'P');
    close(r.powers.v1.q, 0.5 * (325 / z) ** 2 * x, 1e-5, 'Q supplied to an inductive load is positive');
    close(r.powers.l1.q, 0.5 * (325 / z) ** 2 * x, 1e-5, 'Q of the inductor');
    close(r.impedances.l1.im, x, 1e-6, 'X');
});

test('a parallel capacitor raises the power factor and lowers the supply current', () => {
    const before = analyzeAc(load('inductive-load').circuit, {frequency: 50});
    const after = analyzeAc(load('pf-correction').circuit, {frequency: 50});
    assert.ok(after.powers.v1.pf > before.powers.v1.pf);
    assert.ok(after.currents.v1.mag < before.currents.v1.mag);
    close(after.powers.v1.p, before.powers.v1.p, 1e-6, 'active power is unchanged');
});

test('ideal transformer 2:1 halves the voltage and doubles the current', () => {
    const r = analyzeAc(load('transformer-ideal').circuit, {frequency: 1000});
    close(r.voltages.t1.mag, 2 * r.voltages['t1:s'].mag, 1e-6, 'ratio');
    close(r.currents['t1:s'].mag, 2 * r.currents.t1.mag, 1e-6, 'current ratio');
    close(r.voltages['t1:s'].mag, r.voltages.rl.mag, 1e-6, 'load');
});

test('coupled transformer with k = 0.99 has a slightly lower secondary voltage than the ideal one', () => {
    const ideal = analyzeAc(load('transformer-ideal').circuit, {frequency: 1000});
    const real = analyzeAc(load('transformer-loaded').circuit, {frequency: 1000});
    assert.ok(real.voltages['t1:s'].mag < ideal.voltages['t1:s'].mag * 1.001);
    assert.ok(real.voltages['t1:s'].mag > 0.5 * ideal.voltages['t1:s'].mag);
});

test('unloaded transformer: the primary current is V / (R + jwL1) with the secondary open', () => {
    const r = analyzeAc(load('transformer-unloaded').circuit, {frequency: 50});
    const x = 2 * Math.PI * 50 * 0.5;
    close(r.currents.r1.mag, 10 / Math.hypot(10, x), 1e-4, 'magnetising current');
});

test('wattmeter reads the active power of the load', () => {
    const r = analyzeAc(load('wattmeter-ac').circuit, {frequency: 100});
    close(r.powers.w1.p, r.powers.r1.p, 1e-6, 'P');
});

test('sweep of the RC low-pass finds the -3 dB frequency and the slope', () => {
    const c = load('sweep-rc-lowpass').circuit;
    const sw = sweepAc(c, {fstart: 10, fstop: 1e6, perDecade: 50, out: 'v:c1'});
    assert.equal(sw.status, 'ok');
    close(sw.cutoffs[0] / 1591.549, 1, 0.01, 'f3db');
    close(sweepMeasure(sw, 'db', 100000) - sweepMeasure(sw, 'db', 10000), -20, 0.2, '-20 dB per decade');
    close(sweepMeasure(sw, 'phase', 1591.549), -45, 0.5, 'phase at fc');
    close(sweepMeasure(sw, 'phase', 1e6), -90, 0.5, 'phase far above');
});

test('sweep of the band-pass gives resonance, bandwidth and Q', () => {
    const c = load('sweep-rlc-bandpass').circuit;
    const sw = sweepAc(c, {fstart: 100, fstop: 1e5, perDecade: 200, out: 'v:r1'});
    close(sw.peak.f / 1591.549, 1, 0.01, 'resonance');
    close(sw.bandwidth / 1591.549, 1, 0.02, 'bandwidth R / 2 pi L');
    close(sw.q, 1, 0.03, 'Q');
    assert.equal(sw.cutoffs.length, 2);
});

test('input checks', () => {
    assert.equal(validateOptions({frequency: 0}), 'bad_ac');
    assert.equal(validateOptions({frequency: 50}), null);
    assert.equal(validateOptions({type: 'sweep', fstart: 1, fstop: 1e9, perDecade: 1000, out: 'v:c1'}), 'too_many_points');
    const nonlinear = {schema: 'electrolab-v1', nodes: [{id: 'd1', type: 'DIODE'}, {id: 'g', type: 'GROUND'}], wires: []};
    assert.equal(analyzeAc(nonlinear, {frequency: 50}).error, 'nonlinear_ac');
});

const SQRT3 = Math.sqrt(3);
const rms = (ph) => ph.mag * Math.SQRT1_2;

test('three-phase balanced star: phase voltage is the line voltage over sqrt 3, P = 3 U I cos phi', () => {
    const c = load('three-star-rl').circuit;
    const r = analyzeAc(c, {frequency: 50});
    const z = Math.hypot(100, 2 * Math.PI * 50 * 0.1);
    close(rms(r.voltages['l:ab']), 400, 1e-6, 'line voltage');
    close(rms(r.voltages['l:a']), 400 / SQRT3, 1e-6, 'phase voltage');
    close(rms(r.currents['l:a']), 400 / SQRT3 / z, 1e-6, 'line current');
    close(r.currents['l:a'].mag, r.currents['l:pa'].mag, 1e-9, 'star: line current is the phase current');
    close(r.currents['l:n'].mag, 0, 1e-9, 'no neutral current');
    close(r.powers['l:total'].p, SQRT3 * 400 * (400 / SQRT3 / z) * (100 / z), 1e-4, 'P = sqrt 3 U I cos phi');
    close(r.powers['s:total'].p, r.powers['l:total'].p, 1e-4, 'the source delivers what the load absorbs');
});

test('three-phase delta load: the line current is sqrt 3 times the phase current and 30 degrees behind it', () => {
    const r = analyzeAc(load('three-delta-load').circuit, {frequency: 50});
    close(rms(r.voltages['l:a']), 400, 1e-6, 'phase voltage equals the line voltage');
    close(r.currents['l:a'].mag, SQRT3 * r.currents['l:pa'].mag, 1e-6, 'IL = sqrt 3 Iph');
    close(r.currents['l:a'].deg, r.currents['l:pa'].deg - 30, 1e-4, 'angle');
    const star = analyzeAc(load('three-star-rl').circuit, {frequency: 50});
    close(r.powers['l:total'].p, 3 * star.powers['l:total'].p, 1e-3, 'delta draws three times the star power');
});

test('three-phase delta source gives the line voltages of the star source', () => {
    const star = analyzeAc(load('three-star-rl').circuit, {frequency: 50});
    const delta = analyzeAc(load('three-delta-source').circuit, {frequency: 50});
    ['ab', 'bc', 'ca'].forEach((side) => {
        close(delta.voltages['s:' + side].mag, star.voltages['s:' + side].mag, 1e-3, side + ' magnitude');
        close(delta.voltages['s:' + side].deg, star.voltages['s:' + side].deg, 1e-3, side + ' angle');
    });
});

test('three-phase line voltages are 120 degrees apart and the negative sequence reverses them', () => {
    const r = analyzeAc(load('three-star-balanced').circuit, {frequency: 50});
    close(r.voltages['s:ab'].deg, 30, 1e-6, 'ab');
    close(r.voltages['s:bc'].deg, -90, 1e-6, 'bc');
    close(r.voltages['s:ca'].deg, 150, 1e-6, 'ca');
    const acb = analyzeAc(load('three-sequence-acb').circuit, {frequency: 50});
    close(acb.voltages['s:ab'].deg, -30, 1e-6, 'ab in a-c-b');
});

test('three-phase unbalanced star: the neutral carries the sum, without it the star point moves', () => {
    const r = analyzeAc(load('three-unbalanced-neutral').circuit, {frequency: 50});
    const va = 400 / SQRT3 * Math.SQRT2;
    const expected = [[va, 0], [va * Math.cos(-2 * Math.PI / 3), va * Math.sin(-2 * Math.PI / 3)],
        [va * Math.cos(2 * Math.PI / 3), va * Math.sin(2 * Math.PI / 3)]].map((v, k) => [v[0] / [50, 100, 200][k], v[1] / [50, 100, 200][k]])
        .reduce((a, b) => [a[0] + b[0], a[1] + b[1]]);
    close(r.currents['s:n'].re, expected[0], 1e-6, 'neutral re');
    close(r.currents['s:n'].im, expected[1], 1e-6, 'neutral im');
    close(r.powers['s:total'].p, 230.9401 ** 2 * (1 / 50 + 1 / 100 + 1 / 200), 0.1, 'P with the neutral');
    const open = analyzeAc(load('three-unbalanced-no-neutral').circuit, {frequency: 50});
    close(open.currents['s:n'].mag, 0, 1e-9, 'no neutral wire, no neutral current');
    assert.ok(open.powers['s:total'].p < 1700, 'lower power without the neutral');
});

test('two-wattmeter method: W1 + W2 is the total power of a balanced load', () => {
    const r = analyzeAc(load('three-two-wattmeter').circuit, {frequency: 50});
    close(r.powers.w1.p + r.powers.w2.p, r.powers['l:total'].p, 1e-4, 'sum');
});
