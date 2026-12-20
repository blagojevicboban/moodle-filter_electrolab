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
 * Real generator (battery), temperature dependence of resistors, inductance from the geometry of a coil and the
 * autotransformer. Mirrored by qtype_electrolab\local\part_models.
 *
 * @module     filter_electrolab/engine/parts-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

export const PART_TYPES = ['BATTERY', 'AUTOTRANSFORMER'];
export const PART_PINS = {BATTERY: ['p', 'n'], AUTOTRANSFORMER: ['a', 'tap', 'b']};
export const PART_DEFAULTS = {BATTERY: {emf: 9, rint: 1}, AUTOTRANSFORMER: {l: 1, ratio: 2, k: 0.999, ideal: 0}};
export const PART_RANGES = {
    BATTERY: {emf: [0, 100], rint: [0.001, 10000]},
    AUTOTRANSFORMER: {l: [1e-3, 100], ratio: [1.01, 100], k: [0.01, 0.9999]},
};

// Properties added to parts of the base set.
export const EXTRA_DEFAULTS = {
    RESISTOR: {alpha: 0, temp: 20, beta: 0},
    INDUCTOR: {turns: 0, area: 1e-4, length: 0.1, mur: 1},
};
export const EXTRA_RANGES = {
    RESISTOR: {alpha: [-0.1, 0.1], temp: [-50, 500], beta: [0, 10000]},
    INDUCTOR: {turns: [0, 100000], area: [1e-8, 1], length: [1e-3, 10], mur: [1, 100000]},
};

// Resistor materials: temperature coefficient of the linear law, or the B value of an NTC thermistor.
export const RESISTOR_MODELS = {
    RESISTOR: {
        Cu: {alpha: 0.0039, beta: 0},
        Al: {alpha: 0.004, beta: 0},
        NTC: {alpha: 0, beta: 3950},
        PTC: {alpha: 0.05, beta: 0},
    },
};

// Limits of the values computed from temperature or geometry.
const DERIVED_RANGES = {RESISTOR: [1e-3, 1e9], INDUCTOR: [1e-12, 1000]};
const MU0 = 4e-7 * Math.PI;
const T_REF = 20;
const T_NTC = 298.15;
const KELVIN = 273.15;

/**
 * Resistance at the set temperature: R20 (1 + alpha (t - 20)), or for an NTC part (beta above 0) R25 exp(B (1/T - 1/T25)).
 *
 * @param {object} p resistor properties with defaults applied
 * @returns {number} ohms
 */
export function resistanceAt(p) {
    if (p.beta > 0) {
        return p.resistance * Math.exp(p.beta * (1 / (p.temp + KELVIN) - 1 / T_NTC));
    }
    return p.resistance * (1 + p.alpha * (p.temp - T_REF));
}

/**
 * Inductance of a coil: mu0 mur N^2 A / l when the number of turns is set, otherwise the set value.
 *
 * @param {object} p inductor properties with defaults applied
 * @returns {number} henries
 */
export function inductanceOf(p) {
    return p.turns > 0 ? MU0 * p.mur * p.turns * p.turns * p.area / p.length : p.inductance;
}

/**
 * Whether the value computed from temperature or geometry can be simulated.
 *
 * @param {string} type part type
 * @param {object} p properties with defaults applied
 * @returns {boolean}
 */
export function derivedOk(type, p) {
    const range = DERIVED_RANGES[type];
    if (!range) {
        return true;
    }
    const value = type === 'RESISTOR' ? resistanceAt(p) : inductanceOf(p);
    return value >= range[0] && value <= range[1];
}

/**
 * Replace the temperature and geometry properties of resistors and coils by the resulting value.
 *
 * @param {object} circuit validated circuit
 * @param {function(object): object} propsOf property values of a node with the defaults filled in
 * @returns {object} the same circuit when nothing depends on temperature or geometry, otherwise a modified copy
 */
export function applyDerived(circuit, propsOf) {
    let changed = false;
    const nodes = circuit.nodes.map((node) => {
        if (!EXTRA_DEFAULTS[node.type]) {
            return node;
        }
        const p = propsOf(node);
        const resistor = node.type === 'RESISTOR';
        const key = resistor ? 'resistance' : 'inductance';
        const value = resistor ? resistanceAt(p) : inductanceOf(p);
        if (value === p[key]) {
            return node;
        }
        changed = true;
        const props = {...(node.props || {}), [key]: value};
        Object.keys(EXTRA_DEFAULTS[node.type]).forEach((extra) => delete props[extra]);
        return {...node, props};
    });
    return changed ? {...circuit, nodes} : circuit;
}

/**
 * Whether a part is a two-winding transformer for the solver.
 *
 * @param {object} node circuit node
 * @returns {boolean}
 */
export function isTransformer(node) {
    return node.type === 'TRANSFORMER' || node.type === 'AUTOTRANSFORMER';
}

/**
 * Pins of the two windings, in the order dotted 1, other 1, dotted 2, other 2. The autotransformer is one winding with a
 * tap: the part from `a` to the tap and the part from the tap to `b`.
 *
 * @param {object} node transformer node
 * @returns {string[]}
 */
export function windingPins(node) {
    return node.type === 'AUTOTRANSFORMER' ? ['a', 'tap', 'tap', 'b'] : ['p1', 'p2', 's1', 's2'];
}

/**
 * Two-winding parameters of a transformer. For an autotransformer with total inductance l and ratio n (whole winding to
 * the part between the tap and `b`) the first winding is the series part with l (1 - 1/n)^2 and its ratio to the common
 * part is n - 1.
 *
 * @param {object} node transformer node
 * @param {object} p its properties with defaults applied
 * @returns {{l1: number, ratio: number, k: number, ideal: number}}
 */
export function windingProps(node, p) {
    if (node.type !== 'AUTOTRANSFORMER') {
        return p;
    }
    const share = 1 - 1 / p.ratio;
    return {l1: p.l * share * share, ratio: p.ratio - 1, k: p.k, ideal: p.ideal};
}
