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
 * Rotation of components: pins stay on the edges, turns can be undone, the netlist does not change.
 *
 * @module     filter_electrolab/tests/unit/rotation.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TYPES, validateCircuit, solveCircuit} from '../../amd/src/engine/dc.js';
import {sizeOf, baseSizeOf, pinPositions, rotateNode, rotationOf, ROTATIONS} from '../../amd/src/ui/geometry-lazy.js';
import {getPreset} from '../../amd/src/ui/presets-lazy.js';

const node = (type, rot) => ({id: 'x', type, x: 200, y: 200, ...(rot === undefined ? {} : {rot})});

test('a resistor turned by 90 degrees stands upright with a on top', () => {
    const r = node('RESISTOR', 90);
    assert.deepEqual(sizeOf(r), {w: 40, h: 80});
    assert.deepEqual(pinPositions(r).pins, {a: {x: 20, y: 0}, b: {x: 20, y: 80}});
    assert.deepEqual(pinPositions(node('RESISTOR', 180)).pins, {a: {x: 80, y: 20}, b: {x: 0, y: 20}});
    assert.deepEqual(pinPositions(node('RESISTOR', 270)).pins, {a: {x: 20, y: 80}, b: {x: 20, y: 0}});
});

test('pins of every part stay inside the turned body', () => {
    TYPES.forEach((type) => ROTATIONS.forEach((rot) => {
        const n = node(type, rot);
        const {w, h} = sizeOf(n);
        Object.values(pinPositions(n).pins).forEach((p) => {
            assert.ok(p.x >= 0 && p.x <= w && p.y >= 0 && p.y <= h, `${type} ${rot}`);
        });
    }));
});

test('four turns and a turn with the turn back restore every part', () => {
    TYPES.forEach((type) => {
        const n = node(type);
        for (let k = 0; k < 4; k++) {
            rotateNode(n, 1);
        }
        assert.deepEqual(n, node(type), type);
        rotateNode(n, 1);
        assert.equal(n.x % 20, 0, type);
        assert.equal(n.y % 20, 0, type);
        rotateNode(n, -1);
        assert.deepEqual(n, node(type), type);
    });
});

test('notes do not turn and other angles count as none', () => {
    const note = node('NOTE', 90);
    assert.equal(rotationOf(note), 0);
    assert.deepEqual(sizeOf(note), baseSizeOf(note));
    assert.equal(rotationOf(node('RESISTOR', 45)), 0);
    assert.equal(rotationOf(node('RESISTOR', '90')), 0);
});

test('rotation does not change the circuit', () => {
    const c = getPreset('voltage_divider');
    const before = solveCircuit(c);
    c.nodes.forEach((n) => rotateNode(n, 1));
    assert.equal(validateCircuit(c), null);
    assert.deepEqual(solveCircuit(c).voltages, before.voltages);
});
