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
 * @module     filter_electrolab/ui/junctions
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {pinPositions, GRID} from './geometry';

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
    circuit.nodes.push({id, type: 'JUNCTION', x: point.x, y: point.y});
    const rest = {id: ids.wireId(), from: id + ':n', to: wire.to};
    if (wire.locked) {
        rest.locked = true;
    }
    wire.to = id + ':n';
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
 * @param {{lockable: boolean, nodeId: Function, wireId: Function}} options permission and makers of free ids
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
    circuit.wires.push({id: options.wireId(), from: p, to: q});
    return true;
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
        circuit.nodes = circuit.nodes.filter((n) => n !== node);
        circuit.wires = circuit.wires.filter((w) => !own.includes(w));
        if (own.length === 2 && others[0] !== others[1] && !joined(circuit, others[0], others[1])) {
            const wire = {id: own[0].id, from: others[0], to: others[1]};
            if (own.some((w) => w.locked)) {
                wire.locked = true;
            }
            circuit.wires.push(wire);
        } else {
            others.forEach((other) => queue.push(other.split(':')[0]));
        }
    }
}
