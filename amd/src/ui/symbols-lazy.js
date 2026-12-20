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
 * @module     filter_electrolab/ui/symbols-lazy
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
 * @param {string} type DIODE, SCHOTTKY, ZENER or PHOTODIODE
 * @param {boolean} hot true when the diode is over its rating
 */
function drawDiode(g, type, hot) {
    el('path', {'d': 'M0,20 H25 M55,20 H80', 'class': 'electrolab-dc-stroke'}, g);
    el('path', {'d': 'M25,8 V32 L55,20 Z', 'class': 'electrolab-body' + (hot ? ' dc-led-over' : '')}, g);
    const bars = {
        DIODE: 'M55,8 V32',
        SCHOTTKY: 'M51,12 V8 H55 V32 H59 V28',
        ZENER: 'M59,10 L55,8 V32 L51,30',
        PHOTODIODE: 'M55,8 V32',
    };
    el('path', {'d': bars[type], 'class': 'electrolab-dc-stroke'}, g);
    if (type === 'PHOTODIODE') {
        drawLight(g, 34, 0);
    }
}

/**
 * Two arrows of incident light, pointing down to the right.
 *
 * @param {Element} g node group
 * @param {number} x left edge
 * @param {number} y top edge
 */
function drawLight(g, x, y) {
    const arrow = (dx) => `M${x + dx},${y} l8,8 m-5,0 h5 v-5`;
    el('path', {'d': arrow(0) + ' ' + arrow(10), 'class': 'electrolab-dc-stroke', 'fill': 'none'}, g);
}

/**
 * Draw a logic gate as a rectangle with its function sign (IEC), the second input only when the gate has two.
 *
 * @param {Element} g node group
 * @param {number} kind 0 NOT, 1 AND, 2 OR, 3 NAND, 4 NOR, 5 XOR, 6 XNOR
 */
export function drawGateSymbol(g, kind) {
    const stroke = (d) => el('path', {'d': d, 'class': 'electrolab-dc-stroke', 'fill': 'none'}, g);
    const inverted = [0, 3, 4, 6].includes(kind);
    stroke('M0,20 H20 M' + (inverted ? 68 : 60) + ',30 H80' + (kind === 0 ? '' : ' M0,40 H20'));
    el('rect', {'x': 20, 'y': 6, 'width': 40, 'height': 48, 'class': 'electrolab-body'}, g);
    if (inverted) {
        el('circle', {'cx': 64, 'cy': 30, 'r': 4, 'class': 'electrolab-body'}, g);
    }
    const sign = el('text', {'x': 40, 'y': 28, 'text-anchor': 'middle', 'class': 'electrolab-type'}, g);
    sign.textContent = ['1', '&', '\u22651', '&', '\u22651', '=1', '=1'][kind];
}

/**
 * Draw a light dependent resistor, phototransistor or optocoupler.
 *
 * @param {Element} g node group
 * @param {string} type LDR, PHOTOTRANSISTOR or OPTOCOUPLER
 * @param {boolean} lit true when the LED of an optocoupler conducts
 */
export function drawOptoSymbol(g, type, lit) {
    const stroke = (d) => el('path', {'d': d, 'class': 'electrolab-dc-stroke', 'fill': 'none'}, g);
    if (type === 'LDR') {
        stroke('M0,20 H14 M66,20 H80');
        el('rect', {'x': 14, 'y': 12, 'width': 52, 'height': 18, 'rx': 2, 'class': 'electrolab-body'}, g);
        drawLight(g, 22, 0);
    } else if (type === 'PHOTOTRANSISTOR') {
        el('circle', {'cx': 32, 'cy': 40, 'r': 22, 'class': 'electrolab-body'}, g);
        stroke('M24,26 V54 M24,34 L40,22 V0 M24,46 L40,58 V80 M40,58 l-8,-1 m8,1 l-3,-8');
        drawLight(g, 0, 18);
    } else {
        el('rect', {'x': 8, 'y': 6, 'width': 64, 'height': 68, 'rx': 4, 'class': 'electrolab-body'}, g);
        stroke('M0,20 H20 V32 M0,60 H20 V48 M12,32 H28 L20,48 Z M12,48 H28');
        stroke('M32,36 h10 m-4,-3 l4,3 l-4,3 M32,46 h10 m-4,-3 l4,3 l-4,3');
        stroke('M50,28 V52 M50,34 L60,26 V20 H80 M50,46 L60,54 V60 H80 M60,54 l-7,-1 m7,1 l-2,-7');
        if (lit) {
            el('circle', {'cx': 20, 'cy': 40, 'r': 3, 'class': 'electrolab-body dc-led-lit'}, g);
        }
    }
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
 * Draw a junction field-effect transistor (gate left, drain top right, source bottom right). The gate arrow points to
 * the channel of an N-channel part and away from it for a P-channel one.
 *
 * @param {Element} g node group
 * @param {boolean} pjfet true for PJFET
 */
function drawJfet(g, pjfet) {
    el('circle', {'cx': 28, 'cy': 40, 'r': 25, 'class': 'electrolab-body'}, g);
    el('path', {'d': 'M0,40 H26 M26,22 V58 M26,28 H40 V0 M26,52 H40 V80', 'class': 'electrolab-dc-stroke'}, g);
    el('polygon', {'points': pjfet ? '11,40 19,36 19,44' : '25,40 17,36 17,44', 'class': 'electrolab-dc-solid'}, g);
}

/**
 * Draw a thyristor, triac or diac between the left and right edge; the gate leaves towards the bottom.
 *
 * @param {Element} g node group
 * @param {string} type SCR, TRIAC or DIAC
 * @param {boolean} on true when the part conducts
 */
export function drawThyristorSymbol(g, type, on) {
    el('circle', {'cx': 40, 'cy': 20, 'r': 19, 'class': 'electrolab-body' + (on ? ' dc-led-lit' : '')}, g);
    el('path', {'d': 'M0,20 H31 M49,20 H80', 'class': 'electrolab-dc-stroke'}, g);
    if (type === 'SCR') {
        el('path', {'d': 'M31,10 L47,20 L31,30 Z M49,10 V30', 'class': 'electrolab-dc-stroke'}, g);
        el('path', {'d': 'M49,24 L60,40 V60', 'class': 'electrolab-dc-stroke', 'fill': 'none'}, g);
        return;
    }
    // Two antiparallel diodes between the two plates.
    el('path', {'d': 'M31,6 V34 M49,6 V34 M31,8 L49,14 L31,20 Z M49,20 L31,26 L49,32 Z', 'class': 'electrolab-dc-stroke'}, g);
    if (type === 'TRIAC') {
        el('path', {'d': 'M49,30 L60,42 V60', 'class': 'electrolab-dc-stroke', 'fill': 'none'}, g);
    }
}

/**
 * Draw an operational amplifier: a triangle with the inverting input (minus) on top and the non-inverting input
 * (plus) below, pointing to the output.
 *
 * @param {Element} g node group
 * @param {boolean} saturated true when the output sits at a supply rail
 */
export function drawOpampSymbol(g, saturated) {
    el('path', {'d': 'M0,20 H14 M0,60 H14 M70,40 H80', 'class': 'electrolab-dc-stroke'}, g);
    el('path', {'d': 'M14,4 V76 L70,40 Z', 'class': 'electrolab-body' + (saturated ? ' dc-led-over' : '')}, g);
    el('path', {'d': 'M19,20 H27 M19,60 H27 M23,56 V64', 'class': 'electrolab-dc-stroke'}, g);
}

/**
 * Draw a three-terminal voltage regulator: a box with the input on the left, the output on the right and gnd below.
 *
 * @param {Element} g node group
 * @param {boolean} limited true when the regulator is in current limit
 */
export function drawRegulatorSymbol(g, limited) {
    el('path', {'d': 'M0,20 H12 M68,20 H80 M40,44 V60', 'class': 'electrolab-dc-stroke'}, g);
    el('rect', {'x': 12, 'y': 4, 'width': 56, 'height': 40, 'rx': 3,
        'class': 'electrolab-body' + (limited ? ' dc-led-over' : '')}, g);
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
    } else if (type === 'NJFET' || type === 'PJFET') {
        drawJfet(g, type === 'PJFET');
    } else {
        drawDiode(g, type, hot);
    }
}

/**
 * Format a value with an SI prefix, for example 4.7 µF or 2.5 kHz.
 *
 * @param {number} value value in the base unit
 * @param {string} unit unit symbol
 * @returns {string}
 */
export function formatSI(value, unit) {
    const prefixes = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
    const abs = Math.abs(value);
    if (abs === 0) {
        return '0 ' + unit;
    }
    const [scale, prefix] = prefixes.find(([k]) => abs >= k * 0.9995) || prefixes[prefixes.length - 1];
    return Number((value / scale).toPrecision(3)) + ' ' + prefix + unit;
}

/**
 * Draw a capacitor: two plates between the leads.
 *
 * @param {Element} g node group
 */
function drawCapacitor(g) {
    el('path', {'d': 'M0,20 H34 M46,20 H80 M34,6 V34 M46,6 V34', 'class': 'electrolab-dc-stroke'}, g);
    el('rect', {'x': 30, 'y': 4, 'width': 20, 'height': 32, 'fill': 'transparent'}, g);
}

/**
 * Draw an inductor: four humps between the leads.
 *
 * @param {Element} g node group
 */
function drawInductor(g) {
    el('path', {'d': 'M0,20 H14 M66,20 H80', 'class': 'electrolab-dc-stroke'}, g);
    el('path', {
        'd': 'M14,20 a6.5,10 0 0 1 13,0 a6.5,10 0 0 1 13,0 a6.5,10 0 0 1 13,0 a6.5,10 0 0 1 13,0',
        'class': 'electrolab-dc-stroke', 'fill': 'none',
    }, g);
    el('rect', {'x': 14, 'y': 6, 'width': 52, 'height': 28, 'fill': 'transparent'}, g);
}

// Glyphs of the wave source, drawn inside its circle (centre 30, 20).
const WAVE_GLYPHS = [
    'M18,20 C22,8 26,8 30,20 C34,32 38,32 42,20',
    'M19,28 V12 H30 V28 H41 V12',
    'M18,26 L24,14 L36,26 L42,14',
    'M19,28 V12 H27 V28 H41',
];

/**
 * Draw a wave generator: a circle with the glyph of its waveform.
 *
 * @param {Element} g node group
 * @param {number} shape 0 sine, 1 square, 2 triangle, 3 pulse
 */
function drawWaveSource(g, shape) {
    el('path', {'d': 'M0,20 H14 M46,20 H60', 'class': 'electrolab-dc-stroke'}, g);
    el('circle', {'cx': 30, 'cy': 20, 'r': 16, 'class': 'electrolab-body'}, g);
    el('path', {'d': WAVE_GLYPHS[shape] || WAVE_GLYPHS[0], 'class': 'electrolab-dc-stroke', 'fill': 'none'}, g);
}

/**
 * Draw the symbol of a capacitor, inductor or wave generator.
 *
 * @param {Element} g node group
 * @param {string} type part type
 * @param {object} p part properties
 */
export function drawReactiveSymbol(g, type, p) {
    if (type === 'CAPACITOR') {
        drawCapacitor(g);
    } else if (type === 'INDUCTOR') {
        drawInductor(g);
    } else {
        drawWaveSource(g, p.shape);
    }
}
