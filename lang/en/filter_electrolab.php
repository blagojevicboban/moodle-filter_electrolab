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
$string['col_signal'] = 'Signal';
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
$string['group_dynamic'] = 'Time-dependent parts';
$string['group_other'] = 'Other';
$string['group_semi'] = 'Semiconductors';
$string['group_tran'] = 'Transients';
$string['import'] = 'Import JSON';
$string['inspector'] = 'Properties';
$string['lamp_overload'] = 'Overloaded';
$string['led_lit'] = 'Lit';
$string['led_off'] = 'Off';
$string['led_overcurrent'] = 'Overcurrent!';
$string['locked'] = 'This component is locked.';
$string['model_custom'] = 'Custom values';
$string['node_aria'] = '{$a->type} {$a->label}, value {$a->value}';
$string['nothing_selected'] = 'Select a component or a wire.';
$string['palette'] = 'Components';
$string['pluginname'] = 'ElectroLab Circuit Simulator';
$string['preset'] = 'Exercise';
$string['preset_bjt_divider_bias_desc'] = 'Divider bias gives Ic about 1.31 mA and Vce about 7.8 V. With a gain of 300 it only moves to 1.39 mA and 7.55 V: the operating point is stable.';
$string['preset_bjt_divider_bias_title'] = 'Voltage-divider bias';
$string['preset_bjt_fixed_bias_desc'] = 'Fixed bias gives Ic about 0.93 mA and Vce about 5.6 V. Change the gain to 200 and the operating point moves to 1.86 mA and 1.24 V: fixed bias depends strongly on the transistor.';
$string['preset_bjt_fixed_bias_title'] = 'Fixed bias';
$string['preset_bridge_rectifier_desc'] = 'Four diodes turn a 12 V, 50 Hz sine wave into a pulsating voltage at 100 Hz, and the 200 µF capacitor smooths it. The output peaks near 10.5 V with a small ripple.';
$string['preset_bridge_rectifier_title'] = 'Bridge rectifier';
$string['preset_cmos_inverter_desc'] = 'With the input at the midpoint both transistors conduct and the output sits near 1.38 V. Move the input to see the transfer characteristic.';
$string['preset_cmos_inverter_title'] = 'CMOS inverter at the midpoint';
$string['preset_current_divider_desc'] = 'A 9 mA current source splits between 1 kΩ and 2 kΩ: 6 mA and 3 mA, both with 6 V across them.';
$string['preset_current_divider_title'] = 'Current divider';
$string['preset_current_mirror_desc'] = 'The second transistor copies the reference current: the output current is about 0.98 mA.';
$string['preset_current_mirror_title'] = 'Current mirror';
$string['preset_diode_forward_desc'] = 'A 5 V source drives a 1N4148 through a resistor. The diode drops about 0.70 V and carries about 13 mA: it behaves like a nearly constant voltage, not like a resistor.';
$string['preset_diode_forward_title'] = 'Diode forward voltage';
$string['preset_emitter_follower_desc'] = 'The emitter follows the base about 0.7 V lower: the output is about 4.30 V.';
$string['preset_emitter_follower_title'] = 'Emitter follower';
$string['preset_flyback_diode_desc'] = 'The switch opens at 2 ms while 0.3 A flows in a 50 mH coil. The current keeps flowing through D1 and decays with the time constant L/R = 1.25 ms, so the switch sees only about 12.8 V instead of a large spike. Remove D1 to compare.';
$string['preset_flyback_diode_title'] = 'Flyback diode on an inductive load';
$string['preset_fuse_protection_desc'] = 'R1 = 100 Ω draws 120 mA, so the 0.5 A fuse is intact. Lower R1 below 24 Ω and the fuse blows and opens the circuit.';
$string['preset_fuse_protection_title'] = 'Fuse protection';
$string['preset_half_wave_rectifier_desc'] = 'A 10 V, 50 Hz sine wave charges a 100 µF capacitor through a diode, and the capacitor feeds a 1 kΩ load. The output peaks near 9.3 V, one diode drop below the source, and sags between peaks. The ripple depends on C and the load.';
$string['preset_half_wave_rectifier_title'] = 'Half-wave rectifier with a capacitor';
$string['preset_lamp_power_desc'] = 'The wattmeter reads 12 V, 0.2 A and 2.4 W on a 12 V / 2.4 W lamp. Lower the source voltage and the lamp dims.';
$string['preset_lamp_power_title'] = 'Lamp power with a wattmeter';
$string['preset_led_switch_desc'] = 'Click the switch to turn the LED on or off. Lower R1 below 100 Ω to see the overcurrent warning.';
$string['preset_led_switch_title'] = 'LED with switch and resistor';
$string['preset_loaded_divider_desc'] = 'R2 and the load RL are in parallel (500 Ω), so Vout falls from 6 V to 4 V. Raise RL and watch Vout approach 6 V.';
$string['preset_loaded_divider_title'] = 'Loaded voltage divider';
$string['preset_max_power_desc'] = 'The source has an internal resistance of 100 Ω. The load power is largest (0.25 W) when RL equals Rint; try other values of RL.';
$string['preset_max_power_title'] = 'Maximum power transfer';
$string['preset_mosfet_switch_desc'] = 'With 5 V at the gate the MOSFET is in the triode region: Vds is only about 17 mV at 10 mA.';
$string['preset_mosfet_switch_title'] = 'MOSFET switch';
$string['preset_npn_switch_desc'] = 'A base current of a few hundred microamperes saturates the NPN: Ic is about 8.5 mA and Vce only 0.03 V, so the load is fully on.';
$string['preset_npn_switch_title'] = 'Transistor as a switch';
$string['preset_ohms_law_desc'] = 'A 5 V source drives a 1 kΩ resistor. Change the voltage or resistance and verify I = V / R on the ammeter and voltmeter.';
$string['preset_ohms_law_title'] = 'Ohm\'s law';
$string['preset_parallel_kcl_desc'] = '12 V drives 600 Ω (20 mA) and 300 Ω (40 mA) in parallel. The total ammeter reads 60 mA = I1 + I2.';
$string['preset_parallel_kcl_title'] = 'Parallel branches (Kirchhoff\'s current law)';
$string['preset_pot_divider_desc'] = 'Move the wiper with the position field: the voltmeter reads the wiper voltage, 10 V times the share of the track between the wiper and the ground end.';
$string['preset_pot_divider_title'] = 'Potentiometer divider';
$string['preset_rc_charge_desc'] = 'The switch closes at 1 ms and charges 1 µF through 1 kΩ, so the time constant is RC = 1 ms. After one time constant the capacitor is at 63 % of 5 V, about 3.15 V. The current starts at 5 mA and decays.';
$string['preset_rc_charge_title'] = 'RC charging';
$string['preset_rc_discharge_desc'] = 'A 1 µF capacitor charged to 5 V discharges through 1 kΩ when the switch closes at 1 ms. After one time constant (1 ms) it has fallen to 37 %, about 1.85 V.';
$string['preset_rc_discharge_title'] = 'RC discharging';
$string['preset_rc_lowpass_desc'] = 'A 5 V, 159 Hz sine wave drives R = 1 kΩ and C = 1 µF, whose corner frequency is also 159 Hz. The output amplitude is 3.54 V (0.707 of the input) and it lags the input by 45 degrees, about 0.79 ms. Measure both with the cursors.';
$string['preset_rc_lowpass_title'] = 'RC low-pass filter';
$string['preset_rl_rise_desc'] = 'R = 100 Ω and L = 100 mH give a time constant L/R = 1 ms. After the switch closes at 1 ms the current rises toward 50 mA and reaches 63 % of it, about 31.5 mA, after one time constant. The inductor voltage jumps to 5 V and decays.';
$string['preset_rl_rise_title'] = 'RL current rise';
$string['preset_rlc_ringing_desc'] = 'R = 10 Ω, L = 10 mH and C = 10 µF: the circuit is underdamped. The capacitor voltage rings at about 500 Hz and overshoots 5 V to about 8 V. Raise R above 63 Ω (critical damping, 2 times the square root of L/C) and the ringing stops.';
$string['preset_rlc_ringing_title'] = 'Series RLC ringing';
$string['preset_staircase_switch_desc'] = 'Click either SPDT switch to turn the lamp on or off from both places.';
$string['preset_staircase_switch_title'] = 'Two-way (staircase) switch';
$string['preset_superposition_desc'] = 'Two sources feed R3 through R1 and R2. V(R3) is 6.25 V; switch one source to 0 V at a time and add the two contributions.';
$string['preset_superposition_title'] = 'Two sources and superposition';
$string['preset_thevenin_desc'] = 'The voltmeter gives the open-circuit voltage Voc = 4 V across R2. The ohmmeter reads Rth = 200 Ω: all sources are zeroed (a voltage source becomes a short) and R2 is in parallel with R1. The circuit behaves like 4 V in series with 200 Ω.';
$string['preset_thevenin_title'] = 'Thevenin equivalent';
$string['preset_transistor_relay_desc'] = 'A pulse from the generator switches an NPN transistor that drives a 20 mH coil with 200 Ω of resistance. The coil current rises with the time constant L/R = 0.1 ms. When the transistor turns off, the flyback diode D1 carries the current and protects the transistor.';
$string['preset_transistor_relay_title'] = 'Transistor switching a relay coil';
$string['preset_voltage_divider_desc'] = '10 V splits across 1 kΩ and 3 kΩ in series. The voltmeter reads 7.5 V across R2 (Kirchhoff\'s voltage law).';
$string['preset_voltage_divider_title'] = 'Voltage divider';
$string['preset_wheatstone_desc'] = 'With R1 / R3 = R2 / R4 the bridge is balanced and the voltmeter reads 0 V. Change one resistor to unbalance it.';
$string['preset_wheatstone_title'] = 'Wheatstone bridge';
$string['preset_zener_regulator_desc'] = 'A Zener diode in breakdown holds the load at about 5.13 V with a Zener current near 9.5 mA. Change the input voltage or the load and watch the output.';
$string['preset_zener_regulator_title'] = 'Zener regulator';
$string['privacy:metadata'] = 'The ElectroLab Circuit Simulator filter does not store any personal data.';
$string['prop_amplitude'] = 'Amplitude (V)';
$string['prop_bf'] = 'Forward gain βF';
$string['prop_br'] = 'Reverse gain βR';
$string['prop_capacitance'] = 'Capacitance (F)';
$string['prop_closed'] = 'Switch state';
$string['prop_closed_initial'] = 'State at the start';
$string['prop_current'] = 'Current (A)';
$string['prop_duty'] = 'Duty cycle (0 to 1)';
$string['prop_frequency'] = 'Frequency (Hz)';
$string['prop_i0'] = 'Initial current (A)';
$string['prop_inductance'] = 'Inductance (H)';
$string['prop_is'] = 'Saturation current Is (A)';
$string['prop_izt'] = 'Test current Izt (A)';
$string['prop_k'] = 'Transconductance k (A/V²)';
$string['prop_label'] = 'Label';
$string['prop_lambda'] = 'Channel-length modulation λ (1/V)';
$string['prop_locked'] = 'Locked (students cannot move, change or delete it)';
$string['prop_max_current'] = 'Max current (A)';
$string['prop_max_power'] = 'Max power (W)';
$string['prop_model'] = 'Part number';
$string['prop_n'] = 'Ideality factor n';
$string['prop_offset'] = 'Offset (V)';
$string['prop_phase'] = 'Phase (degrees)';
$string['prop_position'] = 'Wiper position (0 to 1)';
$string['prop_rated_current'] = 'Rated current (A)';
$string['prop_rated_power'] = 'Rated power (W)';
$string['prop_resistance'] = 'Resistance (Ω)';
$string['prop_shape'] = 'Waveform';
$string['prop_spdt'] = 'Switch position';
$string['prop_t1'] = 'First toggle at (s, -1 = never)';
$string['prop_t2'] = 'Second toggle at (s, -1 = never)';
$string['prop_temp'] = 'Temperature (°C)';
$string['prop_v0'] = 'Initial voltage (V)';
$string['prop_va'] = 'Early voltage VA (V)';
$string['prop_vf'] = 'Forward voltage Vf (V)';
$string['prop_voltage'] = 'Voltage (V)';
$string['prop_vth'] = 'Threshold Vth (V)';
$string['prop_vz'] = 'Zener voltage Vz (V)';
$string['redo'] = 'Redo';
$string['region_active'] = 'active';
$string['region_breakdown'] = 'breakdown';
$string['region_cutoff'] = 'cutoff';
$string['region_forward'] = 'forward';
$string['region_reverse'] = 'reverse';
$string['region_saturation'] = 'saturation';
$string['region_triode'] = 'triode';
$string['reset'] = 'Reset circuit';
$string['scope_error_bad_tran'] = 'The stop time and the time step must be positive, and the step must not be larger than the stop time.';
$string['scope_error_too_many_steps'] = 'Too many time steps (the limit is 20000): raise the time step or lower the stop time.';
$string['scope_final'] = 'Final';
$string['scope_frequency'] = 'Frequency from the cursor spacing: {$a}';
$string['scope_hint'] = 'Click the plot to place cursor A, click again for cursor B. Arrow keys move the cursor, Escape removes both.';
$string['scope_ic_dc'] = 'DC operating point';
$string['scope_ic_explicit'] = 'Values set on the parts';
$string['scope_ic_zero'] = 'All zero';
$string['scope_initial'] = 'Initial conditions';
$string['scope_max'] = 'Max';
$string['scope_mean'] = 'Mean';
$string['scope_measure_caption'] = 'Measurements of the probes over the whole run';
$string['scope_method'] = 'Method';
$string['scope_method_be'] = 'Backward Euler';
$string['scope_method_trap'] = 'Trapezoidal';
$string['scope_min'] = 'Min';
$string['scope_plot_label'] = 'Oscilloscope plot of the selected signals. Click to place cursor A, click again for cursor B; arrow keys move the cursor.';
$string['scope_pp'] = 'Peak to peak';
$string['scope_probes'] = 'Probes (up to four)';
$string['scope_rise'] = 'Rise time (10 to 90 %)';
$string['scope_rms'] = 'RMS';
$string['scope_status_invalid'] = 'The circuit is not valid.';
$string['scope_status_no_convergence'] = 'The solver did not converge; try a smaller time step.';
$string['scope_status_no_ground'] = 'Add a ground to run the simulation.';
$string['scope_status_open_circuit'] = 'Open circuit: a part has no path for its current.';
$string['scope_status_short_circuit'] = 'Short circuit: the simulation stopped.';
$string['scope_step'] = 'Time step (µs)';
$string['scope_stop'] = 'Stop time (ms)';
$string['scope_tau'] = 'Time constant (63.2 %)';
$string['scope_tdiv'] = 'Time per division (ms, empty = auto)';
$string['scope_title'] = 'Oscilloscope';
$string['scope_vdiv'] = 'Volts per division (empty = auto)';
$string['semi_overload'] = 'overload';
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
$string['type_CAPACITOR'] = 'Capacitor';
$string['type_CURRENT_SOURCE'] = 'DC current source';
$string['type_DIODE'] = 'Diode';
$string['type_FUSE'] = 'Fuse';
$string['type_GROUND'] = 'Ground (0 V)';
$string['type_INDUCTOR'] = 'Inductor';
$string['type_LAMP'] = 'Lamp';
$string['type_LED'] = 'LED';
$string['type_NMOS'] = 'N-channel MOSFET';
$string['type_NOTE'] = 'Note';
$string['type_NPN'] = 'NPN transistor';
$string['type_OHMMETER'] = 'Ohmmeter';
$string['type_PMOS'] = 'P-channel MOSFET';
$string['type_PNP'] = 'PNP transistor';
$string['type_POTENTIOMETER'] = 'Potentiometer';
$string['type_RESISTOR'] = 'Resistor';
$string['type_SCHOTTKY'] = 'Schottky diode';
$string['type_SWITCH'] = 'Switch';
$string['type_SWITCH_SPDT'] = 'SPDT switch';
$string['type_SWITCH_TIMED'] = 'Timed switch';
$string['type_VOLTAGE_SOURCE'] = 'DC voltage source';
$string['type_VOLTMETER'] = 'Voltmeter';
$string['type_WATTMETER'] = 'Wattmeter';
$string['type_WAVE_SOURCE'] = 'Wave generator';
$string['type_ZENER'] = 'Zener diode';
$string['unconnected'] = '(not connected)';
$string['undo'] = 'Undo';
$string['wave_pulse'] = 'Pulse';
$string['wave_sine'] = 'Sine';
$string['wave_square'] = 'Square';
$string['wave_triangle'] = 'Triangle';
$string['wire_aria'] = 'Wire from {$a->from} to {$a->to}, value {$a->value}';
$string['wire_lock'] = 'Lock or unlock this wire';
$string['wire_locked_note'] = 'This wire is locked.';
$string['wire_selected'] = 'Wire from {$a->from} to {$a->to}';
$string['zoom_in'] = 'Zoom in';
$string['zoom_out'] = 'Zoom out';
