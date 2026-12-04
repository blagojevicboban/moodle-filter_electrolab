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
 * Regenerates tests/fixtures/golden-parts/*.json (real generator, temperature dependence, coil geometry and the
 * autotransformer) from the JS engine:
 *   node --import ./tests/register.mjs tests/golden/build-parts-corpus.mjs tests/fixtures/golden-parts
 * tests/golden/parts.test.mjs checks the values against hand calculations; the PHP mirror must match these files within a
 * relative tolerance of 1e-5. Copy the directory to moodle-qtype_electrolab/tests/fixtures/golden-parts/ after changes.
 *
 * @module     filter_electrolab/tests/golden/build-parts-corpus
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import fs from 'node:fs';
import {runCase} from '../../amd/src/engine/dc.js';
import {runTranCase} from '../../amd/src/engine/tran.js';
import {runAcCase} from '../../amd/src/engine/ac.js';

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
    testCase.expected = run.tstop ? runTranCase(testCase) : (run.type === 'point' ? runAcCase(testCase) : runCase(testCase));
    files.push([String(files.length + 1).padStart(2, '0') + '-' + name + '.json', testCase]);
};

const loaded = (emf, rint, load, fault = null) => circuit([part('g1', 'BATTERY', {emf, rint}, fault), R('r1', load), GND()],
    ['g1:p>r1:a', 'r1:b>g1:n', 'g1:n>gnd:gnd']);
const solve = {type: 'solve'};
add('battery-load', 'A 12 V generator with 2 ohm on 10 ohm', loaded(12, 2, 10), solve);
add('battery-matched', 'Matched load receives the largest power', loaded(12, 2, 2), solve);
add('battery-open-load', 'An open load: the terminal voltage equals the EMF', loaded(9, 1, 1000, null), solve);
add('battery-ohmmeter', 'An ohmmeter sees the internal resistance', circuit([part('g1', 'BATTERY', {emf: 9, rint: 4.7}),
    part('om', 'OHMMETER'), GND()], ['om:p>g1:p', 'om:n>g1:n', 'g1:n>gnd:gnd']), solve);
add('battery-drift', 'A worn generator: the internal resistance drifts up', loaded(9, 1, 10, {kind: 'drift', factor: 10}), solve);
add('battery-parallel', 'Two unequal generators in parallel', circuit([part('g1', 'BATTERY', {emf: 12, rint: 1}),
    part('g2', 'BATTERY', {emf: 9, rint: 2}), R('r1', 10), GND()],
['g1:p>r1:a', 'g2:p>r1:a', 'r1:b>g1:n', 'g2:n>g1:n', 'g1:n>gnd:gnd']), solve);
add('battery-invalid-short', 'A generator cannot be shorted', loaded(9, 1, 10, {kind: 'short'}), {type: 'validate'});
add('battery-invalid-rint', 'The internal resistance must be positive', loaded(9, 0, 10), {type: 'validate'});

const heated = (props, fault = null) => circuit([V('v1', 10), part('r1', 'RESISTOR', props, fault), GND()],
    ['v1:p>r1:a', 'r1:b>v1:n', 'v1:n>gnd:gnd']);
add('resistor-copper', 'Copper at 80 degrees', heated({resistance: 100, alpha: 0.0039, temp: 80}), solve);
add('resistor-ntc', 'NTC thermistor at 80 degrees', heated({resistance: 1000, beta: 3950, temp: 80}), solve);
add('resistor-ntc-cold', 'NTC thermistor below zero', heated({resistance: 1000, beta: 3950, temp: -20}), solve);
add('resistor-drift-hot', 'Drift applies on top of the temperature', heated({resistance: 100, alpha: 0.004, temp: 120},
    {kind: 'drift', factor: 2}), solve);
add('resistor-invalid-cold', 'A resistance that would turn negative is rejected', heated({resistance: 100, alpha: 0.05,
    temp: -20}), {type: 'validate'});

const coil = (props) => circuit([part('w1', 'WAVE_SOURCE', {amplitude: 10, frequency: 100}), R('r1', 330),
    part('l1', 'INDUCTOR', props), GND()], ['w1:p>r1:a', 'r1:b>l1:a', 'l1:b>w1:n', 'w1:n>gnd:gnd']);
const geometry = {turns: 500, area: 4e-4, length: 0.1, mur: 500};
add('coil-ac', 'Inductance from the geometry in AC analysis', coil(geometry), {type: 'point', frequency: 100});
add('coil-tran', 'Inductance from the geometry in a transient', coil(geometry),
    {tstop: 0.02, dt: 1e-4, method: 'trap', at: [0, 0.002, 0.01, 0.02]});
add('coil-invalid-turns', 'A negative number of turns is rejected', coil({turns: -1}), {type: 'validate'});

const auto = (props) => circuit([part('w1', 'WAVE_SOURCE', {amplitude: 100, frequency: 50}), R('rs', 1),
    part('t1', 'AUTOTRANSFORMER', {l: 10, ratio: 2, k: 0.999, ...props}), R('rl', 100), GND()],
['w1:p>rs:a', 'rs:b>t1:a', 't1:b>w1:n', 't1:tap>rl:a', 'rl:b>w1:n', 'w1:n>gnd:gnd']);
const steps = {tstop: 0.04, dt: 1e-4, method: 'trap', at: [0, 0.005, 0.01, 0.025, 0.04]};
add('auto-ac', 'Autotransformer 2:1 in AC analysis', auto({}), {type: 'point', frequency: 50});
add('auto-ac-ideal', 'Ideal autotransformer 4:1 in AC analysis', auto({ratio: 4, ideal: 1}), {type: 'point', frequency: 50});
add('auto-tran', 'Autotransformer in a transient', auto({}), steps);
add('auto-tran-ideal', 'Ideal autotransformer in a transient', auto({ideal: 1}), steps);
add('auto-dc', 'In DC the winding is a wire', circuit([V('v1', 1), R('rs', 100), part('t1', 'AUTOTRANSFORMER'), R('rl', 100),
    GND()], ['v1:p>rs:a', 'rs:b>t1:a', 't1:b>v1:n', 't1:tap>rl:a', 'rl:b>v1:n', 'v1:n>gnd:gnd']), solve);
add('auto-invalid-ratio', 'The ratio must be above 1', auto({ratio: 1}), {type: 'validate'});

// Junctions are points where wires branch: they have no equations.
const branched = (source) => circuit([source, R('r1', 100), part('l1', 'INDUCTOR', {inductance: 0.1}), R('r2', 220),
    part('j1', 'JUNCTION'), part('j2', 'JUNCTION'), part('j3', 'JUNCTION'), GND()],
[source.id + ':p>j1:n', 'j1:n>r1:a', 'j1:n>r2:a', 'r1:b>l1:a', 'l1:b>j2:n', 'r2:b>j2:n', 'j2:n>' + source.id + ':n',
    'j2:n>gnd:gnd']);
add('junction-dc', 'Wires branching at junctions in DC, one junction without wires', branched(V('v1', 12)), solve);
add('junction-ac', 'Wires branching at junctions in AC analysis',
    branched(part('v1', 'WAVE_SOURCE', {amplitude: 10, frequency: 100})), {type: 'point', frequency: 100});
add('junction-tran', 'Wires branching at junctions in a transient',
    branched(part('v1', 'WAVE_SOURCE', {amplitude: 10, frequency: 100})), steps);
add('junction-bad-pin', 'A junction has only the pin n', circuit([V('v1', 1), part('j1', 'JUNCTION'), GND()],
    ['v1:p>j1:a', 'v1:n>gnd:gnd']), {type: 'validate'});

fs.mkdirSync(OUT, {recursive: true});
for (const old of fs.readdirSync(OUT).filter((f) => f.endsWith('.json'))) {
    fs.unlinkSync(OUT + '/' + old);
}
for (const [f, data] of files) {
    fs.writeFileSync(OUT + '/' + f, JSON.stringify(data, null, 2) + '\n');
}
console.log(files.length + ' parts golden files');
