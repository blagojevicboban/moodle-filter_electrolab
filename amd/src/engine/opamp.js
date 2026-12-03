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
 * Operational amplifier model: a voltage-controlled voltage source with finite gain, a single pole, supply rails.
 *
 * Linear region: Vout = A * (Vinp - Vinn), with a first-order lag of corner frequency GBW / A in transient and AC
 * analysis. When the linear output would pass a rail the part is "saturated": the output is a fixed voltage source
 * at that rail. Which of the three states (linear, high, low) is used is found by the same state iteration as the
 * LED, and the state is kept between the time steps of a transient run, which is what gives a Schmitt trigger its
 * hysteresis. The inputs draw no current and the output has no resistance or current limit.
 *
 * @module     filter_electrolab/engine/opamp
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

export const OPAMP_TYPES = ['OPAMP'];
export const OPAMP_PINS = {OPAMP: ['inp', 'inn', 'out']};
export const OPAMP_DEFAULTS = {OPAMP: {gain: 1e5, gbw: 1e6, vpos: 12, vneg: -12, ideal: 0}};
export const OPAMP_RANGES = {OPAMP: {gain: [10, 1e9], gbw: [1, 1e12], vpos: [-100, 100], vneg: [-100, 100]}};
export const OPAMP_SWITCHES = {OPAMP: ['ideal']};
// Gain of an op-amp marked ideal: the virtual short holds to a few parts in a billion.
export const IDEAL_GAIN = 1e9;
const STATE_EPS = 1e-9;

/**
 * Open-loop DC gain of an op-amp.
 *
 * @param {object} p properties with defaults applied
 * @returns {number}
 */
export function opampGain(p) {
    return p.ideal === 1 ? IDEAL_GAIN : p.gain;
}

/**
 * Pole angular frequency of an op-amp in rad/s (gain-bandwidth product divided by the DC gain), 0 for an ideal one.
 *
 * @param {object} p properties with defaults applied
 * @returns {number}
 */
export function opampPole(p) {
    return p.ideal === 1 ? 0 : 2 * Math.PI * p.gbw / p.gain;
}

/**
 * Unclamped linear-region output at the present input difference.
 *
 * @param {object} p properties with defaults applied
 * @param {number} vd input difference, non-inverting minus inverting
 * @param {{dt: number, init: boolean, op: Map}|null} tran transient context or null
 * @param {number} vprev output voltage of the previous time step
 * @returns {number}
 */
export function opampLinear(p, vd, tran, vprev) {
    const a = opampGain(p);
    const k = opampLagFactor(p, tran);
    return k === 0 ? a * vd : (vprev + k * a * vd) / (1 + k);
}

/**
 * Backward-Euler lag factor dt * pole of an op-amp in a transient step, 0 when it has no lag (DC, ideal, first point).
 *
 * @param {object} p properties with defaults applied
 * @param {object|null} tran transient context or null
 * @returns {number}
 */
export function opampLagFactor(p, tran) {
    return tran && !tran.init ? tran.dt * opampPole(p) : 0;
}

/**
 * Next state of an op-amp from the solution of the present state.
 *
 * @param {object} p properties with defaults applied
 * @param {number} state 0 linear, 1 saturated high, -1 saturated low
 * @param {number} vd input difference of the solution
 * @param {number} vout output voltage of the solution
 * @param {object|null} tran transient context or null
 * @param {number} vprev output voltage of the previous time step
 * @returns {number} the state to solve next (equal to state when the solution is consistent; a saturated state that is
 *     not consistent gives 0, the caller decides with a stability test whether the other rail is the better guess)
 */
export function opampNextState(p, state, vd, vout, tran, vprev) {
    if (state === 0) {
        if (vout > p.vpos + STATE_EPS) {
            return 1;
        }
        return vout < p.vneg - STATE_EPS ? -1 : 0;
    }
    const lin = opampLinear(p, vd, tran, vprev);
    if ((state === 1 && lin < p.vpos - STATE_EPS) || (state === -1 && lin > p.vneg + STATE_EPS)) {
        return 0;
    }
    return state;
}

/**
 * Whether an op-amp property set is consistent (negative rail below the positive rail).
 *
 * @param {object} p properties with defaults applied
 * @returns {boolean}
 */
export function opampRailsOk(p) {
    return p.vneg < p.vpos;
}
