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
$string['col_signal'] = 'Signal';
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
$string['group_dynamic'] = 'Delovi koji zavise od vremena';
$string['group_other'] = 'Ostalo';
$string['group_semi'] = 'Poluprovodnici';
$string['group_tran'] = 'Prelazni procesi';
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
$string['preset_bridge_rectifier_desc'] = 'Četiri diode pretvaraju sinusni napon od 12 V i 50 Hz u pulsirajući napon od 100 Hz, a kondenzator od 200 µF ga glatko izravnava. Izlaz dostiže vrh od oko 10,5 V uz malu talasnost.';
$string['preset_bridge_rectifier_title'] = 'Mosni ispravljač';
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
$string['preset_flyback_diode_desc'] = 'Prekidač se otvara u 2 ms dok kroz kalem od 50 mH teče 0,3 A. Struja nastavlja kroz D1 i opada sa vremenskom konstantom L/R = 1,25 ms, pa prekidač vidi samo oko 12,8 V umesto velikog naponskog šiljka. Uklonite D1 da uporedite.';
$string['preset_flyback_diode_title'] = 'Zaštitna dioda na induktivnom opterećenju';
$string['preset_fuse_protection_desc'] = 'R1 = 100 Ω vuče 120 mA, pa je osigurač od 0,5 A ispravan. Spustite R1 ispod 24 Ω i osigurač pregoreva i prekida kolo.';
$string['preset_fuse_protection_title'] = 'Zaštita osiguračem';
$string['preset_half_wave_rectifier_desc'] = 'Sinusni napon od 10 V i 50 Hz puni kondenzator od 100 µF preko diode, a kondenzator napaja potrošač od 1 kΩ. Izlaz dostiže vrh od oko 9,3 V, za pad napona na diodi manje od izvora, a između vrhova opada. Talasnost zavisi od C i opterećenja.';
$string['preset_half_wave_rectifier_title'] = 'Jednostrani ispravljač sa kondenzatorom';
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
$string['preset_rc_charge_desc'] = 'Prekidač se zatvara posle 1 ms i puni 1 µF preko 1 kΩ, pa je vremenska konstanta RC = 1 ms. Posle jedne vremenske konstante kondenzator je na 63 % od 5 V, oko 3,15 V. Struja počinje od 5 mA i opada.';
$string['preset_rc_charge_title'] = 'RC punjenje';
$string['preset_rc_discharge_desc'] = 'Kondenzator od 1 µF napunjen na 5 V prazni se preko 1 kΩ kada se prekidač zatvori posle 1 ms. Posle jedne vremenske konstante (1 ms) napon opadne na 37 %, oko 1,85 V.';
$string['preset_rc_discharge_title'] = 'RC pražnjenje';
$string['preset_rc_lowpass_desc'] = 'Sinusni signal od 5 V i 159 Hz pobuđuje R = 1 kΩ i C = 1 µF, čija je granična frekvencija takođe 159 Hz. Amplituda izlaza je 3,54 V (0,707 ulaza) i kasni za ulazom 45 stepeni, oko 0,79 ms. Izmerite oba kursorima.';
$string['preset_rc_lowpass_title'] = 'RC filter propusnik niskih frekvencija';
$string['preset_rl_rise_desc'] = 'R = 100 Ω i L = 100 mH daju vremensku konstantu L/R = 1 ms. Posle zatvaranja prekidača u 1 ms struja raste ka 50 mA i posle jedne vremenske konstante dostiže 63 % te vrednosti, oko 31,5 mA. Napon na kalemu skoči na 5 V i opada.';
$string['preset_rl_rise_title'] = 'Porast struje u RL kolu';
$string['preset_rlc_ringing_desc'] = 'R = 10 Ω, L = 10 mH i C = 10 µF: kolo je potkritično prigušeno. Napon na kondenzatoru osciluje na oko 500 Hz i prebaci 5 V do oko 8 V. Povećajte R iznad 63 Ω (kritično prigušenje, dvostruki koren iz L/C) i oscilovanje nestaje.';
$string['preset_rlc_ringing_title'] = 'Oscilovanje u rednom RLC kolu';
$string['preset_staircase_switch_desc'] = 'Kliknite bilo koji preklopnik da uključite ili isključite sijalicu sa oba mesta.';
$string['preset_staircase_switch_title'] = 'Naizmenično kolo prekidača (stepenište)';
$string['preset_superposition_desc'] = 'Dva izvora napajaju R3 preko R1 i R2. V(R3) je 6,25 V; postavljajte po jedan izvor na 0 V i saberite doprinose.';
$string['preset_superposition_title'] = 'Dva izvora i superpozicija';
$string['preset_thevenin_desc'] = 'Voltmetar pokazuje napon otvorenog kola Voc = 4 V na R2. Ommetar pokazuje Rth = 200 Ω: svi izvori su poništeni (naponski izvor postaje kratak spoj), a R2 je paralelan sa R1. Kolo se ponaša kao 4 V u seriji sa 200 Ω.';
$string['preset_thevenin_title'] = 'Tevenenov ekvivalent';
$string['preset_transistor_relay_desc'] = 'Impuls iz generatora uključuje NPN tranzistor koji pobuđuje kalem od 20 mH sa otpornošću 200 Ω. Struja kroz kalem raste sa vremenskom konstantom L/R = 0,1 ms. Kada se tranzistor isključi, zaštitna dioda D1 preuzima struju i štiti tranzistor.';
$string['preset_transistor_relay_title'] = 'Tranzistor kao prekidač releja';
$string['preset_voltage_divider_desc'] = 'Napon od 10 V se deli na 1 kΩ i 3 kΩ u rednoj vezi. Voltmetar meri 7,5 V na R2 (Drugi Kirhofov zakon).';
$string['preset_voltage_divider_title'] = 'Razdelnik napona';
$string['preset_wheatstone_desc'] = 'Kada je R1 / R3 = R2 / R4 most je u ravnoteži i voltmetar pokazuje 0 V. Promenite jedan otpornik da bi ga razbalansirali.';
$string['preset_wheatstone_title'] = 'Vitstonov most';
$string['preset_zener_regulator_desc'] = 'Zener dioda u proboju drži opterećenje na oko 5,13 V uz Zenerovu struju blizu 9,5 mA. Menjajte ulazni napon ili opterećenje i posmatrajte izlaz.';
$string['preset_zener_regulator_title'] = 'Zener regulator';
$string['privacy:metadata'] = 'Filter ElectroLab simulator električnih kola ne čuva nikakve lične podatke.';
$string['prop_amplitude'] = 'Amplituda (V)';
$string['prop_bf'] = 'Pojačanje βF';
$string['prop_br'] = 'Inverzno pojačanje βR';
$string['prop_capacitance'] = 'Kapacitivnost (F)';
$string['prop_closed'] = 'Stanje prekidača';
$string['prop_closed_initial'] = 'Stanje na početku';
$string['prop_current'] = 'Struja (A)';
$string['prop_duty'] = 'Faktor ispune (0 do 1)';
$string['prop_frequency'] = 'Frekvencija (Hz)';
$string['prop_i0'] = 'Početna struja (A)';
$string['prop_inductance'] = 'Induktivnost (H)';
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
$string['prop_offset'] = 'Jednosmerna komponenta (V)';
$string['prop_phase'] = 'Faza (stepeni)';
$string['prop_position'] = 'Položaj klizača (0 do 1)';
$string['prop_rated_current'] = 'Nazivna struja (A)';
$string['prop_rated_power'] = 'Nazivna snaga (W)';
$string['prop_resistance'] = 'Otpornost (Ω)';
$string['prop_shape'] = 'Oblik talasa';
$string['prop_spdt'] = 'Položaj prekidača';
$string['prop_t1'] = 'Prva promena u trenutku (s, -1 = nikad)';
$string['prop_t2'] = 'Druga promena u trenutku (s, -1 = nikad)';
$string['prop_temp'] = 'Temperatura (°C)';
$string['prop_v0'] = 'Početni napon (V)';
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
$string['scope_error_bad_tran'] = 'Trajanje i vremenski korak moraju biti pozitivni, a korak ne sme biti veći od trajanja.';
$string['scope_error_too_many_steps'] = 'Previše vremenskih koraka (granica je 20000): povećajte korak ili smanjite trajanje.';
$string['scope_final'] = 'Krajnja';
$string['scope_frequency'] = 'Frekvencija iz razmaka kursora: {$a}';
$string['scope_hint'] = 'Kliknite na grafik da postavite kursor A, ponovo kliknite za kursor B. Strelice pomeraju kursor, Escape uklanja oba.';
$string['scope_ic_dc'] = 'Jednosmerna radna tačka';
$string['scope_ic_explicit'] = 'Vrednosti zadate na delovima';
$string['scope_ic_zero'] = 'Sve nula';
$string['scope_initial'] = 'Početni uslovi';
$string['scope_max'] = 'Maks';
$string['scope_mean'] = 'Srednja';
$string['scope_measure_caption'] = 'Merenja sondi tokom cele simulacije';
$string['scope_method'] = 'Metoda';
$string['scope_method_be'] = 'Povratni Ojler';
$string['scope_method_trap'] = 'Trapezna';
$string['scope_min'] = 'Min';
$string['scope_plot_label'] = 'Grafik osciloskopa za izabrane signale. Klikom postavite kursor A, ponovnim klikom kursor B; strelice pomeraju kursor.';
$string['scope_pp'] = 'Od vrha do vrha';
$string['scope_probes'] = 'Sonde (najviše četiri)';
$string['scope_rise'] = 'Vreme porasta (10 do 90 %)';
$string['scope_rms'] = 'Efektivna';
$string['scope_status_invalid'] = 'Kolo nije ispravno.';
$string['scope_status_no_convergence'] = 'Rešavač nije konvergirao; pokušajte sa manjim vremenskim korakom.';
$string['scope_status_no_ground'] = 'Dodajte masu da bi se simulacija izvršila.';
$string['scope_status_open_circuit'] = 'Otvoreno kolo: neki deo nema put za struju.';
$string['scope_status_short_circuit'] = 'Kratak spoj: simulacija je zaustavljena.';
$string['scope_step'] = 'Vremenski korak (µs)';
$string['scope_stop'] = 'Trajanje (ms)';
$string['scope_tau'] = 'Vremenska konstanta (63,2 %)';
$string['scope_tdiv'] = 'Vreme po podeoku (ms, prazno = automatski)';
$string['scope_title'] = 'Osciloskop';
$string['scope_vdiv'] = 'Volti po podeoku (prazno = automatski)';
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
$string['type_CAPACITOR'] = 'Kondenzator';
$string['type_CURRENT_SOURCE'] = 'DC strujni izvor';
$string['type_DIODE'] = 'Dioda';
$string['type_FUSE'] = 'Osigurač';
$string['type_GROUND'] = 'Masa (0 V)';
$string['type_INDUCTOR'] = 'Kalem';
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
$string['type_SWITCH_TIMED'] = 'Vremenski prekidač';
$string['type_VOLTAGE_SOURCE'] = 'DC naponski izvor';
$string['type_VOLTMETER'] = 'Voltmetar';
$string['type_WATTMETER'] = 'Vatmetar';
$string['type_WAVE_SOURCE'] = 'Generator talasa';
$string['type_ZENER'] = 'Zener dioda';
$string['unconnected'] = '(nije povezano)';
$string['undo'] = 'Poništi';
$string['wave_pulse'] = 'Impulsni';
$string['wave_sine'] = 'Sinusni';
$string['wave_square'] = 'Pravougaoni';
$string['wave_triangle'] = 'Trougaoni';
$string['wire_aria'] = 'Žica od {$a->from} do {$a->to}, vrednost {$a->value}';
$string['wire_lock'] = 'Zaključaj ili otključaj ovu žicu';
$string['wire_locked_note'] = 'Ova žica je zaključana.';
$string['wire_selected'] = 'Žica od {$a->from} do {$a->to}';
$string['zoom_in'] = 'Uvećaj';
$string['zoom_out'] = 'Umanji';
