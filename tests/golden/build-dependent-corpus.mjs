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
 * Regenerates tests/fixtures/golden-dependent/*.json (dependent sources) from the JS engine:
 *   node --import ./tests/register.mjs tests/golden/build-dependent-corpus.mjs tests/fixtures/golden-dependent
 * tests/golden/dependent.test.mjs checks the values against hand calculations; the PHP mirror must match these files
 * within a relative tolerance of 1e-5. Copy the directory to moodle-qtype_electrolab/tests/fixtures/golden-dependent/ after
 * changes.
 *
 * @module     filter_electrolab/tests/golden/build-dependent-corpus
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

// 1 V behind 1 kohm drives the control side; the output feeds 100 ohm.
const stage = (type, props, source = V('v1', 1)) => circuit([source, R('rs', 1000), R('rc', 1000), part('e1', type, props),
    R('rl', 100), GND()], ['v1:p>rs:a', 'rs:b>e1:cp', 'e1:cn>rc:a', 'rc:b>gnd:gnd', 'v1:n>gnd:gnd', 'e1:p>rl:a',
    'e1:n>gnd:gnd', 'rl:b>gnd:gnd']);
const wave = () => part('v1', 'WAVE_SOURCE', {amplitude: 1, frequency: 50});
const solve = {type: 'solve'};
const point = {type: 'point', frequency: 50};
const steps = {tstop: 0.02, dt: 1e-4, method: 'trap', at: [0, 0.005, 0.01, 0.015, 0.02]};
for (const [type, props] of [['VCVS', {gain: 10}], ['VCCS', {gm: 0.01}], ['CCCS', {beta: 50}]]) {
    const low = type.toLowerCase();
    add(low + '-dc', type + ' in DC', stage(type, props), solve);
    add(low + '-ac', type + ' in AC analysis', stage(type, props, wave()), point);
    add(low + '-tran', type + ' in a transient', stage(type, props, wave()), steps);
}
add('vcvs-negative', 'A negative gain inverts', stage('VCVS', {gain: -5}), solve);
add('vccs-ohmmeter', 'A dependent source stays active for the ohmmeter', circuit([R('r1', 1000),
    part('e1', 'VCCS', {gm: 0.009}), part('om', 'OHMMETER'), GND()],
['om:p>r1:a', 'r1:b>gnd:gnd', 'e1:cp>r1:a', 'e1:cn>gnd:gnd', 'e1:p>r1:a', 'e1:n>gnd:gnd', 'om:n>gnd:gnd']), solve);
add('vccs-invalid-gm', 'The transconductance is limited', stage('VCCS', {gm: 5000}), {type: 'validate'});

fs.mkdirSync(OUT, {recursive: true});
for (const old of fs.readdirSync(OUT).filter((f) => f.endsWith('.json'))) {
    fs.unlinkSync(OUT + '/' + old);
}
for (const [f, data] of files) {
    fs.writeFileSync(OUT + '/' + f, JSON.stringify(data, null, 2) + '\n');
}
console.log(files.length + ' dependent golden files');
