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
 * Regenerates tests/fixtures/golden-dc/*.json:
 *   node tests/golden/build-dc-corpus.mjs tests/fixtures/golden-dc
 * Hand-calculated expected values for ElectroLab DC mode. Copy the directory to
 * moodle-qtype_electrolab/tests/fixtures/golden-dc/ after changes.
 *
 * @module     filter_electrolab/tests/golden/build-dc-corpus
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import fs from 'node:fs';

const OUT = process.argv[2];
let counter = 0;
const files = [];

const V = (id, voltage = 5) => ({id, type: 'VOLTAGE_SOURCE', label: id.toUpperCase(), props: {voltage}});
const GND = (id = 'gnd') => ({id, type: 'GROUND'});
const R = (id, resistance = 1000) => ({id, type: 'RESISTOR', label: id.toUpperCase(), props: {resistance}});
const SW = (id, closed = 1) => ({id, type: 'SWITCH', label: id.toUpperCase(), props: {closed}});
const LED = (id, props = {}) => ({id, type: 'LED', label: id.toUpperCase(), props});
const CS = (id, current = 0.01) => ({id, type: 'CURRENT_SOURCE', label: id.toUpperCase(), props: {current}});
const POT = (id, resistance = 10000, position = 0.5) => ({
    id, type: 'POTENTIOMETER', label: id.toUpperCase(), props: {resistance, position},
});
const SPDT = (id, pos = 0) => ({id, type: 'SWITCH_SPDT', label: id.toUpperCase(), props: {pos}});
const LAMP = (id, props = {}) => ({id, type: 'LAMP', label: id.toUpperCase(), props});
const FUSE = (id, ratedCurrent = 0.5) => ({id, type: 'FUSE', label: id.toUpperCase(), props: {ratedCurrent}});
const WM = (id) => ({id, type: 'WATTMETER', label: id.toUpperCase()});
const OM = (id) => ({id, type: 'OHMMETER', label: id.toUpperCase()});
const VM = (id) => ({id, type: 'VOLTMETER', label: id.toUpperCase()});
const AM = (id) => ({id, type: 'AMMETER', label: id.toUpperCase()});

const dc = (title, nodes, wires) => ({
    schema: 'electrolab-v1',
    meta: {title},
    nodes,
    wires: wires.map((s, i) => {
        const [from, to] = s.split('>');
        return {id: 'w' + (i + 1), from, to};
    }),
});

const round6 = (x) => {
    const r = Math.round(x * 1e6) / 1e6;
    return r === 0 ? 0 : r;
};
const POWER_TYPES = [
    'VOLTAGE_SOURCE', 'CURRENT_SOURCE', 'RESISTOR', 'SWITCH', 'SWITCH_SPDT', 'LAMP', 'FUSE', 'LED', 'WATTMETER',
];

// Power of a part is the product of its listed voltage and current (sources: power delivered).
// A case may list `powers` itself (potentiometer); the rest is filled in here from the hand-calculated values.
const withDefaults = (circuit, expected) => {
    const e = {lamps: {}, fuses: {}, ...expected};
    if (!e.powers) {
        e.powers = {};
        if (e.status === 'ok') {
            for (const node of circuit.nodes) {
                if (POWER_TYPES.includes(node.type)) {
                    e.powers[node.id] = round6(e.voltages[node.id] * e.currents[node.id]);
                }
            }
        }
    }
    return e;
};

const solve = (name, description, circuit, expectedIn) => {
    counter++;
    const expected = withDefaults(circuit, expectedIn);
    const fname = String(counter).padStart(2, '0') + '-' + name + '.json';
    files.push([fname, {name, description, circuit, run: {type: 'solve'}, expected}]);
};

const invalid = (name, description, circuit, error) => {
    counter++;
    const fname = String(counter).padStart(2, '0') + '-' + name + '.json';
    files.push([fname, {name, description, circuit, run: {type: 'validate'}, expected: {valid: false, error}}]);
};

// 01: Ohm's law: 5 V across 1000 Ohm -> 0.005 A.
solve('ohms-law', '5 V source across 1 kOhm resistor gives 5 mA',
    dc('Ohm', [V('v1', 5), R('r1', 1000), GND()], ['v1:p>r1:a', 'r1:b>v1:n', 'v1:n>gnd:gnd']),
    {status: 'ok', voltages: {v1: 5, r1: 5}, currents: {v1: 0.005, r1: 0.005}, leds: {}});

// 02: Voltage divider: 10 V across 1 kOhm + 3 kOhm -> 2.5 V, 7.5 V, 2.5 mA.
solve('voltage-divider', '10 V across 1 kOhm and 3 kOhm gives 2.5 V and 7.5 V at 2.5 mA',
    dc('Divider', [V('v1', 10), R('r1', 1000), R('r2', 3000), VM('vm'), GND()],
        ['v1:p>r1:a', 'r1:b>r2:a', 'r2:b>v1:n', 'v1:n>gnd:gnd', 'r2:a>vm:p', 'r2:b>vm:n']),
    {status: 'ok', voltages: {v1: 10, r1: 2.5, r2: 7.5, vm: 7.5}, currents: {v1: 0.0025, r1: 0.0025, r2: 0.0025, vm: 0}, leds: {}});

// 03: Parallel resistors (KCL): 12 V across 600 Ohm || 300 Ohm -> 20 mA + 40 mA = 60 mA.
solve('parallel-kcl', '12 V across 600 Ohm and 300 Ohm in parallel: 20 mA + 40 mA = 60 mA',
    dc('Parallel', [V('v1', 12), R('r1', 600), R('r2', 300), AM('am'), GND()],
        ['v1:p>am:p', 'am:n>r1:a', 'am:n>r2:a', 'r1:b>v1:n', 'r2:b>v1:n', 'v1:n>gnd:gnd']),
    {status: 'ok', voltages: {v1: 12, r1: 12, r2: 12, am: 0}, currents: {v1: 0.06, r1: 0.02, r2: 0.04, am: 0.06}, leds: {}});

// 04: Balanced Wheatstone bridge: 10 V, R1=R2=R3=R4=1000 Ohm, bridge resistor R5=500 Ohm -> 0 V, 0 A across R5.
solve('wheatstone-balanced', 'Balanced Wheatstone bridge has 0 V and 0 A across the middle resistor',
    dc('Bridge', [V('v1', 10), R('r1', 1000), R('r2', 1000), R('r3', 1000), R('r4', 1000), R('r5', 500), VM('vm'), GND()],
        ['v1:p>r1:a', 'v1:p>r2:a', 'r1:b>r3:a', 'r2:b>r4:a', 'r1:b>r5:a', 'r2:b>r5:b',
            'r3:b>v1:n', 'r4:b>v1:n', 'v1:n>gnd:gnd', 'r5:a>vm:p', 'r5:b>vm:n']),
    {status: 'ok',
        voltages: {v1: 10, r1: 5, r2: 5, r3: 5, r4: 5, r5: 0, vm: 0},
        currents: {v1: 0.01, r1: 0.005, r2: 0.005, r3: 0.005, r4: 0.005, r5: 0, vm: 0}, leds: {}});

// 05: Switch open: 5 V, open switch, 1 kOhm -> 0 A, all 5 V across switch.
solve('switch-open', 'Open switch blocks current; full 5 V drops across the switch',
    dc('SwOpen', [V('v1', 5), SW('s1', 0), R('r1', 1000), GND()],
        ['v1:p>s1:a', 's1:b>r1:a', 'r1:b>v1:n', 'v1:n>gnd:gnd']),
    {status: 'ok', voltages: {v1: 5, s1: 5, r1: 0}, currents: {v1: 0, s1: 0, r1: 0}, leds: {}});

// 06: Switch closed: 5 V, closed switch (0.001 Ohm), 1 kOhm -> I = 5/1000.001 = 0.005000 A (rounded to 6 dec).
solve('switch-closed', 'Closed switch conducts 5 mA through 1 kOhm',
    dc('SwClosed', [V('v1', 5), SW('s1', 1), R('r1', 1000), GND()],
        ['v1:p>s1:a', 's1:b>r1:a', 'r1:b>v1:n', 'v1:n>gnd:gnd']),
    {status: 'ok', voltages: {v1: 5, s1: 0.000005, r1: 4.999995}, currents: {v1: 0.005, s1: 0.005, r1: 0.005}, leds: {}});

// 07: Parallel closed switches (OR): no matrix singularity, current splits equally (2.5 mA each).
solve('parallel-switches', 'Two parallel closed switches split current equally without singularity',
    dc('ParSw', [V('v1', 5), SW('s1', 1), SW('s2', 1), R('r1', 1000), GND()],
        ['v1:p>s1:a', 'v1:p>s2:a', 's1:b>r1:a', 's2:b>r1:a', 'r1:b>v1:n', 'v1:n>gnd:gnd']),
    {status: 'ok',
        voltages: {v1: 5, s1: 0.000002, s2: 0.000002, r1: 4.999998},
        currents: {v1: 0.005, s1: 0.0025, s2: 0.0025, r1: 0.005}, leds: {}});

// 08: LED forward biased with 150 Ohm resistor: I = (5-2)/(150+20) = 3/170 = 0.017647 A, Vled = 2 + 20*3/170 = 2.352941 V.
solve('led-forward', '5 V with 150 Ohm resistor lights LED at 17.647 mA (safe)',
    dc('LedOn', [V('v1', 5), R('r1', 150), LED('d1'), GND()],
        ['v1:p>r1:a', 'r1:b>d1:a', 'd1:k>v1:n', 'v1:n>gnd:gnd']),
    {status: 'ok',
        voltages: {v1: 5, r1: 2.647059, d1: 2.352941},
        currents: {v1: 0.017647, r1: 0.017647, d1: 0.017647},
        leds: {d1: {on: true, lit: true, overcurrent: false}}});

// 09: LED reverse biased: 0 A, lit = false.
solve('led-reverse', 'Reverse-biased LED blocks current',
    dc('LedRev', [V('v1', 5), R('r1', 150), LED('d1'), GND()],
        ['v1:p>r1:a', 'r1:b>d1:k', 'd1:a>v1:n', 'v1:n>gnd:gnd']),
    {status: 'ok',
        voltages: {v1: 5, r1: 0, d1: -5},
        currents: {v1: 0, r1: 0, d1: 0},
        leds: {d1: {on: false, lit: false, overcurrent: false}}});

// 10: LED below forward threshold (1.5 V < 2.0 V): 0 A, lit = false.
solve('led-below-vf', 'Source below Vf does not turn LED on',
    dc('LedLow', [V('v1', 1.5), R('r1', 150), LED('d1'), GND()],
        ['v1:p>r1:a', 'r1:b>d1:a', 'd1:k>v1:n', 'v1:n>gnd:gnd']),
    {status: 'ok',
        voltages: {v1: 1.5, r1: 0, d1: 1.5},
        currents: {v1: 0, r1: 0, d1: 0},
        leds: {d1: {on: false, lit: false, overcurrent: false}}});

// 11: LED overcurrent (no resistor): I = (5-2)/20 = 0.15 A > 0.03 A.
solve('led-overcurrent', 'LED directly across 5 V draws 150 mA and flags overcurrent',
    dc('LedOver', [V('v1', 5), LED('d1'), GND()],
        ['v1:p>d1:a', 'd1:k>v1:n', 'v1:n>gnd:gnd']),
    {status: 'ok',
        voltages: {v1: 5, d1: 5},
        currents: {v1: 0.15, d1: 0.15},
        leds: {d1: {on: true, lit: true, overcurrent: true}}});

// 12: Two LEDs in series: 5 V, 100 Ohm, 2 x (Vf=2, rOn=20) -> I = (5-4)/(100+40) = 1/140 = 0.007143 A.
solve('led-series', 'Two LEDs in series with 100 Ohm draw 7.143 mA',
    dc('Led2', [V('v1', 5), R('r1', 100), LED('d1'), LED('d2'), GND()],
        ['v1:p>r1:a', 'r1:b>d1:a', 'd1:k>d2:a', 'd2:k>v1:n', 'v1:n>gnd:gnd']),
    {status: 'ok',
        voltages: {v1: 5, r1: 0.714286, d1: 2.142857, d2: 2.142857},
        currents: {v1: 0.007143, r1: 0.007143, d1: 0.007143, d2: 0.007143},
        leds: {
            d1: {on: true, lit: true, overcurrent: false},
            d2: {on: true, lit: true, overcurrent: false},
        }});

// 13: Two voltage sources in series (KVL): 3 V + 6 V = 9 V across 900 Ohm -> 10 mA.
solve('series-sources-kvl', 'Two sources in series (3 V + 6 V) drive 10 mA through 900 Ohm',
    dc('Kvl', [V('v1', 3), V('v2', 6), R('r1', 900), GND()],
        ['v1:n>gnd:gnd', 'v1:p>v2:n', 'v2:p>r1:a', 'r1:b>gnd:gnd']),
    {status: 'ok',
        voltages: {v1: 3, v2: 6, r1: 9},
        currents: {v1: 0.01, v2: 0.01, r1: 0.01}, leds: {}});

// 14: No ground node -> status no_ground.
solve('no-ground', 'Circuit without GROUND returns status no_ground',
    dc('NoGnd', [V('v1', 5), R('r1', 1000)], ['v1:p>r1:a', 'r1:b>v1:n']),
    {status: 'no_ground', voltages: {}, currents: {}, leds: {}});

// 15: Short circuit (ammeter directly across voltage source) -> status short_circuit.
solve('short-circuit', 'Ammeter directly across voltage source is detected as short_circuit',
    dc('Short', [V('v1', 5), AM('am'), GND()], ['v1:p>am:p', 'am:n>v1:n', 'v1:n>gnd:gnd']),
    {status: 'short_circuit', voltages: {}, currents: {}, leds: {}});

// 16: Validation: digital gate inside DC circuit -> unknown_type.
invalid('invalid-digital-in-dc', 'Digital gate is rejected in a DC circuit',
    dc('BadType', [{id: 'g1', type: 'AND'}], []), 'unknown_type');

// 17: Validation: negative resistance -> bad_prop.
invalid('invalid-resistance', 'Zero or negative resistance is rejected with bad_prop',
    dc('BadR', [R('r1', 0), GND()], []), 'bad_prop');

// 18: Validation: self-wire -> bad_pin.
invalid('invalid-self-wire', 'Wire connecting a pin to itself is rejected with bad_pin',
    dc('SelfWire', [R('r1', 1000), GND()], ['r1:a>r1:a']), 'bad_pin');

// 19: Ideal current source: 10 mA through 1 kOhm gives 10 V, power 0.1 W delivered and dissipated.
solve('current-source', '10 mA source drives 1 kOhm: 10 V across it',
    dc('Cs', [CS('i1', 0.01), R('r1', 1000), GND()], ['i1:p>r1:a', 'r1:b>gnd:gnd', 'i1:n>gnd:gnd']),
    {status: 'ok',
        voltages: {i1: 10, r1: 10},
        currents: {i1: 0.01, r1: 0.01}, leds: {}});

// 20: Potentiometer at position 0.25 across 10 V / 10 kOhm: wiper at 7.5 V (R_aw = 2.5 k, R_wb = 7.5 k).
// Pot power = 2.5 V * 1 mA + 7.5 V * 1 mA = 10 mW.
solve('potentiometer-divider', 'Potentiometer at 25 percent from end a: voltmeter on the wiper reads 7.5 V',
    dc('Pot', [V('v1', 10), POT('rv1', 10000, 0.25), VM('vm'), GND()],
        ['v1:p>rv1:a', 'rv1:b>gnd:gnd', 'v1:n>gnd:gnd', 'rv1:w>vm:p', 'vm:n>gnd:gnd']),
    {status: 'ok',
        voltages: {v1: 10, rv1: 10, vm: 7.5},
        currents: {v1: 0.001, rv1: 0.001, vm: 0},
        powers: {v1: 0.01, rv1: 0.01},
        leds: {}});

// 21: SPDT switch in position 1 selects R2 = 2 kOhm: I = 6 / 2000.001 = 3 mA, R1 branch stays dead.
solve('spdt-position-b', 'SPDT switch routes the 6 V source to the 2 kOhm branch',
    dc('Spdt', [V('v1', 6), SPDT('s1', 1), R('r1', 1000), R('r2', 2000), GND()],
        ['v1:p>s1:c', 's1:a>r1:a', 's1:b>r2:a', 'r1:b>gnd:gnd', 'r2:b>gnd:gnd', 'v1:n>gnd:gnd']),
    {status: 'ok',
        voltages: {v1: 6, s1: 0.000003, r1: 0, r2: 5.999997},
        currents: {v1: 0.003, s1: 0.003, r1: 0, r2: 0.003}, leds: {}});

// 22: 12 V / 2.4 W lamp (60 Ohm) at 6 V: 0.1 A, 0.6 W, a quarter of the rated brightness.
solve('lamp-dim', 'Lamp at half the rated voltage shines at a quarter of its brightness',
    dc('LampDim', [V('v1', 6), LAMP('l1'), GND()], ['v1:p>l1:a', 'l1:b>gnd:gnd', 'v1:n>gnd:gnd']),
    {status: 'ok',
        voltages: {v1: 6, l1: 6},
        currents: {v1: 0.1, l1: 0.1},
        lamps: {l1: {brightness: 0.25, overload: false}},
        leds: {}});

// 23: The same lamp at 24 V takes 9.6 W, four times the rating: overload.
solve('lamp-overload', 'Lamp at twice the rated voltage is overloaded and at full brightness',
    dc('LampOver', [V('v1', 24), LAMP('l1'), GND()], ['v1:p>l1:a', 'l1:b>gnd:gnd', 'v1:n>gnd:gnd']),
    {status: 'ok',
        voltages: {v1: 24, l1: 24},
        currents: {v1: 0.4, l1: 0.4},
        lamps: {l1: {brightness: 1, overload: true}},
        leds: {}});

// 24: Fuse 0.5 A in series with 1 kOhm at 5 V: 5 mA, fuse stays intact (0.001 Ohm drops 5 uV).
solve('fuse-intact', 'Fuse carrying 5 mA with a 0.5 A rating stays intact',
    dc('FuseOk', [V('v1', 5), FUSE('f1', 0.5), R('r1', 1000), GND()],
        ['v1:p>f1:a', 'f1:b>r1:a', 'r1:b>gnd:gnd', 'v1:n>gnd:gnd']),
    {status: 'ok',
        voltages: {v1: 5, f1: 0.000005, r1: 4.999995},
        currents: {v1: 0.005, f1: 0.005, r1: 0.005},
        fuses: {f1: {blown: false}}, leds: {}});

// 25: Fuse 0.1 A with 10 Ohm at 5 V would carry 0.5 A: the fuse blows and the whole 5 V falls across it.
solve('fuse-blown', 'Fuse rated 0.1 A blows at 0.5 A and opens the circuit',
    dc('FuseBlow', [V('v1', 5), FUSE('f1', 0.1), R('r1', 10), GND()],
        ['v1:p>f1:a', 'f1:b>r1:a', 'r1:b>gnd:gnd', 'v1:n>gnd:gnd']),
    {status: 'ok',
        voltages: {v1: 5, f1: 5, r1: 0},
        currents: {v1: 0, f1: 0, r1: 0},
        fuses: {f1: {blown: true}}, leds: {}});

// 26: Wattmeter in a 10 V / 100 Ohm circuit reads 10 V, 0.1 A, 1 W.
solve('wattmeter', 'Wattmeter reads 10 V, 0.1 A and 1 W on a 100 Ohm load',
    dc('Wm', [V('v1', 10), WM('w1'), R('r1', 100), GND()],
        ['v1:p>w1:vp', 'v1:p>w1:ip', 'w1:vn>gnd:gnd', 'w1:in>r1:a', 'r1:b>gnd:gnd', 'v1:n>gnd:gnd']),
    {status: 'ok',
        voltages: {v1: 10, w1: 10, r1: 10},
        currents: {v1: 0.1, w1: 0.1, r1: 0.1}, leds: {}});

// 27: Current source with nothing on its p side: its node would float to 10 GV, reported as open_circuit.
solve('open-current-source', 'A current source without a return path is reported as open_circuit',
    dc('OpenCs', [CS('i1', 0.01), GND()], ['i1:n>gnd:gnd']),
    {status: 'open_circuit', voltages: {}, currents: {}, leds: {}});

// 28, 29: Validation of the new properties.
invalid('invalid-pot-position', 'Wiper position above 1 is rejected with bad_prop',
    dc('BadPot', [POT('rv1', 10000, 1.5), GND()], []), 'bad_prop');
invalid('invalid-spdt-position', 'SPDT position other than 0 or 1 is rejected with bad_prop',
    dc('BadSpdt', [SPDT('s1', 2), GND()], []), 'bad_prop');

// 30-32: Ohmmeter = resistance between its pins with every source zeroed (voltage sources shorted, current sources open).
solve('ohmmeter-divider', 'Ohmmeter across R2 of a 1k / 3k divider reads 750 Ohm (R2 parallel R1, source shorted)',
    dc('OmDiv', [V('v1', 10), R('r1', 1000), R('r2', 3000), OM('om1'), GND()],
        ['v1:p>r1:a', 'r1:b>r2:a', 'r2:b>v1:n', 'v1:n>gnd:gnd', 'om1:p>r2:a', 'om1:n>r2:b']),
    {status: 'ok', voltages: {v1: 10, r1: 2.5, r2: 7.5}, currents: {v1: 0.0025, r1: 0.0025, r2: 0.0025},
        leds: {}, resistances: {om1: 750}});
solve('ohmmeter-current-source', 'A current source is open when zeroed: ohmmeter across 200 Ohm reads 200 Ohm',
    dc('OmCs', [CS('i1', 0.01), R('r1', 200), OM('om1'), GND()],
        ['i1:p>r1:a', 'r1:b>gnd:gnd', 'i1:n>gnd:gnd', 'om1:p>r1:a', 'om1:n>r1:b']),
    {status: 'ok', voltages: {i1: 2, r1: 2}, currents: {i1: 0.01, r1: 0.01}, leds: {}, resistances: {om1: 200}});
solve('ohmmeter-open', 'Ohmmeter between a floating resistor end and the rest of the circuit reads open (null)',
    dc('OmOpen', [V('v1', 5), R('r1', 1000), R('r2', 1000), OM('om1'), GND()],
        ['v1:p>r1:a', 'r1:b>v1:n', 'v1:n>gnd:gnd', 'om1:p>r2:a', 'om1:n>v1:p']),
    {status: 'ok', voltages: {v1: 5, r1: 5, r2: 0}, currents: {v1: 0.005, r1: 0.005, r2: 0}, leds: {}, resistances: {om1: null}});

fs.mkdirSync(OUT, {recursive: true});
for (const old of fs.readdirSync(OUT).filter((f) => f.endsWith('.json'))) {
    fs.unlinkSync(OUT + '/' + old);
}
for (const [f, data] of files) {
    fs.writeFileSync(OUT + '/' + f, JSON.stringify(data, null, 2) + '\n');
}
console.log(files.length + ' DC golden files');
