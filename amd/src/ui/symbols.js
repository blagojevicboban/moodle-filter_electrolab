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
 * Schematic symbols of the semiconductor parts: diodes, bipolar and field-effect transistors.
 *
 * @module     filter_electrolab/ui/symbols
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Create an SVG element with attributes and append it to a parent.
 *
 * @param {string} name element name
 * @param {object} attrs attributes
 * @param {Element} parent parent element
 * @returns {Element}
 */
function el(name, attrs, parent) {
    const node = document.createElementNS(SVG_NS, name);
    Object.keys(attrs).forEach((k) => node.setAttribute(k, attrs[k]));
    parent.appendChild(node);
    return node;
}

/**
 * Draw a diode, Schottky diode or Zener diode (anode left, cathode right).
 *
 * @param {Element} g node group
 * @param {string} type DIODE, SCHOTTKY or ZENER
 * @param {boolean} hot true when the diode is over its rating
 */
function drawDiode(g, type, hot) {
    el('path', {'d': 'M0,20 H25 M55,20 H80', 'class': 'electrolab-dc-stroke'}, g);
    el('path', {'d': 'M25,8 V32 L55,20 Z', 'class': 'electrolab-body' + (hot ? ' dc-led-over' : '')}, g);
    const bars = {
        DIODE: 'M55,8 V32',
        SCHOTTKY: 'M51,12 V8 H55 V32 H59 V28',
        ZENER: 'M59,10 L55,8 V32 L51,30',
    };
    el('path', {'d': bars[type], 'class': 'electrolab-dc-stroke'}, g);
}

/**
 * Draw a bipolar transistor (base left, collector top right, emitter bottom right). The arrow marks the emitter.
 *
 * @param {Element} g node group
 * @param {boolean} pnp true for PNP
 */
function drawBjt(g, pnp) {
    el('circle', {'cx': 28, 'cy': 40, 'r': 25, 'class': 'electrolab-body'}, g);
    el('path', {
        'd': 'M0,40 H20 M20,24 V56 M20,34 L40,18 V0 M20,46 L40,62 V80',
        'class': 'electrolab-dc-stroke',
    }, g);
    el('polygon', {
        'points': pnp ? '22,47.2 26.5,55.9 31.5,49.7' : '36,58.8 26.5,56.3 31.5,50.1',
        'class': 'electrolab-dc-solid',
    }, g);
}

/**
 * Draw an enhancement MOSFET (gate left, drain top right, source bottom right). The substrate arrow shows the type.
 *
 * @param {Element} g node group
 * @param {boolean} pmos true for PMOS
 */
function drawMosfet(g, pmos) {
    el('path', {
        'd': 'M0,40 H16 M16,24 V56 M24,24 V32 M24,36 V44 M24,48 V56 M24,28 H40 V0 M24,52 H40 V80 M24,40 H40 V52',
        'class': 'electrolab-dc-stroke',
    }, g);
    el('polygon', {
        'points': pmos ? '33,40 26,36 26,44' : '25,40 32,36 32,44',
        'class': 'electrolab-dc-solid',
    }, g);
}

/**
 * Draw the symbol of a semiconductor part.
 *
 * @param {Element} g node group
 * @param {string} type part type
 * @param {boolean} hot true when the part is over its rating
 */
export function drawSemiSymbol(g, type, hot) {
    if (type === 'NPN' || type === 'PNP') {
        drawBjt(g, type === 'PNP');
    } else if (type === 'NMOS' || type === 'PMOS') {
        drawMosfet(g, type === 'PMOS');
    } else {
        drawDiode(g, type, hot);
    }
}
