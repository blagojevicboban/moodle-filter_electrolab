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
 * Regenerates tests/fixtures/golden-instr/*.json (meters with range and class, capacitor charge and energy, LCR meter and
 * frequency counter):
 *   node --import ./tests/register.mjs tests/golden/build-instr-corpus.mjs tests/fixtures/golden-instr
 * tests/golden/instr.test.mjs checks the values; the PHP mirror must match these files within a relative tolerance of 1e-5.
 * Copy the directory to moodle-qtype_electrolab/tests/fixtures/golden-instr/ after changes.
 *
 * @module     filter_electrolab/tests/golden/build-instr-corpus
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import fs from 'node:fs';
import {runCase} from '../../amd/src/engine/dc.js';
import {runAcCase} from '../../amd/src/engine/ac.js';
import {runTranCase} from '../../amd/src/engine/tran.js';
import {getPreset} from '../../amd/src/ui/presets-lazy.js';

const OUT = process.argv[2];
const files = [];

const part = (id, type, props = {}) => ({id, type, label: id.toUpperCase(), props});
const V = (id, voltage) => part(id, 'VOLTAGE_SOURCE', {voltage});
const R = (id, resistance) => part(id, 'RESISTOR', {resistance});
const GND = {id: 'gnd', type: 'GROUND'};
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
    if (['point', 'lcr'].includes(run.type)) {
        testCase.expected = runAcCase(testCase);
    } else {
        testCase.expected = run.type === 'tran' ? runTranCase(testCase) : runCase(testCase);
    }
    files.push([String(files.length + 1).padStart(2, '0') + '-' + name + '.json', testCase]);
};

// An ideal source, a series resistor and a meter or part under test.
const loop = (parts, wires) => circuit([...parts, GND], wires);
const divider = (props) => loop([V('v1', 10), R('r1', 100000), R('r2', 100000), part('vm', 'VOLTMETER', props)],
    ['v1:p>r1:a', 'r1:b>r2:a', 'r2:b>v1:n', 'v1:n>gnd:gnd', 'r1:b>vm:p', 'vm:n>v1:n']);
const series = (props) => loop([V('v1', 5), part('am', 'AMMETER', props), R('r1', 100)],
    ['v1:p>am:p', 'am:n>r1:a', 'r1:b>v1:n', 'v1:n>gnd:gnd']);
add('voltmeter-ideal', 'An ideal voltmeter with a range and a class', divider({range: 10, 'class': 1.5}));
add('voltmeter-loading', 'A voltmeter of 200 kOhm loads the divider', divider({display: 1, range: 10, 'class': 1.5, rv: 200000}));
add('voltmeter-over', 'A reading above the range', divider({range: 3, 'class': 0.5}));
add('voltmeter-zero', 'No relative error for a zero reading', loop([part('vm', 'VOLTMETER', {range: 10}), R('r1', 100)],
    ['vm:p>r1:a', 'r1:b>vm:n', 'vm:n>gnd:gnd']));
add('ammeter-ri', 'An ammeter with an internal resistance', series({range: 0.1, 'class': 2.5, ri: 5}));
add('ammeter-ideal', 'An ammeter without a range has no accuracy', series({}));
add('invalid-class', 'The class is limited', divider({range: 10, 'class': 10}), {type: 'validate'});
add('invalid-display', 'The display is digital or analog', divider({display: 2}), {type: 'validate'});
add('meters-ac', 'Meter resistances in a phasor analysis', loop([part('w1', 'WAVE_SOURCE', {shape: 0, amplitude: 10,
    offset: 0, frequency: 1000, phase: 0}), part('am', 'AMMETER', {ri: 50}), R('r1', 1000),
    part('vm', 'VOLTMETER', {rv: 2000})], ['w1:p>am:p', 'am:n>r1:a', 'r1:b>w1:n', 'w1:n>gnd:gnd', 'r1:a>vm:p', 'vm:n>w1:n']),
    {type: 'point', frequency: 1000});
const stored = {type: 'solve', stored: 1};
add('cap-parallel-dc', 'Charge and energy of two capacitors after charging', getPreset('cap_parallel'), stored);
add('cap-series-tran', 'Capacitors in series charged through a resistor', getPreset('cap_series'),
    {type: 'tran', tstop: 0.05, dt: 0.0001, method: 'be', ic: 'zero', at: [0.0012, 0.006, 0.05]});
add('cap-mixed-tran', 'Mixed connection of capacitors', getPreset('cap_mixed'),
    {type: 'tran', tstop: 0.05, dt: 0.0001, method: 'be', ic: 'zero', at: [0.05]});
const lcrRun = (id = 'lcr1') => ({type: 'lcr', id});
const probe = (parts, wires, f = 1000) => circuit([part('lcr1', 'LCR_METER', {f}), ...parts, GND],
    [...wires, 'lcr1:n>gnd:gnd']);
add('lcr-capacitor', 'LCR meter on a capacitor', probe([part('c1', 'CAPACITOR', {capacitance: 1e-6})],
    ['lcr1:p>c1:a', 'c1:b>lcr1:n']), lcrRun());
add('lcr-picofarad', 'LCR meter on a capacitor of 22 pF', probe([part('c1', 'CAPACITOR', {capacitance: 22e-12})],
    ['lcr1:p>c1:a', 'c1:b>lcr1:n']), lcrRun());
add('lcr-coil', 'LCR meter on a coil with a series resistance', probe([part('l1', 'INDUCTOR', {inductance: 0.01}),
    R('r1', 10)], ['lcr1:p>r1:a', 'r1:b>l1:a', 'l1:b>lcr1:n']), lcrRun());
add('lcr-resistor', 'LCR meter on a resistor', probe([R('r1', 4700)], ['lcr1:p>r1:a', 'r1:b>lcr1:n']), lcrRun());
add('lcr-mixed', 'LCR meter on a mixed connection of capacitors', getPreset('lcr_mixed'), lcrRun());
add('lcr-source-off', 'Sources are switched off for the measurement', probe([V('v1', 12), R('r1', 1000), R('r2', 1000)],
    ['lcr1:p>r1:a', 'r1:b>v1:p', 'v1:n>lcr1:n', 'lcr1:p>r2:a', 'r2:b>lcr1:n']), lcrRun());
add('lcr-open', 'LCR meter with nothing connected', probe([R('r1', 100)], ['r1:a>r1:b']), lcrRun());
add('lcr-nonlinear', 'No LCR reading next to a logic gate', probe([R('r1', 100), part('u1', 'LOGIC_GATE')],
    ['lcr1:p>r1:a', 'r1:b>lcr1:n']), lcrRun());
add('lcr-unknown', 'The id has to name an LCR meter', getPreset('lcr_mixed'), lcrRun('c1'));
add('lcr-solve', 'An LCR meter draws no current at DC', getPreset('lcr_mixed'));
add('counter', 'Frequency counter on a 500 Hz sine', getPreset('freq_counter'),
    {type: 'tran', tstop: 0.2, dt: 0.0001, method: 'trap', ic: 'zero', at: [0.2]});
add('counter-short', 'A run shorter than the gate time gives no frequency', getPreset('freq_counter'),
    {type: 'tran', tstop: 0.05, dt: 0.0001, method: 'trap', ic: 'zero', at: [0.05]});
add('preset-analog', 'Preset analog_loading', getPreset('analog_loading'));

fs.mkdirSync(OUT, {recursive: true});
for (const old of fs.readdirSync(OUT).filter((f) => f.endsWith('.json'))) {
    fs.unlinkSync(OUT + '/' + old);
}
for (const [f, data] of files) {
    fs.writeFileSync(OUT + '/' + f, JSON.stringify(data, null, 2) + '\n');
}
console.log(files.length + ' instrument golden files');
