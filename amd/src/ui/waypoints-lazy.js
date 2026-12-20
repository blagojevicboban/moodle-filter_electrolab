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
 * Hand-shaped wires. A wire may carry `waypoints`, the corners chosen by the person who drew it; it then follows them
 * with horizontal and vertical segments instead of the automatic route. Waypoints only change the drawing.
 *
 * @module     filter_electrolab/ui/waypoints-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

const STUB = 20;
const MAX_POINTS = 100;
const MAX_COORDINATE = 100000;

const valid = (p) => !!p && [p.x, p.y].every((v) => Number.isFinite(v) && Math.abs(v) <= MAX_COORDINATE);

/**
 * The usable waypoints of a wire.
 *
 * @param {object} wire circuit wire
 * @returns {{x: number, y: number}[]} copies, empty for an automatic wire
 */
export function waypointsOf(wire) {
    const list = Array.isArray(wire.waypoints) ? wire.waypoints : [];
    return list.slice(0, MAX_POINTS).filter(valid).map((p) => ({x: p.x, y: p.y}));
}

/**
 * Store waypoints on a wire; an empty list returns the wire to the automatic route.
 *
 * @param {object} wire circuit wire, changed in place
 * @param {{x: number, y: number}[]} points corners from the `from` end to the `to` end
 */
export function setWaypoints(wire, points) {
    if (points.length) {
        wire.waypoints = points.slice(0, MAX_POINTS).map((p) => ({x: p.x, y: p.y}));
    } else {
        delete wire.waypoints;
    }
}

/**
 * Remove repeated points and points in the middle of or at the tip of a straight run.
 *
 * @param {{x: number, y: number}[]} points orthogonal polyline
 * @returns {{x: number, y: number}[]}
 */
export function tidyPath(points) {
    const out = [];
    points.forEach((p) => {
        for (;;) {
            const last = out[out.length - 1];
            const prev = out[out.length - 2];
            if (last && last.x === p.x && last.y === p.y) {
                out.pop();
            } else if (prev && ((prev.x === last.x && last.x === p.x) || (prev.y === last.y && last.y === p.y))) {
                out.pop();
            } else {
                break;
            }
        }
        out.push({x: p.x, y: p.y});
    });
    return out;
}

/**
 * The way from a pin to the first waypoint: straight on when the point lies ahead of the pin, otherwise out through a
 * short stub and then sideways.
 *
 * @param {{x: number, y: number, dx: number, dy: number}} pin pin with its exit direction
 * @param {{x: number, y: number}} to waypoint
 * @returns {{x: number, y: number}[]} points from the pin up to, but without, the waypoint
 */
function leave(pin, to) {
    const horizontal = pin.dx !== 0;
    const start = {x: pin.x, y: pin.y};
    if (!pin.dx && !pin.dy) {
        return [start, {x: to.x, y: pin.y}];
    }
    if ((to.x - pin.x) * pin.dx + (to.y - pin.y) * pin.dy > 0) {
        return [start, horizontal ? {x: to.x, y: pin.y} : {x: pin.x, y: to.y}];
    }
    const stub = {x: pin.x + pin.dx * STUB, y: pin.y + pin.dy * STUB};
    return [start, stub, horizontal ? {x: stub.x, y: to.y} : {x: to.x, y: stub.y}];
}

/**
 * The orthogonal path of a hand-shaped wire. Two waypoints that share no coordinate get a corner between them that
 * continues the direction of travel.
 *
 * @param {{x: number, y: number, dx: number, dy: number}} a first pin, absolute, with its exit direction
 * @param {{x: number, y: number, dx: number, dy: number}} b second pin
 * @param {{x: number, y: number}[]} via at least one waypoint
 * @returns {{x: number, y: number}[]} corner points from pin to pin
 */
export function manualPath(a, b, via) {
    const path = [...leave(a, via[0]), via[0]];
    for (let i = 1; i < via.length; i++) {
        const prev = path[path.length - 2];
        const last = path[path.length - 1];
        const next = via[i];
        if (last.x !== next.x && last.y !== next.y) {
            const horizontal = prev.y === last.y && prev.x !== last.x;
            path.push(horizontal ? {x: next.x, y: last.y} : {x: last.x, y: next.y});
        }
        path.push(next);
    }
    path.push(...leave(b, via[via.length - 1]).reverse());
    return tidyPath(path);
}

/**
 * Move one segment of a path sideways: a horizontal one up or down, a vertical one left or right. A segment that ends at
 * a pin leaves a short piece behind, so that both pins stay where they are.
 *
 * @param {{x: number, y: number}[]} points path from pin to pin
 * @param {number} index segment between points[index] and points[index + 1]
 * @param {number} value new y of a horizontal segment, new x of a vertical one
 * @returns {{x: number, y: number}[]} waypoints of the new path
 */
export function moveSegment(points, index, value) {
    const pts = points.map((p) => ({x: p.x, y: p.y}));
    const a = pts[index];
    const b = pts[index + 1];
    const axis = a.y === b.y ? 'y' : 'x';
    if (a[axis] === value) {
        return tidyPath(pts).slice(1, -1);
    }
    const length = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
    const short = Math.min(STUB, Math.round(length / 4));
    const along = (from, to) => ({
        x: from.x + Math.sign(to.x - from.x) * short,
        y: from.y + Math.sign(to.y - from.y) * short,
    });
    const moved = [{...a}, {...b}];
    const head = pts.slice(0, index);
    const tail = pts.slice(index + 2);
    if (index === 0) {
        moved[0] = along(a, b);
        head.push(a, {...moved[0]});
    }
    if (index === points.length - 2) {
        moved[1] = along(b, a);
        tail.unshift({...moved[1]}, b);
    }
    moved.forEach((p) => {
        p[axis] = value;
    });
    return tidyPath([...head, ...moved, ...tail]).slice(1, -1);
}
