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
 * Entry point of filter_electrolab: mounts a workspace in every [data-electrolab] container of the page.
 *
 * Attributes: data-preset (preset id), data-circuit (electrolab-v1 JSON), data-mode ("sandbox" or "readonly"),
 * data-analyzer ("0" hides the analysis), data-presets ("0" hides the exercise menu).
 *
 * @module     filter_electrolab/viewer
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {Workspace} from './ui/workspace';
import {load} from './ui/langload';
import {validateCircuit} from './engine/dc';

/**
 * Circuit given in the data-circuit attribute, or null when missing or invalid.
 *
 * @param {Element} node container
 * @returns {object|null}
 */
function embeddedCircuit(node) {
    if (!node.dataset.circuit) {
        return null;
    }
    try {
        const circuit = JSON.parse(node.dataset.circuit);
        if (validateCircuit(circuit) !== null) {
            return null;
        }
        circuit.nodes.forEach((n, i) => {
            if (!Number.isInteger(n.x) || !Number.isInteger(n.y)) {
                n.x = 20 + (i % 6) * 140;
                n.y = 40 + Math.floor(i / 6) * 100;
            }
        });
        return circuit;
    } catch (e) {
        return null;
    }
}

/**
 * Mount all unmounted ElectroLab widgets of the page.
 */
export async function init() {
    await load();
    document.querySelectorAll('[data-electrolab]:not([data-electrolab-mounted])').forEach((node) => {
        node.setAttribute('data-electrolab-mounted', '1');
        const readonly = node.dataset.mode === 'readonly';
        new Workspace(node, {
            circuit: embeddedCircuit(node),
            preset: node.dataset.preset,
            editable: !readonly,
            analyzer: node.dataset.analyzer !== '0',
            showPresets: node.dataset.presets !== '0' && !node.dataset.circuit,
        });
    });
}
