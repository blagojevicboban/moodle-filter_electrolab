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
 * Texts used by JavaScript. Only the English fallback lives here (for Node tests and as a safety net); Moodle
 * strings come from lang/en/filter_electrolab.php and replace these in langload.js. Templates use {{#str}} directly.
 *
 * @module     filter_electrolab/ui/strings
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/* eslint-disable camelcase, max-len */
export const STR = {
    canvas_label: 'Circuit drawing area. Select a component, then use the properties panel to connect its pins with the keyboard.',
    connect_pin: 'Pin {$a} is connected to',
    led_lit: 'Lit',
    led_off: 'Off',
    led_overcurrent: 'Overcurrent!',
    node_aria: '{$a->type} {$a->label}, value {$a->value}',
    preset_led_switch_desc: 'Click the switch to turn the LED on or off. Lower R1 below 100 Ω to see the overcurrent warning.',
    preset_led_switch_title: 'LED with switch and resistor',
    preset_ohms_law_desc: 'A 5 V source drives a 1 kΩ resistor. Change the voltage or resistance and verify I = V / R on the ammeter and voltmeter.',
    preset_ohms_law_title: 'Ohm\'s law',
    preset_parallel_kcl_desc: '12 V drives 600 Ω (20 mA) and 300 Ω (40 mA) in parallel. The total ammeter reads 60 mA = I1 + I2.',
    preset_parallel_kcl_title: 'Parallel branches (Kirchhoff\'s current law)',
    preset_voltage_divider_desc: '10 V splits across 1 kΩ and 3 kΩ in series. The voltmeter reads 7.5 V across R2 (Kirchhoff\'s voltage law).',
    preset_voltage_divider_title: 'Voltage divider',
    status_import_error: 'This file is not a valid ElectroLab circuit ({$a}).',
    status_imported: 'Circuit imported.',
    status_no_ground: 'Add a Ground (0 V) component so the DC circuit has a reference node.',
    status_overcurrent: 'LED overcurrent warning: add or increase a series resistor.',
    status_short: 'Short circuit detected: check voltage sources and ammeters.',
    switch_closed: 'Closed',
    switch_open: 'Open',
    type_AMMETER: 'Ammeter',
    type_GROUND: 'Ground (0 V)',
    type_LED: 'LED',
    type_NOTE: 'Note',
    type_RESISTOR: 'Resistor',
    type_SWITCH: 'Switch',
    type_VOLTAGE_SOURCE: 'DC voltage source',
    type_VOLTMETER: 'Voltmeter',
    unconnected: '(not connected)',
    wire_aria: 'Wire from {$a->from} to {$a->to}, value {$a->value}',
    wire_selected: 'Wire from {$a->from} to {$a->to}',
};
/* eslint-enable camelcase, max-len */

let current = Object.assign({}, STR);

/**
 * Replace the English fallback with the strings loaded from Moodle.
 *
 * @param {object} map key to text
 */
export function setStrings(map) {
    current = Object.assign({}, STR, map);
}

/**
 * Text of a key, with {$a} / {$a->name} placeholders filled.
 *
 * @param {string} key string key
 * @param {(string|object)} [a] placeholder value or object
 * @returns {string}
 */
export function t(key, a) {
    let text = current[key] === undefined ? key : current[key];
    if (a !== undefined) {
        if (typeof a === 'object') {
            Object.keys(a).forEach((name) => {
                text = text.split('{$a->' + name + '}').join(String(a[name]));
            });
        } else {
            text = text.split('{$a}').join(String(a));
        }
    }
    return text;
}
