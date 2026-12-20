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
 * Every label of a property field has its text for JavaScript.
 *
 * @module     filter_electrolab/tests/unit/strings.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {STR} from '../../amd/src/ui/strings-lazy.js';

test('every property label used by the workspace is among the strings', () => {
    const source = readFileSync(new URL('../../amd/src/ui/workspace.js', import.meta.url), 'utf8');
    const keys = [...new Set(source.match(/'prop_[a-z0-9_]+'/g).map((s) => s.slice(1, -1)))];
    assert.deepEqual(keys.filter((k) => STR[k] === undefined), []);
});
