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
import {Canvas} from './canvas';
import {History} from './history';
import {PRESETS, getPreset} from './presets';
import {sizeOf, GRID} from './geometry';
import {t} from './strings';
import {downloadSvg, downloadPng} from './exporter';
import {validateCircuit, solveCircuit, TYPES, pinsOf, propsOf} from '../engine/dc';

const PALETTE = [
    {key: 'components', types: TYPES},
    {key: 'other', types: ['NOTE']},
];

const DEFAULTS = {
    VOLTAGE_SOURCE: {label: 'V', props: {voltage: 5}},
    RESISTOR: {label: 'R', props: {resistance: 1000}},
    SWITCH: {label: 'S', props: {closed: 1}},
    LED: {label: 'D', props: {vf: 2, rOn: 20, maxCurrent: 0.03}},
    VOLTMETER: {label: 'VM'},
    AMMETER: {label: 'AM'},
    NOTE: {label: 'Note'},
};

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
                label: t('group_' + group),
                presets: PRESETS.filter((p) => p.group === group).map((p) => ({
                    id: p.id, label: t('preset_' + p.id + '_title'), selected: p.id === this.presetId,
                })),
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
        ['canvas', 'inspector', 'analysis', 'status'].forEach((name) => {
            this.regions[name] = this.root.querySelector(`[data-region="${name}"]`);
        });
        this.canvas = new Canvas(this.regions.canvas, {
            editable: this.editable,
            lockable: this.lockable,
            onToggle: (id) => this.toggle(id),
            onMove: (id, x, y, final) => this.moveNode(id, x, y, final),
            onConnect: (from, to) => this.connect(from, to),
            onSelect: (sel) => this.select(sel),
            onDelete: () => this.deleteSelection(),
            onNudge: (dx, dy) => this.nudge(dx, dy),
        });
        this.root.addEventListener('click', (e) => this.onClick(e));
        this.root.addEventListener('change', (e) => this.onChange(e));
        this.root.addEventListener('keydown', (e) => this.onKey(e));
        this.structureChanged();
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
     * The circuit gained or lost components or wires: solve it again and redraw everything.
     */
    structureChanged() {
        this.result = solveCircuit(this.circuit);
        this.refresh();
        this.renderInspector();
    }

    /**
     * Redraw the drawing area, the analysis and the buttons.
     */
    refresh() {
        this.canvas.render(this.circuit, this.selection, this.result);
        this.renderAnalysis();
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
        node.props.closed = propsOf(node).closed === 1 ? 0 : 1;
        this.result = solveCircuit(this.circuit);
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
     * Connect two pins with a wire. Pins are not directed, a pin may have any number of wires.
     *
     * @param {string} from pin key "node:pin"
     * @param {string} to pin key "node:pin"
     */
    connect(from, to) {
        if (!from || !to || from === to) {
            return;
        }
        const dup = this.circuit.wires.some((w) => (w.from === from && w.to === to) || (w.from === to && w.to === from));
        if (!dup) {
            this.circuit.wires.push({id: this.nextWireId(), from, to});
            this.commit();
        }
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
        } else {
            const node = this.node(sel.id);
            if (!node || (node.locked && !this.lockable)) {
                return;
            }
            this.circuit.nodes = this.circuit.nodes.filter((n) => n.id !== sel.id);
            this.circuit.wires = this.circuit.wires.filter((w) => w.from.split(':')[0] !== sel.id &&
                w.to.split(':')[0] !== sel.id);
        }
        this.selection = null;
        this.commit();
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
            'toggle-wire-lock': () => this.toggleWireLock(),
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
            'prop-label': () => node && this.setProp(node, () => {
                node.label = value;
            }),
            'prop-voltage': numeric(0, 100, 'voltage'),
            'prop-resistance': numeric(0.1, 10000000, 'resistance'),
            'prop-vf': numeric(0.1, 10, 'vf'),
            'prop-closed': () => node && this.setProp(node, () => {
                node.props = node.props || {};
                node.props.closed = Number(value) ? 1 : 0;
            }),
            'connect-pin': () => node && this.connect(value, node.id + ':' + field.dataset.pin),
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
        return (pinsOf(node) || []).map((name) => ({
            name,
            fixed: false,
            text: t('connect_pin', name),
            options: [{value: '', label: t('unconnected'), selected: true}].concat(
                sources.filter((s) => s.value !== node.id + ':' + name)
                    .map((s) => ({value: s.value, label: s.label, selected: false}))),
        }));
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
            hasLabel: node.type !== 'GROUND',
            hasVoltage: node.type === 'VOLTAGE_SOURCE',
            voltage: p.voltage === undefined ? 5 : p.voltage,
            hasResistance: node.type === 'RESISTOR',
            resistance: p.resistance === undefined ? 1000 : p.resistance,
            hasClosed: node.type === 'SWITCH',
            closedOptions: [
                {value: 1, label: t('switch_closed'), selected: p.closed === 1},
                {value: 0, label: t('switch_open'), selected: p.closed === 0},
            ],
            hasVf: node.type === 'LED',
            vf: p.vf === undefined ? 2 : p.vf,
            pins: this.pinSelectsContext(node),
        };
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
     * Context for the analysis template.
     *
     * @returns {object}
     */
    analysisContext() {
        if (!this.result || this.result.status !== 'ok') {
            return {hasTable: false, message: this.statusText()};
        }
        const rows = this.circuit.nodes.filter((n) => TYPES.includes(n.type) && n.type !== 'GROUND').map((n) => {
            const v = this.result.voltages[n.id] || 0;
            const cur = this.result.currents[n.id] || 0;
            let state = '';
            let warn = false;
            if (n.type === 'LED' && this.result.leds[n.id]) {
                const info = this.result.leds[n.id];
                warn = info.overcurrent;
                state = info.overcurrent ? t('led_overcurrent') : t(info.lit ? 'led_lit' : 'led_off');
            } else if (n.type === 'SWITCH') {
                state = t(propsOf(n).closed === 1 ? 'switch_closed' : 'switch_open');
            }
            return {label: n.label || n.id, voltage: Number(v.toFixed(3)) + ' V', current: formatCurrent(cur), state, warn};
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
