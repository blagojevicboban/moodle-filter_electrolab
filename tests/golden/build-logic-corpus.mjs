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
 * Regenerates tests/fixtures/golden-logic/*.json (logic gate with voltage levels):
 *   node --import ./tests/register.mjs tests/golden/build-logic-corpus.mjs tests/fixtures/golden-logic
 * tests/golden/logic.test.mjs checks the values; the PHP mirror must match these files within a relative tolerance of 1e-5.
 * Copy the directory to moodle-qtype_electrolab/tests/fixtures/golden-logic/ after changes.
 *
 * @module     filter_electrolab/tests/golden/build-logic-corpus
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
    if (run.type === 'point') {
        testCase.expected = runAcCase(testCase);
    } else {
        testCase.expected = run.type === 'tran' ? runTranCase(testCase) : runCase(testCase);
    }
    files.push([String(files.length + 1).padStart(2, '0') + '-' + name + '.json', testCase]);
};

// A gate with a source on each input and a load against ground.
const gate = (props, a, b, load = 100000) => circuit(
    [V('va', a), V('vb', b), part('u1', 'LOGIC_GATE', props), R('rl', load), GND],
    ['va:p>u1:a', 'vb:p>u1:b', 'u1:y>rl:a', 'rl:b>gnd:gnd', 'va:n>gnd:gnd', 'vb:n>gnd:gnd']);
['not', 'and', 'or', 'nand', 'nor', 'xor', 'xnor'].forEach((name, kind) => {
    add(name + '-10', 'Gate ' + name.toUpperCase() + ' with inputs 1 and 0', gate({kind}, 5, 0));
    add(name + '-11', 'Gate ' + name.toUpperCase() + ' with both inputs 1', gate({kind}, 5, 5));
});
add('hc-between', 'A 74HC input between the thresholds keeps the initial low level', gate({kind: 0}, 2.5, 0));
add('ls-high', 'A voltage between the CMOS thresholds is high for 74LS', gate({kind: 0, family: 1}, 2.4, 0));
add('ls-loaded', 'The 74LS output voltage falls under load', gate({kind: 0, family: 1}, 0, 0, 1000));
add('cd-12v', 'A 4000 gate on 12 V', gate({kind: 1, family: 2, vcc: 12}, 12, 9));
add('ls-open-input', 'An open 74LS input reads high', circuit([part('u1', 'LOGIC_GATE', {kind: 0, family: 1}), R('rl', 100000),
    GND], ['u1:y>rl:a', 'rl:b>gnd:gnd', 'rl:b>u1:b']));
add('ls-input-current', 'A 74LS input pulled low sources current', circuit([part('u1', 'LOGIC_GATE', {kind: 0, family: 1}),
    part('am', 'AMMETER'), GND], ['u1:a>am:p', 'am:n>gnd:gnd']));
add('latch', 'Two cross-coupled NOR gates with the set input high', circuit([V('vs', 5), part('u1', 'LOGIC_GATE', {kind: 4}),
    part('u2', 'LOGIC_GATE', {kind: 4}), V('vr', 0), GND], ['vr:p>u1:a', 'u2:y>u1:b', 'u1:y>u2:a', 'vs:p>u2:b', 'vr:n>gnd:gnd',
    'vs:n>gnd:gnd']));
add('ring', 'An inverter fed by itself has no stable state', circuit([part('u1', 'LOGIC_GATE', {kind: 0}), GND],
    ['u1:y>u1:a']));
add('invalid-supply', '74LS needs a 5 V supply', gate({family: 1, vcc: 12}, 0, 0), {type: 'validate'});
add('invalid-kind', 'The kind is a whole number', gate({kind: 1.5}, 0, 0), {type: 'validate'});
add('preset-levels', 'Preset logic_levels', getPreset('logic_levels'));
add('nonlinear-ac', 'There is no small-signal analysis of a gate', gate({}, 0, 0), {type: 'point', frequency: 1000});
add('tran-hysteresis', 'A triangle at the input of a 74HC inverter', circuit([part('w1', 'WAVE_SOURCE', {shape: 2, amplitude: 2.5,
    offset: 2.5, frequency: 100}), part('u1', 'LOGIC_GATE', {kind: 0}), R('rl', 100000), GND], ['w1:p>u1:a', 'u1:y>rl:a',
    'rl:b>gnd:gnd', 'w1:n>gnd:gnd']), {type: 'tran', tstop: 0.01, dt: 0.0001, method: 'be', ic: 'zero',
    at: [0.001, 0.003, 0.004, 0.006, 0.0075, 0.009]});

fs.mkdirSync(OUT, {recursive: true});
for (const old of fs.readdirSync(OUT).filter((f) => f.endsWith('.json'))) {
    fs.unlinkSync(OUT + '/' + old);
}
for (const [f, data] of files) {
    fs.writeFileSync(OUT + '/' + f, JSON.stringify(data, null, 2) + '\n');
}
console.log(files.length + ' logic golden files');
