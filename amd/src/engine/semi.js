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
 * ElectroLab semiconductor device models: diodes, bipolar, MOS and junction field-effect transistors (docs/SEMANTICS.md).
 * Pure functions of the junction voltages; the Newton loop and the matrix stamps live in engine/dc.
 * Mirrored by qtype_electrolab\local\semi_models; keep both in step.
 *
 * @module     filter_electrolab/engine/semi
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

const K_OVER_Q = 8.617333262e-5;
const T_NOM = 300.15;
const EG = 1.11;
const XTI = 3;
const EXP_LIMIT = 40;
const ZENER_N = 2;
const SQRT2 = Math.sqrt(2);

export const SEMI_TYPES = ['DIODE', 'SCHOTTKY', 'ZENER', 'NPN', 'PNP', 'NMOS', 'PMOS', 'NJFET', 'PJFET', 'PHOTODIODE'];

// Transistors described by two junction voltages: pins in the order control, output, common.
export const TWO_JUNCTION_PINS = {NPN: ['b', 'c', 'e'], PNP: ['b', 'c', 'e'], NJFET: ['g', 'd', 's'], PJFET: ['g', 'd', 's']};

export const SEMI_PINS = {
    DIODE: ['a', 'k'],
    SCHOTTKY: ['a', 'k'],
    ZENER: ['a', 'k'],
    NPN: ['b', 'c', 'e'],
    PNP: ['b', 'c', 'e'],
    NMOS: ['g', 'd', 's'],
    PMOS: ['g', 'd', 's'],
    NJFET: ['g', 'd', 's'],
    PJFET: ['g', 'd', 's'],
    PHOTODIODE: ['a', 'k'],
};

export const SEMI_DEFAULTS = {
    DIODE: {is: 2.52e-9, n: 1.752, temp: 27, maxCurrent: 0.2},
    SCHOTTKY: {is: 1e-7, n: 1.05, temp: 27, maxCurrent: 1},
    ZENER: {is: 2.52e-9, n: 1.752, temp: 27, vz: 5.1, izt: 0.005, maxPower: 0.5},
    NPN: {is: 1e-14, bf: 100, br: 1, va: 0, temp: 27},
    PNP: {is: 1e-14, bf: 100, br: 1, va: 0, temp: 27},
    NMOS: {vth: 2, k: 0.02, lambda: 0.01},
    PMOS: {vth: 2, k: 0.02, lambda: 0.01},
    NJFET: {idss: 0.003, vp: -2, lambda: 0.01, is: 1e-14},
    PJFET: {idss: 0.003, vp: 2, lambda: 0.01, is: 1e-14},
    PHOTODIODE: {is: 2e-9, n: 1.5, temp: 27, maxCurrent: 0.1, s: 7e-8, lux: 100},
};

export const SEMI_RANGES = {
    DIODE: {is: [1e-18, 1e-3], n: [0.5, 3], temp: [-55, 150], maxCurrent: [0.001, 100]},
    SCHOTTKY: {is: [1e-18, 1e-3], n: [0.5, 3], temp: [-55, 150], maxCurrent: [0.001, 100]},
    ZENER: {is: [1e-18, 1e-3], n: [0.5, 3], temp: [-55, 150], vz: [1, 200], izt: [0.00001, 1], maxPower: [0.01, 1000]},
    NPN: {is: [1e-18, 1e-6], bf: [5, 1000], br: [0.05, 100], va: [0, 1000], temp: [-55, 150]},
    PNP: {is: [1e-18, 1e-6], bf: [5, 1000], br: [0.05, 100], va: [0, 1000], temp: [-55, 150]},
    NMOS: {vth: [0.1, 10], k: [0.00001, 100], lambda: [0, 0.5]},
    PMOS: {vth: [0.1, 10], k: [0.00001, 100], lambda: [0, 0.5]},
    NJFET: {idss: [0.00001, 1], vp: [-20, -0.1], lambda: [0, 0.5], is: [1e-18, 1e-6]},
    PJFET: {idss: [0.00001, 1], vp: [0.1, 20], lambda: [0, 0.5], is: [1e-18, 1e-6]},
    PHOTODIODE: {is: [1e-18, 1e-3], n: [0.5, 3], temp: [-55, 150], maxCurrent: [0.001, 100], s: [1e-12, 0.001], lux: [0, 10000]},
};

/**
 * Thermal voltage kT/q in volts.
 *
 * @param {number} tempC temperature in degrees Celsius
 * @returns {number}
 */
export function thermalVoltage(tempC) {
    return K_OVER_Q * (tempC + 273.15);
}

/**
 * Saturation current scaled from 27 C to the given temperature (SPICE style, XTI 3, Eg 1.11 eV).
 *
 * @param {number} is saturation current at 27 C
 * @param {number} n emission coefficient
 * @param {number} tempC temperature in degrees Celsius
 * @returns {number}
 */
export function satCurrent(is, n, tempC) {
    const ratio = (tempC + 273.15) / T_NOM;
    if (ratio === 1) {
        return is;
    }
    return is * Math.pow(ratio, XTI / n) * Math.exp((ratio - 1) * EG / (n * thermalVoltage(tempC)));
}

/**
 * Exponential of x continued linearly above 40 so that Newton never overflows.
 *
 * @param {number} x argument
 * @returns {{e: number, d: number}} value and derivative with respect to x
 */
export function expc(x) {
    if (x > EXP_LIMIT) {
        const e40 = Math.exp(EXP_LIMIT);
        return {e: e40 * (1 + x - EXP_LIMIT), d: e40};
    }
    const e = Math.exp(x);
    return {e, d: e};
}

/**
 * Voltage above which a junction is limited (SPICE vcrit).
 *
 * @param {number} nvt n times the thermal voltage
 * @param {number} is saturation current
 * @returns {number}
 */
export function vcrit(nvt, is) {
    return nvt * Math.log(nvt / (SQRT2 * is));
}

/**
 * Limit the change of a junction voltage between Newton iterations (SPICE pnjlim).
 *
 * @param {number} vnew proposed junction voltage
 * @param {number} vold junction voltage of the previous iteration
 * @param {number} vt n times the thermal voltage
 * @param {number} vc critical voltage
 * @returns {number}
 */
export function pnjlim(vnew, vold, vt, vc) {
    if (vnew > vc && Math.abs(vnew - vold) > 2 * vt) {
        if (vold > 0) {
            const arg = (vnew - vold) / vt;
            return arg > 0 ? vold + vt * (2 + Math.log(arg - 2)) : vold - vt * (2 + Math.log(2 - arg));
        }
        return vt * Math.log(vnew / vt);
    }
    return vnew;
}

/**
 * Limit a step of a MOSFET control voltage.
 *
 * @param {number} vnew proposed voltage
 * @param {number} vold previous voltage
 * @returns {number}
 */
export function steplim(vnew, vold) {
    const lim = 1.5;
    return Math.max(vold - lim, Math.min(vold + lim, vnew));
}

/**
 * Current and conductance of a diode, Schottky, Zener or photodiode at junction voltage vd (anode minus cathode). The
 * light of a photodiode adds a current of s times lux from the cathode to the anode.
 *
 * @param {string} type DIODE, SCHOTTKY, ZENER or PHOTODIODE
 * @param {object} p properties with defaults applied
 * @param {number} vd junction voltage
 * @returns {{i: number, g: number}}
 */
export function diodeEval(type, p, vd) {
    const nvt = p.n * thermalVoltage(p.temp);
    const is = satCurrent(p.is, p.n, p.temp);
    const f = expc(vd / nvt);
    let i = is * (f.e - 1);
    let g = is * f.d / nvt;
    if (type === 'ZENER') {
        const bvt = ZENER_N * thermalVoltage(p.temp);
        const b = expc(-(vd + p.vz) / bvt);
        i -= p.izt * b.e;
        g += p.izt * b.d / bvt;
    } else if (type === 'PHOTODIODE') {
        i -= p.s * p.lux;
    }
    return {i, g};
}

/**
 * Limit the junction voltage of a diode between iterations.
 *
 * @param {string} type DIODE, SCHOTTKY or ZENER
 * @param {object} p properties
 * @param {number} vnew proposed voltage
 * @param {number} vold previous voltage
 * @returns {number}
 */
export function diodeLimit(type, p, vnew, vold) {
    const nvt = p.n * thermalVoltage(p.temp);
    const is = satCurrent(p.is, p.n, p.temp);
    let v = pnjlim(vnew, vold, nvt, vcrit(nvt, is));
    if (type === 'ZENER') {
        const bvt = ZENER_N * thermalVoltage(p.temp);
        const w = -(v + p.vz);
        const wl = pnjlim(w, -(vold + p.vz), bvt, vcrit(bvt, p.izt));
        if (wl !== w) {
            v = -(wl + p.vz);
        }
    }
    return v;
}

/**
 * Ebers-Moll transport model of a bipolar transistor in NPN polarity (voltages already multiplied by +1 / -1).
 *
 * @param {object} p properties with defaults applied
 * @param {number} vbe base-emitter voltage
 * @param {number} vbc base-collector voltage
 * @returns {{ic: number, ib: number, dIcBe: number, dIcBc: number, dIbBe: number, dIbBc: number}}
 */
export function bjtEval(p, vbe, vbc) {
    const vt = thermalVoltage(p.temp);
    const is = satCurrent(p.is, 1, p.temp);
    const ef = expc(vbe / vt);
    const er = expc(vbc / vt);
    const ifw = is * (ef.e - 1);
    const ir = is * (er.e - 1);
    const gf = is * ef.d / vt;
    const gr = is * er.d / vt;
    let q = 1;
    let dq = 0;
    if (p.va > 0) {
        q = 1 - vbc / p.va;
        dq = -1 / p.va;
        if (q < 0.1) {
            q = 0.1;
            dq = 0;
        }
    }
    const it = (ifw - ir) * q;
    return {
        ic: it - ir / p.br,
        ib: ifw / p.bf + ir / p.br,
        dIcBe: gf * q,
        dIcBc: -gr * q + (ifw - ir) * dq - gr / p.br,
        dIbBe: gf / p.bf,
        dIbBc: gr / p.br,
    };
}

/**
 * Limit the two junction voltages of a bipolar transistor.
 *
 * @param {object} p properties
 * @param {number[]} vnew proposed [vbe, vbc]
 * @param {number[]} vold previous [vbe, vbc]
 * @returns {number[]}
 */
export function bjtLimit(p, vnew, vold) {
    const vt = thermalVoltage(p.temp);
    const vc = vcrit(vt, satCurrent(p.is, 1, p.temp));
    return [pnjlim(vnew[0], vold[0], vt, vc), pnjlim(vnew[1], vold[1], vt, vc)];
}

/**
 * Level 1 MOSFET drain current for vds >= 0 in NMOS polarity.
 *
 * @param {object} p properties
 * @param {number} vgs gate-source voltage
 * @param {number} vds drain-source voltage, not negative
 * @returns {{ids: number, gm: number, gds: number, region: string}}
 */
function mosForward(p, vgs, vds) {
    const vov = vgs - p.vth;
    if (vov <= 0) {
        return {ids: 0, gm: 0, gds: 0, region: 'cutoff'};
    }
    const cl = 1 + p.lambda * vds;
    if (vds < vov) {
        const core = vov * vds - vds * vds / 2;
        return {
            ids: p.k * core * cl,
            gm: p.k * vds * cl,
            gds: p.k * ((vov - vds) * cl + p.lambda * core),
            region: 'triode',
        };
    }
    return {
        ids: p.k / 2 * vov * vov * cl,
        gm: p.k * vov * cl,
        gds: p.k / 2 * vov * vov * p.lambda,
        region: 'saturation',
    };
}

/**
 * MOSFET drain current in NMOS polarity, symmetric in drain and source.
 *
 * @param {object} p properties
 * @param {number} vgs gate-source voltage (after the polarity sign)
 * @param {number} vds drain-source voltage (after the polarity sign)
 * @returns {{ids: number, gm: number, gds: number, gmd: number, region: string, swapped: boolean}}
 *   ids flows drain to source; gm = d ids / d vgs, gds = d ids / d vds, at the given (vgs, vds)
 */
export function mosEval(p, vgs, vds) {
    if (vds >= 0) {
        const f = mosForward(p, vgs, vds);
        return {ids: f.ids, gm: f.gm, gds: f.gds, region: f.region, swapped: false};
    }
    // Source and drain trade places: gate-to-(old drain) voltage controls the channel.
    const f = mosForward(p, vgs - vds, -vds);
    return {ids: -f.ids, gm: -f.gm, gds: f.gm + f.gds, region: f.region, swapped: true};
}

/**
 * Junction field-effect transistor (Shichman-Hodges) with its two gate junctions, in N-channel polarity. The channel is
 * the square law of the MOSFET with threshold vp and k = 2 idss / vp^2. The result has the shape of bjtEval, with gate,
 * drain and source in the places of base, collector and emitter.
 *
 * @param {object} p properties with defaults applied
 * @param {number} s polarity: 1 for NJFET, -1 for PJFET
 * @param {number} vgs gate-source voltage (after the polarity sign)
 * @param {number} vgd gate-drain voltage (after the polarity sign)
 * @returns {{ic: number, ib: number, dIcBe: number, dIcBc: number, dIbBe: number, dIbBc: number, region: string}}
 */
export function jfetEval(p, s, vgs, vgd) {
    const vp = s * p.vp;
    const channel = mosEval({vth: vp, k: 2 * p.idss / (vp * vp), lambda: p.lambda}, vgs, vgs - vgd);
    const vt = thermalVoltage(27);
    const es = expc(vgs / vt);
    const ed = expc(vgd / vt);
    const igs = p.is * (es.e - 1);
    const igd = p.is * (ed.e - 1);
    const ggs = p.is * es.d / vt;
    const ggd = p.is * ed.d / vt;
    return {
        ic: channel.ids - igd,
        ib: igs + igd,
        dIcBe: channel.gm + channel.gds,
        dIcBc: -channel.gds - ggd,
        dIbBe: ggs,
        dIbBc: ggd,
        region: channel.region === 'triode' ? 'ohmic' : channel.region,
    };
}

/**
 * Limit the gate junction voltages of a junction field-effect transistor: forward steps like a diode, others in bounded
 * steps like a MOSFET.
 *
 * @param {object} p properties
 * @param {number[]} vnew proposed [vgs, vgd]
 * @param {number[]} vold previous [vgs, vgd]
 * @returns {number[]}
 */
export function jfetLimit(p, vnew, vold) {
    const vt = thermalVoltage(27);
    const vc = vcrit(vt, p.is);
    return vnew.map((v, k) => (v > vc ? pnjlim(v, vold[k], vt, vc) : steplim(v, vold[k])));
}

/**
 * Region label of a bipolar transistor from its polarity-normalised junction voltages.
 *
 * @param {number} vbe base-emitter voltage
 * @param {number} vbc base-collector voltage
 * @returns {string} cutoff, active, saturation or reverse
 */
export function bjtRegion(vbe, vbc) {
    const beOn = vbe > 0.5;
    const bcOn = vbc > 0.4;
    if (beOn) {
        return bcOn ? 'saturation' : 'active';
    }
    return bcOn ? 'reverse' : 'cutoff';
}

// Part-number presets of the inspector; they set the numeric properties of the model (approximate datasheet values).
export const SEMI_MODELS = {
    PHOTODIODE: {BPW34: {is: 2e-9, n: 1.5, maxCurrent: 0.1, s: 7e-8}},
    DIODE: {
        '1N4148': {is: 2.52e-9, n: 1.752, maxCurrent: 0.2},
        '1N4007': {is: 7.02e-9, n: 1.8, maxCurrent: 1},
        '1N5408': {is: 2.2e-8, n: 1.7, maxCurrent: 3},
    },
    SCHOTTKY: {
        '1N5819': {is: 1e-7, n: 1.05, maxCurrent: 1},
        'BAT85': {is: 3e-8, n: 1.05, maxCurrent: 0.2},
    },
    ZENER: {
        'BZX55 3V3': {vz: 3.3, izt: 0.005, maxPower: 0.5},
        'BZX55 5V1': {vz: 5.1, izt: 0.005, maxPower: 0.5},
        'BZX55 6V8': {vz: 6.8, izt: 0.005, maxPower: 0.5},
        'BZX55 9V1': {vz: 9.1, izt: 0.005, maxPower: 0.5},
        'BZX55 12V': {vz: 12, izt: 0.005, maxPower: 0.5},
        '1N4733 5V1 1W': {vz: 5.1, izt: 0.049, maxPower: 1},
    },
    NPN: {
        'BC547': {is: 7e-15, bf: 300, br: 5, va: 80},
        '2N3904': {is: 6.7e-15, bf: 200, br: 4, va: 75},
        '2N2222': {is: 1.5e-14, bf: 200, br: 3, va: 100},
        'BD139': {is: 2e-14, bf: 100, br: 2, va: 50},
    },
    PNP: {
        'BC557': {is: 4e-14, bf: 250, br: 5, va: 50},
        '2N3906': {is: 1.1e-14, bf: 180, br: 4, va: 60},
        'BD140': {is: 2e-14, bf: 100, br: 2, va: 50},
    },
    NMOS: {
        '2N7000': {vth: 2.1, k: 0.2, lambda: 0.02},
        'BS170': {vth: 2.1, k: 0.25, lambda: 0.02},
        'IRF540': {vth: 4, k: 20, lambda: 0.005},
    },
    NJFET: {
        '2N5457': {idss: 0.003, vp: -2, lambda: 0.005},
        'BF245A': {idss: 0.004, vp: -1.8, lambda: 0.005},
        'J310': {idss: 0.04, vp: -4, lambda: 0.01},
    },
    PJFET: {
        '2N5460': {idss: 0.003, vp: 2, lambda: 0.005},
    },
    PMOS: {
        'BS250': {vth: 2.5, k: 0.2, lambda: 0.02},
        'IRF9540': {vth: 4, k: 10, lambda: 0.005},
    },
};
