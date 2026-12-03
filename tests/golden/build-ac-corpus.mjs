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
 * Regenerates tests/fixtures/golden-ac/*.json from the JS engine:
 *   node --import ./tests/register.mjs tests/golden/build-ac-corpus.mjs tests/fixtures/golden-ac
 * The expected values are the engine output; tests/golden/tran.test.mjs checks the engine against closed-form solutions,
 * and the PHP mirror must match these files within an absolute tolerance of 1e-9 plus 1e-5 relative.
 * Copy the directory to moodle-qtype_electrolab/tests/fixtures/golden-ac/ after changes.
 *
 * @module     filter_electrolab/tests/golden/build-ac-corpus
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import fs from 'node:fs';
import {runAcCase} from '../../amd/src/engine/ac.js';

const OUT = process.argv[2];
let counter = 0;
const files = [];

const V = (id, amplitude = 1, props = {}) => ({id, type: 'WAVE_SOURCE', label: id.toUpperCase(), props: {amplitude, ...props}});
const R = (id, resistance = 1000) => ({id, type: 'RESISTOR', label: id.toUpperCase(), props: {resistance}});
const C = (id, capacitance) => ({id, type: 'CAPACITOR', label: id.toUpperCase(), props: {capacitance}});
const L = (id, inductance) => ({id, type: 'INDUCTOR', label: id.toUpperCase(), props: {inductance}});
const T = (id, props) => ({id, type: 'TRANSFORMER', label: id.toUpperCase(), props});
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

const ac = (name, description, c, run) => {
    counter++;
    const testCase = {name, description, circuit: c, run: {type: 'point', ...run}};
    testCase.expected = runAcCase(testCase);
    files.push([String(counter).padStart(2, '0') + '-' + name + '.json', testCase]);
};

const sweep = (name, description, c, run) => {
    counter++;
    const testCase = {name, description, circuit: c, run: {type: 'sweep', ...run}};
    testCase.expected = runAcCase(testCase);
    files.push([String(counter).padStart(2, '0') + '-' + name + '.json', testCase]);
};

const invalid = (name, description, c, run, error) => {
    counter++;
    files.push([String(counter).padStart(2, '0') + '-' + name + '.json',
        {name, description, circuit: c, run: {type: 'validate', ...run}, expected: {valid: false, error}}]);
};

const rcLow = circuit('RC low-pass', [V('v1', 1), R('r1', 1000), C('c1', 1e-7), GND()],
    ['v1:p>r1:a', 'r1:b>c1:a', 'c1:b>gnd:gnd', 'v1:n>gnd:gnd']);
const crHigh = circuit('CR high-pass', [V('v1', 1), C('c1', 1e-7), R('r1', 1000), GND()],
    ['v1:p>c1:a', 'c1:b>r1:a', 'r1:b>gnd:gnd', 'v1:n>gnd:gnd']);
const rlcSeries = circuit('Series RLC', [V('v1', 10), R('r1', 10), L('l1', 0.01), C('c1', 1e-6), GND()],
    ['v1:p>r1:a', 'r1:b>l1:a', 'l1:b>c1:a', 'c1:b>gnd:gnd', 'v1:n>gnd:gnd']);
const rlcBand = circuit('Band-pass RLC', [V('v1', 1), R('r1', 100), L('l1', 0.01), C('c1', 1e-6), GND()],
    ['v1:p>l1:a', 'l1:b>c1:a', 'c1:b>r1:a', 'r1:b>gnd:gnd', 'v1:n>gnd:gnd']);
const xfmr = (props, load) => circuit('Transformer', [V('v1', 10), R('r1', 10), T('t1', props), R('rl', load), GND()],
    ['v1:p>r1:a', 'r1:b>t1:p1', 't1:p2>gnd:gnd', 't1:s1>rl:a', 'rl:b>t1:s2', 't1:s2>gnd:gnd', 'v1:n>gnd:gnd']);

ac('rc-at-cutoff', 'RC low-pass at its cutoff frequency 1591.55 Hz: gain 0.7071, phase -45 degrees', rcLow, {frequency: 1591.549431});
ac('rc-low-frequency', 'RC low-pass far below the cutoff passes the signal', rcLow, {frequency: 10});
ac('rc-high-frequency', 'RC low-pass far above the cutoff attenuates and lags by almost 90 degrees', rcLow, {frequency: 100000});
ac('cr-at-cutoff', 'CR high-pass at its cutoff: gain 0.7071, phase +45 degrees', crHigh, {frequency: 1591.549431});
ac('rlc-resonance', 'Series RLC at resonance 1591.55 Hz: the current is V / R and the reactances cancel', rlcSeries, {frequency: 1591.549431});
ac('rlc-below-resonance', 'Series RLC below resonance is capacitive: the current leads the voltage', rlcSeries, {frequency: 800});
ac('rlc-above-resonance', 'Series RLC above resonance is inductive: the current lags the voltage', rlcSeries, {frequency: 3000});
ac('source-phase', 'A source with a 30 degree phase and a resistor', circuit('Phase',
    [V('v1', 5, {phase: 30}), R('r1', 100), GND()], ['v1:p>r1:a', 'r1:b>gnd:gnd', 'v1:n>gnd:gnd']), {frequency: 50});
ac('inductive-load', 'A coil with series resistance (R 30 Ohm, L 0.1 H) at 50 Hz: Z = 30 + j31.4 Ohm, cos phi 0.69', circuit('Coil',
    [V('v1', 325, {frequency: 50}), R('r1', 30), L('l1', 0.1), GND()],
    ['v1:p>r1:a', 'r1:b>l1:a', 'l1:b>gnd:gnd', 'v1:n>gnd:gnd']), {frequency: 50});
ac('pf-correction', 'The same coil with a 100 uF capacitor in parallel: the power factor rises', circuit('Cos phi',
    [V('v1', 325, {frequency: 50}), R('r1', 30), L('l1', 0.1), C('c1', 1e-4), GND()],
    ['v1:p>r1:a', 'r1:b>l1:a', 'l1:b>gnd:gnd', 'v1:p>c1:a', 'c1:b>gnd:gnd', 'v1:n>gnd:gnd']), {frequency: 50});
ac('transformer-loaded', 'A loaded transformer, turns ratio 2 and coupling 0.99', xfmr({l1: 1, ratio: 2, k: 0.99}, 100), {frequency: 1000});
ac('transformer-ideal', 'An ideal transformer 2:1 loaded with 100 Ohm: the load voltage is half of the primary voltage',
    xfmr({l1: 1, ratio: 2, k: 0.99, ideal: 1}, 100), {frequency: 1000});
ac('transformer-unloaded', 'An unloaded transformer draws only the magnetising current', xfmr({l1: 0.5, ratio: 1, k: 0.95}, 1e7),
    {frequency: 50});
ac('wattmeter-ac', 'A wattmeter in an AC circuit reads the active power', circuit('Wm',
    [V('v1', 10), {id: 'w1', type: 'WATTMETER', label: 'W1'}, R('r1', 100), L('l1', 0.1), GND()],
    ['v1:p>w1:ip', 'w1:in>r1:a', 'r1:b>l1:a', 'l1:b>gnd:gnd', 'w1:vp>v1:p', 'w1:vn>gnd:gnd', 'v1:n>gnd:gnd']), {frequency: 100});

// Three-phase: a 400 V (line, RMS) source and loads at 50 Hz.
const SRC = (props = {}) => ({id: 's', type: 'THREE_PHASE_SOURCE', label: 'S', props});
const LOAD = (props = {}) => ({id: 'l', type: 'THREE_PHASE_LOAD', label: 'L', props});
const LINES = ['s:a>l:a', 's:b>l:b', 's:c>l:c', 's:n>gnd:gnd'];
const three = (title, source, load, extra = []) => circuit(title, [source, load, GND()], LINES.concat(extra));
ac('three-star-balanced', 'Balanced star load of 100 Ohm on a 400 V star source with the neutral wire: 2.309 A RMS per phase, no neutral current',
    three('Star', SRC(), LOAD(), ['s:n>l:n']), {frequency: 50});
ac('three-star-rl', 'Balanced star load R 100 Ohm and L 0.1 H without the neutral wire: cos phi 0.954, P = 3 I^2 R',
    three('Star RL', SRC(), LOAD({inductance: 0.1})), {frequency: 50});
ac('three-delta-load', 'The same load in delta: the phase voltage is the line voltage, the line current is sqrt 3 times the phase current, power is 3 times larger',
    three('Delta load', SRC(), LOAD({inductance: 0.1, delta: 1})), {frequency: 50});
ac('three-delta-source', 'A delta source (400 V line) on a star load: the same line voltages as the star source',
    three('Delta source', SRC({delta: 1}), LOAD({inductance: 0.1})), {frequency: 50});
ac('three-delta-delta', 'Delta source and delta load', three('Delta delta', SRC({delta: 1}), LOAD({capacitance: 0.0001, delta: 1})), {frequency: 50});
ac('three-sequence-acb', 'Negative sequence a-c-b: the line voltage Vab leads by -30 degrees', three('ACB', SRC({sequence: 1}), LOAD({inductance: 0.05}),
    ['s:n>l:n']), {frequency: 50});
ac('three-capacitive-load', 'A capacitive star load (R 100 Ohm, C 50 uF): the line current leads the phase voltage',
    three('Capacitive', SRC(), LOAD({capacitance: 0.00005})), {frequency: 50});
const unbalanced = (neutral) => circuit('Unbalanced star', [SRC(), R('ra', 50), R('rb', 100), R('rc', 200), GND()],
    ['s:a>ra:a', 's:b>rb:a', 's:c>rc:a', 'ra:b>rb:b', 'ra:b>rc:b', 's:n>gnd:gnd'].concat(neutral ? ['ra:b>s:n'] : []));
ac('three-unbalanced-neutral', 'Unbalanced resistors 50, 100 and 200 Ohm with the neutral wire: every phase has 230.9 V, the neutral carries the sum',
    unbalanced(true), {frequency: 50});
ac('three-unbalanced-no-neutral', 'The same unbalanced resistors without the neutral wire: the star point moves and the phase voltages differ',
    unbalanced(false), {frequency: 50});
ac('three-two-wattmeter', 'Two-wattmeter method on a balanced inductive load: W1 + W2 is the total active power',
    circuit('Aron', [SRC(), {id: 'w1', type: 'WATTMETER', label: 'W1'}, {id: 'w2', type: 'WATTMETER', label: 'W2'},
        LOAD({inductance: 0.1}), GND()],
    ['s:a>w1:ip', 'w1:in>l:a', 's:b>w2:ip', 'w2:in>l:b', 's:c>l:c', 'w1:vp>s:a', 'w1:vn>s:c', 'w2:vp>s:b', 'w2:vn>s:c', 's:n>gnd:gnd']),
    {frequency: 50});
invalid('invalid-three-delta', 'The connection flag of a load must be 0 or 1', circuit('Bad', [LOAD({delta: 2}), GND()], []),
    {frequency: 50}, 'bad_prop');
invalid('invalid-three-voltage', 'A line voltage of 5000 V is rejected', circuit('Bad', [SRC({vline: 5000}), GND()], []),
    {frequency: 50}, 'bad_prop');

sweep('sweep-rc-lowpass', 'RC low-pass sweep: -3 dB at 1591.55 Hz', rcLow,
    {fstart: 10, fstop: 1000000, perDecade: 20, out: 'v:c1', at: [10, 1000, 1591.55, 10000, 1000000]});
sweep('sweep-cr-highpass', 'CR high-pass sweep: -3 dB at 1591.55 Hz', crHigh,
    {fstart: 10, fstop: 1000000, perDecade: 20, out: 'v:r1', at: [10, 1000, 1591.55, 10000, 1000000]});
sweep('sweep-rlc-bandpass', 'Series RLC band-pass across the resistor: resonance 1591.55 Hz, bandwidth R / (2 pi L) = 1591.55 Hz', rlcBand,
    {fstart: 100, fstop: 100000, perDecade: 100, out: 'v:r1', at: [100, 1000, 1591.55, 3000, 100000]});
sweep('sweep-rlc-resonance-peak', 'Parallel capacitor of a series RLC: the capacitor voltage peaks near resonance', rlcSeries,
    {fstart: 100, fstop: 100000, perDecade: 100, out: 'v:c1', at: [100, 1000, 1591.55, 3000, 100000]});

sweep('sweep-three-phase', 'Frequency sweep of a three-phase series RLC load: the line current per phase voltage peaks at the resonance 50.3 Hz',
    three('Sweep', SRC(), LOAD({inductance: 0.1, capacitance: 0.0001})), {fstart: 10, fstop: 1000, perDecade: 20, out: 'i:l:a', at: [10, 50, 159, 1000]});
invalid('invalid-frequency', 'A frequency of zero is rejected', rcLow, {frequency: 0}, 'bad_ac');
invalid('invalid-sweep-order', 'A sweep must go up in frequency', rcLow, {type: 'sweep', fstart: 1000, fstop: 10, out: 'v:c1'}, 'bad_ac');
invalid('invalid-transformer-ratio', 'A turns ratio of 1000 is rejected', circuit('Bad', [T('t1', {ratio: 1000}), GND()], []),
    {frequency: 50}, 'bad_prop');

fs.mkdirSync(OUT, {recursive: true});
for (const old of fs.readdirSync(OUT).filter((f) => f.endsWith('.json'))) {
    fs.unlinkSync(OUT + '/' + old);
}
for (const [f, data] of files) {
    fs.writeFileSync(OUT + '/' + f, JSON.stringify(data, null, 2) + '\n');
}
console.log(files.length + ' AC golden files');
