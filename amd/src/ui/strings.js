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
    col_signal: 'Signal',
    connect_pin: 'Pin {$a} is connected to',
    fuse_blown: 'Blown',
    fuse_ok: 'Intact',
    group_dynamic: 'Time-dependent parts',
    group_semi: 'Semiconductors',
    group_tran: 'Transients',
    lamp_overload: 'Overloaded',
    led_lit: 'Lit',
    led_off: 'Off',
    led_overcurrent: 'Overcurrent!',
    model_custom: 'Custom values',
    node_aria: '{$a->type} {$a->label}, value {$a->value}',
    preset_bjt_divider_bias_desc: 'Divider bias gives Ic about 1.31 mA and Vce about 7.8 V. With a gain of 300 it only moves to 1.39 mA and 7.55 V: the operating point is stable.',
    preset_bjt_divider_bias_title: 'Voltage-divider bias',
    preset_bjt_fixed_bias_desc: 'Fixed bias gives Ic about 0.93 mA and Vce about 5.6 V. Change the gain to 200 and the operating point moves to 1.86 mA and 1.24 V: fixed bias depends strongly on the transistor.',
    preset_bjt_fixed_bias_title: 'Fixed bias',
    preset_bridge_rectifier_desc: 'Four diodes turn a 12 V, 50 Hz sine wave into a pulsating voltage at 100 Hz, and the 200 µF capacitor smooths it. The output peaks near 10.5 V with a small ripple.',
    preset_bridge_rectifier_title: 'Bridge rectifier',
    preset_cmos_inverter_desc: 'With the input at the midpoint both transistors conduct and the output sits near 1.38 V. Move the input to see the transfer characteristic.',
    preset_cmos_inverter_title: 'CMOS inverter at the midpoint',
    preset_current_divider_desc: 'A 9 mA current source splits between 1 kΩ and 2 kΩ: 6 mA and 3 mA, both with 6 V across them.',
    preset_current_divider_title: 'Current divider',
    preset_current_mirror_desc: 'The second transistor copies the reference current: the output current is about 0.98 mA.',
    preset_current_mirror_title: 'Current mirror',
    preset_diode_forward_desc: 'A 5 V source drives a 1N4148 through a resistor. The diode drops about 0.70 V and carries about 13 mA: it behaves like a nearly constant voltage, not like a resistor.',
    preset_diode_forward_title: 'Diode forward voltage',
    preset_emitter_follower_desc: 'The emitter follows the base about 0.7 V lower: the output is about 4.30 V.',
    preset_emitter_follower_title: 'Emitter follower',
    preset_flyback_diode_desc: 'The switch opens at 2 ms while 0.3 A flows in a 50 mH coil. The current keeps flowing through D1 and decays with the time constant L/R = 1.25 ms, so the switch sees only about 12.8 V instead of a large spike. Remove D1 to compare.',
    preset_flyback_diode_title: 'Flyback diode on an inductive load',
    preset_fuse_protection_desc: 'R1 = 100 Ω draws 120 mA, so the 0.5 A fuse is intact. Lower R1 below 24 Ω and the fuse blows and opens the circuit.',
    preset_fuse_protection_title: 'Fuse protection',
    preset_half_wave_rectifier_desc: 'A 10 V, 50 Hz sine wave charges a 100 µF capacitor through a diode, and the capacitor feeds a 1 kΩ load. The output peaks near 9.3 V, one diode drop below the source, and sags between peaks. The ripple depends on C and the load.',
    preset_half_wave_rectifier_title: 'Half-wave rectifier with a capacitor',
    preset_lamp_power_desc: 'The wattmeter reads 12 V, 0.2 A and 2.4 W on a 12 V / 2.4 W lamp. Lower the source voltage and the lamp dims.',
    preset_lamp_power_title: 'Lamp power with a wattmeter',
    preset_led_switch_desc: 'Click the switch to turn the LED on or off. Lower R1 below 100 Ω to see the overcurrent warning.',
    preset_led_switch_title: 'LED with switch and resistor',
    preset_loaded_divider_desc: 'R2 and the load RL are in parallel (500 Ω), so Vout falls from 6 V to 4 V. Raise RL and watch Vout approach 6 V.',
    preset_loaded_divider_title: 'Loaded voltage divider',
    preset_max_power_desc: 'The source has an internal resistance of 100 Ω. The load power is largest (0.25 W) when RL equals Rint; try other values of RL.',
    preset_max_power_title: 'Maximum power transfer',
    preset_mosfet_switch_desc: 'With 5 V at the gate the MOSFET is in the triode region: Vds is only about 17 mV at 10 mA.',
    preset_mosfet_switch_title: 'MOSFET switch',
    preset_npn_switch_desc: 'A base current of a few hundred microamperes saturates the NPN: Ic is about 8.5 mA and Vce only 0.03 V, so the load is fully on.',
    preset_npn_switch_title: 'Transistor as a switch',
    preset_ohms_law_desc: 'A 5 V source drives a 1 kΩ resistor. Change the voltage or resistance and verify I = V / R on the ammeter and voltmeter.',
    preset_ohms_law_title: 'Ohm\'s law',
    preset_parallel_kcl_desc: '12 V drives 600 Ω (20 mA) and 300 Ω (40 mA) in parallel. The total ammeter reads 60 mA = I1 + I2.',
    preset_parallel_kcl_title: 'Parallel branches (Kirchhoff\'s current law)',
    preset_pot_divider_desc: 'Move the wiper with the position field: the voltmeter reads the wiper voltage, 10 V times the share of the track between the wiper and the ground end.',
    preset_pot_divider_title: 'Potentiometer divider',
    preset_rc_charge_desc: 'The switch closes at 1 ms and charges 1 µF through 1 kΩ, so the time constant is RC = 1 ms. After one time constant the capacitor is at 63 % of 5 V, about 3.15 V. The current starts at 5 mA and decays.',
    preset_rc_charge_title: 'RC charging',
    preset_rc_discharge_desc: 'A 1 µF capacitor charged to 5 V discharges through 1 kΩ when the switch closes at 1 ms. After one time constant (1 ms) it has fallen to 37 %, about 1.85 V.',
    preset_rc_discharge_title: 'RC discharging',
    preset_rc_lowpass_desc: 'A 5 V, 159 Hz sine wave drives R = 1 kΩ and C = 1 µF, whose corner frequency is also 159 Hz. The output amplitude is 3.54 V (0.707 of the input) and it lags the input by 45 degrees, about 0.79 ms. Measure both with the cursors.',
    preset_rc_lowpass_title: 'RC low-pass filter',
    preset_rl_rise_desc: 'R = 100 Ω and L = 100 mH give a time constant L/R = 1 ms. After the switch closes at 1 ms the current rises toward 50 mA and reaches 63 % of it, about 31.5 mA, after one time constant. The inductor voltage jumps to 5 V and decays.',
    preset_rl_rise_title: 'RL current rise',
    preset_rlc_ringing_desc: 'R = 10 Ω, L = 10 mH and C = 10 µF: the circuit is underdamped. The capacitor voltage rings at about 500 Hz and overshoots 5 V to about 8 V. Raise R above 63 Ω (critical damping, 2 times the square root of L/C) and the ringing stops.',
    preset_rlc_ringing_title: 'Series RLC ringing',
    preset_staircase_switch_desc: 'Click either SPDT switch to turn the lamp on or off from both places.',
    preset_staircase_switch_title: 'Two-way (staircase) switch',
    preset_superposition_desc: 'Two sources feed R3 through R1 and R2. V(R3) is 6.25 V; switch one source to 0 V at a time and add the two contributions.',
    preset_superposition_title: 'Two sources and superposition',
    preset_thevenin_desc: 'The voltmeter gives the open-circuit voltage Voc = 4 V across R2. The ohmmeter reads Rth = 200 Ω: all sources are zeroed (a voltage source becomes a short) and R2 is in parallel with R1. The circuit behaves like 4 V in series with 200 Ω.',
    preset_thevenin_title: 'Thevenin equivalent',
    preset_transistor_relay_desc: 'A pulse from the generator switches an NPN transistor that drives a 20 mH coil with 200 Ω of resistance. The coil current rises with the time constant L/R = 0.1 ms. When the transistor turns off, the flyback diode D1 carries the current and protects the transistor.',
    preset_transistor_relay_title: 'Transistor switching a relay coil',
    preset_voltage_divider_desc: '10 V splits across 1 kΩ and 3 kΩ in series. The voltmeter reads 7.5 V across R2 (Kirchhoff\'s voltage law).',
    preset_voltage_divider_title: 'Voltage divider',
    preset_wheatstone_desc: 'With R1 / R3 = R2 / R4 the bridge is balanced and the voltmeter reads 0 V. Change one resistor to unbalance it.',
    preset_wheatstone_title: 'Wheatstone bridge',
    preset_zener_regulator_desc: 'A Zener diode in breakdown holds the load at about 5.13 V with a Zener current near 9.5 mA. Change the input voltage or the load and watch the output.',
    preset_zener_regulator_title: 'Zener regulator',
    prop_amplitude: 'Amplitude (V)',
    prop_bf: 'Forward gain βF',
    prop_br: 'Reverse gain βR',
    prop_capacitance: 'Capacitance (F)',
    prop_closed_initial: 'State at the start',
    prop_current: 'Current (A)',
    prop_duty: 'Duty cycle (0 to 1)',
    prop_frequency: 'Frequency (Hz)',
    prop_i0: 'Initial current (A)',
    prop_inductance: 'Inductance (H)',
    prop_is: 'Saturation current Is (A)',
    prop_izt: 'Test current Izt (A)',
    prop_k: 'Transconductance k (A/V²)',
    prop_lambda: 'Channel-length modulation λ (1/V)',
    prop_max_current: 'Max current (A)',
    prop_max_power: 'Max power (W)',
    prop_model: 'Part number',
    prop_n: 'Ideality factor n',
    prop_offset: 'Offset (V)',
    prop_phase: 'Phase (degrees)',
    prop_position: 'Wiper position (0 to 1)',
    prop_rated_current: 'Rated current (A)',
    prop_rated_power: 'Rated power (W)',
    prop_shape: 'Waveform',
    prop_spdt: 'Switch position',
    prop_t1: 'First toggle at (s, -1 = never)',
    prop_t2: 'Second toggle at (s, -1 = never)',
    prop_temp: 'Temperature (°C)',
    prop_v0: 'Initial voltage (V)',
    prop_va: 'Early voltage VA (V)',
    prop_vth: 'Threshold Vth (V)',
    prop_vz: 'Zener voltage Vz (V)',
    region_active: 'active',
    region_breakdown: 'breakdown',
    region_cutoff: 'cutoff',
    region_forward: 'forward',
    region_reverse: 'reverse',
    region_saturation: 'saturation',
    region_triode: 'triode',
    scope_error_bad_tran: 'The stop time and the time step must be positive, and the step must not be larger than the stop time.',
    scope_error_too_many_steps: 'Too many time steps (the limit is 20000): raise the time step or lower the stop time.',
    scope_final: 'Final',
    scope_frequency: 'Frequency from the cursor spacing: {$a}',
    scope_hint: 'Click the plot to place cursor A, click again for cursor B. Arrow keys move the cursor, Escape removes both.',
    scope_ic_dc: 'DC operating point',
    scope_ic_explicit: 'Values set on the parts',
    scope_ic_zero: 'All zero',
    scope_initial: 'Initial conditions',
    scope_max: 'Max',
    scope_mean: 'Mean',
    scope_measure_caption: 'Measurements of the probes over the whole run',
    scope_method: 'Method',
    scope_method_be: 'Backward Euler',
    scope_method_trap: 'Trapezoidal',
    scope_min: 'Min',
    scope_plot_label: 'Oscilloscope plot of the selected signals. Click to place cursor A, click again for cursor B; arrow keys move the cursor.',
    scope_pp: 'Peak to peak',
    scope_probes: 'Probes (up to four)',
    scope_rise: 'Rise time (10 to 90 %)',
    scope_rms: 'RMS',
    scope_status_invalid: 'The circuit is not valid.',
    scope_status_no_convergence: 'The solver did not converge; try a smaller time step.',
    scope_status_no_ground: 'Add a ground to run the simulation.',
    scope_status_open_circuit: 'Open circuit: a part has no path for its current.',
    scope_status_short_circuit: 'Short circuit: the simulation stopped.',
    scope_step: 'Time step (µs)',
    scope_stop: 'Stop time (ms)',
    scope_tau: 'Time constant (63.2 %)',
    scope_tdiv: 'Time per division (ms, empty = auto)',
    scope_title: 'Oscilloscope',
    scope_vdiv: 'Volts per division (empty = auto)',
    semi_overload: 'overload',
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
    type_CAPACITOR: 'Capacitor',
    type_CURRENT_SOURCE: 'DC current source',
    type_DIODE: 'Diode',
    type_FUSE: 'Fuse',
    type_GROUND: 'Ground (0 V)',
    type_INDUCTOR: 'Inductor',
    type_LAMP: 'Lamp',
    type_LED: 'LED',
    type_NMOS: 'N-channel MOSFET',
    type_NOTE: 'Note',
    type_NPN: 'NPN transistor',
    type_OHMMETER: 'Ohmmeter',
    type_PMOS: 'P-channel MOSFET',
    type_PNP: 'PNP transistor',
    type_POTENTIOMETER: 'Potentiometer',
    type_RESISTOR: 'Resistor',
    type_SCHOTTKY: 'Schottky diode',
    type_SWITCH: 'Switch',
    type_SWITCH_SPDT: 'SPDT switch',
    type_SWITCH_TIMED: 'Timed switch',
    type_VOLTAGE_SOURCE: 'DC voltage source',
    type_VOLTMETER: 'Voltmeter',
    type_WATTMETER: 'Wattmeter',
    type_WAVE_SOURCE: 'Wave generator',
    type_ZENER: 'Zener diode',
    unconnected: '(not connected)',
    wave_pulse: 'Pulse',
    wave_sine: 'Sine',
    wave_square: 'Square',
    wave_triangle: 'Triangle',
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
