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
 * Laboratory instruments: accuracy of meters with a range and a class, capacitor charge and energy, the LCR meter and the
 * frequency counter. Mirrored by qtype_electrolab\local\instruments; keep both in step.
 *
 * @module     filter_electrolab/engine/instruments-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

export const INSTRUMENT_TYPES = ['LCR_METER', 'FREQ_COUNTER'];
export const INSTRUMENT_PINS = {LCR_METER: ['p', 'n'], FREQ_COUNTER: ['p', 'n']};

export const INSTRUMENT_DEFAULTS = {
    VOLTMETER: {display: 0, range: 0, 'class': 1.5, rv: 0},
    AMMETER: {display: 0, range: 0, 'class': 1.5, ri: 0},
    LCR_METER: {f: 1000},
    FREQ_COUNTER: {gate: 0.1},
};

export const INSTRUMENT_RANGES = {
    VOLTMETER: {range: [0, 1000], 'class': [0.05, 5], rv: [0, 1e9]},
    AMMETER: {range: [0, 1000], 'class': [0.05, 5], ri: [0, 1000]},
    LCR_METER: {f: [1, 1e7]},
    FREQ_COUNTER: {gate: [0.001, 100]},
};

/**
 * Round to 9 significant digits.
 *
 * @param {number} v value
 * @returns {number}
 */
export function precise(v) {
    return v === 0 ? 0 : Number(v.toPrecision(9));
}

/**
 * Current a meter with an internal resistance draws; zero for an ideal one (resistance 0 or not given).
 *
 * @param {number} v voltage across the meter
 * @param {number|undefined} rv internal resistance in ohms
 * @returns {number}
 */
export function meterCurrent(v, rv) {
    return rv > 0 ? v / rv : 0;
}

/**
 * Accuracy of a reading of a meter with a measuring range.
 *
 * @param {object} p meter properties with defaults applied
 * @param {number} reading value shown
 * @returns {{range: number, class: number, absError: number, relError: number|null, over: boolean}|null} null without a
 *     range; absError in the unit of the reading, relError in percent of it
 */
export function accuracy(p, reading) {
    if (!(p.range > 0)) {
        return null;
    }
    const absError = p.class * p.range / 100;
    const size = Math.abs(reading);
    return {
        range: p.range, 'class': p.class, absError: precise(absError),
        relError: size < 1e-12 ? null : precise(100 * absError / size), over: size > p.range,
    };
}

/**
 * Frequency as a counter shows it: rising zero crossings in the last gate time of a run, divided by the gate time.
 *
 * @param {number[]} t sample times
 * @param {number[]} y samples
 * @param {number} gate gate time in seconds
 * @returns {{count: number|null, frequency: number|null, resolution: number}} nulls when the run is shorter than the gate
 */
export function countFrequency(t, y, gate) {
    const resolution = precise(1 / gate);
    const end = t[t.length - 1];
    if (!(end >= gate * (1 - 1e-9))) {
        return {count: null, frequency: null, resolution};
    }
    const from = end - gate * (1 - 1e-9);
    let count = 0;
    for (let k = 1; k < t.length; k++) {
        if (t[k] > from && y[k - 1] < 0 && y[k] >= 0) {
            count++;
        }
    }
    return {count, frequency: precise(count / gate), resolution};
}
