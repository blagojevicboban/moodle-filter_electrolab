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
 * Geometry of components: size, pin positions, mirroring and rotation.
 *
 * @module     filter_electrolab/ui/geometry-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {TYPES, pinsOf} from '../engine/dc';

export const GRID = 20;

const SIZES = {
    RESISTOR: {w: 80, h: 40},
    SWITCH: {w: 80, h: 40},
    VOLTAGE_SOURCE: {w: 60, h: 40},
    BATTERY: {w: 60, h: 40},
    VCVS: {w: 80, h: 80},
    VCCS: {w: 80, h: 80},
    CCCS: {w: 80, h: 80},
    LED: {w: 60, h: 40},
    VOLTMETER: {w: 60, h: 40},
    AMMETER: {w: 60, h: 40},
    OHMMETER: {w: 60, h: 40},
    CURRENT_SOURCE: {w: 60, h: 40},
    POTENTIOMETER: {w: 80, h: 40},
    SWITCH_SPDT: {w: 80, h: 60},
    LAMP: {w: 60, h: 40},
    FUSE: {w: 80, h: 40},
    WATTMETER: {w: 60, h: 60},
    DIODE: {w: 80, h: 40},
    SCHOTTKY: {w: 80, h: 40},
    ZENER: {w: 80, h: 40},
    NPN: {w: 60, h: 80},
    PNP: {w: 60, h: 80},
    NMOS: {w: 60, h: 80},
    NJFET: {w: 60, h: 80},
    PJFET: {w: 60, h: 80},
    SCR: {w: 80, h: 60},
    TRIAC: {w: 80, h: 60},
    DIAC: {w: 80, h: 40},
    LDR: {w: 80, h: 40},
    PHOTODIODE: {w: 80, h: 40},
    PHOTOTRANSISTOR: {w: 60, h: 80},
    OPTOCOUPLER: {w: 80, h: 80},
    LOGIC_GATE: {w: 80, h: 60},
    LCR_METER: {w: 60, h: 40},
    FREQ_COUNTER: {w: 60, h: 40},
    PMOS: {w: 60, h: 80},
    CAPACITOR: {w: 80, h: 40},
    INDUCTOR: {w: 80, h: 40},
    WAVE_SOURCE: {w: 60, h: 40},
    SWITCH_TIMED: {w: 80, h: 40},
    TRANSFORMER: {w: 80, h: 80},
    AUTOTRANSFORMER: {w: 80, h: 80},
    OPAMP: {w: 80, h: 80},
    REGULATOR: {w: 80, h: 60},
    THREE_PHASE_SOURCE: {w: 80, h: 80},
    THREE_PHASE_LOAD: {w: 80, h: 80},
    GROUND: {w: 40, h: 40},
    // A junction is a point: its origin is its pin.
    JUNCTION: {w: 0, h: 0},
    NOTE: {w: 120, h: 40},
};

// Parts with more than two pins: pin positions relative to the node origin.
const PIN_POSITIONS = {
    JUNCTION: {n: {x: 0, y: 0}},
    POTENTIOMETER: {a: {x: 0, y: 20}, b: {x: 80, y: 20}, w: {x: 40, y: 0}},
    SWITCH_SPDT: {c: {x: 0, y: 30}, a: {x: 80, y: 10}, b: {x: 80, y: 50}},
    WATTMETER: {ip: {x: 0, y: 30}, 'in': {x: 60, y: 30}, vp: {x: 18, y: 60}, vn: {x: 42, y: 60}},
    TRANSFORMER: {p1: {x: 0, y: 20}, p2: {x: 0, y: 60}, s1: {x: 80, y: 20}, s2: {x: 80, y: 60}},
    AUTOTRANSFORMER: {a: {x: 0, y: 20}, b: {x: 0, y: 60}, tap: {x: 80, y: 40}},
    VCVS: {cp: {x: 0, y: 20}, cn: {x: 0, y: 60}, p: {x: 80, y: 20}, n: {x: 80, y: 60}},
    VCCS: {cp: {x: 0, y: 20}, cn: {x: 0, y: 60}, p: {x: 80, y: 20}, n: {x: 80, y: 60}},
    CCCS: {cp: {x: 0, y: 20}, cn: {x: 0, y: 60}, p: {x: 80, y: 20}, n: {x: 80, y: 60}},
    // The source has its lines on the right, the load on the left; both have the neutral at the bottom.
    THREE_PHASE_SOURCE: {a: {x: 80, y: 20}, b: {x: 80, y: 40}, c: {x: 80, y: 60}, n: {x: 40, y: 80}},
    THREE_PHASE_LOAD: {a: {x: 0, y: 20}, b: {x: 0, y: 40}, c: {x: 0, y: 60}, n: {x: 40, y: 80}},
    // Inverting input on top, non-inverting input below, output at the tip.
    OPAMP: {inn: {x: 0, y: 20}, inp: {x: 0, y: 60}, out: {x: 80, y: 40}},
    REGULATOR: {'in': {x: 0, y: 20}, out: {x: 80, y: 20}, gnd: {x: 40, y: 60}},
    NPN: {b: {x: 0, y: 40}, c: {x: 40, y: 0}, e: {x: 40, y: 80}},
    PNP: {b: {x: 0, y: 40}, c: {x: 40, y: 0}, e: {x: 40, y: 80}},
    NMOS: {g: {x: 0, y: 40}, d: {x: 40, y: 0}, s: {x: 40, y: 80}},
    PMOS: {g: {x: 0, y: 40}, d: {x: 40, y: 0}, s: {x: 40, y: 80}},
    NJFET: {g: {x: 0, y: 40}, d: {x: 40, y: 0}, s: {x: 40, y: 80}},
    PJFET: {g: {x: 0, y: 40}, d: {x: 40, y: 0}, s: {x: 40, y: 80}},
    PHOTOTRANSISTOR: {c: {x: 40, y: 0}, e: {x: 40, y: 80}},
    OPTOCOUPLER: {a: {x: 0, y: 20}, k: {x: 0, y: 60}, c: {x: 80, y: 20}, e: {x: 80, y: 60}},
    LOGIC_GATE: {a: {x: 0, y: 20}, b: {x: 0, y: 40}, y: {x: 80, y: 30}},
    // Main terminals on the sides, gate below.
    SCR: {a: {x: 0, y: 20}, k: {x: 80, y: 20}, g: {x: 60, y: 60}},
    TRIAC: {mt2: {x: 0, y: 20}, mt1: {x: 80, y: 20}, g: {x: 60, y: 60}},
};

export const ROTATIONS = [0, 90, 180, 270];

/**
 * Clockwise rotation of a node in degrees. A note never turns; anything but 90, 180 and 270 counts as 0.
 *
 * @param {object} node circuit node
 * @returns {number}
 */
export function rotationOf(node) {
    return !['JUNCTION', 'NOTE'].includes(node.type) && ROTATIONS.includes(node.rot) ? node.rot : 0;
}

/**
 * Is the symbol of a node mirrored? The mirroring is left to right and comes before the rotation.
 *
 * @param {object} node circuit node
 * @returns {boolean}
 */
export function flippedOf(node) {
    return !['JUNCTION', 'NOTE'].includes(node.type) && node.flip === true;
}

/**
 * Size of a node as it is drawn without rotation.
 *
 * @param {object} node circuit node
 * @returns {{w: number, h: number}}
 */
export function baseSizeOf(node) {
    return SIZES[node.type] || {w: 40, h: 40};
}

/**
 * Size of a node in pixels, as it stands in the drawing.
 *
 * @param {object} node circuit node
 * @returns {{w: number, h: number}}
 */
export function sizeOf(node) {
    const {w, h} = baseSizeOf(node);
    return rotationOf(node) % 180 ? {w: h, h: w} : {w, h};
}

/**
 * A point of the unrotated symbol after the rotation of the node only.
 *
 * @param {object} node circuit node
 * @param {{x: number, y: number}} p point
 * @returns {{x: number, y: number}}
 */
function turnPoint(node, p) {
    const {w, h} = baseSizeOf(node);
    switch (rotationOf(node)) {
        case 90:
            return {x: h - p.y, y: p.x};
        case 180:
            return {x: w - p.x, y: h - p.y};
        case 270:
            return {x: p.y, y: w - p.x};
        default:
            return {x: p.x, y: p.y};
    }
}

/**
 * A point of the symbol as it is defined, after the mirroring and rotation of the node, relative to the node origin.
 *
 * @param {object} node circuit node
 * @param {{x: number, y: number}} p point
 * @returns {{x: number, y: number}}
 */
export function placePoint(node, p) {
    return turnPoint(node, flippedOf(node) ? {x: baseSizeOf(node).w - p.x, y: p.y} : p);
}

/**
 * SVG transform that mirrors and turns the symbol of a node into place.
 *
 * @param {object} node circuit node
 * @returns {string} empty for a symbol that stands as it is defined
 */
export function symbolTransform(node) {
    const parts = [];
    const rot = rotationOf(node);
    if (rot) {
        const shift = turnPoint(node, {x: 0, y: 0});
        parts.push(`translate(${shift.x},${shift.y}) rotate(${rot})`);
    }
    if (flippedOf(node)) {
        parts.push(`translate(${baseSizeOf(node).w},0) scale(-1,1)`);
    }
    return parts.join(' ');
}

/**
 * Turn a node by quarter turns around its middle. The origin moves by whole grid steps, so that pins stay on the grid and
 * four turns in one direction, or a turn and the turn back, restore the position.
 *
 * @param {object} node circuit node, changed in place
 * @param {number} turns quarter turns, positive is clockwise
 */
export function rotateNode(node, turns) {
    if (['JUNCTION', 'NOTE'].includes(node.type)) {
        return;
    }
    const before = sizeOf(node);
    const rot = ((rotationOf(node) + turns * 90) % 360 + 360) % 360;
    if (rot) {
        node.rot = rot;
    } else {
        delete node.rot;
    }
    const after = sizeOf(node);
    // Truncation towards zero is symmetric; adding 0 turns -0 into 0.
    node.x += Math.trunc((before.w - after.w) / 2 / GRID) * GRID + 0;
    node.y += Math.trunc((before.h - after.h) / 2 / GRID) * GRID + 0;
}

/**
 * Mirror a node left to right as it stands in the drawing. The body keeps its place. A turned symbol is mirrored by
 * mirroring it before the opposite turn, so that doing it twice restores the node.
 *
 * @param {object} node circuit node, changed in place
 */
export function flipNode(node) {
    if (['JUNCTION', 'NOTE'].includes(node.type)) {
        return;
    }
    const rot = (360 - rotationOf(node)) % 360;
    if (rot) {
        node.rot = rot;
    } else {
        delete node.rot;
    }
    if (flippedOf(node)) {
        delete node.flip;
    } else {
        node.flip = true;
    }
}

/**
 * Pin positions relative to the node origin, with mirroring and rotation applied.
 *
 * @param {object} node circuit node
 * @returns {{pins: object}} map from pin name to {x, y}
 */
export function pinPositions(node) {
    const result = {pins: {}};
    if (!TYPES.includes(node.type)) {
        return result;
    }
    const {w, h} = baseSizeOf(node);
    const names = pinsOf(node) || [];
    if (PIN_POSITIONS[node.type]) {
        result.pins = Object.assign({}, PIN_POSITIONS[node.type]);
    } else if (node.type === 'GROUND') {
        result.pins.gnd = {x: w / 2, y: 0};
    } else if (names.length === 2) {
        result.pins[names[0]] = {x: 0, y: h / 2};
        result.pins[names[1]] = {x: w, y: h / 2};
    }
    Object.keys(result.pins).forEach((name) => {
        result.pins[name] = placePoint(node, result.pins[name]);
    });
    return result;
}
