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
    fuse_blown: 'Blown',
    fuse_ok: 'Intact',
    lamp_overload: 'Overloaded',
    led_lit: 'Lit',
    led_off: 'Off',
    led_overcurrent: 'Overcurrent!',
    node_aria: '{$a->type} {$a->label}, value {$a->value}',
    preset_current_divider_desc: 'A 9 mA current source splits between 1 kΩ and 2 kΩ: 6 mA and 3 mA, both with 6 V across them.',
    preset_current_divider_title: 'Current divider',
    preset_fuse_protection_desc: 'R1 = 100 Ω draws 120 mA, so the 0.5 A fuse is intact. Lower R1 below 24 Ω and the fuse blows and opens the circuit.',
    preset_fuse_protection_title: 'Fuse protection',
    preset_lamp_power_desc: 'The wattmeter reads 12 V, 0.2 A and 2.4 W on a 12 V / 2.4 W lamp. Lower the source voltage and the lamp dims.',
    preset_lamp_power_title: 'Lamp power with a wattmeter',
    preset_led_switch_desc: 'Click the switch to turn the LED on or off. Lower R1 below 100 Ω to see the overcurrent warning.',
    preset_led_switch_title: 'LED with switch and resistor',
    preset_loaded_divider_desc: 'R2 and the load RL are in parallel (500 Ω), so Vout falls from 6 V to 4 V. Raise RL and watch Vout approach 6 V.',
    preset_loaded_divider_title: 'Loaded voltage divider',
    preset_max_power_desc: 'The source has an internal resistance of 100 Ω. The load power is largest (0.25 W) when RL equals Rint; try other values of RL.',
    preset_max_power_title: 'Maximum power transfer',
    preset_ohms_law_desc: 'A 5 V source drives a 1 kΩ resistor. Change the voltage or resistance and verify I = V / R on the ammeter and voltmeter.',
    preset_ohms_law_title: 'Ohm\'s law',
    preset_parallel_kcl_desc: '12 V drives 600 Ω (20 mA) and 300 Ω (40 mA) in parallel. The total ammeter reads 60 mA = I1 + I2.',
    preset_parallel_kcl_title: 'Parallel branches (Kirchhoff\'s current law)',
    preset_pot_divider_desc: 'Move the wiper with the position field: the voltmeter reads the wiper voltage, 10 V times the share of the track between the wiper and the ground end.',
    preset_pot_divider_title: 'Potentiometer divider',
    preset_staircase_switch_desc: 'Click either SPDT switch to turn the lamp on or off from both places.',
    preset_staircase_switch_title: 'Two-way (staircase) switch',
    preset_superposition_desc: 'Two sources feed R3 through R1 and R2. V(R3) is 6.25 V; switch one source to 0 V at a time and add the two contributions.',
    preset_superposition_title: 'Two sources and superposition',
    preset_thevenin_desc: 'The voltmeter gives the open-circuit voltage Voc = 4 V across R2. The ohmmeter reads Rth = 200 Ω: all sources are zeroed (a voltage source becomes a short) and R2 is in parallel with R1. The circuit behaves like 4 V in series with 200 Ω.',
    preset_thevenin_title: 'Thevenin equivalent',
    preset_voltage_divider_desc: '10 V splits across 1 kΩ and 3 kΩ in series. The voltmeter reads 7.5 V across R2 (Kirchhoff\'s voltage law).',
    preset_voltage_divider_title: 'Voltage divider',
    preset_wheatstone_desc: 'With R1 / R3 = R2 / R4 the bridge is balanced and the voltmeter reads 0 V. Change one resistor to unbalance it.',
    preset_wheatstone_title: 'Wheatstone bridge',
    prop_current: 'Current (A)',
    prop_position: 'Wiper position (0 to 1)',
    prop_rated_current: 'Rated current (A)',
    prop_rated_power: 'Rated power (W)',
    prop_spdt: 'Switch position',
    spdt_a: 'Connected to A',
    spdt_b: 'Connected to B',
    status_fuse_blown: 'A fuse has blown: the current exceeded its rated value.',
    status_import_error: 'This file is not a valid ElectroLab circuit ({$a}).',
    status_imported: 'Circuit imported.',
    status_lamp_overload: 'Lamp overload: the power exceeds the rated power.',
    status_no_ground: 'Add a Ground (0 V) component so the DC circuit has a reference node.',
    status_open_circuit: 'A current source has no return path: close the circuit.',
    status_overcurrent: 'LED overcurrent warning: add or increase a series resistor.',
    status_short: 'Short circuit detected: check voltage sources and ammeters.',
    switch_closed: 'Closed',
    switch_open: 'Open',
    type_AMMETER: 'Ammeter',
    type_CURRENT_SOURCE: 'DC current source',
    type_FUSE: 'Fuse',
    type_GROUND: 'Ground (0 V)',
    type_LAMP: 'Lamp',
    type_LED: 'LED',
    type_NOTE: 'Note',
    type_OHMMETER: 'Ohmmeter',
    type_POTENTIOMETER: 'Potentiometer',
    type_RESISTOR: 'Resistor',
    type_SWITCH: 'Switch',
    type_SWITCH_SPDT: 'SPDT switch',
    type_VOLTAGE_SOURCE: 'DC voltage source',
    type_VOLTMETER: 'Voltmeter',
    type_WATTMETER: 'Wattmeter',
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
