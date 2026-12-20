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
 * Every preset is a valid electrolab-v1 circuit that solves, and has language strings.
 *
 * @module     filter_electrolab/tests/unit/presets.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {PRESETS, CURRICULUM, getPreset} from '../../amd/src/ui/presets-lazy.js';
import {validateCircuit, solveCircuit} from '../../amd/src/engine/dc.js';
import {analyzeAc, sweepAc, admittanceOf} from '../../amd/src/engine/ac.js';
import {runSweep, sweepSignal, sweepMeasure} from '../../amd/src/engine/dcsweep.js';
import {runTransient, signal} from '../../amd/src/engine/tran.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lang = fs.readFileSync(path.join(root, 'lang', 'en', 'filter_electrolab.php'), 'utf8');

test('there are presets and ids are unique', () => {
    assert.ok(PRESETS.length >= 4);
    assert.equal(new Set(PRESETS.map((p) => p.id)).size, PRESETS.length);
});

for (const {id} of PRESETS) {
    test(`${id}: valid, solves, has title and description`, () => {
        const c = getPreset(id);
        assert.equal(validateCircuit(c), null);
        assert.equal(solveCircuit(c).status, 'ok');
        assert.ok(lang.includes(`$string['preset_${id}_title']`), 'title');
        assert.ok(lang.includes(`$string['preset_${id}_desc']`), 'description');
    });
}

test('Ohm preset: 5 mA through 1 kOhm', () => {
    const res = solveCircuit(getPreset('ohms_law'));
    assert.equal(res.currents.r1, 0.005);
});

test('phase A presets give the values in their descriptions', () => {
    const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, a + ' vs ' + b);
    near(solveCircuit(getPreset('pot_divider')).voltages.vm1, 7.5);
    near(solveCircuit(getPreset('loaded_divider')).voltages.vm1, 4);
    near(solveCircuit(getPreset('wheatstone')).voltages.vm1, 0);
    near(solveCircuit(getPreset('thevenin')).voltages.vm1, 4);
    near(solveCircuit(getPreset('thevenin')).resistances.om1, 200);
    near(solveCircuit(getPreset('superposition')).voltages.vm1, 6.25);
    const cd = solveCircuit(getPreset('current_divider'));
    near(cd.currents.am1, 0.006);
    near(cd.currents.am2, 0.003);
    near(solveCircuit(getPreset('lamp_power')).powers.w1, 2.4);
    near(solveCircuit(getPreset('max_power')).powers.w1, 0.25);
});

test('fuse preset: intact at 100 Ohm, blows at 10 Ohm', () => {
    const c = getPreset('fuse_protection');
    assert.equal(solveCircuit(c).fuses.f1.blown, false);
    c.nodes.find((n) => n.id === 'r1').props.resistance = 10;
    const res = solveCircuit(c);
    assert.equal(res.fuses.f1.blown, true);
    assert.equal(res.currents.am1, 0);
});

test('staircase preset: the lamp follows either switch', () => {
    const c = getPreset('staircase_switch');
    const lit = () => solveCircuit(c).lamps.l1.brightness;
    assert.ok(lit() > 0.9);
    c.nodes.find((n) => n.id === 's1').props.pos = 1;
    assert.equal(lit(), 0);
    c.nodes.find((n) => n.id === 's2').props.pos = 1;
    assert.ok(lit() > 0.9);
});

test('power balance: delivered power equals dissipated power', () => {
    const res = solveCircuit(getPreset('loaded_divider'));
    const sources = res.powers.v1;
    const loads = res.powers.r1 + res.powers.r2 + res.powers.rl;
    assert.ok(Math.abs(sources - loads) < 1e-5);
});

test('phase C presets give the values in their descriptions', () => {
    const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, a + ' vs ' + b);
    const at = (id) => {
        const c = getPreset(id);
        return {c, ac: c.meta.ac, r: analyzeAc(c, {frequency: c.meta.ac.frequency})};
    };
    let {r} = at('ac_rc_lowpass');
    near(r.voltages.c1.mag, 3.54, 0.005);
    near(r.voltages.c1.deg, -45, 0.01);
    ({r} = at('ac_series_resonance'));
    near(r.currents.r1.mag, 1, 1e-3);
    near(r.voltages.c1.mag, 100, 0.1);
    ({r} = at('ac_wien_bridge'));
    near(r.voltages.r2.mag, 3, 1e-3);
    ({r} = at('ac_coil_pf'));
    near(r.powers.w1.p, 840, 1);
    near(r.powers.w1.q, 879, 1);
    near(r.powers.w1.pf, 0.69, 0.005);
    ({r} = at('ac_pf_correction'));
    near(r.powers.w1.pf, 0.99, 0.005);
    near(r.currents.w1.mag, 5.2, 0.01);
    ({r} = at('ac_transformer'));
    near(r.voltages.t1.mag, 9.78, 0.01);
    near(r.voltages['t1:s'].mag, 4.62, 0.01);
    const c = getPreset('ac_bandpass');
    const sw = sweepAc(c, {fstart: 100, fstop: 100000, perDecade: 100, out: 'v:r1'});
    near(sw.bandwidth, 748, 15);
    near(sw.q, 6.7, 0.2);
});

test('curriculum groups list existing presets, each once per group', () => {
    const ids = new Set(PRESETS.map((p) => p.id));
    for (const {group, presets} of CURRICULUM) {
        assert.ok(lang.includes(`$string['group_${group}']`), group);
        assert.equal(new Set(presets).size, presets.length);
        presets.forEach((id) => assert.ok(ids.has(id), id));
    }
});

test('curriculum presets give the values in their descriptions', () => {
    const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, a + ' vs ' + b);
    const dc = (id) => solveCircuit(getPreset(id));
    near(dc('darlington').currents.ac1, 0.037, 0.001);
    near(dc('darlington').currents.ac2, 0.00044, 0.00001);
    near(dc('kirchhoff_two_loops').currents.am1, 0.02, 1e-6);
    near(dc('kirchhoff_two_loops').currents.am2, -0.02 / 3, 1e-6);
    near(dc('potentials').voltages.vm3, -6, 1e-5);
    near(dc('star_delta_transform').resistances.om3, dc('star_delta_transform').resistances.om1, 1e-5);
    const ac = (id) => analyzeAc(getPreset(id), {frequency: getPreset(id).meta.ac.frequency});
    near(ac('two_stage_ce').voltages.rl.mag, 0.134, 0.001);
    near(ac('negative_feedback').voltages.rl.mag, 0.0375, 0.0005);
    near(ac('ac_phase_difference').voltages.r1.deg, -30, 0.01);
    near(ac('ac_power_factor_measure').powers.wm.p, 846, 1);
    near(ac('three_one_wattmeter').powers.w1.p * 3, 2474, 2);
    near(ac('three_three_wattmeter').powers.w1.p, 1067, 1);
});

test('CMOS gate presets follow their truth tables', () => {
    for (const [id, table] of [['cmos_nand', [1, 1, 1, 0]], ['cmos_nor', [1, 0, 0, 0]]]) {
        table.forEach((high, i) => {
            const c = getPreset(id);
            c.nodes.find((n) => n.id === 'sa').props.pos = i >> 1;
            c.nodes.find((n) => n.id === 'sb').props.pos = i & 1;
            const y = solveCircuit(c).voltages.vm1;
            assert.ok(high ? y > 4.9 : y < 0.1, id + ' ' + i + ' ' + y);
        });
    }
});

test('CMOS inverter transfer characteristic: threshold and noise margins', () => {
    const c = getPreset('cmos_inverter_transfer');
    const run = runSweep(c, c.meta.dcsweep);
    assert.equal(run.status, 'ok');
    const y = sweepSignal(run, 0, 'n:mp:d');
    const at = (x) => sweepMeasure(run.x, y, {measure: 'at', at: x});
    assert.ok(Math.abs(at(2.125) - 4.625) < 1e-3);
    assert.ok(Math.abs(at(2.875) - 0.375) < 1e-3);
    assert.ok(at(2.45) > 3.9 && at(2.55) < 1.1);
});

test('square-wave inverter: the load gets a square wave of about 209 V', () => {
    const c = getPreset('square_inverter');
    const run = runTransient(c, c.meta.tran);
    assert.equal(run.status, 'ok');
    const v = signal(run, 'v:rl').slice(-200);
    assert.ok(Math.abs(Math.max(...v) - 209) < 3);
    assert.ok(Math.abs(Math.min(...v) + 209) < 3);
});

test('admittance is the reciprocal of the impedance', () => {
    const y = admittanceOf({re: 30, im: 40, mag: 50, deg: 53.13});
    assert.ok(Math.abs(y.re - 0.012) < 1e-12);
    assert.ok(Math.abs(y.im + 0.016) < 1e-12);
    assert.ok(Math.abs(y.mag - 0.02) < 1e-12);
    assert.equal(y.deg, -53.13);
    assert.equal(admittanceOf(undefined), null);
    assert.equal(admittanceOf({re: 0, im: 0, mag: 0, deg: 0}), null);
});
