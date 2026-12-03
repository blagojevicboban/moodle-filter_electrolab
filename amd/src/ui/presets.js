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
 * @module     filter_electrolab/ui/presets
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
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 40, y: 120, props: {voltage: 5}},
        {id: 'am1', type: 'AMMETER', label: 'A1', x: 160, y: 40},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 280, y: 40, props: {resistance: 1000}},
        {id: 'vm1', type: 'VOLTMETER', label: 'VM1', x: 290, y: 140},
        {id: 'gnd', type: 'GROUND', x: 180, y: 200},
    ], ['v1:p>am1:p', 'am1:n>r1:a', 'r1:b>v1:n', 'v1:n>gnd:gnd', 'r1:a>vm1:p', 'r1:b>vm1:n']),
    'voltage_divider': () => build('voltage_divider', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 40, y: 120, props: {voltage: 10}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 160, y: 40, props: {resistance: 1000}},
        {id: 'r2', type: 'RESISTOR', label: 'R2', x: 300, y: 40, props: {resistance: 3000}},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vout', x: 310, y: 140},
        {id: 'gnd', type: 'GROUND', x: 180, y: 200},
    ], ['v1:p>r1:a', 'r1:b>r2:a', 'r2:b>v1:n', 'v1:n>gnd:gnd', 'r2:a>vm1:p', 'r2:b>vm1:n']),
    'parallel_kcl': () => build('parallel_kcl', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 40, y: 120, props: {voltage: 12}},
        {id: 'am0', type: 'AMMETER', label: 'Itot', x: 140, y: 40},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 260, y: 40, props: {resistance: 600}},
        {id: 'am1', type: 'AMMETER', label: 'I1', x: 380, y: 40},
        {id: 'r2', type: 'RESISTOR', label: 'R2', x: 260, y: 160, props: {resistance: 300}},
        {id: 'am2', type: 'AMMETER', label: 'I2', x: 380, y: 160},
        {id: 'gnd', type: 'GROUND', x: 100, y: 220},
    ], ['v1:p>am0:p', 'am0:n>r1:a', 'am0:n>r2:a', 'r1:b>am1:p', 'r2:b>am2:p', 'am1:n>v1:n', 'am2:n>v1:n', 'v1:n>gnd:gnd']),
    'led_switch': () => build('led_switch', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 40, y: 120, props: {voltage: 5}},
        {id: 's1', type: 'SWITCH', label: 'S1', x: 140, y: 40, props: {closed: 1}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 260, y: 40, props: {resistance: 150}},
        {id: 'd1', type: 'LED', label: 'LED1', x: 380, y: 40, props: {vf: 2, rOn: 20, maxCurrent: 0.03}},
        {id: 'am1', type: 'AMMETER', label: 'I', x: 380, y: 140},
        {id: 'gnd', type: 'GROUND', x: 200, y: 200},
    ], ['v1:p>s1:a', 's1:b>r1:a', 'r1:b>d1:a', 'd1:k>am1:p', 'am1:n>v1:n', 'v1:n>gnd:gnd']),
    'pot_divider': () => build('pot_divider', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 40, y: 140, props: {voltage: 10}},
        {id: 'rv1', type: 'POTENTIOMETER', label: 'RV1', x: 180, y: 80, props: {resistance: 10000, position: 0.25}},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vout', x: 300, y: 20},
        {id: 'gnd', type: 'GROUND', x: 200, y: 240},
    ], ['v1:p>rv1:a', 'rv1:b>v1:n', 'v1:n>gnd:gnd', 'rv1:w>vm1:p', 'vm1:n>gnd:gnd']),
    'loaded_divider': () => build('loaded_divider', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 40, y: 140, props: {voltage: 12}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 160, y: 40, props: {resistance: 1000}},
        {id: 'r2', type: 'RESISTOR', label: 'R2', x: 300, y: 140, props: {resistance: 1000}},
        {id: 'rl', type: 'RESISTOR', label: 'RL', x: 420, y: 140, props: {resistance: 1000}},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vout', x: 360, y: 40},
        {id: 'gnd', type: 'GROUND', x: 200, y: 240},
    ], ['v1:p>r1:a', 'r1:b>r2:a', 'r1:b>rl:a', 'r2:b>v1:n', 'rl:b>v1:n', 'v1:n>gnd:gnd', 'r1:b>vm1:p', 'vm1:n>v1:n']),
    'wheatstone': () => build('wheatstone', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 40, y: 140, props: {voltage: 10}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 180, y: 40, props: {resistance: 100}},
        {id: 'r2', type: 'RESISTOR', label: 'R2', x: 340, y: 40, props: {resistance: 200}},
        {id: 'r3', type: 'RESISTOR', label: 'R3', x: 180, y: 220, props: {resistance: 100}},
        {id: 'r4', type: 'RESISTOR', label: 'R4', x: 340, y: 220, props: {resistance: 200}},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vab', x: 270, y: 130},
        {id: 'gnd', type: 'GROUND', x: 60, y: 300},
    ], ['v1:p>r1:a', 'v1:p>r3:a', 'r1:b>r2:a', 'r3:b>r4:a', 'r2:b>v1:n', 'r4:b>v1:n', 'v1:n>gnd:gnd',
        'r1:b>vm1:p', 'r3:b>vm1:n']),
    'superposition': () => build('superposition', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 40, y: 40, props: {voltage: 10}},
        {id: 'v2', type: 'VOLTAGE_SOURCE', label: 'V2', x: 40, y: 200, props: {voltage: 5}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 180, y: 40, props: {resistance: 1000}},
        {id: 'r2', type: 'RESISTOR', label: 'R2', x: 180, y: 200, props: {resistance: 2000}},
        {id: 'r3', type: 'RESISTOR', label: 'R3', x: 340, y: 120, props: {resistance: 2000}},
        {id: 'vm1', type: 'VOLTMETER', label: 'V(R3)', x: 440, y: 120},
        {id: 'gnd', type: 'GROUND', x: 200, y: 300},
    ], ['v1:p>r1:a', 'v2:p>r2:a', 'r1:b>r3:a', 'r2:b>r3:a', 'r3:b>v1:n', 'v1:n>v2:n', 'v2:n>gnd:gnd',
        'r3:a>vm1:p', 'r3:b>vm1:n']),
    'current_divider': () => build('current_divider', [
        {id: 'i1', type: 'CURRENT_SOURCE', label: 'I1', x: 40, y: 140, props: {current: 0.009}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 280, y: 40, props: {resistance: 1000}},
        {id: 'am1', type: 'AMMETER', label: 'I(R1)', x: 160, y: 40},
        {id: 'r2', type: 'RESISTOR', label: 'R2', x: 280, y: 200, props: {resistance: 2000}},
        {id: 'am2', type: 'AMMETER', label: 'I(R2)', x: 160, y: 200},
        {id: 'vm1', type: 'VOLTMETER', label: 'V', x: 420, y: 120},
        {id: 'gnd', type: 'GROUND', x: 40, y: 300},
    ], ['i1:p>am1:p', 'i1:p>am2:p', 'am1:n>r1:a', 'am2:n>r2:a', 'r1:b>i1:n', 'r2:b>i1:n', 'i1:n>gnd:gnd',
        'r1:a>vm1:p', 'r1:b>vm1:n']),
    'staircase_switch': () => build('staircase_switch', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 40, y: 160, props: {voltage: 12}},
        {id: 's1', type: 'SWITCH_SPDT', label: 'S1', x: 160, y: 80, props: {pos: 0}},
        {id: 's2', type: 'SWITCH_SPDT', label: 'S2', x: 360, y: 80, props: {pos: 0}},
        {id: 'l1', type: 'LAMP', label: 'L1', x: 480, y: 160, props: {resistance: 60, ratedPower: 2.4}},
        {id: 'gnd', type: 'GROUND', x: 200, y: 280},
    ], ['v1:p>s1:c', 's1:a>s2:a', 's1:b>s2:b', 's2:c>l1:a', 'l1:b>v1:n', 'v1:n>gnd:gnd']),
    'fuse_protection': () => build('fuse_protection', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 40, y: 140, props: {voltage: 12}},
        {id: 'f1', type: 'FUSE', label: 'F1', x: 160, y: 40, props: {ratedCurrent: 0.5}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 300, y: 40, props: {resistance: 100}},
        {id: 'am1', type: 'AMMETER', label: 'I', x: 300, y: 160},
        {id: 'gnd', type: 'GROUND', x: 140, y: 240},
    ], ['v1:p>f1:a', 'f1:b>r1:a', 'r1:b>am1:p', 'am1:n>v1:n', 'v1:n>gnd:gnd']),
    'lamp_power': () => build('lamp_power', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 40, y: 160, props: {voltage: 12}},
        {id: 'w1', type: 'WATTMETER', label: 'W1', x: 180, y: 60},
        {id: 'l1', type: 'LAMP', label: 'L1', x: 340, y: 160, props: {resistance: 60, ratedPower: 2.4}},
        {id: 'gnd', type: 'GROUND', x: 200, y: 280},
    ], ['v1:p>w1:ip', 'w1:in>l1:a', 'l1:b>v1:n', 'v1:n>gnd:gnd', 'w1:vp>l1:a', 'w1:vn>v1:n']),
    'max_power': () => build('max_power', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 40, y: 160, props: {voltage: 10}},
        {id: 'r1', type: 'RESISTOR', label: 'Rint', x: 160, y: 40, props: {resistance: 100}},
        {id: 'w1', type: 'WATTMETER', label: 'Pload', x: 300, y: 40},
        {id: 'rl', type: 'RESISTOR', label: 'RL', x: 440, y: 160, props: {resistance: 100}},
        {id: 'gnd', type: 'GROUND', x: 200, y: 280},
    ], ['v1:p>r1:a', 'r1:b>w1:ip', 'w1:in>rl:a', 'rl:b>v1:n', 'v1:n>gnd:gnd', 'w1:vp>rl:a', 'w1:vn>v1:n']),
    'thevenin': () => build('thevenin', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 40, y: 120, props: {voltage: 12}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 160, y: 40, props: {resistance: 600}},
        {id: 'r2', type: 'RESISTOR', label: 'R2', x: 300, y: 40, props: {resistance: 300}},
        {id: 'vm1', type: 'VOLTMETER', label: 'Voc', x: 310, y: 140},
        {id: 'om1', type: 'OHMMETER', label: 'Rth', x: 440, y: 140},
        {id: 'gnd', type: 'GROUND', x: 180, y: 200},
    ], ['v1:p>r1:a', 'r1:b>r2:a', 'r2:b>v1:n', 'v1:n>gnd:gnd', 'r2:a>vm1:p', 'r2:b>vm1:n', 'r2:a>om1:p', 'r2:b>om1:n']),
    'diode_forward': () => build('diode_forward', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 40, y: 120, props: {voltage: 5}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 160, y: 40, props: {resistance: 330}},
        {id: 'd1', type: 'DIODE', label: 'D1', x: 300, y: 40, props: DIODE_1N4148},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vf', x: 310, y: 140},
        {id: 'gnd', type: 'GROUND', x: 180, y: 200},
    ], ['v1:p>r1:a', 'r1:b>d1:a', 'd1:k>v1:n', 'v1:n>gnd:gnd', 'd1:a>vm1:p', 'd1:k>vm1:n']),
    'zener_regulator': () => build('zener_regulator', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 40, y: 120, props: {voltage: 12}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 160, y: 40, props: {resistance: 470}},
        {id: 'z1', type: 'ZENER', label: 'DZ1', x: 300, y: 120, props: ZENER_5V1},
        {id: 'rl', type: 'RESISTOR', label: 'RL', x: 440, y: 120, props: {resistance: 1000}},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vout', x: 440, y: 40},
        {id: 'gnd', type: 'GROUND', x: 300, y: 220},
    ], ['v1:p>r1:a', 'r1:b>z1:k', 'z1:a>v1:n', 'v1:n>gnd:gnd', 'r1:b>rl:a', 'rl:b>z1:a', 'rl:a>vm1:p', 'rl:b>vm1:n']),
    'npn_switch': () => build('npn_switch', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'Vcc', x: 40, y: 160, props: {voltage: 5}},
        {id: 'v2', type: 'VOLTAGE_SOURCE', label: 'Vin', x: 40, y: 280, props: {voltage: 5}},
        {id: 'rb', type: 'RESISTOR', label: 'RB', x: 140, y: 280, props: {resistance: 4700}},
        {id: 'rc', type: 'RESISTOR', label: 'RC', x: 260, y: 40, props: {resistance: 330}},
        {id: 'd1', type: 'LED', label: 'D1', x: 260, y: 120},
        {id: 'q1', type: 'NPN', label: 'Q1', x: 300, y: 200, props: NPN_BC547},
        {id: 'gnd', type: 'GROUND', x: 200, y: 400},
    ], ['v1:p>rc:a', 'rc:b>d1:a', 'd1:k>q1:c', 'v2:p>rb:a', 'rb:b>q1:b', 'q1:e>gnd:gnd', 'v1:n>gnd:gnd',
        'v2:n>gnd:gnd']),
    'bjt_fixed_bias': () => build('bjt_fixed_bias', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'Vcc', x: 40, y: 160, props: {voltage: 10}},
        {id: 'rb', type: 'RESISTOR', label: 'RB', x: 140, y: 80, props: {resistance: 1000000}},
        {id: 'rc', type: 'RESISTOR', label: 'RC', x: 260, y: 40, props: {resistance: 4700}},
        {id: 'q1', type: 'NPN', label: 'Q1', x: 300, y: 120, props: Object.assign({}, NPN_BC547, NPN_FLAT)},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vce', x: 440, y: 140},
        {id: 'gnd', type: 'GROUND', x: 200, y: 300},
    ], ['v1:p>rb:a', 'v1:p>rc:a', 'rb:b>q1:b', 'rc:b>q1:c', 'q1:e>gnd:gnd', 'v1:n>gnd:gnd', 'q1:c>vm1:p', 'q1:e>vm1:n']),
    'fault_series_open': () => build('fault_series_open', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 40, y: 120, props: {voltage: 12}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 140, y: 40, props: {resistance: 1000}},
        {id: 'r2', type: 'RESISTOR', label: 'R2', x: 280, y: 40, props: {resistance: 1000}, fault: {kind: 'open'}},
        {id: 'r3', type: 'RESISTOR', label: 'R3', x: 420, y: 40, props: {resistance: 1000}},
        {id: 'vm1', type: 'VOLTMETER', label: 'VM1', x: 150, y: 150},
        {id: 'vm2', type: 'VOLTMETER', label: 'VM2', x: 290, y: 150},
        {id: 'vm3', type: 'VOLTMETER', label: 'VM3', x: 430, y: 150},
        {id: 'gnd', type: 'GROUND', x: 40, y: 220},
    ], ['v1:p>r1:a', 'r1:b>r2:a', 'r2:b>r3:a', 'r3:b>v1:n', 'v1:n>gnd:gnd', 'vm1:p>r1:a', 'vm1:n>r1:b', 'vm2:p>r2:a',
        'vm2:n>r2:b', 'vm3:p>r3:a', 'vm3:n>r3:b']),
    'fault_series_short': () => build('fault_series_short', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 40, y: 120, props: {voltage: 12}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 140, y: 40, props: {resistance: 1000}},
        {id: 'r2', type: 'RESISTOR', label: 'R2', x: 280, y: 40, props: {resistance: 1000}},
        {id: 'r3', type: 'RESISTOR', label: 'R3', x: 420, y: 40, props: {resistance: 1000}, fault: {kind: 'short'}},
        {id: 'vm1', type: 'VOLTMETER', label: 'VM1', x: 150, y: 150},
        {id: 'vm2', type: 'VOLTMETER', label: 'VM2', x: 290, y: 150},
        {id: 'vm3', type: 'VOLTMETER', label: 'VM3', x: 430, y: 150},
        {id: 'gnd', type: 'GROUND', x: 40, y: 220},
    ], ['v1:p>r1:a', 'r1:b>r2:a', 'r2:b>r3:a', 'r3:b>v1:n', 'v1:n>gnd:gnd', 'vm1:p>r1:a', 'vm1:n>r1:b', 'vm2:p>r2:a',
        'vm2:n>r2:b', 'vm3:p>r3:a', 'vm3:n>r3:b']),
    'fault_divider_drift': () => build('fault_divider_drift', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 40, y: 120, props: {voltage: 12}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 160, y: 40, props: {resistance: 1000}, fault: {kind: 'drift', factor: 3}},
        {id: 'r2', type: 'RESISTOR', label: 'R2', x: 300, y: 40, props: {resistance: 1000}},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vout', x: 310, y: 140},
        {id: 'gnd', type: 'GROUND', x: 180, y: 200},
    ], ['v1:p>r1:a', 'r1:b>r2:a', 'r2:b>v1:n', 'v1:n>gnd:gnd', 'r2:a>vm1:p', 'r2:b>vm1:n']),
    'fault_bjt_base_open': () => build('fault_bjt_base_open', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'Vcc', x: 40, y: 160, props: {voltage: 10}},
        {id: 'rb', type: 'RESISTOR', label: 'RB', x: 140, y: 80, props: {resistance: 1000000}},
        {id: 'rc', type: 'RESISTOR', label: 'RC', x: 260, y: 40, props: {resistance: 4700}},
        {
            id: 'q1', type: 'NPN', label: 'Q1', x: 300, y: 120, props: Object.assign({}, NPN_BC547, NPN_FLAT),
            fault: {kind: 'open', pin: 'b'},
        },
        {id: 'vm1', type: 'VOLTMETER', label: 'Vce', x: 440, y: 140},
        {id: 'gnd', type: 'GROUND', x: 200, y: 300},
    ], ['v1:p>rb:a', 'v1:p>rc:a', 'rb:b>q1:b', 'rc:b>q1:c', 'q1:e>gnd:gnd', 'v1:n>gnd:gnd', 'q1:c>vm1:p', 'q1:e>vm1:n']),
    'bjt_divider_bias': () => build('bjt_divider_bias', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'Vcc', x: 20, y: 140, props: {voltage: 12}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 120, y: 40, props: {resistance: 47000}},
        {id: 'r2', type: 'RESISTOR', label: 'R2', x: 120, y: 240, props: {resistance: 10000}},
        {id: 'rc', type: 'RESISTOR', label: 'RC', x: 340, y: 40, props: {resistance: 2200}},
        {id: 'q1', type: 'NPN', label: 'Q1', x: 340, y: 130, props: Object.assign({}, NPN_BC547, NPN_FLAT)},
        {id: 're', type: 'RESISTOR', label: 'RE', x: 340, y: 270, props: {resistance: 1000}},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vce', x: 500, y: 170},
        {id: 'gnd', type: 'GROUND', x: 240, y: 360},
    ], ['v1:p>r1:a', 'v1:p>rc:a', 'r1:b>q1:b', 'r2:a>q1:b', 'rc:b>q1:c', 'q1:e>re:a', 're:b>gnd:gnd', 'r2:b>gnd:gnd',
        'v1:n>gnd:gnd', 'q1:c>vm1:p', 'q1:e>vm1:n']),
    'emitter_follower': () => build('emitter_follower', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'Vcc', x: 40, y: 80, props: {voltage: 12}},
        {id: 'v2', type: 'VOLTAGE_SOURCE', label: 'Vin', x: 40, y: 240, props: {voltage: 5}},
        {id: 'q1', type: 'NPN', label: 'Q1', x: 240, y: 120, props: Object.assign({}, NPN_BC547, NPN_FLAT)},
        {id: 're', type: 'RESISTOR', label: 'RE', x: 240, y: 240, props: {resistance: 1000}},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vout', x: 400, y: 240},
        {id: 'gnd', type: 'GROUND', x: 160, y: 340},
    ], ['v1:p>q1:c', 'v2:p>q1:b', 'q1:e>re:a', 're:b>gnd:gnd', 'v1:n>gnd:gnd', 'v2:n>gnd:gnd', 're:a>vm1:p', 're:b>vm1:n']),
    'current_mirror': () => build('current_mirror', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 20, y: 40, props: {voltage: 10}},
        {id: 'rr', type: 'RESISTOR', label: 'Rref', x: 160, y: 40, props: {resistance: 9300}},
        {id: 'rl', type: 'RESISTOR', label: 'RL', x: 380, y: 40, props: {resistance: 2000}},
        {id: 'am1', type: 'AMMETER', label: 'Iout', x: 500, y: 120},
        {id: 'q1', type: 'NPN', label: 'Q1', x: 180, y: 200, props: Object.assign({}, NPN_BC547, NPN_FLAT)},
        {id: 'q2', type: 'NPN', label: 'Q2', x: 380, y: 200, props: Object.assign({}, NPN_BC547, NPN_FLAT)},
        {id: 'gnd', type: 'GROUND', x: 300, y: 340},
    ], ['v1:p>rr:a', 'v1:p>rl:a', 'rr:b>q1:c', 'rr:b>q1:b', 'q1:b>q2:b', 'q1:e>gnd:gnd', 'q2:e>gnd:gnd',
        'v1:n>gnd:gnd', 'rl:b>am1:p', 'q2:c>am1:n']),
    'mosfet_switch': () => build('mosfet_switch', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'Vdd', x: 40, y: 160, props: {voltage: 10}},
        {id: 'v2', type: 'VOLTAGE_SOURCE', label: 'Vgs', x: 40, y: 280, props: {voltage: 5}},
        {id: 'rd', type: 'RESISTOR', label: 'RD', x: 260, y: 40, props: {resistance: 1000}},
        {id: 'm1', type: 'NMOS', label: 'M1', x: 300, y: 160, props: Object.assign({}, MOS_2N7000, {model: '2N7000'})},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vds', x: 440, y: 180},
        {id: 'gnd', type: 'GROUND', x: 200, y: 400},
    ], ['v1:p>rd:a', 'rd:b>m1:d', 'v2:p>m1:g', 'm1:s>gnd:gnd', 'v1:n>gnd:gnd', 'v2:n>gnd:gnd', 'm1:d>vm1:p', 'm1:s>vm1:n']),
    'cmos_inverter': () => build('cmos_inverter', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'Vdd', x: 40, y: 40, props: {voltage: 5}},
        {id: 'v2', type: 'VOLTAGE_SOURCE', label: 'Vin', x: 40, y: 300, props: {voltage: 2.5}},
        {id: 'mp', type: 'PMOS', label: 'M1', x: 260, y: 60, props: Object.assign({}, MOS_P, {model: undefined})},
        {id: 'mn', type: 'NMOS', label: 'M2', x: 260, y: 250, props: Object.assign({}, MOS_N, {model: undefined})},
        {id: 'rl', type: 'RESISTOR', label: 'RL', x: 440, y: 160, props: {resistance: 100000}},
        {id: 'vm1', type: 'VOLTMETER', label: 'Vout', x: 560, y: 240},
        {id: 'gnd', type: 'GROUND', x: 200, y: 430},
    ], ['v1:p>mp:s', 'v2:p>mp:g', 'v2:p>mn:g', 'mp:d>mn:d', 'mn:s>gnd:gnd', 'mp:d>rl:a', 'rl:b>gnd:gnd',
        'v1:n>gnd:gnd', 'v2:n>gnd:gnd', 'mp:d>vm1:p', 'mn:s>vm1:n']),

    'rc_charge': () => build('rc_charge', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 40, y: 120, props: {voltage: 5}},
        {id: 's1', type: 'SWITCH_TIMED', label: 'S1', x: 140, y: 40, props: {closed: 0, t1: 0.001, t2: -1}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 280, y: 40, props: {resistance: 1000}},
        {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 420, y: 40, props: {capacitance: 1e-6}},
        {id: 'gnd', type: 'GROUND', x: 180, y: 200},
    ], ['v1:p>s1:a', 's1:b>r1:a', 'r1:b>c1:a', 'c1:b>v1:n', 'v1:n>gnd:gnd'],
    {tstop: 0.008, dt: 1e-5, method: 'trap', ic: 'zero', probes: ['v:c1', 'i:c1']}),
    'rc_discharge': () => build('rc_discharge', [
        {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 40, y: 120, props: {capacitance: 1e-6, v0: 5}},
        {id: 's1', type: 'SWITCH_TIMED', label: 'S1', x: 160, y: 40, props: {closed: 0, t1: 0.001, t2: -1}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 300, y: 40, props: {resistance: 1000}},
        {id: 'gnd', type: 'GROUND', x: 200, y: 200},
    ], ['c1:a>s1:a', 's1:b>r1:a', 'r1:b>c1:b', 'c1:b>gnd:gnd'],
    {tstop: 0.008, dt: 1e-5, method: 'trap', ic: 'explicit', probes: ['v:c1', 'i:r1']}),
    'rl_rise': () => build('rl_rise', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 40, y: 120, props: {voltage: 5}},
        {id: 's1', type: 'SWITCH_TIMED', label: 'S1', x: 140, y: 40, props: {closed: 0, t1: 0.001, t2: -1}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 280, y: 40, props: {resistance: 100}},
        {id: 'l1', type: 'INDUCTOR', label: 'L1', x: 420, y: 40, props: {inductance: 0.1}},
        {id: 'gnd', type: 'GROUND', x: 180, y: 200},
    ], ['v1:p>s1:a', 's1:b>r1:a', 'r1:b>l1:a', 'l1:b>v1:n', 'v1:n>gnd:gnd'],
    {tstop: 0.008, dt: 1e-5, method: 'trap', ic: 'zero', probes: ['i:l1', 'v:l1']}),
    'rlc_ringing': () => build('rlc_ringing', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 40, y: 120, props: {voltage: 5}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 160, y: 40, props: {resistance: 10}},
        {id: 'l1', type: 'INDUCTOR', label: 'L1', x: 300, y: 40, props: {inductance: 0.01}},
        {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 440, y: 40, props: {capacitance: 1e-5}},
        {id: 'gnd', type: 'GROUND', x: 180, y: 200},
    ], ['v1:p>r1:a', 'r1:b>l1:a', 'l1:b>c1:a', 'c1:b>v1:n', 'v1:n>gnd:gnd'],
    {tstop: 0.005, dt: 2e-6, method: 'trap', ic: 'zero', probes: ['v:c1', 'i:l1']}),
    'rc_lowpass': () => build('rc_lowpass', [
        {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 40, y: 120, props: {shape: 0, amplitude: 5, frequency: 159.155}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 180, y: 40, props: {resistance: 1000}},
        {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 340, y: 40, props: {capacitance: 1e-6}},
        {id: 'gnd', type: 'GROUND', x: 160, y: 200},
    ], ['w1:p>r1:a', 'r1:b>c1:a', 'c1:b>w1:n', 'w1:n>gnd:gnd'],
    {tstop: 0.02, dt: 2e-5, method: 'trap', ic: 'zero', probes: ['v:w1', 'v:c1']}),
    'half_wave_rectifier': () => build('half_wave_rectifier', [
        {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 40, y: 120, props: {shape: 0, amplitude: 10, frequency: 50}},
        {id: 'd1', type: 'DIODE', label: 'D1', x: 160, y: 40, props: Object.assign({}, DIODE_1N4148)},
        {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 320, y: 120, props: {capacitance: 1e-4}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 320, y: 200, props: {resistance: 1000}},
        {id: 'gnd', type: 'GROUND', x: 200, y: 280},
    ], ['w1:p>d1:a', 'd1:k>c1:a', 'd1:k>r1:a', 'c1:b>w1:n', 'r1:b>w1:n', 'w1:n>gnd:gnd'],
    {tstop: 0.06, dt: 5e-5, method: 'be', ic: 'zero', probes: ['v:w1', 'v:r1']}),
    'bridge_rectifier': () => build('bridge_rectifier', [
        {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 160, y: 180, props: {shape: 0, amplitude: 12, frequency: 50}},
        {id: 'd1', type: 'DIODE', label: 'D1', x: 300, y: 60, props: Object.assign({}, DIODE_1N4148)},
        {id: 'd2', type: 'DIODE', label: 'D2', x: 300, y: 300, props: Object.assign({}, DIODE_1N4148)},
        {id: 'd3', type: 'DIODE', label: 'D3', x: 20, y: 100, props: Object.assign({}, DIODE_1N4148)},
        {id: 'd4', type: 'DIODE', label: 'D4', x: 20, y: 260, props: Object.assign({}, DIODE_1N4148)},
        {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 460, y: 140, props: {capacitance: 2e-4}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 460, y: 240, props: {resistance: 470}},
        {id: 'gnd', type: 'GROUND', x: 300, y: 400},
    ], ['w1:p>d1:a', 'w1:n>d2:a', 'd1:k>c1:a', 'd2:k>c1:a', 'c1:a>r1:a', 'gnd:gnd>d3:a', 'gnd:gnd>d4:a', 'd3:k>w1:p',
        'd4:k>w1:n', 'c1:b>gnd:gnd', 'r1:b>gnd:gnd'],
    {tstop: 0.04, dt: 5e-5, method: 'be', ic: 'zero', probes: ['v:w1', 'v:r1']}),
    'flyback_diode': () => build('flyback_diode', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 40, y: 120, props: {voltage: 12}},
        {id: 's1', type: 'SWITCH_TIMED', label: 'S1', x: 140, y: 40, props: {closed: 1, t1: 0.002, t2: -1}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 280, y: 40, props: {resistance: 40}},
        {id: 'l1', type: 'INDUCTOR', label: 'L1', x: 420, y: 40, props: {inductance: 0.05}},
        {id: 'd1', type: 'DIODE', label: 'D1', x: 340, y: 140, props: Object.assign({}, DIODE_1N4148, {maxCurrent: 1})},
        {id: 'gnd', type: 'GROUND', x: 180, y: 220},
    ], ['v1:p>s1:a', 's1:b>r1:a', 'r1:b>l1:a', 'l1:b>v1:n', 'v1:n>gnd:gnd', 'l1:b>d1:a', 'd1:k>r1:a'],
    {tstop: 0.008, dt: 2e-5, method: 'trap', ic: 'dc', probes: ['i:l1', 'v:s1']}),
    'transistor_relay': () => build('transistor_relay', [
        {id: 'v1', type: 'VOLTAGE_SOURCE', label: 'V1', x: 40, y: 40, props: {voltage: 12}},
        {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 40, y: 300, props: {shape: 3, amplitude: 5, frequency: 200, duty: 0.5}},
        {id: 'l1', type: 'INDUCTOR', label: 'L1', x: 160, y: 40, props: {inductance: 0.02}},
        {id: 'r1', type: 'RESISTOR', label: 'R1', x: 300, y: 40, props: {resistance: 200}},
        {id: 'd1', type: 'DIODE', label: 'D1', x: 300, y: 160, props: Object.assign({}, DIODE_1N4148, {maxCurrent: 1})},
        {id: 'rb', type: 'RESISTOR', label: 'RB', x: 160, y: 300, props: {resistance: 4700}},
        {id: 'q1', type: 'NPN', label: 'Q1', x: 400, y: 200, props: Object.assign({}, NPN_BC547)},
        {id: 'gnd', type: 'GROUND', x: 300, y: 400},
    ], ['v1:p>l1:a', 'l1:b>r1:a', 'r1:b>q1:c', 'v1:p>d1:k', 'q1:c>d1:a', 'q1:e>gnd:gnd', 'w1:p>rb:a', 'rb:b>q1:b', 'w1:n>gnd:gnd',
        'v1:n>gnd:gnd'],
    {tstop: 0.01, dt: 2e-5, method: 'be', ic: 'zero', probes: ['v:w1', 'i:l1']}),
};

// Frequency range of the Bode plot of the AC exercises.
const AC_SWEEP = {fstart: 10, fstop: 100000, perDecade: 40};
Object.assign(BUILDERS, {
'ac_rc_lowpass': () => build('ac_rc_lowpass', [
    {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 40, y: 120, props: {shape: 0, amplitude: 5, frequency: 1591.55}},
    {id: 'r1', type: 'RESISTOR', label: 'R1', x: 180, y: 40, props: {resistance: 1000}},
    {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 340, y: 40, props: {capacitance: 1e-7}},
    {id: 'gnd', type: 'GROUND', x: 160, y: 200},
], ['w1:p>r1:a', 'r1:b>c1:a', 'c1:b>w1:n', 'w1:n>gnd:gnd'],
{tstop: 0.003, dt: 2e-6, method: 'trap', ic: 'zero', probes: ['v:w1', 'v:c1']},
Object.assign({frequency: 1591.55, out: 'v:c1', phasors: ['v:w1', 'v:r1', 'v:c1']}, AC_SWEEP)),
'ac_cr_highpass': () => build('ac_cr_highpass', [
    {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 40, y: 120, props: {shape: 0, amplitude: 5, frequency: 1591.55}},
    {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 180, y: 40, props: {capacitance: 1e-7}},
    {id: 'r1', type: 'RESISTOR', label: 'R1', x: 340, y: 40, props: {resistance: 1000}},
    {id: 'gnd', type: 'GROUND', x: 160, y: 200},
], ['w1:p>c1:a', 'c1:b>r1:a', 'r1:b>w1:n', 'w1:n>gnd:gnd'],
{tstop: 0.003, dt: 2e-6, method: 'trap', ic: 'zero', probes: ['v:w1', 'v:r1']},
Object.assign({frequency: 1591.55, out: 'v:r1', phasors: ['v:w1', 'v:c1', 'v:r1']}, AC_SWEEP)),
'ac_series_resonance': () => build('ac_series_resonance', [
    {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 40, y: 120, props: {shape: 0, amplitude: 10, frequency: 1591.55}},
    {id: 'r1', type: 'RESISTOR', label: 'R1', x: 160, y: 40, props: {resistance: 10}},
    {id: 'l1', type: 'INDUCTOR', label: 'L1', x: 300, y: 40, props: {inductance: 0.01}},
    {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 440, y: 40, props: {capacitance: 1e-6}},
    {id: 'gnd', type: 'GROUND', x: 180, y: 200},
], ['w1:p>r1:a', 'r1:b>l1:a', 'l1:b>c1:a', 'c1:b>w1:n', 'w1:n>gnd:gnd'],
{tstop: 0.004, dt: 4e-6, method: 'trap', ic: 'zero', probes: ['v:w1', 'v:c1']},
{frequency: 1591.55, out: 'v:c1', phasors: ['v:w1', 'v:l1', 'v:c1'], fstart: 100, fstop: 100000, perDecade: 100}),
'ac_bandpass': () => build('ac_bandpass', [
    {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 40, y: 120, props: {shape: 0, amplitude: 5, frequency: 5033}},
    {id: 'l1', type: 'INDUCTOR', label: 'L1', x: 160, y: 40, props: {inductance: 0.01}},
    {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 300, y: 40, props: {capacitance: 1e-7}},
    {id: 'r1', type: 'RESISTOR', label: 'R1', x: 440, y: 40, props: {resistance: 47}},
    {id: 'gnd', type: 'GROUND', x: 180, y: 200},
], ['w1:p>l1:a', 'l1:b>c1:a', 'c1:b>r1:a', 'r1:b>w1:n', 'w1:n>gnd:gnd'],
{tstop: 0.002, dt: 2e-6, method: 'trap', ic: 'zero', probes: ['v:w1', 'v:r1']},
{frequency: 5033, out: 'v:r1', phasors: ['v:w1', 'v:l1', 'v:c1', 'v:r1'], fstart: 100, fstop: 100000, perDecade: 100}),
'ac_parallel_resonance': () => build('ac_parallel_resonance', [
    {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 40, y: 140, props: {shape: 0, amplitude: 5, frequency: 1591.55}},
    {id: 'r1', type: 'RESISTOR', label: 'R1', x: 180, y: 40, props: {resistance: 1000}},
    {id: 'l1', type: 'INDUCTOR', label: 'L1', x: 340, y: 40, props: {inductance: 0.01}},
    {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 340, y: 140, props: {capacitance: 1e-6}},
    {id: 'gnd', type: 'GROUND', x: 180, y: 240},
], ['w1:p>r1:a', 'r1:b>l1:a', 'r1:b>c1:a', 'l1:b>w1:n', 'c1:b>w1:n', 'w1:n>gnd:gnd'],
{tstop: 0.004, dt: 4e-6, method: 'trap', ic: 'zero', probes: ['v:w1', 'v:l1']},
{frequency: 1591.55, out: 'v:l1', phasors: ['v:w1', 'i:w1', 'i:l1', 'i:c1'], fstart: 100, fstop: 100000, perDecade: 100}),
'ac_wien_bridge': () => build('ac_wien_bridge', [
    {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 40, y: 140, props: {shape: 0, amplitude: 9, frequency: 1591.55}},
    {id: 'r1', type: 'RESISTOR', label: 'R1', x: 160, y: 40, props: {resistance: 1000}},
    {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 300, y: 40, props: {capacitance: 1e-7}},
    {id: 'r2', type: 'RESISTOR', label: 'R2', x: 440, y: 40, props: {resistance: 1000}},
    {id: 'c2', type: 'CAPACITOR', label: 'C2', x: 440, y: 140, props: {capacitance: 1e-7}},
    {id: 'gnd', type: 'GROUND', x: 180, y: 240},
], ['w1:p>r1:a', 'r1:b>c1:a', 'c1:b>r2:a', 'c1:b>c2:a', 'r2:b>w1:n', 'c2:b>w1:n', 'w1:n>gnd:gnd'],
{tstop: 0.003, dt: 2e-6, method: 'trap', ic: 'zero', probes: ['v:w1', 'v:r2']},
Object.assign({frequency: 1591.55, out: 'v:r2', phasors: ['v:w1', 'v:r2']}, AC_SWEEP)),
'ac_coil_pf': () => build('ac_coil_pf', [
    {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 40, y: 120, props: {shape: 0, amplitude: 325, frequency: 50}},
    {id: 'r1', type: 'RESISTOR', label: 'R1', x: 180, y: 40, props: {resistance: 30}},
    {id: 'l1', type: 'INDUCTOR', label: 'L1', x: 340, y: 40, props: {inductance: 0.1}},
    {id: 'gnd', type: 'GROUND', x: 160, y: 200},
], ['w1:p>r1:a', 'r1:b>l1:a', 'l1:b>w1:n', 'w1:n>gnd:gnd'],
{tstop: 0.06, dt: 5e-5, method: 'trap', ic: 'zero', probes: ['v:w1', 'i:w1']},
{frequency: 50, out: 'v:l1', phasors: ['v:w1', 'v:r1', 'v:l1', 'i:w1'], fstart: 1, fstop: 1000, perDecade: 40}),
'ac_pf_correction': () => build('ac_pf_correction', [
    {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 40, y: 120, props: {shape: 0, amplitude: 325, frequency: 50}},
    {id: 'r1', type: 'RESISTOR', label: 'R1', x: 200, y: 40, props: {resistance: 30}},
    {id: 'l1', type: 'INDUCTOR', label: 'L1', x: 360, y: 40, props: {inductance: 0.1}},
    {id: 'c1', type: 'CAPACITOR', label: 'C1', x: 200, y: 160, props: {capacitance: 4.7e-5}},
    {id: 'gnd', type: 'GROUND', x: 160, y: 240},
], ['w1:p>r1:a', 'r1:b>l1:a', 'l1:b>w1:n', 'w1:p>c1:a', 'c1:b>w1:n', 'w1:n>gnd:gnd'],
{tstop: 0.06, dt: 5e-5, method: 'trap', ic: 'zero', probes: ['v:w1', 'i:w1']},
{frequency: 50, out: 'v:l1', phasors: ['v:w1', 'i:w1', 'i:l1', 'i:c1'], fstart: 1, fstop: 1000, perDecade: 40}),
'three_star_balanced': () => build('three_star_balanced', [
    {id: 's', type: 'THREE_PHASE_SOURCE', label: 'G1', x: 40, y: 100, props: {vline: 400, frequency: 50, sequence: 0, delta: 0}},
    {id: 'l', type: 'THREE_PHASE_LOAD', label: 'Z1', x: 360, y: 100, props: {resistance: 100, delta: 0}},
    {id: 'gnd', type: 'GROUND', x: 60, y: 240},
], ['s:a>l:a', 's:b>l:b', 's:c>l:c', 's:n>l:n', 's:n>gnd:gnd'], null,
{frequency: 50, out: 'v:l:a', phasors: ['v:s:a', 'v:s:b', 'v:s:c', 'i:s:a'], fstart: 1, fstop: 1000, perDecade: 20}),
'three_delta_load': () => build('three_delta_load', [
    {id: 's', type: 'THREE_PHASE_SOURCE', label: 'G1', x: 40, y: 100, props: {vline: 400, frequency: 50, sequence: 0, delta: 0}},
    {id: 'l', type: 'THREE_PHASE_LOAD', label: 'Z1', x: 360, y: 100, props: {resistance: 100, inductance: 0.1, delta: 1}},
    {id: 'gnd', type: 'GROUND', x: 60, y: 240},
], ['s:a>l:a', 's:b>l:b', 's:c>l:c', 's:n>gnd:gnd'], null,
{frequency: 50, out: 'v:l:a', phasors: ['v:l:a', 'i:l:pa', 'i:l:a', 'v:l:bc'], fstart: 1, fstop: 1000, perDecade: 20}),
'three_unbalanced': () => build('three_unbalanced', [
    {id: 's', type: 'THREE_PHASE_SOURCE', label: 'G1', x: 40, y: 100, props: {vline: 400, frequency: 50, sequence: 0, delta: 0}},
    {id: 'ra', type: 'RESISTOR', label: 'Ra', x: 280, y: 60, props: {resistance: 50}},
    {id: 'rb', type: 'RESISTOR', label: 'Rb', x: 280, y: 140, props: {resistance: 100}},
    {id: 'rc', type: 'RESISTOR', label: 'Rc', x: 280, y: 220, props: {resistance: 200}},
    {id: 'sw', type: 'SWITCH', label: 'S1', x: 300, y: 300, props: {closed: 1}},
    {id: 'am', type: 'AMMETER', label: 'AN', x: 180, y: 300},
    {id: 'gnd', type: 'GROUND', x: 60, y: 240},
], ['s:a>ra:a', 's:b>rb:a', 's:c>rc:a', 'ra:b>rb:b', 'rb:b>rc:b', 'rc:b>sw:b', 'sw:a>am:n', 'am:p>s:n', 's:n>gnd:gnd'], null,
{frequency: 50, out: 'v:ra', phasors: ['v:s:a', 'v:s:b', 'v:s:c', 'i:s:n'], fstart: 1, fstop: 1000, perDecade: 20}),
'three_two_wattmeter': () => build('three_two_wattmeter', [
    {id: 's', type: 'THREE_PHASE_SOURCE', label: 'G1', x: 40, y: 100, props: {vline: 400, frequency: 50, sequence: 0, delta: 0}},
    {id: 'w1', type: 'WATTMETER', label: 'W1', x: 220, y: 40},
    {id: 'w2', type: 'WATTMETER', label: 'W2', x: 220, y: 220},
    {id: 'l', type: 'THREE_PHASE_LOAD', label: 'Z1', x: 440, y: 100, props: {resistance: 40, inductance: 0.1, delta: 0}},
    {id: 'gnd', type: 'GROUND', x: 60, y: 240},
], ['s:a>w1:ip', 'w1:in>l:a', 's:b>w2:ip', 'w2:in>l:b', 's:c>l:c', 'w1:vp>s:a', 'w1:vn>s:c', 'w2:vp>s:b', 'w2:vn>s:c',
    's:n>gnd:gnd'], null,
{frequency: 50, out: 'v:l:a', phasors: ['v:s:a', 'i:s:a', 'v:s:ab', 'i:s:b'], fstart: 1, fstop: 1000, perDecade: 20}),
'three_pf_correction': () => build('three_pf_correction', [
    {id: 's', type: 'THREE_PHASE_SOURCE', label: 'G1', x: 40, y: 100, props: {vline: 400, frequency: 50, sequence: 0, delta: 0}},
    {id: 'l', type: 'THREE_PHASE_LOAD', label: 'Z1', x: 320, y: 20, props: {resistance: 20, inductance: 0.05, delta: 0}},
    {id: 'lc', type: 'THREE_PHASE_LOAD', label: 'C1', x: 320, y: 200, props: {resistance: 0.1, capacitance: 0.000025, delta: 1}},
    {id: 'gnd', type: 'GROUND', x: 60, y: 240},
], ['s:a>l:a', 's:b>l:b', 's:c>l:c', 's:a>lc:a', 's:b>lc:b', 's:c>lc:c', 's:n>l:n', 's:n>gnd:gnd'], null,
{frequency: 50, out: 'v:l:a', phasors: ['v:s:a', 'i:s:a', 'i:l:a', 'i:lc:a'], fstart: 1, fstop: 1000, perDecade: 20}),
'ac_transformer': () => build('ac_transformer', [
    {id: 'w1', type: 'WAVE_SOURCE', label: 'G1', x: 40, y: 140, props: {shape: 0, amplitude: 10, frequency: 1000}},
    {id: 'r1', type: 'RESISTOR', label: 'R1', x: 160, y: 40, props: {resistance: 10}},
    {id: 't1', type: 'TRANSFORMER', label: 'T1', x: 320, y: 40, props: {l1: 1, ratio: 2, k: 0.99, ideal: 0}},
    {id: 'rl', type: 'RESISTOR', label: 'RL', x: 480, y: 120, props: {resistance: 100}},
    {id: 'gnd', type: 'GROUND', x: 180, y: 240},
    {id: 'gnd2', type: 'GROUND', x: 520, y: 240},
], ['w1:p>r1:a', 'r1:b>t1:p1', 't1:p2>w1:n', 't1:s1>rl:a', 'rl:b>t1:s2', 'rl:b>gnd2:gnd', 'w1:n>gnd:gnd'],
{tstop: 0.004, dt: 4e-6, method: 'trap', ic: 'zero', probes: ['v:w1', 'v:rl']},
{frequency: 1000, out: 'v:t1:s', phasors: ['v:w1', 'v:t1', 'v:t1:s', 'i:t1'], fstart: 10, fstop: 100000, perDecade: 40}),
});

// Operational amplifier and amplifier exercises (phase D).
const amp = (id, label, x, y, props = {}) => ({id, type: 'OPAMP', label, x, y, props});
const vsrc = (id, label, x, y, voltage) => ({id, type: 'VOLTAGE_SOURCE', label, x, y, props: {voltage}});
const res = (id, label, x, y, resistance) => ({id, type: 'RESISTOR', label, x, y, props: {resistance}});
const cap = (id, label, x, y, capacitance) => ({id, type: 'CAPACITOR', label, x, y, props: {capacitance}});
const ind = (id, label, x, y, inductance) => ({id, type: 'INDUCTOR', label, x, y, props: {inductance}});
const gnd = (id, x, y) => ({id, type: 'GROUND', x, y});
const vmeter = (id, label, x, y) => ({id, type: 'VOLTMETER', label, x, y});
const gen = (id, label, x, y, props) => ({id, type: 'WAVE_SOURCE', label, x, y, props});
const MOS_BRIDGE = {vth: 2, k: 0.5, lambda: 0};
const BJT_CE = {model: 'BC547', is: 7e-15, bf: 300, br: 5, va: 80, temp: 27};
const AMP_AC = {fstart: 10, fstop: 1000000, perDecade: 20};
Object.assign(BUILDERS, {
'opamp_inverting': () => build('opamp_inverting', [
    vsrc('v1', 'V1', 40, 160, 1), res('r1', 'R1', 180, 80, 1000), res('r2', 'R2', 360, 0, 10000), amp('u1', 'U1', 360, 80),
    vmeter('vm1', 'Vout', 520, 160), gnd('gnd', 80, 220), gnd('gnd2', 340, 200), gnd('gnd3', 560, 220),
], ['v1:p>r1:a', 'r1:b>u1:inn', 'r2:a>u1:inn', 'r2:b>u1:out', 'u1:inp>gnd2:gnd', 'v1:n>gnd:gnd', 'u1:out>vm1:p',
    'vm1:n>gnd3:gnd']),
'opamp_noninverting': () => build('opamp_noninverting', [
    vsrc('v1', 'V1', 40, 200, 0.5), res('r1', 'R1', 220, 80, 1000), res('r2', 'R2', 380, 0, 10000), amp('u1', 'U1', 380, 80),
    vmeter('vm1', 'Vout', 540, 160), gnd('gnd', 80, 260), gnd('gnd2', 200, 140), gnd('gnd3', 580, 220),
], ['v1:p>u1:inp', 'r1:b>u1:inn', 'r1:a>gnd2:gnd', 'r2:a>u1:inn', 'r2:b>u1:out', 'v1:n>gnd:gnd', 'u1:out>vm1:p',
    'vm1:n>gnd3:gnd']),
'opamp_follower': () => build('opamp_follower', [
    vsrc('v1', 'V1', 40, 180, 6), res('r1', 'R1', 140, 100, 10000), res('r2', 'R2', 220, 200, 10000), amp('u1', 'U1', 380, 80),
    res('rl', 'RL', 520, 180, 100), vmeter('vm1', 'Vout', 540, 60), vmeter('vm2', 'VA', 240, 20), gnd('gnd', 80, 240),
    gnd('gnd2', 300, 240), gnd('gnd3', 580, 240), gnd('gnd4', 600, 120),
], ['v1:p>r1:a', 'r1:b>r2:a', 'r2:b>gnd2:gnd', 'r1:b>u1:inp', 'u1:inn>u1:out', 'u1:out>rl:a', 'rl:b>gnd3:gnd',
    'u1:out>vm1:p', 'vm1:n>gnd4:gnd', 'v1:n>gnd:gnd', 'r1:b>vm2:p', 'vm2:n>gnd4:gnd']),
'opamp_summing': () => build('opamp_summing', [
    vsrc('v1', 'V1', 40, 40, 1), vsrc('v2', 'V2', 40, 180, 0.5), res('r1', 'R1', 180, 60, 10000),
    res('r2', 'R2', 180, 180, 5000),
    res('rf', 'Rf', 380, 0, 10000), amp('u1', 'U1', 380, 100), vmeter('vm1', 'Vout', 540, 180), gnd('gnd', 80, 110),
    gnd('gnd2', 360, 200), gnd('gnd3', 580, 240),
], ['v1:p>r1:a', 'r1:b>u1:inn', 'v2:p>r2:a', 'r2:b>u1:inn', 'rf:a>u1:inn', 'rf:b>u1:out', 'u1:inp>gnd2:gnd', 'v1:n>gnd:gnd',
    'v2:n>gnd:gnd', 'u1:out>vm1:p', 'vm1:n>gnd3:gnd']),
'opamp_difference': () => build('opamp_difference', [
    vsrc('v1', 'V1', 40, 60, 1), vsrc('v2', 'V2', 40, 200, 3), res('r1', 'R1', 160, 100, 10000), res('r2', 'R2', 340, 0, 10000),
    res('r3', 'R3', 160, 160, 10000), res('r4', 'R4', 260, 240, 10000), amp('u1', 'U1', 340, 100),
    vmeter('vm1', 'Vout', 500, 180),
    gnd('gnd', 80, 120), gnd('gnd2', 80, 260), gnd('gnd3', 360, 300), gnd('gnd4', 540, 240),
], ['v1:p>r1:a', 'r1:b>u1:inn', 'r2:a>u1:inn', 'r2:b>u1:out', 'v2:p>r3:a', 'r3:b>u1:inp', 'r4:a>u1:inp', 'r4:b>gnd3:gnd',
    'v1:n>gnd:gnd', 'v2:n>gnd2:gnd', 'u1:out>vm1:p', 'vm1:n>gnd4:gnd']),
'opamp_comparator': () => build('opamp_comparator', [
    vsrc('v2', 'Vref', 60, 40, 1), gen('w1', 'G1', 60, 180, {shape: 0, amplitude: 5, frequency: 100}),
    amp('u1', 'U1', 260, 80), res('rl', 'RL', 400, 180, 10000), gnd('gnd', 100, 110), gnd('gnd2', 440, 240),
], ['v2:p>u1:inn', 'w1:p>u1:inp', 'v2:n>gnd:gnd', 'w1:n>gnd:gnd', 'u1:out>rl:a', 'rl:b>gnd2:gnd'],
{tstop: 0.02, dt: 1e-4, method: 'be', ic: 'zero', probes: ['v:w1', 'v:u1']}),
'opamp_schmitt': () => build('opamp_schmitt', [
    gen('w1', 'G1', 40, 40, {shape: 0, amplitude: 10, frequency: 100}), amp('u1', 'U1', 300, 80),
    res('r1', 'R1', 160, 140, 1000), res('r2', 'R2', 300, 240, 1000), gnd('gnd', 80, 110), gnd('gnd2', 140, 200),
], ['w1:p>u1:inn', 'w1:n>gnd:gnd', 'u1:out>r2:b', 'r2:a>u1:inp', 'r1:b>u1:inp', 'r1:a>gnd2:gnd'],
{tstop: 0.02, dt: 1e-4, method: 'be', ic: 'zero', probes: ['v:w1', 'v:u1']}),
'opamp_integrator': () => build('opamp_integrator', [
    gen('w1', 'G1', 40, 160, {shape: 1, amplitude: 1, frequency: 500}), res('r1', 'R1', 180, 80, 10000),
    cap('c1', 'C1', 360, 0, 1e-8), amp('u1', 'U1', 360, 80), gnd('gnd', 80, 220), gnd('gnd2', 340, 200),
], ['w1:p>r1:a', 'r1:b>u1:inn', 'c1:a>u1:inn', 'c1:b>u1:out', 'u1:inp>gnd2:gnd', 'w1:n>gnd:gnd'],
{tstop: 0.006, dt: 1e-5, method: 'be', ic: 'zero', probes: ['v:w1', 'v:u1']}),
'opamp_differentiator': () => build('opamp_differentiator', [
    gen('w1', 'G1', 40, 160, {shape: 2, amplitude: 1, frequency: 100, phase: 90}), cap('c1', 'C1', 180, 80, 1e-7),
    res('r1', 'R1', 360, 0, 100000), amp('u1', 'U1', 360, 80), gnd('gnd', 80, 220), gnd('gnd2', 340, 200),
], ['w1:p>c1:a', 'c1:b>u1:inn', 'r1:a>u1:inn', 'r1:b>u1:out', 'u1:inp>gnd2:gnd', 'w1:n>gnd:gnd'],
{tstop: 0.02, dt: 2e-5, method: 'be', ic: 'zero', probes: ['v:w1', 'v:u1']}),
'opamp_active_lowpass': () => build('opamp_active_lowpass', [
    gen('w1', 'G1', 40, 220, {shape: 0, amplitude: 1, frequency: 1000}), res('r1', 'R1', 180, 140, 10000),
    res('r2', 'R2', 360, 80, 10000), cap('c1', 'C1', 360, 0, 1.59e-8), amp('u1', 'U1', 360, 140), gnd('gnd', 80, 280),
    gnd('gnd2', 340, 260),
], ['w1:p>r1:a', 'r1:b>u1:inn', 'r2:a>u1:inn', 'r2:b>u1:out', 'c1:a>u1:inn', 'c1:b>u1:out', 'u1:inp>gnd2:gnd',
    'w1:n>gnd:gnd'],
{tstop: 0.004, dt: 4e-6, method: 'trap', ic: 'zero', probes: ['v:w1', 'v:u1']},
Object.assign({frequency: 1000, out: 'v:u1', phasors: ['v:w1', 'v:u1']}, AMP_AC)),
'ce_amplifier': () => build('ce_amplifier', [
    vsrc('vcc', 'Vcc', 40, 140, 12), res('r1', 'R1', 160, 20, 47000), res('rc', 'Rc', 380, 20, 2200),
    res('r2', 'R2', 160, 220, 10000),
    {id: 'q1', type: 'NPN', label: 'Q1', x: 320, y: 140, props: Object.assign({}, BJT_CE)},
    res('re', 'Re', 360, 280, 470), cap('ce', 'Ce', 300, 360, 1e-4), cap('ci', 'Ci', 120, 120, 1e-5),
    cap('co', 'Co', 480, 120, 1e-5),
    res('rl', 'RL', 600, 160, 10000), gen('vs', 'Vs', 40, 300, {shape: 0, amplitude: 0.01, frequency: 1000}),
    gnd('gnd', 80, 200), gnd('gnd2', 240, 280), gnd('gnd3', 420, 420), gnd('gnd4', 640, 240), gnd('gnd5', 80, 360),
], ['vcc:p>r1:a', 'vcc:p>rc:a', 'r1:b>q1:b', 'r1:b>r2:a', 'r2:b>gnd2:gnd', 'rc:b>q1:c', 'q1:e>re:a', 're:b>gnd3:gnd',
    'q1:e>ce:a', 'ce:b>gnd3:gnd', 'vcc:n>gnd:gnd', 'vs:p>ci:a', 'ci:b>q1:b', 'vs:n>gnd5:gnd', 'q1:c>co:a', 'co:b>rl:a',
    'rl:b>gnd4:gnd'],
{tstop: 0.004, dt: 5e-6, method: 'be', ic: 'dc', probes: ['v:vs', 'v:rl']},
Object.assign({frequency: 1000, out: 'v:rl', phasors: ['v:vs', 'v:rl']}, AMP_AC)),
'cs_amplifier': () => build('cs_amplifier', [
    vsrc('vdd', 'Vdd', 40, 140, 12), vsrc('vg', 'Vg', 40, 260, 3), res('rd', 'Rd', 300, 40, 1000),
    res('rg', 'Rg', 160, 200, 100000),
    {id: 'm1', type: 'NMOS', label: 'M1', x: 320, y: 140, props: {vth: 2, k: 0.01, lambda: 0.01}},
    cap('ci', 'Ci', 160, 300, 1e-5), gen('vs', 'Vs', 40, 340, {shape: 0, amplitude: 0.05, frequency: 1000}),
    gnd('gnd', 80, 200), gnd('gnd2', 80, 320), gnd('gnd3', 340, 240), gnd('gnd4', 80, 400),
], ['vdd:p>rd:a', 'rd:b>m1:d', 'm1:s>gnd3:gnd', 'vg:p>rg:a', 'rg:b>m1:g', 'vs:p>ci:a', 'ci:b>m1:g', 'vs:n>gnd4:gnd',
    'vg:n>gnd2:gnd', 'vdd:n>gnd:gnd'],
{tstop: 0.004, dt: 5e-6, method: 'be', ic: 'dc', probes: ['v:vs', 'n:m1:d']},
Object.assign({frequency: 1000, out: 'n:m1:d', phasors: ['v:vs', 'n:m1:d']}, AMP_AC)),
'h_bridge': () => build('h_bridge', [
    vsrc('vcc', 'Vcc', 40, 140, 12),
    {id: 'mp1', type: 'PMOS', label: 'P1', x: 220, y: 40, props: Object.assign({}, MOS_BRIDGE)},
    {id: 'mn1', type: 'NMOS', label: 'N1', x: 220, y: 200, props: Object.assign({}, MOS_BRIDGE)},
    {id: 'mp2', type: 'PMOS', label: 'P2', x: 480, y: 40, props: Object.assign({}, MOS_BRIDGE)},
    {id: 'mn2', type: 'NMOS', label: 'N2', x: 480, y: 200, props: Object.assign({}, MOS_BRIDGE)},
    res('r1', 'Rm', 320, 140, 10), ind('l1', 'Lm', 400, 140, 0.01),
    gen('ga', 'GA', 40, 280, {shape: 3, amplitude: 12, frequency: 100, duty: 0.5}),
    gen('gb', 'GB', 340, 300, {shape: 3, amplitude: 12, frequency: 100, duty: 0.5, phase: 180}),
    gnd('gnd', 80, 200), gnd('gnd2', 80, 340), gnd('gnd3', 360, 360), gnd('gnd4', 380, 260),
], ['vcc:p>mp1:s', 'vcc:p>mp2:s', 'mp1:d>mn1:d', 'mp2:d>mn2:d', 'mp1:d>r1:a', 'r1:b>l1:a', 'l1:b>mp2:d', 'mn1:s>gnd4:gnd',
    'mn2:s>gnd4:gnd', 'ga:p>mp1:g', 'ga:p>mn1:g', 'gb:p>mp2:g', 'gb:p>mn2:g', 'ga:n>gnd2:gnd', 'gb:n>gnd3:gnd',
    'vcc:n>gnd:gnd'],
{tstop: 0.03, dt: 5e-5, method: 'be', ic: 'zero', probes: ['i:l1', 'v:r1']}),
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
    {id: 'fault_series_open', group: 'fault'},
    {id: 'fault_series_short', group: 'fault'},
    {id: 'fault_divider_drift', group: 'fault'},
    {id: 'fault_bjt_base_open', group: 'fault'},
    {id: 'diode_forward', group: 'semi'},
    {id: 'zener_regulator', group: 'semi'},
    {id: 'npn_switch', group: 'semi'},
    {id: 'bjt_fixed_bias', group: 'semi'},
    {id: 'bjt_divider_bias', group: 'semi'},
    {id: 'emitter_follower', group: 'semi'},
    {id: 'current_mirror', group: 'semi'},
    {id: 'mosfet_switch', group: 'semi'},
    {id: 'cmos_inverter', group: 'semi'},
    {id: 'rc_charge', group: 'tran'},
    {id: 'rc_discharge', group: 'tran'},
    {id: 'rl_rise', group: 'tran'},
    {id: 'rlc_ringing', group: 'tran'},
    {id: 'rc_lowpass', group: 'tran'},
    {id: 'half_wave_rectifier', group: 'tran'},
    {id: 'bridge_rectifier', group: 'tran'},
    {id: 'flyback_diode', group: 'tran'},
    {id: 'transistor_relay', group: 'tran'},
    {id: 'ac_rc_lowpass', group: 'ac'},
    {id: 'ac_cr_highpass', group: 'ac'},
    {id: 'ac_series_resonance', group: 'ac'},
    {id: 'ac_bandpass', group: 'ac'},
    {id: 'ac_parallel_resonance', group: 'ac'},
    {id: 'ac_wien_bridge', group: 'ac'},
    {id: 'ac_coil_pf', group: 'ac'},
    {id: 'ac_pf_correction', group: 'ac'},
    {id: 'ac_transformer', group: 'ac'},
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
    {id: 'cs_amplifier', group: 'amp'},
    {id: 'h_bridge', group: 'amp'},
    {id: 'three_star_balanced', group: 'three'},
    {id: 'three_delta_load', group: 'three'},
    {id: 'three_unbalanced', group: 'three'},
    {id: 'three_two_wattmeter', group: 'three'},
    {id: 'three_pf_correction', group: 'three'},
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
