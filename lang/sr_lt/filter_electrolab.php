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
$string['col_power'] = 'Snaga';
$string['col_state'] = 'Stanje';
$string['col_voltage'] = 'Napon';
$string['connect_pin'] = 'Pin {$a} je povezan sa';
$string['delete'] = 'Obriši';
$string['export'] = 'Izvezi JSON';
$string['export_png'] = 'Izvezi PNG';
$string['export_svg'] = 'Izvezi SVG';
$string['filtername'] = 'ElectroLab simulator električnih kola';
$string['fit'] = 'Prilagodi prikazu';
$string['fuse_blown'] = 'Pregoreo';
$string['fuse_ok'] = 'Ispravan';
$string['group_components'] = 'Komponente';
$string['group_dc'] = 'Jednosmerne mreže';
$string['group_other'] = 'Ostalo';
$string['import'] = 'Uvezi JSON';
$string['inspector'] = 'Svojstva';
$string['lamp_overload'] = 'Preopterećena';
$string['led_lit'] = 'Svetli';
$string['led_off'] = 'Ugašena';
$string['led_overcurrent'] = 'Prevelika struja!';
$string['locked'] = 'Ova komponenta je zaključana.';
$string['node_aria'] = '{$a->type} {$a->label}, vrednost {$a->value}';
$string['nothing_selected'] = 'Izaberite komponentu ili žicu.';
$string['palette'] = 'Komponente';
$string['pluginname'] = 'ElectroLab simulator električnih kola';
$string['preset'] = 'Vežba';
$string['preset_current_divider_desc'] = 'Strujni izvor od 9 mA se deli na 1 kΩ i 2 kΩ: 6 mA i 3 mA, uz napon od 6 V na oba otpornika.';
$string['preset_current_divider_title'] = 'Strujni razdelnik';
$string['preset_fuse_protection_desc'] = 'R1 = 100 Ω vuče 120 mA, pa je osigurač od 0,5 A ispravan. Spustite R1 ispod 24 Ω i osigurač pregoreva i prekida kolo.';
$string['preset_fuse_protection_title'] = 'Zaštita osiguračem';
$string['preset_lamp_power_desc'] = 'Vatmetar pokazuje 12 V, 0,2 A i 2,4 W na sijalici 12 V / 2,4 W. Smanjite napon izvora i sijalica slabije svetli.';
$string['preset_lamp_power_title'] = 'Snaga sijalice vatmetrom';
$string['preset_led_switch_desc'] = 'Kliknite na prekidač da uključite ili isključite LED. Smanjite R1 ispod 100 Ω da vidite upozorenje na preveliku struju.';
$string['preset_led_switch_title'] = 'LED sa prekidačem i otpornikom';
$string['preset_loaded_divider_desc'] = 'R2 i potrošač RL su paralelni (500 Ω), pa Vout pada sa 6 V na 4 V. Povećajte RL i pratite kako se Vout približava 6 V.';
$string['preset_loaded_divider_title'] = 'Opterećeni naponski razdelnik';
$string['preset_max_power_desc'] = 'Izvor ima unutrašnju otpornost 100 Ω. Snaga potrošača je najveća (0,25 W) kada je RL jednako Rint; probajte druge vrednosti RL.';
$string['preset_max_power_title'] = 'Maksimalni prenos snage';
$string['preset_ohms_law_desc'] = 'Izvor od 5 V napaja otpornik od 1 kΩ. Menjajte napon ili otpornost i proverite I = U / R na ampermetru i voltmetru.';
$string['preset_ohms_law_title'] = 'Omov zakon';
$string['preset_parallel_kcl_desc'] = 'Izvor od 12 V napaja paralelno 600 Ω (20 mA) i 300 Ω (40 mA). Ukupni ampermetar meri 60 mA = I1 + I2.';
$string['preset_parallel_kcl_title'] = 'Paralelne grane (Prvi Kirhofov zakon)';
$string['preset_pot_divider_desc'] = 'Menjajte položaj klizača: voltmetar pokazuje napon klizača, 10 V puta udeo otpornog sloja između klizača i mase.';
$string['preset_pot_divider_title'] = 'Potenciometar kao razdelnik';
$string['preset_staircase_switch_desc'] = 'Kliknite bilo koji preklopnik da uključite ili isključite sijalicu sa oba mesta.';
$string['preset_staircase_switch_title'] = 'Naizmenično kolo prekidača (stepenište)';
$string['preset_superposition_desc'] = 'Dva izvora napajaju R3 preko R1 i R2. V(R3) je 6,25 V; postavljajte po jedan izvor na 0 V i saberite doprinose.';
$string['preset_superposition_title'] = 'Dva izvora i superpozicija';
$string['preset_thevenin_desc'] = 'Voltmetar pokazuje napon otvorenog kola Voc = 4 V na R2. Ommetar pokazuje Rth = 200 Ω: svi izvori su poništeni (naponski izvor postaje kratak spoj), a R2 je paralelan sa R1. Kolo se ponaša kao 4 V u seriji sa 200 Ω.';
$string['preset_thevenin_title'] = 'Tevenenov ekvivalent';
$string['preset_voltage_divider_desc'] = 'Napon od 10 V se deli na 1 kΩ i 3 kΩ u rednoj vezi. Voltmetar meri 7,5 V na R2 (Drugi Kirhofov zakon).';
$string['preset_voltage_divider_title'] = 'Razdelnik napona';
$string['preset_wheatstone_desc'] = 'Kada je R1 / R3 = R2 / R4 most je u ravnoteži i voltmetar pokazuje 0 V. Promenite jedan otpornik da bi ga razbalansirali.';
$string['preset_wheatstone_title'] = 'Vitstonov most';
$string['privacy:metadata'] = 'Filter ElectroLab simulator električnih kola ne čuva nikakve lične podatke.';
$string['prop_closed'] = 'Stanje prekidača';
$string['prop_current'] = 'Struja (A)';
$string['prop_label'] = 'Oznaka';
$string['prop_locked'] = 'Zaključano (studenti ne mogu da ga pomere, izmene ni obrišu)';
$string['prop_position'] = 'Položaj klizača (0 do 1)';
$string['prop_rated_current'] = 'Nazivna struja (A)';
$string['prop_rated_power'] = 'Nazivna snaga (W)';
$string['prop_resistance'] = 'Otpornost (Ω)';
$string['prop_spdt'] = 'Položaj prekidača';
$string['prop_vf'] = 'Napon praga Vf (V)';
$string['prop_voltage'] = 'Napon (V)';
$string['redo'] = 'Ponovi';
$string['reset'] = 'Resetuj kolo';
$string['spdt_a'] = 'Spojen na A';
$string['spdt_b'] = 'Spojen na B';
$string['status_fuse_blown'] = 'Osigurač je pregoreo: struja je premašila nazivnu vrednost.';
$string['status_import_error'] = 'Ovaj fajl nije ispravno ElectroLab kolo ({$a}).';
$string['status_imported'] = 'Kolo je uvezeno.';
$string['status_lamp_overload'] = 'Preopterećenje sijalice: snaga premašuje nazivnu snagu.';
$string['status_no_ground'] = 'Dodajte masu (0 V) kako bi jednosmerno kolo imalo referentni čvor.';
$string['status_open_circuit'] = 'Strujni izvor nema povratni put: zatvorite kolo.';
$string['status_overcurrent'] = 'Upozorenje na preveliku struju kroz LED: dodajte ili povećajte redni otpornik.';
$string['status_short'] = 'Detektovan kratak spoj: proverite naponske izvore i ampermetre.';
$string['switch_closed'] = 'Zatvoren';
$string['switch_open'] = 'Otvoren';
$string['table_caption'] = 'DC merenja';
$string['toolbar'] = 'ElectroLab alatna traka';
$string['type_AMMETER'] = 'Ampermetar';
$string['type_CURRENT_SOURCE'] = 'DC strujni izvor';
$string['type_FUSE'] = 'Osigurač';
$string['type_GROUND'] = 'Masa (0 V)';
$string['type_LAMP'] = 'Sijalica';
$string['type_LED'] = 'LED dioda';
$string['type_NOTE'] = 'Beleška';
$string['type_OHMMETER'] = 'Ommetar';
$string['type_POTENTIOMETER'] = 'Potenciometar';
$string['type_RESISTOR'] = 'Otpornik';
$string['type_SWITCH'] = 'Prekidač';
$string['type_SWITCH_SPDT'] = 'Preklopnik (SPDT)';
$string['type_VOLTAGE_SOURCE'] = 'DC naponski izvor';
$string['type_VOLTMETER'] = 'Voltmetar';
$string['type_WATTMETER'] = 'Vatmetar';
$string['unconnected'] = '(nije povezano)';
$string['undo'] = 'Poništi';
$string['wire_aria'] = 'Žica od {$a->from} do {$a->to}, vrednost {$a->value}';
$string['wire_lock'] = 'Zaključaj ili otključaj ovu žicu';
$string['wire_locked_note'] = 'Ova žica je zaključana.';
$string['wire_selected'] = 'Žica od {$a->from} do {$a->to}';
$string['zoom_in'] = 'Uvećaj';
$string['zoom_out'] = 'Umanji';
