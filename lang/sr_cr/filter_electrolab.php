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
$string['col_power'] = 'Снага';
$string['col_state'] = 'Стање';
$string['col_voltage'] = 'Напон';
$string['connect_pin'] = 'Пин {$a} је повезан са';
$string['delete'] = 'Обриши';
$string['export'] = 'Извези JSON';
$string['export_png'] = 'Извези PNG';
$string['export_svg'] = 'Извези SVG';
$string['filtername'] = 'ElectroLab симулатор електричних кола';
$string['fit'] = 'Прилагоди приказу';
$string['fuse_blown'] = 'Прегорео';
$string['fuse_ok'] = 'Исправан';
$string['group_components'] = 'Компоненте';
$string['group_dc'] = 'Једносмерне мреже';
$string['group_other'] = 'Остало';
$string['group_semi'] = 'Полупроводници';
$string['import'] = 'Увези JSON';
$string['inspector'] = 'Својства';
$string['lamp_overload'] = 'Преоптерећена';
$string['led_lit'] = 'Светли';
$string['led_off'] = 'Угашена';
$string['led_overcurrent'] = 'Превелика струја!';
$string['locked'] = 'Ова компонента је закључана.';
$string['model_custom'] = 'Сопствене вредности';
$string['node_aria'] = '{$a->type} {$a->label}, вредност {$a->value}';
$string['nothing_selected'] = 'Изаберите компоненту или жицу.';
$string['palette'] = 'Компоненте';
$string['pluginname'] = 'ElectroLab симулатор електричних кола';
$string['preset'] = 'Вежба';
$string['preset_bjt_divider_bias_desc'] = 'Поларизација разделником даје Иц око 1,31 мА и Вце око 7,8 V. За појачање 300 помера се само на 1,39 мА и 7,55 V: радна тачка је стабилна.';
$string['preset_bjt_divider_bias_title'] = 'Поларизација разделником';
$string['preset_bjt_fixed_bias_desc'] = 'Фиксна поларизација даје Иц око 0,93 мА и Вце око 5,6 V. За појачање 200 радна тачка се помера на 1,86 мА и 1,24 V: фиксна поларизација јако зависи од транзистора.';
$string['preset_bjt_fixed_bias_title'] = 'Фиксна поларизација';
$string['preset_cmos_inverter_desc'] = 'Када је улаз у средини оба транзистора проводе и излаз је близу 1,38 V. Померајте улаз да видите преносну карактеристику.';
$string['preset_cmos_inverter_title'] = 'CMOS инвертор у средини';
$string['preset_current_divider_desc'] = 'Струјни извор од 9 мА се дели на 1 кΩ и 2 кΩ: 6 мА и 3 мА, уз напон од 6 V на оба отпорника.';
$string['preset_current_divider_title'] = 'Струјни разделник';
$string['preset_current_mirror_desc'] = 'Други транзистор копира референтну струју: излазна струја је око 0,98 мА.';
$string['preset_current_mirror_title'] = 'Струјно огледало';
$string['preset_diode_forward_desc'] = 'Извор од 5 V напаја диоду 1N4148 преко отпорника. На диоди је око 0,70 V, а струја је око 13 мА: диода се понаша као скоро константан напон, а не као отпорник.';
$string['preset_diode_forward_title'] = 'Напон проводне диоде';
$string['preset_emitter_follower_desc'] = 'Емитор прати базу, око 0,7 V ниже: излаз је око 4,30 V.';
$string['preset_emitter_follower_title'] = 'Емиторски следилац';
$string['preset_fuse_protection_desc'] = 'R1 = 100 Ω вуче 120 мА, па је осигурач од 0,5 A исправан. Спустите R1 испод 24 Ω и осигурач прегорева и прекида коло.';
$string['preset_fuse_protection_title'] = 'Заштита осигурачем';
$string['preset_lamp_power_desc'] = 'Ватметар показује 12 V, 0,2 A и 2,4 W на сијалици 12 V / 2,4 W. Смањите напон извора и сијалица слабије светли.';
$string['preset_lamp_power_title'] = 'Снага сијалице ватметром';
$string['preset_led_switch_desc'] = 'Кликните на прекидач да укључите или искључите LED. Смањите R1 испод 100 Ω да видите упозорење на превелику струју.';
$string['preset_led_switch_title'] = 'LED са прекидачем и отпорником';
$string['preset_loaded_divider_desc'] = 'R2 и потрошач RL су паралелни (500 Ω), па Воут пада са 6 V на 4 V. Повећајте RL и пратите како се Воут приближава 6 V.';
$string['preset_loaded_divider_title'] = 'Оптерећени напонски разделник';
$string['preset_max_power_desc'] = 'Извор има унутрашњу отпорност 100 Ω. Снага потрошача је највећа (0,25 W) када је RL једнако Ринт; пробајте друге вредности RL.';
$string['preset_max_power_title'] = 'Максимални пренос снаге';
$string['preset_mosfet_switch_desc'] = 'Са 5 V на гејту MOSFET је у триодној области: Вдс је само око 17 мВ при 10 мА.';
$string['preset_mosfet_switch_title'] = 'MOSFET прекидач';
$string['preset_npn_switch_desc'] = 'Базна струја од неколико стотина микроампера доводи NPN у засићење: Иц је око 8,5 мА, а Вце само 0,03 V, па је потрошач потпуно укључен.';
$string['preset_npn_switch_title'] = 'Транзистор као прекидач';
$string['preset_ohms_law_desc'] = 'Извор од 5 V напаја отпорник од 1 кΩ. Мењајте напон или отпорност и проверите I = U / R на амперметру и волтметру.';
$string['preset_ohms_law_title'] = 'Омов закон';
$string['preset_parallel_kcl_desc'] = 'Извор од 12 V напаја паралелно 600 Ω (20 мА) и 300 Ω (40 мА). Укупни амперметар мери 60 мА = I1 + I2.';
$string['preset_parallel_kcl_title'] = 'Паралелне гране (Први Кирхофов закон)';
$string['preset_pot_divider_desc'] = 'Мењајте положај клизача: волтметар показује напон клизача, 10 V пута удео отпорног слоја између клизача и масе.';
$string['preset_pot_divider_title'] = 'Потенциометар као разделник';
$string['preset_staircase_switch_desc'] = 'Кликните било који преклопник да укључите или искључите сијалицу са оба места.';
$string['preset_staircase_switch_title'] = 'Наизменично коло прекидача (степениште)';
$string['preset_superposition_desc'] = 'Два извора напајају R3 преко R1 и R2. V(R3) је 6,25 V; постављајте по један извор на 0 V и саберите доприносе.';
$string['preset_superposition_title'] = 'Два извора и суперпозиција';
$string['preset_thevenin_desc'] = 'Волтметар показује напон отвореног кола Воц = 4 V на R2. Омметар показује Ртх = 200 Ω: сви извори су поништени (напонски извор постаје кратак спој), а R2 је паралелан са R1. Коло се понаша као 4 V у серији са 200 Ω.';
$string['preset_thevenin_title'] = 'Тевененов еквивалент';
$string['preset_voltage_divider_desc'] = 'Напон од 10 V се дели на 1 кΩ и 3 кΩ у редној вези. Волтметар мери 7,5 V на R2 (Други Кирхофов закон).';
$string['preset_voltage_divider_title'] = 'Разделник напона';
$string['preset_wheatstone_desc'] = 'Када је R1 / R3 = R2 / R4 мост је у равнотежи и волтметар показује 0 V. Промените један отпорник да би га разбалансирали.';
$string['preset_wheatstone_title'] = 'Витстонов мост';
$string['preset_zener_regulator_desc'] = 'Зенер диода у пробоју држи оптерећење на око 5,13 V уз Зенерову струју близу 9,5 мА. Мењајте улазни напон или оптерећење и посматрајте излаз.';
$string['preset_zener_regulator_title'] = 'Зенер регулатор';
$string['privacy:metadata'] = 'Филтер ElectroLab симулатор електричних кола не чува никакве личне податке.';
$string['prop_bf'] = 'Појачање βF';
$string['prop_br'] = 'Инверзно појачање βR';
$string['prop_closed'] = 'Стање прекидача';
$string['prop_current'] = 'Струја (A)';
$string['prop_is'] = 'Струја засићења Ис (A)';
$string['prop_izt'] = 'Тест струја Изт (A)';
$string['prop_k'] = 'Транскондуктанса к (A/V²)';
$string['prop_label'] = 'Ознака';
$string['prop_lambda'] = 'Модулација дужине канала λ (1/V)';
$string['prop_locked'] = 'Закључано (студенти не могу да га помере, измене ни обришу)';
$string['prop_max_current'] = 'Макс. струја (A)';
$string['prop_max_power'] = 'Макс. снага (W)';
$string['prop_model'] = 'Ознака компоненте';
$string['prop_n'] = 'Фактор идеалности н';
$string['prop_position'] = 'Положај клизача (0 до 1)';
$string['prop_rated_current'] = 'Називна струја (A)';
$string['prop_rated_power'] = 'Називна снага (W)';
$string['prop_resistance'] = 'Отпорност (Ω)';
$string['prop_spdt'] = 'Положај прекидача';
$string['prop_temp'] = 'Температура (°C)';
$string['prop_va'] = 'Ерлијев напон VA (V)';
$string['prop_vf'] = 'Напон прага Вф (V)';
$string['prop_voltage'] = 'Напон (V)';
$string['prop_vth'] = 'Праг Втх (V)';
$string['prop_vz'] = 'Зенер напон Вз (V)';
$string['redo'] = 'Понови';
$string['region_active'] = 'активна област';
$string['region_breakdown'] = 'пробој';
$string['region_cutoff'] = 'закочење';
$string['region_forward'] = 'проводна';
$string['region_reverse'] = 'запорна';
$string['region_saturation'] = 'засићење';
$string['region_triode'] = 'триодна област';
$string['reset'] = 'Ресетуј коло';
$string['semi_overload'] = 'преоптерећење';
$string['spdt_a'] = 'Спојен на A';
$string['spdt_b'] = 'Спојен на B';
$string['status_fuse_blown'] = 'Осигурач је прегорео: струја је премашила називну вредност.';
$string['status_import_error'] = 'Овај фајл није исправно ElectroLab коло ({$a}).';
$string['status_imported'] = 'Коло је увезено.';
$string['status_lamp_overload'] = 'Преоптерећење сијалице: снага премашује називну снагу.';
$string['status_no_ground'] = 'Додајте масу (0 V) како би једносмерно коло имало референтни чвор.';
$string['status_open_circuit'] = 'Струјни извор нема повратни пут: затворите коло.';
$string['status_overcurrent'] = 'Упозорење на превелику струју кроз LED: додајте или повећајте редни отпорник.';
$string['status_short'] = 'Детектован кратак спој: проверите напонске изворе и амперметре.';
$string['switch_closed'] = 'Затворен';
$string['switch_open'] = 'Отворен';
$string['table_caption'] = 'DC мерења';
$string['toolbar'] = 'ElectroLab алатна трака';
$string['type_AMMETER'] = 'Амперметар';
$string['type_CURRENT_SOURCE'] = 'DC струјни извор';
$string['type_DIODE'] = 'Диода';
$string['type_FUSE'] = 'Осигурач';
$string['type_GROUND'] = 'Маса (0 V)';
$string['type_LAMP'] = 'Сијалица';
$string['type_LED'] = 'LED диода';
$string['type_NMOS'] = 'N-канални MOSFET';
$string['type_NOTE'] = 'Белешка';
$string['type_NPN'] = 'NPN транзистор';
$string['type_OHMMETER'] = 'Омметар';
$string['type_PMOS'] = 'P-канални MOSFET';
$string['type_PNP'] = 'PNP транзистор';
$string['type_POTENTIOMETER'] = 'Потенциометар';
$string['type_RESISTOR'] = 'Отпорник';
$string['type_SCHOTTKY'] = 'Шотки диода';
$string['type_SWITCH'] = 'Прекидач';
$string['type_SWITCH_SPDT'] = 'Преклопник (SPDT)';
$string['type_VOLTAGE_SOURCE'] = 'DC напонски извор';
$string['type_VOLTMETER'] = 'Волтметар';
$string['type_WATTMETER'] = 'Ватметар';
$string['type_ZENER'] = 'Зенер диода';
$string['unconnected'] = '(није повезано)';
$string['undo'] = 'Поништи';
$string['wire_aria'] = 'Жица од {$a->from} до {$a->to}, вредност {$a->value}';
$string['wire_lock'] = 'Закључај или откључај ову жицу';
$string['wire_locked_note'] = 'Ова жица је закључана.';
$string['wire_selected'] = 'Жица од {$a->from} до {$a->to}';
$string['zoom_in'] = 'Увећај';
$string['zoom_out'] = 'Умањи';
