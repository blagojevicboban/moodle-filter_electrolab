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
 * Three-terminal voltage regulator (78xx and 79xx): a state model with an output branch from `in` to `out`.
 * Mirrored by qtype_electrolab\local\regulator_model.
 *
 * @module     filter_electrolab/engine/regulator-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

export const REGULATOR_TYPES = ['REGULATOR'];
export const REGULATOR_PINS = {REGULATOR: ['in', 'gnd', 'out']};
export const REGULATOR_DEFAULTS = {REGULATOR: {vout: 5, vdrop: 2, iq: 0.005, ilim: 1.5}};
export const REGULATOR_RANGES = {REGULATOR: {vout: [-30, 30], vdrop: [0, 10], iq: [0, 0.1], ilim: [0.001, 10]}};

export const REGULATOR_MODELS = {
    REGULATOR: {
        '7805': {vout: 5, vdrop: 2, iq: 0.005, ilim: 1.5},
        '7809': {vout: 9, vdrop: 2, iq: 0.005, ilim: 1.5},
        '7812': {vout: 12, vdrop: 2, iq: 0.005, ilim: 1.5},
        '7815': {vout: 15, vdrop: 2, iq: 0.005, ilim: 1.5},
        '7905': {vout: -5, vdrop: 2, iq: 0.005, ilim: 1.5},
    },
};

export const REG_OFF = 0;
export const REG_ON = 1;
export const REG_DROPOUT = 2;
export const REG_LIMIT = 3;
export const REG_NAMES = ['off', 'regulating', 'dropout', 'limit'];

const MIN_VOUT = 1;
const STATE_EPS = 1e-6;

/**
 * Whether the output voltage is far enough from zero to define the polarity.
 *
 * @param {object} p properties with defaults applied
 * @returns {boolean}
 */
export function regulatorOk(p) {
    return Math.abs(p.vout) >= MIN_VOUT;
}

/**
 * Polarity of a regulator: 1 for a positive one, -1 for a negative one.
 *
 * @param {object} p properties with defaults applied
 * @returns {number}
 */
export function regulatorSign(p) {
    return p.vout < 0 ? -1 : 1;
}

/**
 * Next state from the solution of the present state. All voltages and the current are normalised to a positive regulator.
 *
 * @param {object} p properties with defaults applied
 * @param {number} state present state
 * @param {number} vi input voltage against the gnd pin
 * @param {number} vo output voltage against the gnd pin
 * @param {number} io output current
 * @returns {number} the state to solve next, equal to state when the solution is consistent
 */
export function regulatorNextState(p, state, vi, vo, io) {
    const target = Math.abs(p.vout);
    const room = vi - p.vdrop;
    const follow = room < target - STATE_EPS ? REG_DROPOUT : REG_ON;
    if (state === REG_OFF) {
        return room > vo + STATE_EPS && room > STATE_EPS ? follow : REG_OFF;
    }
    if (room < -STATE_EPS) {
        return REG_OFF;
    }
    if (state === REG_LIMIT) {
        return vo > Math.min(target, room) + STATE_EPS ? follow : REG_LIMIT;
    }
    if (io > p.ilim + STATE_EPS) {
        return REG_LIMIT;
    }
    if (io < -STATE_EPS) {
        return REG_OFF;
    }
    if (state === REG_ON) {
        return target > room + STATE_EPS ? REG_DROPOUT : REG_ON;
    }
    return room > target + STATE_EPS ? REG_ON : REG_DROPOUT;
}
