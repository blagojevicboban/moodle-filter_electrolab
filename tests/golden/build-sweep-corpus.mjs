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
 * Regenerates tests/fixtures/golden-sweep/*.json (DC sweep) from the JS engine:
 *   node --import ./tests/register.mjs tests/golden/build-sweep-corpus.mjs tests/fixtures/golden-sweep
 * tests/golden/sweep.test.mjs checks the values against hand calculations; the PHP mirror must match these files within a
 * relative tolerance of 1e-5. Copy the directory to moodle-qtype_electrolab/tests/fixtures/golden-sweep/ after changes.
 *
 * @module     filter_electrolab/tests/golden/build-sweep-corpus
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import fs from 'node:fs';
import {runSweepCase} from '../../amd/src/engine/dcsweep.js';
import {getPreset} from '../../amd/src/ui/presets-lazy.js';

const OUT = process.argv[2];
const files = [];

const part = (id, type, props = {}) => ({id, type, label: id.toUpperCase(), props});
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
    testCase.expected = runSweepCase(testCase);
    files.push([String(files.length + 1).padStart(2, '0') + '-' + name + '.json', testCase]);
};
const loop = (source, load) => circuit([source, load, GND()],
    [source.id + ':p>' + load.id + ':a', load.id + ':b>' + source.id + ':n', source.id + ':n>gnd:gnd']);

const range = (source, start, stop, step, points, signals, param) => ({source, start, stop, step, ...(param ? {param} : {}),
    points, signals});
add('resistor', 'Current and power of a resistor against the source voltage', loop(V('v1', 5), R('r1', 100)),
    range('v1', 0, 10, 1, [0, 5, 10], ['x', 'i:r1', 'p:r1', 'v:r1']));
add('descending', 'A negative step runs the sweep downwards', loop(V('v1', 5), R('r1', 100)),
    range('v1', 10, 0, -2.5, [0, 1, 4], ['i:r1']));
add('uneven-step', 'The last value is not passed when the step does not divide the range', loop(V('v1', 5), R('r1', 100)),
    range('v1', 0, 1, 0.3, [0, 3], ['v:r1']));
add('potentiometer', 'A potentiometer as divider', circuit([V('v1', 10), part('rv', 'POTENTIOMETER', {resistance: 1000}),
    R('rl', 1000), GND()], ['v1:p>rv:a', 'rv:b>gnd:gnd', 'rv:w>rl:a', 'rl:b>gnd:gnd', 'v1:n>gnd:gnd']),
range('rv', 0, 1, 0.25, [0, 1, 2, 3, 4], ['v:rl', 'n:rv:w']));
add('current-source', 'Voltage against the current of a source', circuit([part('i1', 'CURRENT_SOURCE', {current: 0.001}),
    R('r1', 4700), GND()], ['i1:p>r1:a', 'r1:b>gnd:gnd', 'i1:n>gnd:gnd']),
range('i1', 0, 0.002, 0.0005, [0, 2, 4], ['v:r1']));
add('battery', 'A real battery loaded by a resistor', loop(part('b1', 'BATTERY', {emf: 9, rint: 2}), R('r1', 16)),
    range('b1', 0, 9, 4.5, [0, 1, 2], ['v:r1', 'i:r1']));
add('family', 'Two sources: a family of straight lines', circuit([V('v1', 1), V('v2', 1), R('r1', 1000), R('r2', 1000),
    R('r3', 1000), GND()], ['v1:p>r1:a', 'v2:p>r2:a', 'r1:b>r3:a', 'r2:b>r3:a', 'r3:b>gnd:gnd', 'v1:n>gnd:gnd',
    'v2:n>gnd:gnd']), range('v1', 0, 6, 3, [0, 1, 2], ['v:r3', 'i:r1'], {id: 'v2', values: [0, 3, 6]}));
const preset = (id, points, signals) => {
    const c = getPreset(id);
    const s = c.meta.dcsweep;
    delete c.meta.dcsweep;
    add(id.replace(/_/g, '-'), 'Preset ' + id, c, range(s.source, s.start, s.stop, s.step, points, signals, s.param));
};
preset('char_diode', [0, 10, 20, 60, 100], ['v:d1', 'i:d1']);
preset('char_zener', [0, 40, 60, 100, 150], ['n:z1:k', 'i:r1']);
preset('char_bjt_input', [0, 20, 40, 70, 100], ['semi:q1:vbe', 'semi:q1:ib']);
preset('char_bjt_output', [0, 1, 3, 50, 100], ['semi:q1:vce', 'semi:q1:ic']);
preset('char_mosfet', [0, 10, 20, 50, 100], ['semi:m1:vds', 'semi:m1:id']);
preset('char_ce_transfer', [0, 14, 30, 60, 100], ['n:q1:c', 'semi:q1:ib']);
preset('opamp_transfer', [0, 20, 40, 50, 60, 100], ['n:rv:w', 'n:u1:out']);
add('fuse-stays-blown', 'A fuse blown on the way up stays blown on the way down', circuit([V('v1', 1),
    part('f1', 'FUSE', {ratedCurrent: 0.5}), R('r1', 10), GND()], ['v1:p>f1:a', 'f1:b>r1:a', 'r1:b>v1:n', 'v1:n>gnd:gnd']),
range('v1', 0, 10, 1, [0, 4, 6, 10], ['i:r1']));
// The thresholds are 9 V on the way up and 3 V on the way down.
const schmitt = () => circuit([V('v1', 0), V('vr', 8), part('u1', 'OPAMP', {}), R('r1', 30000), R('r2', 10000), GND()],
    ['v1:p>u1:inn', 'v1:n>gnd:gnd', 'vr:p>r2:a', 'vr:n>gnd:gnd', 'u1:out>r1:a', 'r1:b>u1:inp', 'r2:b>u1:inp']);
add('comparator-rising', 'A comparator with positive feedback, input rising', schmitt(),
    range('v1', 0, 10, 1, [0, 3, 5, 8, 10], ['n:u1:out']));
add('comparator-falling', 'The same comparator, input falling: at 5 V the output differs', schmitt(),
    range('v1', 10, 0, -1, [0, 3, 5, 8, 10], ['n:u1:out']));
add('wrong-direction', 'The step must lead to the last value', loop(V('v1', 5), R('r1', 100)),
    range('v1', 0, 10, -1, [0], ['i:r1']));
add('too-many-points', 'The number of points is limited', loop(V('v1', 5), R('r1', 100)),
    range('v1', 0, 100, 0.01, [0], ['i:r1']));
add('not-sweepable', 'A resistor cannot be swept', loop(V('v1', 5), R('r1', 100)), range('r1', 1, 2, 1, [0], ['i:r1']));
add('same-parameter', 'The second parameter is another part', loop(V('v1', 5), R('r1', 100)),
    range('v1', 0, 1, 1, [0], ['i:r1'], {id: 'v1', values: [1]}));
add('no-ground', 'A sweep needs a ground', circuit([V('v1', 5), R('r1', 100)], ['v1:p>r1:a', 'r1:b>v1:n']),
    range('v1', 0, 1, 1, [0], ['i:r1']));
add('short-circuit', 'An ammeter across the source stops the sweep', circuit([V('v1', 5), part('am', 'AMMETER'), GND()],
    ['v1:p>am:p', 'am:n>v1:n', 'v1:n>gnd:gnd']), range('v1', 1, 2, 1, [0], ['i:am']));

fs.mkdirSync(OUT, {recursive: true});
for (const old of fs.readdirSync(OUT).filter((f) => f.endsWith('.json'))) {
    fs.unlinkSync(OUT + '/' + old);
}
for (const [f, data] of files) {
    fs.writeFileSync(OUT + '/' + f, JSON.stringify(data, null, 2) + '\n');
}
console.log(files.length + ' sweep golden files');
