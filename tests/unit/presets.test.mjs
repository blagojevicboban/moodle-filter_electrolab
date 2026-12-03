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
