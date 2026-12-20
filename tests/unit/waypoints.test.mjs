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
 * Hand-shaped wires: they follow their waypoints, survive splitting and joining and change no result.
 *
 * @module     filter_electrolab/tests/unit/waypoints.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {solveCircuit, validateCircuit} from '../../amd/src/engine/dc.js';
import {routeAll} from '../../amd/src/ui/dcroute-lazy.js';
import {connectEnds, tidyJunctions} from '../../amd/src/ui/junctions-lazy.js';
import {waypointsOf, tidyPath, manualPath, moveSegment} from '../../amd/src/ui/waypoints-lazy.js';

// A pin that leaves to the right and one that leaves to the left.
const a = {x: 100, y: 100, dx: 1, dy: 0};
const b = {x: 300, y: 100, dx: -1, dy: 0};

const orthogonal = (path) => path.every((p, i) => !i || p.x === path[i - 1].x || p.y === path[i - 1].y);

const circuit = () => ({
    schema: 'electrolab-v1',
    nodes: [
        {id: 'v1', type: 'VOLTAGE_SOURCE', x: 40, y: 100},
        {id: 'r1', type: 'RESISTOR', x: 300, y: 100},
        {id: 'g1', type: 'GROUND', x: 40, y: 300},
    ],
    wires: [
        {id: 'w1', from: 'v1:p', to: 'r1:a', waypoints: [{x: 20, y: 120}, {x: 20, y: 40}, {x: 280, y: 40}, {x: 280, y: 120}]},
        {id: 'w2', from: 'r1:b', to: 'v1:n'},
        {id: 'w3', from: 'v1:n', to: 'g1:gnd'},
    ],
});

const options = () => ({lockable: false, nodeId: () => 'j1', wireId: (() => {
    let n = 10;
    return () => 'w' + (++n);
})()});

test('only well formed waypoints count', () => {
    assert.deepEqual(waypointsOf({}), []);
    assert.deepEqual(waypointsOf({waypoints: 'x'}), []);
    assert.deepEqual(waypointsOf({waypoints: [null, {x: 1}, {x: 1, y: Infinity}, {x: 1, y: 2, z: 3}]}), [{x: 1, y: 2}]);
});

test('tidying removes repeats, middle points and spikes', () => {
    assert.deepEqual(tidyPath([{x: 0, y: 0}, {x: 0, y: 0}, {x: 5, y: 0}, {x: 9, y: 0}, {x: 7, y: 0}, {x: 7, y: 4}]),
        [{x: 0, y: 0}, {x: 7, y: 0}, {x: 7, y: 4}]);
});

test('a manual path is orthogonal and passes through its waypoints', () => {
    const path = manualPath(a, b, [{x: 160, y: 40}, {x: 240, y: 60}]);
    assert.ok(orthogonal(path));
    assert.deepEqual(path[0], {x: 100, y: 100});
    assert.deepEqual(path[path.length - 1], {x: 300, y: 100});
    // Straight on from the first pin towards a point ahead of it.
    assert.deepEqual(path[1], {x: 160, y: 100});
});

test('a waypoint behind a pin is reached over a stub, not through the part', () => {
    const path = manualPath(a, b, [{x: 40, y: 40}]);
    assert.deepEqual(path.slice(0, 3), [{x: 100, y: 100}, {x: 120, y: 100}, {x: 120, y: 40}]);
});

test('dragging the only segment of a straight wire keeps both pins', () => {
    const via = moveSegment([{x: 100, y: 100}, {x: 300, y: 100}], 0, 40);
    assert.deepEqual(via, [{x: 120, y: 100}, {x: 120, y: 40}, {x: 280, y: 40}, {x: 280, y: 100}]);
    assert.deepEqual(manualPath(a, b, via), [{x: 100, y: 100}, ...via, {x: 300, y: 100}]);
    // Dragging it back leaves a straight wire without waypoints.
    assert.deepEqual(moveSegment([{x: 100, y: 100}, ...via, {x: 300, y: 100}], 2, 100), []);
});

test('the router keeps a manual wire and the result does not change', () => {
    const c = circuit();
    assert.equal(validateCircuit(c), null);
    const via = c.wires[0].waypoints;
    const routed = routeAll([{a: {...a, y: 120}, b: {...b, y: 120}, net: 'n', via}], []);
    assert.ok(via.every((p) => routed.segments.some((s) => s.x1 === p.x && s.y1 === p.y)));
    const plain = circuit();
    delete plain.wires[0].waypoints;
    assert.deepEqual(solveCircuit(c).voltages, solveCircuit(plain).voltages);
});

test('splitting a manual wire shares the waypoints and joining restores them', () => {
    const c = circuit();
    const before = c.wires[0].waypoints.map((p) => ({...p}));
    assert.ok(connectEnds(c, {pin: 'g1:gnd'}, {wire: 'w1', point: {x: 160, y: 40}},
        {...options(), waypoints: [{x: 160, y: 300}]}));
    const [first, rest] = ['v1:p', 'j1:n'].map((from) => c.wires.find((w) => w.from === from));
    assert.deepEqual(first.waypoints, before.slice(0, 2));
    assert.deepEqual(rest.waypoints, before.slice(2));
    const branch = c.wires.find((w) => w.from === 'g1:gnd');
    assert.deepEqual(branch.waypoints, [{x: 160, y: 300}]);
    c.wires = c.wires.filter((w) => w !== branch);
    tidyJunctions(c, ['j1'], false);
    assert.deepEqual(c.wires.find((w) => w.from === 'v1:p' && w.to === 'r1:a').waypoints, before);
});

test('automatic wires stay automatic when split and joined', () => {
    const c = circuit();
    connectEnds(c, {pin: 'g1:gnd'}, {wire: 'w2', point: {x: 200, y: 120}}, options());
    const branch = c.wires.find((w) => w.from === 'g1:gnd' && w.to === 'j1:n');
    c.wires = c.wires.filter((w) => w !== branch);
    tidyJunctions(c, ['j1'], false);
    assert.ok(c.wires.filter((w) => w.id !== 'w1').every((w) => w.waypoints === undefined));
});
