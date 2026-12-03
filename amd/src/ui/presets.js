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
 * @returns {object} electrolab-v1 circuit
 */
function build(id, nodes, wires) {
    return {
        schema: 'electrolab-v1',
        meta: {preset: id},
        nodes,
        wires: wires.map((spec, i) => {
            const [from, to] = spec.split('>');
            return {id: 'w' + (i + 1), from, to};
        }),
    };
}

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
};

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
