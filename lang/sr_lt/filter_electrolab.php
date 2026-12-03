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
 * Strings for component 'filter_electrolab', language 'sr_lt'.
 *
 * @package    filter_electrolab
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

$string['analysis'] = 'Analiza';
$string['canvas_label'] = 'Površina za crtanje kola. Izaberite komponentu, pa u panelu svojstava povežite njene pinove tastaturom.';
$string['col_component'] = 'Komponenta';
$string['col_current'] = 'Struja';
$string['col_state'] = 'Stanje';
$string['col_voltage'] = 'Napon';
$string['connect_pin'] = 'Pin {$a} je povezan sa';
$string['delete'] = 'Obriši';
$string['export'] = 'Izvezi JSON';
$string['export_png'] = 'Izvezi PNG';
$string['export_svg'] = 'Izvezi SVG';
$string['filtername'] = 'ElectroLab simulator električnih kola';
$string['fit'] = 'Prilagodi prikazu';
$string['group_components'] = 'Komponente';
$string['group_dc'] = 'Jednosmerne mreže';
$string['group_other'] = 'Ostalo';
$string['import'] = 'Uvezi JSON';
$string['inspector'] = 'Svojstva';
$string['led_lit'] = 'Svetli';
$string['led_off'] = 'Ugašena';
$string['led_overcurrent'] = 'Prevelika struja!';
$string['locked'] = 'Ova komponenta je zaključana.';
$string['node_aria'] = '{$a->type} {$a->label}, vrednost {$a->value}';
$string['nothing_selected'] = 'Izaberite komponentu ili žicu.';
$string['palette'] = 'Komponente';
$string['pluginname'] = 'ElectroLab simulator električnih kola';
$string['preset'] = 'Vežba';
$string['preset_led_switch_desc'] = 'Kliknite na prekidač da uključite ili isključite LED. Smanjite R1 ispod 100 Ω da vidite upozorenje na preveliku struju.';
$string['preset_led_switch_title'] = 'LED sa prekidačem i otpornikom';
$string['preset_ohms_law_desc'] = 'Izvor od 5 V napaja otpornik od 1 kΩ. Menjajte napon ili otpornost i proverite I = U / R na ampermetru i voltmetru.';
$string['preset_ohms_law_title'] = 'Omov zakon';
$string['preset_parallel_kcl_desc'] = 'Izvor od 12 V napaja paralelno 600 Ω (20 mA) i 300 Ω (40 mA). Ukupni ampermetar meri 60 mA = I1 + I2.';
$string['preset_parallel_kcl_title'] = 'Paralelne grane (Prvi Kirhofov zakon)';
$string['preset_voltage_divider_desc'] = 'Napon od 10 V se deli na 1 kΩ i 3 kΩ u rednoj vezi. Voltmetar meri 7,5 V na R2 (Drugi Kirhofov zakon).';
$string['preset_voltage_divider_title'] = 'Razdelnik napona';
$string['privacy:metadata'] = 'Filter ElectroLab simulator električnih kola ne čuva nikakve lične podatke.';
$string['prop_closed'] = 'Stanje prekidača';
$string['prop_label'] = 'Oznaka';
$string['prop_locked'] = 'Zaključano (studenti ne mogu da ga pomere, izmene ni obrišu)';
$string['prop_resistance'] = 'Otpornost (Ω)';
$string['prop_vf'] = 'Napon praga Vf (V)';
$string['prop_voltage'] = 'Napon (V)';
$string['redo'] = 'Ponovi';
$string['reset'] = 'Resetuj kolo';
$string['status_import_error'] = 'Ovaj fajl nije ispravno ElectroLab kolo ({$a}).';
$string['status_imported'] = 'Kolo je uvezeno.';
$string['status_no_ground'] = 'Dodajte masu (0 V) kako bi jednosmerno kolo imalo referentni čvor.';
$string['status_overcurrent'] = 'Upozorenje na preveliku struju kroz LED: dodajte ili povećajte redni otpornik.';
$string['status_short'] = 'Detektovan kratak spoj: proverite naponske izvore i ampermetre.';
$string['switch_closed'] = 'Zatvoren';
$string['switch_open'] = 'Otvoren';
$string['table_caption'] = 'DC merenja';
$string['toolbar'] = 'ElectroLab alatna traka';
$string['type_AMMETER'] = 'Ampermetar';
$string['type_GROUND'] = 'Masa (0 V)';
$string['type_LED'] = 'LED dioda';
$string['type_NOTE'] = 'Beleška';
$string['type_RESISTOR'] = 'Otpornik';
$string['type_SWITCH'] = 'Prekidač';
$string['type_VOLTAGE_SOURCE'] = 'DC naponski izvor';
$string['type_VOLTMETER'] = 'Voltmetar';
$string['unconnected'] = '(nije povezano)';
$string['undo'] = 'Poništi';
$string['wire_aria'] = 'Žica od {$a->from} do {$a->to}, vrednost {$a->value}';
$string['wire_lock'] = 'Zaključaj ili otključaj ovu žicu';
$string['wire_locked_note'] = 'Ova žica je zaključana.';
$string['wire_selected'] = 'Žica od {$a->from} do {$a->to}';
$string['zoom_in'] = 'Uvećaj';
$string['zoom_out'] = 'Umanji';
