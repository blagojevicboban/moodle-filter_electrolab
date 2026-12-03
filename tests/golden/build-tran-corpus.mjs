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
 * Regenerates tests/fixtures/golden-tran/*.json from the JS engine:
 *   node --import ./tests/register.mjs tests/golden/build-tran-corpus.mjs tests/fixtures/golden-tran
 * The expected values are the engine output; tests/golden/tran.test.mjs checks the engine against closed-form solutions,
 * and the PHP mirror must match these files within an absolute tolerance of 1e-9 plus 1e-5 relative.
 * Copy the directory to moodle-qtype_electrolab/tests/fixtures/golden-tran/ after changes.
 *
 * @module     filter_electrolab/tests/golden/build-tran-corpus
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import fs from 'node:fs';
import {runTranCase} from '../../amd/src/engine/tran.js';

const OUT = process.argv[2];
let counter = 0;
const files = [];

const V = (id, voltage = 5) => ({id, type: 'VOLTAGE_SOURCE', label: id.toUpperCase(), props: {voltage}});
const W = (id, props) => ({id, type: 'WAVE_SOURCE', label: id.toUpperCase(), props});
const R = (id, resistance = 1000) => ({id, type: 'RESISTOR', label: id.toUpperCase(), props: {resistance}});
const C = (id, capacitance, props = {}) => ({id, type: 'CAPACITOR', label: id.toUpperCase(), props: {capacitance, ...props}});
const L = (id, inductance, props = {}) => ({id, type: 'INDUCTOR', label: id.toUpperCase(), props: {inductance, ...props}});
const S = (id, props) => ({id, type: 'SWITCH_TIMED', label: id.toUpperCase(), props});
const D = (id, type = 'DIODE', props = {}) => ({id, type, label: id.toUpperCase(), props});
const GND = (id = 'gnd') => ({id, type: 'GROUND'});

const circuit = (title, nodes, wires) => ({
    schema: 'electrolab-v1',
    meta: {title},
    nodes,
    wires: wires.map((s, i) => {
        const [from, to] = s.split('>');
        return {id: 'w' + (i + 1), from, to};
    }),
});

const tran = (name, description, c, run) => {
    counter++;
    const testCase = {name, description, circuit: c, run: {type: 'tran', ...run}};
    testCase.expected = runTranCase(testCase);
    files.push([String(counter).padStart(2, '0') + '-' + name + '.json', testCase]);
};

const invalid = (name, description, c, run, error) => {
    counter++;
    files.push([String(counter).padStart(2, '0') + '-' + name + '.json',
        {name, description, circuit: c, run: {type: 'validate', ...run}, expected: {valid: false, error}}]);
};

const rc = (src) => circuit('RC', [src, R('r1', 1000), C('c1', 1e-6), GND()],
    ['v1:p>r1:a', 'r1:b>c1:a', 'c1:b>gnd:gnd', 'v1:n>gnd:gnd']);
const rl = circuit('RL', [V('v1', 5), R('r1', 100), L('l1', 0.1), GND()],
    ['v1:p>r1:a', 'r1:b>l1:a', 'l1:b>gnd:gnd', 'v1:n>gnd:gnd']);
const rlc = (r) => circuit('RLC', [V('v1', 5), R('r1', r), L('l1', 0.01), C('c1', 1e-5), GND()],
    ['v1:p>r1:a', 'r1:b>l1:a', 'l1:b>c1:a', 'c1:b>gnd:gnd', 'v1:n>gnd:gnd']);

tran('rc-charge-be', 'RC charge with backward Euler: tau 1 ms', rc(V('v1', 5)),
    {tstop: 0.005, dt: 1e-5, method: 'be', ic: 'zero', at: [0, 0.0005, 0.001, 0.002, 0.005]});
tran('rc-charge-trap', 'RC charge with the trapezoidal rule', rc(V('v1', 5)),
    {tstop: 0.005, dt: 1e-5, method: 'trap', ic: 'zero', at: [0, 0.0005, 0.001, 0.002, 0.005]});
tran('rc-discharge', 'A capacitor charged to 5 V discharges through 1 kOhm', circuit('RCd',
    [R('r1', 1000), C('c1', 1e-6, {v0: 5}), GND()], ['r1:a>c1:a', 'c1:b>gnd:gnd', 'r1:b>gnd:gnd']),
{tstop: 0.004, dt: 1e-5, method: 'trap', ic: 'explicit', at: [0, 0.001, 0.002, 0.004]});
tran('rc-dc-start', 'Starting from the DC operating point the capacitor is already charged', rc(V('v1', 5)),
    {tstop: 0.002, dt: 1e-5, method: 'be', ic: 'dc', at: [0, 0.001, 0.002]});
tran('rl-rise', 'RL current rise: tau 1 ms, final current 50 mA', rl,
    {tstop: 0.005, dt: 1e-5, method: 'trap', ic: 'zero', at: [0, 0.001, 0.002, 0.005]});
tran('rl-dc-start', 'An inductor is a short in the DC operating point', rl,
    {tstop: 0.002, dt: 1e-5, method: 'be', ic: 'dc', at: [0, 0.001, 0.002]});
tran('rlc-underdamped', 'Series RLC with R = 10 Ohm rings at about 500 Hz', rlc(10),
    {tstop: 0.005, dt: 1e-6, method: 'trap', ic: 'zero', at: [0.0003, 0.001, 0.002, 0.004]});
tran('rlc-overdamped', 'Series RLC with R = 200 Ohm does not ring', rlc(200),
    {tstop: 0.005, dt: 1e-6, method: 'trap', ic: 'zero', at: [0.0003, 0.001, 0.002, 0.004]});
tran('rc-square', 'RC low pass driven by a 500 Hz square wave', rc(W('v1', {shape: 1, amplitude: 5, frequency: 500})),
    {tstop: 0.006, dt: 1e-5, method: 'be', ic: 'zero', at: [0.0005, 0.001, 0.0015, 0.003, 0.006]});
tran('rc-sine', 'RC low pass driven by a 159 Hz sine wave', rc(W('v1', {shape: 0, amplitude: 5, frequency: 159.155})),
    {tstop: 0.02, dt: 2e-5, method: 'trap', ic: 'zero', at: [0.002, 0.005, 0.01, 0.02]});
tran('wave-triangle', 'A triangle wave across a resistor', circuit('Tri',
    [W('v1', {shape: 2, amplitude: 4, offset: 1, frequency: 100}), R('r1', 500), GND()],
    ['v1:p>r1:a', 'r1:b>gnd:gnd', 'v1:n>gnd:gnd']),
{tstop: 0.02, dt: 1e-4, method: 'be', ic: 'zero', at: [0, 0.0025, 0.005, 0.0075, 0.01, 0.0125]});
tran('wave-pulse', 'A 25 percent duty pulse across a resistor', circuit('Pls',
    [W('v1', {shape: 3, amplitude: 3, frequency: 200, duty: 0.25}), R('r1', 300), GND()],
    ['v1:p>r1:a', 'r1:b>gnd:gnd', 'v1:n>gnd:gnd']),
{tstop: 0.01, dt: 5e-5, method: 'be', ic: 'zero', at: [0, 0.001, 0.0015, 0.004, 0.0055]});
tran('timed-switch', 'A switch that closes at 1 ms and opens at 3 ms', circuit('Sw',
    [V('v1', 5), S('s1', {closed: 0, t1: 0.001, t2: 0.003}), R('r1', 1000), GND()],
    ['v1:p>s1:a', 's1:b>r1:a', 'r1:b>gnd:gnd', 'v1:n>gnd:gnd']),
{tstop: 0.005, dt: 1e-4, method: 'be', ic: 'dc', at: [0, 0.0009, 0.001, 0.002, 0.003, 0.004]});
tran('switched-rc', 'A capacitor charged through a switch that closes at 1 ms', circuit('SwRC',
    [V('v1', 9), S('s1', {closed: 0, t1: 0.001, t2: -1}), R('r1', 2000), C('c1', 1e-6), GND()],
    ['v1:p>s1:a', 's1:b>r1:a', 'r1:b>c1:a', 'c1:b>gnd:gnd', 'v1:n>gnd:gnd']),
{tstop: 0.008, dt: 2e-5, method: 'trap', ic: 'zero', at: [0.0005, 0.001, 0.003, 0.005, 0.008]});
tran('half-wave-rectifier', 'Half-wave rectifier with a smoothing capacitor', circuit('Hw',
    [W('v1', {shape: 0, amplitude: 10, frequency: 50}), D('d1'), C('c1', 1e-4), R('r1', 1000), GND()],
    ['v1:p>d1:a', 'd1:k>c1:a', 'd1:k>r1:a', 'c1:b>gnd:gnd', 'r1:b>gnd:gnd', 'v1:n>gnd:gnd']),
{tstop: 0.06, dt: 5e-5, method: 'be', ic: 'zero', at: [0.005, 0.01, 0.02, 0.03, 0.04, 0.06]});
tran('bridge-rectifier', 'Full-wave bridge rectifier with a filter capacitor', circuit('Br',
    [W('v1', {shape: 0, amplitude: 12, frequency: 50}), D('d1'), D('d2'), D('d3'), D('d4'), C('c1', 2e-4), R('r1', 470),
        GND()],
    ['v1:p>d1:a', 'd1:k>c1:a', 'v1:n>d2:a', 'd2:k>c1:a', 'gnd:gnd>d3:a', 'd3:k>v1:p', 'gnd:gnd>d4:a', 'd4:k>v1:n',
        'c1:a>r1:a', 'c1:b>gnd:gnd', 'r1:b>gnd:gnd']),
{tstop: 0.04, dt: 5e-5, method: 'be', ic: 'zero', at: [0.0025, 0.005, 0.0125, 0.02, 0.03, 0.04]});
tran('flyback-diode', 'An inductive load: the current decays through a flyback diode when the switch opens', circuit('Fb',
    [V('v1', 12), S('s1', {closed: 1, t1: 0.002, t2: -1}), R('r1', 40), L('l1', 0.05), D('d1'), GND()],
    ['v1:p>s1:a', 's1:b>r1:a', 'r1:b>l1:a', 'l1:b>gnd:gnd', 'l1:b>d1:a', 'd1:k>r1:a', 'v1:n>gnd:gnd']),
{tstop: 0.008, dt: 2e-5, method: 'trap', ic: 'dc', at: [0.001, 0.002, 0.0021, 0.003, 0.005, 0.008]});
tran('transistor-switch', 'An NPN transistor driven by a pulse switches a relay coil with a flyback diode', circuit('Qs',
    [V('v1', 12), W('vin', {shape: 3, amplitude: 5, frequency: 200, duty: 0.5}), R('rb', 4700), D('q1', 'NPN'),
        R('rc', 200), L('l1', 0.02), D('d1'), GND()],
    ['v1:p>l1:a', 'l1:b>rc:a', 'rc:b>q1:c', 'v1:p>d1:k', 'q1:c>d1:a', 'q1:e>gnd:gnd', 'vin:p>rb:a', 'rb:b>q1:b',
        'vin:n>gnd:gnd', 'v1:n>gnd:gnd']),
{tstop: 0.01, dt: 2e-5, method: 'be', ic: 'zero', at: [0.0005, 0.002, 0.0025, 0.003, 0.0075, 0.01]});

invalid('invalid-tstop', 'A stop time of zero is rejected', rc(V('v1', 5)), {tstop: 0, dt: 1e-5, method: 'be', ic: 'zero'}, 'bad_tran');
invalid('invalid-method', 'An unknown method is rejected', rc(V('v1', 5)), {tstop: 0.001, dt: 1e-5, method: 'gear', ic: 'zero'}, 'bad_tran');
invalid('invalid-steps', 'More than 20000 steps are rejected', rc(V('v1', 5)), {tstop: 1, dt: 1e-5, method: 'be', ic: 'zero'}, 'too_many_steps');
invalid('invalid-capacitance', 'A capacitance above 1 F is rejected', circuit('Bad', [C('c1', 5), GND()], []),
    {tstop: 0.001, dt: 1e-5, method: 'be', ic: 'zero'}, 'bad_prop');
invalid('invalid-wave-shape', 'A wave shape 7 is rejected', circuit('Bad', [W('v1', {shape: 7}), GND()], []),
    {tstop: 0.001, dt: 1e-5, method: 'be', ic: 'zero'}, 'bad_prop');

tran('three-phase-star', 'A 400 V three-phase source on a balanced 100 Ohm star load: phase a peaks at 326.6 V after a quarter period and the three currents sum to zero',
    circuit('Three-phase', [{id: 's', type: 'THREE_PHASE_SOURCE', label: 'S', props: {}},
        {id: 'l', type: 'THREE_PHASE_LOAD', label: 'L', props: {inductance: 0.05}}, GND()],
    ['s:a>l:a', 's:b>l:b', 's:c>l:c', 's:n>gnd:gnd']),
    {tstop: 0.04, dt: 1e-4, method: 'trap', ic: 'zero', at: [0.005, 0.01, 0.02, 0.04]});


// Operational amplifier (phase D).
const oa = (id, props = {}) => ({id, type: 'OPAMP', label: id.toUpperCase(), props});
tran('opamp-integrator', 'Integrator with 10k and 100 nF fed with 1 V: the output ramps down by 1000 V/s until it reaches the rail',
    circuit('Integrator', [{id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', props: {voltage: 1}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', props: {resistance: 10000}},
        {id: 'c1', type: 'CAPACITOR', label: 'C1', props: {capacitance: 1e-7}}, oa('u1'), GND()],
    ['v1:p>r1:a', 'r1:b>u1:inn', 'c1:a>u1:inn', 'c1:b>u1:out', 'u1:inp>gnd:gnd', 'v1:n>gnd:gnd']),
    {tstop: 0.02, dt: 1e-5, method: 'be', ic: 'zero', at: [0.002, 0.005, 0.01, 0.015, 0.02]});
tran('opamp-schmitt', 'Inverting Schmitt trigger with thresholds of plus and minus 6 V on a 10 V sine: the output flips at the thresholds',
    circuit('Schmitt', [{id: 'v1', type: 'WAVE_SOURCE', label: 'V1', props: {shape: 0, amplitude: 10, frequency: 100}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', props: {resistance: 1000}},
        {id: 'r2', type: 'RESISTOR', label: 'R2', props: {resistance: 1000}}, oa('u1'), GND()],
    ['v1:p>u1:inn', 'v1:n>gnd:gnd', 'u1:out>r2:a', 'r2:b>u1:inp', 'u1:inp>r1:a', 'r1:b>gnd:gnd']),
    {tstop: 0.02, dt: 1e-4, method: 'be', ic: 'zero', at: [0.0005, 0.002, 0.004, 0.0065, 0.009, 0.0125, 0.0175]});
tran('opamp-follower-slew', 'A follower with a gain-bandwidth product of 10 kHz follows a step with a time constant of 15.9 us',
    circuit('Follower', [{id: 'v1', type: 'WAVE_SOURCE', label: 'V1', props: {shape: 3, amplitude: 1, frequency: 1000, duty: 0.5, phase: -180}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', props: {resistance: 1000}}, oa('u1', {gbw: 10000}), GND()],
    ['v1:p>u1:inp', 'v1:n>gnd:gnd', 'u1:inn>u1:out', 'u1:out>r1:a', 'r1:b>gnd:gnd']),
    {tstop: 0.0012, dt: 2e-6, method: 'be', ic: 'zero', at: [0.0005, 0.000516, 0.00053, 0.00055, 0.0008]});
tran('opamp-ideal-follower', 'An ideal op-amp follows the same step without delay',
    circuit('Follower', [{id: 'v1', type: 'WAVE_SOURCE', label: 'V1', props: {shape: 3, amplitude: 1, frequency: 1000, duty: 0.5, phase: -180}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', props: {resistance: 1000}}, oa('u1', {ideal: 1}), GND()],
    ['v1:p>u1:inp', 'v1:n>gnd:gnd', 'u1:inn>u1:out', 'u1:out>r1:a', 'r1:b>gnd:gnd']),
    {tstop: 0.0012, dt: 2e-6, method: 'be', ic: 'zero', at: [0.0005, 0.000516, 0.00055, 0.0008]});


fs.mkdirSync(OUT, {recursive: true});
for (const old of fs.readdirSync(OUT).filter((f) => f.endsWith('.json'))) {
    fs.unlinkSync(OUT + '/' + old);
}
for (const [f, data] of files) {
    fs.writeFileSync(OUT + '/' + f, JSON.stringify(data, null, 2) + '\n');
}
console.log(files.length + ' transient golden files');
