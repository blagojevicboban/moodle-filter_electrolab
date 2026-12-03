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
 * Regenerates tests/fixtures/golden-fault/*.json from the JS engine:
 *   node --import ./tests/register.mjs tests/golden/build-fault-corpus.mjs tests/fixtures/golden-fault
 * The expected values are the engine output; tests/golden/fault.test.mjs checks them against hand calculations, and the
 * PHP mirror must match these files within a relative tolerance of 1e-5.
 * Copy the directory to moodle-qtype_electrolab/tests/fixtures/golden-fault/ after changes.
 *
 * @module     filter_electrolab/tests/golden/build-fault-corpus
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import fs from 'node:fs';
import {runCase} from '../../amd/src/engine/dc.js';

const OUT = process.argv[2];
let counter = 0;
const files = [];

const V = (id, voltage = 10) => ({id, type: 'VOLTAGE_SOURCE', label: id.toUpperCase(), props: {voltage}});
const R = (id, resistance = 1000, fault) => ({id, type: 'RESISTOR', label: id.toUpperCase(), props: {resistance},
    ...(fault ? {fault} : {})});
const GND = (id = 'gnd') => ({id, type: 'GROUND'});
const VM = (id) => ({id, type: 'VOLTMETER', label: id.toUpperCase()});
const D = (id, type, props = {}, fault) => ({id, type, label: id.toUpperCase(), props, ...(fault ? {fault} : {})});

const dc = (title, nodes, wires) => ({
    schema: 'electrolab-v1',
    meta: {title},
    nodes,
    wires: wires.map((s, i) => {
        const [from, to] = s.split('>');
        return {id: 'w' + (i + 1), from, to};
    }),
});

const solve = (name, description, circuit) => {
    counter++;
    const testCase = {name, description, circuit, run: {type: 'solve'}};
    testCase.expected = runCase(testCase);
    files.push([String(counter).padStart(2, '0') + '-' + name + '.json', testCase]);
};

const invalid = (name, description, circuit, error) => {
    counter++;
    files.push([String(counter).padStart(2, '0') + '-' + name + '.json',
        {name, description, circuit, run: {type: 'validate'}, expected: {valid: false, error}}]);
};

// Divider 10 V, R1 = R2 = 1 kOhm, voltmeter across R2.
const divider = (f1, f2) => dc('Div', [V('v1'), R('r1', 1000, f1), R('r2', 1000, f2), VM('vm1'), GND()],
    ['v1:p>r1:a', 'r1:b>r2:a', 'r2:b>gnd:gnd', 'v1:n>gnd:gnd', 'vm1:p>r2:a', 'vm1:n>gnd:gnd']);
solve('divider-healthy', 'No fault: 5 V across R2', divider());
solve('divider-r1-open', 'R1 open: no current and 0 V across R2', divider({kind: 'open'}));
solve('divider-r2-open', 'R2 open: the voltmeter sees the whole 10 V', divider(undefined, {kind: 'open'}));
solve('divider-r1-short', 'R1 shorted: the whole 10 V across R2', divider({kind: 'short'}));
solve('divider-r2-short', 'R2 shorted: 0 V across R2 and 10 mA in R1', divider(undefined, {kind: 'short'}));
solve('divider-r1-drift-high', 'R1 doubled: 3.33 V across R2', divider({kind: 'drift', factor: 2}));
solve('divider-r2-drift-low', 'R2 at half its value: 3.33 V across R2', divider(undefined, {kind: 'drift', factor: 0.5}));
solve('divider-r1-open-first-pin', 'R1 open at pin a: the same as an open at pin b', divider({kind: 'open', pin: 'a'}));
solve('source-drift', 'The 10 V supply drifts by 20 percent to 12 V', dc('Src',
    [D('v1', 'VOLTAGE_SOURCE', {voltage: 10}, {kind: 'drift', factor: 1.2}), R('r1'), GND()],
    ['v1:p>r1:a', 'r1:b>gnd:gnd', 'v1:n>gnd:gnd']));
solve('source-drift-clamped', 'A drift is kept inside the range of the property: 100 V is the maximum of a source', dc('Src',
    [D('v1', 'VOLTAGE_SOURCE', {voltage: 90}, {kind: 'drift', factor: 2}), R('r1'), GND()],
    ['v1:p>r1:a', 'r1:b>gnd:gnd', 'v1:n>gnd:gnd']));
solve('source-open', 'An open source leaves the circuit without a driver', dc('SrcOpen',
    [D('v1', 'VOLTAGE_SOURCE', {voltage: 10}, {kind: 'open'}), R('r1'), GND()],
    ['v1:p>r1:a', 'r1:b>gnd:gnd', 'v1:n>gnd:gnd']));
solve('led-open', 'An open LED does not light and carries no current', dc('Led',
    [V('v1', 5), R('r1', 330), D('d1', 'LED', {}, {kind: 'open'}), GND()],
    ['v1:p>r1:a', 'r1:b>d1:a', 'd1:k>gnd:gnd', 'v1:n>gnd:gnd']));
solve('diode-short', 'A shorted diode passes the current in both directions: the series resistor carries it all', dc('Ds',
    [V('v1', 5), R('r1', 330), D('d1', 'DIODE', {}, {kind: 'short'}), GND()],
    ['v1:p>r1:a', 'r1:b>d1:a', 'd1:k>gnd:gnd', 'v1:n>gnd:gnd']));
const bjt = (fault) => dc('Q', [V('vcc', 12), R('rb', 100000), R('rc', 1000), D('q1', 'NPN', {}, fault), GND()],
    ['vcc:p>rb:a', 'rb:b>q1:b', 'vcc:p>rc:a', 'rc:b>q1:c', 'q1:e>gnd:gnd', 'vcc:n>gnd:gnd']);
solve('bjt-healthy', 'BC547 with a 100 k base resistor is in the active region', bjt());
solve('bjt-base-open', 'The base pin of the transistor is open: cutoff and the collector rises to the supply',
    bjt({kind: 'open', pin: 'b'}));
solve('bjt-ce-short', 'Collector and emitter shorted: the collector voltage is zero', bjt({kind: 'short', pin: 'c', pin2: 'e'}));
solve('pot-wiper-open', 'The wiper of a potentiometer divider is open: the divider output is undefined and the load sees nothing', dc(
    'Pot', [V('v1'), D('rv1', 'POTENTIOMETER', {resistance: 10000, position: 0.5}, {kind: 'open', pin: 'w'}), R('r1'), GND()],
    ['v1:p>rv1:a', 'rv1:b>gnd:gnd', 'rv1:w>r1:a', 'r1:b>gnd:gnd', 'v1:n>gnd:gnd']));
const inverting = (rin, rf, amp) => dc('Inv', [V('v1', 1), R('rin', 1000, rin), R('rf', 10000, rf), D('u1', 'OPAMP', {}, amp),
    VM('vm1'), GND()],
['v1:p>rin:a', 'rin:b>u1:inn', 'rf:a>u1:inn', 'rf:b>u1:out', 'u1:inp>gnd:gnd', 'v1:n>gnd:gnd', 'vm1:p>u1:out', 'vm1:n>gnd:gnd']);
solve('opamp-healthy', 'Inverting amplifier with gain -10: 1 V in, -10 V out', inverting());
solve('opamp-rf-open', 'The feedback resistor is open: the amplifier has no feedback and the output saturates',
    inverting(undefined, {kind: 'open'}));
solve('opamp-rf-drift', 'The feedback resistor drifts to 20 k: the gain doubles and the output saturates at the rail',
    inverting(undefined, {kind: 'drift', factor: 2}));
solve('opamp-inn-open', 'The inverting input pin of the op-amp is open: no feedback, the output saturates',
    inverting(undefined, undefined, {kind: 'open', pin: 'inn'}));
solve('opamp-inputs-short', 'The two inputs are shorted: the virtual earth is forced and the output stays at zero',
    inverting(undefined, undefined, {kind: 'short', pin: 'inp', pin2: 'inn'}));
invalid('invalid-fault-opamp-pin', 'An op-amp has no pin a', dc('Bad', [D('u1', 'OPAMP', {}, {kind: 'open', pin: 'a'}), GND()], []),
    'bad_fault');
invalid('invalid-fault-on-ground', 'A ground cannot have a fault', dc('Bad', [{...GND(), fault: {kind: 'open'}}, V('v1')], []),
    'bad_fault');
invalid('invalid-short-source', 'A source cannot be shorted', dc('Bad', [D('v1', 'VOLTAGE_SOURCE', {}, {kind: 'short'}), GND()],
    []), 'bad_fault');
invalid('invalid-drift-switch', 'A switch has no value to drift', dc('Bad', [D('s1', 'SWITCH', {}, {kind: 'drift', factor: 2}),
    GND()], []), 'bad_fault');
invalid('invalid-drift-factor', 'A drift factor above 100 is rejected', dc('Bad', [R('r1', 1000, {kind: 'drift', factor: 500}),
    GND()], []), 'bad_fault');
invalid('invalid-fault-kind', 'Unknown kind of fault', dc('Bad', [R('r1', 1000, {kind: 'melt'}), GND()], []), 'bad_fault');
invalid('invalid-fault-pin', 'A resistor has no pin c', dc('Bad', [R('r1', 1000, {kind: 'open', pin: 'c'}), GND()], []),
    'bad_fault');
invalid('invalid-short-same-pin', 'A short needs two different pins', dc('Bad', [R('r1', 1000,
    {kind: 'short', pin: 'a', pin2: 'a'}), GND()], []), 'bad_fault');

fs.mkdirSync(OUT, {recursive: true});
for (const old of fs.readdirSync(OUT).filter((f) => f.endsWith('.json'))) {
    fs.unlinkSync(OUT + '/' + old);
}
for (const [f, data] of files) {
    fs.writeFileSync(OUT + '/' + f, JSON.stringify(data, null, 2) + '\n');
}
console.log(files.length + ' fault golden files');
