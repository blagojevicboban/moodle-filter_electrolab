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
 * Regenerates tests/fixtures/golden-power/*.json (voltage regulators and transformers in transients) from the JS engine:
 *   node --import ./tests/register.mjs tests/golden/build-power-corpus.mjs tests/fixtures/golden-power
 * tests/golden/power.test.mjs checks the values against hand calculations; the PHP mirror must match these files within a
 * relative tolerance of 1e-5. Copy the directory to moodle-qtype_electrolab/tests/fixtures/golden-power/ after changes.
 *
 * @module     filter_electrolab/tests/golden/build-power-corpus
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import fs from 'node:fs';
import {runCase} from '../../amd/src/engine/dc.js';
import {runTranCase} from '../../amd/src/engine/tran.js';

const OUT = process.argv[2];
const files = [];

const part = (id, type, props = {}, fault = null) => ({id, type, label: id.toUpperCase(), props, ...(fault ? {fault} : {})});
const V = (id, voltage) => part(id, 'VOLTAGE_SOURCE', {voltage});
const R = (id, resistance) => part(id, 'RESISTOR', {resistance});
const GND = (id = 'gnd') => ({id, type: 'GROUND'});
const circuit = (nodes, wires) => ({
    schema: 'electrolab-v1',
    meta: {},
    nodes,
    wires: wires.map((s, i) => {
        const [from, to] = s.split('>');
        return {id: 'w' + (i + 1), from, to};
    }),
});
const add = (name, description, c, run) => {
    const testCase = {name, description, circuit: c, run};
    testCase.expected = run.tstop || run.type === 'tran_validate' ? runTranCase(testCase) : runCase(testCase);
    files.push([String(files.length + 1).padStart(2, '0') + '-' + name + '.json', testCase]);
};

const regulated = (vin, load, props = {}, fault = null) => circuit([V('v1', vin), part('u1', 'REGULATOR', props, fault),
    R('r1', load), GND()], ['v1:p>u1:in', 'v1:n>gnd:gnd', 'u1:gnd>gnd:gnd', 'u1:out>r1:a', 'r1:b>gnd:gnd']);
const solve = {type: 'solve'};
add('reg-regulating', '7805 at 12 V with 100 ohm', regulated(12, 100), solve);
add('reg-dropout', 'At 6 V the output follows the input minus the dropout', regulated(6, 100), solve);
add('reg-off', 'Below the dropout voltage there is no output', regulated(1, 100), solve);
add('reg-limit', 'A 1 ohm load draws the limit current', regulated(12, 1), solve);
add('reg-7812', 'A 12 V regulator at 20 V', regulated(20, 240, {vout: 12, ilim: 1}), solve);
add('reg-negative', 'A 7905 on a negative input', circuit([V('v1', 12), part('u1', 'REGULATOR', {vout: -5}), R('r1', 100), GND()],
    ['v1:p>gnd:gnd', 'v1:n>u1:in', 'u1:gnd>gnd:gnd', 'u1:out>r1:a', 'r1:b>gnd:gnd']), solve);
add('reg-raised-gnd', 'A resistor under the gnd pin raises the output by the drop of the quiescent current', circuit(
    [V('v1', 15), part('u1', 'REGULATOR'), R('r1', 1000), R('r2', 200), GND()],
    ['v1:p>u1:in', 'v1:n>gnd:gnd', 'u1:gnd>r2:a', 'r2:b>gnd:gnd', 'u1:out>r1:a', 'r1:b>gnd:gnd']), solve);
add('reg-open-out', 'An open output pin', regulated(12, 100, {}, {kind: 'open', pin: 'out'}), solve);
add('reg-invalid-vout', 'An output below 1 V is rejected', regulated(12, 100, {vout: 0.5}), {type: 'validate'});
add('reg-invalid-short', 'A regulator cannot be shorted', regulated(12, 100, {}, {kind: 'short'}), {type: 'validate'});

const trafo = (ideal, k = 0.99) => circuit([part('w1', 'WAVE_SOURCE', {amplitude: 10, frequency: 1000}), R('rs', 10),
    part('t1', 'TRANSFORMER', {l1: 1, ratio: 2, k, ideal}), R('rl', 100), GND()],
['w1:p>rs:a', 'rs:b>t1:p1', 't1:p2>w1:n', 'w1:n>gnd:gnd', 't1:s1>rl:a', 'rl:b>t1:s2', 't1:s2>gnd:gnd']);
const at = [0, 0.00025, 0.0005, 0.00125, 0.002];
add('trafo-ideal', 'Ideal transformer 2:1 in a transient', trafo(1), {tstop: 0.002, dt: 1e-5, method: 'trap', at});
add('trafo-coupled-trap', 'Coupled coils, trapezoidal rule', trafo(0), {tstop: 0.002, dt: 1e-5, method: 'trap', at});
add('trafo-coupled-be', 'Coupled coils, backward Euler', trafo(0), {tstop: 0.002, dt: 1e-5, method: 'be', at});
add('trafo-loose', 'Loose coupling k = 0.5', trafo(0, 0.5), {tstop: 0.002, dt: 1e-5, method: 'trap', at});
add('trafo-dc-start', 'Initial winding currents from the DC operating point', circuit([V('v1', 1), R('rs', 10),
    part('t1', 'TRANSFORMER', {l1: 0.1, ratio: 1, k: 0.9}), R('rl', 100), GND()],
['v1:p>rs:a', 'rs:b>t1:p1', 't1:p2>v1:n', 'v1:n>gnd:gnd', 't1:s1>rl:a', 'rl:b>t1:s2', 't1:s2>gnd:gnd']),
{tstop: 0.001, dt: 1e-5, method: 'trap', ic: 'dc', at: [0, 0.0005, 0.001]});

const D = {is: 7.02e-9, n: 1.8, temp: 27, maxCurrent: 1};
const supply = (ideal) => circuit([part('w1', 'WAVE_SOURCE', {amplitude: 325, frequency: 50}),
    part('t1', 'TRANSFORMER', {l1: 5, ratio: 19.17, k: 0.999, ideal}), part('d1', 'DIODE', D), part('d2', 'DIODE', D),
    part('d3', 'DIODE', D), part('d4', 'DIODE', D), part('c1', 'CAPACITOR', {capacitance: 1e-3}), part('u1', 'REGULATOR'),
    R('rl', 50), GND(), GND('gnd2')],
['w1:p>t1:p1', 'w1:n>t1:p2', 'w1:n>gnd:gnd', 't1:s1>d1:a', 't1:s2>d2:a', 'd1:k>c1:a', 'd2:k>c1:a', 'gnd2:gnd>d3:a',
    'gnd2:gnd>d4:a', 'd3:k>t1:s1', 'd4:k>t1:s2', 'c1:b>gnd2:gnd', 'c1:a>u1:in', 'u1:gnd>gnd2:gnd', 'u1:out>rl:a',
    'rl:b>gnd2:gnd']);
const long = {tstop: 0.03, dt: 1e-4, method: 'be', at: [0, 0.001, 0.005, 0.012, 0.02, 0.03]};
add('supply-ideal', 'Mains, ideal transformer, bridge, capacitor and 7805', supply(1), long);
add('supply-coupled', 'The same supply with coupled coils', supply(0), long);

fs.mkdirSync(OUT, {recursive: true});
for (const old of fs.readdirSync(OUT).filter((f) => f.endsWith('.json'))) {
    fs.unlinkSync(OUT + '/' + old);
}
for (const [f, data] of files) {
    fs.writeFileSync(OUT + '/' + f, JSON.stringify(data, null, 2) + '\n');
}
console.log(files.length + ' power golden files');
