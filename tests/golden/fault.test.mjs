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
 * Tests of the fault injection: the golden corpus (engine output) and hand calculations.
 *
 * @module     filter_electrolab/tests/golden/fault.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {runCase, solveCircuit, validateCircuit} from '../../amd/src/engine/dc.js';
import {runTransient} from '../../amd/src/engine/tran.js';
import {analyzeAc} from '../../amd/src/engine/ac.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'golden-fault');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
const load = (name) => JSON.parse(fs.readFileSync(path.join(dir, files.find((f) => f.includes(name))), 'utf8')).circuit;
const close = (a, b, tol = 1e-5) => assert.ok(Math.abs(a - b) <= tol, a + ' vs ' + b);

/**
 * Deep comparison with a tolerance of 1e-9 absolute plus 1e-5 relative.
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

for (const file of files) {
    test('fault:' + file, () => {
        const testCase = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
        near(runCase(testCase), testCase.expected);
    });
}

test('hand calculations of the divider faults', () => {
    const volts = (name) => solveCircuit(load(name)).voltages;
    close(volts('divider-healthy').vm1, 5);
    close(volts('divider-r1-open').vm1, 0);
    close(volts('divider-r2-open').vm1, 10);
    close(volts('divider-r1-short').vm1, 10);
    close(volts('divider-r2-short').vm1, 0);
    close(volts('divider-r1-drift-high').vm1, 10 / 3);
    close(volts('divider-r2-drift-low').vm1, 10 / 3);
});

test('an open resistor shows the voltage across its terminals', () => {
    const res = solveCircuit(load('divider-r2-open'));
    close(res.voltages.r2, 10);
    close(res.currents.r1, 0, 1e-9);
});

test('an open transistor base puts the transistor in cutoff', () => {
    const res = solveCircuit(load('bjt-base-open'));
    assert.equal(res.semis.q1.region, 'cutoff');
    close(res.voltages.q1, 12, 1e-6);
});

test('a short fault does not change the circuit it came from', () => {
    const circuit = load('divider-r1-short');
    const before = JSON.stringify(circuit);
    solveCircuit(circuit);
    assert.equal(JSON.stringify(circuit), before);
});

test('validation of a fault is stable', () => {
    const circuit = load('divider-r1-open');
    assert.equal(validateCircuit(circuit), null);
    circuit.nodes[1].fault = {kind: 'drift', factor: 0};
    assert.equal(validateCircuit(circuit), 'bad_fault');
    circuit.nodes[1].fault = 'open';
    assert.equal(validateCircuit(circuit), 'bad_fault');
});

test('a faulty capacitor opens the RC charge path in a transient run', () => {
    const rc = (fault) => ({
        schema: 'electrolab-v1', meta: {},
        nodes: [
            {id: 'v1', type: 'VOLTAGE_SOURCE', props: {voltage: 5}}, {id: 'r1', type: 'RESISTOR', props: {resistance: 1000}},
            {id: 'c1', type: 'CAPACITOR', props: {capacitance: 1e-6}, ...(fault ? {fault} : {})}, {id: 'gnd', type: 'GROUND'},
        ],
        wires: [['v1:p', 'r1:a'], ['r1:b', 'c1:a'], ['c1:b', 'gnd:gnd'], ['v1:n', 'gnd:gnd']].map(([from, to], i) => ({
            id: 'w' + i, from, to,
        })),
    });
    const run = (circuit) => runTransient(circuit, {tstop: 0.005, dt: 0.00005, ic: 'zero'});
    const healthy = run(rc());
    const shorted = run(rc({kind: 'short'}));
    const drift = run(rc({kind: 'drift', factor: 2}));
    assert.equal(healthy.status, 'ok');
    const last = (r) => r.voltages.c1[r.voltages.c1.length - 1];
    assert.ok(last(healthy) > 4.9, 'healthy charges to 5 V');
    close(last(shorted), 0, 1e-6);
    assert.ok(last(drift) < last(healthy), 'a larger capacitor charges more slowly');
});

test('an AC analysis uses the drifted value', () => {
    const rl = (factor) => ({
        schema: 'electrolab-v1', meta: {},
        nodes: [
            {id: 'g1', type: 'WAVE_SOURCE', props: {shape: 0, amplitude: 1, frequency: 1000}},
            {id: 'r1', type: 'RESISTOR', props: {resistance: 1000}, ...(factor ? {fault: {kind: 'drift', factor}} : {})},
            {id: 'gnd', type: 'GROUND'},
        ],
        wires: [{id: 'w1', from: 'g1:p', to: 'r1:a'}, {id: 'w2', from: 'r1:b', to: 'gnd:gnd'}, {id: 'w3', from: 'g1:n', to: 'gnd:gnd'}],
    });
    const mag = (c) => analyzeAc(c, {type: 'single', frequency: 1000}).currents.r1.mag;
    close(mag(rl()) / mag(rl(2)), 2, 1e-6);
});

const threePhase = (loadFault, neutral = false) => ({
    schema: 'electrolab-v1', meta: {},
    nodes: [
        {id: 's', type: 'THREE_PHASE_SOURCE', props: {vline: 400, frequency: 50}},
        {id: 'l', type: 'THREE_PHASE_LOAD', props: {resistance: 100}, ...(loadFault ? {fault: loadFault} : {})},
        {id: 'gnd', type: 'GROUND'},
    ],
    wires: [['s:a', 'l:a'], ['s:b', 'l:b'], ['s:c', 'l:c'], ['s:n', 'gnd:gnd']].concat(neutral ? [['s:n', 'l:n']] : [])
        .map(([from, to], i) => ({id: 'w' + i, from, to})),
});
const acPoint = (c) => analyzeAc(c, {type: 'single', frequency: 50});

test('a three-phase load with an open line pin carries no current in that line', () => {
    assert.equal(validateCircuit(threePhase({kind: 'open', pin: 'b'})), null);
    const healthy = acPoint(threePhase(undefined, true));
    const open = acPoint(threePhase({kind: 'open', pin: 'b'}, true));
    close(healthy.currents['l:a'].mag, 400 / Math.sqrt(3) / 100 * Math.SQRT2, 1e-4);
    close(open.currents['l:b'].mag, 0, 1e-6);
    close(open.currents['l:a'].mag, healthy.currents['l:a'].mag, 1e-4);
});

test('without a neutral an open line leaves two phases in series across the line voltage', () => {
    const open = acPoint(threePhase({kind: 'open', pin: 'b'}));
    close(open.currents['l:a'].mag, 400 * Math.SQRT2 / 200, 1e-4);
});

test('a drift fault scales the three-phase load', () => {
    const healthy = acPoint(threePhase(undefined, true));
    const drift = acPoint(threePhase({kind: 'drift', factor: 2}, true));
    close(healthy.currents['l:a'].mag / drift.currents['l:a'].mag, 2, 1e-6);
});

test('two line pins of a three-phase load can be shorted but not those of a source', () => {
    assert.equal(validateCircuit(threePhase({kind: 'short', pin: 'a', pin2: 'b'})), null);
    const shorted = acPoint(threePhase({kind: 'short', pin: 'a', pin2: 'b'}, true));
    assert.equal(shorted.status, 'short_circuit', 'a short between two lines of an ideal star source is a short circuit');
    const bad = threePhase();
    bad.nodes[0].fault = {kind: 'short'};
    assert.equal(validateCircuit(bad), 'bad_fault');
});

test('an op-amp with a faulty feedback resistor saturates and a floating input still solves', () => {
    const get = (name) => JSON.parse(fs.readFileSync(path.join(dir, files.find((f) => f.includes(name))), 'utf8'));
    close(solveCircuit(get('opamp-healthy').circuit).voltages.vm1, -10, 2e-3);
    close(solveCircuit(get('opamp-rf-open').circuit).voltages.vm1, -12, 1e-6);
    assert.equal(solveCircuit(get('opamp-inn-open').circuit).status, 'ok');
    close(solveCircuit(get('opamp-inputs-short').circuit).voltages.vm1, 0, 1e-6);
});