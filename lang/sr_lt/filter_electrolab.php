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
$string['group_semi'] = 'Poluprovodnici';
$string['import'] = 'Uvezi JSON';
$string['inspector'] = 'Svojstva';
$string['lamp_overload'] = 'Preopterećena';
$string['led_lit'] = 'Svetli';
$string['led_off'] = 'Ugašena';
$string['led_overcurrent'] = 'Prevelika struja!';
$string['locked'] = 'Ova komponenta je zaključana.';
$string['model_custom'] = 'Sopstvene vrednosti';
$string['node_aria'] = '{$a->type} {$a->label}, vrednost {$a->value}';
$string['nothing_selected'] = 'Izaberite komponentu ili žicu.';
$string['palette'] = 'Komponente';
$string['pluginname'] = 'ElectroLab simulator električnih kola';
$string['preset'] = 'Vežba';
$string['preset_bjt_divider_bias_desc'] = 'Polarizacija razdelnikom daje Ic oko 1,31 mA i Vce oko 7,8 V. Za pojačanje 300 pomera se samo na 1,39 mA i 7,55 V: radna tačka je stabilna.';
$string['preset_bjt_divider_bias_title'] = 'Polarizacija razdelnikom';
$string['preset_bjt_fixed_bias_desc'] = 'Fiksna polarizacija daje Ic oko 0,93 mA i Vce oko 5,6 V. Za pojačanje 200 radna tačka se pomera na 1,86 mA i 1,24 V: fiksna polarizacija jako zavisi od tranzistora.';
$string['preset_bjt_fixed_bias_title'] = 'Fiksna polarizacija';
$string['preset_cmos_inverter_desc'] = 'Kada je ulaz u sredini oba tranzistora provode i izlaz je blizu 1,38 V. Pomerajte ulaz da vidite prenosnu karakteristiku.';
$string['preset_cmos_inverter_title'] = 'CMOS invertor u sredini';
$string['preset_current_divider_desc'] = 'Strujni izvor od 9 mA se deli na 1 kΩ i 2 kΩ: 6 mA i 3 mA, uz napon od 6 V na oba otpornika.';
$string['preset_current_divider_title'] = 'Strujni razdelnik';
$string['preset_current_mirror_desc'] = 'Drugi tranzistor kopira referentnu struju: izlazna struja je oko 0,98 mA.';
$string['preset_current_mirror_title'] = 'Strujno ogledalo';
$string['preset_diode_forward_desc'] = 'Izvor od 5 V napaja diodu 1N4148 preko otpornika. Na diodi je oko 0,70 V, a struja je oko 13 mA: dioda se ponaša kao skoro konstantan napon, a ne kao otpornik.';
$string['preset_diode_forward_title'] = 'Napon provodne diode';
$string['preset_emitter_follower_desc'] = 'Emitor prati bazu, oko 0,7 V niže: izlaz je oko 4,30 V.';
$string['preset_emitter_follower_title'] = 'Emitorski sledilac';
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
$string['preset_mosfet_switch_desc'] = 'Sa 5 V na gejtu MOSFET je u triodnoj oblasti: Vds je samo oko 17 mV pri 10 mA.';
$string['preset_mosfet_switch_title'] = 'MOSFET prekidač';
$string['preset_npn_switch_desc'] = 'Bazna struja od nekoliko stotina mikroampera dovodi NPN u zasićenje: Ic je oko 8,5 mA, a Vce samo 0,03 V, pa je potrošač potpuno uključen.';
$string['preset_npn_switch_title'] = 'Tranzistor kao prekidač';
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
$string['preset_zener_regulator_desc'] = 'Zener dioda u proboju drži opterećenje na oko 5,13 V uz Zenerovu struju blizu 9,5 mA. Menjajte ulazni napon ili opterećenje i posmatrajte izlaz.';
$string['preset_zener_regulator_title'] = 'Zener regulator';
$string['privacy:metadata'] = 'Filter ElectroLab simulator električnih kola ne čuva nikakve lične podatke.';
$string['prop_bf'] = 'Pojačanje βF';
$string['prop_br'] = 'Inverzno pojačanje βR';
$string['prop_closed'] = 'Stanje prekidača';
$string['prop_current'] = 'Struja (A)';
$string['prop_is'] = 'Struja zasićenja Is (A)';
$string['prop_izt'] = 'Test struja Izt (A)';
$string['prop_k'] = 'Transkonduktansa k (A/V²)';
$string['prop_label'] = 'Oznaka';
$string['prop_lambda'] = 'Modulacija dužine kanala λ (1/V)';
$string['prop_locked'] = 'Zaključano (studenti ne mogu da ga pomere, izmene ni obrišu)';
$string['prop_max_current'] = 'Maks. struja (A)';
$string['prop_max_power'] = 'Maks. snaga (W)';
$string['prop_model'] = 'Oznaka komponente';
$string['prop_n'] = 'Faktor idealnosti n';
$string['prop_position'] = 'Položaj klizača (0 do 1)';
$string['prop_rated_current'] = 'Nazivna struja (A)';
$string['prop_rated_power'] = 'Nazivna snaga (W)';
$string['prop_resistance'] = 'Otpornost (Ω)';
$string['prop_spdt'] = 'Položaj prekidača';
$string['prop_temp'] = 'Temperatura (°C)';
$string['prop_va'] = 'Erlijev napon VA (V)';
$string['prop_vf'] = 'Napon praga Vf (V)';
$string['prop_voltage'] = 'Napon (V)';
$string['prop_vth'] = 'Prag Vth (V)';
$string['prop_vz'] = 'Zener napon Vz (V)';
$string['redo'] = 'Ponovi';
$string['region_active'] = 'aktivna oblast';
$string['region_breakdown'] = 'proboj';
$string['region_cutoff'] = 'zakočenje';
$string['region_forward'] = 'provodna';
$string['region_reverse'] = 'zaporna';
$string['region_saturation'] = 'zasićenje';
$string['region_triode'] = 'triodna oblast';
$string['reset'] = 'Resetuj kolo';
$string['semi_overload'] = 'preopterećenje';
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
$string['type_DIODE'] = 'Dioda';
$string['type_FUSE'] = 'Osigurač';
$string['type_GROUND'] = 'Masa (0 V)';
$string['type_LAMP'] = 'Sijalica';
$string['type_LED'] = 'LED dioda';
$string['type_NMOS'] = 'N-kanalni MOSFET';
$string['type_NOTE'] = 'Beleška';
$string['type_NPN'] = 'NPN tranzistor';
$string['type_OHMMETER'] = 'Ommetar';
$string['type_PMOS'] = 'P-kanalni MOSFET';
$string['type_PNP'] = 'PNP tranzistor';
$string['type_POTENTIOMETER'] = 'Potenciometar';
$string['type_RESISTOR'] = 'Otpornik';
$string['type_SCHOTTKY'] = 'Šotki dioda';
$string['type_SWITCH'] = 'Prekidač';
$string['type_SWITCH_SPDT'] = 'Preklopnik (SPDT)';
$string['type_VOLTAGE_SOURCE'] = 'DC naponski izvor';
$string['type_VOLTMETER'] = 'Voltmetar';
$string['type_WATTMETER'] = 'Vatmetar';
$string['type_ZENER'] = 'Zener dioda';
$string['unconnected'] = '(nije povezano)';
$string['undo'] = 'Poništi';
$string['wire_aria'] = 'Žica od {$a->from} do {$a->to}, vrednost {$a->value}';
$string['wire_lock'] = 'Zaključaj ili otključaj ovu žicu';
$string['wire_locked_note'] = 'Ova žica je zaključana.';
$string['wire_selected'] = 'Žica od {$a->from} do {$a->to}';
$string['zoom_in'] = 'Uvećaj';
$string['zoom_out'] = 'Umanji';
