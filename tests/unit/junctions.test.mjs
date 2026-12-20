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
 * Junctions: they change no result, wires are split and joined again, and branching points get a dot.
 *
 * @module     filter_electrolab/tests/unit/junctions.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateCircuit, solveCircuit} from '../../amd/src/engine/dc.js';
import {analyzeAc} from '../../amd/src/engine/ac.js';
import {runTransient} from '../../amd/src/engine/tran.js';
import {runSweep} from '../../amd/src/engine/dcsweep.js';
import {getPreset} from '../../amd/src/ui/presets-lazy.js';
import {pinPositions} from '../../amd/src/ui/geometry-lazy.js';
import {connectEnds, tidyJunctions, nearestOnPath} from '../../amd/src/ui/junctions-lazy.js';
import {junctionDots, routeAll, pinDirection} from '../../amd/src/ui/dcroute-lazy.js';

const options = (c, lockable = false) => {
    let n = 0;
    return {lockable, nodeId: () => 'junction' + (++n), wireId: () => 'x' + (++n) + '_' + c.wires.length};
};

/**
 * Split every wire of a circuit with a junction far away from its pins.
 *
 * @param {object} c circuit
 * @returns {object} the same circuit
 */
function splitAll(c) {
    c.wires.slice().forEach((w, i) => {
        const id = 'j' + i;
        c.nodes.push({id, type: 'JUNCTION', x: 1000 + 20 * i, y: 1000});
        c.wires.push({id: 'j' + w.id, from: id + ':n', to: w.to});
        w.to = id + ':n';
    });
    return c;
}

test('junctions change no result of any analysis', () => {
    const c = getPreset('voltage_divider');
    const split = splitAll(getPreset('voltage_divider'));
    assert.equal(validateCircuit(split), null);
    assert.deepEqual(solveCircuit(split).voltages, solveCircuit(c).voltages);
    assert.deepEqual(solveCircuit(split).currents, solveCircuit(c).currents);
    const ac = getPreset('ac_rc_lowpass');
    assert.deepEqual(analyzeAc(splitAll(getPreset('ac_rc_lowpass')), {frequency: 1000}).voltages,
        analyzeAc(ac, {frequency: 1000}).voltages);
    const run = runTransient(splitAll(getPreset('rc_charge')), getPreset('rc_charge').meta.tran);
    assert.equal(run.status, 'ok');
    assert.deepEqual(run.voltages, runTransient(getPreset('rc_charge'), getPreset('rc_charge').meta.tran).voltages);
    const sweep = getPreset('char_diode');
    assert.equal(runSweep(splitAll(getPreset('char_diode')), sweep.meta.dcsweep).status, 'ok');
});

test('a junction without wires does not disturb the circuit', () => {
    const c = getPreset('ohms_law');
    c.nodes.push({id: 'j', type: 'JUNCTION', x: 0, y: 0});
    assert.equal(solveCircuit(c).status, 'ok');
});

test('nearest point of a wire lies on it and on the grid', () => {
    const path = [{x: 0, y: 10}, {x: 100, y: 10}, {x: 100, y: 90}];
    assert.deepEqual(nearestOnPath(path, {x: 47, y: 30}, 20), {x: 40, y: 10});
    assert.deepEqual(nearestOnPath(path, {x: 120, y: 71}, 20), {x: 100, y: 80});
    assert.deepEqual(nearestOnPath(path, {x: 300, y: 300}, 20), {x: 100, y: 90});
});

test('a branch splits the wire and deleting it joins the wire again', () => {
    const c = getPreset('voltage_divider');
    const before = JSON.parse(JSON.stringify(c));
    const wire = c.wires[0];
    const target = c.nodes.find((n) => !wire.from.startsWith(n.id + ':') && !wire.to.startsWith(n.id + ':') && n.type !== 'GROUND');
    const pin = target.id + ':' + Object.keys(pinPositions(target).pins)[0];
    assert.ok(connectEnds(c, {wire: wire.id, point: {x: 2000, y: 2000}}, {pin}, options(c)));
    assert.equal(c.nodes.length, before.nodes.length + 1);
    assert.equal(c.wires.length, before.wires.length + 2);
    assert.equal(validateCircuit(c), null);
    const branch = c.wires[c.wires.length - 1];
    c.wires = c.wires.filter((w) => w !== branch);
    tidyJunctions(c, ['junction1'], false);
    assert.deepEqual(c.nodes, before.nodes);
    assert.deepEqual(c.wires.map((w) => [w.from, w.to].sort()).sort(), before.wires.map((w) => [w.from, w.to].sort()).sort());
});

test('locked wires are split and joined only by the author', () => {
    const c = getPreset('voltage_divider');
    c.wires[0].locked = true;
    const end = {wire: c.wires[0].id, point: {x: 2000, y: 2000}};
    const other = {wire: c.wires[1].id, point: {x: 2200, y: 2000}};
    assert.equal(connectEnds(c, end, other, options(c)), false);
    assert.ok(connectEnds(c, end, other, options(c, true)));
    assert.equal(c.wires.filter((w) => w.locked).length, 2);
});

test('a branch near a pin starts at the pin and a wire is not looped onto itself', () => {
    const c = getPreset('ohms_law');
    const wire = c.wires[0];
    const [id, name] = wire.from.split(':');
    const node = c.nodes.find((n) => n.id === id);
    const at = pinPositions(node).pins[name];
    const near = {wire: wire.id, point: {x: node.x + at.x, y: node.y + at.y}};
    assert.equal(connectEnds(c, near, {pin: wire.from}, options(c)), false);
    assert.equal(connectEnds(c, {wire: wire.id, point: {x: 2000, y: 2000}}, {pin: wire.to}, options(c)), false);
    assert.equal(c.nodes.filter((n) => n.type === 'JUNCTION').length, 0);
});

test('a stub ending in a junction goes away with the junction', () => {
    const c = {nodes: [{id: 'j', type: 'JUNCTION'}, {id: 'k', type: 'JUNCTION'}], wires: [{id: 'w', from: 'j:n', to: 'k:n'}]};
    tidyJunctions(c, ['j'], false);
    assert.deepEqual(c, {nodes: [], wires: []});
});

test('dots mark where three directions of one net meet', () => {
    const seg = (x1, y1, x2, y2, net = 'a') => ({x1, y1, x2, y2, net});
    assert.deepEqual(junctionDots([seg(0, 0, 100, 0), seg(50, 0, 50, 50)]), [{x: 50, y: 0, net: 'a'}]);
    assert.deepEqual(junctionDots([seg(0, 0, 100, 0), seg(100, 0, 100, 50)]), []);
    assert.deepEqual(junctionDots([seg(0, 0, 100, 0), seg(50, 0, 50, 50, 'b')]), []);
});

test('a junction is routed in any direction', () => {
    assert.deepEqual(pinDirection({x: 0, y: 0}, {w: 0, h: 0}), {dx: 0, dy: 0});
    const {paths} = routeAll([{a: {x: 0, y: 0, dx: 0, dy: 0}, b: {x: 0, y: 100, dx: 0, dy: 0}, net: 'a'}], []);
    assert.equal(paths[0], 'M0,0 L0,100');
});
