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
 * Regenerates tests/fixtures/golden-semi/*.json from the JS engine:
 *   node --import ./tests/register.mjs tests/golden/build-semi-corpus.mjs tests/fixtures/golden-semi
 * The expected values are the engine output; tests/golden/semi.test.mjs checks the engine against independent
 * analytic solutions, and the PHP mirror must match these files within a relative tolerance of 1e-5.
 * Copy the directory to moodle-qtype_electrolab/tests/fixtures/golden-semi/ after changes.
 *
 * @module     filter_electrolab/tests/golden/build-semi-corpus
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import fs from 'node:fs';
import {runCase} from '../../amd/src/engine/dc.js';

const OUT = process.argv[2];
let counter = 0;
const files = [];

const V = (id, voltage = 5) => ({id, type: 'VOLTAGE_SOURCE', label: id.toUpperCase(), props: {voltage}});
const R = (id, resistance = 1000) => ({id, type: 'RESISTOR', label: id.toUpperCase(), props: {resistance}});
const GND = (id = 'gnd') => ({id, type: 'GROUND'});
const D = (id, type, props = {}) => ({id, type, label: id.toUpperCase(), props});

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

// Series diode circuits.
const diodeCircuit = (type, props, vs = 5, r = 330) => dc('D', [V('v1', vs), R('r1', r), D('d1', type, props), GND()],
    ['v1:p>r1:a', 'r1:b>d1:a', 'd1:k>gnd:gnd', 'v1:n>gnd:gnd']);
solve('diode-forward', '1N4148 with 330 Ohm from 5 V: about 0.70 V and 13 mA', diodeCircuit('DIODE'));
solve('diode-hot', 'The same diode at 100 C has a lower forward voltage', diodeCircuit('DIODE', {temp: 100}));
solve('diode-cold', 'The same diode at -40 C has a higher forward voltage', diodeCircuit('DIODE', {temp: -40}));
solve('diode-reverse', 'A reverse biased diode passes only its saturation current', dc('Dr',
    [V('v1', 5), R('r1', 330), D('d1', 'DIODE'), GND()],
    ['v1:p>r1:a', 'r1:b>d1:k', 'd1:a>gnd:gnd', 'v1:n>gnd:gnd']));
solve('schottky-forward', 'A Schottky diode drops about 0.35 V', diodeCircuit('SCHOTTKY'));
solve('diode-1n4007', 'A 1N4007 style diode at 1 A drops about 0.9 V', diodeCircuit('DIODE', {is: 7.02e-9, n: 1.8, maxCurrent: 1}, 5, 4));
solve('diode-overload', 'Too little series resistance pushes a small diode over its current rating', diodeCircuit('DIODE', {}, 5, 10));
solve('diodes-in-series', 'Two diodes in series drop about 1.4 V', dc('D2',
    [V('v1', 5), R('r1', 330), D('d1', 'DIODE'), D('d2', 'DIODE'), GND()],
    ['v1:p>r1:a', 'r1:b>d1:a', 'd1:k>d2:a', 'd2:k>gnd:gnd', 'v1:n>gnd:gnd']));
solve('diode-or', 'Diode OR gate: the higher input wins minus one diode drop', dc('Dor',
    [V('v1', 5), V('v2', 3), D('d1', 'DIODE'), D('d2', 'DIODE'), R('r1', 1000), GND()],
    ['v1:p>d1:a', 'v2:p>d2:a', 'd1:k>r1:a', 'd2:k>r1:a', 'r1:b>gnd:gnd', 'v1:n>gnd:gnd', 'v2:n>gnd:gnd']));
solve('led-and-diode', 'A piecewise-linear LED in series with a Shockley diode', dc('LedD',
    [V('v1', 5), R('r1', 220), {id: 'led1', type: 'LED', props: {}}, D('d1', 'DIODE'), GND()],
    ['v1:p>r1:a', 'r1:b>led1:a', 'led1:k>d1:a', 'd1:k>gnd:gnd', 'v1:n>gnd:gnd']));

// Zener regulator.
const zener = (vs, r, props = {}, load = null) => dc('Z', [V('v1', vs), R('r1', r), D('z1', 'ZENER', props), GND(),
    ...(load ? [R('rl', load)] : [])],
['v1:p>r1:a', 'r1:b>z1:k', 'z1:a>gnd:gnd', 'v1:n>gnd:gnd', ...(load ? ['r1:b>rl:a', 'rl:b>gnd:gnd'] : [])]);
solve('zener-regulator', '12 V through 470 Ohm into a 5.1 V Zener holds the output near 5.15 V', zener(12, 470));
solve('zener-loaded', 'The same regulator with a 1 kOhm load', zener(12, 470, {}, 1000));
solve('zener-below-knee', 'With only 3 V the Zener does not conduct and the output follows the input', zener(3, 470));
solve('zener-overload', 'A 1 W Zener supply into a 0.5 W Zener exceeds the power rating', zener(24, 100));
solve('zener-forward', 'A Zener connected the other way is an ordinary forward diode', dc('Zf',
    [V('v1', 5), R('r1', 330), D('z1', 'ZENER'), GND()],
    ['v1:p>r1:a', 'r1:b>z1:a', 'z1:k>gnd:gnd', 'v1:n>gnd:gnd']));

// Bipolar transistors.
const bjtBias = (type, props, rb, rc, vcc = 10) => {
    const npn = type === 'NPN';
    return dc('Q', [V('v1', vcc), R('rb', rb), R('rc', rc), D('q1', type, props), GND()],
        npn
            ? ['v1:p>rb:a', 'rb:b>q1:b', 'q1:e>gnd:gnd', 'v1:p>rc:a', 'rc:b>q1:c', 'v1:n>gnd:gnd']
            : ['v1:p>q1:e', 'q1:b>rb:a', 'rb:b>gnd:gnd', 'q1:c>rc:a', 'rc:b>gnd:gnd', 'v1:n>gnd:gnd']);
};
solve('npn-active', 'Fixed bias: Ic is beta times Ib in the active region', bjtBias('NPN', {}, 1000000, 4700));
solve('npn-saturation', 'A small base resistor drives the transistor into saturation', bjtBias('NPN', {}, 10000, 4700));
solve('npn-cutoff', 'Without base drive the transistor is cut off', dc('Qc',
    [V('v1', 10), R('rb', 10000), R('rc', 4700), D('q1', 'NPN'), GND()],
    ['rb:b>q1:b', 'rb:a>gnd:gnd', 'q1:e>gnd:gnd', 'v1:p>rc:a', 'rc:b>q1:c', 'v1:n>gnd:gnd']));
solve('npn-beta-200', 'A beta of 200 doubles the collector current', bjtBias('NPN', {bf: 200}, 1000000, 4700));
solve('npn-early', 'The Early voltage raises Ic with Vce', bjtBias('NPN', {va: 100}, 1000000, 4700));
solve('npn-hot', 'Higher temperature raises Ic for the same base resistor', bjtBias('NPN', {temp: 80}, 1000000, 4700));
solve('pnp-active', 'PNP with the emitter on the positive rail behaves like the NPN circuit', bjtBias('PNP', {}, 1000000, 4700));
solve('npn-emitter-follower', 'Emitter follower: output about 0.65 V below the base', dc('Ef',
    [V('v1', 12), V('vin', 5), R('re', 1000), D('q1', 'NPN'), GND()],
    ['v1:p>q1:c', 'vin:p>q1:b', 'q1:e>re:a', 're:b>gnd:gnd', 'vin:n>gnd:gnd', 'v1:n>gnd:gnd']));
solve('npn-voltage-divider-bias', 'Voltage divider bias fixes the emitter current almost independently of beta', dc('Vdb',
    [V('v1', 12), R('r1', 47000), R('r2', 10000), R('rc', 2200), R('re', 1000), D('q1', 'NPN'), GND()],
    ['v1:p>r1:a', 'r1:b>q1:b', 'r2:a>q1:b', 'r2:b>gnd:gnd', 'v1:p>rc:a', 'rc:b>q1:c', 'q1:e>re:a', 're:b>gnd:gnd', 'v1:n>gnd:gnd']));
solve('current-mirror', 'Current mirror: the output transistor copies the reference current', dc('Cm',
    [V('v1', 10), R('rref', 9300), R('rl', 2000), D('q1', 'NPN'), D('q2', 'NPN'), GND()],
    ['v1:p>rref:a', 'rref:b>q1:c', 'rref:b>q1:b', 'q1:b>q2:b', 'q1:e>gnd:gnd', 'q2:e>gnd:gnd',
        'v1:p>rl:a', 'rl:b>q2:c', 'v1:n>gnd:gnd']));
solve('darlington', 'Darlington pair: two base-emitter drops and a very high current gain', dc('Dar',
    [V('v1', 10), R('rb', 1000000), R('rc', 1000), D('q1', 'NPN'), D('q2', 'NPN'), GND()],
    ['v1:p>rb:a', 'rb:b>q1:b', 'q1:c>q2:c', 'q1:e>q2:b', 'q2:e>gnd:gnd', 'v1:p>rc:a', 'rc:b>q1:c', 'v1:n>gnd:gnd']));
solve('led-driver', 'NPN switch driving an LED through a series resistor', dc('Led',
    [V('v1', 5), V('vin', 5), R('rb', 4700), R('rc', 330), D('q1', 'NPN'), {id: 'led1', type: 'LED', props: {}}, GND()],
    ['vin:p>rb:a', 'rb:b>q1:b', 'q1:e>gnd:gnd', 'v1:p>rc:a', 'rc:b>led1:a', 'led1:k>q1:c', 'v1:n>gnd:gnd', 'vin:n>gnd:gnd']));

// Field-effect transistors.
const mos = (type, props, vg, vdd = 10, rd = 1000) => dc('M', [V('v1', vdd), V('vg', vg), R('rd', rd), D('m1', type, props), GND()],
    type === 'NMOS'
        ? ['v1:p>rd:a', 'rd:b>m1:d', 'm1:s>gnd:gnd', 'vg:p>m1:g', 'vg:n>gnd:gnd', 'v1:n>gnd:gnd']
        : ['v1:p>m1:s', 'm1:d>rd:a', 'rd:b>gnd:gnd', 'm1:g>vg:p', 'vg:n>gnd:gnd', 'v1:n>gnd:gnd']);
solve('nmos-triode', 'Gate at 5 V, 1 kOhm drain resistor: the NMOS is in the triode region', mos('NMOS', {}, 5));
solve('nmos-saturation', 'Gate at 2.5 V: the NMOS stays in saturation and follows the square law (2.5 mA)', mos('NMOS', {}, 2.5));
solve('nmos-cutoff', 'Gate below the threshold: no drain current', mos('NMOS', {}, 1));
solve('pmos-switch', 'PMOS high-side switch with the gate at 5 V (source at 10 V)', mos('PMOS', {}, 5));
solve('pmos-off', 'PMOS with its gate at the source voltage is off', mos('PMOS', {}, 10));
const inverter = (vin) => dc('Inv', [V('v1', 5), V('vin', vin), D('mp', 'PMOS'), D('mn', 'NMOS'), R('rl', 100000), GND()],
    ['v1:p>mp:s', 'vin:p>mp:g', 'vin:p>mn:g', 'mp:d>mn:d', 'mn:s>gnd:gnd', 'mp:d>rl:a', 'rl:b>gnd:gnd',
        'v1:n>gnd:gnd', 'vin:n>gnd:gnd']);
solve('cmos-inverter-low', 'CMOS inverter with a low input gives a high output', inverter(0));
solve('cmos-inverter-high', 'CMOS inverter with a high input gives a low output', inverter(5));
solve('cmos-inverter-mid', 'CMOS inverter at the switching point', inverter(2.5));
solve('source-follower', 'NMOS source follower: the output sits one threshold plus overdrive below the gate', dc('Sf',
    [V('v1', 12), V('vg', 8), R('rs', 2000), D('m1', 'NMOS'), GND()],
    ['v1:p>m1:d', 'vg:p>m1:g', 'm1:s>rs:a', 'rs:b>gnd:gnd', 'vg:n>gnd:gnd', 'v1:n>gnd:gnd']));

// Validation of the new properties.
invalid('invalid-bjt-beta', 'A current gain below 5 is rejected with bad_prop', dc('Bad', [D('q1', 'NPN', {bf: 1}), GND()], []), 'bad_prop');
invalid('invalid-diode-n', 'An emission coefficient above 3 is rejected with bad_prop', dc('Bad', [D('d1', 'DIODE', {n: 5}), GND()], []), 'bad_prop');
invalid('invalid-diode-pin', 'A diode has no pin b', dc('Bad', [D('d1', 'DIODE'), R('r1'), GND()], ['d1:b>r1:a']), 'bad_pin');


// Operational amplifier (phase D).
const OA = (id, props = {}) => D(id, 'OPAMP', props);
const inverting = (vin, props = {}, rf = 10000) => dc('Inv', [V('v1', vin), R('r1', 1000), R('r2', rf), OA('u1', props), GND()],
    ['v1:p>r1:a', 'r1:b>u1:inn', 'r2:a>u1:inn', 'r2:b>u1:out', 'u1:inp>gnd:gnd', 'v1:n>gnd:gnd']);
solve('opamp-inverting', 'Inverting amplifier with Rf 10k and Rin 1k: gain close to -10 (finite open-loop gain)', inverting(1));
solve('opamp-inverting-ideal', 'The same amplifier with an ideal op-amp: gain -10 and no error', inverting(1, {ideal: 1}));
solve('opamp-saturated', 'An input of 2 V would need -20 V: the output stops at the negative rail', inverting(2));
solve('opamp-noninverting', 'Non-inverting amplifier gain 1 + 10k / 1k = 11', dc('Non', [V('v1', 0.5), R('r1', 1000), R('r2', 10000), OA('u1'), GND()],
    ['v1:p>u1:inp', 'r1:a>u1:inn', 'r1:b>gnd:gnd', 'r2:a>u1:inn', 'r2:b>u1:out', 'v1:n>gnd:gnd']));
solve('opamp-follower', 'Voltage follower: the output equals the input', dc('Buf', [V('v1', 3), R('r1', 100), OA('u1'), GND()],
    ['v1:p>u1:inp', 'u1:inn>u1:out', 'u1:out>r1:a', 'r1:b>gnd:gnd', 'v1:n>gnd:gnd']));
solve('opamp-summing', 'Summing amplifier: -(V1 + 2 V2) with Rf = R1 = 10k and R2 = 5k', dc('Sum',
    [V('v1', 1), V('v2', 0.5), R('r1', 10000), R('r2', 5000), R('rf', 10000), OA('u1'), GND()],
    ['v1:p>r1:a', 'r1:b>u1:inn', 'v2:p>r2:a', 'r2:b>u1:inn', 'rf:a>u1:inn', 'rf:b>u1:out', 'u1:inp>gnd:gnd', 'v1:n>gnd:gnd',
        'v2:n>gnd:gnd']));
solve('opamp-difference', 'Difference amplifier with four equal resistors: V2 - V1', dc('Diff',
    [V('v1', 1), V('v2', 3), R('r1', 10000), R('r2', 10000), R('r3', 10000), R('r4', 10000), OA('u1'), GND()],
    ['v1:p>r1:a', 'r1:b>u1:inn', 'r2:a>u1:inn', 'r2:b>u1:out', 'v2:p>r3:a', 'r3:b>u1:inp', 'r4:a>u1:inp', 'r4:b>gnd:gnd',
        'v1:n>gnd:gnd', 'v2:n>gnd:gnd']));
solve('opamp-comparator-high', 'Without feedback a positive input difference drives the output to the positive rail',
    dc('Cmp', [V('v1', 1), V('v2', 0.5), OA('u1'), R('r1', 10000), GND()],
        ['v1:p>u1:inp', 'v2:p>u1:inn', 'u1:out>r1:a', 'r1:b>gnd:gnd', 'v1:n>gnd:gnd', 'v2:n>gnd:gnd']));
solve('opamp-comparator-low', 'A negative input difference drives the output to the negative rail',
    dc('Cmp', [V('v1', 0.5), V('v2', 1), OA('u1'), R('r1', 10000), GND()],
        ['v1:p>u1:inp', 'v2:p>u1:inn', 'u1:out>r1:a', 'r1:b>gnd:gnd', 'v1:n>gnd:gnd', 'v2:n>gnd:gnd']));
solve('opamp-single-supply', 'A follower on a single 0 to 5 V supply passes 4 V (a larger input would stop at 5 V)', dc('Buf5',
    [V('v1', 4), R('r1', 100), OA('u1', {vpos: 5, vneg: 0}), GND()],
    ['v1:p>u1:inp', 'u1:inn>u1:out', 'u1:out>r1:a', 'r1:b>gnd:gnd', 'v1:n>gnd:gnd']));
solve('opamp-schmitt-dc', 'Inverting Schmitt trigger at 0 V input: positive feedback has no stable linear point and the output goes to a rail',
    dc('Sch', [V('v1', 0), R('r1', 1000), R('r2', 1000), OA('u1'), GND()],
        ['v1:p>u1:inn', 'u1:out>r2:a', 'r2:b>u1:inp', 'u1:inp>r1:a', 'r1:b>gnd:gnd', 'v1:n>gnd:gnd']));
solve('opamp-schmitt-high-input', 'The same Schmitt trigger with 8 V at the input: output at the negative rail',
    dc('Sch', [V('v1', 8), R('r1', 1000), R('r2', 1000), OA('u1'), GND()],
        ['v1:p>u1:inn', 'u1:out>r2:a', 'r2:b>u1:inp', 'u1:inp>r1:a', 'r1:b>gnd:gnd', 'v1:n>gnd:gnd']));
solve('opamp-bjt-booster', 'An op-amp drives an emitter follower inside its feedback loop (Newton and op-amp states together)',
    dc('Boost', [V('vcc', 12), V('v1', 3), D('q1', 'NPN'), R('re', 100), OA('u1'), GND()],
        ['vcc:p>q1:c', 'u1:out>q1:b', 'q1:e>re:a', 're:b>gnd:gnd', 'q1:e>u1:inn', 'v1:p>u1:inp', 'v1:n>gnd:gnd', 'vcc:n>gnd:gnd']));
invalid('invalid-opamp-rails', 'The negative rail must be below the positive rail', dc('Bad', [OA('u1', {vpos: 5, vneg: 6}), GND()], []), 'bad_prop');
invalid('invalid-opamp-gain', 'An open-loop gain below 10 is rejected', dc('Bad', [OA('u1', {gain: 2}), GND()], []), 'bad_prop');
invalid('invalid-opamp-pin', 'An op-amp has no pin a', dc('Bad', [OA('u1'), R('r1'), GND()], ['u1:a>r1:a']), 'bad_pin');


fs.mkdirSync(OUT, {recursive: true});
for (const old of fs.readdirSync(OUT).filter((f) => f.endsWith('.json'))) {
    fs.unlinkSync(OUT + '/' + old);
}
for (const [f, data] of files) {
    fs.writeFileSync(OUT + '/' + f, JSON.stringify(data, null, 2) + '\n');
}
console.log(files.length + ' semiconductor golden files');
