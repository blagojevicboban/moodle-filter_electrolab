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
 * The ElectroLab workspace: toolbar, palette, drawing area, properties and analysis around one circuit.
 *
 * @module     filter_electrolab/ui/workspace
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import Templates from 'core/templates';
import Notification from 'core/notification';
import {Canvas} from './canvas-lazy';
import {Scope, DYNAMIC} from './scope';
import {SweepPanel} from './sweeppanel';
import {TablePanel} from './tablepanel-lazy';
import {AcPanel, isAc, settingsOf as acSettings} from './acpanel';
import {analyzeAc} from '../engine/ac';
import {History} from './history-lazy';
import {PRESETS, CURRICULUM, getPreset} from './presets-lazy';
import {sizeOf, rotateNode, flipNode, GRID} from './geometry-lazy';
import {connectEnds, tidyJunctions} from './junctions-lazy';
import {waypointsOf, setWaypoints} from './waypoints-lazy';
import {t} from './strings-lazy';
import {fullscreenButton} from '../fullscreen-lazy';
import {themeButton} from '../theme-lazy';
import {downloadSvg, downloadPng} from './exporter-lazy';
import {validateCircuit, solveCircuit, TYPES, pinsOf, propsOf} from '../engine/dc';
import {SEMI_TYPES, SEMI_DEFAULTS, SEMI_RANGES, SEMI_MODELS} from '../engine/semi';
import {THY_TYPES, THY_DEFAULTS, THY_RANGES, THY_MODELS} from '../engine/thyristor-lazy';
import {LOGIC_KINDS, LOGIC_FAMILIES, LOGIC_DEFAULTS, LOGIC_RANGES} from '../engine/logic-lazy';
import {OPTO_TYPES, OPTO_DEFAULTS, OPTO_RANGES, OPTO_MODELS, LED_MODELS} from '../engine/opto-lazy';
import {THREE_TYPES, THREE_DEFAULTS, THREE_RANGES} from '../engine/three';
import {OPAMP_TYPES, OPAMP_DEFAULTS, OPAMP_RANGES} from '../engine/opamp';
import {REGULATOR_DEFAULTS, REGULATOR_RANGES, REGULATOR_MODELS} from '../engine/regulator-lazy';
import {PART_DEFAULTS, PART_RANGES, EXTRA_RANGES, RESISTOR_MODELS, isTransformer} from '../engine/parts-lazy';
import {DEPENDENT_TYPES, DEPENDENT_DEFAULTS, DEPENDENT_RANGES} from '../engine/dependent-lazy';
import {FAULT_PINS, FAULT_DRIFT} from '../engine/faults';
import {INSTRUMENT_DEFAULTS, INSTRUMENT_RANGES} from '../engine/instruments-lazy';
import {withInstruments, instrumentState} from './instruments-lazy';

const PALETTE = [
    {
        key: 'components',
        types: TYPES.filter((type) => !DYNAMIC.includes(type) && !THREE_TYPES.includes(type) && !OPAMP_TYPES.includes(type) &&
            !DEPENDENT_TYPES.includes(type)),
    },
    {key: 'amplifiers', types: OPAMP_TYPES.concat(DEPENDENT_TYPES)},
    {key: 'dynamic', types: DYNAMIC},
    {key: 'three', types: THREE_TYPES},
    {key: 'other', types: ['JUNCTION', 'NOTE']},
];

// Parts that a diagnosis question can name, kinds of fault a student can choose from and the quantities of a prediction.
const DIAGNOSE_KINDS = ['open', 'short', 'high', 'low'];
const PREDICT_METRICS = {
    voltage: 'voltages', current: 'currents', power: 'powers', resistance: 'resistances', 'pin_voltage': 'pinVoltages',
};

const DEFAULTS = {
    VOLTAGE_SOURCE: {label: 'V', props: {voltage: 5}},
    CURRENT_SOURCE: {label: 'I', props: {current: 0.01}},
    RESISTOR: {label: 'R', props: {resistance: 1000}},
    POTENTIOMETER: {label: 'RV', props: {resistance: 10000, position: 0.5}},
    SWITCH: {label: 'S', props: {closed: 1}},
    SWITCH_SPDT: {label: 'S', props: {pos: 0}},
    LAMP: {label: 'L', props: {resistance: 60, ratedPower: 2.4}},
    FUSE: {label: 'F', props: {ratedCurrent: 0.5}},
    WATTMETER: {label: 'W'},
    LED: {label: 'D', props: {vf: 2, rOn: 20, maxCurrent: 0.03}},
    VOLTMETER: {label: 'VM'},
    AMMETER: {label: 'AM'},
    OHMMETER: {label: 'OM'},
    LCR_METER: {label: 'LCR', props: Object.assign({}, INSTRUMENT_DEFAULTS.LCR_METER)},
    FREQ_COUNTER: {label: 'Hz', props: Object.assign({}, INSTRUMENT_DEFAULTS.FREQ_COUNTER)},
    NOTE: {label: 'Note'},
    CAPACITOR: {label: 'C', props: {capacitance: 1e-6, v0: 0}},
    INDUCTOR: {label: 'L', props: {inductance: 1e-3, i0: 0}},
    WAVE_SOURCE: {label: 'G', props: {shape: 0, amplitude: 5, offset: 0, frequency: 1000, duty: 0.5, phase: 0}},
    SWITCH_TIMED: {label: 'S', props: {closed: 0, t1: 0.001, t2: -1}},
    TRANSFORMER: {label: 'T', props: {l1: 0.1, ratio: 1, k: 0.99, ideal: 0}},
    AUTOTRANSFORMER: {label: 'AT', props: Object.assign({}, PART_DEFAULTS.AUTOTRANSFORMER)},
    BATTERY: {label: 'G', props: Object.assign({}, PART_DEFAULTS.BATTERY)},
    VCVS: {label: 'E', props: Object.assign({}, DEPENDENT_DEFAULTS.VCVS)},
    VCCS: {label: 'G', props: Object.assign({}, DEPENDENT_DEFAULTS.VCCS)},
    CCCS: {label: 'F', props: Object.assign({}, DEPENDENT_DEFAULTS.CCCS)},
    OPAMP: {label: 'U', props: Object.assign({}, OPAMP_DEFAULTS.OPAMP)},
    REGULATOR: {label: 'IC', props: Object.assign({model: '7805'}, REGULATOR_DEFAULTS.REGULATOR)},
    THREE_PHASE_SOURCE: {label: 'G3', props: Object.assign({}, THREE_DEFAULTS.THREE_PHASE_SOURCE)},
    THREE_PHASE_LOAD: {label: 'Z3', props: Object.assign({}, THREE_DEFAULTS.THREE_PHASE_LOAD)},
    DIODE: {label: 'D', props: Object.assign({model: '1N4148'}, SEMI_DEFAULTS.DIODE)},
    SCHOTTKY: {label: 'D', props: Object.assign({model: '1N5819'}, SEMI_DEFAULTS.SCHOTTKY, SEMI_MODELS.SCHOTTKY['1N5819'])},
    ZENER: {label: 'DZ', props: Object.assign({model: 'BZX55 5V1'}, SEMI_DEFAULTS.ZENER)},
    NPN: {label: 'Q', props: Object.assign({model: 'BC547'}, SEMI_DEFAULTS.NPN, SEMI_MODELS.NPN.BC547)},
    PNP: {label: 'Q', props: Object.assign({model: 'BC557'}, SEMI_DEFAULTS.PNP, SEMI_MODELS.PNP.BC557)},
    NMOS: {label: 'M', props: Object.assign({model: '2N7000'}, SEMI_DEFAULTS.NMOS, SEMI_MODELS.NMOS['2N7000'])},
    PMOS: {label: 'M', props: Object.assign({model: 'BS250'}, SEMI_DEFAULTS.PMOS, SEMI_MODELS.PMOS.BS250)},
    NJFET: {label: 'J', props: Object.assign({model: '2N5457'}, SEMI_DEFAULTS.NJFET, SEMI_MODELS.NJFET['2N5457'])},
    PJFET: {label: 'J', props: Object.assign({model: '2N5460'}, SEMI_DEFAULTS.PJFET, SEMI_MODELS.PJFET['2N5460'])},
    SCR: {label: 'T', props: Object.assign({model: 'C106D'}, THY_DEFAULTS.SCR, THY_MODELS.SCR.C106D)},
    TRIAC: {label: 'TR', props: Object.assign({model: 'BT136'}, THY_DEFAULTS.TRIAC, THY_MODELS.TRIAC.BT136)},
    DIAC: {label: 'DI', props: Object.assign({model: 'DB3'}, THY_DEFAULTS.DIAC)},
    LOGIC_GATE: {label: 'U', props: Object.assign({}, LOGIC_DEFAULTS.LOGIC_GATE)},
    PHOTODIODE: {label: 'PD', props: Object.assign({model: 'BPW34'}, SEMI_DEFAULTS.PHOTODIODE)},
    LDR: {label: 'LDR', props: Object.assign({model: 'GL5528'}, OPTO_DEFAULTS.LDR)},
    PHOTOTRANSISTOR: {label: 'PT', props: Object.assign({model: 'SFH309'}, OPTO_DEFAULTS.PHOTOTRANSISTOR)},
    OPTOCOUPLER: {label: 'OK', props: Object.assign({model: 'PC817'}, OPTO_DEFAULTS.OPTOCOUPLER)},
};

// Properties shown in the inspector of the semiconductor parts, in this order.
const SEMI_FIELDS = {
    DIODE: ['maxCurrent', 'temp', 'is', 'n'],
    SCHOTTKY: ['maxCurrent', 'temp', 'is', 'n'],
    ZENER: ['vz', 'izt', 'maxPower', 'temp'],
    NPN: ['bf', 'br', 'va', 'temp', 'is'],
    PNP: ['bf', 'br', 'va', 'temp', 'is'],
    NMOS: ['vth', 'k', 'lambda'],
    PMOS: ['vth', 'k', 'lambda'],
    NJFET: ['idss', 'vp', 'lambda', 'is'],
    PJFET: ['idss', 'vp', 'lambda', 'is'],
    PHOTODIODE: ['lux', 's', 'maxCurrent', 'temp', 'is', 'n'],
};
const SEMI_FIELD_STRINGS = {
    maxCurrent: 'prop_max_current', temp: 'prop_temp', is: 'prop_is', n: 'prop_n', vz: 'prop_vz', izt: 'prop_izt',
    maxPower: 'prop_max_power', bf: 'prop_bf', br: 'prop_br', va: 'prop_va', vth: 'prop_vth', k: 'prop_k',
    lambda: 'prop_lambda', idss: 'prop_idss', vp: 'prop_vp', lux: 'prop_lux', s: 'prop_sensitivity',
};

// Number fields of the properties panel: property key, label string, bounds and step.
const FIELDS = {
    VOLTAGE_SOURCE: [{key: 'voltage', str: 'prop_voltage', min: 0, max: 100, step: 0.5}],
    CURRENT_SOURCE: [{key: 'current', str: 'prop_current', min: 0, max: 10, step: 0.001}],
    RESISTOR: [{key: 'resistance', str: 'prop_resistance', min: 0.1, max: 10000000, step: 10}],
    POTENTIOMETER: [
        {key: 'resistance', str: 'prop_resistance', min: 1, max: 10000000, step: 100},
        {key: 'position', str: 'prop_position', min: 0, max: 1, step: 0.05},
    ],
    LAMP: [
        {key: 'resistance', str: 'prop_resistance', min: 0.1, max: 100000, step: 1},
        {key: 'ratedPower', str: 'prop_rated_power', min: 0.001, max: 10000, step: 0.1},
    ],
    FUSE: [{key: 'ratedCurrent', str: 'prop_rated_current', min: 0.001, max: 100, step: 0.01}],
    LED: [{key: 'vf', str: 'prop_vf', min: 0.1, max: 10, step: 0.1}],
    CAPACITOR: [
        {key: 'capacitance', str: 'prop_capacitance', min: 1e-12, max: 1, step: 'any'},
        {key: 'v0', str: 'prop_v0', min: -1000, max: 1000, step: 'any'},
    ],
    INDUCTOR: [
        {key: 'inductance', str: 'prop_inductance', min: 1e-9, max: 100, step: 'any'},
        {key: 'i0', str: 'prop_i0', min: -100, max: 100, step: 'any'},
    ],
    WAVE_SOURCE: [
        {key: 'amplitude', str: 'prop_amplitude', min: 0, max: 1000, step: 'any'},
        {key: 'offset', str: 'prop_offset', min: -100, max: 100, step: 'any'},
        {key: 'frequency', str: 'prop_frequency', min: 0.001, max: 1e8, step: 'any'},
        {key: 'duty', str: 'prop_duty', min: 0, max: 1, step: 0.05},
        {key: 'phase', str: 'prop_phase', min: -360, max: 360, step: 1},
    ],
    TRANSFORMER: [
        {key: 'l1', str: 'prop_l1', min: 1e-9, max: 100, step: 'any'},
        {key: 'ratio', str: 'prop_ratio', min: 0.01, max: 100, step: 'any'},
        {key: 'k', str: 'prop_coupling', min: 0.01, max: 0.9999, step: 0.01},
    ],
    SWITCH_TIMED: [
        {key: 't1', str: 'prop_t1', min: -1, max: 1000000, step: 'any'},
        {key: 't2', str: 'prop_t2', min: -1, max: 1000000, step: 'any'},
    ],
};
const THREE_FIELD_STRINGS = {
    vline: 'prop_vline', frequency: 'prop_frequency', resistance: 'prop_phase_resistance', inductance: 'prop_phase_inductance',
    capacitance: 'prop_phase_capacitance',
};
const OPAMP_FIELD_STRINGS = {gain: 'prop_gain', gbw: 'prop_gbw', vpos: 'prop_vpos', vneg: 'prop_vneg'};
FIELDS.OPAMP = Object.keys(OPAMP_RANGES.OPAMP).map((key) => ({
    key, str: OPAMP_FIELD_STRINGS[key], min: OPAMP_RANGES.OPAMP[key][0], max: OPAMP_RANGES.OPAMP[key][1], step: 'any',
}));
THREE_TYPES.forEach((type) => {
    FIELDS[type] = Object.keys(THREE_RANGES[type]).map((key) => ({
        key, str: THREE_FIELD_STRINGS[key], min: THREE_RANGES[type][key][0], max: THREE_RANGES[type][key][1], step: 'any',
    }));
});
SEMI_TYPES.forEach((type) => {
    FIELDS[type] = SEMI_FIELDS[type].map((key) => ({
        key, str: SEMI_FIELD_STRINGS[key], min: SEMI_RANGES[type][key][0], max: SEMI_RANGES[type][key][1], step: 'any',
    }));
});

const THY_FIELD_STRINGS = {
    igt: 'prop_igt', ih: 'prop_ih', vbo: 'prop_vbo', vt: 'prop_vt_on', ron: 'prop_ron', vgt: 'prop_vgt', rg: 'prop_rg',
    dv: 'prop_dv',
};
THY_TYPES.forEach((type) => {
    FIELDS[type] = Object.keys(THY_RANGES[type]).map((key) => ({
        key, str: THY_FIELD_STRINGS[key], min: THY_RANGES[type][key][0], max: THY_RANGES[type][key][1], step: 'any',
    }));
});

const OPTO_FIELDS = {
    LDR: ['lux', 'r10', 'gamma', 'rdark'],
    PHOTOTRANSISTOR: ['lux', 's', 'bf', 'br', 'va', 'temp', 'is'],
    OPTOCOUPLER: ['ctr', 'vf', 'rOn', 'maxCurrent', 'bf', 'br', 'va', 'temp', 'is'],
};
const OPTO_FIELD_STRINGS = Object.assign({}, SEMI_FIELD_STRINGS, {
    r10: 'prop_r10', gamma: 'prop_gamma', rdark: 'prop_rdark', ctr: 'prop_ctr', vf: 'prop_vf', rOn: 'prop_ron',
});
OPTO_TYPES.forEach((type) => {
    FIELDS[type] = OPTO_FIELDS[type].map((key) => ({
        key, str: OPTO_FIELD_STRINGS[key], min: OPTO_RANGES[type][key][0], max: OPTO_RANGES[type][key][1], step: 'any',
    }));
});

FIELDS.LOGIC_GATE = [
    {key: 'vcc', str: 'prop_vcc', min: LOGIC_RANGES.LOGIC_GATE.vcc[0], max: LOGIC_RANGES.LOGIC_GATE.vcc[1], step: 0.5},
];

const REGULATOR_FIELD_STRINGS = {vout: 'prop_vout', vdrop: 'prop_vdrop', iq: 'prop_iq', ilim: 'prop_ilim'};
FIELDS.REGULATOR = Object.keys(REGULATOR_RANGES.REGULATOR).map((key) => ({
    key, str: REGULATOR_FIELD_STRINGS[key], min: REGULATOR_RANGES.REGULATOR[key][0], max: REGULATOR_RANGES.REGULATOR[key][1],
    step: 'any',
}));

const PART_FIELD_STRINGS = {
    emf: 'prop_emf', rint: 'prop_rint', l: 'prop_l_total', ratio: 'prop_auto_ratio', k: 'prop_coupling', alpha: 'prop_alpha',
    temp: 'prop_temp', beta: 'prop_beta', turns: 'prop_turns', area: 'prop_area', length: 'prop_length', mur: 'prop_mur',
    gm: 'prop_gm',
};
// The gain and beta of the dependent sources have their own labels.
const DEPENDENT_FIELD_STRINGS = {VCVS: 'prop_voltage_gain', VCCS: 'prop_gm', CCCS: 'prop_current_gain'};
const rangeFields = (ranges) => Object.keys(ranges).map((key) => ({
    key, str: PART_FIELD_STRINGS[key], min: ranges[key][0], max: ranges[key][1], step: 'any',
}));
Object.keys(PART_RANGES).forEach((type) => {
    FIELDS[type] = rangeFields(PART_RANGES[type]);
});
DEPENDENT_TYPES.forEach((type) => {
    FIELDS[type] = rangeFields(DEPENDENT_RANGES[type]).map((f) => Object.assign(f, {str: DEPENDENT_FIELD_STRINGS[type]}));
});
Object.keys(EXTRA_RANGES).forEach((type) => {
    FIELDS[type] = FIELDS[type].concat(rangeFields(EXTRA_RANGES[type]));
});

const INSTRUMENT_FIELD_STRINGS = {
    VOLTMETER: {range: 'prop_range', 'class': 'prop_class', rv: 'prop_rv'},
    AMMETER: {range: 'prop_range', 'class': 'prop_class', ri: 'prop_meter_ri'},
    LCR_METER: {f: 'prop_test_f'},
    FREQ_COUNTER: {gate: 'prop_gate_time'},
};
Object.keys(INSTRUMENT_RANGES).forEach((type) => {
    FIELDS[type] = rangeFields(INSTRUMENT_RANGES[type]).map((f) => Object.assign(f, {str: INSTRUMENT_FIELD_STRINGS[type][f.key]}));
});

// Parts with ready models: the model list and the properties a custom model starts from.
const MODELS = Object.assign({}, SEMI_MODELS, REGULATOR_MODELS, RESISTOR_MODELS, THY_MODELS, OPTO_MODELS, {LED: LED_MODELS});
// Resistor materials only set the temperature law, so another resistance or temperature keeps the chosen material.
const keepsModel = (type, key) => type === 'RESISTOR' && key !== 'alpha' && key !== 'beta';
const MODEL_DEFAULTS = Object.assign({}, SEMI_DEFAULTS, REGULATOR_DEFAULTS, OPTO_DEFAULTS);

// MOSFET models that are power parts of the vertical (VMOS) kind.
const POWER_MOS = ['IRF540', 'IRF9540'];

/**
 * Name of a part model in the list of the properties panel.
 *
 * @param {string} model model name
 * @returns {string}
 */
function modelLabel(model) {
    if (LED_MODELS[model]) {
        return t('led_' + model);
    }
    return POWER_MOS.includes(model) ? model + ' ' + t('model_power') : model;
}

/**
 * Format a power for the results table.
 *
 * @param {number} w watts
 * @returns {string}
 */
function formatPower(w) {
    return Math.abs(w) < 1 && Math.abs(w) >= 0.0001 ? Number((w * 1000).toFixed(2)) + ' mW' : Number(w.toFixed(3)) + ' W';
}

/**
 * Format a current for the results table.
 *
 * @param {number} a amperes
 * @returns {string}
 */
function formatCurrent(a) {
    return Math.abs(a) < 1 && Math.abs(a) >= 0.0001 ? Number((a * 1000).toFixed(2)) + ' mA' : Number(a.toFixed(3)) + ' A';
}

export class Workspace {
    /**
     * @param {Element} root element to fill
     * @param {object} options circuit, preset id, editable, analyzer and showPresets flags
     */
    constructor(root, options) {
        this.root = root;
        this.editable = options.editable !== false;
        this.analyzer = options.analyzer !== false;
        this.showPresets = this.editable && options.showPresets !== false;
        this.lockable = options.lockable === true;
        this.changeCallback = options.onChange || null;
        this.selection = null;
        this.token = {inspector: 0, analysis: 0};
        this.presetId = options.preset || '';
        const start = options.circuit || getPreset(this.presetId) || getPreset(PRESETS[0].id);
        this.circuit = start;
        this.history = new History(start);
        this.ready = this.build();
    }

    /**
     * Render the frame, create the drawing area and show the circuit.
     *
     * @returns {Promise<void>}
     */
    async build() {
        const context = {
            editable: this.editable,
            analyzer: this.analyzer,
            showPresets: this.showPresets,
            groups: PALETTE.map((g) => ({
                key: g.key,
                label: t('group_' + g.key),
                types: g.types.filter((type) => this.isAllowed(type)).map((type) => ({type, label: t('type_' + type)})),
            })).filter((g) => g.types.length),
            presetGroups: [...new Set(PRESETS.map((p) => p.group))].map((group) => ({
                group, ids: PRESETS.filter((p) => p.group === group).map((p) => p.id), main: true,
            })).concat(CURRICULUM.map((c) => ({group: c.group, ids: c.presets, main: false}))).map(({group, ids, main}) => ({
                label: t('group_' + group),
                presets: ids.map((id) => ({id, label: t('preset_' + id + '_title'), selected: main && id === this.presetId})),
            })),
            uniq: Math.random().toString(36).slice(2, 8),
        };
        try {
            const {html, js} = await Templates.renderForPromise('filter_electrolab/workspace', context);
            Templates.replaceNodeContents(this.root, html, js);
        } catch (e) {
            Notification.exception(e);
            return;
        }
        this.regions = {};
        ['canvas', 'inspector', 'analysis', 'scope', 'ac', 'sweep', 'table', 'status', 'fault'].forEach((name) => {
            this.regions[name] = this.root.querySelector(`[data-region="${name}"]`);
        });
        this.scope = this.regions.scope ? new Scope(this.regions.scope, {onSettings: (tran) => this.setTran(tran)}) : null;
        this.ac = this.regions.ac ? new AcPanel(this.regions.ac, {onSettings: (ac) => this.setAc(ac)}) : null;
        this.sweep = this.regions.sweep ?
            new SweepPanel(this.regions.sweep, {onSettings: (value) => this.setPanel('dcsweep', value)}) : null;
        this.table = this.regions.table ?
            new TablePanel(this.regions.table, {onSettings: (value) => this.setPanel('table', value)}) : null;
        this.scopeTimer = 0;
        this.canvas = new Canvas(this.regions.canvas, {
            editable: this.editable,
            lockable: this.lockable,
            onToggle: (id) => this.toggle(id),
            onMove: (id, x, y, final) => this.moveNode(id, x, y, final),
            onRotate: (turns) => this.rotate(turns),
            onFlip: () => this.flip(),
            onBranch: (from, to, waypoints) => this.branch(from, to, waypoints),
            onConnect: (from, to, waypoints) => this.connect(from, to, waypoints),
            onShape: (id, waypoints, final) => this.shapeWire(id, waypoints, final),
            onSelect: (sel) => this.select(sel),
            onDelete: () => this.deleteSelection(),
            onNudge: (dx, dy) => this.nudge(dx, dy),
        });
        const frame = this.root.querySelector('.electrolab-workspace');
        this.root.querySelector('.electrolab-toolbar').append(themeButton({root: frame, label: t('toggletheme'),
            names: {'vs': t('theme_light'), 'vs-dark': t('theme_dark'), 'hc-black': t('theme_contrast')},
            className: 'btn btn-secondary btn-sm'}), fullscreenButton({root: frame, label: t('fullscreen'),
            exitLabel: t('exitfullscreen'), className: 'btn btn-secondary btn-sm', onChange: () => this.canvas.fit()}));
        this.root.addEventListener('click', (e) => this.onClick(e));
        this.root.addEventListener('change', (e) => this.onChange(e));
        this.root.addEventListener('keydown', (e) => this.onKey(e));
        this.structureChanged();
        this.renderFaultPanel();
        this.canvas.fit();
    }

    /**
     * May this component type be added? The circuit can limit the palette with constraints.allowedTypes.
     *
     * @param {string} type node type
     * @returns {boolean}
     */
    isAllowed(type) {
        const allowed = this.circuit.constraints && this.circuit.constraints.allowedTypes;
        return !Array.isArray(allowed) || allowed.includes(type);
    }

    /**
     * Limit the palette to some component types (question authors); an empty list removes the limit.
     *
     * @param {string[]} types allowed node types
     */
    setAllowedTypes(types) {
        if (types.length) {
            this.circuit.constraints = Object.assign({}, this.circuit.constraints, {allowedTypes: types});
        } else if (this.circuit.constraints) {
            delete this.circuit.constraints.allowedTypes;
            if (!Object.keys(this.circuit.constraints).length) {
                delete this.circuit.constraints;
            }
        }
        this.commit();
    }

    /**
     * A copy of the circuit as it is now, for saving into a page or a question.
     *
     * @returns {object} electrolab-v1 circuit
     */
    getCircuit() {
        return JSON.parse(JSON.stringify(this.circuit));
    }

    /**
     * Called when the widget is removed.
     */
    destroy() {
        this.root.textContent = '';
    }

    /**
     * Solve the circuit. In an AC circuit the meters show RMS readings at the frequency of the AC panel instead of the DC
     * snapshot at time zero.
     *
     * @returns {object} result of solveCircuit()
     */
    solve() {
        const solved = solveCircuit(this.circuit);
        if (solved.status !== 'ok') {
            return solved;
        }
        const result = withInstruments(this.circuit, solved);
        if (!isAc(this.circuit)) {
            return result;
        }
        const ac = analyzeAc(this.circuit, {frequency: acSettings(this.circuit).frequency});
        if (ac.status !== 'ok') {
            return result;
        }
        const out = Object.assign({}, result, {
            voltages: Object.assign({}, result.voltages), currents: Object.assign({}, result.currents),
            powers: Object.assign({}, result.powers),
        });
        this.circuit.nodes.filter((n) => ['VOLTMETER', 'AMMETER', 'WATTMETER'].includes(n.type)).forEach((n) => {
            out.voltages[n.id] = ac.voltages[n.id].mag * Math.SQRT1_2;
            out.currents[n.id] = ac.currents[n.id].mag * Math.SQRT1_2;
            out.powers[n.id] = ac.powers[n.id].p;
        });
        return out;
    }

    /**
     * The circuit gained or lost components or wires: solve it again and redraw everything.
     */
    structureChanged() {
        this.result = this.solve();
        this.refresh();
        this.renderInspector();
    }

    /**
     * Redraw the drawing area, the analysis and the buttons.
     */
    refresh() {
        this.canvas.render(this.circuit, this.selection, this.result);
        this.renderAnalysis();
        this.updateScope();
        this.root.querySelectorAll('[data-action="add"]').forEach((button) => {
            button.hidden = !this.isAllowed(button.dataset.type);
        });
        if (this.changeCallback) {
            this.changeCallback(this.getCircuit());
        }
        this.regions.status.textContent = this.statusText();
        this.root.querySelectorAll('[data-action="undo"]').forEach((b) => {
            b.disabled = !this.history.canUndo();
        });
        this.root.querySelectorAll('[data-action="redo"]').forEach((b) => {
            b.disabled = !this.history.canRedo();
        });
    }

    /**
     * Simulate again and redraw the oscilloscope, a moment after the last change.
     */
    updateScope() {
        if (!this.scope) {
            return;
        }
        window.clearTimeout(this.scopeTimer);
        this.scopeTimer = window.setTimeout(() => {
            this.scope.update(this.circuit).catch(Notification.exception);
            if (this.ac) {
                this.ac.update(this.circuit).catch(Notification.exception);
            }
            if (this.sweep) {
                this.sweep.update(this.circuit).catch(Notification.exception);
            }
            if (this.table) {
                this.table.update(this.circuit, this.result).catch(Notification.exception);
            }
        }, 120);
    }

    /**
     * Save new oscilloscope settings in the circuit.
     *
     * @param {object} tran run settings and probes
     */
    setTran(tran) {
        if (!this.editable && !this.lockable) {
            return;
        }
        this.circuit.meta = Object.assign({}, this.circuit.meta, {tran});
        this.commit();
    }

    /**
     * Save new AC panel settings in the circuit.
     *
     * @param {object} ac frequency, sweep range, output signal and phasor choice
     */
    setAc(ac) {
        if (!this.editable && !this.lockable) {
            return;
        }
        this.circuit.meta = Object.assign({}, this.circuit.meta, {ac});
        this.commit();
    }

    /**
     * Save the settings of the characteristic panel or the measurement table in the circuit. In a read-only drawing they
     * are kept only in the page, so that the panels work there too.
     *
     * @param {string} key meta key
     * @param {object} value settings
     */
    setPanel(key, value) {
        this.circuit.meta = Object.assign({}, this.circuit.meta, {[key]: value});
        if (this.editable || this.lockable) {
            this.commit();
        } else {
            this.updateScope();
        }
    }

    /**
     * Status message for the current solver result.
     *
     * @returns {string}
     */
    statusText() {
        if (!this.result) {
            return '';
        }
        if (this.result.status === 'no_ground') {
            return t('status_no_ground');
        }
        if (this.result.status === 'short_circuit') {
            return t('status_short');
        }
        if (this.result.status === 'open_circuit') {
            return t('status_open_circuit');
        }
        if (Object.values(this.result.fuses || {}).some((f) => f.blown)) {
            return t('status_fuse_blown');
        }
        if (Object.values(this.result.lamps || {}).some((l) => l.overload)) {
            return t('status_lamp_overload');
        }
        const over = Object.values(this.result.leds || {}).some((l) => l.overcurrent);
        return over ? t('status_overcurrent') : '';
    }

    /**
     * Record the current circuit in the undo history.
     */
    commit() {
        this.history.push(this.circuit);
        this.structureChanged();
    }

    /**
     * @param {string} id node id
     * @returns {object|undefined} node
     */
    node(id) {
        return this.circuit.nodes.find((n) => n.id === id);
    }

    /**
     * Flip a switch and solve the circuit again.
     *
     * @param {string} id node id
     */
    toggle(id) {
        const node = this.node(id);
        node.props = node.props || {};
        if (node.type === 'SWITCH_SPDT') {
            node.props.pos = propsOf(node).pos === 0 ? 1 : 0;
        } else {
            node.props.closed = propsOf(node).closed === 1 ? 0 : 1;
        }
        this.result = this.solve();
        this.refresh();
        this.renderInspector();
    }

    /**
     * Select a node or a wire.
     *
     * @param {{type: string, id: string}|null} sel selection
     */
    select(sel) {
        const same = JSON.stringify(sel) === JSON.stringify(this.selection);
        this.selection = sel;
        if (!same) {
            this.refresh();
            this.renderInspector();
        }
    }

    /**
     * Move a node; the move is recorded when the drag ends.
     *
     * @param {string} id node id
     * @param {number} x new x
     * @param {number} y new y
     * @param {boolean} final true when the drag is finished
     */
    moveNode(id, x, y, final) {
        const node = this.node(id);
        node.x = x;
        node.y = y;
        if (final) {
            this.history.push(this.circuit);
        }
        this.refresh();
    }

    /**
     * Move the selected node with the arrow keys.
     *
     * @param {number} dx step in x
     * @param {number} dy step in y
     */
    nudge(dx, dy) {
        const node = this.selection && this.selection.type === 'node' ? this.node(this.selection.id) : null;
        if (node && (!node.locked || this.lockable)) {
            this.moveNode(node.id, node.x + dx, node.y + dy, true);
        }
    }

    /**
     * May the person at the drawing turn this node?
     *
     * @param {object} node circuit node
     * @returns {boolean}
     */
    canRotate(node) {
        return !['JUNCTION', 'NOTE'].includes(node.type) && this.editable && (!node.locked || this.lockable);
    }

    /**
     * Turn the selected node by quarter turns.
     *
     * @param {number} turns quarter turns, positive is clockwise
     */
    rotate(turns) {
        const node = this.selection && this.selection.type === 'node' ? this.node(this.selection.id) : null;
        if (node && this.canRotate(node)) {
            rotateNode(node, turns);
            this.commit();
        }
    }

    /**
     * Mirror the selected node left to right; whoever may turn it may mirror it.
     */
    flip() {
        const node = this.selection && this.selection.type === 'node' ? this.node(this.selection.id) : null;
        if (node && this.canRotate(node)) {
            flipNode(node);
            this.commit();
        }
    }

    /**
     * Connect two ends of which at least one is a point on a wire: that wire is split by a junction there.
     *
     * @param {{pin: string}|{wire: string, point: object}} from first end
     * @param {{pin: string}|{wire: string, point: object}} to second end
     * @param {object[]} [waypoints] corners of the new wire
     */
    branch(from, to, waypoints) {
        if (this.editable) {
            const changed = connectEnds(this.circuit, from, to, {
                lockable: this.lockable,
                nodeId: () => this.nextNodeId('junction'),
                wireId: () => this.nextWireId(),
                waypoints,
            });
            if (changed) {
                this.commit();
            }
        }
    }

    /**
     * Connect two pins with a wire. Pins are not directed, a pin may have any number of wires.
     *
     * @param {string} from pin key "node:pin"
     * @param {string} to pin key "node:pin"
     * @param {object[]} [waypoints] corners of a wire drawn by hand
     */
    connect(from, to, waypoints) {
        if (!from || !to || from === to) {
            return;
        }
        const dup = this.circuit.wires.some((w) => (w.from === from && w.to === to) || (w.from === to && w.to === from));
        if (!dup) {
            const wire = {id: this.nextWireId(), from, to};
            setWaypoints(wire, waypoints || []);
            this.circuit.wires.push(wire);
            this.commit();
        }
    }

    /**
     * Shape a wire by hand, or return it to the automatic route with an empty list; recorded when final.
     *
     * @param {string} id wire id
     * @param {object[]} waypoints corners of the wire
     * @param {boolean} final true when the change is finished
     */
    shapeWire(id, waypoints, final) {
        const wire = this.circuit.wires.find((w) => w.id === id);
        if (!wire || !this.canvas.canShape(wire)) {
            return;
        }
        setWaypoints(wire, waypoints);
        if (final) {
            this.history.push(this.circuit);
            this.renderInspector();
        }
        this.refresh();
    }

    /**
     * A wire id that is not used yet.
     *
     * @returns {string}
     */
    nextWireId() {
        const used = new Set(this.circuit.wires.map((w) => w.id));
        let n = used.size + 1;
        while (used.has('w' + n)) {
            n++;
        }
        return 'w' + n;
    }

    /**
     * Delete the selected node (with its wires) or wire.
     */
    deleteSelection() {
        const sel = this.selection;
        if (!sel || !this.editable) {
            return;
        }
        if (sel.type === 'wire') {
            const wire = this.circuit.wires.find((w) => w.id === sel.id);
            if (wire && wire.locked && !this.lockable) {
                return;
            }
            this.circuit.wires = this.circuit.wires.filter((w) => w.id !== sel.id);
            tidyJunctions(this.circuit, [wire.from, wire.to].map((key) => key.split(':')[0]), this.lockable);
        } else {
            const node = this.node(sel.id);
            if (!node || (node.locked && !this.lockable)) {
                return;
            }
            this.deleteNode(node);
        }
        this.selection = null;
        this.commit();
    }

    /**
     * Remove a node with its wires. A junction between two wires leaves them joined, and junctions at the far ends of the
     * removed wires are cleaned up.
     *
     * @param {object} node circuit node
     */
    deleteNode(node) {
        const touches = (w) => [w.from, w.to].some((key) => key.split(':')[0] === node.id);
        const own = this.circuit.wires.filter(touches);
        if (node.type === 'JUNCTION' && own.length === 2) {
            tidyJunctions(this.circuit, [node.id], this.lockable);
            return;
        }
        this.circuit.nodes = this.circuit.nodes.filter((n) => n !== node);
        this.circuit.wires = this.circuit.wires.filter((w) => !touches(w));
        tidyJunctions(this.circuit, [].concat(...own.map((w) => [w.from, w.to])).map((key) => key.split(':')[0]), this.lockable);
    }

    /**
     * A node id that is not used yet.
     *
     * @param {string} prefix start of the id
     * @returns {string}
     */
    nextNodeId(prefix) {
        let n = 1;
        while (this.node(prefix + n)) {
            n++;
        }
        return prefix + n;
    }

    /**
     * Add a component from the palette at a free place.
     *
     * @param {string} type node type
     */
    addNode(type) {
        if (!this.isAllowed(type)) {
            return;
        }
        let n = 1;
        const prefix = type.toLowerCase().replace('_', '');
        while (this.node(prefix + n)) {
            n++;
        }
        const node = {id: prefix + n, type, x: 0, y: 0};
        const cfg = DEFAULTS[type];
        if (cfg) {
            node.label = type === 'NOTE' ? cfg.label : cfg.label + n;
            if (cfg.props) {
                node.props = Object.assign({}, cfg.props);
            }
        }
        this.circuit.nodes.push(node);
        this.placeLast();
    }

    /**
     * Give the node added last a free place, select it and record the change.
     */
    placeLast() {
        const node = this.circuit.nodes[this.circuit.nodes.length - 1];
        const {w, h} = sizeOf(node);
        const others = this.circuit.nodes.slice(0, -1);
        let x = GRID;
        let y = GRID * 2;
        const taken = (px, py) => others.some((o) => {
            const s = sizeOf(o);
            return px < o.x + s.w + GRID && px + w + GRID > o.x && py < o.y + s.h + GRID && py + h + GRID > o.y;
        });
        while (taken(x, y)) {
            y += GRID * 2;
            if (y > 600) {
                y = GRID * 2;
                x += 140;
            }
        }
        node.x = x;
        node.y = y;
        this.selection = {type: 'node', id: node.id};
        this.commit();
    }

    /**
     * Undo or redo.
     *
     * @param {boolean} redo true for redo
     */
    step(redo) {
        const circuit = redo ? this.history.redo() : this.history.undo();
        if (circuit) {
            this.circuit = circuit;
            this.selection = null;
            this.structureChanged();
        }
    }

    /**
     * Load a circuit (preset or import) and start a new history.
     *
     * @param {object} circuit valid circuit with positions
     */
    load(circuit) {
        this.circuit = circuit;
        this.history.reset(circuit);
        this.selection = null;
        this.structureChanged();
        this.renderFaultPanel();
        this.canvas.fit();
    }

    /**
     * Download the circuit as a JSON file.
     */
    exportJson() {
        const blob = new Blob([JSON.stringify(this.circuit, null, 2)], {type: 'application/json'});
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'electrolab-circuit.json';
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }

    /**
     * Read a circuit from a chosen file.
     *
     * @param {File} file chosen file
     */
    async importJson(file) {
        try {
            const circuit = JSON.parse(await file.text());
            const error = validateCircuit(circuit);
            if (error) {
                this.regions.status.textContent = t('status_import_error', error);
                return;
            }
            circuit.nodes.forEach((n, i) => {
                if (!Number.isInteger(n.x) || !Number.isInteger(n.y)) {
                    n.x = GRID + (i % 6) * 140;
                    n.y = GRID * 2 + Math.floor(i / 6) * 100;
                }
            });
            this.load(circuit);
            this.regions.status.textContent = t('status_imported');
        } catch (e) {
            this.regions.status.textContent = t('status_import_error', 'JSON');
        }
    }

    /**
     * Delegated clicks on buttons with a data-action.
     *
     * @param {MouseEvent} e event
     */
    onClick(e) {
        const button = e.target.closest('[data-action]');
        if (!button || button.tagName === 'SELECT' || button.tagName === 'INPUT') {
            return;
        }
        const actions = {
            'undo': () => this.step(false),
            'redo': () => this.step(true),
            'zoom-in': () => this.canvas.zoom(1.25),
            'zoom-out': () => this.canvas.zoom(0.8),
            'fit': () => this.canvas.fit(),
            'export': () => this.exportJson(),
            'export-svg': () => downloadSvg(this.canvas.svg, 'electrolab-circuit'),
            'export-png': () => downloadPng(this.canvas.svg, 'electrolab-circuit').catch(Notification.exception),
            'import': () => this.root.querySelector('[data-action="import-file"]').click(),
            'add': () => this.addNode(button.dataset.type),
            'delete': () => this.deleteSelection(),
            'rotate': () => this.rotate(1),
            'flip': () => this.flip(),
            'toggle-wire-lock': () => this.toggleWireLock(),
            'auto-route': () => this.selection && this.shapeWire(this.selection.id, [], true),
            'predict-compare': () => this.comparePrediction(button.dataset.id),
        };
        if (actions[button.dataset.action]) {
            actions[button.dataset.action]();
        }
    }

    /**
     * Delegated changes of selects and inputs.
     *
     * @param {Event} e event
     */
    onChange(e) {
        const field = e.target.closest('[data-action]');
        if (!field) {
            return;
        }
        const node = this.selection && this.selection.type === 'node' ? this.node(this.selection.id) : null;
        const value = field.value;
        const numeric = (min, max, key) => () => node && this.setProp(node, () => {
            const v = Number(value);
            if (Number.isFinite(v) && v >= min && v <= max) {
                node.props = node.props || {};
                node.props[key] = v;
                if (MODELS[node.type] && !keepsModel(node.type, key)) {
                    delete node.props.model;
                }
            }
        });
        const handlers = {
            'preset': () => {
                const circuit = getPreset(value);
                if (circuit) {
                    this.presetId = value;
                    this.load(circuit);
                }
            },
            'import-file': () => field.files[0] && this.importJson(field.files[0]),
            'select-node': () => this.select(value ? {type: 'node', id: value} : null),
            'prop-locked': () => node && this.lockable && this.setProp(node, () => {
                if (field.checked) {
                    node.locked = true;
                } else {
                    delete node.locked;
                }
            }, true),
            'prop-hidden': () => node && this.lockable && this.setProp(node, () => {
                if (field.checked) {
                    node.hidden = true;
                    node.locked = true;
                } else {
                    delete node.hidden;
                }
            }, true),
            'fault-kind': () => node && this.lockable && this.setProp(node, () => this.setFault(node, value), true),
            'fault-factor': () => node && this.lockable && node.fault && node.fault.kind === 'drift' && this.setProp(node, () => {
                const v = Number(value);
                if (Number.isFinite(v) && v >= 0.01 && v <= 100) {
                    node.fault = {kind: 'drift', factor: v};
                }
            }, true),
            'predict-value': () => this.setAnswerMeta('predictions', field.dataset.id, value === '' ? null : Number(value)),
            'diagnose-part': () => this.setDiagnosis({part: value}),
            'diagnose-kind': () => this.setDiagnosis({kind: value}),
            'prop-label': () => node && this.setProp(node, () => {
                node.label = value;
            }),
            'prop': () => numeric(Number(field.min), Number(field.max), field.dataset.key)(),
            'model': () => node && MODELS[node.type] && this.setProp(node, () => {
                const preset = MODELS[node.type][value];
                node.props = Object.assign({}, MODEL_DEFAULTS[node.type], node.props || {});
                if (preset) {
                    Object.assign(node.props, preset, {model: value});
                } else {
                    delete node.props.model;
                }
            }),
            'prop-select': () => node && this.setProp(node, () => {
                node.props = node.props || {};
                node.props[field.dataset.key] = Number(value);
            }),
            'prop-closed': () => node && this.setProp(node, () => {
                node.props = node.props || {};
                node.props.closed = Number(value) ? 1 : 0;
            }),
            'prop-pos': () => node && this.setProp(node, () => {
                node.props = node.props || {};
                node.props.pos = Number(value) ? 1 : 0;
            }),
            'connect-pin': () => {
                if (!node) {
                    return;
                }
                const key = node.id + ':' + field.dataset.pin;
                if (!value) {
                    const before = this.circuit.wires.length;
                    this.circuit.wires = this.circuit.wires.filter((w) => w.locked || (w.from !== key && w.to !== key));
                    if (this.circuit.wires.length !== before) {
                        this.commit();
                    }
                } else {
                    this.connect(value, key);
                }
            },
        };
        if (handlers[field.dataset.action]) {
            handlers[field.dataset.action]();
        }
    }

    /**
     * Apply a property change and record it.
     *
     * @param {object} node node being edited
     * @param {function(): void} apply the change
     * @param {boolean} [force] apply even to a locked node (changing the lock itself)
     */
    setProp(node, apply, force = false) {
        if ((node.locked && !force && !this.lockable) || !this.editable) {
            return;
        }
        apply();
        this.commit();
    }

    /**
     * Lock or unlock the selected wire (question authors only).
     */
    toggleWireLock() {
        const sel = this.selection;
        const wire = sel && sel.type === 'wire' && this.lockable ? this.circuit.wires.find((w) => w.id === sel.id) : null;
        if (wire) {
            if (wire.locked) {
                delete wire.locked;
            } else {
                wire.locked = true;
            }
            this.commit();
        }
    }

    /**
     * Keyboard shortcuts of the workspace: undo and redo.
     *
     * @param {KeyboardEvent} e event
     */
    onKey(e) {
        if (!this.editable || !(e.ctrlKey || e.metaKey) || e.target.closest('input, textarea')) {
            return;
        }
        if (e.key === 'z' || e.key === 'Z') {
            e.preventDefault();
            this.step(e.shiftKey);
        } else if (e.key === 'y' || e.key === 'Y') {
            e.preventDefault();
            this.step(true);
        }
    }

    /**
     * Context for the properties template.
     *
     * @returns {object}
     */
    inspectorContext() {
        const sel = this.selection;
        const label = (n) => t('type_' + n.type) + ' ' + (n.label || n.id);
        const context = {
            editable: this.editable,
            nodes: this.circuit.nodes.map((n) => ({
                id: n.id, label: label(n), selected: !!sel && sel.type === 'node' && sel.id === n.id,
            })),
            hasNode: false,
            hasWire: false,
        };
        if (sel && sel.type === 'wire') {
            const wire = this.circuit.wires.find((w) => w.id === sel.id);
            if (wire) {
                const name = (key) => {
                    const n = this.node(key.split(':')[0]);
                    return (n.label || n.id) + ' (' + key.split(':')[1] + ')';
                };
                context.hasWire = true;
                context.wireText = t('wire_selected', {from: name(wire.from), to: name(wire.to)});
                context.wireLocked = !!wire.locked;
                context.wireLockable = this.lockable;
                context.wireCanDelete = this.editable && (!wire.locked || this.lockable);
                context.wireShaped = this.canvas.canShape(wire) && waypointsOf(wire).length > 0;
            }
        } else if (sel) {
            const node = this.node(sel.id);
            if (node) {
                context.hasNode = true;
                context.node = this.nodeContext(node);
            }
        }
        return context;
    }

    /**
     * Pin connection dropdowns for the selected node: every pin of every component can be chosen.
     *
     * @param {object} node circuit node
     * @returns {object[]}
     */
    pinSelectsContext(node) {
        if (!this.editable) {
            return [];
        }
        const sources = [];
        this.circuit.nodes.forEach((n) => {
            (pinsOf(n) || []).forEach((pin) => {
                sources.push({value: n.id + ':' + pin, label: (n.label || n.id) + ' (' + pin + ')'});
            });
        });
        return (pinsOf(node) || []).map((name) => {
            const key = node.id + ':' + name;
            const wire = this.circuit.wires.find((w) => w.from === key || w.to === key);
            let peer = '';
            if (wire) {
                peer = wire.from === key ? wire.to : wire.from;
            }
            return {
                name,
                fixed: false,
                text: t('connect_pin', name),
                options: [{value: '', label: t('unconnected'), selected: !peer}].concat(
                    sources.filter((s) => s.value !== key)
                        .map((s) => ({value: s.value, label: s.label, selected: s.value === peer}))),
            };
        });
    }

    /**
     * Properties of one node for the template.
     *
     * @param {object} node circuit node
     * @returns {object}
     */
    nodeContext(node) {
        const p = TYPES.includes(node.type) ? propsOf(node) : {};
        return {
            id: node.id,
            typeLabel: t('type_' + node.type),
            label: node.label || '',
            locked: !!node.locked,
            canEdit: this.editable && (!node.locked || this.lockable),
            lockable: this.lockable,
            hasLabel: !['GROUND', 'JUNCTION'].includes(node.type),
            canRotate: this.canRotate(node),
            hiddenNote: !!node.hidden && !this.lockable,
            hidden: !!node.hidden,
            canHide: this.lockable && !['GROUND', 'JUNCTION', 'NOTE'].includes(node.type),
            fault: this.lockable ? this.faultContext(node) : null,
            fields: (node.hidden && !this.lockable ? [] : FIELDS[node.type] || []).map((f) => ({
                key: f.key, label: t(f.str), min: f.min, max: f.max, step: f.step, value: p[f.key],
            })),
            hasModels: !!MODELS[node.type] && !(node.hidden && !this.lockable),
            models: MODELS[node.type] ? [{value: '', label: t('model_custom'), selected: !node.props?.model}].concat(
                Object.keys(MODELS[node.type]).map((m) => ({value: m, label: modelLabel(m), selected: node.props?.model === m}))) :
                [],
            hasPos: node.type === 'SWITCH_SPDT',
            posOptions: [
                {value: 0, label: t('spdt_a'), selected: p.pos === 0},
                {value: 1, label: t('spdt_b'), selected: p.pos === 1},
            ],
            selects: node.hidden && !this.lockable ? [] : this.selectsOf(node, p),
            hasClosed: node.type === 'SWITCH' || node.type === 'SWITCH_TIMED',
            closedLabel: t(node.type === 'SWITCH_TIMED' ? 'prop_closed_initial' : 'prop_closed'),
            closedOptions: [
                {value: 1, label: t('switch_closed'), selected: p.closed === 1},
                {value: 0, label: t('switch_open'), selected: p.closed === 0},
            ],
            pins: this.pinSelectsContext(node),
        };
    }

    /**
     * The fault controls of the inspector (question authors only); null for a part that cannot fail.
     *
     * @param {object} node circuit node
     * @returns {object|null}
     */
    faultContext(node) {
        const kinds = [];
        if (FAULT_PINS[node.type]) {
            kinds.push('open');
            if (!['VOLTAGE_SOURCE', 'WAVE_SOURCE', 'THREE_PHASE_SOURCE', 'REGULATOR', 'BATTERY'].includes(node.type)) {
                kinds.push('short');
            }
        }
        if (FAULT_DRIFT[node.type]) {
            kinds.push('drift');
        }
        if (!kinds.length) {
            return null;
        }
        const current = node.fault ? node.fault.kind : '';
        return {
            options: [{value: '', label: t('fault_none'), selected: current === ''}].concat(
                kinds.map((k) => ({value: k, label: t('fault_' + k), selected: current === k}))),
            isDrift: current === 'drift',
            factor: current === 'drift' ? node.fault.factor : 2,
        };
    }

    /**
     * Set or clear the fault of a node.
     *
     * @param {object} node circuit node
     * @param {string} kind '', open, short or drift
     */
    setFault(node, kind) {
        if (!kind) {
            delete node.fault;
        } else {
            node.fault = kind === 'drift' ? {kind, factor: 2} : {kind};
        }
    }

    /**
     * Store a value of the student in circuit.meta (estimates of a prediction question).
     *
     * @param {string} group meta key
     * @param {string} id key inside the group
     * @param {number|null} value number or null to remove
     */
    setAnswerMeta(group, id, value) {
        if (!this.editable || (value !== null && !Number.isFinite(value))) {
            return;
        }
        const meta = Object.assign({}, this.circuit.meta || {});
        meta[group] = Object.assign({}, meta[group] || {});
        if (value === null) {
            delete meta[group][id];
        } else {
            meta[group][id] = value;
        }
        this.circuit.meta = meta;
        this.refresh();
    }

    /**
     * Set or remove a key of circuit.meta (question authors: the quantities of a prediction, the diagnosis settings).
     *
     * @param {string} key meta key
     * @param {*} value new value, undefined to remove the key
     */
    setMeta(key, value) {
        if (!this.lockable) {
            return;
        }
        const meta = Object.assign({}, this.circuit.meta || {});
        if (value === undefined) {
            delete meta[key];
        } else {
            meta[key] = value;
        }
        this.circuit.meta = meta;
        this.commit();
    }

    /**
     * Store the diagnosis of the student (the faulty part and the kind of fault).
     *
     * @param {object} change part or kind
     */
    setDiagnosis(change) {
        if (!this.editable) {
            return;
        }
        const meta = Object.assign({}, this.circuit.meta || {});
        meta.diagnosis = Object.assign({}, meta.diagnosis || {}, change);
        this.circuit.meta = meta;
        this.refresh();
    }

    /**
     * Render the panel of a prediction or diagnosis question; nothing for other circuits and for question authors.
     */
    renderFaultPanel() {
        const region = this.regions.fault;
        const meta = this.circuit.meta || {};
        const predict = Array.isArray(meta.predict) ? meta.predict : [];
        const diagnose = meta.diagnose && typeof meta.diagnose === 'object' ? meta.diagnose : null;
        if (!region || this.lockable || (!predict.length && !diagnose)) {
            if (region) {
                region.hidden = true;
            }
            return;
        }
        const answers = meta.predictions || {};
        const chosen = meta.diagnosis || {};
        const listed = diagnose && Array.isArray(diagnose.parts) ? diagnose.parts : null;
        const context = {
            enabled: this.editable,
            hasPredict: predict.length > 0,
            items: predict.map((item) => ({
                id: item.id, label: item.label, unit: item.unit || '', estimate: t('predict_estimate', item.unit || ''),
                value: answers[item.id] === undefined ? '' : answers[item.id],
            })),
            hasDiagnose: !!diagnose,
            parts: [{value: '', label: t('diagnose_unchosen'), selected: !chosen.part}].concat(
                this.circuit.nodes.filter((n) => FAULT_PINS[n.type] && (!listed || listed.includes(n.id))).map((n) => ({
                    value: n.id, label: n.label || n.id, selected: chosen.part === n.id,
                }))),
            kinds: [{value: '', label: t('diagnose_unchosen'), selected: !chosen.kind}].concat(
                DIAGNOSE_KINDS.map((k) => ({value: k, label: t('diagnose_' + k), selected: chosen.kind === k}))),
        };
        Templates.renderForPromise('filter_electrolab/faultpanel', context).then(({html, js}) => {
            Templates.replaceNodeContents(region, html, js);
            region.hidden = false;
            return;
        }).catch(Notification.exception);
    }

    /**
     * Show the simulated value next to the estimate of a prediction.
     *
     * @param {string} id id of the predicted quantity
     */
    comparePrediction(id) {
        const meta = this.circuit.meta || {};
        const item = (meta.predict || []).find((p) => p.id === id);
        const out = this.regions.fault.querySelector(`[data-result="${id}"]`);
        if (!item || !out) {
            return;
        }
        const estimate = (meta.predictions || {})[id];
        const table = PREDICT_METRICS[item.metric];
        const actual = table && this.result && this.result.status === 'ok' ? (this.result[table] || {})[item.node] : undefined;
        if (estimate === undefined) {
            out.textContent = t('predict_empty');
        } else if (actual === undefined || actual === null) {
            out.textContent = t('predict_na');
        } else {
            const diff = Math.abs(actual) > 1e-12 ? ((estimate - actual) / Math.abs(actual) * 100).toFixed(1) + ' %' :
                Number((estimate - actual).toPrecision(3)) + ' ' + (item.unit || '');
            out.textContent = t('predict_result', {value: Number(actual.toPrecision(4)), unit: item.unit || '', error: diff});
        }
    }

    /**
     * Drop-down properties of a part: the waveform of a generator, the model of a transformer.
     *
     * @param {object} node circuit node
     * @param {object} p properties with defaults
     * @returns {object[]} selects for the inspector template
     */
    selectsOf(node, p) {
        if (node.type === 'VOLTMETER' || node.type === 'AMMETER') {
            return [{
                key: 'display', label: t('prop_display'),
                options: [0, 1].map((v) => ({
                    value: v, label: t(v ? 'display_analog' : 'display_digital'), selected: p.display === v,
                })),
            }];
        }
        if (node.type === 'LOGIC_GATE') {
            return [['kind', 'prop_gate_kind', LOGIC_KINDS], ['family', 'prop_gate_family', LOGIC_FAMILIES]].map(
                ([key, label, names]) => ({
                    key, label: t(label), options: names.map((name, i) => ({value: i, label: name, selected: p[key] === i})),
                }));
        }
        if (node.type === 'OHMMETER') {
            return [{
                key: 'mode', label: t('prop_meter_mode'),
                options: [0, 1].map((v) => ({value: v, label: t(v ? 'meter_diode' : 'meter_ohms'), selected: p.mode === v})),
            }];
        }
        if (node.type === 'WAVE_SOURCE') {
            return [{
                key: 'shape', label: t('prop_shape'),
                options: ['sine', 'square', 'triangle', 'pulse'].map((name, i) => ({
                    value: i, label: t('wave_' + name), selected: p.shape === i,
                })),
            }];
        }
        if (THREE_TYPES.includes(node.type)) {
            const selects = [{
                key: 'delta', label: t('prop_connection'),
                options: [0, 1].map((v) => ({value: v, label: t(v ? 'three_delta' : 'three_star'), selected: p.delta === v})),
            }];
            if (node.type === 'THREE_PHASE_SOURCE') {
                selects.push({
                    key: 'sequence', label: t('prop_sequence'),
                    options: [0, 1].map((v) => ({value: v, label: t(v ? 'three_acb' : 'three_abc'), selected: p.sequence === v})),
                });
            }
            return selects;
        }
        if (node.type === 'OPAMP') {
            return [{
                key: 'ideal', label: t('prop_ideal'),
                options: [0, 1].map((v) => ({
                    value: v, label: t(v ? 'opamp_ideal' : 'opamp_real'), selected: p.ideal === v,
                })),
            }];
        }
        if (isTransformer(node)) {
            return [{
                key: 'ideal', label: t('prop_ideal'),
                options: [0, 1].map((v) => ({
                    value: v, label: t(v ? 'transformer_ideal' : 'transformer_real'), selected: p.ideal === v,
                })),
            }];
        }
        return [];
    }

    /**
     * Render the properties panel.
     */
    renderInspector() {
        const token = ++this.token.inspector;
        Templates.renderForPromise('filter_electrolab/inspector', this.inspectorContext()).then(({html, js}) => {
            if (token === this.token.inspector) {
                Templates.replaceNodeContents(this.regions.inspector, html, js);
            }
            return;
        }).catch(Notification.exception);
    }

    /**
     * Status text of a part for the analysis table, and whether it is a warning.
     *
     * @param {object} n circuit node
     * @returns {{state: string, warn: boolean}}
     */
    partState(n) {
        let state = '';
        let warn = false;
        if (n.type === 'LED' && this.result.leds[n.id]) {
            const info = this.result.leds[n.id];
            warn = info.overcurrent;
            state = info.overcurrent ? t('led_overcurrent') : t(info.lit ? 'led_lit' : 'led_off');
        } else if (n.type === 'SWITCH') {
            state = t(propsOf(n).closed === 1 ? 'switch_closed' : 'switch_open');
        } else if (n.type === 'SWITCH_SPDT') {
            state = t(propsOf(n).pos === 0 ? 'spdt_a' : 'spdt_b');
        } else if (n.type === 'LAMP' && this.result.lamps[n.id]) {
            const info = this.result.lamps[n.id];
            warn = info.overload;
            state = info.overload ? t('lamp_overload') : Math.round(info.brightness * 100) + ' %';
        } else if (n.type === 'FUSE' && this.result.fuses[n.id]) {
            warn = this.result.fuses[n.id].blown;
            state = t(warn ? 'fuse_blown' : 'fuse_ok');
        } else {
            return instrumentState(n, this.result) || this.activeState(n);
        }
        return {state, warn};
    }

    /**
     * Status text of an op-amp, diode or transistor for the analysis table.
     *
     * @param {object} n circuit node
     * @returns {{state: string, warn: boolean}}
     */
    activeState(n) {
        const op = this.result.opamps ? this.result.opamps[n.id] : null;
        const info = this.result.semis ? this.result.semis[n.id] : null;
        if (op) {
            return {state: t('opamp_' + op.state), warn: false};
        }
        const reg = this.result.regulators ? this.result.regulators[n.id] : null;
        if (reg) {
            return {state: t('regulator_' + reg.state), warn: reg.state === 'limit'};
        }
        const thy = this.result.thyristors ? this.result.thyristors[n.id] : null;
        if (thy) {
            return {state: t('thy_' + thy.state), warn: false};
        }
        if (info) {
            const note = info.overload ? ' (' + t('semi_overload') + ')' : '';
            return {state: t('region_' + info.region) + note, warn: !!info.overload};
        }
        return {state: '', warn: false};
    }

    /**
     * Context for the analysis template.
     *
     * @returns {object}
     */
    analysisContext() {
        if (!this.result || this.result.status !== 'ok') {
            return {hasTable: false, message: this.statusText()};
        }
        const shown = (n) => TYPES.includes(n.type) && !['GROUND', 'JUNCTION'].includes(n.type) && !THREE_TYPES.includes(n.type);
        const rows = this.circuit.nodes.filter(shown).map((n) => {
            const v = this.result.voltages[n.id] || 0;
            const cur = this.result.currents[n.id] || 0;
            const {state, warn} = this.partState(n);
            const pw = this.result.powers[n.id];
            if (n.type === 'OHMMETER') {
                const r = this.result.resistances[n.id];
                const diode = propsOf(n).mode === 1;
                const open = diode ? 'OL' : '∞';
                return {
                    label: n.label || n.id, voltage: '', current: '', power: '',
                    state: r === null ? open : Number(r.toFixed(3)) + (diode ? ' V' : ' Ω'), warn: false,
                };
            }
            return {
                label: n.label || n.id, voltage: Number(v.toFixed(3)) + ' V', current: formatCurrent(cur),
                power: pw === undefined ? '' : formatPower(pw), state, warn,
            };
        });
        return {hasTable: rows.length > 0, rows, message: ''};
    }

    /**
     * Render the results table.
     */
    renderAnalysis() {
        if (!this.analyzer) {
            return;
        }
        const token = ++this.token.analysis;
        Templates.renderForPromise('filter_electrolab/analysis', this.analysisContext()).then(({html, js}) => {
            if (token === this.token.analysis) {
                Templates.replaceNodeContents(this.regions.analysis, html, js);
            }
            return;
        }).catch(Notification.exception);
    }
}
