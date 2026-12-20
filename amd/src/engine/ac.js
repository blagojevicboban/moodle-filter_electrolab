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
 * ElectroLab AC solver: complex modified nodal analysis of a linear circuit at one frequency (phasors, peak values),
 * frequency sweeps with -3 dB points, see docs/SEMANTICS.md.
 *
 * @module     filter_electrolab/engine/ac
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {validateCircuit, prepare, propsOf, biasPoint, expandCircuit} from './dc';
import {opampGain, opampPole} from './opamp';
import {meterCurrent} from './instruments-lazy';
import {REG_ON, REG_DROPOUT} from './regulator-lazy';
import {isTransformer, windingPins, windingProps} from './parts-lazy';
import {DEPENDENT_PINS, DEPENDENT_BRANCH_PINS, stampDependent, dependentCurrent} from './dependent-lazy';

export const MAX_POINTS = 2000;
export const F_MIN = 0.001;
export const F_MAX = 1e9;
const GMIN = 1e-12;
const G_CLOSED = 1000;
const PIVOT_EPS = 1e-30;
const ONE_OVER_SQRT2 = Math.SQRT1_2;
// Parts that cannot be linearised (piecewise linear or state models without a small-signal form).
const NONLINEAR = ['LED', 'SCR', 'TRIAC', 'DIAC', 'LOGIC_GATE'];
// Parts that need the DC operating point before the small-signal analysis.
const BIASED = ['DIODE', 'SCHOTTKY', 'ZENER', 'PHOTODIODE', 'NPN', 'PNP', 'NMOS', 'PMOS', 'NJFET', 'PJFET', 'OPAMP', 'REGULATOR'];
// Line pairs of the line voltages of a three-phase part.
const SIDES_AB = [['a', 'b'], ['b', 'c'], ['c', 'a']];
// Parts read as the voltage across a pin pair and the current of their branch row.
const BRANCH_READINGS = {INDUCTOR: ['a', 'b'], AMMETER: ['p', 'n'], WATTMETER: ['vp', 'vn'], REGULATOR: ['out', 'gnd']};
// Sources: the branch current flows into pin p, the reading is the current delivered there.
const SOURCES = ['VOLTAGE_SOURCE', 'WAVE_SOURCE', 'BATTERY'];

// Parts that carry a branch current row, with the pins of their first current.
const BRANCH_PINS = {
    VOLTAGE_SOURCE: ['p', 'n'], WAVE_SOURCE: ['p', 'n'], AMMETER: ['p', 'n'], WATTMETER: ['ip', 'in'],
    INDUCTOR: ['a', 'b'], TRANSFORMER: ['p1', 'p2'], OPAMP: ['out', null], REGULATOR: ['in', 'out'],
    BATTERY: ['p', 'n'], AUTOTRANSFORMER: ['a', 'tap'], ...DEPENDENT_BRANCH_PINS,
};

/**
 * Round to 9 significant digits after the decimal point and normalise -0 to 0.
 *
 * @param {number} v number
 * @returns {number}
 */
function round9(v) {
    const r = Math.round(v * 1e9) / 1e9;
    return r === 0 ? 0 : r;
}

/**
 * Round to a relative precision of 9 significant digits (magnitudes span many decades).
 *
 * @param {number} v number
 * @returns {number}
 */
function sig9(v) {
    if (v === 0 || !Number.isFinite(v)) {
        return v === 0 ? 0 : v;
    }
    return Number(v.toPrecision(9));
}

/**
 * Check the analysis settings.
 *
 * @param {object} opts {frequency} for one frequency, {fstart, fstop, perDecade, out, ref} for a sweep
 * @returns {string|null} error code or null
 */
export function validateOptions(opts) {
    const ok = (v) => typeof v === 'number' && Number.isFinite(v) && v >= F_MIN && v <= F_MAX;
    if (!opts) {
        return 'bad_ac';
    }
    if (opts.type === 'sweep') {
        if (!ok(opts.fstart) || !ok(opts.fstop) || opts.fstart >= opts.fstop || !opts.out) {
            return 'bad_ac';
        }
        const perDecade = opts.perDecade === undefined ? 20 : opts.perDecade;
        if (!Number.isInteger(perDecade) || perDecade < 1 ||
                Math.round(Math.log10(opts.fstop / opts.fstart) * perDecade) + 1 > MAX_POINTS) {
            return 'too_many_points';
        }
        return null;
    }
    return ok(opts.frequency) ? null : 'bad_ac';
}

/**
 * Solve a complex linear system by Gaussian elimination with partial pivoting.
 *
 * @param {number[][]} re real parts of the matrix (modified)
 * @param {number[][]} im imaginary parts of the matrix (modified)
 * @param {number[]} br real parts of the right-hand side (modified)
 * @param {number[]} bi imaginary parts of the right-hand side (modified)
 * @returns {{re: number[], im: number[]}|null} solution or null for a singular matrix
 */
function solveComplex(re, im, br, bi) {
    const n = br.length;
    for (let col = 0; col < n; col++) {
        let best = col;
        let bestMag = Math.hypot(re[col][col], im[col][col]);
        for (let r = col + 1; r < n; r++) {
            const m = Math.hypot(re[r][col], im[r][col]);
            if (m > bestMag) {
                best = r;
                bestMag = m;
            }
        }
        if (bestMag < PIVOT_EPS) {
            return null;
        }
        if (best !== col) {
            [re[col], re[best]] = [re[best], re[col]];
            [im[col], im[best]] = [im[best], im[col]];
            [br[col], br[best]] = [br[best], br[col]];
            [bi[col], bi[best]] = [bi[best], bi[col]];
        }
        const pr = re[col][col];
        const pi = im[col][col];
        const den = pr * pr + pi * pi;
        for (let r = col + 1; r < n; r++) {
            // Factor = a[r][col] / pivot.
            const fr = (re[r][col] * pr + im[r][col] * pi) / den;
            const fi = (im[r][col] * pr - re[r][col] * pi) / den;
            if (fr === 0 && fi === 0) {
                continue;
            }
            for (let c = col; c < n; c++) {
                re[r][c] -= fr * re[col][c] - fi * im[col][c];
                im[r][c] -= fr * im[col][c] + fi * re[col][c];
            }
            br[r] -= fr * br[col] - fi * bi[col];
            bi[r] -= fr * bi[col] + fi * br[col];
        }
    }
    const xr = new Array(n).fill(0);
    const xi = new Array(n).fill(0);
    for (let r = n - 1; r >= 0; r--) {
        let sr = br[r];
        let si = bi[r];
        for (let c = r + 1; c < n; c++) {
            sr -= re[r][c] * xr[c] - im[r][c] * xi[c];
            si -= re[r][c] * xi[c] + im[r][c] * xr[c];
        }
        const pr = re[r][r];
        const pi = im[r][r];
        const den = pr * pr + pi * pi;
        xr[r] = (sr * pr + si * pi) / den;
        xi[r] = (si * pr - sr * pi) / den;
    }
    return {re: xr, im: xi};
}

/**
 * Phasor of a value: rectangular and polar (peak magnitude, angle in degrees).
 *
 * @param {number} re real part
 * @param {number} im imaginary part
 * @returns {{re: number, im: number, mag: number, deg: number}}
 */
function phasor(re, im) {
    const mag = Math.hypot(re, im);
    return {
        re: sig9(re), im: sig9(im), mag: sig9(mag), deg: mag < 1e-15 ? 0 : round9(Math.atan2(im, re) * 180 / Math.PI),
    };
}

/**
 * Complex multiplication.
 *
 * @param {number[]} a [re, im]
 * @param {number[]} b [re, im]
 * @returns {number[]}
 */
function mul(a, b) {
    return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
}

/**
 * Complex division.
 *
 * @param {number[]} a [re, im]
 * @param {number[]} b [re, im]
 * @returns {number[]}
 */
function div(a, b) {
    const den = b[0] * b[0] + b[1] * b[1];
    return [(a[0] * b[0] + a[1] * b[1]) / den, (a[1] * b[0] - a[0] * b[1]) / den];
}

/**
 * DC operating point of the semiconductors and op-amps of a circuit, null when it has none.
 *
 * @param {object} circuit validated, expanded circuit
 * @returns {{status: string, small: Map, saturated: string[]}|null}
 */
function operatingPoint(circuit) {
    return circuit.nodes.some((n) => BIASED.includes(n.type)) ? biasPoint(circuit) : null;
}

/**
 * Error code for circuits an AC analysis cannot handle (LED, non-sine sources), or null.
 *
 * @param {object} circuit validated, expanded circuit
 * @returns {string|null}
 */
function unsupportedError(circuit) {
    if (circuit.nodes.some((n) => NONLINEAR.includes(n.type))) {
        return 'nonlinear_ac';
    }
    return onlySine(circuit) ? null : 'ac_shape';
}

/**
 * Stamp the real small-signal conductances of a semiconductor into the real part of the AC matrix.
 *
 * @param {number[][]} are real part of the matrix
 * @param {Function} net node and pin name to net index
 * @param {object} node circuit node
 * @param {Array<{pin: string, terms: Array<{p: string, n: string, g: number}>}>} rows rows of smallSignalRows()
 */
function stampSmallSignal(are, net, node, rows) {
    rows.forEach(({pin, terms}) => {
        const row = net(node, pin);
        if (row <= 0) {
            return;
        }
        terms.forEach((t) => {
            const [np, nn] = [net(node, t.p), net(node, t.n)];
            if (np > 0) {
                are[row - 1][np - 1] += t.g;
            }
            if (nn > 0) {
                are[row - 1][nn - 1] -= t.g;
            }
        });
    });
}

/**
 * Assemble and solve the AC system.
 *
 * @param {object} circuit validated circuit
 * @param {object} setup result of prepare()
 * @param {number} freq frequency in hertz
 * @param {{small: Map<string, Array>}|null} bias operating point of the semiconductors, or null when there are none
 * @returns {{netRe: number[], netIm: number[], cur: Map<string, number[][]>}|null} node and branch phasors or null if singular
 */
function solveAt(circuit, setup, freq, bias) {
    const {pinNet, netCount} = setup;
    const w = 2 * Math.PI * freq;
    const rows = [];
    circuit.nodes.forEach((node) => {
        if (BRANCH_PINS[node.type]) {
            rows.push({node, row: netCount + rows.length, extra: isTransformer(node) ? netCount + rows.length + 1 : -1});
            if (isTransformer(node)) {
                rows.push({node, row: -1, extra: -1});
            }
        }
    });
    const size = netCount + rows.length;
    const are = Array.from({length: size}, () => new Array(size).fill(0));
    const aim = Array.from({length: size}, () => new Array(size).fill(0));
    const br = new Array(size).fill(0);
    const bi = new Array(size).fill(0);
    const net = (node, pin) => pinNet.get(node.id + ':' + pin);
    // Admittance y = g + jb between two nets (net 0 is ground and has no row).
    const admit = (na, nb, g, b) => {
        [[na, na, 1], [nb, nb, 1], [na, nb, -1], [nb, na, -1]].forEach(([r, c, sign]) => {
            if (r > 0 && c > 0) {
                are[r - 1][c - 1] += sign * g;
                aim[r - 1][c - 1] += sign * b;
            }
        });
    };
    // Current of a branch row enters net na and leaves net nb; row equation V(na) - V(nb) - ... = rhs.
    const coupleNets = (na, nb, col) => {
        if (na > 0) {
            are[na - 1][col] += 1;
        }
        if (nb > 0) {
            are[nb - 1][col] -= 1;
        }
    };
    const voltageRow = (row, na, nb, sign = 1) => {
        if (na > 0) {
            are[row][na - 1] += sign;
        }
        if (nb > 0) {
            are[row][nb - 1] -= sign;
        }
    };
    for (let i = 0; i < netCount; i++) {
        are[i][i] += GMIN;
    }
    circuit.nodes.filter((n) => n.type === 'VCCS').forEach((n) => stampDependent(are, pinNet, n, propsOf(n)));
    circuit.nodes.forEach((node) => {
        const p = propsOf(node);
        switch (node.type) {
            case 'RESISTOR':
            case 'LAMP':
                admit(net(node, 'a'), net(node, 'b'), 1 / p.resistance, 0);
                break;
            case 'POTENTIOMETER':
                admit(net(node, 'a'), net(node, 'w'), 1 / Math.max(p.resistance * p.position, 0.001), 0);
                admit(net(node, 'w'), net(node, 'b'), 1 / Math.max(p.resistance * (1 - p.position), 0.001), 0);
                break;
            case 'CAPACITOR':
                admit(net(node, 'a'), net(node, 'b'), 0, w * p.capacitance);
                break;
            case 'SWITCH':
            case 'SWITCH_TIMED':
                if (p.closed === 1) {
                    admit(net(node, 'a'), net(node, 'b'), G_CLOSED, 0);
                }
                break;
            case 'SWITCH_SPDT':
                admit(net(node, 'c'), net(node, p.pos === 0 ? 'a' : 'b'), G_CLOSED, 0);
                break;
            case 'VOLTMETER':
                admit(net(node, 'p'), net(node, 'n'), meterCurrent(1, p.rv), 0);
                break;
            case 'FUSE':
                admit(net(node, 'a'), net(node, 'b'), G_CLOSED, 0);
                break;
            default:
                if (bias && bias.small.has(node.id)) {
                    stampSmallSignal(are, net, node, bias.small.get(node.id));
                }
                break;
        }
    });
    rows.forEach((entry) => {
        const {node, row} = entry;
        if (row < 0) {
            return;
        }
        const p = propsOf(node);
        if (isTransformer(node)) {
            const [p1, p2, s1, s2] = windingPins(node).map((pin) => net(node, pin));
            const t = windingProps(node, p);
            const r2 = row + 1;
            coupleNets(p1, p2, row);
            coupleNets(s1, s2, r2);
            if (t.ideal === 1) {
                // V1 = n V2 and n I1 + I2 = 0 (no losses, no magnetising current).
                voltageRow(row, p1, p2, 1);
                voltageRow(row, s1, s2, -t.ratio);
                are[r2][row] += t.ratio;
                are[r2][r2] += 1;
            } else {
                const l1 = t.l1;
                const l2 = t.l1 / (t.ratio * t.ratio);
                const m = t.k * Math.sqrt(l1 * l2);
                voltageRow(row, p1, p2, 1);
                aim[row][row] -= w * l1;
                aim[row][r2] -= w * m;
                voltageRow(r2, s1, s2, 1);
                aim[r2][row] -= w * m;
                aim[r2][r2] -= w * l2;
            }
            return;
        }
        if (node.type === 'OPAMP') {
            // V(out) - G (V(inp) - V(inn)) = 0 with G = A / (1 + j w / wp): the single-pole open-loop gain.
            const [inp, inn, out] = ['inp', 'inn', 'out'].map((pin) => net(node, pin));
            const pole = opampPole(p);
            const x = pole > 0 ? w / pole : 0;
            const gr = opampGain(p) / (1 + x * x);
            const gi = -opampGain(p) * x / (1 + x * x);
            coupleNets(out, 0, row);
            voltageRow(row, out, 0, 1);
            [[inp, 1], [inn, -1]].forEach(([n, sign]) => {
                if (n > 0) {
                    are[row][n - 1] -= sign * gr;
                    aim[row][n - 1] -= sign * gi;
                }
            });
            return;
        }
        if (node.type === 'REGULATOR') {
            // Small signal: regulating holds out against gnd, dropout holds out against in, otherwise no signal current.
            const [vin, vgnd, vout] = ['in', 'gnd', 'out'].map((pin) => net(node, pin));
            coupleNets(vin, vout, row);
            const state = bias && bias.regs ? bias.regs.get(node.id) : REG_ON;
            if (state === REG_ON) {
                voltageRow(row, vout, vgnd, 1);
            } else if (state === REG_DROPOUT) {
                voltageRow(row, vout, vin, 1);
            } else {
                are[row][row] = 1;
            }
            return;
        }
        const [pinP, pinN] = BRANCH_PINS[node.type];
        const np = net(node, pinP);
        const nn = net(node, pinN);
        coupleNets(np, nn, row);
        voltageRow(row, np, nn, 1);
        stampDependent(are, pinNet, node, p, row);
        if (node.type === 'AMMETER') {
            are[row][row] -= p.ri;
        } else if (node.type === 'BATTERY') {
            // Small signal: the EMF is constant, only the internal resistance remains.
            are[row][row] -= p.rint;
        } else if (node.type === 'INDUCTOR') {
            aim[row][row] -= w * p.inductance;
        } else if (node.type === 'WAVE_SOURCE') {
            const ph = p.phase * Math.PI / 180;
            br[row] = p.amplitude * Math.cos(ph);
            bi[row] = p.amplitude * Math.sin(ph);
        }
    });
    const sol = solveComplex(are, aim, br, bi);
    if (!sol) {
        return null;
    }
    const cr = new Map();
    rows.forEach(({node, row}) => {
        if (row >= 0) {
            cr.set(node.id, [[sol.re[row], sol.im[row]]]);
            if (isTransformer(node)) {
                cr.get(node.id).push([sol.re[row + 1], sol.im[row + 1]]);
            }
        }
    });
    return {netRe: sol.re.slice(0, netCount), netIm: sol.im.slice(0, netCount), cur: cr};
}

/**
 * Power quantities from a complex power.
 *
 * @param {number[]} s [P, Q] active and reactive power in watts and vars
 * @returns {{p: number, q: number, s: number, pf: number}}
 */
function powerOf(s) {
    const apparent = Math.hypot(s[0], s[1]);
    // Solver noise (a billionth of the apparent power) is dropped so that balanced systems show exactly zero reactive power.
    const clean = (x) => (Math.abs(x) < 1e-9 * apparent ? 0 : x);
    return {p: sig9(clean(s[0])), q: sig9(clean(s[1])), s: sig9(apparent), pf: apparent < 1e-15 ? 1 : round9(s[0] / apparent)};
}

/**
 * Whether the source phasors of the circuit are all sine waves.
 *
 * @param {object} circuit validated circuit
 * @returns {boolean}
 */
function onlySine(circuit) {
    return circuit.nodes.every((n) => n.type !== 'WAVE_SOURCE' || propsOf(n).shape === 0);
}

/**
 * Measurements of every part at one frequency from a solution.
 *
 * @param {object} circuit validated circuit
 * @param {object} setup result of prepare()
 * @param {number} freq frequency in hertz
 * @param {object} sol result of solveAt()
 * @returns {object} {voltages, currents, impedances, powers, pinVoltages} phasors by part id
 */
function readAll(circuit, setup, freq, sol) {
    const w = 2 * Math.PI * freq;
    const vNet = (net) => (net === 0 ? [0, 0] : [sol.netRe[net - 1], sol.netIm[net - 1]]);
    const out = {voltages: {}, currents: {}, impedances: {}, powers: {}, pinVoltages: {}};
    setup.pinNet.forEach((net, key) => {
        const v = vNet(net);
        out.pinVoltages[key] = phasor(v[0], v[1]);
    });
    circuit.nodes.filter((n) => n.type === 'OPAMP').forEach((node) => {
        const branch = sol.cur.get(node.id)[0];
        const v = vNet(setup.pinNet.get(node.id + ':out'));
        out.voltages[node.id] = phasor(v[0], v[1]);
        out.currents[node.id] = phasor(-branch[0], -branch[1]);
        // Output power the op-amp delivers into the circuit: S = V I* / 2.
        out.powers[node.id] = powerOf([(v[0] * -branch[0] + v[1] * -branch[1]) / 2, (v[1] * -branch[0] - v[0] * -branch[1]) / 2]);
    });
    circuit.nodes.forEach((node) => {
        const p = propsOf(node);
        const vOf = (pa, pb) => {
            const a = vNet(setup.pinNet.get(node.id + ':' + pa));
            const b = vNet(setup.pinNet.get(node.id + ':' + pb));
            return [a[0] - b[0], a[1] - b[1]];
        };
        let v = null;
        let i = null;
        const branch = sol.cur.get(node.id);
        if (BRANCH_READINGS[node.type]) {
            v = vOf(...BRANCH_READINGS[node.type]);
            i = branch[0];
        } else if (SOURCES.includes(node.type)) {
            v = vOf('p', 'n');
            i = [-branch[0][0], -branch[0][1]];
        } else if (DEPENDENT_PINS[node.type]) {
            v = vOf('p', 'n');
            const control = vOf('cp', 'cn');
            const own = branch ? branch[0] : [0, 0];
            i = [0, 1].map((part) => dependentCurrent(node, p, control[part], own[part]));
        } else if (isTransformer(node)) {
            const [p1, p2, s1, s2] = windingPins(node);
            v = vOf(p1, p2);
            i = branch[0];
            out.voltages[node.id + ':s'] = phasor(...vOf(s1, s2));
            out.currents[node.id + ':s'] = phasor(...branch[1]);
        }
        switch (node.type) {
            case 'RESISTOR':
            case 'LAMP':
                v = vOf('a', 'b');
                i = [v[0] / p.resistance, v[1] / p.resistance];
                break;
            case 'POTENTIOMETER':
                v = vOf('a', 'b');
                i = [vOf('a', 'w')[0] / Math.max(p.resistance * p.position, 0.001),
                    vOf('a', 'w')[1] / Math.max(p.resistance * p.position, 0.001)];
                break;
            case 'CAPACITOR':
                v = vOf('a', 'b');
                i = mul([0, w * p.capacitance], v);
                break;
            case 'VOLTMETER':
                v = vOf('p', 'n');
                i = [meterCurrent(v[0], p.rv), meterCurrent(v[1], p.rv)];
                break;
            case 'SWITCH':
            case 'SWITCH_TIMED':
            case 'FUSE':
                v = vOf('a', 'b');
                i = (node.type === 'FUSE' || p.closed === 1) ? [v[0] * G_CLOSED, v[1] * G_CLOSED] : [0, 0];
                break;
            default:
                if (!v) {
                    return;
                }
                break;
        }
        out.voltages[node.id] = phasor(v[0], v[1]);
        out.currents[node.id] = phasor(i[0], i[1]);
        if (['RESISTOR', 'LAMP', 'CAPACITOR', 'INDUCTOR', 'POTENTIOMETER', 'SWITCH', 'FUSE'].includes(node.type)) {
            const iMag = Math.hypot(i[0], i[1]);
            if (iMag > 1e-15) {
                const z = div(v, i);
                out.impedances[node.id] = {re: sig9(z[0]), im: sig9(z[1]), mag: sig9(Math.hypot(z[0], z[1])),
                    deg: round9(Math.atan2(z[1], z[0]) * 180 / Math.PI)};
            }
        }
        // Complex power S = V I* / 2 (peak phasors): P active, Q reactive, S apparent.
        const sRe = (v[0] * i[0] + v[1] * i[1]) / 2;
        const sIm = (v[1] * i[0] - v[0] * i[1]) / 2;
        const apparent = Math.hypot(sRe, sIm);
        out.powers[node.id] = {
            p: sig9(sRe), q: sig9(sIm), s: sig9(apparent), pf: apparent < 1e-15 ? 1 : round9(sRe / apparent),
        };
    });
    return out;
}

/**
 * Add the line and phase quantities of the three-phase parts to the result tables. Keys are `ID:a` (phase voltage, line
 * current, phase power), `ID:ab` (line voltage), `ID:pa` (phase current) and `ID:n` (neutral current) or `ID:total`.
 *
 * @param {object[]} parts descriptions of the expanded parts (id, kind, delta, tags, map) from expandCircuit()
 * @param {object} res result of the analysis: voltages, currents, powers and pinVoltages are extended in place
 */
function addThreePhase(parts, res) {
    const cplx = (ph) => [ph.re, ph.im];
    const zero = [0, 0];
    const sub = (x, y) => [x[0] - y[0], x[1] - y[1]];
    const add = (x, y) => [x[0] + y[0], x[1] + y[1]];
    parts.forEach(({id, kind, delta, tags, map}) => {
        const pin = (line) => cplx(res.pinVoltages[map[line]]);
        const names = ['a', 'b', 'c'];
        // Voltage across and current through every phase element or winding (current from the first pin to the second pin).
        const phaseV = [];
        const phaseI = [];
        const phaseS = [];
        tags.forEach((tag, k) => {
            if (kind === 'source') {
                phaseV.push(delta ? sub(pin(names[k]), pin(names[(k + 1) % 3])) : sub(pin(names[k]), pin('n')));
                phaseI.push(cplx(res.currents[id + '_' + tag]));
                phaseS.push([res.powers[id + '_' + tag].p, res.powers[id + '_' + tag].q]);
            } else {
                const elems = ['r', 'l', 'c'].map((t) => id + '_' + t + tag).filter((eid) => res.currents[eid]);
                phaseV.push(delta ? sub(pin(names[k]), pin(names[(k + 1) % 3])) : sub(pin(names[k]), pin('n')));
                phaseI.push(cplx(res.currents[elems[0]]));
                phaseS.push(elems.reduce((acc, eid) => [acc[0] + res.powers[eid].p, acc[1] + res.powers[eid].q], [0, 0]));
            }
        });
        // Line current from the source side into the lines: the source delivers, the load absorbs the same direction.
        const lineI = names.map((nm, k) => (delta ? sub(phaseI[k], phaseI[(k + 2) % 3]) : phaseI[k]));
        const lineV = SIDES_AB.map(([x, y]) => sub(pin(x), pin(y)));
        names.forEach((nm, k) => {
            res.voltages[id + ':' + nm] = phasor(...phaseV[k]);
            res.currents[id + ':' + nm] = phasor(...lineI[k]);
            res.currents[id + ':p' + nm] = phasor(...phaseI[k]);
            res.voltages[id + ':' + SIDES_AB[k].join('')] = phasor(...lineV[k]);
            res.powers[id + ':' + nm] = powerOf(phaseS[k]);
        });
        // The neutral current is the sum of the line currents; solver noise below 1e-7 of the largest line current is dropped.
        const neutral = lineI.reduce(add, zero);
        const biggest = Math.max(...lineI.map((x) => Math.hypot(...x)));
        res.currents[id + ':n'] = Math.hypot(...neutral) < 1e-7 * biggest ? phasor(0, 0) : phasor(...neutral);
        res.powers[id + ':total'] = powerOf(phaseS.reduce(add, zero));
    });
}

/**
 * Reading of an LCR meter: every source of the circuit is switched off, a test voltage of the meter frequency is applied to
 * its pins and the impedance seen there is reported as a series resistance and a capacitance or inductance.
 *
 * @param {object} input circuit (electrolab-v1)
 * @param {string} id LCR meter node id
 * @returns {object} {status, frequency, r, x, mag, deg, capacitance, inductance}; status ok, open or an analysis error
 */
export function lcrReading(input, id) {
    const error = validateCircuit(input);
    const meter = error ? null : input.nodes.find((n) => n.id === id && n.type === 'LCR_METER');
    if (!meter) {
        return {status: 'invalid', error: error || 'bad_ac'};
    }
    const f = propsOf(meter).f;
    const off = {
        VOLTAGE_SOURCE: {voltage: 0}, CURRENT_SOURCE: {current: 0}, BATTERY: {emf: 0},
        WAVE_SOURCE: {amplitude: 0, offset: 0, shape: 0},
    };
    const expanded = expandCircuit(input);
    const test = id + '.test';
    const circuit = {
        ...expanded,
        nodes: expanded.nodes.map((n) => (off[n.type] ? {...n, props: {...(n.props || {}), ...off[n.type]}} : n))
            .concat([{id: test, type: 'WAVE_SOURCE', props: {shape: 0, amplitude: 1, offset: 0, frequency: f, phase: 0}}]),
        wires: expanded.wires.concat([{id: test + '.p', from: test + ':p', to: id + ':p'},
            {id: test + '.n', from: test + ':n', to: id + ':n'}]),
    };
    if (circuit.nodes.some((n) => NONLINEAR.includes(n.type))) {
        return {status: 'invalid', error: 'nonlinear_ac'};
    }
    if (!onlySine(circuit)) {
        return {status: 'invalid', error: 'ac_shape'};
    }
    const setup = prepare(circuit, false);
    if (!setup) {
        return {status: 'no_ground'};
    }
    const bias = operatingPoint(circuit);
    if (bias && bias.status !== 'ok') {
        return {status: bias.status};
    }
    const sol = solveAt(circuit, setup, f, bias);
    if (!sol) {
        return {status: 'short_circuit'};
    }
    // The raw branch current: the rounded readings would be too coarse for a few picofarads. The test voltage is 1 V.
    const branch = sol.cur.get(test)[0];
    const i = [-branch[0], -branch[1]];
    if (Math.hypot(...i) < 1e-10) {
        return {status: 'open'};
    }
    const [r, x] = div([1, 0], i);
    const mag = Math.hypot(r, x);
    const reactive = Math.abs(x) > 1e-6 * mag;
    const w = 2 * Math.PI * f;
    return {
        status: 'ok', frequency: f, r: Math.abs(r) > 1e-6 * mag ? sig9(r) : 0, x: reactive ? sig9(x) : 0, mag: sig9(mag),
        deg: round9(Math.atan2(x, r) * 180 / Math.PI),
        capacitance: reactive && x < 0 ? sig9(-1 / (w * x)) : null, inductance: reactive && x > 0 ? sig9(x / w) : null,
    };
}

/**
 * Analyse a circuit at one frequency.
 *
 * @param {object} input circuit (electrolab-v1)
 * @param {{frequency: number}} opts analysis settings
 * @returns {object} {status, frequency, voltages, currents, impedances, powers, pinVoltages}
 */
export function analyzeAc(input, opts) {
    const empty = (status) => ({status, frequency: opts ? opts.frequency : 0, voltages: {}, currents: {}, impedances: {},
        powers: {}, pinVoltages: {}});
    const error = validateCircuit(input) || validateOptions({type: 'point', ...opts});
    if (error) {
        return {...empty('invalid'), error};
    }
    const circuit = expandCircuit(input);
    if (circuit.nodes.some((n) => NONLINEAR.includes(n.type))) {
        return {...empty('invalid'), error: 'nonlinear_ac'};
    }
    if (!onlySine(circuit)) {
        return {...empty('invalid'), error: 'ac_shape'};
    }
    const setup = prepare(circuit, false);
    if (!setup) {
        return empty('no_ground');
    }
    const bias = operatingPoint(circuit);
    if (bias && bias.status !== 'ok') {
        return empty(bias.status);
    }
    const sol = solveAt(circuit, setup, opts.frequency, bias);
    if (!sol) {
        return empty('short_circuit');
    }
    const res = {...empty('ok'), ...readAll(circuit, setup, opts.frequency, sol)};
    if (bias && bias.saturated.length) {
        res.saturated = bias.saturated;
    }
    if (circuit.meta && circuit.meta.three) {
        addThreePhase(circuit.meta.three, res);
    }
    return res;
}

/**
 * Phasor [re, im] of a signal specification, from a full result.
 *
 * @param {object} res result of analyzeAc
 * @param {string} spec v:ID (voltage across a part), i:ID (current), n:ID:PIN (pin potential), v:ID:s (secondary of a
 *     transformer), v:ID:ab / i:ID:pa / i:ID:n (three-phase parts)
 * @returns {object|null} phasor or null when unknown
 */
export function phasorOf(res, spec) {
    const [kind, id, pin] = String(spec).split(':');
    if (kind === 'n') {
        return res.pinVoltages[id + ':' + pin] || null;
    }
    const table = {v: res.voltages, i: res.currents}[kind];
    const key = pin ? id + ':' + pin : id;
    return table && table[key] ? table[key] : null;
}

/**
 * Frequencies of a logarithmic sweep.
 *
 * @param {number} fstart first frequency
 * @param {number} fstop last frequency
 * @param {number} perDecade points per decade
 * @returns {number[]}
 */
export function sweepFrequencies(fstart, fstop, perDecade) {
    const n = Math.round(Math.log10(fstop / fstart) * perDecade);
    const out = [];
    for (let k = 0; k <= n; k++) {
        out.push(sig9(fstart * Math.pow(10, k / perDecade)));
    }
    out[out.length - 1] = fstop;
    return out;
}

/**
 * Crossings of a level by a gain curve, interpolated linearly in log frequency and in gain.
 *
 * @param {number[]} f frequencies
 * @param {number[]} g gain values
 * @param {number} level threshold
 * @returns {number[]} crossing frequencies in increasing order
 */
function levelCrossings(f, g, level) {
    const out = [];
    for (let k = 1; k < g.length; k++) {
        if ((g[k - 1] - level) * (g[k] - level) < 0 || (g[k] === level && g[k - 1] !== level)) {
            const x = (level - g[k - 1]) / (g[k] - g[k - 1]);
            out.push(f[k - 1] * Math.pow(f[k] / f[k - 1], x));
        }
    }
    return out;
}

/**
 * Frequency sweep: gain and phase of an output signal relative to a reference (default: the first AC source), Bode data,
 * -3 dB frequencies, resonance peak, bandwidth and quality factor.
 *
 * @param {object} input circuit
 * @param {{fstart: number, fstop: number, perDecade: number, out: string, ref: string}} opts sweep settings
 * @returns {object} {status, f, gain, db, phase, cutoffs, peak, bandwidth, q}
 */
export function sweepAc(input, opts) {
    const base = {status: 'invalid', f: [], gain: [], db: [], phase: [], cutoffs: [], peak: null, bandwidth: null, q: null};
    const error = validateCircuit(input) || validateOptions({...opts, type: 'sweep'});
    if (error) {
        return {...base, error};
    }
    const circuit = expandCircuit(input);
    const unsupported = unsupportedError(circuit);
    if (unsupported) {
        return {...base, error: unsupported};
    }
    const setup = prepare(circuit, false);
    if (!setup) {
        return {...base, status: 'no_ground'};
    }
    const ref = sweepReference(circuit, opts);
    if (!ref) {
        return {...base, error: 'no_source'};
    }
    const bias = operatingPoint(circuit);
    if (bias && bias.status !== 'ok') {
        return {...base, status: bias.status};
    }
    const freqs = sweepFrequencies(opts.fstart, opts.fstop, opts.perDecade === undefined ? 20 : opts.perDecade);
    const out = {...base, status: 'ok', f: freqs, ...(bias && bias.saturated.length ? {saturated: bias.saturated} : {})};
    let lastPhase = 0;
    for (const freq of freqs) {
        const sol = solveAt(circuit, setup, freq, bias);
        if (!sol) {
            return {...base, status: 'short_circuit', f: freqs};
        }
        const res = readAll(circuit, setup, freq, sol);
        if (circuit.meta && circuit.meta.three) {
            addThreePhase(circuit.meta.three, res);
        }
        const num = phasorOf(res, opts.out);
        const den = phasorOf(res, ref);
        if (!num || !den || den.mag < 1e-15) {
            return {...base, error: 'bad_signal'};
        }
        const q = div([num.re, num.im], [den.re, den.im]);
        const mag = Math.hypot(q[0], q[1]);
        const deg = unwrapPhase(Math.atan2(q[1], q[0]) * 180 / Math.PI, lastPhase);
        lastPhase = deg;
        out.gain.push(sig9(mag));
        out.db.push(mag > 0 ? round9(20 * Math.log10(mag)) : -400);
        out.phase.push(round9(deg));
    }
    return summarize(out);
}

/**
 * Reference signal of a sweep: the one named in the options, else the voltage of the first generator.
 *
 * @param {object} circuit validated, expanded circuit
 * @param {object} opts sweep settings
 * @returns {string|null}
 */
function sweepReference(circuit, opts) {
    const source = circuit.nodes.find((n) => n.type === 'WAVE_SOURCE');
    return opts.ref || (source ? 'v:' + source.id : null);
}

/**
 * Shift a phase by whole turns so that it lies within half a turn of the previous one (continuous phase curve).
 *
 * @param {number} deg phase in degrees
 * @param {number} previous previous phase in degrees
 * @returns {number}
 */
function unwrapPhase(deg, previous) {
    let out = deg;
    while (out - previous > 180) {
        out -= 360;
    }
    while (out - previous < -180) {
        out += 360;
    }
    return out;
}

/**
 * Add the resonance peak, the -3 dB frequencies, the bandwidth and Q to a sweep.
 *
 * @param {object} out sweep with f and gain filled in
 * @returns {object} the same sweep with peak, cutoffs, bandwidth and q
 */
function summarize(out) {
    const freqs = out.f;
    const top = Math.max(...out.gain);
    const peakAt = out.gain.indexOf(top);
    out.peak = {f: freqs[peakAt], gain: sig9(top), db: round9(20 * Math.log10(top))};
    out.cutoffs = levelCrossings(freqs, out.gain, top * ONE_OVER_SQRT2).map(sig9);
    if (out.cutoffs.length >= 2 && peakAt > 0 && peakAt < freqs.length - 1) {
        const [lo, hi] = [out.cutoffs[0], out.cutoffs[out.cutoffs.length - 1]];
        out.bandwidth = sig9(hi - lo);
        out.q = sig9(freqs[peakAt] / (hi - lo));
    }
    return out;
}

/**
 * Value of a sweep measurement.
 *
 * @param {object} sweep result of sweepAc
 * @param {string} what gain, db, phase (at a frequency), f3db (first -3 dB frequency), fpeak, bandwidth, q
 * @param {number} at frequency for gain, db and phase
 * @returns {number|null}
 */
export function sweepMeasure(sweep, what, at = 0) {
    if (sweep.status !== 'ok') {
        return null;
    }
    const pick = (series) => {
        const f = sweep.f;
        if (at <= f[0]) {
            return series[0];
        }
        if (at >= f[f.length - 1]) {
            return series[f.length - 1];
        }
        let k = 1;
        while (f[k] < at) {
            k++;
        }
        const x = Math.log(at / f[k - 1]) / Math.log(f[k] / f[k - 1]);
        return series[k - 1] + (series[k] - series[k - 1]) * x;
    };
    switch (what) {
        case 'gain':
            return pick(sweep.gain);
        case 'db':
            return pick(sweep.db);
        case 'phase':
            return pick(sweep.phase);
        case 'f3db':
            return sweep.cutoffs.length ? sweep.cutoffs[0] : null;
        case 'f3dbhigh':
            return sweep.cutoffs.length ? sweep.cutoffs[sweep.cutoffs.length - 1] : null;
        case 'fpeak':
            return sweep.peak.f;
        case 'bandwidth':
            return sweep.bandwidth;
        case 'q':
            return sweep.q;
        default:
            return null;
    }
}

/**
 * Run one AC golden test case: a point analysis (run.type point) or a sweep (run.type sweep, with the sweep result
 * trimmed to the listed frequencies in run.at and the summary values).
 *
 * @param {{circuit: object, run: object}} testCase golden case
 * @returns {object}
 */
export function runAcCase(testCase) {
    if (testCase.run.type === 'lcr') {
        return lcrReading(testCase.circuit, testCase.run.id);
    }
    const error = validateCircuit(testCase.circuit) || validateOptions(testCase.run);
    if (error) {
        return {valid: false, error};
    }
    if (testCase.run.type === 'validate') {
        return {valid: true};
    }
    if (testCase.run.type === 'sweep') {
        const sw = sweepAc(testCase.circuit, testCase.run);
        const out = {status: sw.status, points: sw.f.length, cutoffs: sw.cutoffs, peak: sw.peak, bandwidth: sw.bandwidth, q: sw.q,
            samples: []};
        for (const at of testCase.run.at || []) {
            out.samples.push({f: at, gain: sweepMeasure(sw, 'gain', at), phase: sweepMeasure(sw, 'phase', at)});
        }
        return out;
    }
    const res = analyzeAc(testCase.circuit, testCase.run);
    return {status: res.status, voltages: res.voltages, currents: res.currents, impedances: res.impedances, powers: res.powers};
}

/**
 * The admittance Y = G + jB of an impedance.
 *
 * @param {{re: number, im: number, mag: number, deg: number}} z impedance
 * @returns {{re: number, im: number, mag: number, deg: number}|null} admittance, or null without a finite one
 */
export function admittanceOf(z) {
    if (!z || !(z.mag > 0) || !Number.isFinite(z.mag)) {
        return null;
    }
    const square = z.mag * z.mag;
    // Adding 0 turns -0 into 0.
    return {re: z.re / square + 0, im: -z.im / square + 0, mag: 1 / z.mag, deg: -z.deg + 0};
}
