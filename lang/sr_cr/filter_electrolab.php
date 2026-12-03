<?php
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
 * Strings for component 'filter_electrolab', language 'sr_cr'.
 *
 * @package    filter_electrolab
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

$string['analysis'] = 'Анализа';
$string['canvas_label'] = 'Површина за цртање кола. Изаберите компоненту, па у панелу својстава повежите њене пинове тастатуром.';
$string['col_component'] = 'Компонента';
$string['col_current'] = 'Струја';
$string['col_state'] = 'Стање';
$string['col_voltage'] = 'Напон';
$string['connect_pin'] = 'Пин {$a} је повезан са';
$string['delete'] = 'Обриши';
$string['export'] = 'Извези JSON';
$string['export_png'] = 'Извези PNG';
$string['export_svg'] = 'Извези SVG';
$string['filtername'] = 'ElectroLab симулатор електричних кола';
$string['fit'] = 'Прилагоди приказу';
$string['group_components'] = 'Компоненте';
$string['group_dc'] = 'Једносмерне мреже';
$string['group_other'] = 'Остало';
$string['import'] = 'Увези JSON';
$string['inspector'] = 'Својства';
$string['led_lit'] = 'Светли';
$string['led_off'] = 'Угашена';
$string['led_overcurrent'] = 'Превелика струја!';
$string['locked'] = 'Ова компонента је закључана.';
$string['node_aria'] = '{$a->type} {$a->label}, вредност {$a->value}';
$string['nothing_selected'] = 'Изаберите компоненту или жицу.';
$string['palette'] = 'Компоненте';
$string['pluginname'] = 'ElectroLab симулатор електричних кола';
$string['preset'] = 'Вежба';
$string['preset_led_switch_desc'] = 'Кликните на прекидач да укључите или искључите LED. Смањите R1 испод 100 Ω да видите упозорење на превелику струју.';
$string['preset_led_switch_title'] = 'LED са прекидачем и отпорником';
$string['preset_ohms_law_desc'] = 'Извор од 5 V напаја отпорник од 1 кΩ. Мењајте напон или отпорност и проверите I = U / R на амперметру и волтметру.';
$string['preset_ohms_law_title'] = 'Омов закон';
$string['preset_parallel_kcl_desc'] = 'Извор од 12 V напаја паралелно 600 Ω (20 мА) и 300 Ω (40 мА). Укупни амперметар мери 60 мА = I1 + I2.';
$string['preset_parallel_kcl_title'] = 'Паралелне гране (Први Кирхофов закон)';
$string['preset_voltage_divider_desc'] = 'Напон од 10 V се дели на 1 кΩ и 3 кΩ у редној вези. Волтметар мери 7,5 V на R2 (Други Кирхофов закон).';
$string['preset_voltage_divider_title'] = 'Разделник напона';
$string['privacy:metadata'] = 'Филтер ElectroLab симулатор електричних кола не чува никакве личне податке.';
$string['prop_closed'] = 'Стање прекидача';
$string['prop_label'] = 'Ознака';
$string['prop_locked'] = 'Закључано (студенти не могу да га помере, измене ни обришу)';
$string['prop_resistance'] = 'Отпорност (Ω)';
$string['prop_vf'] = 'Напон прага Вф (V)';
$string['prop_voltage'] = 'Напон (V)';
$string['redo'] = 'Понови';
$string['reset'] = 'Ресетуј коло';
$string['status_import_error'] = 'Овај фајл није исправно ElectroLab коло ({$a}).';
$string['status_imported'] = 'Коло је увезено.';
$string['status_no_ground'] = 'Додајте масу (0 V) како би једносмерно коло имало референтни чвор.';
$string['status_overcurrent'] = 'Упозорење на превелику струју кроз LED: додајте или повећајте редни отпорник.';
$string['status_short'] = 'Детектован кратак спој: проверите напонске изворе и амперметре.';
$string['switch_closed'] = 'Затворен';
$string['switch_open'] = 'Отворен';
$string['table_caption'] = 'DC мерења';
$string['toolbar'] = 'ElectroLab алатна трака';
$string['type_AMMETER'] = 'Амперметар';
$string['type_GROUND'] = 'Маса (0 V)';
$string['type_LED'] = 'LED диода';
$string['type_NOTE'] = 'Белешка';
$string['type_RESISTOR'] = 'Отпорник';
$string['type_SWITCH'] = 'Прекидач';
$string['type_VOLTAGE_SOURCE'] = 'DC напонски извор';
$string['type_VOLTMETER'] = 'Волтметар';
$string['unconnected'] = '(није повезано)';
$string['undo'] = 'Поништи';
$string['wire_aria'] = 'Жица од {$a->from} до {$a->to}, вредност {$a->value}';
$string['wire_lock'] = 'Закључај или откључај ову жицу';
$string['wire_locked_note'] = 'Ова жица је закључана.';
$string['wire_selected'] = 'Жица од {$a->from} до {$a->to}';
$string['zoom_in'] = 'Увећај';
$string['zoom_out'] = 'Умањи';
