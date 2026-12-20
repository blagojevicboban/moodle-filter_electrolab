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
 * Junctions: branching points of wires. Splitting a wire where a branch starts, and joining it again when the branch is
 * gone.
 *
 * @module     filter_electrolab/ui/junctions-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {pinPositions, sizeOf, GRID} from './geometry-lazy';
import {pinDirection} from './dcroute-lazy';
import {waypointsOf, setWaypoints, manualPath, tidyPath} from './waypoints-lazy';

// A branch this close to the end of a wire starts at the pin there.
const NEAR_PIN = GRID * 0.75;

const clamp = (v, a, b) => Math.min(Math.max(v, Math.min(a, b)), Math.max(a, b));

/**
 * The point of an orthogonal polyline nearest to a point, moved to the grid along its segment.
 *
 * @param {{x: number, y: number}[]} points polyline
 * @param {{x: number, y: number}} p point
 * @param {number} grid grid step
 * @returns {{x: number, y: number}}
 */
export function nearestOnPath(points, p, grid) {
    let best = points[0];
    let bestDistance = Infinity;
    for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        const horizontal = a.y === b.y;
        const snapped = Math.round((horizontal ? p.x : p.y) / grid) * grid;
        const at = horizontal ? {x: clamp(snapped, a.x, b.x), y: a.y} : {x: a.x, y: clamp(snapped, a.y, b.y)};
        const distance = Math.hypot(at.x - p.x, at.y - p.y);
        if (distance < bestDistance) {
            best = at;
            bestDistance = distance;
        }
    }
    return best;
}

const nodeOf = (circuit, key) => circuit.nodes.find((n) => n.id === key.split(':')[0]);

/**
 * A pin of the circuit with its place and exit direction.
 *
 * @param {object} circuit circuit
 * @param {string} key pin key "node:pin"
 * @returns {{x: number, y: number, dx: number, dy: number}}
 */
function pinAt(circuit, key) {
    const node = nodeOf(circuit, key);
    const p = pinPositions(node).pins[key.split(':')[1]];
    return {x: node.x + p.x, y: node.y + p.y, ...pinDirection(p, sizeOf(node))};
}

/**
 * Share the waypoints of a wire between its two halves.
 *
 * @param {object} circuit circuit
 * @param {object} wire wire about to be split
 * @param {{x: number, y: number}} point place of the split, on the path of the wire
 * @returns {object[][]} waypoints before and after the point, both empty for an automatic wire
 */
function halves(circuit, wire, point) {
    const via = waypointsOf(wire);
    if (!via.length) {
        return [[], []];
    }
    const path = manualPath(pinAt(circuit, wire.from), pinAt(circuit, wire.to), via);
    const within = (v, a, b) => v >= Math.min(a, b) && v <= Math.max(a, b);
    const at = path.findIndex((p, i) => i > 0 && within(point.x, path[i - 1].x, p.x) && within(point.y, path[i - 1].y, p.y));
    const apart = (p) => p.x !== point.x || p.y !== point.y;
    return at < 0 ? [[], []] : [path.slice(1, at).filter(apart), path.slice(at, -1).filter(apart)];
}

/**
 * Find out what one end of a new connection is, without changing the circuit.
 *
 * @param {object} circuit circuit
 * @param {{pin: string}|{wire: string, point: object}} end a pin or a point on a wire
 * @param {boolean} lockable locked wires may be split
 * @returns {{pin: string}|{wire: object, point: object}|null} null when the end cannot be used
 */
function resolve(circuit, end, lockable) {
    if (end.pin) {
        return {pin: end.pin};
    }
    const wire = circuit.wires.find((w) => w.id === end.wire);
    if (!wire) {
        return null;
    }
    const near = [wire.from, wire.to].find((key) => {
        const node = nodeOf(circuit, key);
        const at = pinPositions(node).pins[key.split(':')[1]];
        return Math.hypot(node.x + at.x - end.point.x, node.y + at.y - end.point.y) < NEAR_PIN;
    });
    if (near) {
        return {pin: near};
    }
    return wire.locked && !lockable ? null : {wire, point: end.point};
}

/**
 * Put a junction on a wire.
 *
 * @param {object} circuit circuit, changed in place
 * @param {object} wire wire to split
 * @param {{x: number, y: number}} point place of the junction
 * @param {{nodeId: Function, wireId: Function}} ids makers of free ids
 * @returns {string} pin key of the junction
 */
function split(circuit, wire, point, ids) {
    const id = ids.nodeId();
    const [before, after] = halves(circuit, wire, point);
    circuit.nodes.push({id, type: 'JUNCTION', x: point.x, y: point.y});
    const rest = {id: ids.wireId(), from: id + ':n', to: wire.to};
    if (wire.locked) {
        rest.locked = true;
    }
    wire.to = id + ':n';
    setWaypoints(wire, before);
    setWaypoints(rest, after);
    circuit.wires.push(rest);
    return id + ':n';
}

const joined = (circuit, a, b) => circuit.wires.some((w) => (w.from === a && w.to === b) || (w.from === b && w.to === a));

/**
 * Connect two ends, each a pin or a point on a wire; a wire is split by a junction where the connection meets it.
 *
 * @param {object} circuit circuit, changed in place
 * @param {object} from {pin} or {wire, point}
 * @param {object} to {pin} or {wire, point}
 * @param {{lockable: boolean, nodeId: Function, wireId: Function, waypoints: object[]}} options permission, makers of free
 *     ids and the corners of the new wire from `from` to `to`
 * @returns {boolean} true when the circuit changed
 */
export function connectEnds(circuit, from, to, options) {
    const ends = [resolve(circuit, from, options.lockable), resolve(circuit, to, options.lockable)];
    const [a, b] = ends;
    if (!a || !b || (a.wire && a.wire === b.wire) || (a.pin && (a.pin === b.pin || (b.pin && joined(circuit, a.pin, b.pin))))) {
        return false;
    }
    // A pin that already ends the wire at the other end would only make a loop.
    if ([[a, b], [b, a]].some(([pin, other]) => pin.pin && other.wire && [other.wire.from, other.wire.to].includes(pin.pin))) {
        return false;
    }
    const [p, q] = ends.map((end) => end.pin || split(circuit, end.wire, end.point, options));
    const wire = {id: options.wireId(), from: p, to: q};
    setWaypoints(wire, options.waypoints || []);
    circuit.wires.push(wire);
    return true;
}

/**
 * Waypoints of the single wire that replaces the two wires of a junction; none when both were automatic.
 *
 * @param {object[]} pair the two wires
 * @param {string} key pin key of the junction
 * @param {{x: number, y: number}} point place of the junction
 * @param {object[]} ends pins at the far ends of the two wires
 * @returns {{x: number, y: number}[]}
 */
function mergedWaypoints([first, second], key, point, ends) {
    const one = waypointsOf(first);
    const two = waypointsOf(second);
    if (!one.length && !two.length) {
        return [];
    }
    // The new wire runs from the far end of the first wire, through the junction, to the far end of the second.
    const via = [
        ...(first.to === key ? one : one.reverse()),
        {x: point.x, y: point.y},
        ...(second.from === key ? two : two.reverse()),
    ];
    return tidyPath([ends[0], ...via, ends[1]]).slice(1, -1);
}

/**
 * Clean up junctions that lost a wire: one without wires goes, one at the end of a stub goes with the stub, and one between
 * two wires gives way to a single wire.
 *
 * @param {object} circuit circuit, changed in place
 * @param {string[]} touched ids of the junctions to look at
 * @param {boolean} lockable locked parts may be changed
 */
export function tidyJunctions(circuit, touched, lockable) {
    const queue = [...touched];
    while (queue.length) {
        const id = queue.shift();
        const node = circuit.nodes.find((n) => n.id === id && n.type === 'JUNCTION');
        const key = id + ':n';
        const own = circuit.wires.filter((w) => w.from === key || w.to === key);
        if (!node || own.length > 2 || (!lockable && (node.locked || own.some((w) => w.locked)))) {
            continue;
        }
        const others = own.map((w) => (w.from === key ? w.to : w.from));
        const via = own.length === 2 && others[0] !== others[1] ?
            mergedWaypoints(own, key, node, others.map((other) => pinAt(circuit, other))) : [];
        circuit.nodes = circuit.nodes.filter((n) => n !== node);
        circuit.wires = circuit.wires.filter((w) => !own.includes(w));
        if (own.length === 2 && others[0] !== others[1] && !joined(circuit, others[0], others[1])) {
            const wire = {id: own[0].id, from: others[0], to: others[1]};
            if (own.some((w) => w.locked)) {
                wire.locked = true;
            }
            setWaypoints(wire, via);
            circuit.wires.push(wire);
        } else {
            others.forEach((other) => queue.push(other.split(':')[0]));
        }
    }
}
