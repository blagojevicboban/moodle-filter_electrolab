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
 * Regenerates tests/fixtures/golden-thy/*.json (thyristor, triac and diac):
 *   node --import ./tests/register.mjs tests/golden/build-thy-corpus.mjs tests/fixtures/golden-thy
 * tests/golden/thy.test.mjs checks the values against hand calculations; the PHP mirror must match these files within a
 * relative tolerance of 1e-5. Copy the directory to moodle-qtype_electrolab/tests/fixtures/golden-thy/ after changes.
 *
 * @module     filter_electrolab/tests/golden/build-thy-corpus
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
    if (run.type === 'point') {
        testCase.expected = runAcCase(testCase);
    } else {
        testCase.expected = run.type === 'tran' ? runTranCase(testCase) : runCase(testCase);
    }
    files.push([String(files.length + 1).padStart(2, '0') + '-' + name + '.json', testCase]);
};
// A source of either polarity from the net `top` to ground.
const supply = (id, top, negative) => (negative ? [id + ':n>' + top, id + ':p>gnd:gnd'] : [id + ':p>' + top, id + ':n>gnd:gnd']);

// SCR with a 120 ohm load, the gate fed from the supply through rg (null: gate open).
const scr = (props, volts, rg, {load = 120, negative = false, fault = null} = {}) => circuit(
    [V('v1', volts), R('rl', load), ...(rg === null ? [] : [R('rg', rg)]), part('t1', 'SCR', props, fault), GND()],
    [...supply('v1', 'rl:a', negative), 'rl:b>t1:a', 't1:k>gnd:gnd', ...(rg === null ? [] : ['rg:a>rl:a', 'rg:b>t1:g'])]);
const C106D = {model: 'C106D', igt: 0.0002, ih: 0.003, vbo: 400, vt: 1.2, ron: 0.1, vgt: 0.7, rg: 50};
add('scr-off', 'With an open gate the thyristor blocks', scr(C106D, 12, null));
add('scr-triggered', 'Gate current turns the thyristor on', scr(C106D, 12, 2200));
add('scr-weak-gate', 'A gate current below IGT does not trigger', scr(C106D, 12, 100000));
add('scr-below-holding', 'A load current below IH cannot latch', scr(C106D, 12, 2200, {load: 10000}));
add('scr-breakover', 'Breakover without gate current', scr({...C106D, vbo: 50}, 60, null));
add('scr-reverse', 'A reverse biased thyristor blocks', scr(C106D, 12, null, {negative: true}));
add('scr-defaults', 'Default properties', scr({}, 24, 4700));
add('scr-open-anode', 'An open anode lead', scr(C106D, 12, 2200, {fault: {kind: 'open', pin: 'a'}}));
add('scr-invalid-igt', 'The gate current is positive', scr({...C106D, igt: 0}, 12, 2200), {type: 'validate'});

// Triac between rl and ground, its gate fed from a second source of either polarity through rg.
const triac = (mainNegative, gateNegative, props = {}, volts = 24, gate = 5) => circuit(
    [V('v1', volts), R('rl', 120), V('vg', gate), R('rg', 150), part('t1', 'TRIAC', props), GND()],
    [...supply('v1', 'rl:a', mainNegative), 'rl:b>t1:mt2', 't1:mt1>gnd:gnd', ...supply('vg', 'rg:a', gateNegative), 'rg:b>t1:g']);
add('triac-q1', 'Quadrant I: positive voltage, positive gate current', triac(false, false));
add('triac-q2', 'Quadrant II: positive voltage, negative gate current', triac(false, true));
add('triac-q3', 'Quadrant III: negative voltage, negative gate current', triac(true, true));
add('triac-q4', 'Quadrant IV: negative voltage, positive gate current does not trigger', triac(true, false));
add('triac-breakover', 'Negative breakover without gate current', triac(true, false, {vbo: 50}, 60, 0));

const diac = (volts, negative = false) => circuit([V('v1', volts), R('r1', 1000), part('di', 'DIAC'), GND()],
    [...supply('v1', 'r1:a', negative), 'r1:b>di:a', 'di:b>gnd:gnd']);
add('diac-off', 'Below the breakover voltage the diac blocks', diac(30));
add('diac-on', 'Above the breakover voltage the voltage falls', diac(40));
add('diac-reverse', 'The diac is symmetrical', diac(40, true));
add('scr-led-load', 'A thyristor feeding an LED', circuit([V('v1', 12), R('rl', 470), part('d1', 'LED'), R('rg', 2200),
    part('t1', 'SCR', C106D), GND()], ['v1:p>rl:a', 'rl:b>d1:a', 'd1:k>t1:a', 't1:k>gnd:gnd', 'rg:a>v1:p', 'rg:b>t1:g',
    'v1:n>gnd:gnd']));
add('diac-fires-scr', 'A diac in the gate lead fires the thyristor above its breakover voltage', circuit([V('v1', 60),
    R('rl', 1000), R('rg', 1000), part('di', 'DIAC'), part('t1', 'SCR', C106D), GND()], ['v1:p>rl:a', 'rl:b>t1:a',
    't1:k>gnd:gnd', 'rg:a>v1:p', 'rg:b>di:a', 'di:b>t1:g', 'v1:n>gnd:gnd']));
add('nonlinear-ac', 'There is no small-signal analysis of a thyristor', scr(C106D, 12, 2200), {type: 'point', frequency: 1000});

const transient = (name, description, preset, at) => {
    const c = getPreset(preset);
    const run = {...c.meta.tran};
    delete run.probes;
    add(name, description, c, {type: 'tran', ...run, at});
};
transient('tran-latch', 'Preset scr_latch: pulse, latch and release', 'scr_latch', [0.0005, 0.0015, 0.004, 0.0065, 0.0079]);
transient('tran-two-transistor', 'Preset scr_two_transistor: the pair latches', 'scr_two_transistor', [0.0005, 0.0015, 0.0038]);
transient('tran-halfwave', 'Preset scr_halfwave: phase control', 'scr_halfwave', [0.022, 0.025, 0.029, 0.035]);
transient('tran-diac', 'Preset diac_relaxation: sawtooth', 'diac_relaxation', [0.0015, 0.003, 0.0045, 0.006, 0.0095]);
transient('tran-dimmer', 'Preset triac_dimmer: both half-waves', 'triac_dimmer', [0.021, 0.025, 0.031, 0.035]);

fs.mkdirSync(OUT, {recursive: true});
for (const old of fs.readdirSync(OUT).filter((f) => f.endsWith('.json'))) {
    fs.unlinkSync(OUT + '/' + old);
}
for (const [f, data] of files) {
    fs.writeFileSync(OUT + '/' + f, JSON.stringify(data, null, 2) + '\n');
}
console.log(files.length + ' thyristor golden files');
