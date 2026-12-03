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
};

/** Presets in menu order, with the teaching unit they belong to (a language string group_<group>). */
export const PRESETS = [
    {id: 'ohms_law', group: 'dc'},
    {id: 'voltage_divider', group: 'dc'},
    {id: 'parallel_kcl', group: 'dc'},
    {id: 'led_switch', group: 'dc'},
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
