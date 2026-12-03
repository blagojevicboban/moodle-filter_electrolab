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
$string['col_state'] = 'State';
$string['col_voltage'] = 'Voltage';
$string['connect_pin'] = 'Pin {$a} is connected to';
$string['delete'] = 'Delete';
$string['export'] = 'Export JSON';
$string['export_png'] = 'Export PNG';
$string['export_svg'] = 'Export SVG';
$string['filtername'] = 'ElectroLab Circuit Simulator';
$string['fit'] = 'Fit to view';
$string['group_components'] = 'Components';
$string['group_dc'] = 'DC networks';
$string['group_other'] = 'Other';
$string['import'] = 'Import JSON';
$string['inspector'] = 'Properties';
$string['led_lit'] = 'Lit';
$string['led_off'] = 'Off';
$string['led_overcurrent'] = 'Overcurrent!';
$string['locked'] = 'This component is locked.';
$string['node_aria'] = '{$a->type} {$a->label}, value {$a->value}';
$string['nothing_selected'] = 'Select a component or a wire.';
$string['palette'] = 'Components';
$string['pluginname'] = 'ElectroLab Circuit Simulator';
$string['preset'] = 'Exercise';
$string['preset_led_switch_desc'] = 'Click the switch to turn the LED on or off. Lower R1 below 100 Ω to see the overcurrent warning.';
$string['preset_led_switch_title'] = 'LED with switch and resistor';
$string['preset_ohms_law_desc'] = 'A 5 V source drives a 1 kΩ resistor. Change the voltage or resistance and verify I = V / R on the ammeter and voltmeter.';
$string['preset_ohms_law_title'] = 'Ohm\'s law';
$string['preset_parallel_kcl_desc'] = '12 V drives 600 Ω (20 mA) and 300 Ω (40 mA) in parallel. The total ammeter reads 60 mA = I1 + I2.';
$string['preset_parallel_kcl_title'] = 'Parallel branches (Kirchhoff\'s current law)';
$string['preset_voltage_divider_desc'] = '10 V splits across 1 kΩ and 3 kΩ in series. The voltmeter reads 7.5 V across R2 (Kirchhoff\'s voltage law).';
$string['preset_voltage_divider_title'] = 'Voltage divider';
$string['privacy:metadata'] = 'The ElectroLab Circuit Simulator filter does not store any personal data.';
$string['prop_closed'] = 'Switch state';
$string['prop_label'] = 'Label';
$string['prop_locked'] = 'Locked (students cannot move, change or delete it)';
$string['prop_resistance'] = 'Resistance (Ω)';
$string['prop_vf'] = 'Forward voltage Vf (V)';
$string['prop_voltage'] = 'Voltage (V)';
$string['redo'] = 'Redo';
$string['reset'] = 'Reset circuit';
$string['status_import_error'] = 'This file is not a valid ElectroLab circuit ({$a}).';
$string['status_imported'] = 'Circuit imported.';
$string['status_no_ground'] = 'Add a Ground (0 V) component so the DC circuit has a reference node.';
$string['status_overcurrent'] = 'LED overcurrent warning: add or increase a series resistor.';
$string['status_short'] = 'Short circuit detected: check voltage sources and ammeters.';
$string['switch_closed'] = 'Closed';
$string['switch_open'] = 'Open';
$string['table_caption'] = 'DC measurements';
$string['toolbar'] = 'ElectroLab toolbar';
$string['type_AMMETER'] = 'Ammeter';
$string['type_GROUND'] = 'Ground (0 V)';
$string['type_LED'] = 'LED';
$string['type_NOTE'] = 'Note';
$string['type_RESISTOR'] = 'Resistor';
$string['type_SWITCH'] = 'Switch';
$string['type_VOLTAGE_SOURCE'] = 'DC voltage source';
$string['type_VOLTMETER'] = 'Voltmeter';
$string['unconnected'] = '(not connected)';
$string['undo'] = 'Undo';
$string['wire_aria'] = 'Wire from {$a->from} to {$a->to}, value {$a->value}';
$string['wire_lock'] = 'Lock or unlock this wire';
$string['wire_locked_note'] = 'This wire is locked.';
$string['wire_selected'] = 'Wire from {$a->from} to {$a->to}';
$string['zoom_in'] = 'Zoom in';
$string['zoom_out'] = 'Zoom out';
