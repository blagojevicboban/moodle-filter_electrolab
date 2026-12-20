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
 * Mirroring of components and hops of crossing wires.
 *
 * @module     filter_electrolab/tests/unit/flip.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TYPES} from '../../amd/src/engine/dc.js';
import {sizeOf, pinPositions, flipNode, symbolTransform, ROTATIONS} from '../../amd/src/ui/geometry-lazy.js';
import {routeAll} from '../../amd/src/ui/dcroute-lazy.js';

const node = (type, rot) => ({id: 'x', type, x: 200, y: 200, ...(rot ? {rot} : {})});

test('every pin of every part is mirrored left to right in any rotation, and twice restores the node', () => {
    TYPES.forEach((type) => ROTATIONS.forEach((rot) => {
        const n = node(type, rot);
        const before = pinPositions(n).pins;
        const size = sizeOf(n);
        flipNode(n);
        assert.deepEqual(sizeOf(n), size, `${type} ${rot}`);
        Object.entries(pinPositions(n).pins).forEach(([name, p]) => {
            const mirrored = ['JUNCTION', 'NOTE'].includes(type) ? before[name].x : size.w - before[name].x;
            assert.deepEqual(p, {x: mirrored, y: before[name].y}, `${type} ${rot} ${name}`);
        });
        flipNode(n);
        assert.deepEqual(n, node(type, rot), `${type} ${rot}`);
    }));
});

test('the transform of a symbol mirrors before it turns', () => {
    assert.equal(symbolTransform(node('RESISTOR')), '');
    assert.equal(symbolTransform({...node('RESISTOR'), flip: true}), 'translate(80,0) scale(-1,1)');
    assert.equal(symbolTransform({...node('RESISTOR', 90), flip: true}),
        'translate(40,0) rotate(90) translate(80,0) scale(-1,1)');
});

const wire = (x1, y1, x2, y2, net, via) => ({a: {x: x1, y: y1, dx: 0, dy: 0}, b: {x: x2, y: y2, dx: 0, dy: 0}, net, via});

test('a horizontal wire hops over a vertical wire of another net, in both directions', () => {
    const cross = wire(100, 0, 100, 200, 'b');
    const right = routeAll([wire(0, 100, 200, 100, 'a'), cross], []);
    assert.equal(right.paths[0], 'M0,100 L200,100');
    assert.equal(right.drawn[0], 'M0,100 L95,100 A5,5 0 0 1 105,100 L200,100');
    assert.equal(right.drawn[1], right.paths[1]);
    const left = routeAll([wire(200, 100, 0, 100, 'a'), cross], []);
    assert.equal(left.drawn[0], 'M200,100 L105,100 A5,5 0 0 0 95,100 L0,100');
});

test('wires of one net and wires that only touch get no hop; close crossings share an arc', () => {
    const same = routeAll([wire(0, 100, 200, 100, 'a'), wire(100, 0, 100, 200, 'a')], []);
    assert.deepEqual(same.drawn, same.paths);
    const touch = routeAll([wire(0, 100, 200, 100, 'a'), wire(100, 0, 100, 100, 'b')], []);
    assert.deepEqual(touch.drawn, touch.paths);
    const two = routeAll([wire(0, 100, 200, 100, 'a'), wire(100, 0, 100, 200, 'b'), wire(110, 0, 110, 200, 'c')], []);
    assert.equal(two.drawn[0], 'M0,100 L95,100 A10,5 0 0 1 115,100 L200,100');
});
