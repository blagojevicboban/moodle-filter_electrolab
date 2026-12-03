<?php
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
 * Strings for component 'filter_electrolab', language 'en'.
 *
 * @package    filter_electrolab
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

$string['analysis'] = 'Analysis';
$string['canvas_label'] = 'Circuit drawing area. Select a component, then use the properties panel to connect its pins with the keyboard.';
$string['col_component'] = 'Component';
$string['col_current'] = 'Current';
$string['col_power'] = 'Power';
$string['col_state'] = 'State';
$string['col_voltage'] = 'Voltage';
$string['connect_pin'] = 'Pin {$a} is connected to';
$string['delete'] = 'Delete';
$string['export'] = 'Export JSON';
$string['export_png'] = 'Export PNG';
$string['export_svg'] = 'Export SVG';
$string['filtername'] = 'ElectroLab Circuit Simulator';
$string['fit'] = 'Fit to view';
$string['fuse_blown'] = 'Blown';
$string['fuse_ok'] = 'Intact';
$string['group_components'] = 'Components';
$string['group_dc'] = 'DC networks';
$string['group_other'] = 'Other';
$string['import'] = 'Import JSON';
$string['inspector'] = 'Properties';
$string['lamp_overload'] = 'Overloaded';
$string['led_lit'] = 'Lit';
$string['led_off'] = 'Off';
$string['led_overcurrent'] = 'Overcurrent!';
$string['locked'] = 'This component is locked.';
$string['node_aria'] = '{$a->type} {$a->label}, value {$a->value}';
$string['nothing_selected'] = 'Select a component or a wire.';
$string['palette'] = 'Components';
$string['pluginname'] = 'ElectroLab Circuit Simulator';
$string['preset'] = 'Exercise';
$string['preset_current_divider_desc'] = 'A 9 mA current source splits between 1 kΩ and 2 kΩ: 6 mA and 3 mA, both with 6 V across them.';
$string['preset_current_divider_title'] = 'Current divider';
$string['preset_fuse_protection_desc'] = 'R1 = 100 Ω draws 120 mA, so the 0.5 A fuse is intact. Lower R1 below 24 Ω and the fuse blows and opens the circuit.';
$string['preset_fuse_protection_title'] = 'Fuse protection';
$string['preset_lamp_power_desc'] = 'The wattmeter reads 12 V, 0.2 A and 2.4 W on a 12 V / 2.4 W lamp. Lower the source voltage and the lamp dims.';
$string['preset_lamp_power_title'] = 'Lamp power with a wattmeter';
$string['preset_led_switch_desc'] = 'Click the switch to turn the LED on or off. Lower R1 below 100 Ω to see the overcurrent warning.';
$string['preset_led_switch_title'] = 'LED with switch and resistor';
$string['preset_loaded_divider_desc'] = 'R2 and the load RL are in parallel (500 Ω), so Vout falls from 6 V to 4 V. Raise RL and watch Vout approach 6 V.';
$string['preset_loaded_divider_title'] = 'Loaded voltage divider';
$string['preset_max_power_desc'] = 'The source has an internal resistance of 100 Ω. The load power is largest (0.25 W) when RL equals Rint; try other values of RL.';
$string['preset_max_power_title'] = 'Maximum power transfer';
$string['preset_ohms_law_desc'] = 'A 5 V source drives a 1 kΩ resistor. Change the voltage or resistance and verify I = V / R on the ammeter and voltmeter.';
$string['preset_ohms_law_title'] = 'Ohm\'s law';
$string['preset_parallel_kcl_desc'] = '12 V drives 600 Ω (20 mA) and 300 Ω (40 mA) in parallel. The total ammeter reads 60 mA = I1 + I2.';
$string['preset_parallel_kcl_title'] = 'Parallel branches (Kirchhoff\'s current law)';
$string['preset_pot_divider_desc'] = 'Move the wiper with the position field: the voltmeter reads the wiper voltage, 10 V times the share of the track between the wiper and the ground end.';
$string['preset_pot_divider_title'] = 'Potentiometer divider';
$string['preset_staircase_switch_desc'] = 'Click either SPDT switch to turn the lamp on or off from both places.';
$string['preset_staircase_switch_title'] = 'Two-way (staircase) switch';
$string['preset_superposition_desc'] = 'Two sources feed R3 through R1 and R2. V(R3) is 6.25 V; switch one source to 0 V at a time and add the two contributions.';
$string['preset_superposition_title'] = 'Two sources and superposition';
$string['preset_thevenin_desc'] = 'The voltmeter gives the open-circuit voltage Voc = 4 V across R2. The ohmmeter reads Rth = 200 Ω: all sources are zeroed (a voltage source becomes a short) and R2 is in parallel with R1. The circuit behaves like 4 V in series with 200 Ω.';
$string['preset_thevenin_title'] = 'Thevenin equivalent';
$string['preset_voltage_divider_desc'] = '10 V splits across 1 kΩ and 3 kΩ in series. The voltmeter reads 7.5 V across R2 (Kirchhoff\'s voltage law).';
$string['preset_voltage_divider_title'] = 'Voltage divider';
$string['preset_wheatstone_desc'] = 'With R1 / R3 = R2 / R4 the bridge is balanced and the voltmeter reads 0 V. Change one resistor to unbalance it.';
$string['preset_wheatstone_title'] = 'Wheatstone bridge';
$string['privacy:metadata'] = 'The ElectroLab Circuit Simulator filter does not store any personal data.';
$string['prop_closed'] = 'Switch state';
$string['prop_current'] = 'Current (A)';
$string['prop_label'] = 'Label';
$string['prop_locked'] = 'Locked (students cannot move, change or delete it)';
$string['prop_position'] = 'Wiper position (0 to 1)';
$string['prop_rated_current'] = 'Rated current (A)';
$string['prop_rated_power'] = 'Rated power (W)';
$string['prop_resistance'] = 'Resistance (Ω)';
$string['prop_spdt'] = 'Switch position';
$string['prop_vf'] = 'Forward voltage Vf (V)';
$string['prop_voltage'] = 'Voltage (V)';
$string['redo'] = 'Redo';
$string['reset'] = 'Reset circuit';
$string['spdt_a'] = 'Connected to A';
$string['spdt_b'] = 'Connected to B';
$string['status_fuse_blown'] = 'A fuse has blown: the current exceeded its rated value.';
$string['status_import_error'] = 'This file is not a valid ElectroLab circuit ({$a}).';
$string['status_imported'] = 'Circuit imported.';
$string['status_lamp_overload'] = 'Lamp overload: the power exceeds the rated power.';
$string['status_no_ground'] = 'Add a Ground (0 V) component so the DC circuit has a reference node.';
$string['status_open_circuit'] = 'A current source has no return path: close the circuit.';
$string['status_overcurrent'] = 'LED overcurrent warning: add or increase a series resistor.';
$string['status_short'] = 'Short circuit detected: check voltage sources and ammeters.';
$string['switch_closed'] = 'Closed';
$string['switch_open'] = 'Open';
$string['table_caption'] = 'DC measurements';
$string['toolbar'] = 'ElectroLab toolbar';
$string['type_AMMETER'] = 'Ammeter';
$string['type_CURRENT_SOURCE'] = 'DC current source';
$string['type_FUSE'] = 'Fuse';
$string['type_GROUND'] = 'Ground (0 V)';
$string['type_LAMP'] = 'Lamp';
$string['type_LED'] = 'LED';
$string['type_NOTE'] = 'Note';
$string['type_OHMMETER'] = 'Ohmmeter';
$string['type_POTENTIOMETER'] = 'Potentiometer';
$string['type_RESISTOR'] = 'Resistor';
$string['type_SWITCH'] = 'Switch';
$string['type_SWITCH_SPDT'] = 'SPDT switch';
$string['type_VOLTAGE_SOURCE'] = 'DC voltage source';
$string['type_VOLTMETER'] = 'Voltmeter';
$string['type_WATTMETER'] = 'Wattmeter';
$string['unconnected'] = '(not connected)';
$string['undo'] = 'Undo';
$string['wire_aria'] = 'Wire from {$a->from} to {$a->to}, value {$a->value}';
$string['wire_lock'] = 'Lock or unlock this wire';
$string['wire_locked_note'] = 'This wire is locked.';
$string['wire_selected'] = 'Wire from {$a->from} to {$a->to}';
$string['zoom_in'] = 'Zoom in';
$string['zoom_out'] = 'Zoom out';
