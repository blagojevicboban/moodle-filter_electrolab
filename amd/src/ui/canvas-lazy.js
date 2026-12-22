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
 * SVG drawing area: draws a circuit with voltage colours, zoom and pan, drags components, draws wires between pins
 * and reports what the user did through callbacks. It never changes the circuit itself.
 *
 * @module     filter_electrolab/ui/canvas-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {sizeOf, baseSizeOf, pinPositions, rotationOf, symbolTransform, placePoint, GRID} from './geometry-lazy';
import {routeAll, junctionDots, pinDirection, dcNets} from './dcroute-lazy';
import {nearestOnPath} from './junctions-lazy';
import {waypointsOf, moveSegment, tidyPath} from './waypoints-lazy';
import {TYPES, propsOf} from '../engine/dc';
import {SEMI_TYPES} from '../engine/semi';
import {THY_TYPES} from '../engine/thyristor-lazy';
import {LOGIC_KINDS, LOGIC_FAMILIES} from '../engine/logic-lazy';
import {OPTO_TYPES, LED_MODELS, ldrResistance} from '../engine/opto-lazy';
import {resistanceAt, inductanceOf} from '../engine/parts-lazy';
import {
    drawSemiSymbol, drawReactiveSymbol, drawOpampSymbol, drawRegulatorSymbol, drawThyristorSymbol, drawOptoSymbol,
    drawGateSymbol, formatSI,
} from './symbols-lazy';
import {instrumentReading, meterAccuracy, errorText} from './instruments-lazy';
import {t} from './strings-lazy';

const NS = 'http://www.w3.org/2000/svg';
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 3;
// Clickable switches; the timed switch follows its schedule instead.
const SWITCHES = ['SWITCH', 'SWITCH_SPDT'];

/**
 * Format a resistance value in ohms with a compact unit.
 *
 * @param {number} r ohms
 * @returns {string}
 */
function formatOhms(r) {
    if (r >= 1e6) {
        return Number((r / 1e6).toFixed(2)) + ' M\u03a9';
    }
    if (r >= 1e3) {
        return Number((r / 1e3).toFixed(2)) + ' k\u03a9';
    }
    return Number(r.toFixed(1)) + ' \u03a9';
}

/**
 * Format a current in A or mA.
 *
 * @param {number} a amperes
 * @returns {string}
 */
function formatAmps(a) {
    if (Math.abs(a) < 0.0001 && Math.abs(a) >= 1e-7) {
        return Number((a * 1e6).toFixed(1)) + ' µA';
    }
    if (Math.abs(a) < 1 && Math.abs(a) >= 0.0001) {
        return Number((a * 1000).toFixed(1)) + ' mA';
    }
    return Number(a.toFixed(2)) + ' A';
}

/**
 * Format a power in W or mW.
 *
 * @param {number} w watts
 * @returns {string}
 */
function formatWatts(w) {
    if (Math.abs(w) < 1 && Math.abs(w) >= 0.0001) {
        return Number((w * 1000).toFixed(1)) + ' mW';
    }
    return Number(w.toFixed(2)) + ' W';
}

/**
 * Format a voltage in V.
 *
 * @param {number} v volts
 * @returns {string}
 */
function formatVolts(v) {
    return Number(v.toFixed(2)) + ' V';
}

/**
 * Create an SVG element.
 *
 * @param {string} name tag name
 * @param {object} [attrs] attributes
 * @param {Element} [parent] parent to append to
 * @returns {Element}
 */
function svgEl(name, attrs = {}, parent = null) {
    const node = document.createElementNS(NS, name);
    Object.keys(attrs).forEach((key) => node.setAttribute(key, String(attrs[key])));
    if (parent) {
        parent.appendChild(node);
    }
    return node;
}

/**
 * CSS class of a wire: short circuit, above ground potential, or at ground.
 *
 * @param {object} wire wire object
 * @param {object|null} result solver result
 * @returns {string}
 */
function wireClass(wire, result) {
    if (result && result.status === 'short_circuit') {
        return 'dc-short';
    }
    const pv = result && result.status === 'ok' ? result.pinVoltages[wire.from] : null;
    return pv !== null && Math.abs(pv) > 0.05 ? 'dc-hot' : 'dc-gnd';
}

/**
 * Tooltip value for a wire.
 *
 * @param {object} wire wire object
 * @param {object|null} result solver result
 * @returns {string}
 */
function wireShownValue(wire, result) {
    if (result && result.status === 'ok' && result.pinVoltages[wire.from] !== undefined) {
        return formatVolts(result.pinVoltages[wire.from]);
    }
    return '';
}

// Movement in circuit units after which a press on a wire starts a branch.
const BRANCH_DISTANCE = 8;
// Two presses on a wire within this many milliseconds are a double click.
const DOUBLE_CLICK = 400;
// Segments shorter than this get no handle; dragged segments move in these steps.
const HANDLE_LENGTH = 30;
const SHAPE_STEP = 10;

const pointsOf = (path) => path.getAttribute('d').slice(1).split(' L').map((pair) => {
    const [x, y] = pair.split(',').map(Number);
    return {x, y};
});

export class Canvas {
    /**
     * @param {Element} host element that will contain the svg
     * @param {object} options editable flag and callbacks onToggle, onMove, onConnect, onSelect, onDelete, onNudge, onRotate,
     *     onFlip, onBranch, onShape
     */
    constructor(host, options) {
        this.host = host;
        this.options = options;
        this.view = {x: 20, y: 20, k: 1};
        this.drag = null;
        this.circuit = null;
        // A wire being drawn click by click: its first pin and the corners so far.
        this.pen = null;
        this.pressed = null;
        this.svg = svgEl('svg', {'class': 'electrolab-svg', 'role': 'group', 'aria-label': t('canvas_label')});
        this.layer = svgEl('g', {'class': 'electrolab-view'}, this.svg);
        host.appendChild(this.svg);
        this.hint = document.createElement('p');
        this.hint.className = 'electrolab-pen-hint';
        this.hint.setAttribute('role', 'status');
        this.hint.hidden = true;
        host.appendChild(this.hint);
        this.svg.addEventListener('pointerdown', (e) => this.down(e));
        this.svg.addEventListener('pointermove', (e) => this.move(e));
        this.svg.addEventListener('pointerup', (e) => this.up(e));
        this.svg.addEventListener('pointercancel', () => this.cancel());
        this.svg.addEventListener('wheel', (e) => {
            e.preventDefault();
            const p = this.localPoint(e);
            this.zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, p.x, p.y);
        }, {passive: false});
        this.svg.addEventListener('contextmenu', (e) => this.contextMenu(e));
        host.addEventListener('keydown', (e) => this.key(e));
        this.applyView();
    }

    /**
     * May the person at the drawing reshape this wire?
     *
     * @param {object} wire circuit wire
     * @returns {boolean}
     */
    canShape(wire) {
        return !!this.options.editable && (!wire.locked || this.options.lockable === true);
    }

    /**
     * Apply the pan and zoom to the drawing layer.
     */
    applyView() {
        const {x, y, k} = this.view;
        this.layer.setAttribute('transform', `translate(${x},${y}) scale(${k})`);
    }

    /**
     * Pointer position inside the svg, in screen pixels.
     *
     * @param {PointerEvent} e event
     * @returns {{x: number, y: number}}
     */
    localPoint(e) {
        const rect = this.svg.getBoundingClientRect();
        return {x: e.clientX - rect.left, y: e.clientY - rect.top};
    }

    /**
     * Pointer position in circuit coordinates.
     *
     * @param {PointerEvent} e event
     * @returns {{x: number, y: number}}
     */
    modelPoint(e) {
        const p = this.localPoint(e);
        return {x: (p.x - this.view.x) / this.view.k, y: (p.y - this.view.y) / this.view.k};
    }

    /**
     * Zoom around a screen point.
     *
     * @param {number} factor multiplier
     * @param {number} [cx] centre x in screen pixels (default: middle)
     * @param {number} [cy] centre y in screen pixels (default: middle)
     */
    zoom(factor, cx, cy) {
        const rect = this.svg.getBoundingClientRect();
        const px = cx === undefined ? rect.width / 2 : cx;
        const py = cy === undefined ? rect.height / 2 : cy;
        const k = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, this.view.k * factor));
        const ratio = k / this.view.k;
        this.view.x = px - (px - this.view.x) * ratio;
        this.view.y = py - (py - this.view.y) * ratio;
        this.view.k = k;
        this.applyView();
    }

    /**
     * Fit the whole circuit into the visible area.
     */
    fit() {
        if (!this.circuit || !this.circuit.nodes.length) {
            return;
        }
        let x1 = Infinity;
        let y1 = Infinity;
        let x2 = -Infinity;
        let y2 = -Infinity;
        this.circuit.nodes.forEach((n) => {
            const {w, h} = sizeOf(n);
            x1 = Math.min(x1, n.x);
            y1 = Math.min(y1, n.y - 16);
            x2 = Math.max(x2, n.x + w + (rotationOf(n) % 180 ? 48 : 0));
            y2 = Math.max(y2, n.y + h);
        });
        this.circuit.wires.forEach((wire) => waypointsOf(wire).forEach((p) => {
            x1 = Math.min(x1, p.x);
            y1 = Math.min(y1, p.y);
            x2 = Math.max(x2, p.x);
            y2 = Math.max(y2, p.y);
        }));
        const rect = this.svg.getBoundingClientRect();
        if (!rect.width || !rect.height) {
            this.fitWhenVisible();
            return;
        }
        const pad = 24;
        const fitW = (rect.width - 2 * pad) / (x2 - x1);
        const fitH = (rect.height - 2 * pad) / (y2 - y1);
        const k = Math.min(1.5, Math.max(MIN_ZOOM, Math.min(fitW, fitH)));
        this.view = {k, x: pad - x1 * k + (rect.width - 2 * pad - (x2 - x1) * k) / 2, y: pad - y1 * k};
        this.applyView();
    }

    /**
     * Fit later: a drawing that is built while hidden (a collapsed panel or section) has no size to fit into yet.
     */
    fitWhenVisible() {
        if (this.resizeWatch || typeof ResizeObserver === 'undefined') {
            return;
        }
        this.resizeWatch = new ResizeObserver(() => {
            const rect = this.svg.getBoundingClientRect();
            if (rect.width && rect.height) {
                this.resizeWatch.disconnect();
                this.resizeWatch = null;
                this.fit();
            }
        });
        this.resizeWatch.observe(this.svg);
    }

    /**
     * Pixel position of a pin of a node, in circuit coordinates.
     *
     * @param {object} node circuit node
     * @param {string} pin pin name
     * @returns {{x: number, y: number}}
     */
    pinPoint(node, pin) {
        const p = pinPositions(node).pins[pin];
        return {x: node.x + p.x, y: node.y + p.y};
    }

    /**
     * Draw the circuit.
     *
     * @param {object} circuit circuit with positions
     * @param {{type: string, id: string}|null} selection selected node or wire
     * @param {object|null} [result] solver result
     */
    render(circuit, selection, result = null) {
        this.circuit = circuit;
        this.result = result;
        while (this.layer.firstChild) {
            this.layer.removeChild(this.layer.firstChild);
        }
        const byId = new Map(circuit.nodes.map((n) => [n.id, n]));
        const wires = svgEl('g', {'class': 'electrolab-wires'}, this.layer);
        const nets = dcNets(circuit.wires);
        const solid = circuit.nodes.filter((n) => !['JUNCTION', 'NOTE'].includes(n.type));
        const obstacles = solid.map((n) => {
            const {w, h} = sizeOf(n);
            // The texts of an upright part stand beside it, those of a lying part above and below it.
            const text = n.type === 'GROUND' || rotationOf(n) % 180 ? 0 : 16;
            return {id: n.id, x1: n.x, y1: n.y - text, x2: n.x + w, y2: n.y + h + text};
        });
        const end = (key) => {
            const [id, pin] = key.split(':');
            const node = byId.get(id);
            return {...this.pinPoint(node, pin), ...pinDirection(pinPositions(node).pins[pin], sizeOf(node))};
        };
        const routed = routeAll(circuit.wires.map((wire) => ({a: end(wire.from), b: end(wire.to), net: nets.get(wire.from),
            via: waypointsOf(wire)})), obstacles);
        let shaped = null;
        const classOfNet = new Map();
        circuit.wires.forEach((wire, i) => {
            const [fromId] = wire.from.split(':');
            const [toId] = wire.to.split(':');
            const from = byId.get(fromId);
            const to = byId.get(toId);
            const d = routed.paths[i];
            const selected = selection && selection.type === 'wire' && selection.id === wire.id;
            const state = wireClass(wire, result);
            if (selected && this.canShape(wire)) {
                shaped = {id: wire.id, path: null};
            }
            classOfNet.set(nets.get(wire.from), state);
            const cls = 'electrolab-wire ' + state;
            svgEl('path', {'d': routed.drawn[i], 'class': cls + (selected ? ' selected' : '') + (wire.locked ? ' locked' : ''),
                'aria-hidden': 'true'}, wires);
            const hit = svgEl('path', {'d': d, 'class': 'electrolab-wire-hit', 'data-wire': wire.id}, wires);
            const title = svgEl('title', {}, hit);
            title.textContent = t('wire_aria', {from: from.label || from.id, to: to.label || to.id,
                value: wireShownValue(wire, result)});
            if (shaped && shaped.id === wire.id) {
                shaped.path = hit;
            }
        });
        junctionDots(routed.segments).forEach((p) => {
            svgEl('circle', {'cx': p.x, 'cy': p.y, 'r': 3.5, 'class': 'electrolab-dot ' + classOfNet.get(p.net),
                'aria-hidden': 'true'}, wires);
        });
        circuit.nodes.forEach((node) => this.drawNode(node, selection));
        if (shaped) {
            this.drawHandles(shaped.id, pointsOf(shaped.path));
        }
        this.temp = svgEl('path', {'class': 'electrolab-temp-wire', 'd': ''}, this.layer);
        if (this.pen) {
            const [id, pin] = this.pen.from.split(':');
            if (byId.has(id) && pinPositions(byId.get(id)).pins[pin]) {
                this.drawPen(this.pen.points[this.pen.points.length - 1]);
            } else {
                this.stopPen();
            }
        }
    }

    /**
     * Handles on the segments of the selected wire; dragging one shapes the wire by hand.
     *
     * @param {string} id wire id
     * @param {{x: number, y: number}[]} points drawn path of the wire
     */
    drawHandles(id, points) {
        points.slice(1).forEach((b, i) => {
            const a = points[i];
            if (Math.abs(b.x - a.x) + Math.abs(b.y - a.y) < HANDLE_LENGTH) {
                return;
            }
            svgEl('rect', {'x': (a.x + b.x) / 2 - 5, 'y': (a.y + b.y) / 2 - 5, 'width': 10, 'height': 10, 'rx': 2,
                'class': 'electrolab-wire-handle ' + (a.y === b.y ? 'horizontal' : 'vertical'), 'data-handle': i,
                'data-shape': id, 'aria-hidden': 'true'}, this.layer);
        });
    }

    /**
     * Draw the wire that is being drawn click by click, up to the pointer.
     *
     * @param {{x: number, y: number}} [pointer] pointer in circuit coordinates
     */
    drawPen(pointer) {
        const [id, pin] = this.pen.from.split(':');
        const start = this.pinPoint(this.circuit.nodes.find((n) => n.id === id), pin);
        const corners = [start];
        [...this.pen.points, ...(pointer ? [pointer] : [])].forEach((p) => {
            const last = corners[corners.length - 1];
            corners.push({x: p.x, y: last.y}, p);
        });
        this.temp.setAttribute('d', 'M' + corners.map((p) => `${p.x},${p.y}`).join(' L'));
    }

    /**
     * Start drawing a wire click by click.
     *
     * @param {string} from pin key "node:pin"
     */
    startPen(from) {
        this.pen = {from, points: []};
        this.hint.textContent = t('wire_pen_hint');
        this.hint.hidden = false;
        this.host.focus({preventScroll: true});
    }

    /**
     * Stop drawing a wire click by click.
     */
    stopPen() {
        this.pen = null;
        this.hint.hidden = true;
        if (this.temp) {
            this.temp.setAttribute('d', '');
        }
    }

    /**
     * A press while drawing click by click: a pin or a wire ends the new wire, anything else adds a corner.
     *
     * @param {PointerEvent} e event
     */
    penDown(e) {
        const {from, points} = this.pen;
        const target = this.dropTarget(e);
        if (target) {
            this.stopPen();
            if (target.pin && target.pin !== from) {
                this.options.onConnect(from, target.pin, points);
            } else if (target.wire) {
                this.options.onBranch({pin: from}, target, points);
            }
            return;
        }
        const p = this.modelPoint(e);
        points.push({x: Math.round(p.x / GRID) * GRID, y: Math.round(p.y / GRID) * GRID});
        // The hint covers the top of the drawing; a first corner shows that it was understood.
        this.hint.hidden = true;
        this.drawPen();
    }

    /**
     * Draw one component with its pins.
     *
     * @param {object} node circuit node
     * @param {object|null} selection current selection
     */
    drawNode(node, selection) {
        const pins = pinPositions(node).pins;
        const selected = selection && selection.type === 'node' && selection.id === node.id;
        const g = svgEl('g', {
            'class': `electrolab-node type-${node.type}` + (selected ? ' selected' : '') + (node.locked ? ' locked' : '') +
                (node.fault && this.options.lockable === true ? ' has-fault' : ''),
            'data-node': node.id, 'transform': `translate(${node.x},${node.y})`,
        }, this.layer);
        g.setAttribute('role', 'img');
        g.setAttribute('aria-label', t('node_aria', {type: t('type_' + node.type), label: node.label || node.id,
            value: this.nodeValue(node)}));
        const turn = symbolTransform(node);
        const body = turn ? svgEl('g', {'transform': turn}, g) : g;
        this.drawBody(body, node);
        if (turn) {
            this.uprightTexts(g, body, node);
        }
        if (this.isHidden(node)) {
            g.querySelectorAll('.electrolab-dc-readout').forEach((el) => {
                el.textContent = '?';
            });
        }
        const upright = rotationOf(node) % 180 !== 0;
        if (node.type !== 'NOTE' && node.label) {
            if (upright) {
                this.text(g, sizeOf(node).w + 4, sizeOf(node).h / 2 - 8, node.label, 'electrolab-label', 'start');
            } else {
                this.text(g, sizeOf(node).w / 2, -6, node.label, 'electrolab-label');
            }
        }
        if (node.fault && this.options.lockable === true) {
            this.text(g, sizeOf(node).w / 2, sizeOf(node).h + 26, t('fault_marker', t('fault_' + node.fault.kind)),
                'electrolab-fault-marker');
        }
        if (node.type === 'JUNCTION') {
            // The ring starts a new wire, the dot in the middle moves the junction.
            svgEl('circle', {'cx': 0, 'cy': 0, 'r': 11, 'class': 'electrolab-pin-hit', 'data-node': node.id,
                'data-pin': 'n'}, g);
            svgEl('circle', {'cx': 0, 'cy': 0, 'r': 5, 'class': 'electrolab-junction'}, g);
            return;
        }
        Object.keys(pins).forEach((name) => {
            const p = pins[name];
            svgEl('circle', {'cx': p.x, 'cy': p.y, 'r': 3.5, 'class': 'electrolab-pin dc-pin'}, g);
            svgEl('circle', {'cx': p.x, 'cy': p.y, 'r': 9, 'class': 'electrolab-pin-hit', 'data-node': node.id,
                'data-pin': name}, g);
        });
    }

    /**
     * Keep the texts of a turned or mirrored symbol readable: a sign inside the symbol moves with it but stays upright, a reading
     * below the symbol moves below the turned part, or beside it when the part stands upright.
     *
     * @param {Element} g node group
     * @param {Element} body transformed group of the symbol
     * @param {object} node circuit node
     */
    uprightTexts(g, body, node) {
        const base = baseSizeOf(node);
        const {w, h} = sizeOf(node);
        body.querySelectorAll('text').forEach((el) => {
            const x = Number(el.getAttribute('x'));
            const y = Number(el.getAttribute('y'));
            if (y <= base.h) {
                // The baseline is about 4 units below the middle of the text, which is what has to be turned.
                const at = placePoint(node, {x, y: y - 4});
                el.setAttribute('x', at.x);
                el.setAttribute('y', at.y + 4);
                el.setAttribute('text-anchor', 'middle');
            } else if (rotationOf(node) % 180) {
                el.setAttribute('x', w + 4);
                el.setAttribute('y', h / 2 + 6 + (y - base.h - 12));
                el.setAttribute('text-anchor', 'start');
            } else {
                el.setAttribute('x', w / 2);
                el.setAttribute('y', h + (y - base.h));
                el.setAttribute('text-anchor', 'middle');
            }
            g.appendChild(el);
        });
    }

    /**
     * Are the values of this part hidden from the person looking at the drawing? Question authors always see them.
     *
     * @param {object} node circuit node
     * @returns {boolean}
     */
    isHidden(node) {
        return !!node.hidden && this.options.lockable !== true;
    }

    /**
     * The value a component shows: a reading, a setting or nothing.
     *
     * @param {object} node circuit node
     * @returns {string}
     */
    nodeValue(node) {
        if (!TYPES.includes(node.type) || !this.result || this.result.status !== 'ok' || this.isHidden(node)) {
            return '';
        }
        if (node.type === 'AMMETER') {
            return formatAmps(this.result.currents[node.id] || 0);
        }
        if (node.type === 'VOLTMETER') {
            return formatVolts(this.result.voltages[node.id] || 0);
        }
        if (node.type === 'OHMMETER') {
            return this.ohmReading(node);
        }
        if (node.type === 'LCR_METER' || node.type === 'FREQ_COUNTER') {
            return instrumentReading(node, this.result);
        }
        if (node.type === 'VOLTAGE_SOURCE') {
            return formatVolts(propsOf(node).voltage);
        }
        if (node.type === 'RESISTOR') {
            return formatOhms(resistanceAt(propsOf(node)));
        }
        if (node.type === 'CURRENT_SOURCE') {
            return formatAmps(propsOf(node).current);
        }
        if (['WATTMETER', 'LAMP', 'FUSE'].includes(node.type)) {
            return formatWatts(this.result.powers[node.id] || 0);
        }
        const info = this.result.semis ? this.result.semis[node.id] : null;
        if (info) {
            return t('region_' + info.region);
        }
        return '';
    }

    /**
     * Draw the schematic symbol or note of a component.
     *
     * @param {Element} g node group
     * @param {object} node circuit node
     */
    drawBody(g, node) {
        const {w, h} = baseSizeOf(node);
        const ok = this.result && this.result.status === 'ok';
        const p = propsOf(node);
        if (node.type === 'JUNCTION') {
            return;
        }
        if (node.type === 'NOTE') {
            svgEl('rect', {'width': w, 'height': h, 'rx': 4, 'class': 'electrolab-body note'}, g);
            this.text(g, 6, 24, node.label || '', 'electrolab-note-text', 'start');
        } else if (node.type === 'GROUND') {
            svgEl('rect', {'x': 4, 'y': 0, 'width': 32, 'height': 34, 'fill': 'transparent'}, g);
            svgEl('path', {'d': 'M20,0 V16 M6,16 H34 M11,22 H29 M16,28 H24', 'class': 'electrolab-dc-stroke'}, g);
        } else if (node.type === 'VOLTAGE_SOURCE') {
            svgEl('path', {'d': `M0,20 H14 M46,20 H${w}`, 'class': 'electrolab-dc-stroke'}, g);
            svgEl('circle', {'cx': 30, 'cy': 20, 'r': 16, 'class': 'electrolab-body'}, g);
            this.text(g, 22, 24, '+', 'electrolab-dc-sign');
            this.text(g, 38, 24, '\u2212', 'electrolab-dc-sign');
            this.text(g, 30, h + 12, formatVolts(p.voltage), 'electrolab-dc-readout');
        } else if (node.type === 'RESISTOR') {
            svgEl('path', {'d': `M0,20 H14 M66,20 H${w}`, 'class': 'electrolab-dc-stroke'}, g);
            svgEl('rect', {'x': 14, 'y': 10, 'width': 52, 'height': 20, 'rx': 2, 'class': 'electrolab-body'}, g);
            this.text(g, 40, 24, formatOhms(resistanceAt(p)), 'electrolab-dc-readout');
            if (p.alpha !== 0 || p.beta > 0) {
                this.text(g, 40, h + 12, Number(p.temp) + ' \u00b0C', 'electrolab-dc-readout');
            }
        } else if (node.type === 'SWITCH' || node.type === 'SWITCH_TIMED') {
            const lever = p.closed === 1 ? 'M24,20 L56,20' : 'M24,20 L54,6';
            svgEl('rect', {'x': 10, 'y': 4, 'width': 60, 'height': 32, 'fill': 'transparent'}, g);
            svgEl('path', {'d': `M0,20 H24 M56,20 H${w} ${lever}`, 'class': 'electrolab-dc-stroke'}, g);
            svgEl('circle', {'cx': 24, 'cy': 20, 'r': 3, 'class': 'electrolab-body'}, g);
            svgEl('circle', {'cx': 56, 'cy': 20, 'r': 3, 'class': 'electrolab-body'}, g);
            if (node.type === 'SWITCH_TIMED') {
                this.text(g, 40, h + 12, this.timedLabel(p), 'electrolab-dc-readout');
            }
        } else if (node.type === 'LED') {
            this.drawLed(g, node, w, h, ok);
        } else if (['VOLTMETER', 'AMMETER', 'OHMMETER', 'LCR_METER', 'FREQ_COUNTER'].includes(node.type)) {
            this.drawMeter(g, node, w, h, ok);
        } else {
            this.drawExtra(g, node, w, h, ok);
        }
    }

    /**
     * Draw the parts added in phase A: current source, potentiometer, SPDT switch, lamp, fuse, wattmeter.
     *
     * @param {Element} g node group
     * @param {object} node circuit node
     * @param {number} w width
     * @param {number} h height
     * @param {boolean} ok solver status is ok
     */
    drawExtra(g, node, w, h, ok) {
        const res = ok ? this.result : null;
        const methods = {
            CURRENT_SOURCE: 'drawCurrentSource',
            POTENTIOMETER: 'drawPotentiometer',
            SWITCH_SPDT: 'drawSpdt',
            LAMP: 'drawLamp',
            FUSE: 'drawFuse',
            WATTMETER: 'drawWattmeter',
            TRANSFORMER: 'drawTransformer',
            AUTOTRANSFORMER: 'drawAutotransformer',
            BATTERY: 'drawBattery',
            VCVS: 'drawDependent',
            VCCS: 'drawDependent',
            CCCS: 'drawDependent',
            OPAMP: 'drawOpamp',
            REGULATOR: 'drawRegulator',
            THREE_PHASE_SOURCE: 'drawThreeSource',
            THREE_PHASE_LOAD: 'drawThreeLoad',
        };
        if (SEMI_TYPES.includes(node.type)) {
            this.drawSemi(g, node, w, h, res);
        } else if (THY_TYPES.includes(node.type)) {
            this.drawThyristor(g, node, h, res);
        } else if (node.type === 'LOGIC_GATE') {
            this.drawGate(g, node, h, res);
        } else if (OPTO_TYPES.includes(node.type)) {
            this.drawOpto(g, node, h, res);
        } else if (['CAPACITOR', 'INDUCTOR', 'WAVE_SOURCE'].includes(node.type)) {
            this.drawReactive(g, node, h);
        } else if (methods[node.type]) {
            const stroke = (d) => svgEl('path', {d, 'class': 'electrolab-dc-stroke'}, g);
            this[methods[node.type]]({g, node, w, h, res, p: propsOf(node), stroke});
        }
    }

    /**
     * Draw a capacitor, inductor or wave generator with its value.
     *
     * @param {Element} g node group
     * @param {object} node circuit node
     * @param {number} h height
     */
    drawReactive(g, node, h) {
        const p = propsOf(node);
        if (node.type === 'INDUCTOR') {
            p.inductance = inductanceOf(p);
        }
        drawReactiveSymbol(g, node.type, p);
        let label = formatSI(p.capacitance, 'F');
        let x = 40;
        if (node.type === 'INDUCTOR') {
            label = formatSI(p.inductance, 'H');
        } else if (node.type === 'WAVE_SOURCE') {
            label = formatSI(p.amplitude, 'V') + ' ' + formatSI(p.frequency, 'Hz');
            x = 30;
        }
        this.text(g, x, h + 12, label, 'electrolab-dc-readout');
    }

    /**
     * Short text of the schedule of a timed switch.
     *
     * @param {object} p switch properties
     * @returns {string}
     */
    timedLabel(p) {
        const times = [p.t1, p.t2].filter((x) => x >= 0).map((x) => formatSI(x, 's'));
        return (p.closed === 1 ? '\u25cf ' : '\u25cb ') + times.join(' \u2192 ');
    }

    /**
     * Draw a thyristor, triac or diac with its state and current.
     *
     * @param {Element} g node group
     * @param {object} node circuit node
     * @param {number} h height
     * @param {object|null} res solver result when its status is ok
     */
    drawThyristor(g, node, h, res) {
        const info = res && res.thyristors ? res.thyristors[node.id] : null;
        const on = !!(info && info.state === 'on');
        drawThyristorSymbol(g, node.type, on);
        if (info) {
            this.text(g, 30, h + 12, t('thy_' + info.state) + (on ? ' · ' + formatAmps(info.ia) : ''), 'electrolab-dc-readout');
        }
    }

    /**
     * Draw a logic gate with its function, family, input levels and output voltage.
     *
     * @param {Element} g node group
     * @param {object} node circuit node
     * @param {number} h height
     * @param {object|null} res solver result when its status is ok
     */
    drawGate(g, node, h, res) {
        const p = propsOf(node);
        drawGateSymbol(g, p.kind);
        this.text(g, 40, 48, LOGIC_FAMILIES[p.family] || '', 'electrolab-dc-readout');
        const info = res && res.gates ? res.gates[node.id] : null;
        const reading = info ? info.inputs.join('') + ' \u2192 ' + info.output + ' \u00b7 ' + formatVolts(info.vout) : '';
        this.text(g, 40, h + 12, (LOGIC_KINDS[p.kind] || '') + (reading ? ' ' + reading : ''), 'electrolab-dc-readout');
    }

    /**
     * Draw a light dependent resistor, phototransistor or optocoupler with its light or current.
     *
     * @param {Element} g node group
     * @param {object} node circuit node
     * @param {number} h height
     * @param {object|null} res solver result when its status is ok
     */
    drawOpto(g, node, h, res) {
        const p = propsOf(node);
        const led = res && res.leds ? res.leds[node.id + '.led'] : null;
        drawOptoSymbol(g, node.type, !!(led && led.on));
        const info = res && res.semis ? res.semis[node.id] : null;
        if (node.type === 'LDR') {
            this.text(g, 40, h + 12, Number(p.lux) + ' lx \u00b7 ' + formatOhms(ldrResistance(p)), 'electrolab-dc-readout');
        } else {
            const light = node.type === 'PHOTOTRANSISTOR' ? Number(p.lux) + ' lx' : '';
            const current = info ? 'Ic ' + formatAmps(info.ic) : '';
            this.text(g, 40, h + 12, [light, current].filter((s) => s).join(' \u00b7 '), 'electrolab-dc-readout');
        }
    }

    /**
     * Draw a diode or transistor with its readings.
     *
     * @param {Element} g node group
     * @param {object} node circuit node
     * @param {number} w width
     * @param {number} h height
     * @param {object|null} res solver result when its status is ok
     */
    drawSemi(g, node, w, h, res) {
        const info = res && res.semis ? res.semis[node.id] : null;
        drawSemiSymbol(g, node.type, !!(info && info.overload));
        if (!info) {
            return;
        }
        const cx = ['DIODE', 'SCHOTTKY', 'ZENER', 'PHOTODIODE'].includes(node.type) ? w / 2 : 30;
        if (info.ic !== undefined) {
            this.text(g, cx, h + 12, 'Ic ' + formatAmps(info.ic), 'electrolab-dc-readout');
            this.text(g, cx, h + 25, t('region_' + info.region), 'electrolab-dc-readout');
        } else if (info.id !== undefined) {
            this.text(g, cx, h + 12, 'Id ' + formatAmps(info.id), 'electrolab-dc-readout');
            this.text(g, cx, h + 25, t('region_' + info.region), 'electrolab-dc-readout');
        } else {
            this.text(g, cx, h + 12, formatVolts(res.voltages[node.id] || 0) + ' · ' +
                formatAmps(res.currents[node.id] || 0), 'electrolab-dc-readout');
        }
    }

    /**
     * Draw an op-amp with its output voltage and, at a rail, the saturation state.
     *
     * @param {object} c drawing context with g, node, w, h, res, p and stroke
     */
    drawOpamp(c) {
        const {g, node, h, res} = c;
        const info = res && res.opamps ? res.opamps[node.id] : null;
        drawOpampSymbol(g, !!(info && info.state !== 'linear'));
        if (!info) {
            return;
        }
        this.text(g, 40, h + 12, formatVolts(info.vout), 'electrolab-dc-readout');
        if (info.state !== 'linear') {
            this.text(g, 40, h + 25, t('opamp_' + info.state), 'electrolab-dc-readout');
        }
    }

    /**
     * Draw a voltage regulator with its type, output voltage and, when it does not regulate, its state.
     *
     * @param {object} c drawing context with g, node, w, h, res, p and stroke
     */
    drawRegulator(c) {
        const {g, node, h, res, p} = c;
        const info = res && res.regulators ? res.regulators[node.id] : null;
        drawRegulatorSymbol(g, !!(info && info.state === 'limit'));
        this.text(g, 40, 28, (p.vout < 0 ? '79' : '78') + String(Math.round(Math.abs(p.vout))).padStart(2, '0'),
            'electrolab-dc-readout');
        if (!info) {
            return;
        }
        this.text(g, 62, h + 12, formatVolts(info.vout), 'electrolab-dc-readout');
        if (info.state !== 'regulating') {
            this.text(g, 62, h + 25, t('regulator_' + info.state), 'electrolab-dc-readout');
        }
    }

    /**
     * Draw a DC current source.
     *
     * @param {object} c drawing context with g, node, w, h, res, p and stroke
     */
    drawCurrentSource(c) {
        const {g, w, h, p, stroke} = c;
        stroke(`M0,20 H14 M46,20 H${w}`);
        svgEl('circle', {'cx': 30, 'cy': 20, 'r': 16, 'class': 'electrolab-body'}, g);
        stroke('M30,29 V11 M25,16 L30,10 L35,16');
        this.text(g, 30, h + 12, formatAmps(p.current), 'electrolab-dc-readout');
    }

    /**
     * Draw a potentiometer with its wiper.
     *
     * @param {object} c drawing context with g, node, w, h, res, p and stroke
     */
    drawPotentiometer(c) {
        const {g, w, h, p, stroke} = c;
        stroke(`M0,20 H14 M66,20 H${w}`);
        svgEl('rect', {'x': 14, 'y': 10, 'width': 52, 'height': 20, 'rx': 2, 'class': 'electrolab-body'}, g);
        const wx = 14 + 52 * p.position;
        stroke(`M40,0 V5 H${wx} V9 M${wx - 4},4 L${wx},10 L${wx + 4},4`);
        this.text(g, 40, h + 12, formatOhms(p.resistance) + ' / ' + Math.round(p.position * 100) + '%',
            'electrolab-dc-readout');
    }

    /**
     * Draw a single pole double throw switch.
     *
     * @param {object} c drawing context with g, node, w, h, res, p and stroke
     */
    drawSpdt(c) {
        const {g, w, p, stroke} = c;
        const to = p.pos === 0 ? 10 : 50;
        stroke(`M0,30 H20 M60,10 H${w} M60,50 H${w} M20,30 L58,${to}`);
        svgEl('rect', {'x': 10, 'y': 0, 'width': 60, 'height': 60, 'fill': 'transparent'}, g);
        [[20, 30], [60, 10], [60, 50]].forEach(([x, y]) => svgEl('circle', {'cx': x, 'cy': y, 'r': 3,
            'class': 'electrolab-body'}, g));
    }

    /**
     * Draw a lamp whose glow follows its power.
     *
     * @param {object} c drawing context with g, node, w, h, res, p and stroke
     */
    drawLamp(c) {
        const {g, node, w, h, res, stroke} = c;
        const info = res && res.lamps[node.id] ? res.lamps[node.id] : {brightness: 0, overload: false};
        const style = info.overload ? '' : `fill: rgba(255, 210, 0, ${info.brightness})`;
        svgEl('circle', {'cx': 30, 'cy': 20, 'r': 16, 'class': 'electrolab-body' + (info.overload ? ' dc-led-over' : ''),
            'style': style}, g);
        stroke(`M0,20 H14 M46,20 H${w} M19,9 L41,31 M41,9 L19,31`);
        if (res) {
            this.text(g, 30, h + 12, formatWatts(res.powers[node.id] || 0), 'electrolab-dc-readout');
        }
    }

    /**
     * Draw a fuse, broken when it has blown.
     *
     * @param {object} c drawing context with g, node, w, h, res, p and stroke
     */
    drawFuse(c) {
        const {g, node, w, h, res, p, stroke} = c;
        const blown = !!(res && res.fuses[node.id] && res.fuses[node.id].blown);
        stroke(`M0,20 H14 M66,20 H${w}`);
        svgEl('rect', {'x': 14, 'y': 12, 'width': 52, 'height': 16, 'rx': 2,
            'class': 'electrolab-body' + (blown ? ' dc-led-over' : '')}, g);
        stroke(blown ? 'M18,20 H34 M46,20 H62' : 'M18,20 H62');
        this.text(g, 40, h + 12, blown ? '\u00d7' : formatAmps(p.ratedCurrent), 'electrolab-dc-readout');
    }

    /**
     * Draw a wattmeter with its live reading.
     *
     * @param {object} c drawing context with g, node, w, h, res, p and stroke
     */
    drawWattmeter(c) {
        const {g, node, h, res, stroke} = c;
        stroke('M0,30 H8 M52,30 H60 M18,60 V49 M42,60 V49');
        svgEl('circle', {'cx': 30, 'cy': 30, 'r': 22, 'class': 'electrolab-body dc-meter'}, g);
        this.text(g, 30, 35, 'W', 'electrolab-type');
        this.text(g, 30, h + 12, res ? formatWatts(res.powers[node.id] || 0) : '\u2014', 'electrolab-dc-readout');
    }

    /**
     * Draw a transformer: two coils, the core between them, dots at the first pins and the turns ratio.
     *
     * @param {object} c drawing context {g, node, h, p, stroke}
     */
    drawTransformer(c) {
        const {g, h, p, stroke} = c;
        stroke('M0,20 H20 M0,60 H20 M60,20 H80 M60,60 H80');
        stroke('M20,20 a8,10 0 0 1 0,20 a8,10 0 0 1 0,20 M60,20 a8,10 0 0 0 0,20 a8,10 0 0 0 0,20');
        stroke('M38,12 V68 M42,12 V68');
        svgEl('circle', {'cx': 12, 'cy': 26, 'r': 2.5, 'class': 'electrolab-dc-dot'}, g);
        svgEl('circle', {'cx': 68, 'cy': 26, 'r': 2.5, 'class': 'electrolab-dc-dot'}, g);
        svgEl('rect', {'x': 20, 'y': 8, 'width': 40, 'height': 64, 'fill': 'transparent'}, g);
        this.text(g, 40, h + 12, Number(p.ratio) + ':1', 'electrolab-dc-readout');
    }

    /**
     * Draw an autotransformer: one winding between a and b with the tap leaving on the right.
     *
     * @param {object} c drawing context {g, node, h, p, stroke}
     */
    drawAutotransformer(c) {
        const {g, h, p, stroke} = c;
        stroke('M0,20 H40 M0,60 H40 M40,40 H80');
        stroke('M40,20 a8,5 0 0 1 0,10 a8,5 0 0 1 0,10 a8,5 0 0 1 0,10 a8,5 0 0 1 0,10');
        stroke('M54,22 V34 M54,46 V58');
        svgEl('circle', {'cx': 34, 'cy': 15, 'r': 2.5, 'class': 'electrolab-dc-dot'}, g);
        svgEl('circle', {'cx': 40, 'cy': 40, 'r': 2.5, 'class': 'electrolab-dc-dot'}, g);
        svgEl('rect', {'x': 20, 'y': 8, 'width': 40, 'height': 64, 'fill': 'transparent'}, g);
        this.text(g, 40, h + 12, Number(p.ratio) + ':1', 'electrolab-dc-readout');
    }

    /**
     * Draw a real generator: the plates of a cell (the long one is the positive pole, on the left).
     *
     * @param {object} c drawing context {g, node, h, p, stroke}
     */
    drawBattery(c) {
        const {g, h, p, stroke} = c;
        stroke('M0,20 H26 M34,20 H60 M26,6 V34');
        svgEl('rect', {'x': 31, 'y': 13, 'width': 6, 'height': 14, 'class': 'electrolab-dc-dot'}, g);
        svgEl('rect', {'x': 8, 'y': 4, 'width': 44, 'height': 32, 'fill': 'transparent'}, g);
        this.text(g, 16, 14, '+', 'electrolab-dc-sign');
        this.text(g, 30, h + 12, formatSI(p.emf, 'V') + ', ' + formatOhms(p.rint), 'electrolab-dc-readout');
    }

    /**
     * Draw a dependent source: the control terminals on the left (joined for a current control) and a diamond on the
     * right with a plus sign for a voltage output or an arrow from p to n for a current output.
     *
     * @param {object} c drawing context {g, node, h, p, stroke}
     */
    drawDependent(c) {
        const {g, node, h, p, stroke} = c;
        const voltage = node.type === 'VCVS';
        stroke(node.type === 'CCCS' ? 'M0,20 H16 V60 H0 M11,36 L16,44 L21,36' : 'M0,20 H12 M0,60 H12');
        stroke('M80,20 H56 V24 M80,60 H56 V56');
        svgEl('path', {'d': 'M56,24 L72,40 L56,56 L40,40 Z', 'class': 'electrolab-body'}, g);
        if (voltage) {
            this.text(g, 56, 37, '+', 'electrolab-dc-sign');
            this.text(g, 56, 52, '\u2212', 'electrolab-dc-sign');
        } else {
            stroke('M56,31 V49 M52,44 L56,49 L60,44');
        }
        svgEl('rect', {'x': 8, 'y': 8, 'width': 64, 'height': 64, 'fill': 'transparent'}, g);
        const values = {VCVS: () => 'A = ' + Number(p.gain), CCCS: () => 'β = ' + Number(p.beta),
            VCCS: () => 'gm = ' + formatSI(p.gm, 'S')};
        const value = values[node.type]();
        this.text(g, 40, h + 12, value, 'electrolab-dc-readout');
    }

    /**
     * Draw a three-phase source: a circle with the symbol of its connection, lines a, b, c on the right and the neutral below.
     *
     * @param {object} c drawing context {g, node, h, p, stroke}
     */
    drawThreeSource(c) {
        const {g, h, p, stroke} = c;
        stroke('M56,20 H80 M64,40 H80 M56,60 H80 M40,68 V80');
        svgEl('circle', {'cx': 36, 'cy': 40, 'r': 28, 'class': 'electrolab-body'}, g);
        this.text(g, 36, 36, '3~', 'electrolab-dc-readout');
        this.drawConnection(g, 36, 56, p.delta === 1);
        this.text(g, 72, 16, 'a', 'electrolab-dc-readout');
        this.text(g, 72, 36, 'b', 'electrolab-dc-readout');
        this.text(g, 72, 56, 'c', 'electrolab-dc-readout');
        this.text(g, 40, h + 12, formatSI(p.vline, 'V') + ' ' + formatSI(p.frequency, 'Hz'), 'electrolab-dc-readout');
    }

    /**
     * Draw a three-phase load: a box with the symbol of its connection, lines a, b, c on the left and the neutral below.
     *
     * @param {object} c drawing context {g, node, h, p, stroke}
     */
    drawThreeLoad(c) {
        const {g, h, p, stroke} = c;
        stroke('M0,20 H20 M0,40 H20 M0,60 H20 M40,72 V80');
        svgEl('rect', {'x': 20, 'y': 8, 'width': 44, 'height': 64, 'rx': 3, 'class': 'electrolab-body'}, g);
        this.text(g, 42, 28, '3~', 'electrolab-dc-readout');
        this.drawConnection(g, 42, 50, p.delta === 1);
        this.text(g, 12, 16, 'a', 'electrolab-dc-readout');
        this.text(g, 12, 36, 'b', 'electrolab-dc-readout');
        this.text(g, 12, 56, 'c', 'electrolab-dc-readout');
        const parts = [formatSI(p.resistance, 'Ω')];
        if (p.inductance > 0) {
            parts.push(formatSI(p.inductance, 'H'));
        }
        if (p.capacitance > 0) {
            parts.push(formatSI(p.capacitance, 'F'));
        }
        this.text(g, 40, h + 12, parts.join(' '), 'electrolab-dc-readout');
    }

    /**
     * Small symbol of a star (three lines from a point) or a delta (a triangle).
     *
     * @param {Element} g node group
     * @param {number} x centre x
     * @param {number} y centre y
     * @param {boolean} delta true for a triangle
     */
    drawConnection(g, x, y, delta) {
        const star = `M${x},${y} V${y + 8} M${x},${y} L${x - 7},${y - 6} M${x},${y} L${x + 7},${y - 6}`;
        const triangle = `M${x - 8},${y + 7} H${x + 8} L${x},${y - 7} Z`;
        svgEl('path', {'d': delta ? triangle : star, 'class': 'electrolab-dc-stroke'}, g);
    }

    /**
     * Draw an LED symbol with glow or overcurrent highlight.
     *
     * @param {Element} g node group
     * @param {object} node LED node
     * @param {number} w width
     * @param {number} h height
     * @param {boolean} ok solver status is ok
     */
    drawLed(g, node, w, h, ok) {
        const info = ok && this.result.leds[node.id] ? this.result.leds[node.id] : {lit: false, overcurrent: false};
        let cls = 'dc-led-off';
        if (info.overcurrent) {
            cls = 'dc-led-over';
        } else if (info.lit) {
            cls = 'dc-led-lit';
        }
        const model = node.props && LED_MODELS[node.props.model] ? ' dc-colour-' + node.props.model : '';
        svgEl('circle', {'cx': 30, 'cy': 20, 'r': 16, 'class': 'electrolab-body ' + cls + model}, g);
        svgEl('path', {'d': `M0,20 H20 M40,20 H${w} M20,11 L36,20 L20,29 Z M36,11 V29`, 'class': 'electrolab-dc-stroke'}, g);
        if (ok) {
            this.text(g, 30, h + 12, formatAmps(this.result.currents[node.id] || 0), 'electrolab-dc-readout');
        }
    }

    /**
     * Reading of an ohmmeter, with an infinity sign when its pins are not connected.
     *
     * @param {object} node ohmmeter node
     * @returns {string}
     */
    ohmReading(node) {
        const r = this.result.resistances ? this.result.resistances[node.id] : null;
        if (propsOf(node).mode === 1) {
            return r === null || r === undefined ? 'OL' : formatVolts(r);
        }
        return r === null || r === undefined ? '∞' : formatOhms(r);
    }

    /**
     * Draw a meter or instrument with its live reading; a meter with a measuring range also shows its error.
     *
     * @param {Element} g node group
     * @param {object} node meter node
     * @param {number} w width
     * @param {number} h height
     * @param {boolean} ok solver status is ok
     */
    drawMeter(g, node, w, h, ok) {
        const isV = node.type === 'VOLTMETER';
        const diode = node.type === 'OHMMETER' && propsOf(node).mode === 1;
        const symbol = diode ? '▷|' :
            {VOLTMETER: 'V', AMMETER: 'A', OHMMETER: 'Ω', LCR_METER: 'LCR', FREQ_COUNTER: 'Hz'}[node.type];
        const info = ok ? meterAccuracy(node, this.result) : null;
        svgEl('path', {'d': `M0,20 H14 M46,20 H${w}`, 'class': 'electrolab-dc-stroke'}, g);
        if (info && propsOf(node).display === 1) {
            this.drawNeedle(g, node, info);
            this.text(g, 30, 33, symbol, 'electrolab-dc-readout');
        } else {
            svgEl('circle', {'cx': 30, 'cy': 20, 'r': 16, 'class': 'electrolab-body dc-meter'}, g);
            this.text(g, 30, 25, symbol, node.type === 'LCR_METER' ? 'electrolab-dc-readout' : 'electrolab-type');
        }
        let reading = '—';
        if (ok) {
            if (node.type === 'LCR_METER' || node.type === 'FREQ_COUNTER') {
                reading = instrumentReading(node, this.result);
            } else if (node.type === 'OHMMETER') {
                reading = this.ohmReading(node);
            } else {
                reading = isV ? formatVolts(this.result.voltages[node.id] || 0) :
                    formatAmps(this.result.currents[node.id] || 0);
            }
        }
        this.text(g, 30, h + 12, reading, 'electrolab-dc-readout');
        if (info) {
            this.text(g, 30, h + 24, errorText(node, info), 'electrolab-dc-readout');
        }
    }

    /**
     * Draw the dial of an analog meter: a scale from zero to the range and the needle.
     *
     * @param {Element} g node group
     * @param {object} node meter node
     * @param {object} info accuracy of the reading, with the range
     */
    drawNeedle(g, node, info) {
        const values = node.type === 'VOLTMETER' ? this.result.voltages : this.result.currents;
        const part = Math.min(Math.abs(values[node.id] || 0) / info.range, 1.05);
        const angle = (-50 + 100 * part) * Math.PI / 180;
        const at = (a, r) => (30 + r * Math.sin(a)).toFixed(1) + ',' + (26 - r * Math.cos(a)).toFixed(1);
        svgEl('rect', {'x': 14, 'y': 2, 'width': 32, 'height': 34, 'rx': 3, 'class': 'electrolab-body dc-meter'}, g);
        const ticks = [0, 1, 2, 3, 4].map((k) => {
            const a = (-50 + 25 * k) * Math.PI / 180;
            return 'M' + at(a, 17) + ' L' + at(a, 20);
        }).join(' ');
        svgEl('path', {'d': ticks, 'class': 'electrolab-dc-stroke'}, g);
        svgEl('path', {'d': 'M30,26 L' + at(angle, 19), 'class': 'electrolab-dc-stroke'}, g);
    }

    /**
     * Add an SVG text element.
     *
     * @param {Element} parent parent element
     * @param {number} x x position
     * @param {number} y y position
     * @param {string} content text
     * @param {string} cls css class
     * @param {string} [anchor] text-anchor
     */
    text(parent, x, y, content, cls, anchor = 'middle') {
        const node = svgEl('text', {'x': x, 'y': y, 'class': cls, 'text-anchor': anchor, 'aria-hidden': 'true'}, parent);
        node.textContent = content;
    }


    /**
     * Pointer down: start dragging a node, a wire or the background.
     *
     * @param {PointerEvent} e event
     */
    down(e) {
        if (e.button > 0) {
            return;
        }
        this.host.focus({preventScroll: true});
        if (this.pen) {
            this.penDown(e);
            return;
        }
        const handle = e.target.closest('[data-handle]');
        const pin = e.target.closest('[data-pin]');
        const nodeEl = e.target.closest('[data-node]');
        const wireEl = e.target.closest('[data-wire]');
        this.svg.setPointerCapture(e.pointerId);
        if (handle) {
            this.drag = this.shapeDrag(handle.dataset.shape, Number(handle.dataset.handle));
        } else if (pin && this.options.editable) {
            this.drag = {kind: 'wire', node: pin.dataset.node, pin: pin.dataset.pin};
            this.options.onSelect({type: 'node', id: pin.dataset.node});
        } else if (nodeEl) {
            const id = nodeEl.dataset.node;
            const node = this.circuit.nodes.find((n) => n.id === id);
            const p = this.modelPoint(e);
            this.drag = {kind: 'node', id, startX: p.x, startY: p.y, x: node.x, y: node.y, moved: false,
                movable: this.options.editable && (!node.locked || this.options.lockable === true)};
            this.options.onSelect({type: 'node', id});
        } else if (wireEl) {
            if (this.doubleClick(wireEl.dataset.wire, e.timeStamp)) {
                return;
            }
            // A click selects the wire, a drag away from it starts a branch.
            if (this.options.editable) {
                const p = this.modelPoint(e);
                this.drag = {kind: 'branch', wire: wireEl.dataset.wire, from: this.onWire(wireEl, p), startX: p.x, startY: p.y,
                    moved: false};
            }
            this.options.onSelect({type: 'wire', id: wireEl.dataset.wire});
        } else {
            const p = this.localPoint(e);
            this.drag = {kind: 'pan', x: p.x, y: p.y, vx: this.view.x, vy: this.view.y};
            this.options.onSelect(null);
        }
    }

    /**
     * A double click on a hand-shaped wire returns it to the automatic route.
     *
     * @param {string} id wire id
     * @param {number} time time of the press
     * @returns {boolean} true when the wire was reset
     */
    doubleClick(id, time) {
        const twice = !!this.pressed && this.pressed.id === id && time - this.pressed.time < DOUBLE_CLICK;
        this.pressed = twice ? null : {id, time};
        const wire = this.circuit.wires.find((w) => w.id === id);
        if (!twice || !this.canShape(wire) || !waypointsOf(wire).length) {
            return false;
        }
        this.options.onShape(id, [], true);
        return true;
    }

    /**
     * The state of a drag of a wire segment.
     *
     * @param {string} id wire id
     * @param {number} index segment of the drawn path
     * @returns {object}
     */
    shapeDrag(id, index) {
        const points = pointsOf(this.svg.querySelector(`[data-wire="${CSS.escape(id)}"]`));
        const axis = points[index].y === points[index + 1].y ? 'y' : 'x';
        return {kind: 'segment', wire: id, index, points, axis, value: points[index][axis], moved: false};
    }

    /**
     * Pointer move: move the node, extend the temporary wire or pan.
     *
     * @param {PointerEvent} e event
     */
    move(e) {
        const d = this.drag;
        if (!d) {
            if (this.pen) {
                this.drawPen(this.modelPoint(e));
            }
            return;
        }
        if (d.kind === 'segment') {
            const value = Math.round(this.modelPoint(e)[d.axis] / SHAPE_STEP) * SHAPE_STEP;
            if (value !== d.value) {
                d.value = value;
                d.moved = true;
                d.waypoints = moveSegment(d.points, d.index, value);
                this.options.onShape(d.wire, d.waypoints, false);
            }
        } else if (d.kind === 'pan') {
            const p = this.localPoint(e);
            this.view.x = d.vx + p.x - d.x;
            this.view.y = d.vy + p.y - d.y;
            this.applyView();
        } else if (d.kind === 'node' && d.movable) {
            const p = this.modelPoint(e);
            const x = Math.round((d.x + p.x - d.startX) / GRID) * GRID;
            const y = Math.round((d.y + p.y - d.startY) / GRID) * GRID;
            const node = this.circuit.nodes.find((n) => n.id === d.id);
            if (x !== node.x || y !== node.y) {
                d.moved = true;
                this.options.onMove(d.id, x, y, false);
            }
        } else if (d.kind === 'wire') {
            const node = this.circuit.nodes.find((n) => n.id === d.node);
            this.drawTemp(this.pinPoint(node, d.pin), this.modelPoint(e));
        } else if (d.kind === 'branch') {
            const p = this.modelPoint(e);
            d.moved = d.moved || Math.hypot(p.x - d.startX, p.y - d.startY) > BRANCH_DISTANCE;
            if (d.moved) {
                this.drawTemp(d.from, p);
            }
        }
    }

    /**
     * Pointer up: finish the drag, toggle a switch or connect two pins.
     *
     * @param {PointerEvent} e event
     */
    up(e) {
        const d = this.drag;
        this.drag = null;
        if (!d) {
            return;
        }
        if (d.kind === 'segment') {
            if (d.moved) {
                this.options.onShape(d.wire, d.waypoints, true);
            }
        } else if (d.kind === 'node') {
            const node = this.circuit.nodes.find((n) => n.id === d.id);
            if (d.moved) {
                this.options.onMove(d.id, node.x, node.y, true);
            } else if (SWITCHES.includes(node.type)) {
                this.options.onToggle(d.id);
            }
        } else if (d.kind === 'wire') {
            this.temp.setAttribute('d', '');
            const mine = d.node + ':' + d.pin;
            const target = this.dropTarget(e);
            if (target && target.pin === mine) {
                // A click on a pin without a drag.
                this.startPen(mine);
            } else if (target && target.pin) {
                this.options.onConnect(mine, target.pin);
            } else if (target && target.wire) {
                this.options.onBranch(target, {pin: mine});
            }
        } else if (d.kind === 'branch' && d.moved) {
            this.temp.setAttribute('d', '');
            const target = this.dropTarget(e);
            if (target && target.wire !== d.wire) {
                this.options.onBranch({wire: d.wire, point: d.from}, target);
            }
        }
    }

    /**
     * Draw the wire being dragged.
     *
     * @param {{x: number, y: number}} a start
     * @param {{x: number, y: number}} b pointer
     */
    drawTemp(a, b) {
        this.temp.setAttribute('d', `M${a.x},${a.y} L${b.x},${b.y}`);
    }

    /**
     * The grid point of a drawn wire nearest to a point.
     *
     * @param {Element} path hit path of the wire
     * @param {{x: number, y: number}} p point in circuit coordinates
     * @returns {{x: number, y: number}}
     */
    onWire(path, p) {
        return nearestOnPath(tidyPath(pointsOf(path)), p, GRID);
    }

    /**
     * What a dragged wire was dropped on.
     *
     * @param {PointerEvent} e event
     * @returns {{pin: string}|{wire: string, point: object}|null} a pin "node:pin", a point on a wire, or nothing
     */
    dropTarget(e) {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        if (!el || !el.closest || !this.svg.contains(el)) {
            return null;
        }
        const pin = el.closest('[data-pin]');
        if (pin) {
            return {pin: pin.dataset.node + ':' + pin.dataset.pin};
        }
        const junction = el.closest('.type-JUNCTION');
        if (junction) {
            return {pin: junction.dataset.node + ':n'};
        }
        const wire = el.closest('[data-wire]');
        return wire ? {wire: wire.dataset.wire, point: this.onWire(wire, this.modelPoint(e))} : null;
    }

    /**
     * Pointer cancelled: forget the drag.
     */
    cancel() {
        this.drag = null;
        if (this.temp) {
            this.temp.setAttribute('d', '');
        }
    }

    /**
     * A right click on a component turns it by a quarter turn.
     *
     * @param {MouseEvent} e event
     */
    contextMenu(e) {
        if (this.pen) {
            e.preventDefault();
            this.stopPen();
            return;
        }
        const nodeEl = this.options.editable ? e.target.closest('[data-node]') : null;
        if (nodeEl) {
            e.preventDefault();
            this.options.onSelect({type: 'node', id: nodeEl.dataset.node});
            this.options.onRotate(1);
        }
    }

    /**
     * Keyboard on the drawing area: delete, turn (R, Shift+R) and nudge the selection.
     *
     * @param {KeyboardEvent} e event
     */
    key(e) {
        if (!this.options.editable || e.target.closest('input, select, textarea, button')) {
            return;
        }
        if (e.key === 'Escape' && this.pen) {
            e.preventDefault();
            e.stopPropagation();
            this.stopPen();
            return;
        }
        const arrows = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]};
        if (e.key === 'Delete' || e.key === 'Backspace') {
            e.preventDefault();
            this.options.onDelete();
        } else if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            this.options.onRotate(e.shiftKey ? -1 : 1);
        } else if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            this.options.onFlip();
        } else if (arrows[e.key]) {
            e.preventDefault();
            this.options.onNudge(arrows[e.key][0] * GRID, arrows[e.key][1] * GRID);
        }
    }
}
