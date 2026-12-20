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
 * Regenerates tests/fixtures/golden-opto/*.json (optoelectronic parts):
 *   node --import ./tests/register.mjs tests/golden/build-opto-corpus.mjs tests/fixtures/golden-opto
 * tests/golden/opto.test.mjs checks the values against hand calculations; the PHP mirror must match these files within a
 * relative tolerance of 1e-5. Copy the directory to moodle-qtype_electrolab/tests/fixtures/golden-opto/ after changes.
 *
 * @module     filter_electrolab/tests/golden/build-opto-corpus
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

const divider = (lux, fault = null) => circuit([V('v1', 9), R('r1', 10000), part('ld', 'LDR', {lux}, fault), GND()],
    ['v1:p>r1:a', 'r1:b>ld:a', 'ld:b>gnd:gnd', 'v1:n>gnd:gnd']);
add('ldr-reference', 'At 10 lx the resistance is R10', divider(10));
add('ldr-bright', 'Bright light lowers the resistance', divider(1000));
add('ldr-dark', 'No light gives the dark resistance', divider(0));
add('ldr-open', 'A broken light dependent resistor', divider(100, {kind: 'open'}));
add('ldr-invalid-lux', 'The illuminance is not negative', divider(-1), {type: 'validate'});

const photodiode = (lux) => circuit([V('v1', 9), R('r1', 100000), part('pd', 'PHOTODIODE', {lux}), GND()],
    ['v1:p>r1:a', 'r1:b>pd:k', 'pd:a>gnd:gnd', 'v1:n>gnd:gnd']);
add('photodiode-dark', 'A dark reverse biased photodiode carries only the saturation current', photodiode(0));
add('photodiode-reverse', 'The photocurrent of a reverse biased photodiode is proportional to the light', photodiode(1000));
add('photodiode-cell', 'Without a source the photodiode feeds the load', circuit([part('pd', 'PHOTODIODE', {lux: 1000}),
    R('r1', 1000000), GND()], ['pd:a>r1:a', 'pd:k>gnd:gnd', 'r1:b>gnd:gnd']));

const transistor = (lux) => circuit([V('v1', 12), R('rl', 1000), part('pt', 'PHOTOTRANSISTOR', {lux}), GND()],
    ['v1:p>rl:a', 'rl:b>pt:c', 'pt:e>gnd:gnd', 'v1:n>gnd:gnd']);
add('phototransistor-dark', 'A dark phototransistor blocks', transistor(0));
add('phototransistor-lit', 'The collector current is beta times the photocurrent', transistor(500));
add('phototransistor-saturated', 'Strong light saturates the transistor', transistor(10000));

const coupler = (volts, rl, props = {}) => circuit([V('v1', volts), R('r1', 470), part('ok', 'OPTOCOUPLER', props), V('v2', 12),
    R('rl', rl), GND(), GND('gnd2')], ['v1:p>r1:a', 'r1:b>ok:a', 'ok:k>gnd:gnd', 'v1:n>gnd:gnd', 'v2:p>rl:a', 'rl:b>ok:c',
    'ok:e>gnd2:gnd', 'v2:n>gnd2:gnd']);
add('optocoupler-off', 'Without LED current the output blocks', coupler(0, 1000));
add('optocoupler-linear', 'The collector current is CTR times the LED current', coupler(5, 470));
add('optocoupler-saturated', 'A large load resistor saturates the output', coupler(5, 4700));
add('optocoupler-low-ctr', 'A smaller transfer ratio', coupler(5, 470, {ctr: 0.3, bf: 200}));
add('optocoupler-invalid-ctr', 'The transfer ratio is positive', coupler(5, 470, {ctr: 0}), {type: 'validate'});

add('preset-night-light', 'Preset ldr_night_light', getPreset('ldr_night_light'));
add('preset-led-colors', 'Preset led_colors', getPreset('led_colors'));
add('preset-photodiode', 'Preset photodiode_modes', getPreset('photodiode_modes'));
add('preset-optocoupler', 'Preset optocoupler_switch', getPreset('optocoupler_switch'));
add('photodiode-ac', 'Small-signal analysis of a photodiode circuit', circuit([part('w1', 'WAVE_SOURCE', {amplitude: 0.1,
    offset: 5}), R('r1', 10000), part('pd', 'PHOTODIODE', {lux: 100}), GND()], ['w1:p>r1:a', 'r1:b>pd:k', 'pd:a>gnd:gnd',
    'w1:n>gnd:gnd']), {type: 'point', frequency: 1000});

fs.mkdirSync(OUT, {recursive: true});
for (const old of fs.readdirSync(OUT).filter((f) => f.endsWith('.json'))) {
    fs.unlinkSync(OUT + '/' + old);
}
for (const [f, data] of files) {
    fs.writeFileSync(OUT + '/' + f, JSON.stringify(data, null, 2) + '\n');
}
console.log(files.length + ' optoelectronics golden files');
