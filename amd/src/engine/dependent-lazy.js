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
 * Linear dependent sources for equivalent circuits: voltage controlled voltage source (VCVS), voltage controlled current
 * source (VCCS) and current controlled current source (CCCS). Pins `cp`, `cn` control, `p`, `n` are the output.
 * Mirrored by qtype_electrolab\local\dependent_sources.
 *
 * @module     filter_electrolab/engine/dependent-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

export const DEPENDENT_TYPES = ['VCVS', 'VCCS', 'CCCS'];
const PINS = ['cp', 'cn', 'p', 'n'];
export const DEPENDENT_PINS = {VCVS: PINS, VCCS: PINS, CCCS: PINS};
export const DEPENDENT_DEFAULTS = {VCVS: {gain: 10}, VCCS: {gm: 0.01}, CCCS: {beta: 100}};
export const DEPENDENT_RANGES = {VCVS: {gain: [-1e6, 1e6]}, VCCS: {gm: [-1000, 1000]}, CCCS: {beta: [-1e6, 1e6]}};
// Pins of the branch row: the output of a voltage source, the current sensor of a current controlled source.
export const DEPENDENT_BRANCH_PINS = {VCVS: ['p', 'n'], CCCS: ['cp', 'cn']};

/**
 * Add the controlled part of a dependent source to the MNA matrix; the voltage or sensor branch itself is stamped like
 * any other branch.
 *
 * @param {number[][]} a matrix (real part in AC)
 * @param {Map<string, number>} pinNet net index by pin key
 * @param {object} node circuit node, other types are ignored
 * @param {object} p its properties with defaults applied
 * @param {number} row index of its branch row, for VCVS and CCCS
 */
export function stampDependent(a, pinNet, node, p, row = -1) {
    if (!DEPENDENT_PINS[node.type]) {
        return;
    }
    const [cp, cn, out, ret] = PINS.map((pin) => pinNet.get(node.id + ':' + pin) - 1);
    const add = (r, c, k) => {
        if (r >= 0 && c >= 0) {
            a[r][c] += k;
        }
    };
    if (node.type === 'VCVS') {
        add(row, cp, -p.gain);
        add(row, cn, p.gain);
    } else if (node.type === 'CCCS') {
        add(out, row, p.beta);
        add(ret, row, -p.beta);
    } else {
        add(out, cp, p.gm);
        add(out, cn, -p.gm);
        add(ret, cp, -p.gm);
        add(ret, cn, p.gm);
    }
}

/**
 * Current of the output, from `p` through the source to `n`.
 *
 * @param {object} node dependent source
 * @param {object} p its properties with defaults applied
 * @param {number} control voltage of `cp` against `cn`
 * @param {number} branch current of the branch row, for VCVS and CCCS
 * @returns {number} amperes
 */
export function dependentCurrent(node, p, control, branch) {
    if (node.type === 'VCCS') {
        return p.gm * control;
    }
    return node.type === 'CCCS' ? p.beta * branch : branch;
}
