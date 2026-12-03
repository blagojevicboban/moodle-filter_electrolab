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
 * Geometry of components: size and pin positions.
 *
 * @module     filter_electrolab/ui/geometry
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {TYPES, pinsOf} from '../engine/dc';

export const GRID = 20;

const SIZES = {
    RESISTOR: {w: 80, h: 40},
    SWITCH: {w: 80, h: 40},
    VOLTAGE_SOURCE: {w: 60, h: 40},
    LED: {w: 60, h: 40},
    VOLTMETER: {w: 60, h: 40},
    AMMETER: {w: 60, h: 40},
    GROUND: {w: 40, h: 40},
    NOTE: {w: 120, h: 40},
};

/**
 * Size of a node in pixels.
 *
 * @param {object} node circuit node
 * @returns {{w: number, h: number}}
 */
export function sizeOf(node) {
    return SIZES[node.type] || {w: 40, h: 40};
}

/**
 * Pin positions relative to the node origin.
 *
 * @param {object} node circuit node
 * @returns {{pins: object}} map from pin name to {x, y}
 */
export function pinPositions(node) {
    const result = {pins: {}};
    if (!TYPES.includes(node.type)) {
        return result;
    }
    const {w, h} = sizeOf(node);
    const names = pinsOf(node) || [];
    if (node.type === 'GROUND') {
        result.pins.gnd = {x: w / 2, y: 0};
    } else if (names.length === 2) {
        result.pins[names[0]] = {x: 0, y: h / 2};
        result.pins[names[1]] = {x: w, y: h / 2};
    }
    return result;
}
