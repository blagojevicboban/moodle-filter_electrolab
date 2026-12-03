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
$string['col_signal'] = 'Сигнал';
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
$string['group_dynamic'] = 'Делови који зависе од времена';
$string['group_other'] = 'Остало';
$string['group_semi'] = 'Полупроводници';
$string['group_tran'] = 'Прелазни процеси';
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
$string['preset_bridge_rectifier_desc'] = 'Четири диоде претварају синусни напон од 12 V и 50 Хз у пулсирајући напон од 100 Хз, а кондензатор од 200 µF га глатко изравнава. Излаз достиже врх од око 10,5 V уз малу таласност.';
$string['preset_bridge_rectifier_title'] = 'Мосни исправљач';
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
$string['preset_flyback_diode_desc'] = 'Прекидач се отвара у 2 мс док кроз калем од 50 мХ тече 0,3 A. Струја наставља кроз D1 и опада са временском константом L/R = 1,25 мс, па прекидач види само око 12,8 V уместо великог напонског шиљка. Уклоните D1 да упоредите.';
$string['preset_flyback_diode_title'] = 'Заштитна диода на индуктивном оптерећењу';
$string['preset_fuse_protection_desc'] = 'R1 = 100 Ω вуче 120 мА, па је осигурач од 0,5 A исправан. Спустите R1 испод 24 Ω и осигурач прегорева и прекида коло.';
$string['preset_fuse_protection_title'] = 'Заштита осигурачем';
$string['preset_half_wave_rectifier_desc'] = 'Синусни напон од 10 V и 50 Хз пуни кондензатор од 100 µF преко диоде, а кондензатор напаја потрошач од 1 кΩ. Излаз достиже врх од око 9,3 V, за пад напона на диоди мање од извора, а између врхова опада. Таласност зависи од C и оптерећења.';
$string['preset_half_wave_rectifier_title'] = 'Једнострани исправљач са кондензатором';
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
$string['preset_rc_charge_desc'] = 'Прекидач се затвара после 1 мс и пуни 1 µF преко 1 кΩ, па је временска константа RC = 1 мс. После једне временске константе кондензатор је на 63 % од 5 V, око 3,15 V. Струја почиње од 5 мА и опада.';
$string['preset_rc_charge_title'] = 'RC пуњење';
$string['preset_rc_discharge_desc'] = 'Кондензатор од 1 µF напуњен на 5 V празни се преко 1 кΩ када се прекидач затвори после 1 мс. После једне временске константе (1 мс) напон опадне на 37 %, око 1,85 V.';
$string['preset_rc_discharge_title'] = 'RC пражњење';
$string['preset_rc_lowpass_desc'] = 'Синусни сигнал од 5 V и 159 Хз побуђује R = 1 кΩ и C = 1 µF, чија је гранична фреквенција такође 159 Хз. Амплитуда излаза је 3,54 V (0,707 улаза) и касни за улазом 45 степени, око 0,79 мс. Измерите оба курсорима.';
$string['preset_rc_lowpass_title'] = 'RC филтер пропусник ниских фреквенција';
$string['preset_rl_rise_desc'] = 'R = 100 Ω и L = 100 мХ дају временску константу L/R = 1 мс. После затварања прекидача у 1 мс струја расте ка 50 мА и после једне временске константе достиже 63 % те вредности, око 31,5 мА. Напон на калему скочи на 5 V и опада.';
$string['preset_rl_rise_title'] = 'Пораст струје у RL колу';
$string['preset_rlc_ringing_desc'] = 'R = 10 Ω, L = 10 мХ и C = 10 µF: коло је поткритично пригушено. Напон на кондензатору осцилује на око 500 Хз и пребаци 5 V до око 8 V. Повећајте R изнад 63 Ω (критично пригушење, двоструки корен из L/C) и осциловање нестаје.';
$string['preset_rlc_ringing_title'] = 'Осциловање у редном RLC колу';
$string['preset_staircase_switch_desc'] = 'Кликните било који преклопник да укључите или искључите сијалицу са оба места.';
$string['preset_staircase_switch_title'] = 'Наизменично коло прекидача (степениште)';
$string['preset_superposition_desc'] = 'Два извора напајају R3 преко R1 и R2. V(R3) је 6,25 V; постављајте по један извор на 0 V и саберите доприносе.';
$string['preset_superposition_title'] = 'Два извора и суперпозиција';
$string['preset_thevenin_desc'] = 'Волтметар показује напон отвореног кола Воц = 4 V на R2. Омметар показује Ртх = 200 Ω: сви извори су поништени (напонски извор постаје кратак спој), а R2 је паралелан са R1. Коло се понаша као 4 V у серији са 200 Ω.';
$string['preset_thevenin_title'] = 'Тевененов еквивалент';
$string['preset_transistor_relay_desc'] = 'Импулс из генератора укључује NPN транзистор који побуђује калем од 20 мХ са отпорношћу 200 Ω. Струја кроз калем расте са временском константом L/R = 0,1 мс. Када се транзистор искључи, заштитна диода D1 преузима струју и штити транзистор.';
$string['preset_transistor_relay_title'] = 'Транзистор као прекидач релеја';
$string['preset_voltage_divider_desc'] = 'Напон од 10 V се дели на 1 кΩ и 3 кΩ у редној вези. Волтметар мери 7,5 V на R2 (Други Кирхофов закон).';
$string['preset_voltage_divider_title'] = 'Разделник напона';
$string['preset_wheatstone_desc'] = 'Када је R1 / R3 = R2 / R4 мост је у равнотежи и волтметар показује 0 V. Промените један отпорник да би га разбалансирали.';
$string['preset_wheatstone_title'] = 'Витстонов мост';
$string['preset_zener_regulator_desc'] = 'Зенер диода у пробоју држи оптерећење на око 5,13 V уз Зенерову струју близу 9,5 мА. Мењајте улазни напон или оптерећење и посматрајте излаз.';
$string['preset_zener_regulator_title'] = 'Зенер регулатор';
$string['privacy:metadata'] = 'Филтер ElectroLab симулатор електричних кола не чува никакве личне податке.';
$string['prop_amplitude'] = 'Амплитуда (V)';
$string['prop_bf'] = 'Појачање βF';
$string['prop_br'] = 'Инверзно појачање βR';
$string['prop_capacitance'] = 'Капацитивност (F)';
$string['prop_closed'] = 'Стање прекидача';
$string['prop_closed_initial'] = 'Стање на почетку';
$string['prop_current'] = 'Струја (A)';
$string['prop_duty'] = 'Фактор испуне (0 до 1)';
$string['prop_frequency'] = 'Фреквенција (Хз)';
$string['prop_i0'] = 'Почетна струја (A)';
$string['prop_inductance'] = 'Индуктивност (H)';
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
$string['prop_offset'] = 'Једносмерна компонента (V)';
$string['prop_phase'] = 'Фаза (степени)';
$string['prop_position'] = 'Положај клизача (0 до 1)';
$string['prop_rated_current'] = 'Називна струја (A)';
$string['prop_rated_power'] = 'Називна снага (W)';
$string['prop_resistance'] = 'Отпорност (Ω)';
$string['prop_shape'] = 'Облик таласа';
$string['prop_spdt'] = 'Положај прекидача';
$string['prop_t1'] = 'Прва промена у тренутку (с, -1 = никад)';
$string['prop_t2'] = 'Друга промена у тренутку (с, -1 = никад)';
$string['prop_temp'] = 'Температура (°C)';
$string['prop_v0'] = 'Почетни напон (V)';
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
$string['scope_error_bad_tran'] = 'Трајање и временски корак морају бити позитивни, а корак не сме бити већи од трајања.';
$string['scope_error_too_many_steps'] = 'Превише временских корака (граница је 20000): повећајте корак или смањите трајање.';
$string['scope_final'] = 'Крајња';
$string['scope_frequency'] = 'Фреквенција из размака курсора: {$a}';
$string['scope_hint'] = 'Кликните на график да поставите курсор A, поново кликните за курсор B. Стрелице померају курсор, Есцапе уклања оба.';
$string['scope_ic_dc'] = 'Једносмерна радна тачка';
$string['scope_ic_explicit'] = 'Вредности задате на деловима';
$string['scope_ic_zero'] = 'Све нула';
$string['scope_initial'] = 'Почетни услови';
$string['scope_max'] = 'Макс';
$string['scope_mean'] = 'Средња';
$string['scope_measure_caption'] = 'Мерења сонди током целе симулације';
$string['scope_method'] = 'Метода';
$string['scope_method_be'] = 'Повратни Ојлер';
$string['scope_method_trap'] = 'Трапезна';
$string['scope_min'] = 'Мин';
$string['scope_plot_label'] = 'График осцилоскопа за изабране сигнале. Кликом поставите курсор A, поновним кликом курсор B; стрелице померају курсор.';
$string['scope_pp'] = 'Од врха до врха';
$string['scope_probes'] = 'Сонде (највише четири)';
$string['scope_rise'] = 'Време пораста (10 до 90 %)';
$string['scope_rms'] = 'Ефективна';
$string['scope_status_invalid'] = 'Коло није исправно.';
$string['scope_status_no_convergence'] = 'Решавач није конвергирао; покушајте са мањим временским кораком.';
$string['scope_status_no_ground'] = 'Додајте масу да би се симулација извршила.';
$string['scope_status_open_circuit'] = 'Отворено коло: неки део нема пут за струју.';
$string['scope_status_short_circuit'] = 'Кратак спој: симулација је заустављена.';
$string['scope_step'] = 'Временски корак (µс)';
$string['scope_stop'] = 'Трајање (мс)';
$string['scope_tau'] = 'Временска константа (63,2 %)';
$string['scope_tdiv'] = 'Време по подеоку (мс, празно = аутоматски)';
$string['scope_title'] = 'Осцилоскоп';
$string['scope_vdiv'] = 'Волти по подеоку (празно = аутоматски)';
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
$string['type_CAPACITOR'] = 'Кондензатор';
$string['type_CURRENT_SOURCE'] = 'DC струјни извор';
$string['type_DIODE'] = 'Диода';
$string['type_FUSE'] = 'Осигурач';
$string['type_GROUND'] = 'Маса (0 V)';
$string['type_INDUCTOR'] = 'Калем';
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
$string['type_SWITCH_TIMED'] = 'Временски прекидач';
$string['type_VOLTAGE_SOURCE'] = 'DC напонски извор';
$string['type_VOLTMETER'] = 'Волтметар';
$string['type_WATTMETER'] = 'Ватметар';
$string['type_WAVE_SOURCE'] = 'Генератор таласа';
$string['type_ZENER'] = 'Зенер диода';
$string['unconnected'] = '(није повезано)';
$string['undo'] = 'Поништи';
$string['wave_pulse'] = 'Импулсни';
$string['wave_sine'] = 'Синусни';
$string['wave_square'] = 'Правоугаони';
$string['wave_triangle'] = 'Троугаони';
$string['wire_aria'] = 'Жица од {$a->from} до {$a->to}, вредност {$a->value}';
$string['wire_lock'] = 'Закључај или откључај ову жицу';
$string['wire_locked_note'] = 'Ова жица је закључана.';
$string['wire_selected'] = 'Жица од {$a->from} до {$a->to}';
$string['zoom_in'] = 'Увећај';
$string['zoom_out'] = 'Умањи';
