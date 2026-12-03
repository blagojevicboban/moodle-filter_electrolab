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
import {PRESETS, getPreset} from '../../amd/src/ui/presets.js';
import {validateCircuit, solveCircuit} from '../../amd/src/engine/dc.js';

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
