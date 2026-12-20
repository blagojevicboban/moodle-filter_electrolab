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
 * Built-in exercises. Titles and descriptions are language strings named preset_<id>_title and preset_<id>_desc.
 *
 * @module     filter_electrolab/ui/presets-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/**
 * Build a preset with explicit positions.
 *
 * @param {string} id preset id
 * @param {object[]} nodes positioned nodes
 * @param {string[]} wires wires as "node:pin>node:pin"
 * @param {object|null} tran oscilloscope settings of a transient exercise
 * @param {object|null} ac AC panel settings of an AC exercise
 * @returns {object} electrolab-v1 circuit
 */
function build(id, nodes, wires, tran = null, ac = null) {
    return {
        schema: 'electrolab-v1',
        meta: Object.assign({preset: id}, tran ? {tran} : {}, ac ? {ac} : {}),
        nodes,
        wires: wires.map((spec, i) => {
            const [from, to] = spec.split('>');
            return {id: 'w' + (i + 1), from, to};
        }),
    };
}

const DIODE_1N4148 = {model: '1N4148', is: 2.52e-9, n: 1.752, temp: 27, maxCurrent: 0.2};
const ZENER_5V1 = {model: 'BZX55 5V1', is: 2.52e-9, n: 1.752, temp: 27, vz: 5.1, izt: 0.005, maxPower: 0.5};
const NPN_FLAT = {bf: 100, va: 0, model: undefined};
const NPN_BC547 = {model: 'BC547', is: 7e-15, bf: 300, br: 5, va: 80, temp: 27};
const MOS_2N7000 = {vth: 2.1, k: 0.2, lambda: 0.02};
const MOS_N = {vth: 1, k: 0.002, lambda: 0};
const MOS_P = {vth: 1, k: 0.002, lambda: 0};

const BUILDERS = {
    'ohms_law': () => build('ohms_law', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 120, rot: 90, props: {voltage: 5}},
        {id: 'am1', type: 'AMMETER', label: 'A1', x: 180, y: 40},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 300, y: 120, rot: 90, props: {resistance: 1000}},
        {id: 'vm1', type: 'VOLTMETER', label: 'VM1', x: 440, y: 130, rot: 90},
        {id: 'gnd', type: 'GROUND', x: 60, y: 240},
    ], ['v1:p>am1:p', 'am1:n>r1:a', 'r1:b>v1:n', 'v1:n>gnd:gnd', 'r1:a>vm1:p', 'r1:b>vm1:n']),
    'voltage_divider': () => build('voltage_divider', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 140, rot: 90, props: {voltage: 10}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 220, y: 60, rot: 90, props: {resistance: 1000}},
        {id: 'r2', type: 'RESISTOR', label: 'R2', x: 220, y: 180, rot: 90, props: {resistance: 3000}},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vout', x: 380, y: 190, rot: 90},
        {id: 'gnd', type: 'GROUND', x: 60, y: 300},
    ], ['v1:p>r1:a', 'r1:b>r2:a', 'r2:b>v1:n', 'v1:n>gnd:gnd', 'r2:a>vm1:p', 'r2:b>vm1:n']),
    'parallel_kcl': () => build('parallel_kcl', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 160, rot: 90, props: {voltage: 12}},
        {id: 'am0', type: 'AMMETER', label: 'Itot', x: 140, y: 40},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 260, y: 100, rot: 90, props: {resistance: 600}},
        {id: 'am1', type: 'AMMETER', label: 'I1', x: 260, y: 220, rot: 90},
        {id: 'r2', type: 'RESISTOR', label: 'R2', x: 400, y: 100, rot: 90, props: {resistance: 300}},
        {id: 'am2', type: 'AMMETER', label: 'I2', x: 400, y: 220, rot: 90},
        {id: 'gnd', type: 'GROUND', x: 60, y: 320},
    ], ['v1:p>am0:p', 'am0:n>r1:a', 'am0:n>r2:a', 'r1:b>am1:p', 'r2:b>am2:p', 'am1:n>v1:n', 'am2:n>v1:n', 'v1:n>gnd:gnd']),
    'led_switch': () => build('led_switch', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 140, rot: 90, props: {voltage: 5}},
        {id: 's1', type: 'SWITCH', label: 'S1', x: 140, y: 40, props: {closed: 1}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 280, y: 40, props: {resistance: 150}},
        {id: 'd1', type: 'LED', label: 'LED1', x: 400, y: 100, rot: 90, props: {vf: 2, rOn: 20, maxCurrent: 0.03}},
        {id: 'am1', type: 'AMMETER', label: 'I', x: 400, y: 200, rot: 90},
        {id: 'gnd', type: 'GROUND', x: 60, y: 300},
    ], ['v1:p>s1:a', 's1:b>r1:a', 'r1:b>d1:a', 'd1:k>am1:p', 'am1:n>v1:n', 'v1:n>gnd:gnd']),
    'pot_divider': () => build('pot_divider', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 120, rot: 90, props: {voltage: 10}},
        {id: 'rv1', type: 'POTENTIOMETER', label: 'RV1', x: 220, y: 110, rot: 90, props: {resistance: 10000, position: 0.25}},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vout', x: 380, y: 160, rot: 90},
        {id: 'gnd', type: 'GROUND', x: 60, y: 260},
    ], ['v1:p>rv1:a', 'rv1:b>v1:n', 'v1:n>gnd:gnd', 'rv1:w>vm1:p', 'vm1:n>gnd:gnd']),
    'loaded_divider': () => build('loaded_divider', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 140, rot: 90, props: {voltage: 12}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 160, y: 40, props: {resistance: 1000}},
        {id: 'r2', type: 'RESISTOR', label: 'R2', x: 280, y: 120, rot: 90, props: {resistance: 1000}},
        {id: 'rl', type: 'RESISTOR', label: 'RL', x: 420, y: 120, rot: 90, props: {resistance: 1000}},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vout', x: 560, y: 130, rot: 90},
        {id: 'gnd', type: 'GROUND', x: 60, y: 260},
    ], ['v1:p>r1:a', 'r1:b>r2:a', 'r1:b>rl:a', 'r2:b>v1:n', 'rl:b>v1:n', 'v1:n>gnd:gnd', 'r1:b>vm1:p', 'vm1:n>v1:n']),
    'wheatstone': () => build('wheatstone', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 160, rot: 90, props: {voltage: 10}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 220, y: 80, rot: 90, props: {resistance: 100}},
        {id: 'r2', type: 'RESISTOR', label: 'R2', x: 220, y: 220, rot: 90, props: {resistance: 200}},
        {id: 'r3', type: 'RESISTOR', label: 'R3', x: 460, y: 80, rot: 90, props: {resistance: 100}},
        {id: 'r4', type: 'RESISTOR', label: 'R4', x: 460, y: 220, rot: 90, props: {resistance: 200}},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vab', x: 330, y: 170},
        {id: 'gnd', type: 'GROUND', x: 60, y: 340},
    ], ['v1:p>r1:a', 'v1:p>r3:a', 'r1:b>r2:a', 'r3:b>r4:a', 'r2:b>v1:n', 'r4:b>v1:n', 'v1:n>gnd:gnd',
        'r1:b>vm1:p', 'r3:b>vm1:n']),
    'superposition': () => build('superposition', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 140, rot: 90, props: {voltage: 10}},
        {id: 'v2', type: 'VOLTAGE_SOURCE', label: 'V2', x: 540, y: 140, rot: 90, props: {voltage: 5}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 160, y: 60, props: {resistance: 1000}},
        {id: 'r2', type: 'RESISTOR', label: 'R2', x: 400, y: 60, flip: true, props: {resistance: 2000}},
        {id: 'r3', type: 'RESISTOR', label: 'R3', x: 300, y: 140, rot: 90, props: {resistance: 2000}},
        {id: 'vm1', type: 'VOLTMETER', label: 'V(R3)', x: 420, y: 150, rot: 90},
        {id: 'gnd', type: 'GROUND', x: 300, y: 280},
    ], ['v1:p>r1:a', 'v2:p>r2:a', 'r1:b>r3:a', 'r2:b>r3:a', 'r3:b>v1:n', 'v1:n>v2:n', 'v2:n>gnd:gnd',
        'r3:a>vm1:p', 'r3:b>vm1:n']),
    'current_divider': () => build('current_divider', [
        {id: 'i1', type: 'CURRENT_SOURCE', label: 'I1', x: 60, y: 160, rot: 90, props: {current: 0.009}},
        {id: 'am1', type: 'AMMETER', label: 'I(R1)', x: 220, y: 80, rot: 90},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 220, y: 180, rot: 90, props: {resistance: 1000}},
        {id: 'am2', type: 'AMMETER', label: 'I(R2)', x: 360, y: 80, rot: 90},
        {id: 'r2', type: 'RESISTOR', label: 'R2', x: 360, y: 180, rot: 90, props: {resistance: 2000}},
        {id: 'vm1', type: 'VOLTMETER', label: 'V', x: 500, y: 150, rot: 90},
        {id: 'gnd', type: 'GROUND', x: 60, y: 300},
    ], ['i1:p>am1:p', 'i1:p>am2:p', 'am1:n>r1:a', 'am2:n>r2:a', 'r1:b>i1:n', 'r2:b>i1:n', 'i1:n>gnd:gnd',
        'r1:a>vm1:p', 'r1:b>vm1:n']),
    'staircase_switch': () => build('staircase_switch', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 140, rot: 90, props: {voltage: 12}},
        {id: 's1', type: 'SWITCH_SPDT', label: 'S1', x: 160, y: 60, props: {pos: 0}},
        {id: 's2', type: 'SWITCH_SPDT', label: 'S2', x: 320, y: 60, flip: true, props: {pos: 0}},
        {id: 'l1', type: 'LAMP', label: 'L1', x: 460, y: 140, rot: 90, props: {resistance: 60, ratedPower: 2.4}},
        {id: 'gnd', type: 'GROUND', x: 60, y: 260},
    ], ['v1:p>s1:c', 's1:a>s2:a', 's1:b>s2:b', 's2:c>l1:a', 'l1:b>v1:n', 'v1:n>gnd:gnd']),
    'fuse_protection': () => build('fuse_protection', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 140, rot: 90, props: {voltage: 12}},
        {id: 'f1', type: 'FUSE', label: 'F1', x: 160, y: 40, props: {ratedCurrent: 0.5}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 300, y: 100, rot: 90, props: {resistance: 100}},
        {id: 'am1', type: 'AMMETER', label: 'I', x: 300, y: 220, rot: 90},
        {id: 'gnd', type: 'GROUND', x: 60, y: 300},
    ], ['v1:p>f1:a', 'f1:b>r1:a', 'r1:b>am1:p', 'am1:n>v1:n', 'v1:n>gnd:gnd']),
    'lamp_power': () => build('lamp_power', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 160, rot: 90, props: {voltage: 12}},
        {id: 'w1', type: 'WATTMETER', label: 'W1', x: 180, y: 60},
        {id: 'l1', type: 'LAMP', label: 'L1', x: 340, y: 160, rot: 90, props: {resistance: 60, ratedPower: 2.4}},
        {id: 'gnd', type: 'GROUND', x: 60, y: 280},
    ], ['v1:p>w1:ip', 'w1:in>l1:a', 'l1:b>v1:n', 'v1:n>gnd:gnd', 'w1:vp>l1:a', 'w1:vn>v1:n']),
    'max_power': () => build('max_power', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 160, rot: 90, props: {voltage: 10}},
        {id: 'r1', type: 'RESISTOR', label: 'Rint', x: 140, y: 70, props: {resistance: 100}},
        {id: 'w1', type: 'WATTMETER', label: 'Pload', x: 280, y: 60},
        {id: 'rl', type: 'RESISTOR', label: 'RL', x: 440, y: 150, rot: 90, props: {resistance: 100}},
        {id: 'gnd', type: 'GROUND', x: 60, y: 280},
    ], ['v1:p>r1:a', 'r1:b>w1:ip', 'w1:in>rl:a', 'rl:b>v1:n', 'v1:n>gnd:gnd', 'w1:vp>rl:a', 'w1:vn>v1:n']),
    'thevenin': () => build('thevenin', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 140, rot: 90, props: {voltage: 12}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 140, y: 40, props: {resistance: 600}},
        {id: 'r2', type: 'RESISTOR', label: 'R2', x: 280, y: 120, rot: 90, props: {resistance: 300}},
        {id: 'vm1', type: 'VOLTMETER', label: 'Voc', x: 400, y: 130, rot: 90},
        {id: 'om1', type: 'OHMMETER', label: 'Rth', x: 520, y: 130, rot: 90},
        {id: 'gnd', type: 'GROUND', x: 60, y: 260},
    ], ['v1:p>r1:a', 'r1:b>r2:a', 'r2:b>v1:n', 'v1:n>gnd:gnd', 'r2:a>vm1:p', 'r2:b>vm1:n', 'r2:a>om1:p', 'r2:b>om1:n']),
    'diode_forward': () => build('diode_forward', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 140, rot: 90, props: {voltage: 5}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 160, y: 40, props: {resistance: 330}},
        {id: 'd1', type: 'DIODE', label: 'D1', x: 300, y: 120, rot: 90, props: DIODE_1N4148},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vf', x: 440, y: 130, rot: 90},
        {id: 'gnd', type: 'GROUND', x: 60, y: 260},
    ], ['v1:p>r1:a', 'r1:b>d1:a', 'd1:k>v1:n', 'v1:n>gnd:gnd', 'd1:a>vm1:p', 'd1:k>vm1:n']),
    'zener_regulator': () => build('zener_regulator', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 140, rot: 90, props: {voltage: 12}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 160, y: 40, props: {resistance: 470}},
        {id: 'z1', type: 'ZENER', label: 'DZ1', x: 280, y: 120, rot: 270, props: ZENER_5V1},
        {id: 'rl', type: 'RESISTOR', label: 'RL', x: 420, y: 120, rot: 90, props: {resistance: 1000}},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vout', x: 560, y: 130, rot: 90},
        {id: 'gnd', type: 'GROUND', x: 60, y: 260},
    ], ['v1:p>r1:a', 'r1:b>z1:k', 'z1:a>v1:n', 'v1:n>gnd:gnd', 'r1:b>rl:a', 'rl:b>z1:a', 'rl:a>vm1:p', 'rl:b>vm1:n']),
    'npn_switch': () => build('npn_switch', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'Vcc', x: 60, y: 180, rot: 90, props: {voltage: 5}},
        {id: 'v2', type: 'VOLTAGE_SOURCE', label: 'Vin', x: 160, y: 280, rot: 90, props: {voltage: 5}},
        {id: 'rb', type: 'RESISTOR', label: 'RB', x: 240, y: 260, props: {resistance: 4700}},
        {id: 'rc', type: 'RESISTOR', label: 'RC', x: 380, y: 60, rot: 90, props: {resistance: 330}},
        {id: 'd1', type: 'LED', label: 'D1', x: 380, y: 160, rot: 90},
        {id: 'q1', type: 'NPN', label: 'Q1', x: 360, y: 240, props: NPN_BC547},
        {id: 'gnd', type: 'GROUND', x: 380, y: 380},
    ], ['v1:p>rc:a', 'rc:b>d1:a', 'd1:k>q1:c', 'v2:p>rb:a', 'rb:b>q1:b', 'q1:e>gnd:gnd', 'v1:n>gnd:gnd',
        'v2:n>gnd:gnd']),
    'bjt_fixed_bias': () => build('bjt_fixed_bias', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'Vcc', x: 60, y: 180, rot: 90, props: {voltage: 10}},
        {id: 'rb', type: 'RESISTOR', label: 'RB', x: 180, y: 100, rot: 90, props: {resistance: 1000000}},
        {id: 'rc', type: 'RESISTOR', label: 'RC', x: 340, y: 80, rot: 90, props: {resistance: 4700}},
        {id: 'q1', type: 'NPN', label: 'Q1', x: 320, y: 200, props: Object.assign({}, NPN_BC547, NPN_FLAT)},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vce', x: 480, y: 210, rot: 90},
        {id: 'gnd', type: 'GROUND', x: 340, y: 320},
    ], ['v1:p>rb:a', 'v1:p>rc:a', 'rb:b>q1:b', 'rc:b>q1:c', 'q1:e>gnd:gnd', 'v1:n>gnd:gnd', 'q1:c>vm1:p', 'q1:e>vm1:n']),
    'fault_series_open': () => build('fault_series_open', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 140, rot: 90, props: {voltage: 12}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 160, y: 60, props: {resistance: 1000}},
        {id: 'r2', type: 'RESISTOR', label: 'R2', x: 300, y: 60, props: {resistance: 1000}, fault: {kind: 'open'}},
        {id: 'r3', type: 'RESISTOR', label: 'R3', x: 440, y: 60, props: {resistance: 1000}},
        {id: 'vm1', type: 'VOLTMETER', label: 'VM1', x: 170, y: 160},
        {id: 'vm2', type: 'VOLTMETER', label: 'VM2', x: 310, y: 160},
        {id: 'vm3', type: 'VOLTMETER', label: 'VM3', x: 450, y: 160},
        {id: 'gnd', type: 'GROUND', x: 60, y: 260},
    ], ['v1:p>r1:a', 'r1:b>r2:a', 'r2:b>r3:a', 'r3:b>v1:n', 'v1:n>gnd:gnd', 'vm1:p>r1:a', 'vm1:n>r1:b', 'vm2:p>r2:a',
        'vm2:n>r2:b', 'vm3:p>r3:a', 'vm3:n>r3:b']),
    'fault_series_short': () => build('fault_series_short', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 140, rot: 90, props: {voltage: 12}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 160, y: 60, props: {resistance: 1000}},
        {id: 'r2', type: 'RESISTOR', label: 'R2', x: 300, y: 60, props: {resistance: 1000}},
        {id: 'r3', type: 'RESISTOR', label: 'R3', x: 440, y: 60, props: {resistance: 1000}, fault: {kind: 'short'}},
        {id: 'vm1', type: 'VOLTMETER', label: 'VM1', x: 170, y: 160},
        {id: 'vm2', type: 'VOLTMETER', label: 'VM2', x: 310, y: 160},
        {id: 'vm3', type: 'VOLTMETER', label: 'VM3', x: 450, y: 160},
        {id: 'gnd', type: 'GROUND', x: 60, y: 260},
    ], ['v1:p>r1:a', 'r1:b>r2:a', 'r2:b>r3:a', 'r3:b>v1:n', 'v1:n>gnd:gnd', 'vm1:p>r1:a', 'vm1:n>r1:b', 'vm2:p>r2:a',
        'vm2:n>r2:b', 'vm3:p>r3:a', 'vm3:n>r3:b']),
    'fault_divider_drift': () => build('fault_divider_drift', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 140, rot: 90, props: {voltage: 12}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 220, y: 60, rot: 90,
            props: {resistance: 1000}, fault: {kind: 'drift', factor: 3}},
        {id: 'r2', type: 'RESISTOR', label: 'R2', x: 220, y: 180, rot: 90, props: {resistance: 1000}},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vout', x: 380, y: 190, rot: 90},
        {id: 'gnd', type: 'GROUND', x: 60, y: 300},
    ], ['v1:p>r1:a', 'r1:b>r2:a', 'r2:b>v1:n', 'v1:n>gnd:gnd', 'r2:a>vm1:p', 'r2:b>vm1:n']),
    'fault_bjt_base_open': () => build('fault_bjt_base_open', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'Vcc', x: 60, y: 180, rot: 90, props: {voltage: 10}},
        {id: 'rb', type: 'RESISTOR', label: 'RB', x: 180, y: 100, rot: 90, props: {resistance: 1000000}},
        {id: 'rc', type: 'RESISTOR', label: 'RC', x: 340, y: 80, rot: 90, props: {resistance: 4700}},
        {
            id: 'q1', type: 'NPN', label: 'Q1', x: 320, y: 200, props: Object.assign({}, NPN_BC547, NPN_FLAT),
            fault: {kind: 'open', pin: 'b'},
        },
        {id: 'vm1', type: 'VOLTMETER', label: 'Vce', x: 480, y: 210, rot: 90},
        {id: 'gnd', type: 'GROUND', x: 340, y: 320},
    ], ['v1:p>rb:a', 'v1:p>rc:a', 'rb:b>q1:b', 'rc:b>q1:c', 'q1:e>gnd:gnd', 'v1:n>gnd:gnd', 'q1:c>vm1:p', 'q1:e>vm1:n']),
    'bjt_divider_bias': () => build('bjt_divider_bias', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'Vcc', x: 60, y: 200, rot: 90, props: {voltage: 12}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 200, y: 80, rot: 90, props: {resistance: 47000}},
        {id: 'r2', type: 'RESISTOR', label: 'R2', x: 200, y: 260, rot: 90, props: {resistance: 10000}},
        {id: 'rc', type: 'RESISTOR', label: 'RC', x: 360, y: 80, rot: 90, props: {resistance: 2200}},
        {id: 'q1', type: 'NPN', label: 'Q1', x: 340, y: 180, props: Object.assign({}, NPN_BC547, NPN_FLAT)},
        {id: 're', type: 'RESISTOR', label: 'RE', x: 360, y: 280, rot: 90, props: {resistance: 1000}},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vce', x: 500, y: 190, rot: 90},
        {id: 'gnd', type: 'GROUND', x: 360, y: 400},
    ], ['v1:p>r1:a', 'v1:p>rc:a', 'r1:b>q1:b', 'r2:a>q1:b', 'rc:b>q1:c', 'q1:e>re:a', 're:b>gnd:gnd', 'r2:b>gnd:gnd',
        'v1:n>gnd:gnd', 'q1:c>vm1:p', 'q1:e>vm1:n']),
    'emitter_follower': () => build('emitter_follower', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'Vcc', x: 60, y: 160, rot: 90, props: {voltage: 12}},
        {id: 'v2', type: 'VOLTAGE_SOURCE', label: 'Vin', x: 180, y: 200, rot: 90, props: {voltage: 5}},
        {id: 'q1', type: 'NPN', label: 'Q1', x: 300, y: 100, props: Object.assign({}, NPN_BC547, NPN_FLAT)},
        {id: 're', type: 'RESISTOR', label: 'RE', x: 320, y: 220, rot: 90, props: {resistance: 1000}},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vout', x: 460, y: 230, rot: 90},
        {id: 'gnd', type: 'GROUND', x: 320, y: 340},
    ], ['v1:p>q1:c', 'v2:p>q1:b', 'q1:e>re:a', 're:b>gnd:gnd', 'v1:n>gnd:gnd', 'v2:n>gnd:gnd', 're:a>vm1:p', 're:b>vm1:n']),
    'current_mirror': () => build('current_mirror', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 180, rot: 90, props: {voltage: 10}},
        {id: 'rr', type: 'RESISTOR', label: 'Rref', x: 200, y: 80, rot: 90, props: {resistance: 9300}},
        {id: 'rl', type: 'RESISTOR', label: 'RL', x: 380, y: 60, rot: 90, props: {resistance: 2000}},
        {id: 'am1', type: 'AMMETER', label: 'Iout', x: 380, y: 160, rot: 90},
        {id: 'q1', type: 'NPN', label: 'Q1', x: 200, y: 240, flip: true, props: Object.assign({}, NPN_BC547, NPN_FLAT)},
        {id: 'q2', type: 'NPN', label: 'Q2', x: 360, y: 240, props: Object.assign({}, NPN_BC547, NPN_FLAT)},
        {id: 'gnd', type: 'GROUND', x: 280, y: 360},
    ], ['v1:p>rr:a', 'v1:p>rl:a', 'rr:b>q1:c', 'rr:b>q1:b', 'q1:b>q2:b', 'q1:e>gnd:gnd', 'q2:e>gnd:gnd',
        'v1:n>gnd:gnd', 'rl:b>am1:p', 'q2:c>am1:n']),
    'mosfet_switch': () => build('mosfet_switch', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'Vdd', x: 60, y: 160, rot: 90, props: {voltage: 10}},
        {id: 'v2', type: 'VOLTAGE_SOURCE', label: 'Vgs', x: 180, y: 220, rot: 90, props: {voltage: 5}},
        {id: 'rd', type: 'RESISTOR', label: 'RD', x: 340, y: 60, rot: 90, props: {resistance: 1000}},
        {id: 'm1', type: 'NMOS', label: 'M1', x: 320, y: 180, props: Object.assign({}, MOS_2N7000, {model: '2N7000'})},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vds', x: 480, y: 190, rot: 90},
        {id: 'gnd', type: 'GROUND', x: 340, y: 320},
    ], ['v1:p>rd:a', 'rd:b>m1:d', 'v2:p>m1:g', 'm1:s>gnd:gnd', 'v1:n>gnd:gnd', 'v2:n>gnd:gnd', 'm1:d>vm1:p', 'm1:s>vm1:n']),
    'cmos_inverter': () => build('cmos_inverter', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'Vdd', x: 60, y: 160, rot: 90, props: {voltage: 5}},
        {id: 'v2', type: 'VOLTAGE_SOURCE', label: 'Vin', x: 180, y: 220, rot: 90, props: {voltage: 2.5}},
        {id: 'mp', type: 'PMOS', label: 'M1', x: 320, y: 80, rot: 180, flip: true,
            props: Object.assign({}, MOS_P, {model: undefined})},
        {id: 'mn', type: 'NMOS', label: 'M2', x: 320, y: 220, props: Object.assign({}, MOS_N, {model: undefined})},
        {id: 'rl', type: 'RESISTOR', label: 'RL', x: 480, y: 220, rot: 90, props: {resistance: 100000}},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vout', x: 600, y: 230, rot: 90},
        {id: 'gnd', type: 'GROUND', x: 340, y: 360},
    ], ['v1:p>mp:s', 'v2:p>mp:g', 'v2:p>mn:g', 'mp:d>mn:d', 'mn:s>gnd:gnd', 'mp:d>rl:a', 'rl:b>gnd:gnd',
        'v1:n>gnd:gnd', 'v2:n>gnd:gnd', 'mp:d>vm1:p', 'mn:s>vm1:n']),

    'rc_charge': () => build('rc_charge', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 140, rot: 90, props: {voltage: 5}},
        {id: 's1', type: 'SWITCH_TIMED', label: 'S1', x: 140, y: 40, props: {closed: 0, t1: 0.001, t2: -1}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 280, y: 40, props: {resistance: 1000}},
        {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 420, y: 120, rot: 90, props: {capacitance: 1e-6}},
        {id: 'gnd', type: 'GROUND', x: 60, y: 260},
    ], ['v1:p>s1:a', 's1:b>r1:a', 'r1:b>c1:a', 'c1:b>v1:n', 'v1:n>gnd:gnd'],
    {tstop: 0.008, dt: 1e-5, method: 'trap', ic: 'zero', probes: ['v:c1', 'i:c1']}),
    'rc_discharge': () => build('rc_discharge', [
        {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 60, y: 120, rot: 90, props: {capacitance: 1e-6, v0: 5}},
        {id: 's1', type: 'SWITCH_TIMED', label: 'S1', x: 180, y: 40, props: {closed: 0, t1: 0.001, t2: -1}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 320, y: 120, rot: 90, props: {resistance: 1000}},
        {id: 'gnd', type: 'GROUND', x: 60, y: 260},
    ], ['c1:a>s1:a', 's1:b>r1:a', 'r1:b>c1:b', 'c1:b>gnd:gnd'],
    {tstop: 0.008, dt: 1e-5, method: 'trap', ic: 'explicit', probes: ['v:c1', 'i:r1']}),
    'rl_rise': () => build('rl_rise', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 140, rot: 90, props: {voltage: 5}},
        {id: 's1', type: 'SWITCH_TIMED', label: 'S1', x: 140, y: 40, props: {closed: 0, t1: 0.001, t2: -1}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 280, y: 40, props: {resistance: 100}},
        {id: 'l1', type: 'INDUCTOR', label: 'L1', x: 420, y: 120, rot: 90, props: {inductance: 0.1}},
        {id: 'gnd', type: 'GROUND', x: 60, y: 260},
    ], ['v1:p>s1:a', 's1:b>r1:a', 'r1:b>l1:a', 'l1:b>v1:n', 'v1:n>gnd:gnd'],
    {tstop: 0.008, dt: 1e-5, method: 'trap', ic: 'zero', probes: ['i:l1', 'v:l1']}),
    'rlc_ringing': () => build('rlc_ringing', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 140, rot: 90, props: {voltage: 5}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 160, y: 40, props: {resistance: 10}},
        {id: 'l1', type: 'INDUCTOR', label: 'L1', x: 300, y: 40, props: {inductance: 0.01}},
        {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 440, y: 120, rot: 90, props: {capacitance: 1e-5}},
        {id: 'gnd', type: 'GROUND', x: 60, y: 260},
    ], ['v1:p>r1:a', 'r1:b>l1:a', 'l1:b>c1:a', 'c1:b>v1:n', 'v1:n>gnd:gnd'],
    {tstop: 0.005, dt: 2e-6, method: 'trap', ic: 'zero', probes: ['v:c1', 'i:l1']}),
    'rc_lowpass': () => build('rc_lowpass', [
        {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 60, y: 140, rot: 90, props: {shape: 0, amplitude: 5, frequency: 159.155}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 180, y: 40, props: {resistance: 1000}},
        {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 340, y: 120, rot: 90, props: {capacitance: 1e-6}},
        {id: 'gnd', type: 'GROUND', x: 60, y: 260},
    ], ['w1:p>r1:a', 'r1:b>c1:a', 'c1:b>w1:n', 'w1:n>gnd:gnd'],
    {tstop: 0.02, dt: 2e-5, method: 'trap', ic: 'zero', probes: ['v:w1', 'v:c1']}),
    'half_wave_rectifier': () => build('half_wave_rectifier', [
        {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 60, y: 140, rot: 90, props: {shape: 0, amplitude: 10, frequency: 50}},
        {id: 'd1', type: 'DIODE', label: 'D1', x: 180, y: 40, props: Object.assign({}, DIODE_1N4148)},
        {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 320, y: 120, rot: 90, props: {capacitance: 1e-4}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 460, y: 120, rot: 90, props: {resistance: 1000}},
        {id: 'gnd', type: 'GROUND', x: 60, y: 260},
    ], ['w1:p>d1:a', 'd1:k>c1:a', 'd1:k>r1:a', 'c1:b>w1:n', 'r1:b>w1:n', 'w1:n>gnd:gnd'],
    {tstop: 0.06, dt: 5e-5, method: 'be', ic: 'zero', probes: ['v:w1', 'v:r1']}),
    'bridge_rectifier': () => build('bridge_rectifier', [
        {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 60, y: 160, rot: 90, props: {shape: 0, amplitude: 12, frequency: 50}},
        {id: 'd1', type: 'DIODE', label: 'D1', x: 200, y: 60, rot: 270, props: Object.assign({}, DIODE_1N4148)},
        {id: 'd3', type: 'DIODE', label: 'D3', x: 200, y: 220, rot: 270, props: Object.assign({}, DIODE_1N4148)},
        {id: 'd2', type: 'DIODE', label: 'D2', x: 340, y: 60, rot: 270, props: Object.assign({}, DIODE_1N4148)},
        {id: 'd4', type: 'DIODE', label: 'D4', x: 340, y: 220, rot: 270, props: Object.assign({}, DIODE_1N4148)},
        {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 480, y: 140, rot: 90, props: {capacitance: 2e-4}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 620, y: 140, rot: 90, props: {resistance: 470}},
        {id: 'gnd', type: 'GROUND', x: 480, y: 340},
    ], ['w1:p>d1:a', 'w1:n>d2:a', 'd1:k>c1:a', 'd2:k>c1:a', 'c1:a>r1:a', 'gnd:gnd>d3:a', 'gnd:gnd>d4:a', 'd3:k>w1:p',
        'd4:k>w1:n', 'c1:b>gnd:gnd', 'r1:b>gnd:gnd'],
    {tstop: 0.04, dt: 5e-5, method: 'be', ic: 'zero', probes: ['v:w1', 'v:r1']}),
    'flyback_diode': () => build('flyback_diode', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 160, rot: 90, props: {voltage: 12}},
        {id: 's1', type: 'SWITCH_TIMED', label: 'S1', x: 160, y: 40, props: {closed: 1, t1: 0.002, t2: -1}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 320, y: 100, rot: 90, props: {resistance: 40}},
        {id: 'l1', type: 'INDUCTOR', label: 'L1', x: 320, y: 220, rot: 90, props: {inductance: 0.05}},
        {id: 'd1', type: 'DIODE', label: 'D1', x: 460, y: 160, rot: 270, props: Object.assign({}, DIODE_1N4148, {maxCurrent: 1})},
        {id: 'gnd', type: 'GROUND', x: 60, y: 340},
    ], ['v1:p>s1:a', 's1:b>r1:a', 'r1:b>l1:a', 'l1:b>v1:n', 'v1:n>gnd:gnd', 'l1:b>d1:a', 'd1:k>r1:a'],
    {tstop: 0.008, dt: 2e-5, method: 'trap', ic: 'dc', probes: ['i:l1', 'v:s1']}),
    'transistor_relay': () => build('transistor_relay', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 60, y: 180, rot: 90, props: {voltage: 12}},
        {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 160, y: 300, rot: 90,
            props: {shape: 3, amplitude: 5, frequency: 200, duty: 0.5}},
        {id: 'l1', type: 'INDUCTOR', label: 'L1', x: 380, y: 60, rot: 90, props: {inductance: 0.02}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 380, y: 160, rot: 90, props: {resistance: 200}},
        {id: 'd1', type: 'DIODE', label: 'D1', x: 520, y: 110, rot: 270, props: Object.assign({}, DIODE_1N4148, {maxCurrent: 1})},
        {id: 'rb', type: 'RESISTOR', label: 'RB', x: 240, y: 280, props: {resistance: 4700}},
        {id: 'q1', type: 'NPN', label: 'Q1', x: 360, y: 260, props: Object.assign({}, NPN_BC547)},
        {id: 'gnd', type: 'GROUND', x: 380, y: 400},
    ], ['v1:p>l1:a', 'l1:b>r1:a', 'r1:b>q1:c', 'v1:p>d1:k', 'q1:c>d1:a', 'q1:e>gnd:gnd', 'w1:p>rb:a', 'rb:b>q1:b', 'w1:n>gnd:gnd',
        'v1:n>gnd:gnd'],
    {tstop: 0.01, dt: 2e-5, method: 'be', ic: 'zero', probes: ['v:w1', 'i:l1']}),
};

// Frequency range of the Bode plot of the AC exercises.
const AC_SWEEP = {fstart: 10, fstop: 100000, perDecade: 40};
Object.assign(BUILDERS, {
'ac_rc_lowpass': () => build('ac_rc_lowpass', [
    {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 60, y: 140, rot: 90, props: {shape: 0, amplitude: 5, frequency: 1591.55}},
    {id: 'r1', type: 'RESISTOR', label: 'R1', x: 180, y: 40, props: {resistance: 1000}},
    {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 340, y: 120, rot: 90, props: {capacitance: 1e-7}},
    {id: 'gnd', type: 'GROUND', x: 60, y: 260},
], ['w1:p>r1:a', 'r1:b>c1:a', 'c1:b>w1:n', 'w1:n>gnd:gnd'],
{tstop: 0.003, dt: 2e-6, method: 'trap', ic: 'zero', probes: ['v:w1', 'v:c1']},
Object.assign({frequency: 1591.55, out: 'v:c1', phasors: ['v:w1', 'v:r1', 'v:c1']}, AC_SWEEP)),
'ac_cr_highpass': () => build('ac_cr_highpass', [
    {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 60, y: 140, rot: 90, props: {shape: 0, amplitude: 5, frequency: 1591.55}},
    {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 180, y: 40, props: {capacitance: 1e-7}},
    {id: 'r1', type: 'RESISTOR', label: 'R1', x: 340, y: 120, rot: 90, props: {resistance: 1000}},
    {id: 'gnd', type: 'GROUND', x: 60, y: 260},
], ['w1:p>c1:a', 'c1:b>r1:a', 'r1:b>w1:n', 'w1:n>gnd:gnd'],
{tstop: 0.003, dt: 2e-6, method: 'trap', ic: 'zero', probes: ['v:w1', 'v:r1']},
Object.assign({frequency: 1591.55, out: 'v:r1', phasors: ['v:w1', 'v:c1', 'v:r1']}, AC_SWEEP)),
'ac_series_resonance': () => build('ac_series_resonance', [
    {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 60, y: 140, rot: 90, props: {shape: 0, amplitude: 10, frequency: 1591.55}},
    {id: 'r1', type: 'RESISTOR', label: 'R1', x: 160, y: 40, props: {resistance: 10}},
    {id: 'l1', type: 'INDUCTOR', label: 'L1', x: 300, y: 40, props: {inductance: 0.01}},
    {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 440, y: 120, rot: 90, props: {capacitance: 1e-6}},
    {id: 'gnd', type: 'GROUND', x: 60, y: 260},
], ['w1:p>r1:a', 'r1:b>l1:a', 'l1:b>c1:a', 'c1:b>w1:n', 'w1:n>gnd:gnd'],
{tstop: 0.004, dt: 4e-6, method: 'trap', ic: 'zero', probes: ['v:w1', 'v:c1']},
{frequency: 1591.55, out: 'v:c1', phasors: ['v:w1', 'v:l1', 'v:c1'], fstart: 100, fstop: 100000, perDecade: 100}),
'ac_bandpass': () => build('ac_bandpass', [
    {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 60, y: 140, rot: 90, props: {shape: 0, amplitude: 5, frequency: 5033}},
    {id: 'l1', type: 'INDUCTOR', label: 'L1', x: 160, y: 40, props: {inductance: 0.01}},
    {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 300, y: 40, props: {capacitance: 1e-7}},
    {id: 'r1', type: 'RESISTOR', label: 'R1', x: 440, y: 120, rot: 90, props: {resistance: 47}},
    {id: 'gnd', type: 'GROUND', x: 60, y: 260},
], ['w1:p>l1:a', 'l1:b>c1:a', 'c1:b>r1:a', 'r1:b>w1:n', 'w1:n>gnd:gnd'],
{tstop: 0.002, dt: 2e-6, method: 'trap', ic: 'zero', probes: ['v:w1', 'v:r1']},
{frequency: 5033, out: 'v:r1', phasors: ['v:w1', 'v:l1', 'v:c1', 'v:r1'], fstart: 100, fstop: 100000, perDecade: 100}),
'ac_parallel_resonance': () => build('ac_parallel_resonance', [
    {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 60, y: 140, rot: 90, props: {shape: 0, amplitude: 5, frequency: 1591.55}},
    {id: 'r1', type: 'RESISTOR', label: 'R1', x: 160, y: 40, props: {resistance: 1000}},
    {id: 'l1', type: 'INDUCTOR', label: 'L1', x: 300, y: 120, rot: 90, props: {inductance: 0.01}},
    {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 440, y: 120, rot: 90, props: {capacitance: 1e-6}},
    {id: 'gnd', type: 'GROUND', x: 60, y: 260},
], ['w1:p>r1:a', 'r1:b>l1:a', 'r1:b>c1:a', 'l1:b>w1:n', 'c1:b>w1:n', 'w1:n>gnd:gnd'],
{tstop: 0.004, dt: 4e-6, method: 'trap', ic: 'zero', probes: ['v:w1', 'v:l1']},
{frequency: 1591.55, out: 'v:l1', phasors: ['v:w1', 'i:w1', 'i:l1', 'i:c1'], fstart: 100, fstop: 100000, perDecade: 100}),
'ac_wien_bridge': () => build('ac_wien_bridge', [
    {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 60, y: 140, rot: 90, props: {shape: 0, amplitude: 9, frequency: 1591.55}},
    {id: 'r1', type: 'RESISTOR', label: 'R1', x: 160, y: 40, props: {resistance: 1000}},
    {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 300, y: 40, props: {capacitance: 1e-7}},
    {id: 'r2', type: 'RESISTOR', label: 'R2', x: 440, y: 120, rot: 90, props: {resistance: 1000}},
    {id: 'c2', type: 'CAPACITOR', label: 'C2', x: 580, y: 120, rot: 90, props: {capacitance: 1e-7}},
    {id: 'gnd', type: 'GROUND', x: 60, y: 260},
], ['w1:p>r1:a', 'r1:b>c1:a', 'c1:b>r2:a', 'c1:b>c2:a', 'r2:b>w1:n', 'c2:b>w1:n', 'w1:n>gnd:gnd'],
{tstop: 0.003, dt: 2e-6, method: 'trap', ic: 'zero', probes: ['v:w1', 'v:r2']},
Object.assign({frequency: 1591.55, out: 'v:r2', phasors: ['v:w1', 'v:r2']}, AC_SWEEP)),
'ac_coil_pf': () => build('ac_coil_pf', [
    {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 60, y: 140, rot: 90, props: {shape: 0, amplitude: 325, frequency: 50}},
    {id: 'r1', type: 'RESISTOR', label: 'R1', x: 180, y: 40, props: {resistance: 30}},
    {id: 'l1', type: 'INDUCTOR', label: 'L1', x: 340, y: 120, rot: 90, props: {inductance: 0.1}},
    {id: 'gnd', type: 'GROUND', x: 60, y: 260},
], ['w1:p>r1:a', 'r1:b>l1:a', 'l1:b>w1:n', 'w1:n>gnd:gnd'],
{tstop: 0.06, dt: 5e-5, method: 'trap', ic: 'zero', probes: ['v:w1', 'i:w1']},
{frequency: 50, out: 'v:l1', phasors: ['v:w1', 'v:r1', 'v:l1', 'i:w1'], fstart: 1, fstop: 1000, perDecade: 40}),
'ac_pf_correction': () => build('ac_pf_correction', [
    {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 60, y: 140, rot: 90, props: {shape: 0, amplitude: 325, frequency: 50}},
    {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 200, y: 120, rot: 90, props: {capacitance: 4.7e-5}},
    {id: 'r1', type: 'RESISTOR', label: 'R1', x: 340, y: 80, rot: 90, props: {resistance: 30}},
    {id: 'l1', type: 'INDUCTOR', label: 'L1', x: 340, y: 180, rot: 90, props: {inductance: 0.1}},
    {id: 'gnd', type: 'GROUND', x: 60, y: 300},
], ['w1:p>r1:a', 'r1:b>l1:a', 'l1:b>w1:n', 'w1:p>c1:a', 'c1:b>w1:n', 'w1:n>gnd:gnd'],
{tstop: 0.06, dt: 5e-5, method: 'trap', ic: 'zero', probes: ['v:w1', 'i:w1']},
{frequency: 50, out: 'v:l1', phasors: ['v:w1', 'i:w1', 'i:l1', 'i:c1'], fstart: 1, fstop: 1000, perDecade: 40}),
'three_star_balanced': () => build('three_star_balanced', [
    {id: 's', type: 'THREE_PHASE_SOURCE', label: 'G1', x: 60, y: 80, props: {vline: 400, frequency: 50, sequence: 0, delta: 0}},
    {id: 'l', type: 'THREE_PHASE_LOAD', label: 'Z1', x: 360, y: 80, props: {resistance: 100, delta: 0}},
    {id: 'gnd', type: 'GROUND', x: 80, y: 240},
], ['s:a>l:a', 's:b>l:b', 's:c>l:c', 's:n>l:n', 's:n>gnd:gnd'], null,
{frequency: 50, out: 'v:l:a', phasors: ['v:s:a', 'v:s:b', 'v:s:c', 'i:s:a'], fstart: 1, fstop: 1000, perDecade: 20}),
'three_delta_load': () => build('three_delta_load', [
    {id: 's', type: 'THREE_PHASE_SOURCE', label: 'G1', x: 60, y: 80, props: {vline: 400, frequency: 50, sequence: 0, delta: 0}},
    {id: 'l', type: 'THREE_PHASE_LOAD', label: 'Z1', x: 360, y: 80, props: {resistance: 100, inductance: 0.1, delta: 1}},
    {id: 'gnd', type: 'GROUND', x: 80, y: 240},
], ['s:a>l:a', 's:b>l:b', 's:c>l:c', 's:n>gnd:gnd'], null,
{frequency: 50, out: 'v:l:a', phasors: ['v:l:a', 'i:l:pa', 'i:l:a', 'v:l:bc'], fstart: 1, fstop: 1000, perDecade: 20}),
'three_unbalanced': () => build('three_unbalanced', [
    {id: 's', type: 'THREE_PHASE_SOURCE', label: 'G1', x: 60, y: 100, props: {vline: 400, frequency: 50, sequence: 0, delta: 0}},
    {id: 'ra', type: 'RESISTOR', label: 'Ra', x: 280, y: 60, props: {resistance: 50}},
    {id: 'rb', type: 'RESISTOR', label: 'Rb', x: 280, y: 140, props: {resistance: 100}},
    {id: 'rc', type: 'RESISTOR', label: 'Rc', x: 280, y: 220, props: {resistance: 200}},
    {id: 'sw', type: 'SWITCH', label: 'S1', x: 300, y: 320, props: {closed: 1}},
    {id: 'am', type: 'AMMETER', label: 'AN', x: 180, y: 320},
    {id: 'gnd', type: 'GROUND', x: 80, y: 260},
], ['s:a>ra:a', 's:b>rb:a', 's:c>rc:a', 'ra:b>rb:b', 'rb:b>rc:b', 'rc:b>sw:b', 'sw:a>am:n', 'am:p>s:n', 's:n>gnd:gnd'], null,
{frequency: 50, out: 'v:ra', phasors: ['v:s:a', 'v:s:b', 'v:s:c', 'i:s:n'], fstart: 1, fstop: 1000, perDecade: 20}),
'three_two_wattmeter': () => build('three_two_wattmeter', [
    {id: 's', type: 'THREE_PHASE_SOURCE', label: 'G1', x: 60, y: 100, props: {vline: 400, frequency: 50, sequence: 0, delta: 0}},
    {id: 'w1', type: 'WATTMETER', label: 'W1', x: 240, y: 40},
    {id: 'w2', type: 'WATTMETER', label: 'W2', x: 240, y: 220},
    {id: 'l', type: 'THREE_PHASE_LOAD', label: 'Z1', x: 460, y: 100, props: {resistance: 40, inductance: 0.1, delta: 0}},
    {id: 'gnd', type: 'GROUND', x: 80, y: 280},
], ['s:a>w1:ip', 'w1:in>l:a', 's:b>w2:ip', 'w2:in>l:b', 's:c>l:c', 'w1:vp>s:a', 'w1:vn>s:c', 'w2:vp>s:b', 'w2:vn>s:c',
    's:n>gnd:gnd'], null,
{frequency: 50, out: 'v:l:a', phasors: ['v:s:a', 'i:s:a', 'v:s:ab', 'i:s:b'], fstart: 1, fstop: 1000, perDecade: 20}),
'three_pf_correction': () => build('three_pf_correction', [
    {id: 's', type: 'THREE_PHASE_SOURCE', label: 'G1', x: 60, y: 140, props: {vline: 400, frequency: 50, sequence: 0, delta: 0}},
    {id: 'l', type: 'THREE_PHASE_LOAD', label: 'Z1', x: 360, y: 40, props: {resistance: 20, inductance: 0.05, delta: 0}},
    {id: 'lc', type: 'THREE_PHASE_LOAD', label: 'C1', x: 360, y: 240, props: {resistance: 0.1, capacitance: 0.000025, delta: 1}},
    {id: 'gnd', type: 'GROUND', x: 80, y: 300},
], ['s:a>l:a', 's:b>l:b', 's:c>l:c', 's:a>lc:a', 's:b>lc:b', 's:c>lc:c', 's:n>l:n', 's:n>gnd:gnd'], null,
{frequency: 50, out: 'v:l:a', phasors: ['v:s:a', 'i:s:a', 'i:l:a', 'i:lc:a'], fstart: 1, fstop: 1000, perDecade: 20}),
'ac_transformer': () => build('ac_transformer', [
    {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 60, y: 120, rot: 90, props: {shape: 0, amplitude: 10, frequency: 1000}},
    {id: 'r1', type: 'RESISTOR', label: 'R1', x: 160, y: 60, props: {resistance: 10}},
    {id: 't1', type: 'TRANSFORMER', label: 'T1', x: 320, y: 100, props: {l1: 1, ratio: 2, k: 0.99, ideal: 0}},
    {id: 'rl', type: 'RESISTOR', label: 'RL', x: 480, y: 100, rot: 90, props: {resistance: 100}},
    {id: 'gnd', type: 'GROUND', x: 60, y: 240},
    {id: 'gnd2', type: 'GROUND', x: 480, y: 240},
], ['w1:p>r1:a', 'r1:b>t1:p1', 't1:p2>w1:n', 't1:s1>rl:a', 'rl:b>t1:s2', 'rl:b>gnd2:gnd', 'w1:n>gnd:gnd'],
{tstop: 0.004, dt: 4e-6, method: 'trap', ic: 'zero', probes: ['v:w1', 'v:rl']},
{frequency: 1000, out: 'v:t1:s', phasors: ['v:w1', 'v:t1', 'v:t1:s', 'i:t1'], fstart: 10, fstop: 100000, perDecade: 40}),
});

// Operational amplifier and amplifier exercises (phase D).
const amp = (id, label, x, y, props = {}) => ({id, type: 'OPAMP', label, x, y, props});
const vsrc = (id, label, x, y, voltage, rot = 90) => ({id, type: 'VOLTAGE_SOURCE', label, x, y, rot, props: {voltage}});
const res = (id, label, x, y, resistance, rot = 0, flip = false) =>
    Object.assign({id, type: 'RESISTOR', label, x, y, props: {resistance}}, rot ? {rot} : {}, flip ? {flip} : {});
const cap = (id, label, x, y, capacitance, rot = 0) =>
    Object.assign({id, type: 'CAPACITOR', label, x, y, props: {capacitance}}, rot ? {rot} : {});
const ind = (id, label, x, y, inductance, rot = 0) =>
    Object.assign({id, type: 'INDUCTOR', label, x, y, props: {inductance}}, rot ? {rot} : {});
const gnd = (id, x, y) => ({id, type: 'GROUND', x, y});
const vmeter = (id, label, x, y, rot = 90) => Object.assign({id, type: 'VOLTMETER', label, x, y}, rot ? {rot} : {});
const gen = (id, label, x, y, props, rot = 90) => Object.assign({id, type: 'WAVE_SOURCE', label, x, y, props}, rot ? {rot} : {});
const MOS_BRIDGE = {vth: 2, k: 0.5, lambda: 0};
const bridge = (type, id, label, x, y, extra = {}) =>
    Object.assign({id, type, label, x, y, props: Object.assign({}, MOS_BRIDGE)}, extra);
const BJT_CE = {model: 'BC547', is: 7e-15, bf: 300, br: 5, va: 80, temp: 27};
const AMP_AC = {fstart: 10, fstop: 1000000, perDecade: 20};
Object.assign(BUILDERS, {
'opamp_inverting': () => build('opamp_inverting', [
    vsrc('v1', 'V1', 60, 180, 1), res('r1', 'R1', 180, 120, 1000), res('r2', 'R2', 360, 60, 10000), amp('u1', 'U1', 360, 140),
    vmeter('vm1', 'Vout', 540, 180), gnd('gnd', 60, 280), gnd('gnd2', 320, 260), gnd('gnd3', 540, 280),
], ['v1:p>r1:a', 'r1:b>u1:inn', 'r2:a>u1:inn', 'r2:b>u1:out', 'u1:inp>gnd2:gnd', 'v1:n>gnd:gnd', 'u1:out>vm1:p',
    'vm1:n>gnd3:gnd']),
'opamp_noninverting': () => build('opamp_noninverting', [
    vsrc('v1', 'V1', 60, 200, 0.5), res('r1', 'R1', 200, 180, 1000, 270), res('r2', 'R2', 360, 60, 10000),
    amp('u1', 'U1', 360, 140), vmeter('vm1', 'Vout', 540, 180), gnd('gnd', 60, 300), gnd('gnd2', 200, 300),
    gnd('gnd3', 540, 300),
], ['v1:p>u1:inp', 'r1:b>u1:inn', 'r1:a>gnd2:gnd', 'r2:a>u1:inn', 'r2:b>u1:out', 'v1:n>gnd:gnd', 'u1:out>vm1:p',
    'vm1:n>gnd3:gnd']),
'opamp_follower': () => build('opamp_follower', [
    vsrc('v1', 'V1', 60, 160, 6), res('r1', 'R1', 180, 60, 10000, 90), res('r2', 'R2', 180, 200, 10000, 90),
    vmeter('vm2', 'VA', 280, 210), amp('u1', 'U1', 400, 120), res('rl', 'RL', 560, 200, 100, 90),
    vmeter('vm1', 'Vout', 680, 210), gnd('gnd', 60, 320), gnd('gnd2', 180, 320), gnd('gnd3', 560, 320), gnd('gnd4', 680, 320),
], ['v1:p>r1:a', 'r1:b>r2:a', 'r2:b>gnd2:gnd', 'r1:b>u1:inp', 'u1:inn>u1:out', 'u1:out>rl:a', 'rl:b>gnd3:gnd',
    'u1:out>vm1:p', 'vm1:n>gnd4:gnd', 'v1:n>gnd:gnd', 'r1:b>vm2:p', 'vm2:n>gnd4:gnd']),
'opamp_summing': () => build('opamp_summing', [
    vsrc('v1', 'V1', 60, 100, 1), vsrc('v2', 'V2', 60, 220, 0.5), res('r1', 'R1', 180, 100, 10000),
    res('r2', 'R2', 180, 220, 5000), res('rf', 'Rf', 360, 60, 10000), amp('u1', 'U1', 360, 140),
    vmeter('vm1', 'Vout', 540, 180), gnd('gnd', 60, 320), gnd('gnd2', 320, 260), gnd('gnd3', 540, 280),
], ['v1:p>r1:a', 'r1:b>u1:inn', 'v2:p>r2:a', 'r2:b>u1:inn', 'rf:a>u1:inn', 'rf:b>u1:out', 'u1:inp>gnd2:gnd', 'v1:n>gnd:gnd',
    'v2:n>gnd:gnd', 'u1:out>vm1:p', 'vm1:n>gnd3:gnd']),
'opamp_difference': () => build('opamp_difference', [
    vsrc('v1', 'V1', 60, 100, 1), vsrc('v2', 'V2', 60, 260, 3), res('r1', 'R1', 180, 140, 10000),
    res('r2', 'R2', 360, 60, 10000), res('r3', 'R3', 180, 200, 10000), res('r4', 'R4', 300, 280, 10000, 90),
    amp('u1', 'U1', 360, 140), vmeter('vm1', 'Vout', 540, 180),
    gnd('gnd', 140, 180), gnd('gnd2', 60, 360), gnd('gnd3', 300, 380), gnd('gnd4', 540, 280),
], ['v1:p>r1:a', 'r1:b>u1:inn', 'r2:a>u1:inn', 'r2:b>u1:out', 'v2:p>r3:a', 'r3:b>u1:inp', 'r4:a>u1:inp', 'r4:b>gnd3:gnd',
    'v1:n>gnd:gnd', 'v2:n>gnd2:gnd', 'u1:out>vm1:p', 'vm1:n>gnd4:gnd']),
'opamp_comparator': () => build('opamp_comparator', [
    vsrc('v2', 'Vref', 60, 80, 1), gen('w1', 'G1', 60, 200, {shape: 0, amplitude: 5, frequency: 100}),
    amp('u1', 'U1', 260, 120), res('rl', 'RL', 440, 160, 10000, 90), gnd('gnd', 60, 300), gnd('gnd2', 440, 280),
], ['v2:p>u1:inn', 'w1:p>u1:inp', 'v2:n>gnd:gnd', 'w1:n>gnd:gnd', 'u1:out>rl:a', 'rl:b>gnd2:gnd'],
{tstop: 0.02, dt: 1e-4, method: 'be', ic: 'zero', probes: ['v:w1', 'v:u1']}),
'opamp_schmitt': () => build('opamp_schmitt', [
    gen('w1', 'G1', 60, 100, {shape: 0, amplitude: 10, frequency: 100}), amp('u1', 'U1', 320, 100),
    res('r1', 'R1', 200, 220, 1000, 270), res('r2', 'R2', 320, 240, 1000), gnd('gnd', 60, 200), gnd('gnd2', 200, 340),
], ['w1:p>u1:inn', 'w1:n>gnd:gnd', 'u1:out>r2:b', 'r2:a>u1:inp', 'r1:b>u1:inp', 'r1:a>gnd2:gnd'],
{tstop: 0.02, dt: 1e-4, method: 'be', ic: 'zero', probes: ['v:w1', 'v:u1']}),
'opamp_integrator': () => build('opamp_integrator', [
    gen('w1', 'G1', 60, 180, {shape: 1, amplitude: 1, frequency: 500}), res('r1', 'R1', 180, 120, 10000),
    cap('c1', 'C1', 360, 60, 1e-8), amp('u1', 'U1', 360, 140), gnd('gnd', 60, 280), gnd('gnd2', 320, 260),
], ['w1:p>r1:a', 'r1:b>u1:inn', 'c1:a>u1:inn', 'c1:b>u1:out', 'u1:inp>gnd2:gnd', 'w1:n>gnd:gnd'],
{tstop: 0.006, dt: 1e-5, method: 'be', ic: 'zero', probes: ['v:w1', 'v:u1']}),
'opamp_differentiator': () => build('opamp_differentiator', [
    gen('w1', 'G1', 60, 180, {shape: 2, amplitude: 1, frequency: 100, phase: 90}), cap('c1', 'C1', 180, 120, 1e-7),
    res('r1', 'R1', 360, 60, 100000), amp('u1', 'U1', 360, 140), gnd('gnd', 60, 280), gnd('gnd2', 320, 260),
], ['w1:p>c1:a', 'c1:b>u1:inn', 'r1:a>u1:inn', 'r1:b>u1:out', 'u1:inp>gnd2:gnd', 'w1:n>gnd:gnd'],
{tstop: 0.02, dt: 2e-5, method: 'be', ic: 'zero', probes: ['v:w1', 'v:u1']}),
'opamp_active_lowpass': () => build('opamp_active_lowpass', [
    gen('w1', 'G1', 60, 240, {shape: 0, amplitude: 1, frequency: 1000}), res('r1', 'R1', 180, 200, 10000),
    res('r2', 'R2', 360, 140, 10000), cap('c1', 'C1', 360, 60, 1.59e-8), amp('u1', 'U1', 360, 220), gnd('gnd', 60, 340),
    gnd('gnd2', 320, 340),
], ['w1:p>r1:a', 'r1:b>u1:inn', 'r2:a>u1:inn', 'r2:b>u1:out', 'c1:a>u1:inn', 'c1:b>u1:out', 'u1:inp>gnd2:gnd',
    'w1:n>gnd:gnd'],
{tstop: 0.004, dt: 4e-6, method: 'trap', ic: 'zero', probes: ['v:w1', 'v:u1']},
Object.assign({frequency: 1000, out: 'v:u1', phasors: ['v:w1', 'v:u1']}, AMP_AC)),
'ce_amplifier': () => build('ce_amplifier', [
    vsrc('vcc', 'Vcc', 60, 120, 12), gen('vs', 'Vs', 60, 280, {shape: 0, amplitude: 0.01, frequency: 1000}),
    cap('ci', 'Ci', 140, 220, 1e-5), res('r1', 'R1', 260, 80, 47000, 90), res('r2', 'R2', 260, 280, 10000, 90),
    res('rc', 'Rc', 420, 60, 2200, 90),
    {id: 'q1', type: 'NPN', label: 'Q1', x: 400, y: 200, props: Object.assign({}, BJT_CE)},
    res('re', 'Re', 420, 320, 470, 90), cap('ce', 'Ce', 520, 320, 1e-4, 90),
    cap('co', 'Co', 520, 160, 1e-5), res('rl', 'RL', 660, 220, 10000, 90),
    gnd('gnd', 60, 200), gnd('gnd5', 60, 380), gnd('gnd2', 260, 420), gnd('gnd3', 420, 440), gnd('gnd4', 660, 360),
], ['vcc:p>r1:a', 'vcc:p>rc:a', 'r1:b>q1:b', 'r1:b>r2:a', 'r2:b>gnd2:gnd', 'rc:b>q1:c', 'q1:e>re:a', 're:b>gnd3:gnd',
    'q1:e>ce:a', 'ce:b>gnd3:gnd', 'vcc:n>gnd:gnd', 'vs:p>ci:a', 'ci:b>q1:b', 'vs:n>gnd5:gnd', 'q1:c>co:a', 'co:b>rl:a',
    'rl:b>gnd4:gnd'],
{tstop: 0.004, dt: 5e-6, method: 'be', ic: 'dc', probes: ['v:vs', 'v:rl']},
Object.assign({frequency: 1000, out: 'v:rl', phasors: ['v:vs', 'v:rl']}, AMP_AC)),
'cs_amplifier': () => build('cs_amplifier', [
    vsrc('vdd', 'Vdd', 60, 100, 12), gen('vs', 'Vs', 60, 260, {shape: 0, amplitude: 0.05, frequency: 1000}),
    cap('ci', 'Ci', 140, 220, 1e-5), res('rg', 'Rg', 260, 260, 100000, 270), vsrc('vg', 'Vg', 260, 360, 3),
    res('rd', 'Rd', 400, 80, 1000, 90),
    {id: 'm1', type: 'NMOS', label: 'M1', x: 380, y: 200, props: {vth: 2, k: 0.01, lambda: 0.01}},
    gnd('gnd', 60, 180), gnd('gnd4', 60, 360), gnd('gnd2', 260, 440), gnd('gnd3', 400, 320),
], ['vdd:p>rd:a', 'rd:b>m1:d', 'm1:s>gnd3:gnd', 'vg:p>rg:a', 'rg:b>m1:g', 'vs:p>ci:a', 'ci:b>m1:g', 'vs:n>gnd4:gnd',
    'vg:n>gnd2:gnd', 'vdd:n>gnd:gnd'],
{tstop: 0.004, dt: 5e-6, method: 'be', ic: 'dc', probes: ['v:vs', 'n:m1:d']},
Object.assign({frequency: 1000, out: 'n:m1:d', phasors: ['v:vs', 'n:m1:d']}, AMP_AC)),
'h_bridge': () => build('h_bridge', [
    vsrc('vcc', 'Vcc', 60, 120, 12),
    gen('ga', 'GA', 160, 240, {shape: 3, amplitude: 12, frequency: 100, duty: 0.5}),
    bridge('PMOS', 'mp1', 'P1', 260, 80, {rot: 180, flip: true}),
    bridge('NMOS', 'mn1', 'N1', 260, 240),
    res('r1', 'Rm', 360, 180, 10), ind('l1', 'Lm', 480, 180, 0.01),
    bridge('PMOS', 'mp2', 'P2', 600, 80, {rot: 180}),
    bridge('NMOS', 'mn2', 'N2', 600, 240, {flip: true}),
    gen('gb', 'GB', 720, 240, {shape: 3, amplitude: 12, frequency: 100, duty: 0.5, phase: 180}),
    gnd('gnd', 60, 220), gnd('gnd2', 160, 340), gnd('gnd4', 440, 360), gnd('gnd3', 720, 340),
], ['vcc:p>mp1:s', 'vcc:p>mp2:s', 'mp1:d>mn1:d', 'mp2:d>mn2:d', 'mp1:d>r1:a', 'r1:b>l1:a', 'l1:b>mp2:d', 'mn1:s>gnd4:gnd',
    'mn2:s>gnd4:gnd', 'ga:p>mp1:g', 'ga:p>mn1:g', 'gb:p>mp2:g', 'gb:p>mn2:g', 'ga:n>gnd2:gnd', 'gb:n>gnd3:gnd',
    'vcc:n>gnd:gnd'],
{tstop: 0.03, dt: 5e-5, method: 'be', ic: 'zero', probes: ['i:l1', 'v:r1']}),
});

// Exercises of the 2024 curriculum: amplifier stages, CMOS gates, networks, AC and three-phase measurements.
const npn = (id, label, x, y, props, extra = {}) =>
    Object.assign({id, type: 'NPN', label, x, y, props: Object.assign({}, props)}, extra);
const pnp = (id, label, x, y, props, extra = {}) =>
    Object.assign({id, type: 'PNP', label, x, y, props: Object.assign({}, props)}, extra);
const mos = (type, id, label, x, y, extra = {}) => Object.assign({id, type, label, x, y,
    props: Object.assign({}, type === 'NMOS' ? MOS_N : MOS_P, {model: undefined})}, extra);
const part = (id, type, label, x, y, props = {}, extra = {}) => Object.assign({id, type, label, x, y, props}, extra);
const ammeter = (id, label, x, y, rot = 0, flip = false) =>
    Object.assign({id, type: 'AMMETER', label, x, y}, rot ? {rot} : {}, flip ? {flip} : {});
const watt = (id, label, x, y) => part(id, 'WATTMETER', label, x, y);
const NPN_100 = Object.assign({}, NPN_BC547, NPN_FLAT);
const BD139 = {model: 'BD139', is: 2e-14, bf: 100, br: 2, va: 50, temp: 27};
const BD140 = {model: 'BD140', is: 2e-14, bf: 100, br: 2, va: 50, temp: 27};
const PUSH_PULL = {tstop: 0.003, dt: 5e-6, method: 'be', ic: 'zero', probes: ['v:w1', 'v:rl']};
const supply3 = (id, x, y) => part(id, 'THREE_PHASE_SOURCE', 'G1', x, y, {vline: 400, frequency: 50, sequence: 0, delta: 0});
const AC_THREE = {frequency: 50, fstart: 1, fstop: 1000, perDecade: 20};
const cmosGate = (type) => {
    const nand = type === 'cmos_nand';
    return build(type, [
        vsrc('v1', 'Vdd', 60, 120, 5),
        part('sa', 'SWITCH_SPDT', 'A', 160, 160, {pos: 1}, {flip: true}),
        part('sb', 'SWITCH_SPDT', 'B', 160, 320, {pos: 0}, {flip: true}),
        mos('PMOS', 'mp1', 'P1', 340, 60, {rot: 180, flip: true}),
        mos('PMOS', 'mp2', 'P2', nand ? 480 : 340, nand ? 60 : 180, {rot: 180, flip: true}),
        mos('NMOS', 'mn1', 'N1', 340, nand ? 240 : 320),
        mos('NMOS', 'mn2', 'N2', nand ? 340 : 480, nand ? 360 : 320),
        res('rl', 'RL', 620, 260, 1000000, 90), vmeter('vm1', 'Y', 740, 270),
        gnd('gnd', 60, 220), gnd('gnd2', 360, 480),
    ], ['v1:n>gnd:gnd', 'sa:b>v1:p', 'sb:b>v1:p', 'sa:a>gnd2:gnd', 'sb:a>gnd2:gnd', 'sa:c>mp1:g', 'sa:c>mn1:g', 'sb:c>mp2:g',
        'sb:c>mn2:g', 'mp1:s>v1:p', 'rl:b>gnd2:gnd', 'vm1:n>gnd2:gnd', 'rl:a>vm1:p'].concat(nand ?
        ['mp2:s>v1:p', 'mp1:d>mn1:d', 'mp2:d>mn1:d', 'mn1:s>mn2:d', 'mn2:s>gnd2:gnd', 'vm1:p>mn1:d'] :
        ['mp1:d>mp2:s', 'mp2:d>mn1:d', 'mp2:d>mn2:d', 'mn1:s>gnd2:gnd', 'mn2:s>gnd2:gnd', 'vm1:p>mp2:d']));
};
Object.assign(BUILDERS, {
'darlington': () => build('darlington', [
    vsrc('vcc', 'Vcc', 60, 120, 12), vsrc('vin', 'Vin', 60, 280, 5),
    ammeter('ac1', 'IC pair', 340, 60, 90), res('rc1', 'RC1', 340, 140, 100, 90), res('rb1', 'RB1', 160, 260, 1000000),
    npn('q1', 'Q1', 280, 240, NPN_100), npn('q2', 'Q2', 380, 300, NPN_100),
    ammeter('ac2', 'IC single', 640, 60, 90), res('rc2', 'RC2', 640, 140, 100, 90), res('rb2', 'RB2', 500, 260, 1000000),
    npn('q3', 'Q3', 620, 240, NPN_100), gnd('gnd', 60, 380), gnd('gnd2', 400, 420), gnd('gnd3', 640, 360),
], ['vcc:p>ac1:p', 'ac1:n>rc1:a', 'rc1:b>q1:c', 'rc1:b>q2:c', 'vin:p>rb1:a', 'rb1:b>q1:b', 'q1:e>q2:b', 'q2:e>gnd2:gnd',
    'vcc:p>ac2:p', 'ac2:n>rc2:a', 'rc2:b>q3:c', 'vin:p>rb2:a', 'rb2:b>q3:b', 'q3:e>gnd3:gnd', 'vcc:n>gnd:gnd',
    'vin:n>gnd:gnd']),
'two_stage_ce': () => build('two_stage_ce', [
    vsrc('vcc', 'Vcc', 60, 120, 12), gen('vs', 'Vs', 60, 280, {shape: 0, amplitude: 0.01, frequency: 1000}),
    cap('ci', 'Ci', 140, 220, 1e-5), res('r1', 'R1', 260, 80, 47000, 90), res('r2', 'R2', 260, 280, 10000, 90),
    res('rc1', 'Rc1', 400, 60, 2200, 90), npn('q1', 'Q1', 380, 200, BJT_CE), res('re1', 'Re1', 400, 320, 470, 90),
    cap('c12', 'C12', 480, 160, 1e-5), res('r3', 'R3', 600, 80, 47000, 90), res('r4', 'R4', 600, 280, 10000, 90),
    res('rc2', 'Rc2', 740, 60, 2200, 90), npn('q2', 'Q2', 720, 200, BJT_CE), res('re2', 'Re2', 740, 320, 470, 90),
    cap('co', 'Co', 820, 160, 1e-5), res('rl', 'RL', 940, 220, 10000, 90),
    gnd('gnd', 60, 200), gnd('gnd2', 60, 380), gnd('gnd3', 400, 440), gnd('gnd4', 740, 440),
], ['vcc:p>r1:a', 'vcc:p>rc1:a', 'vcc:p>r3:a', 'vcc:p>rc2:a', 'vcc:n>gnd:gnd', 'vs:p>ci:a', 'vs:n>gnd2:gnd', 'ci:b>q1:b',
    'r1:b>q1:b', 'r2:a>q1:b', 'r2:b>gnd3:gnd', 'rc1:b>q1:c', 'q1:e>re1:a', 're1:b>gnd3:gnd', 'q1:c>c12:a', 'c12:b>q2:b',
    'r3:b>q2:b', 'r4:a>q2:b', 'r4:b>gnd4:gnd', 'rc2:b>q2:c', 'q2:e>re2:a', 're2:b>gnd4:gnd', 'q2:c>co:a', 'co:b>rl:a',
    'rl:b>gnd4:gnd'],
{tstop: 0.004, dt: 5e-6, method: 'be', ic: 'dc', probes: ['v:vs', 'v:rl']},
Object.assign({frequency: 1000, out: 'v:rl', phasors: ['v:vs', 'v:rl']}, AMP_AC)),
'negative_feedback': () => build('negative_feedback', [
    vsrc('vcc', 'Vcc', 60, 100, 12), gen('vs', 'Vs', 60, 260, {shape: 0, amplitude: 0.01, frequency: 1000}),
    cap('ci', 'Ci', 140, 220, 1e-5), res('r1', 'R1', 260, 80, 47000, 90), res('r2', 'R2', 260, 260, 10000, 90),
    res('rc', 'Rc', 420, 80, 2200, 90), npn('q1', 'Q1', 400, 200, BJT_CE), res('re', 'Re', 420, 300, 470, 90),
    part('s1', 'SWITCH', 'S1', 520, 280, {closed: 0}, {rot: 90}), cap('ce', 'Ce', 520, 380, 1e-4, 90),
    cap('co', 'Co', 540, 160, 1e-5), res('rl', 'RL', 680, 220, 10000, 90),
    gnd('gnd', 60, 180), gnd('gnd5', 60, 360), gnd('gnd2', 260, 400), gnd('gnd3', 420, 480), gnd('gnd4', 680, 360),
], ['vcc:p>r1:a', 'vcc:p>rc:a', 'r1:b>q1:b', 'r1:b>r2:a', 'r2:b>gnd2:gnd', 'rc:b>q1:c', 'q1:e>re:a', 're:b>gnd3:gnd',
    'q1:e>s1:a', 's1:b>ce:a', 'ce:b>gnd3:gnd', 'vcc:n>gnd:gnd', 'vs:p>ci:a', 'ci:b>q1:b', 'vs:n>gnd5:gnd', 'q1:c>co:a',
    'co:b>rl:a', 'rl:b>gnd4:gnd'],
{tstop: 0.004, dt: 5e-6, method: 'be', ic: 'dc', probes: ['v:vs', 'v:rl']},
Object.assign({frequency: 1000, out: 'v:rl', phasors: ['v:vs', 'v:rl']}, AMP_AC)),
'class_b_pushpull': () => build('class_b_pushpull', [
    vsrc('vp', '+V', 60, 80, 12), vsrc('vn', '-V', 60, 320, 12),
    gen('w1', 'G1', 180, 180, {shape: 0, amplitude: 5, frequency: 1000}),
    npn('q1', 'Q1', 320, 80, BD139), pnp('q2', 'Q2', 320, 240, BD140, {rot: 180, flip: true}),
    res('rl', 'RL', 480, 200, 100, 90),
    gnd('gnd', 60, 180), gnd('gnd2', 180, 280), gnd('gnd3', 480, 320), gnd('gnd4', 60, 240),
], ['vp:p>q1:c', 'vp:n>gnd:gnd', 'vn:p>gnd4:gnd', 'vn:n>q2:c', 'w1:p>q1:b', 'w1:p>q2:b', 'w1:n>gnd2:gnd', 'q1:e>q2:e',
    'q1:e>rl:a', 'rl:b>gnd3:gnd'], PUSH_PULL),
'class_ab_pushpull': () => build('class_ab_pushpull', [
    vsrc('vp', '+V', 60, 80, 12), vsrc('vn', '-V', 60, 380, 12),
    gen('w1', 'G1', 160, 240, {shape: 0, amplitude: 5, frequency: 1000}),
    res('r1', 'R1', 280, 60, 1000, 90), part('d1', 'DIODE', 'D1', 280, 160, DIODE_1N4148, {rot: 90}),
    part('d2', 'DIODE', 'D2', 280, 260, DIODE_1N4148, {rot: 90}), res('r2', 'R2', 280, 360, 1000, 90),
    npn('q1', 'Q1', 440, 100, BD139), pnp('q2', 'Q2', 440, 280, BD140, {rot: 180, flip: true}),
    res('rl', 'RL', 600, 240, 100, 90),
    gnd('gnd', 60, 180), gnd('gnd2', 160, 340), gnd('gnd3', 600, 360), gnd('gnd4', 60, 300),
], ['vp:p>q1:c', 'vp:p>r1:a', 'vp:n>gnd:gnd', 'vn:p>gnd4:gnd', 'vn:n>q2:c', 'vn:n>r2:b', 'r1:b>q1:b', 'r1:b>d1:a',
    'd1:k>d2:a', 'd2:k>q2:b', 'r2:a>q2:b', 'w1:p>d2:a', 'w1:n>gnd2:gnd', 'q1:e>q2:e', 'q1:e>rl:a', 'rl:b>gnd3:gnd'],
PUSH_PULL),
'opamp_power_booster': () => build('opamp_power_booster', [
    vsrc('vp', '+V', 60, 60, 12), vsrc('vn', '-V', 60, 380, 12),
    gen('w1', 'G1', 160, 260, {shape: 0, amplitude: 2, frequency: 200}), amp('u1', 'U1', 300, 200),
    npn('q1', 'Q1', 480, 100, BD139), pnp('q2', 'Q2', 480, 280, BD140, {rot: 180, flip: true}),
    res('rl', 'RL', 640, 240, 100, 90), res('r1', 'R1', 220, 120, 10000, 270), res('r2', 'R2', 320, 120, 10000),
    gnd('gnd', 60, 160), gnd('gnd2', 160, 360), gnd('gnd3', 640, 360), gnd('gnd4', 60, 300), gnd('gnd5', 220, 240),
], ['vp:p>q1:c', 'vp:n>gnd:gnd', 'vn:p>gnd4:gnd', 'vn:n>q2:c', 'w1:p>u1:inp', 'w1:n>gnd2:gnd', 'u1:out>q1:b', 'u1:out>q2:b',
    'q1:e>q2:e', 'q1:e>rl:a', 'rl:b>gnd3:gnd', 'r1:a>gnd5:gnd', 'r1:b>u1:inn', 'r2:a>u1:inn', 'r2:b>rl:a'],
{tstop: 0.015, dt: 2e-5, method: 'be', ic: 'zero', probes: ['v:w1', 'v:rl', 'v:u1']}),
'cmos_nand': () => cmosGate('cmos_nand'),
'cmos_nor': () => cmosGate('cmos_nor'),
'kirchhoff_two_loops': () => build('kirchhoff_two_loops', [
    vsrc('v1', 'V1', 60, 180, 12), ammeter('am1', 'I1', 140, 60), res('r1', 'R1', 240, 60, 200),
    ammeter('am3', 'I3', 380, 120, 90), res('r3', 'R3', 380, 220, 600, 90),
    res('r2', 'R2', 480, 60, 300, 0, true), ammeter('am2', 'I2', 600, 60, 0, true), vsrc('v2', 'V2', 700, 180, 6),
    gnd('gnd', 380, 340),
], ['v1:p>am1:p', 'am1:n>r1:a', 'r1:b>am3:p', 'am3:n>r3:a', 'r3:b>v1:n', 'v2:p>am2:p', 'am2:n>r2:b', 'r2:a>r1:b',
    'v2:n>r3:b', 'r3:b>gnd:gnd']),
'potentials': () => build('potentials', [
    vsrc('v1', 'V1', 60, 160, 12), res('r1', 'R1', 160, 60, 1000), res('r2', 'R2', 320, 60, 2000),
    res('r3', 'R3', 320, 260, 3000), vmeter('vm1', 'VA', 160, 160), vmeter('vm2', 'VB', 300, 160),
    vmeter('vm3', 'VC', 160, 320), gnd('gnd', 480, 180),
], ['v1:p>r1:a', 'r1:b>r2:a', 'r2:b>gnd:gnd', 'r2:b>r3:b', 'r3:a>v1:n', 'vm1:p>r1:a', 'vm1:n>gnd:gnd', 'vm2:p>r1:b',
    'vm2:n>gnd:gnd', 'vm3:p>v1:n', 'vm3:n>gnd:gnd']),
'star_delta_transform': () => build('star_delta_transform', [
    res('dab', 'Rab', 160, 100, 300), res('dbc', 'Rbc', 280, 160, 600, 90), res('dca', 'Rca', 100, 160, 900, 90),
    part('om1', 'OHMMETER', 'D: A-B', 160, 40), part('om2', 'OHMMETER', 'D: B-C', 380, 170, {}, {rot: 90}),
    res('ra', 'Ra', 540, 100, 150), res('rb', 'Rb', 680, 100, 100), res('rc', 'Rc', 630, 180, 300, 90),
    part('om3', 'OHMMETER', 'Y: A-B', 610, 40), part('om4', 'OHMMETER', 'Y: B-C', 780, 180, {}, {rot: 90}),
    gnd('gnd', 180, 300), gnd('gnd2', 630, 300),
], ['dab:a>dca:a', 'dab:b>dbc:a', 'dca:b>dbc:b', 'dbc:b>gnd:gnd', 'om1:p>dab:a', 'om1:n>dab:b', 'om2:p>dab:b',
    'om2:n>dbc:b', 'ra:b>rb:a', 'rb:a>rc:a', 'rc:b>gnd2:gnd', 'om3:p>ra:a', 'om3:n>rb:b', 'om4:p>rb:b', 'om4:n>rc:b']),
'ac_phase_difference': () => build('ac_phase_difference', [
    gen('w1', 'G1', 60, 140, {shape: 0, amplitude: 10, frequency: 1000}), ind('l1', 'L1', 180, 40, 0.009189),
    res('r1', 'R1', 340, 120, 100, 90), gnd('gnd', 60, 260),
], ['w1:p>l1:a', 'l1:b>r1:a', 'r1:b>w1:n', 'w1:n>gnd:gnd'],
{tstop: 0.004, dt: 4e-6, method: 'trap', ic: 'zero', probes: ['v:w1', 'v:r1']},
Object.assign({frequency: 1000, out: 'v:r1', phasors: ['v:w1', 'v:r1', 'v:l1']}, AC_SWEEP)),
'ac_parallel_rlc_ammeters': () => build('ac_parallel_rlc_ammeters', [
    gen('w1', 'G1', 60, 180, {shape: 0, amplitude: 14.1421, frequency: 1000}), ammeter('am0', 'I', 140, 40),
    ammeter('am1', 'IR', 260, 100, 90), res('r1', 'R', 260, 200, 100, 90),
    ammeter('am2', 'IL', 400, 100, 90), res('rw', 'Rw', 400, 180, 2, 90), ind('l1', 'L', 400, 280, 0.01, 90),
    ammeter('am3', 'IC', 540, 100, 90), cap('c1', 'C', 540, 200, 1e-6, 90), gnd('gnd', 60, 380),
], ['w1:p>am0:p', 'am0:n>am1:p', 'am0:n>am2:p', 'am0:n>am3:p', 'am1:n>r1:a', 'am2:n>rw:a', 'rw:b>l1:a', 'am3:n>c1:a', 'r1:b>w1:n',
    'l1:b>w1:n', 'c1:b>w1:n', 'w1:n>gnd:gnd'],
{tstop: 0.004, dt: 4e-6, method: 'trap', ic: 'zero', probes: ['v:w1', 'i:w1']},
Object.assign({frequency: 1000, out: 'v:r1', phasors: ['v:w1', 'i:r1', 'i:l1', 'i:c1', 'i:w1']}, AC_SWEEP)),
'ac_power_factor_measure': () => build('ac_power_factor_measure', [
    gen('w1', 'G1', 60, 180, {shape: 0, amplitude: 325.27, frequency: 50}), ammeter('am1', 'A', 140, 60),
    watt('wm', 'W', 260, 50), vmeter('vm1', 'V', 420, 160), res('r1', 'R', 540, 100, 40, 90),
    ind('l1', 'L', 540, 200, 0.095493, 90), gnd('gnd', 60, 320),
], ['w1:p>am1:p', 'am1:n>wm:ip', 'wm:in>r1:a', 'r1:b>l1:a', 'l1:b>w1:n', 'wm:vp>r1:a', 'wm:vn>w1:n', 'vm1:p>r1:a',
    'vm1:n>w1:n', 'w1:n>gnd:gnd'],
{tstop: 0.06, dt: 5e-5, method: 'trap', ic: 'zero', probes: ['v:w1', 'i:w1']},
{frequency: 50, out: 'v:l1', phasors: ['v:w1', 'v:r1', 'v:l1', 'i:w1'], fstart: 1, fstop: 1000, perDecade: 40}),
'coupled_resonant': () => build('coupled_resonant', [
    gen('w1', 'G1', 60, 140, {shape: 0, amplitude: 10, frequency: 1591.55}), res('r1', 'R1', 140, 60, 10),
    cap('c1', 'C1', 260, 60, 1e-6), part('t1', 'TRANSFORMER', 'T1', 400, 120, {l1: 0.01, ratio: 1, k: 0.2, ideal: 0}),
    cap('c2', 'C2', 520, 60, 1e-6), res('r2', 'R2', 640, 120, 10, 90), gnd('gnd', 60, 260), gnd('gnd2', 640, 260),
], ['w1:p>r1:a', 'r1:b>c1:a', 'c1:b>t1:p1', 't1:p2>w1:n', 'w1:n>gnd:gnd', 't1:s1>c2:a', 'c2:b>r2:a', 'r2:b>t1:s2',
    't1:s2>gnd2:gnd'],
{tstop: 0.01, dt: 5e-6, method: 'trap', ic: 'zero', probes: ['v:w1', 'v:r2']},
{frequency: 1591.55, out: 'v:r2', phasors: ['v:w1', 'v:r2'], fstart: 500, fstop: 5000, perDecade: 400}),
'three_one_wattmeter': () => build('three_one_wattmeter', [
    supply3('s', 60, 100), watt('w1', 'W1', 240, 40),
    part('l', 'THREE_PHASE_LOAD', 'Z1', 440, 100, {resistance: 40, inductance: 0.1, delta: 0}), gnd('gnd', 80, 260),
], ['s:a>w1:ip', 'w1:in>l:a', 's:b>l:b', 's:c>l:c', 's:n>l:n', 'w1:vp>s:a', 'w1:vn>s:n', 's:n>gnd:gnd'], null,
Object.assign({out: 'v:l:a', phasors: ['v:s:a', 'i:s:a']}, AC_THREE)),
'three_three_wattmeter': () => build('three_three_wattmeter', [
    supply3('s', 60, 140), watt('w1', 'W1', 240, 20), watt('w2', 'W2', 240, 140), watt('w3', 'W3', 240, 260),
    res('ra', 'Ra', 420, 40, 50), res('rb', 'Rb', 420, 160, 100), res('rc', 'Rc', 420, 280, 200),
    part('sw', 'SWITCH', 'S1', 420, 380, {closed: 1}), ammeter('am', 'AN', 260, 380), gnd('gnd', 80, 280),
], ['s:a>w1:ip', 'w1:in>ra:a', 's:b>w2:ip', 'w2:in>rb:a', 's:c>w3:ip', 'w3:in>rc:a', 'ra:b>rb:b', 'rb:b>rc:b', 'rc:b>sw:b',
    'sw:a>am:n', 'am:p>s:n', 'w1:vp>s:a', 'w2:vp>s:b', 'w3:vp>s:c', 'w1:vn>ra:b', 'w2:vn>rb:b', 'w3:vn>rc:b',
    's:n>gnd:gnd'], null,
Object.assign({out: 'v:ra', phasors: ['v:s:a', 'v:s:b', 'v:s:c', 'i:s:n']}, AC_THREE)),
});

// Power supplies: mains transformer, bridge rectifier and integrated regulator.
const DIODE_1N4007 = {model: '1N4007', is: 7.02e-9, n: 1.8, temp: 27, maxCurrent: 1};
const regulator = (id, label, x, y) => part(id, 'REGULATOR', label, x, y, {model: '7805', vout: 5, vdrop: 2, iq: 0.005, ilim: 1.5});
Object.assign(BUILDERS, {
'power_supply_full': () => build('power_supply_full', [
    gen('w1', 'Mains', 60, 140, {shape: 0, amplitude: 325, frequency: 50}),
    part('t1', 'TRANSFORMER', 'T1', 160, 140, {l1: 5, ratio: 19.17, k: 0.999, ideal: 1}),
    part('d1', 'DIODE', 'D1', 300, 60, DIODE_1N4007, {rot: 270}), part('d3', 'DIODE', 'D3', 300, 220, DIODE_1N4007, {rot: 270}),
    part('d2', 'DIODE', 'D2', 420, 60, DIODE_1N4007, {rot: 270}), part('d4', 'DIODE', 'D4', 420, 220, DIODE_1N4007, {rot: 270}),
    cap('c1', 'C1', 540, 160, 1e-3, 90), regulator('u1', '7805', 640, 60), res('rl', 'RL', 780, 160, 50, 90),
    vmeter('vm1', 'Vout', 900, 170), gnd('gnd', 60, 260), gnd('gnd2', 540, 340),
], ['w1:p>t1:p1', 'w1:n>t1:p2', 'w1:n>gnd:gnd', 't1:s1>d1:a', 't1:s2>d2:a', 'd1:k>c1:a', 'd2:k>c1:a', 'gnd2:gnd>d3:a',
    'gnd2:gnd>d4:a', 'd3:k>t1:s1', 'd4:k>t1:s2', 'c1:b>gnd2:gnd', 'c1:a>u1:in', 'u1:gnd>gnd2:gnd', 'u1:out>rl:a',
    'rl:b>gnd2:gnd', 'vm1:p>rl:a', 'vm1:n>rl:b'],
{tstop: 0.1, dt: 1e-4, method: 'be', ic: 'zero', probes: ['v:t1:s', 'v:c1', 'v:rl']}),
'regulator_dropout': () => build('regulator_dropout', [
    vsrc('v1', 'Vin', 60, 140, 12), ammeter('am1', 'Iin', 140, 60), regulator('u1', '7805', 260, 60),
    res('rl', 'RL', 400, 140, 100, 90), vmeter('vm1', 'Vout', 520, 150), gnd('gnd', 280, 260),
], ['v1:p>am1:p', 'am1:n>u1:in', 'u1:out>rl:a', 'rl:b>gnd:gnd', 'u1:gnd>gnd:gnd', 'v1:n>gnd:gnd', 'vm1:p>rl:a',
    'vm1:n>rl:b']),
'zener_vs_ic_regulator': () => build('zener_vs_ic_regulator', [
    vsrc('v1', 'Vin', 60, 200, 12), res('rs', 'RS', 180, 60, 220),
    part('z1', 'ZENER', 'DZ', 300, 120, ZENER_5V1, {rot: 270}), res('rl1', 'RL1', 420, 120, 220, 90),
    vmeter('vm1', 'VZ', 540, 130),
    regulator('u1', '7805', 220, 280), res('rl2', 'RL2', 420, 320, 220, 90), vmeter('vm2', 'VIC', 540, 330),
    gnd('gnd', 60, 440),
], ['v1:p>rs:a', 'rs:b>z1:k', 'z1:a>gnd:gnd', 'rs:b>rl1:a', 'rl1:b>gnd:gnd', 'vm1:p>rl1:a', 'vm1:n>rl1:b', 'v1:p>u1:in',
    'u1:gnd>gnd:gnd', 'u1:out>rl2:a', 'rl2:b>gnd:gnd', 'vm2:p>rl2:a', 'vm2:n>rl2:b', 'v1:n>gnd:gnd']),
});

// Real generators, temperature dependence, coil geometry and the autotransformer.
const battery = (id, label, x, y, emf, rint, rot = 90) => part(id, 'BATTERY', label, x, y, {emf, rint}, rot ? {rot} : {});
const switchOf = (id, label, x, y, closed, rot = 0) => part(id, 'SWITCH', label, x, y, {closed}, rot ? {rot} : {});
const material = (id, label, x, y, model, resistance, alpha, beta, rot = 90) =>
    part(id, 'RESISTOR', label, x, y, {model, resistance, alpha, beta, temp: 80}, rot ? {rot} : {});
Object.assign(BUILDERS, {
'generator_modes': () => build('generator_modes', [
    battery('g1', 'G', 60, 160, 12, 2), ammeter('am1', 'I', 140, 40),
    vmeter('vm1', 'U', 260, 160),
    switchOf('s1', 'S1', 380, 80, 1, 90), res('rl', 'RL', 380, 200, 10, 90),
    switchOf('s2', 'S2', 500, 80, 0, 90), part('f1', 'FUSE', 'F1', 500, 200, {ratedCurrent: 3}, {rot: 90}),
    gnd('gnd', 60, 320),
], ['g1:p>am1:p', 'am1:n>s1:a', 's1:b>rl:a', 'rl:b>g1:n', 'am1:n>s2:a', 's2:b>f1:a', 'f1:b>g1:n', 'vm1:p>am1:n',
    'vm1:n>g1:n', 'g1:n>gnd:gnd']),
'generator_internal_r': () => build('generator_internal_r', [
    battery('g1', 'G', 60, 160, 4.5, 1.5), vmeter('vm1', 'U', 180, 160), ammeter('am1', 'I', 260, 40),
    part('s1', 'SWITCH_SPDT', 'S1', 380, 40, {pos: 0}),
    res('r1', 'R1', 520, 120, 4.5, 90), res('r2', 'R2', 640, 120, 13.5, 90), gnd('gnd', 60, 280),
], ['g1:p>am1:p', 'am1:n>s1:c', 's1:a>r1:a', 's1:b>r2:a', 'r1:b>g1:n', 'r2:b>g1:n', 'vm1:p>g1:p', 'vm1:n>g1:n',
    'g1:n>gnd:gnd']),
'generators_series_parallel': () => build('generators_series_parallel', [
    battery('g1', 'G1', 60, 60, 1.5, 0.5), battery('g2', 'G2', 60, 160, 1.5, 0.5), ammeter('am1', 'Is', 160, 40),
    res('r1', 'R1', 300, 110, 5, 90), gnd('gnd', 60, 260),
    battery('g3', 'G3', 460, 120, 1.5, 0.5), battery('g4', 'G4', 560, 120, 1.5, 0.5),
    ammeter('am2', 'Ip', 640, 40), res('r2', 'R2', 760, 110, 5, 90), gnd('gnd2', 560, 260),
], ['g1:p>am1:p', 'am1:n>r1:a', 'g1:n>g2:p', 'g2:n>r1:b', 'r1:b>gnd:gnd', 'g3:p>am2:p', 'g4:p>am2:p', 'am2:n>r2:a',
    'r2:b>g3:n', 'r2:b>g4:n', 'r2:b>gnd2:gnd']),
'resistor_temperature': () => build('resistor_temperature', [
    vsrc('v1', 'V1', 60, 160, 10),
    ammeter('am1', 'Icu', 200, 80, 90), material('r1', 'Cu', 200, 180, 'Cu', 100, 0.0039, 0),
    ammeter('am2', 'Intc', 340, 80, 90), material('r2', 'NTC', 340, 180, 'NTC', 1000, 0, 3950),
    ammeter('am3', 'Iptc', 480, 80, 90), material('r3', 'PTC', 480, 180, 'PTC', 100, 0.05, 0),
    gnd('gnd', 60, 300),
], ['v1:p>am1:p', 'v1:p>am2:p', 'v1:p>am3:p', 'am1:n>r1:a', 'am2:n>r2:a', 'am3:n>r3:a', 'r1:b>v1:n', 'r2:b>v1:n',
    'r3:b>v1:n', 'v1:n>gnd:gnd']),
'inductor_geometry': () => build('inductor_geometry', [
    gen('w1', 'G1', 60, 140, {shape: 0, amplitude: 10, frequency: 100}), res('r1', 'R1', 180, 40, 330),
    part('l1', 'INDUCTOR', 'L1', 320, 120, {inductance: 1e-3, turns: 500, area: 4e-4, length: 0.1, mur: 500}, {rot: 90}),
    vmeter('vm1', 'VL', 460, 130), gnd('gnd', 60, 260),
], ['w1:p>r1:a', 'r1:b>l1:a', 'l1:b>w1:n', 'vm1:p>l1:a', 'vm1:n>l1:b', 'w1:n>gnd:gnd'],
{tstop: 0.05, dt: 5e-5, method: 'trap', ic: 'zero', probes: ['v:w1', 'v:l1']},
{frequency: 100, out: 'v:l1', phasors: ['v:w1', 'v:r1', 'v:l1'], fstart: 1, fstop: 10000, perDecade: 40}),
'autotransformer_ratio': () => build('autotransformer_ratio', [
    gen('w1', 'G1', 60, 140, {shape: 0, amplitude: 100, frequency: 50}), ammeter('am1', 'I1', 160, 60),
    part('t1', 'AUTOTRANSFORMER', 'AT', 300, 120, {l: 10, ratio: 2, k: 0.999, ideal: 0}),
    res('rl', 'RL', 460, 140, 100, 90), vmeter('vm1', 'U2', 580, 150), gnd('gnd', 60, 260),
], ['w1:p>am1:p', 'am1:n>t1:a', 't1:b>w1:n', 't1:tap>rl:a', 'rl:b>w1:n', 'vm1:p>rl:a', 'vm1:n>rl:b', 'w1:n>gnd:gnd'],
{tstop: 0.1, dt: 1e-4, method: 'trap', ic: 'zero', probes: ['v:w1', 'v:rl']},
{frequency: 50, out: 'v:rl', phasors: ['v:w1', 'v:rl', 'i:am1'], fstart: 1, fstop: 10000, perDecade: 40}),
});

// Equivalent circuits with dependent sources.
Object.assign(BUILDERS, {
'hybrid_pi_ce': () => build('hybrid_pi_ce', [
    gen('vs', 'Vs', 60, 180, {shape: 0, amplitude: 0.01, frequency: 1000}), cap('ci', 'Ci', 140, 80, 1e-5),
    res('r1', 'R1', 260, 160, 47000, 90), res('r2', 'R2', 360, 160, 10000, 90), res('rpi', 'rpi', 460, 160, 2855, 90),
    part('g1', 'VCCS', 'gm', 580, 140, {gm: 0.11}),
    res('ro', 'ro', 700, 160, 29700, 90), res('rc', 'Rc', 800, 160, 2200, 90),
    cap('co', 'Co', 880, 80, 1e-5), res('rl', 'RL', 1000, 160, 10000, 90),
    res('re', 'Re', 560, 300, 470, 90), cap('ce', 'Ce', 660, 300, 1e-4, 90),
    gnd('gnd', 60, 300), gnd('gnd2', 300, 300), gnd('gnd3', 560, 420), gnd('gnd4', 800, 300), gnd('gnd5', 1000, 300),
], ['vs:p>ci:a', 'ci:b>r1:a', 'ci:b>r2:a', 'ci:b>rpi:a', 'ci:b>g1:cp', 'rpi:b>g1:cn', 'g1:cn>g1:n', 'g1:p>ro:a', 'ro:b>g1:n',
    'g1:p>rc:a', 'rc:b>gnd4:gnd', 'g1:p>co:a', 'co:b>rl:a', 'rl:b>gnd5:gnd', 'g1:n>re:a', 'g1:n>ce:a', 're:b>gnd3:gnd',
    'ce:b>gnd3:gnd', 'r1:b>gnd2:gnd', 'r2:b>gnd2:gnd', 'vs:n>gnd:gnd'],
{tstop: 0.004, dt: 5e-6, method: 'trap', ic: 'zero', probes: ['v:vs', 'v:rl']},
Object.assign({frequency: 1000, out: 'v:rl', phasors: ['v:vs', 'v:rl']}, AMP_AC)),
'amp_rin_rout': () => build('amp_rin_rout', [
    gen('vs', 'Vs', 60, 160, {shape: 0, amplitude: 0.1, frequency: 1000}), res('rs', 'RS', 140, 60, 10000),
    part('s1', 'SWITCH', 'S1', 140, 140, {closed: 1}), res('ri', 'Rin', 280, 160, 10000, 90),
    part('e1', 'VCVS', 'A', 380, 140, {gain: 100}), res('ro', 'Rout', 500, 80, 1000),
    part('s2', 'SWITCH', 'S2', 640, 80, {closed: 0}), res('rl', 'RL', 780, 160, 1000, 90),
    vmeter('vm1', 'Vout', 620, 170),
    gnd('gnd', 60, 280), gnd('gnd2', 380, 280), gnd('gnd3', 780, 280),
], ['vs:p>rs:a', 'vs:p>s1:a', 's1:b>rs:b', 'rs:b>ri:a', 'rs:b>e1:cp', 'ri:b>gnd2:gnd', 'e1:cn>gnd2:gnd', 'e1:n>gnd2:gnd',
    'e1:p>ro:a', 'ro:b>s2:a', 's2:b>rl:a', 'rl:b>gnd3:gnd', 'ro:b>vm1:p', 'vm1:n>gnd3:gnd', 'vs:n>gnd:gnd'],
{tstop: 0.004, dt: 5e-6, method: 'trap', ic: 'zero', probes: ['v:vs', 'v:ro']},
{frequency: 1000, out: 'v:vm1', phasors: ['v:vs', 'v:vm1'], fstart: 10, fstop: 100000, perDecade: 20}),
});

// Characteristics recorded with a DC sweep (circuit.meta.dcsweep).
const swept = (circuit, dcsweep) => Object.assign(circuit, {meta: Object.assign({}, circuit.meta, {dcsweep})});
const isrc = (id, label, x, y, current, rot = 90) => part(id, 'CURRENT_SOURCE', label, x, y, {current}, rot ? {rot} : {});
const pot = (id, label, x, y, resistance, rot = 90) => part(id, 'POTENTIOMETER', label, x, y, {resistance, position: 0.5},
    rot ? {rot} : {});
Object.assign(BUILDERS, {
'char_diode': () => swept(build('char_diode', [
    vsrc('v1', 'V1', 60, 140, 5), res('r1', 'R1', 180, 40, 100), part('d1', 'DIODE', 'D1', 320, 120, DIODE_1N4007, {rot: 90}),
    gnd('gnd', 60, 260),
], ['v1:p>r1:a', 'r1:b>d1:a', 'd1:k>v1:n', 'v1:n>gnd:gnd']),
{source: 'v1', start: 0, stop: 5, step: 0.05, x: 'v:d1', y: ['i:d1'], logy: true}),
'char_zener': () => swept(build('char_zener', [
    vsrc('v1', 'V1', 60, 140, 12), res('r1', 'R1', 180, 40, 220), part('z1', 'ZENER', 'DZ', 320, 120, ZENER_5V1, {rot: 270}),
    gnd('gnd', 60, 260),
], ['v1:p>r1:a', 'r1:b>z1:k', 'z1:a>v1:n', 'v1:n>gnd:gnd']),
{source: 'v1', start: 0, stop: 15, step: 0.1, x: 'n:z1:k', y: ['i:r1']}),
'char_bjt_input': () => swept(build('char_bjt_input', [
    vsrc('v1', 'Vin', 60, 220, 1), res('rb', 'RB', 160, 180, 10000), npn('q1', 'Q1', 300, 160, NPN_BC547),
    res('rc', 'RC', 320, 60, 100, 90), vsrc('v2', 'Vcc', 460, 160, 10), gnd('gnd', 320, 300),
], ['v1:p>rb:a', 'rb:b>q1:b', 'v2:p>rc:a', 'rc:b>q1:c', 'q1:e>gnd:gnd', 'v1:n>gnd:gnd', 'v2:n>gnd:gnd']),
{source: 'v1', start: 0, stop: 2, step: 0.02, x: 'semi:q1:vbe', y: ['semi:q1:ib']}),
'char_bjt_output': () => swept(build('char_bjt_output', [
    isrc('i1', 'IB', 80, 180, 0.00003), npn('q1', 'Q1', 260, 120, NPN_BC547), vsrc('v1', 'VCE', 440, 140, 5),
    gnd('gnd', 280, 280),
], ['i1:p>q1:b', 'i1:n>gnd:gnd', 'v1:p>q1:c', 'q1:e>gnd:gnd', 'v1:n>gnd:gnd']),
{source: 'v1', start: 0, stop: 10, step: 0.1, param: {id: 'i1', values: [0.00001, 0.00002, 0.00003, 0.00004, 0.00005]},
    x: 'semi:q1:vce', y: ['semi:q1:ic'], load: {v: 10, r: 600}}),
'char_mosfet': () => swept(build('char_mosfet', [
    vsrc('vg', 'VGS', 80, 180, 3), part('m1', 'NMOS', 'M1', 260, 120, Object.assign({}, MOS_2N7000, {model: '2N7000'})),
    vsrc('v1', 'VDS', 440, 140, 5), gnd('gnd', 280, 280),
], ['vg:p>m1:g', 'vg:n>gnd:gnd', 'v1:p>m1:d', 'm1:s>gnd:gnd', 'v1:n>gnd:gnd']),
{source: 'v1', start: 0, stop: 10, step: 0.1, param: {id: 'vg', values: [2.5, 3, 3.5, 4]}, x: 'semi:m1:vds',
    y: ['semi:m1:id']}),
'char_ce_transfer': () => swept(build('char_ce_transfer', [
    vsrc('v1', 'Vin', 60, 220, 1), res('rb', 'RB', 160, 180, 22000), npn('q1', 'Q1', 300, 160, NPN_100),
    res('rc', 'RC', 320, 60, 1000, 90), vsrc('v2', 'Vcc', 480, 120, 10), vmeter('vm1', 'Vout', 600, 180),
    gnd('gnd', 320, 300),
], ['v1:p>rb:a', 'rb:b>q1:b', 'v2:p>rc:a', 'rc:b>q1:c', 'q1:e>gnd:gnd', 'v1:n>gnd:gnd', 'v2:n>gnd:gnd', 'q1:c>vm1:p',
    'vm1:n>gnd:gnd']),
{source: 'v1', start: 0, stop: 5, step: 0.05, x: 'x', y: ['n:q1:c']}),
'opamp_transfer': () => swept(build('opamp_transfer', [
    vsrc('v1', 'V+', 60, 80, 3), vsrc('v2', 'V-', 60, 280, 3), pot('rv', 'RV', 180, 160, 1000),
    res('r1', 'R1', 280, 140, 10000), res('r2', 'R2', 440, 60, 100000), amp('u1', 'U1', 440, 140),
    vmeter('vm1', 'Vout', 600, 180), gnd('gnd', 60, 180), gnd('gnd2', 400, 260), gnd('gnd3', 600, 280),
], ['v1:p>rv:a', 'v1:n>gnd:gnd', 'v2:p>gnd:gnd', 'v2:n>rv:b', 'rv:w>r1:a', 'r1:b>u1:inn', 'r2:a>u1:inn', 'r2:b>u1:out',
    'u1:inp>gnd2:gnd', 'u1:out>vm1:p', 'vm1:n>gnd3:gnd']),
{source: 'rv', start: 0, stop: 1, step: 0.01, x: 'n:rv:w', y: ['n:u1:out']}),
'cmos_inverter_transfer': () => swept(build('cmos_inverter_transfer', [
    vsrc('v1', 'Vdd', 60, 140, 5), vsrc('v2', 'Vin', 180, 220, 2.5),
    mos('PMOS', 'mp', 'M1', 320, 80, {rot: 180, flip: true}), mos('NMOS', 'mn', 'M2', 320, 220),
    vmeter('vm1', 'Vout', 480, 220), gnd('gnd', 60, 240), gnd('gnd2', 180, 320), gnd('gnd3', 340, 340), gnd('gnd4', 480, 320),
], ['v1:p>mp:s', 'v2:p>mp:g', 'v2:p>mn:g', 'mp:d>mn:d', 'mn:s>gnd3:gnd', 'v1:n>gnd:gnd', 'v2:n>gnd2:gnd', 'mp:d>vm1:p',
    'vm1:n>gnd4:gnd']),
{source: 'v2', start: 0, stop: 5, step: 0.025, x: 'x', y: ['n:mp:d']}),
'square_inverter': () => build('square_inverter', [
    vsrc('vcc', 'Vcc', 60, 120, 12),
    gen('ga', 'GA', 160, 240, {shape: 3, amplitude: 12, frequency: 50, duty: 0.5}),
    bridge('PMOS', 'mp1', 'P1', 260, 80, {rot: 180, flip: true}), bridge('NMOS', 'mn1', 'N1', 260, 240),
    res('rp', 'Rp', 360, 160, 0.2),
    bridge('PMOS', 'mp2', 'P2', 500, 80, {rot: 180}), bridge('NMOS', 'mn2', 'N2', 500, 240, {flip: true}),
    gen('gb', 'GB', 620, 240, {shape: 3, amplitude: 12, frequency: 50, duty: 0.5, phase: 180}),
    part('t1', 'TRANSFORMER', 'T1', 740, 140, {l1: 0.5, ratio: 0.0522, k: 0.999, ideal: 0}),
    res('rl', 'RL', 880, 140, 2200, 90), vmeter('vm1', 'Vout', 1000, 150),
    gnd('gnd', 60, 220), gnd('gnd2', 160, 340), gnd('gnd4', 400, 360), gnd('gnd3', 620, 340), gnd('gnd5', 880, 280),
], ['vcc:p>mp1:s', 'vcc:p>mp2:s', 'mp1:d>mn1:d', 'mp2:d>mn2:d', 'mp1:d>rp:a', 'rp:b>t1:p1', 'mp2:d>t1:p2', 'mn1:s>gnd4:gnd',
    'mn2:s>gnd4:gnd', 'ga:p>mp1:g', 'ga:p>mn1:g', 'gb:p>mp2:g', 'gb:p>mn2:g', 'ga:n>gnd2:gnd', 'gb:n>gnd3:gnd',
    'vcc:n>gnd:gnd', 't1:s1>rl:a', 'rl:b>t1:s2', 't1:s2>gnd5:gnd', 'vm1:p>rl:a', 'vm1:n>rl:b'],
{tstop: 0.1, dt: 1e-4, method: 'be', ic: 'zero', probes: ['v:rl', 'i:vcc']}),
});

// Junction field-effect transistors and the diode test of a multimeter.
const JFET_N = {model: '2N5457', idss: 0.003, vp: -2, lambda: 0.005, is: 1e-14};
const jfet = (id, label, x, y) => part(id, 'NJFET', label, x, y, Object.assign({}, JFET_N));
const diodeMeter = (x, y) => part('om1', 'OHMMETER', 'DMM', x, y, {mode: 1}, {rot: 90});
const tester = (id, fault) => {
    const q = npn('q1', 'Q1', 260, 140, NPN_BC547);
    const circuit = build(id, [diodeMeter(100, 160), fault ? Object.assign(q, {fault}) : q, gnd('gnd', 280, 280)],
        ['om1:p>q1:b', 'om1:n>q1:e', 'q1:e>gnd:gnd']);
    if (fault) {
        circuit.meta.diagnose = {parts: ['q1']};
    }
    return circuit;
};
Object.assign(BUILDERS, {
'char_jfet_output': () => swept(build('char_jfet_output', [
    vsrc('vg', 'VGS', 80, 180, 0.5, 270), jfet('j1', 'J1', 260, 120), vsrc('v1', 'VDS', 440, 140, 5),
    gnd('gnd', 80, 280), gnd('gnd2', 280, 280), gnd('gnd3', 440, 280),
], ['vg:p>gnd:gnd', 'vg:n>j1:g', 'v1:p>j1:d', 'j1:s>gnd2:gnd', 'v1:n>gnd3:gnd']),
{source: 'v1', start: 0, stop: 10, step: 0.1, param: {id: 'vg', values: [0, 0.5, 1, 1.5]}, x: 'semi:j1:vds',
    y: ['semi:j1:id']}),
'char_jfet_transfer': () => swept(build('char_jfet_transfer', [
    vsrc('vg', 'VGS', 80, 180, 1, 270), jfet('j1', 'J1', 260, 120), vsrc('v1', 'VDS', 440, 140, 10),
    gnd('gnd', 80, 280), gnd('gnd2', 280, 280), gnd('gnd3', 440, 280),
], ['vg:p>gnd:gnd', 'vg:n>j1:g', 'v1:p>j1:d', 'j1:s>gnd2:gnd', 'v1:n>gnd3:gnd']),
{source: 'vg', start: 0, stop: 2.5, step: 0.05, x: 'semi:j1:vgs', y: ['semi:j1:id']}),
'jfet_self_bias': () => build('jfet_self_bias', [
    vsrc('vdd', 'Vdd', 60, 100, 15), gen('vs', 'Vs', 60, 260, {shape: 0, amplitude: 0.05, frequency: 1000}),
    cap('ci', 'Ci', 140, 220, 1e-6), res('rg', 'Rg', 260, 260, 1000000, 90),
    res('rd', 'Rd', 400, 80, 4700, 90), jfet('j1', 'J1', 380, 200),
    res('rs', 'Rs', 400, 300, 680, 90), cap('cs', 'Cs', 520, 300, 0.0001, 90),
    vmeter('vm1', 'Vds', 520, 200), gnd('gnd', 60, 180), gnd('gnd2', 260, 380), gnd('gnd3', 400, 420),
], ['vdd:p>rd:a', 'rd:b>j1:d', 'j1:s>rs:a', 'rs:b>gnd3:gnd', 'cs:a>j1:s', 'cs:b>gnd3:gnd', 'rg:a>j1:g', 'rg:b>gnd2:gnd',
    'vs:p>ci:a', 'ci:b>j1:g', 'vs:n>gnd2:gnd', 'vdd:n>gnd:gnd', 'vm1:p>j1:d', 'vm1:n>j1:s'],
{tstop: 0.004, dt: 5e-6, method: 'be', ic: 'dc', probes: ['v:vs', 'n:j1:d']},
Object.assign({frequency: 1000, out: 'n:j1:d', phasors: ['v:vs', 'n:j1:d']}, AMP_AC)),
'bjt_test': () => tester('bjt_test'),
'bjt_test_fault_open': () => tester('bjt_test_fault_open', {kind: 'open', pin: 'e'}),
'bjt_test_fault_short': () => tester('bjt_test_fault_short', {kind: 'short', pin: 'c', pin2: 'e'}),
});

// Thyristor, triac and diac.
const DB3 = {model: 'DB3', vbo: 32, dv: 5, ih: 0.001, ron: 10};
const PNP_BC557 = {model: 'BC557', is: 4e-14, bf: 250, br: 5, va: 50, temp: 27};
const scr = (id, label, x, y, extra = {}) => part(id, 'SCR', label, x, y,
    {model: 'C106D', igt: 0.0002, ih: 0.003, vbo: 400, vt: 1.2, ron: 0.1, vgt: 0.7, rg: 50}, extra);
const timed = (id, label, x, y, closed, t1, t2 = -1) => part(id, 'SWITCH_TIMED', label, x, y, {closed, t1, t2});
const lamp = (id, label, x, y, resistance, ratedPower, rot = 0) =>
    part(id, 'LAMP', label, x, y, {resistance, ratedPower}, rot ? {rot} : {});
Object.assign(BUILDERS, {
'scr_latch': () => build('scr_latch', [
    vsrc('v1', 'V1', 60, 160, 12), timed('s1', 'S1', 160, 40, 1, 0.006), lamp('l1', 'L1', 300, 40, 120, 1.2),
    scr('t1', 'T1', 420, 140, {rot: 90}), timed('s2', 'S2', 160, 180, 0, 0.001, 0.002), res('rg', 'RG', 280, 180, 2200),
    gnd('gnd', 60, 280), gnd('gnd2', 420, 280),
], ['v1:p>s1:a', 's1:b>l1:a', 'l1:b>t1:a', 't1:k>gnd2:gnd', 'v1:p>s2:a', 's2:b>rg:a', 'rg:b>t1:g', 'v1:n>gnd:gnd'],
{tstop: 0.008, dt: 1e-5, method: 'be', ic: 'zero', probes: ['v:t1', 'i:l1']}),
'scr_two_transistor': () => build('scr_two_transistor', [
    vsrc('v1', 'V1', 60, 180, 12), res('rl', 'RL', 400, 60, 470, 90),
    pnp('q1', 'Q1', 380, 160, PNP_BC557, {rot: 180, flip: true}),
    npn('q2', 'Q2', 500, 260, NPN_BC547),
    res('r1', 'R1', 280, 140, 10000, 90), res('r2', 'R2', 380, 320, 10000, 90),
    timed('s2', 'S2', 140, 280, 0, 0.001, 0.002), res('rg', 'RG', 260, 280, 10000),
    gnd('gnd', 60, 340), gnd('gnd2', 520, 400),
], ['v1:p>rl:a', 'rl:b>q1:e', 'q1:c>q2:b', 'q1:b>q2:c', 'r1:a>q1:e', 'r1:b>q1:b', 'r2:a>q2:b', 'r2:b>gnd2:gnd',
    'q2:e>gnd2:gnd', 'v1:p>s2:a', 's2:b>rg:a', 'rg:b>q2:b', 'v1:n>gnd:gnd'],
{tstop: 0.004, dt: 1e-5, method: 'be', ic: 'zero', probes: ['v:rl', 'n:q2:b']}),
'scr_halfwave': () => build('scr_halfwave', [
    gen('w1', 'G1', 60, 180, {shape: 0, amplitude: 24, frequency: 50}), lamp('l1', 'L1', 180, 40, 120, 2.4),
    pot('rv', 'RV', 240, 120, 10000), cap('c1', 'C1', 340, 220, 1e-6, 90),
    part('d1', 'DIODE', 'D1', 380, 160, DIODE_1N4007), scr('t1', 'T1', 500, 140, {rot: 90}),
    gnd('gnd', 60, 320), gnd('gnd2', 340, 340), gnd('gnd3', 500, 320),
], ['w1:p>l1:a', 'l1:b>t1:a', 't1:k>gnd3:gnd', 'rv:a>l1:b', 'rv:w>c1:a', 'c1:b>gnd2:gnd', 'd1:a>c1:a', 'd1:k>t1:g',
    'w1:n>gnd:gnd'],
{tstop: 0.06, dt: 2e-5, method: 'be', ic: 'zero', probes: ['v:w1', 'v:t1']}),
'diac_relaxation': () => build('diac_relaxation', [
    vsrc('v1', 'V1', 60, 160, 60), res('r1', 'R1', 160, 40, 47000), cap('c1', 'C1', 280, 140, 1e-7, 90),
    part('di', 'DIAC', 'DI1', 360, 40, DB3), res('r2', 'R2', 480, 140, 100, 90),
    gnd('gnd', 60, 280), gnd('gnd2', 280, 280), gnd('gnd3', 480, 280),
], ['v1:p>r1:a', 'r1:b>c1:a', 'c1:b>gnd2:gnd', 'c1:a>di:a', 'di:b>r2:a', 'r2:b>gnd3:gnd', 'v1:n>gnd:gnd'],
{tstop: 0.01, dt: 2e-6, method: 'be', ic: 'zero', probes: ['v:c1', 'v:r2']}),
'triac_dimmer': () => build('triac_dimmer', [
    gen('w1', 'G1', 60, 180, {shape: 0, amplitude: 34, frequency: 50}), lamp('l1', 'L1', 180, 40, 120, 4.8),
    res('r1', 'R1', 240, 100, 470, 90), pot('rv', 'RV', 240, 200, 22000), cap('c1', 'C1', 340, 260, 4.7e-7, 90),
    part('di', 'DIAC', 'DI1', 400, 200, {vbo: 10, dv: 4, ih: 0.001, ron: 10}),
    part('t1', 'TRIAC', 'TR1', 520, 160,
        {model: 'BT136', igt: 0.011, ih: 0.005, vbo: 600, vt: 1.2, ron: 0.05, vgt: 0.7, rg: 50}, {rot: 90}),
    gnd('gnd', 60, 340), gnd('gnd2', 340, 380), gnd('gnd3', 520, 340),
], ['w1:p>l1:a', 'l1:b>t1:mt2', 't1:mt1>gnd3:gnd', 'r1:a>l1:b', 'r1:b>rv:a', 'rv:w>c1:a', 'c1:b>gnd2:gnd', 'c1:a>di:a',
    'di:b>t1:g', 'w1:n>gnd:gnd'],
{tstop: 0.06, dt: 2e-5, method: 'be', ic: 'zero', probes: ['v:w1', 'v:l1']}),
});

// Optoelectronics.
const photodiode = (id, label, x, y, lux, rot = 90) => part(id, 'PHOTODIODE', label, x, y,
    {model: 'BPW34', is: 2e-9, n: 1.5, temp: 27, maxCurrent: 0.1, s: 7e-8, lux}, rot ? {rot} : {});
const colourLed = (id, label, x, y, model, vf, rot = 0) =>
    part(id, 'LED', label, x, y, {model, vf, rOn: 20, maxCurrent: 0.03}, rot ? {rot} : {});
Object.assign(BUILDERS, {
'led_colors': () => build('led_colors', [
    vsrc('v1', 'V1', 60, 140, 12), res('r1', 'R1', 140, 40, 220), colourLed('d1', 'D1', 260, 40, 'red', 1.8),
    colourLed('d2', 'D2', 360, 40, 'green', 2.1), colourLed('d3', 'D3', 460, 40, 'blue', 3),
    colourLed('d4', 'D4', 560, 140, 'white', 3.1, 90), gnd('gnd', 60, 260),
], ['v1:p>r1:a', 'r1:b>d1:a', 'd1:k>d2:a', 'd2:k>d3:a', 'd3:k>d4:a', 'd4:k>gnd:gnd', 'v1:n>gnd:gnd']),
'ldr_night_light': () => build('ldr_night_light', [
    vsrc('v1', 'V1', 60, 180, 9), res('r1', 'R1', 200, 80, 22000, 90),
    part('ld', 'LDR', 'LDR', 200, 240, {model: 'GL5528', r10: 10000, gamma: 0.7, rdark: 1000000, lux: 1}, {rot: 90}),
    res('rl', 'RL', 380, 60, 470, 90), part('d1', 'LED', 'D1', 380, 160, {vf: 2, rOn: 20, maxCurrent: 0.03}, {rot: 90}),
    npn('q1', 'Q1', 360, 240, NPN_BC547), gnd('gnd', 60, 360), gnd('gnd2', 200, 360), gnd('gnd3', 380, 360),
], ['v1:p>r1:a', 'r1:b>ld:a', 'ld:b>gnd2:gnd', 'r1:b>q1:b', 'v1:p>rl:a', 'rl:b>d1:a', 'd1:k>q1:c', 'q1:e>gnd3:gnd',
    'v1:n>gnd:gnd']),
'photodiode_modes': () => build('photodiode_modes', [
    vsrc('v1', 'V1', 60, 160, 9), res('r1', 'R1', 200, 60, 100000, 90), photodiode('pd1', 'PD1', 200, 180, 1000, 270),
    vmeter('vm1', 'VM1', 320, 70),
    photodiode('pd2', 'PD2', 460, 140, 1000, 90), res('r2', 'R2', 580, 140, 1000000, 90), vmeter('vm2', 'VM2', 700, 150),
    gnd('gnd', 60, 300), gnd('gnd2', 200, 300), gnd('gnd3', 580, 300),
], ['v1:p>r1:a', 'r1:b>pd1:k', 'pd1:a>gnd2:gnd', 'vm1:p>r1:a', 'vm1:n>r1:b', 'pd2:a>r2:a', 'pd2:k>r2:b',
    'r2:b>gnd3:gnd', 'vm2:p>r2:a', 'vm2:n>r2:b', 'v1:n>gnd:gnd']),
'optocoupler_switch': () => build('optocoupler_switch', [
    vsrc('v1', 'V1', 60, 160, 5), part('s1', 'SWITCH', 'S1', 140, 60, {closed: 1}), res('r1', 'R1', 240, 60, 470),
    part('ok1', 'OPTOCOUPLER', 'OK1', 360, 120, {model: 'PC817', vf: 1.2, rOn: 15, maxCurrent: 0.05, ctr: 1, is: 1e-14,
        bf: 300, br: 1, va: 0, temp: 27}),
    res('rl', 'RL', 500, 60, 2200, 90), vmeter('vm1', 'VM1', 500, 180), vsrc('v2', 'V2', 640, 160, 12),
    gnd('gnd', 60, 280), gnd('gnd2', 320, 280), gnd('gnd3', 640, 280),
], ['v1:p>s1:a', 's1:b>r1:a', 'r1:b>ok1:a', 'ok1:k>gnd2:gnd', 'v2:p>rl:a', 'rl:b>ok1:c', 'ok1:e>gnd3:gnd',
    'vm1:p>ok1:c', 'vm1:n>ok1:e', 'v1:n>gnd:gnd', 'v2:n>gnd3:gnd']),
});

// Voltage levels of the logic families.
const logicGate = (id, label, x, y, kind, family) => part(id, 'LOGIC_GATE', label, x, y, {kind, family, vcc: 5});
Object.assign(BUILDERS, {
'logic_levels': () => swept(build('logic_levels', [
    vsrc('v1', 'V1', 60, 180, 5), pot('rv', 'RV', 160, 160, 1000), vmeter('vm0', 'Vin', 240, 260),
    logicGate('u1', 'HC', 360, 60, 0, 0), logicGate('u2', 'LS', 360, 160, 0, 1), logicGate('u3', 'CD', 360, 260, 0, 2),
    vmeter('vm1', 'V HC', 520, 60), vmeter('vm2', 'V LS', 520, 160), vmeter('vm3', 'V 4000', 520, 260),
    gnd('gnd', 60, 380), gnd('gnd2', 520, 380),
], ['v1:p>rv:a', 'rv:b>gnd:gnd', 'v1:n>gnd:gnd', 'rv:w>vm0:p', 'vm0:n>gnd:gnd', 'rv:w>u1:a', 'rv:w>u2:a', 'rv:w>u3:a',
    'u1:y>vm1:p', 'u2:y>vm2:p', 'u3:y>vm3:p', 'vm1:n>gnd2:gnd', 'vm2:n>gnd2:gnd', 'vm3:n>gnd2:gnd']),
{source: 'rv', start: 0, stop: 1, step: 0.01, x: 'n:rv:w', y: ['n:u1:y', 'n:u2:y']}),
});

// Measuring instruments: capacitor connections, the LCR meter, an analog voltmeter and the frequency counter.
// The drawing of a capacitor exercise shows the readings at the end of the oscilloscope run: the capacitors start empty, and
// the DC solution alone cannot tell how series capacitors share the voltage.
const capacitorSet = (id, nodes, wires) => {
    const circuit = build(id, nodes, wires, {tstop: 0.05, dt: 0.0001, method: 'be', ic: 'zero'});
    circuit.meta.readings = 'tran';
    return circuit;
};
const lcr = (id, label, x, y, f, rot = 90) => part(id, 'LCR_METER', label, x, y, {f}, rot ? {rot} : {});
const analog = (id, label, x, y, rv, rot = 90) =>
    part(id, 'VOLTMETER', label, x, y, {display: 1, range: 10, 'class': 1.5, rv}, rot ? {rot} : {});
Object.assign(BUILDERS, {
'cap_series': () => capacitorSet('cap_series', [
    vsrc('v1', 'V1', 60, 140, 12), res('r1', 'R1', 140, 60, 1000), cap('c1', 'C1', 280, 60, 0.000002),
    cap('c2', 'C2', 440, 60, 0.000003), vmeter('vm1', 'U1', 290, 160, 0), vmeter('vm2', 'U2', 450, 160, 0),
    gnd('gnd', 60, 260),
], ['v1:p>r1:a', 'r1:b>c1:a', 'c1:b>c2:a', 'c2:b>v1:n', 'v1:n>gnd:gnd', 'c1:a>vm1:p', 'c1:b>vm1:n', 'c2:a>vm2:p', 'c2:b>vm2:n']),
'cap_parallel': () => capacitorSet('cap_parallel', [
    vsrc('v1', 'V1', 60, 140, 12), res('r1', 'R1', 140, 40, 1000), cap('c1', 'C1', 280, 120, 0.000002, 90),
    cap('c2', 'C2', 400, 120, 0.000003, 90), vmeter('vm1', 'U', 520, 130), gnd('gnd', 60, 260),
], ['v1:p>r1:a', 'r1:b>c1:a', 'c1:a>c2:a', 'c2:a>vm1:p', 'c1:b>c2:b', 'c2:b>vm1:n', 'vm1:n>v1:n', 'v1:n>gnd:gnd']),
'cap_mixed': () => capacitorSet('cap_mixed', [
    vsrc('v1', 'V1', 60, 140, 12), res('r1', 'R1', 140, 60, 1000), cap('c1', 'C1', 260, 60, 0.000006),
    vmeter('vm1', 'U1', 270, 160, 0), cap('c2', 'C2', 400, 120, 0.000001, 90), cap('c3', 'C3', 520, 120, 0.000002, 90),
    vmeter('vm2', 'U23', 640, 130), gnd('gnd', 60, 260),
], ['v1:p>r1:a', 'r1:b>c1:a', 'c1:b>c2:a', 'c2:a>c3:a', 'c3:a>vm2:p', 'c2:b>c3:b', 'c3:b>vm2:n', 'vm2:n>v1:n', 'v1:n>gnd:gnd',
    'c1:a>vm1:p', 'c1:b>vm1:n']),
'lcr_mixed': () => build('lcr_mixed', [
    lcr('lcr1', 'LCR', 60, 140, 1000), cap('c1', 'C1', 160, 40, 0.000001), cap('c2', 'C2', 300, 120, 0.0000022, 90),
    cap('c3', 'C3', 420, 120, 0.0000047, 90), gnd('gnd', 60, 260),
], ['lcr1:p>c1:a', 'c1:b>c2:a', 'c2:a>c3:a', 'c2:b>c3:b', 'c3:b>lcr1:n', 'lcr1:n>gnd:gnd']),
'analog_loading': () => build('analog_loading', [
    vsrc('v1', 'V1', 60, 140, 10), res('r1', 'R1', 160, 40, 100000), res('r2', 'R2', 300, 120, 100000, 90),
    analog('vm1', 'V', 440, 130, 200000), gnd('gnd', 60, 260),
], ['v1:p>r1:a', 'r1:b>r2:a', 'r2:b>v1:n', 'v1:n>gnd:gnd', 'r1:b>vm1:p', 'vm1:n>v1:n']),
'freq_counter': () => build('freq_counter', [
    gen('g1', 'G1', 60, 140, {shape: 0, amplitude: 5, offset: 0, frequency: 500, phase: 0}), res('r1', 'R1', 180, 40, 1000),
    part('fc1', 'FREQ_COUNTER', 'Hz', 320, 130, {gate: 0.1}, {rot: 90}), gnd('gnd', 60, 260),
], ['g1:p>r1:a', 'r1:b>fc1:p', 'fc1:n>g1:n', 'g1:n>gnd:gnd'], {tstop: 0.2, dt: 0.0001, method: 'trap', ic: 'zero'}),
});

/** Presets in menu order, with the teaching unit they belong to (a language string group_<group>). */
export const PRESETS = [
    {id: 'ohms_law', group: 'dc'},
    {id: 'voltage_divider', group: 'dc'},
    {id: 'parallel_kcl', group: 'dc'},
    {id: 'led_switch', group: 'dc'},
    {id: 'pot_divider', group: 'dc'},
    {id: 'loaded_divider', group: 'dc'},
    {id: 'wheatstone', group: 'dc'},
    {id: 'superposition', group: 'dc'},
    {id: 'current_divider', group: 'dc'},
    {id: 'staircase_switch', group: 'dc'},
    {id: 'fuse_protection', group: 'dc'},
    {id: 'lamp_power', group: 'dc'},
    {id: 'max_power', group: 'dc'},
    {id: 'thevenin', group: 'dc'},
    {id: 'generator_modes', group: 'dc'},
    {id: 'generator_internal_r', group: 'dc'},
    {id: 'generators_series_parallel', group: 'dc'},
    {id: 'resistor_temperature', group: 'dc'},
    {id: 'kirchhoff_two_loops', group: 'dc'},
    {id: 'potentials', group: 'dc'},
    {id: 'star_delta_transform', group: 'dc'},
    {id: 'fault_series_open', group: 'fault'},
    {id: 'fault_series_short', group: 'fault'},
    {id: 'fault_divider_drift', group: 'fault'},
    {id: 'fault_bjt_base_open', group: 'fault'},
    {id: 'bjt_test', group: 'fault'},
    {id: 'bjt_test_fault_open', group: 'fault'},
    {id: 'bjt_test_fault_short', group: 'fault'},
    {id: 'char_diode', group: 'char'},
    {id: 'char_zener', group: 'char'},
    {id: 'char_bjt_input', group: 'char'},
    {id: 'char_bjt_output', group: 'char'},
    {id: 'char_mosfet', group: 'char'},
    {id: 'char_jfet_output', group: 'char'},
    {id: 'char_jfet_transfer', group: 'char'},
    {id: 'char_ce_transfer', group: 'char'},
    {id: 'opamp_transfer', group: 'char'},
    {id: 'diode_forward', group: 'semi'},
    {id: 'zener_regulator', group: 'semi'},
    {id: 'regulator_dropout', group: 'semi'},
    {id: 'zener_vs_ic_regulator', group: 'semi'},
    {id: 'npn_switch', group: 'semi'},
    {id: 'bjt_fixed_bias', group: 'semi'},
    {id: 'bjt_divider_bias', group: 'semi'},
    {id: 'jfet_self_bias', group: 'semi'},
    {id: 'scr_latch', group: 'semi'},
    {id: 'scr_two_transistor', group: 'semi'},
    {id: 'scr_halfwave', group: 'semi'},
    {id: 'diac_relaxation', group: 'semi'},
    {id: 'triac_dimmer', group: 'semi'},
    {id: 'led_colors', group: 'semi'},
    {id: 'ldr_night_light', group: 'semi'},
    {id: 'photodiode_modes', group: 'semi'},
    {id: 'optocoupler_switch', group: 'semi'},
    {id: 'emitter_follower', group: 'semi'},
    {id: 'current_mirror', group: 'semi'},
    {id: 'mosfet_switch', group: 'semi'},
    {id: 'cmos_inverter', group: 'semi'},
    {id: 'cmos_inverter_transfer', group: 'semi'},
    {id: 'cmos_nand', group: 'semi'},
    {id: 'cmos_nor', group: 'semi'},
    {id: 'logic_levels', group: 'semi'},
    {id: 'analog_loading', group: 'dc'},
    {id: 'cap_series', group: 'tran'},
    {id: 'cap_parallel', group: 'tran'},
    {id: 'cap_mixed', group: 'tran'},
    {id: 'freq_counter', group: 'tran'},
    {id: 'rc_charge', group: 'tran'},
    {id: 'rc_discharge', group: 'tran'},
    {id: 'rl_rise', group: 'tran'},
    {id: 'rlc_ringing', group: 'tran'},
    {id: 'rc_lowpass', group: 'tran'},
    {id: 'half_wave_rectifier', group: 'tran'},
    {id: 'bridge_rectifier', group: 'tran'},
    {id: 'power_supply_full', group: 'tran'},
    {id: 'flyback_diode', group: 'tran'},
    {id: 'transistor_relay', group: 'tran'},
    {id: 'lcr_mixed', group: 'ac'},
    {id: 'ac_rc_lowpass', group: 'ac'},
    {id: 'ac_cr_highpass', group: 'ac'},
    {id: 'ac_series_resonance', group: 'ac'},
    {id: 'ac_bandpass', group: 'ac'},
    {id: 'ac_parallel_resonance', group: 'ac'},
    {id: 'ac_wien_bridge', group: 'ac'},
    {id: 'ac_coil_pf', group: 'ac'},
    {id: 'ac_pf_correction', group: 'ac'},
    {id: 'ac_transformer', group: 'ac'},
    {id: 'autotransformer_ratio', group: 'ac'},
    {id: 'inductor_geometry', group: 'ac'},
    {id: 'ac_phase_difference', group: 'ac'},
    {id: 'ac_parallel_rlc_ammeters', group: 'ac'},
    {id: 'ac_power_factor_measure', group: 'ac'},
    {id: 'coupled_resonant', group: 'ac'},
    {id: 'opamp_inverting', group: 'amp'},
    {id: 'opamp_noninverting', group: 'amp'},
    {id: 'opamp_follower', group: 'amp'},
    {id: 'opamp_summing', group: 'amp'},
    {id: 'opamp_difference', group: 'amp'},
    {id: 'opamp_comparator', group: 'amp'},
    {id: 'opamp_schmitt', group: 'amp'},
    {id: 'opamp_integrator', group: 'amp'},
    {id: 'opamp_differentiator', group: 'amp'},
    {id: 'opamp_active_lowpass', group: 'amp'},
    {id: 'ce_amplifier', group: 'amp'},
    {id: 'hybrid_pi_ce', group: 'amp'},
    {id: 'amp_rin_rout', group: 'amp'},
    {id: 'cs_amplifier', group: 'amp'},
    {id: 'h_bridge', group: 'amp'},
    {id: 'square_inverter', group: 'amp'},
    {id: 'darlington', group: 'amp'},
    {id: 'two_stage_ce', group: 'amp'},
    {id: 'negative_feedback', group: 'amp'},
    {id: 'class_b_pushpull', group: 'amp'},
    {id: 'class_ab_pushpull', group: 'amp'},
    {id: 'opamp_power_booster', group: 'amp'},
    {id: 'three_star_balanced', group: 'three'},
    {id: 'three_delta_load', group: 'three'},
    {id: 'three_unbalanced', group: 'three'},
    {id: 'three_two_wattmeter', group: 'three'},
    {id: 'three_pf_correction', group: 'three'},
    {id: 'three_one_wattmeter', group: 'three'},
    {id: 'three_three_wattmeter', group: 'three'},
];

/**
 * The exercises of the 2024 curriculum in the order of the syllabus. They repeat presets of the groups above; each entry is a
 * menu group with the language string group_<group>.
 */
export const CURRICULUM = [
    {group: 'curriculum_electronics', presets: [
        'diode_forward', 'char_diode', 'zener_regulator', 'char_zener', 'char_bjt_input', 'char_bjt_output', 'char_mosfet',
        'char_jfet_output', 'char_jfet_transfer', 'jfet_self_bias', 'scr_latch', 'scr_two_transistor', 'scr_halfwave',
        'diac_relaxation', 'triac_dimmer', 'led_colors', 'ldr_night_light', 'photodiode_modes', 'optocoupler_switch',
        'bjt_test', 'bjt_test_fault_open', 'bjt_test_fault_short',
        'char_ce_transfer', 'opamp_transfer', 'bjt_fixed_bias', 'mosfet_switch', 'led_switch', 'bjt_divider_bias',
        'ce_amplifier', 'hybrid_pi_ce',
        'amp_rin_rout', 'cs_amplifier', 'opamp_noninverting', 'opamp_inverting', 'opamp_summing', 'opamp_difference',
        'half_wave_rectifier', 'bridge_rectifier',
        'power_supply_full', 'regulator_dropout', 'zener_vs_ic_regulator', 'square_inverter', 'cmos_inverter',
        'cmos_inverter_transfer', 'cmos_nand', 'cmos_nor', 'logic_levels',
        'darlington',
        'two_stage_ce', 'negative_feedback', 'class_b_pushpull', 'class_ab_pushpull', 'opamp_power_booster',
    ]},
    {group: 'curriculum_fee1', presets: [
        'ohms_law', 'resistor_temperature', 'parallel_kcl', 'voltage_divider', 'pot_divider', 'loaded_divider',
        'generator_modes', 'generator_internal_r', 'generators_series_parallel', 'kirchhoff_two_loops',
        'potentials', 'superposition', 'thevenin', 'wheatstone', 'star_delta_transform', 'max_power', 'lamp_power',
        'rc_charge', 'rc_discharge', 'rl_rise', 'flyback_diode',
        'inductor_geometry', 'cap_series', 'cap_parallel', 'cap_mixed', 'analog_loading',
    ]},
    {group: 'curriculum_fee2', presets: [
        'ac_phase_difference', 'ac_rc_lowpass', 'ac_cr_highpass', 'ac_series_resonance', 'ac_parallel_resonance',
        'ac_parallel_rlc_ammeters', 'ac_bandpass', 'ac_coil_pf', 'ac_power_factor_measure', 'ac_pf_correction',
        'rlc_ringing', 'ac_transformer', 'autotransformer_ratio', 'coupled_resonant', 'three_star_balanced', 'three_delta_load',
        'three_unbalanced', 'three_one_wattmeter', 'three_two_wattmeter', 'three_three_wattmeter',
        'three_pf_correction', 'lcr_mixed', 'freq_counter',
    ]},
];

/**
 * Circuit of a preset.
 *
 * @param {string} id preset id
 * @returns {object|null} electrolab-v1 circuit, or null for an unknown id
 */
export function getPreset(id) {
    return BUILDERS[id] ? BUILDERS[id]() : null;
}
