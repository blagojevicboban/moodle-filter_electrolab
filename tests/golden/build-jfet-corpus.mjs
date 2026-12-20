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
 * Regenerates tests/fixtures/golden-jfet/*.json (junction field-effect transistors and the diode test of the ohmmeter):
 *   node --import ./tests/register.mjs tests/golden/build-jfet-corpus.mjs tests/fixtures/golden-jfet
 * tests/golden/jfet.test.mjs checks the values against hand calculations; the PHP mirror must match these files within a
 * relative tolerance of 1e-5. Copy the directory to moodle-qtype_electrolab/tests/fixtures/golden-jfet/ after changes.
 *
 * @module     filter_electrolab/tests/golden/build-jfet-corpus
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import fs from 'node:fs';
import {runCase} from '../../amd/src/engine/dc.js';
import {runAcCase} from '../../amd/src/engine/ac.js';
import {getPreset} from '../../amd/src/ui/presets-lazy.js';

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
const add = (name, description, c, run = {type: 'solve'}) => {
    const testCase = {name, description, circuit: c, run};
    testCase.expected = run.type === 'point' ? runAcCase(testCase) : runCase(testCase);
    files.push([String(files.length + 1).padStart(2, '0') + '-' + name + '.json', testCase]);
};

// A JFET with its gate fed through 1 kohm from vg (negative when the source is reversed) and the drain from vd through rd.
const stage = (type, props, vg, vd, reversed, fault = null) => {
    const n = type === 'NJFET';
    // N-channel: positive drain supply and, normally, a negative gate; the P-channel circuit is the mirror image.
    const supply = n ? ['vd:p>rd:a', 'vd:n>gnd:gnd'] : ['vd:n>rd:a', 'vd:p>gnd:gnd'];
    const gate = n === reversed ? ['vg:n>rg:a', 'vg:p>gnd:gnd'] : ['vg:p>rg:a', 'vg:n>gnd:gnd'];
    return circuit([V('vg', vg), V('vd', vd), R('rg', 1000), R('rd', 100), part('j1', type, props, fault), GND()],
        [...supply, ...gate, 'rg:b>j1:g', 'rd:b>j1:d', 'j1:s>gnd:gnd']);
};
const N = {idss: 0.004, vp: -2, lambda: 0.01, is: 1e-14};
const P = {idss: 0.004, vp: 2, lambda: 0.01, is: 1e-14};
add('saturation', 'N-channel JFET in saturation', stage('NJFET', N, 1, 10, true));
add('ohmic', 'N-channel JFET in the ohmic region', stage('NJFET', N, 0, 0.5, true));
add('cutoff', 'Gate below pinch-off', stage('NJFET', N, 3, 10, true));
add('zero-gate', 'At zero gate voltage the saturation current is IDSS', stage('NJFET', {...N, lambda: 0}, 0, 10, true));
add('forward-gate', 'A forward biased gate draws current', stage('NJFET', N, 5, 10, false));
add('reversed-drain', 'Drain below source: the roles swap', circuit([V('vd', 1), R('rd', 100),
    part('j1', 'NJFET', N), GND()], ['vd:n>rd:a', 'vd:p>gnd:gnd', 'rd:b>j1:d', 'j1:g>gnd:gnd', 'j1:s>gnd:gnd']));
add('p-channel', 'P-channel JFET in saturation', stage('PJFET', P, 1, 10, true));
add('p-channel-ohmic', 'P-channel JFET in the ohmic region', stage('PJFET', P, 0, 0.5, true));
add('defaults', 'Default properties', stage('NJFET', {}, 0.5, 12, true));
add('open-source', 'An open source lead', stage('NJFET', N, 0, 10, true, {kind: 'open', pin: 's'}));
add('invalid-vp', 'The pinch-off voltage of an N-channel part is negative', stage('NJFET', {...N, vp: 2}, 0, 10, true),
    {type: 'validate'});
add('self-bias', 'Preset jfet_self_bias: operating point', getPreset('jfet_self_bias'));
add('amplifier-ac', 'Preset jfet_self_bias at 1 kHz', getPreset('jfet_self_bias'), {type: 'point', frequency: 1000});

// The diode test between two leads of a BC547, with the ground on the emitter.
const BC547 = {model: 'BC547', is: 7e-15, bf: 300, br: 5, va: 80, temp: 27};
const test = (plus, minus, fault = null) => circuit([part('om', 'OHMMETER', {mode: 1}), part('q1', 'NPN', BC547, fault), GND()],
    ['om:p>q1:' + plus, 'om:n>q1:' + minus, 'q1:e>gnd:gnd']);
add('test-be', 'Diode test of a good base-emitter junction', test('b', 'e'));
add('test-eb', 'The same junction reversed reads open', test('e', 'b'));
add('test-bc', 'Diode test of the base-collector junction', test('b', 'c'));
add('test-ce', 'Collector to emitter reads open', test('c', 'e'));
add('test-open-lead', 'An open emitter lead reads open', test('b', 'e', {kind: 'open', pin: 'e'}));
add('test-short', 'A collector-emitter short reads zero', test('c', 'e', {kind: 'short', pin: 'c', pin2: 'e'}));
add('test-zener', 'A 2.4 V Zener diode tested in reverse reads its voltage', circuit([part('om', 'OHMMETER', {mode: 1}),
    part('z1', 'ZENER', {vz: 2.4, izt: 0.005}), GND()], ['om:p>z1:k', 'om:n>z1:a', 'z1:a>gnd:gnd']));
add('test-resistor', 'A resistor in diode test mode shows the voltage of the 1.5 mA divider', circuit([
    part('om', 'OHMMETER', {mode: 1}), R('r1', 1000), V('v1', 10), R('r2', 1000), GND()],
['om:p>r1:a', 'om:n>r1:b', 'r1:b>gnd:gnd', 'v1:p>r2:a', 'r2:b>r1:a', 'v1:n>gnd:gnd']));
add('test-invalid-mode', 'The mode is 0 or 1', circuit([part('om', 'OHMMETER', {mode: 2}), R('r1', 100), GND()],
    ['om:p>r1:a', 'om:n>r1:b', 'r1:b>gnd:gnd']), {type: 'validate'});

fs.mkdirSync(OUT, {recursive: true});
for (const old of fs.readdirSync(OUT).filter((f) => f.endsWith('.json'))) {
    fs.unlinkSync(OUT + '/' + old);
}
for (const [f, data] of files) {
    fs.writeFileSync(OUT + '/' + f, JSON.stringify(data, null, 2) + '\n');
}
console.log(files.length + ' JFET and diode test golden files');
