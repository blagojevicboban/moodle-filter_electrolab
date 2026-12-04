# ElectroLab TODO: predlozi i izmene

Ovde idu svi predlozi i planirane izmene za ElectroLab (`filter_electrolab`, `tiny_electrolab`, `qtype_electrolab`).
Urađena stavka se briše odavde i upisuje u CHANGELOG. Kod, README i CHANGELOG su na engleskom; svaki novi string ide u
`en`, `sr_lt` i `sr_cr`.

Izvor (2026-12-04): nastavni plan i program za profil elektrotehničar informacionih tehnologija (`tit_sp_12_2024.pdf`):
**Elektronika, II razred** (105 časova teorije + 35 časova vežbi; §1–§6) i **Osnove elektrotehnike, I i II razred**
(po 105 + 35; §7). Upoređeno sa stanjem `main` grana:

| Komponenta | Verzija | Poslednji commit | Napomena |
|---|---|---|---|
| `moodle-filter_electrolab` | `1.0.0` (`2026120310`) | `bc7f498` | **necommitovane izmene**: dugme Full screen (`workspace.js`, `strings.js`, lang, `styles.css`, build) |
| `moodle-tiny_electrolab` | `1.0.0` (`2026120310`) | `cbdf554` | čisto |
| `moodle-qtype_electrolab` | `1.0.0` (`2026120310`) | `bd03be2` | čisto |
| `moodle-filter_logiclab` | – | – | pokriva digitalni deo (p01–p33) |

Pravilo kao i do sada: svaka nova komponenta ili analiza ima **istu semantiku u JS (`amd/src/engine/`) i u PHP-u
(`qtype_electrolab\local\`)**, opisana je u `docs/SEMANTICS.md` i ima golden korpus koji prolazi u oba motora
(tolerancija 1e-9 + 1e-5 relativno). Stavke označene **[dizajn]** traže komentar sa dizajnom i odobrenje maintainera
pre koda.

---

## 1. Elektronika: pokrivenost zbirno

| Tema | Časovi (T + V) | Pokrivenost | Glavne rupe |
|---|---|---|---|
| 1. Poluprovodničke komponente | 37 + 10 | ~50 % | JFET, tiristor/trijak/dijak, optoelektronika, snimanje karakteristika, provera tranzistora multimetrom |
| 2. Pojačavačka kola i izvori za napajanje | 45 + 17 | ~85 % | integrisani stabilizator, transformator u tranzijentnoj analizi, pripremljene vežbe (Darlington, višestepeni, klase B/AB) |
| 3. Uvod u digitalnu elektroniku | 23 + 8 | ~75 % (sa LogicLab-om) | merenje naponskih nivoa logičkih kola, CMOS NI/NILI |

## 2. Elektronika: laboratorijske vežbe iz plana

Plan propisuje 16 vežbi. Cilj je da svaka ima gotov preset u ElectroLab-u (ili LogicLab-u) i bar jedan primer pitanja.

| # | Vežba (plan) | Danas | Treba |
|---|---|---|---|
| 1 | Snimanje karakteristika diode (usmeračke i Zener) | `diode_forward`, `zener_regulator`; samo tačka po tačka | DC sweep + I–U grafik (F1) |
| 2 | Snimanje karakteristika bipolarnog tranzistora | `bjt_fixed_bias`; nema familije krivih | DC sweep sa parametrom I_B (F1) |
| 3 | Snimanje karakteristika FET-a | samo MOSFET | JFET (F2) + DC sweep (F1) |
| 4 | Kola sa svetlećim poluprovodničkim diodama | `led_switch` | LED po bojama, optokapler (F4) |
| 5 | Kola sa višeslojnim silicijumskim komponentama | **ne može** | tiristor, trijak, dijak (F3) |
| 6 | Jednosmerni režim pojačavača sa ZE | `bjt_divider_bias` | ✅ (dodati radnu pravu, F1) |
| 7 | ZE kao pojačavač naizmeničnih signala, pojačanje i granične frekvencije | `ce_amplifier` + Bode | ✅ |
| 8 | Pojačavač sa zajedničkim sorsom | `cs_amplifier` | ✅ |
| 9 | Neinvertujući pojačavač (AC i DC) | `opamp_noninverting` | ✅ |
| 10 | Invertujući pojačavač (AC i DC) | `opamp_inverting` | ✅ |
| 11 | Kolo za sabiranje i kolo za oduzimanje napona | `opamp_summing`, `opamp_difference` | ✅ |
| 12 | Usmerači | `half_wave_rectifier`, `bridge_rectifier` | transformator u tranzijentu (F5) |
| 13 | Stabilizator napona | Zener (`zener_regulator`) | integrisani 78xx (F5) |
| 14 | Analiza rada logičkih kola | LogicLab `p01`–`p05` | ✅ |
| 15 | Logička kola u CMOS tehnologiji | `cmos_inverter` | CMOS NI i NILI preseti (F6) |
| 16 | Merenje naponskih nivoa u različitim logičkim kolima | **ne može** | logičko kolo sa naponskim nivoima familije (F6) |

## 3. Elektronika: ishodi koji danas ne mogu da se ostvare

1. **„Proveri ispravnost tranzistora merenjem otpornosti između priključnih elektroda multimetrom“**: `OHMMETER` po
   `SEMANTICS.md` §7 namerno ignoriše poluprovodnike, a režima „test diode“ nema (F2).
2. **„Grafički predstavi karakteristike komponenti na osnovu izvršenih merenja“** i **„grafički prikaže zavisnost
   izlaznog od ulaznog napona pojačavača“**: nema DC sweep-a, XY prikaza ni tabele merenja (F1).
3. **Tiristor, trijak, dijak** (vrste, ekvivalentno kolo, karakteristike): nema komponenti (F3).
4. **Optoelektronske komponente** (fotodioda, fototranzistor, fotootpornik, optokapler): nema ih (F4).
5. **„Nacrta ekvivalentnu šemu bipolarnog tranzistora za naizmenični signal koristeći π parametre“**: nema zavisnih
   izvora, pa učenik ne može da nacrta i izračuna π-model (F7, opciono).
6. **„Analizira naponske nivoe kod različitih logičkih kola na osnovu merenja“** (F6).

---

## 4. Faze

Redosled je po težini u planu (koliko vežbi i ishoda faza otključava) i po zavisnostima. Procena: **S** do 2 dana,
**M** 3–5 dana, **L** više od nedelju dana (motor JS + PHP + golden + UI + qtype + preseti + prevodi).

### F1: DC sweep, I–U grafik i tabela merenja (`1.1.0`, L) **[dizajn]**

Otključava vežbe 1, 2, 3 i 6, ishod 2 iz §3 i „tabelarno i grafički“ iz kriterijuma ocenjivanja.

- **Analiza `dcsweep`** (`engine/dcsweep.js`, `local/dcsweep_simulator.php`): menja jednu veličinu (`voltage` izvora
  `VOLTAGE_SOURCE`, `current` izvora `CURRENT_SOURCE`, `position` potenciometra) od `start` do `stop` sa `step`
  (najviše 2000 tačaka); opcioni drugi parametar (`param: {id, values: [...]}`, najviše 10 krivih) daje familiju krivih
  (I_C(U_CE) za više I_B, I_D(U_DS) za više U_GS). Svaka tačka je obično DC rešenje; Newton počinje od prethodne tačke
  (kontinuacija), stanja LED, osigurača i op-amp-a se prenose kao u tranzijentu.
- **Signali** isti kao u tranzijentu (`v:ID`, `i:ID`, `p:ID`, `n:ID:PIN`, plus `semi:ID:ic|vce|ib|vbe|id|vgs|vds`).
- **Panel „Karakteristika“**: X osa je promenljiva koja se menja ili bilo koji signal (da se nacrta I_D u funkciji U_D,
  a ne u funkciji napona izvora), Y osa jedan ili više signala; linearna ili logaritamska Y osa (diodna struja); dva
  kursora sa očitavanjem i nagibom (dinamička otpornost r_d = ΔU/ΔI); radna prava i radna tačka kao opcioni sloj
  (vežba 6).
- **XY režim osciloskopa** (`ui/scope.js`): kanal 1 na X, kanal 2 na Y. Tako se karakteristika snima i kao u stvarnoj
  laboratoriji (trougaoni napon + otpornik za merenje struje), a isti režim daje i Lisažuove figure (OE, §7).
- **Tabela merenja** (dnevnik vežbe): dugme „Zabeleži tačku“ upisuje trenutna očitavanja izabranih instrumenata u
  tabelu; učenik menja izvor ili potenciometar i beleži dalje; grafik iz tabele; izvoz CSV i PNG (`ui/exporter.js`) za
  dnevnik vežbi. Tabela se čuva u `circuit.meta.table`, kao `predictions`.
- **qtype**: provera `dc_sweep_measure` (`run: {source, start, stop, step, param?}`, mere `at` (vrednost signala za
  zadatu X), `slope` (nagib u tački), `crossing` (X pri kojoj signal prelazi zadatu vrednost, npr. U_F pri 1 mA,
  U_th, U_Z pri I_ZT), `min`, `max`); provera `table` ocenjuje tabelu učenika prema serverskoj simulaciji (kao
  `predict`, podrazumevana tolerancija 5 %, minimalan broj tačaka). Podešavanja sweep-a uzimaju se iz pitanja, nikad iz
  odgovora.
- **Preseti**: `char_diode` (1N4007, X 0–1 V, log I), `char_zener` (inverzna grana do U_Z), `char_bjt_input`
  (I_B(U_BE)), `char_bjt_output` (I_C(U_CE), familija za 5 vrednosti I_B), `char_mosfet` (I_D(U_DS), familija U_GS),
  `char_ce_transfer` (U_izl(U_ul) ZE stepena), `opamp_transfer` (zasićenje).
- **Golden**: `golden-sweep` (~20 slučajeva: dioda, Zener, BJT ulaz/izlaz, MOSFET, op-amp u zasićenju, nevažeći
  ulazi `bad_sweep`, `too_many_points`); zatvoreni oblici u `tests/golden/sweep.test.mjs` (Shockley, kvadratni zakon).
- **Pitanja za maintainera**: (a) da li je tabela merenja deo filtera ili samo pitanja; (b) da li XY ide u istu fazu
  ili posebno; (c) ime ključa (`dcsweep` ili `sweep_dc`), jer `sweep` već postoji u AC.

### F2: JFET, VMOS oznaka i multimetar „test diode“ (`1.2.0`, M) **[dizajn]**

Otključava vežbu 3 i ishod 1 iz §3.

- **`NJFET` / `PJFET`**, pinovi `g`, `d`, `s`. Model Shichman–Hodges: `idss` (A), `vp` (napon odsecanja, za N
  negativan), `lambda`, `is` gejt-spoja; zasićenje $I_D = I_{DSS}(1 - U_{GS}/U_P)^2(1 + \lambda U_{DS})$, omska oblast
  $I_D = I_{DSS}[2(1 - U_{GS}/U_P)(U_{DS}/{-U_P}) - (U_{DS}/U_P)^2]$, zakočenje za $U_{GS} \le U_P$; gejt-sors i gejt-drejn
  su diode (direktno polarisan gejt vuče struju, kao u stvarnosti). P-kanal je preslikan. Oblasti `cutoff`, `ohmic`,
  `saturation`. Mali signal: `gm`, `gds` u `biasPoint`. Kvarovi kao kod MOSFET-a (`open` na pinu, `short`).
- **Preseti modela** (`SEMI_MODELS`): `2N5457`, `BF245A`, `J310`, `2N5460` (P).
- **VMOSFET**: plan ga samo nabraja. Postojeći `IRF540`/`IRF9540` dobijaju u inspektoru oznaku „snažni (VMOS)“;
  novi model nije potreban.
- **Multimetar, režim test diode**: `OHMMETER` dobija `mode` (`0` otpornost, kao sada; `1` test diode). Test diode je
  drugo, nelinearno rešavanje (kao §5, ali sa poluprovodnicima): izvori su isključeni, a između `p` i `n` je ispitni
  izvor 3 V iza 2 kΩ (≈1 mA kroz provodni spoj). Očitavanje je napon na pinovima; iznad 2,5 V prikazuje `OL`. Učenik tako
  meri šest kombinacija B-E, B-C, C-E u oba smera i vidi ispravan spoj, prekid (`OL` u oba smera) ili kratak spoj
  (~0 V).
- **Preset** `bjt_test`: tranzistor bez kola i multimetar; varijante sa skrivenim kvarom (otvoren B-E, kratak spoj
  C-E) kao pitanja `diagnose`, koje već postoje.
- **qtype**: metrika `diode_test` (broj ili `ol`), `region` i `semi_value` rade i za JFET.
- **Golden**: `golden-semi` + ~12 (JFET u svim oblastima, P-kanal, direktno polarisan gejt, ZS pojačavač sa JFET-om u
  AC), `golden-dc` + ~6 (test diode na ispravnom i oštećenom BJT-u, na Zener diodi, `OL`).
- **Pitanje za maintainera**: test diode kao režim ohmmetra ili kao novi deo `MULTIMETER` (V, A, Ω, dioda) sa
  preklopnikom; drugo je bliže stvarnom instrumentu, ali je veći posao.

### F3: Tiristor, trijak, dijak (`1.3.0`, L) **[dizajn]**

Otključava vežbu 5 i ishode o višeslojnim komponentama.

Model je **stanje sa okidanjem** (kao osigurač i LED u `dc.js`, deterministički u istom redosledu u JS i PHP), ne
četvoroslojni fizički model; tako je stabilan i lako se proverava.

- **`SCR`**, pinovi `a`, `k`, `g`. Stanje `off`: 100 MΩ anoda-katoda + dioda gejt-katoda. Prelazi u `on` kada
  $I_G \ge$ `igt` uz $U_{AK} > 0$, ili kada $U_{AK} \ge$ `vbo` (prelom). Stanje `on`: $U_{AK} =$ `vt` + `ron`·I.
  Vraća se u `off` kada $I_A <$ `ih` (struja držanja). Svojstva: `igt` (0,2 mA), `ih` (5 mA), `vbo` (400 V), `vt` (1 V),
  `ron` (0,05 Ω). Preseti `2N5064`, `C106D`, `BT151`.
- **`TRIAC`**, pinovi `mt1`, `mt2`, `g`: dvosmerni SCR, okida se sa $|I_G| \ge$ `igt` u kvadrantima I–III; gasi se kad
  $|I| <$ `ih` (prolazak struje kroz nulu u AC kolu). Preseti `BT136`, `BT137`.
- **`DIAC`**, pinovi `a`, `b`: simetričan prelom na `vbo` (32 V), posle preloma pad `vbo − dv` (`dv` = 5 V,
  negativna otpornost), gasi se kad $|I| <$ `ih`. Preset `DB3`.
- **DC**: stanje se rešava u istoj petlji kao LED i osigurači (najviše `max(20, 2·n + 4)` prolaza); u tranzijentu se
  stanje prenosi iz tačke u tačku (kao osigurač). **AC**: `nonlinear_ac` (rad zavisi od stanja).
- **Rezultati**: `thyristors[ID] = {state, ia, ig, vak}`; metrika `thyristor_state` (`on`, `off`) u qtype, plus
  postojeći `tran_measure`.
- **Ekvivalentno kolo tiristora** (ishod „nacrta ekvivalentno kolo“): preset `scr_two_transistor` od BC547 + BC557 koji
  pokazuje samoodržavanje, pored simbola `SCR`.
- **Preseti**: `scr_latch` (taster na gejtu, prekidač u anodi za gašenje), `scr_two_transistor`, `scr_halfwave`
  (fazna kontrola sa RC na gejtu, osciloskop), `diac_relaxation` (relaksacioni oscilator), `triac_dimmer` (dijak +
  trijak + RC, sinus 24 V eff, sijalica, osciloskop: ugao paljenja potenciometrom).
- **Kvarovi**: `open` i `short` kao za tranzistor; `drift` nije definisan.
- **Golden**: `golden-thy` (~18: okidanje gejtom, prelom, gašenje ispod `ih`, oba kvadranta trijaka, dijak, fazna
  kontrola u tranzijentu, nevažeći ulazi).
- **Rizik**: prelaz u tranzijentu sa velikim `dt` može da preskoči trenutak gašenja; meri se po kraju koraka i dokumentuje
  (kao `SWITCH_TIMED`).

### F4: Optoelektronika (`1.4.0`, M) **[dizajn]**

- **Osvetljenost** kao svojstvo dela `lux` (0–10000 lx) koje učenik menja u radu, kao `position` potenciometra (verifier
  ga ne zaključava). Klizač na delu.
- **`LDR`** (fotootpornik), pinovi `a`, `b`: $R = R_{10}(E/10)^{-\gamma}$, ograničeno na `rdark`; svojstva `r10`
  (10 kΩ), `gamma` (0,7), `rdark` (1 MΩ). Preset `GL5528`.
- **`PHOTODIODE`**, pinovi `a`, `k`: dioda + izvor fotostruje $I_{ph} = S \cdot E$ od katode ka anodi; svojstvo `s`
  (A/lx). Preset `BPW34`. Radi u fotonaponskom i fotoprovodnom režimu.
- **`PHOTOTRANSISTOR`**, pinovi `c`, `e`: NPN čija je bazna struja $I_{ph}$. Preset `SFH309`.
- **`OPTOCOUPLER`**, pinovi `a`, `k`, `c`, `e`: LED + fototranzistor, bazna struja $= \text{CTR} \cdot I_F / \beta$
  (linearan zavisni izvor, pošto je LED deo po delovima linearan). Galvansko odvajanje se vidi jer dva kola nemaju
  zajedničku masu (dve `GROUND` oznake kao dve odvojene mreže; proveriti pravilo `no_ground` za drugu stranu).
  Preseti `PC817`, `4N35`.
- **LED po bojama**: preset modela za `LED` (crvena 1,8 V, zelena 2,1 V, žuta 2,0 V, plava 3,0 V, bela 3,1 V, IR 1,2 V)
  i boja simbola; samo UI i `SEMI_MODELS`.
- **Preseti**: `ldr_night_light` (LDR + tranzistor + LED), `photodiode_modes`, `optocoupler_switch`,
  `led_colors` (ista struja, različiti padovi napona).
- **Golden**: ~14 slučajeva u `golden-semi` + provera rasta $I_{ph}$ sa `lux`.
- **Pitanje za maintainera**: osvetljenost po delu (jednostavnije) ili jedan globalni izvor svetla na šemi.

### F5: Izvor za napajanje: 78xx i transformator u tranzijentu (`1.5.0`, M)

Otključava vežbe 12 i 13 u punom obliku.

- **Transformator u tranzijentnoj analizi**: danas su oba namotaja u DC i tranzijentu žice od 1 mΩ i strane su
  odvojene (`SEMANTICS.md` §9), pa lanac mreža → transformator → Grec ne može da se simulira. Predlog: spregnuti
  kalemovi sa companion modelom (BE i trapezno, kao `INDUCTOR`, sa međusobnom induktivnošću u 2×2 bloku); idealan
  transformator u tranzijentu kao $U_1 = nU_2$, $nI_1 + I_2 = 0$. U DC ostaje kao sada.
- **`REGULATOR`** (78xx), pinovi `in`, `gnd`, `out`: stanja `regulating` ($U_{out} - U_{gnd} =$ `vout`), `dropout`
  ($U_{out} = U_{in} -$ `vdrop`), `limit` (struja = `ilim`), `off` ($U_{in} < U_{gnd}$); struja mirovanja `iq` od `in` ka
  `gnd`. Svojstva `vout` (5), `vdrop` (2 V), `iq` (5 mA), `ilim` (1,5 A). Preseti `7805`, `7809`, `7812`, `7815`;
  `7905` kao negativna varijanta (`vout` < 0). Stanja se rešavaju kao kod op-amp-a (`updateStates`). Kvarovi `open`,
  `short`.
- **Preseti**: `power_supply_full` (sinus 230 V → transformator 230/12 V → Grec → 1000 µF → 7805 → potrošač;
  osciloskop pokazuje talasnost pre i posle stabilizatora), `regulator_dropout` (smanjenje ulaza dok ne izađe iz
  regulacije), `zener_vs_ic_regulator` (isto opterećenje, poređenje). Za prikaz u tranzijentu dovoljno je nekoliko
  perioda (`tstop` 100 ms).
- **Invertor**: plan traži samo opis; preset `h_bridge` sa wave izvorima postoji. Opciono preset `square_inverter`
  (H-most sa četvrtkom + transformator), tek kada transformator radi u tranzijentu.
- **qtype**: metrika `regulator_state`; talasnost se već meri preko `tran_measure` (`pp`).
- **Golden**: `golden-tran` + ~8 (transformator u tranzijentu: idealan, spregnut, pod opterećenjem; ceo izvor), `golden-dc`
  + ~6 (regulator u sva četiri stanja).

### F6: Digitalni deo: CMOS kola i naponski nivoi (`1.6.0`, S/M) **[dizajn za drugi deo]**

- **Bez novog koda**: preseti `cmos_nand` i `cmos_nor` (2 PMOS + 2 NMOS, dva prekidača na ulazima, voltmetar na
  izlazu), `cmos_inverter_transfer` (F1 sweep: U_izl(U_ul), prag, margine šuma).
- **Logičko kolo sa naponskim nivoima** (vežba 16): deo `LOGIC_GATE` (`kind` NOT/AND/OR/NAND/NOR/XOR/XNOR, `family`
  `74HC` (CMOS 5 V), `74LS` (TTL), `4000` (CMOS 5–15 V)); ulazni pragovi U_IL/U_IH, izlaz U_OL/U_OH preko izlazne
  otpornosti, ulazna struja TTL ulaza; napajanje iz svojstva `vcc`. Bihevioralni model, stanja kao kod op-amp-a.
  Preset `logic_levels`: isto kolo u tri familije, učenik meri nivoe i računa margine šuma.
- **Veza sa LogicLab-om**: opis preseta upućuje na LogicLab vežbe `p01`–`p05`, `p06_minimisation`.
- **Pitanje za maintainera**: da li `LOGIC_GATE` sa naponskim nivoima pripada ElectroLab-u ili DC režimu LogicLab-a
  (koji već ima DC delove, `p34`–`p37`).

### F7 (opciono): Zavisni izvori za ekvivalentne šeme (`1.7.0`, M)

- **`VCCS`** (g_m·u), **`VCVS`**, **`CCCS`** (β·i) sa četiri pina, linearni žigovi u DC i AC. Ishodi „nacrta
  ekvivalentnu šemu BJT-a … π parametri“ i „ekvivalentna šema FET-a“: preset `hybrid_pi_ce` u kome učenik upoređuje
  pojačanje π-modela sa pojačanjem pravog ZE stepena (`ce_amplifier`) i vidi da se slažu.
- Pojačanje u dB i ulazna/izlazna otpornost (merenje serijskim otpornikom) kao preset `amp_rin_rout`.

### F8: Pripremljene vežbe za temu 2 (`uz 1.1.0`–`1.5.0`, S, bez novog koda)

- `darlington` (dva BC547, ukupno β ≈ β1·β2, poređenje sa jednim tranzistorom), `two_stage_ce` (RC sprega, ukupno
  pojačanje kao proizvod i kao zbir u dB), `class_b_pushpull` (BD139/BD140, izobličenje preklapanja na osciloskopu),
  `class_ab_pushpull` (dve diode u polarizaciji, izobličenje nestaje), `opamp_power_booster` (op-amp + push-pull u
  petlji povratne sprege, ishod „kombinovanje IOP i tranzistora snage“), `negative_feedback` (isti stepen sa i bez
  otpornika u emitoru: pojačanje i širina opsega).
- Grupa preseta **„Elektronika II (plan 2024)“** u meniju vežbi (`presets.js` grupa `curriculum`): 16 vežbi iz §2 tim
  redom, svaka sa opisom koji navodi ishod iz plana. Nastavnik je ubacuje preko `tiny_electrolab`.

### F9: Banka pitanja po temama (S–M)

- Za svaku temu po 5–8 primera `qtype_electrolab` pitanja (XML za uvoz u banku): predviđanje i merenje (`predict`),
  dijagnoza kvara (`diagnose`), merenje karakteristike (F1 `table`), sklapanje kola po šemi (`allowed_parts`,
  `dc_measure`). Plan traži najmanje tri testa znanja i dva pismena zadatka; ova pitanja su materijal za proveru
  praktičnih veština.
- Mesto: `moodle-qtype_electrolab/examples/electronics-2/*.xml` (export-ignore) ili demo sajt.

---

## 5. Redosled i verzije

| Verzija | Faze | Otključava | Veličina |
|---|---|---|---|
| `1.1.0` | F1 + deo F8 (`darlington`, `two_stage_ce`, push-pull) | Elektronika 1, 2, 6 (+ grafici svuda) | L |
| `1.2.0` | F2 | Elektronika 3, provera tranzistora | M |
| `1.3.0` | F3 | Elektronika 5 | L |
| `1.4.0` | F4 | Elektronika 4 (pun) | M |
| `1.5.0` | F5 | Elektronika 12, 13 (pun) | M |
| `1.6.0` | F6 + grupa `curriculum` (F8) | Elektronika 15, 16 | S/M |
| `1.7.0`–`1.8.0` | F10, F11 (OE, §7) | vežbe OE iz §7.2 | M |
| kasnije | F7, F9, F12 | ishodi o ekvivalentnim šemama, banke pitanja | M |

Posle `1.6.0` svih 16 vežbi Elektronike ima gotov preset. Svaka verzija: sva tri plugin-a dobijaju isti `version`
(`tiny` i `qtype` zavise od `filter_electrolab`), CHANGELOG u sva tri, CI zelen, release radi release manager.

## 6. Pre početka

1. Necommitovane izmene u `moodle-filter_electrolab` (Full screen): završiti ili sačuvati u granu pre F1, da ne uđu u
   isti PR.
2. Otvoriti jedan issue „ElectroLab i plan Elektronike / Osnova elektrotehnike“ sa §2, §5 i §7 i po jedan dizajn-komentar
   za F1–F4, F6 i F10 (pitanja su navedena u svakoj fazi); kod tek posle odobrenja.
3. Za svaku novu komponentu redosled rada: `SEMANTICS.md` → JS motor + golden builder → PHP mirror → golden u oba →
   simbol (`ui/symbols.js`) i inspektor → preseti → qtype metrika i builder → stringovi (`en`, `sr_lt`, `sr_cr`) →
   Behat za preset.

---

## 7. Osnove elektrotehnike (I i II razred)

Fond: I razred 105 T + 35 V (elektrostatika 22 + 10, jednosmerne struje 56 + 20, elektromagnetizam 27 + 5), II razred
105 T + 35 V (uvod u naizmenične struje 14 + 5, elementi u kolu 20 + 8, veze elemenata 32 + 14, složena kola 14, spregnuta i
oscilatorna kola 13 + 4, trofazni sistemi 12 + 4). Plan izričito traži da se izabrane vežbe urade i simulacijom na računaru
radi poređenja sa merenjem, a „u slučaju nedostatka opreme samo simulacijom“, pa je ElectroLab ovde direktno upotrebljiv.

### 7.1 Pokrivenost

| Tema | Pokrivenost | Šta ima | Šta fali |
|---|---|---|---|
| Elektrostatika | ~25 % | punjenje i pražnjenje kondenzatora (`rc_charge`, `rc_discharge`) | ekvivalentna kapacitivnost i naelektrisanje veza kondenzatora (u DC je kondenzator otvoren), merač kapacitivnosti, greške merenja; Kulonov zakon i polje nisu posao simulatora kola |
| Jednosmerne struje | ~90 % | Om, Kirhof I i II, Džul, snaga, Tevenen (`thevenin`), maksimalna snaga (`max_power`), naponski i strujni izvor, ommetar, vatmetar | realan generator kao jedan deo (EMS + R_u), temperaturni koeficijent otpornika, analogni instrument sa mernim opsegom i klasom tačnosti, prikaz potencijala u kolu |
| Elektromagnetizam | ~15 % | kalem, samoindukcija u tranzijentu (`rl_rise`, `flyback_diode`), transformator u AC | merenje induktivnosti, L u zavisnosti od N, dimenzija i jezgra, međusobna indukcija u tranzijentu (vidi F5) |
| Uvod u naizmenične struje | ~90 % | generator talasa, osciloskop 4 kanala sa kursorima, rms, srednja vrednost, fazorski dijagram | fazna razlika osciloskopom u XY (Lisažu) režimu (F1) |
| Elementi u kolu naizmenične struje | ✅ | R, L, C u AC, impedanse, trougao snage, vatmetar | – |
| Veze elemenata | ~85 % | redno i paralelno RLC, rezonansa, NF i VF filtri, Bode, popravka faktora snage | transformacija trougao–zvezda kao vežba, digitalni frekvencmetar, admitansa u tabeli |
| Složena kola | ✅ | `superposition`, `wheatstone`, `thevenin` | preset „Kirhofovi zakoni za dve konture“ sa tri nepoznate (plan ograničava sisteme na tri nepoznate) |
| Spregnuta i oscilatorna kola | ~70 % | redna i paralelna rezonansa, Q, propusni opseg, transformator sa `k` | **autotransformator**, spregnuta oscilatorna kola (dva kola sa `k`), slobodne oscilacije i Tomsonov obrazac kao preset (`rlc_ringing` postoji) |
| Trofazni sistemi | ~85 % | zvezda, trougao, nesimetrično opterećenje, dva vatmetra (Aron) | preseti **jednog vatmetra** (simetrično) i **tri vatmetra** (nesimetrično, sa i bez nultog provodnika), kako ih plan traži; obrtno magnetno polje (animacija, nizak prioritet) |

### 7.2 Vežbe iz plana bez gotovog preseta

I razred: „Klasifikacija mernih grešaka, tačnost merenja i obrada rezultata“, „Vezivanje kondenzatora“, „Veze otpornika,
zavisnost otpornosti od temperature“, „Korišćenje analognog i digitalnog mernog instrumenta“, „Merenja na generatorima“
(EMS, napon na opterećenom generatoru, unutrašnja otpornost), „Kalemovi“.
II razred: „Merenje faktora snage“, „Digitalni frekvencmetri“, „Određivanje prenosnog odnosa transformatora i
autotransformatora“, „Merenje aktivne snage … metodom jednog vatmetra“, „… metodom tri vatmetra“.

### F10: Instrumenti za laboratoriju OE (`1.7.0`, M) **[dizajn]**

- **Analogni instrument**: voltmetar i ampermetar dobijaju `display` (`digital`, `analog`), `range` (merni opseg) i
  `class` (klasa tačnosti, npr. 1,5). Analogni prikaz je skala sa kazaljkom; iznad opsega kazaljka udara u graničnik.
  Ampermetar ima unutrašnju otpornost `ri`, voltmetar `rv` (opciono, podrazumevano idealni), da se vidi uticaj
  instrumenta na kolo (naponski i strujni spoj pri merenju otpornosti).
- **Greške merenja**: uz očitavanje inspektor prikazuje apsolutnu grešku $\Delta = \text{klasa} \cdot \text{opseg} / 100$
  i relativnu grešku $\Delta / X$; qtype metrike `abs_error` i `rel_error` za pitanja „izračunaj grešku“.
- **Merač kapacitivnosti i induktivnosti** (`LCR_METER`, pinovi `p`, `n`): kao ommetar (§5), ali meri impedansu na
  frekvenciji `f` (1 kHz) sa isključenim izvorima i prikazuje ekvivalentnu C ili L. Otvara vežbe „Vezivanje
  kondenzatora“ i „Kalemovi“: ekvivalentna kapacitivnost redne, paralelne i mešovite veze se meri i poredi sa računom.
- **Naelektrisanje i energija kondenzatora**: u rezultatu `charges[id]` = $C \cdot U$ i `energies[id]` = $C U^2 / 2$
  (na kraju tranzijenta ili iz DC radne tačke sa `v0`); u inspektoru i kao qtype metrike `charge`, `energy`. Preseti
  `cap_series`, `cap_parallel`, `cap_mixed` (izvor + kondenzatori + voltmetri, posle punjenja).
- **Digitalni frekvencmetar** (`FREQ_COUNTER`, pinovi `p`, `n`): u tranzijentu broji prolaze kroz nulu u vremenskom
  prozoru `gate`; prikazuje frekvenciju sa rezolucijom $1/\text{gate}$ (vežba „tačnost frekvencmetra, poređenje sa
  osciloskopom“).
- **Golden**: `golden-dc` + instrumenti sa `ri`/`rv`, `golden-ac` + LCR metar (redno, paralelno, mešovito).

### F11: Delovi i preseti za OE (`1.7.0`–`1.8.0`, S/M)

- **Realan generator** `BATTERY` (pinovi `p`, `n`; `emf`, `rint`): jedan simbol umesto izvora i otpornika; preseti
  `generator_modes` (prazan hod, kratak spoj preko osigurača, opterećenje, maksimalna korisna snaga i stepen korisnog
  dejstva η), `generator_internal_r` (unutrašnja otpornost iz dva merenja), `generators_series_parallel`.
- **Temperatura otpornika**: `RESISTOR` dobija `alpha` (temperaturni koeficijent, 1/°C) i `temp` (20 °C):
  $R = R_{20}(1 + \alpha(t - 20))$; preseti modela `Cu`, `Al`, `NTC` (negativan koeficijent, eksponencijalni model
  $R = R_{25} e^{B(1/T - 1/T_{25})}$), `PTC`. Otvara „zavisnost otpornosti od temperature“ i „klasifikuje otpornik prema
  temperaturnim koeficijentima na osnovu merenja“. Klizač temperature kao `lux` u F4.
- **Kalem iz geometrije**: inspektor `INDUCTOR` prima i `turns`, `area`, `length`, `mur` (jezgro):
  $L = \mu_0 \mu_r N^2 A / l$; vežba „promena induktivnosti sa brojem navojaka, dimenzijama i jezgrom“.
- **Autotransformator** (`AUTOTRANSFORMER`, pinovi `a`, `tap`, `b`): jedan namotaj sa izvodom, odnos `ratio`; u AC kao
  spregnuti kalemovi sa zajedničkim pinom. Preset `autotransformer_ratio` uz postojeći `ac_transformer`.
- **Preseti**: `kirchhoff_two_loops` (dve konture, tri nepoznate struje, ampermetri), `potentials` (potencijali tačaka
  prema masi, voltmetri), `star_delta_transform` (isto kolo pre i posle transformacije, isti ulazni otpor/impedansa),
  `ac_phase_difference` (dva kanala osciloskopa, kursori; XY kada F1 bude gotov), `ac_power_factor_measure` (vatmetar,
  voltmetar, ampermetar → cos φ), `coupled_resonant` (dva LC kola sa `k`), `three_one_wattmeter`,
  `three_three_wattmeter` (sa i bez nultog provodnika), `ac_parallel_rlc_ammeters`.
- **Grupe preseta „Osnove elektrotehnike I“ i „Osnove elektrotehnike II (plan 2024)“** uz grupu „Elektronika II“
  (F8): sve vežbe iz plana tim redom, u opisu ishod iz plana.

### F12: Banka pitanja OE (S–M)

- Kao F9, po temama: Kirhofovi zakoni (sistem sa tri nepoznate, `dc_measure`), Tevenen (`resistance` + `voltage`),
  rezonansa (`ac_measure` `fpeak`, `q`, `bandwidth`), trofazni sistem (`p:ID:total`), predviđanje pa merenje
  (`predict`), otkrivanje kvara u mreži otpornika (`diagnose`).

### 7.3 Van ElectroLab-a (zabeleženo da se ne izgubi)

Kulonov zakon, električno polje (linije sila, vektor polja), magnetno polje provodnika i navojka, Lorencova i
elektrodinamička sila, histerezis, DC motor i generator, obrtno magnetno polje: to nisu kola nego polja. Ako se rade, to je
poseban modul (npr. panel `FIELD` sa tačkastim naelektrisanjima i provodnicima) ili zaseban plugin; prvo pitati
maintainera da li je to u opsegu ElectroLab-a.

---

## 8. Editor šeme: rotacija, spojnice, rutiranje i multiline veze (deljeno sa LogicLab-om)

Predlog (2026-12-04) za unapređenje crtanja i preglednosti šema u oba plugina (`filter_electrolab` i `filter_logiclab`),
bez teških eksternih zavisnosti (čist JS/SVG, 100 % kompatibilno sa Moodle AMD i postojećim presetima / `qtype` ocenjivanjem).

### E1: Rotacija komponenata (`0°/90°/180°/270°`, S) **[dizajn]**

- **Model podataka**: opciono polje `rot: 0 | 90 | 180 | 270` na čvoru (podrazumevano `0`, pa svi postojeći preseti i
  pitanja rade bez izmena; netlista i simulacija ostaju nepromenjeni). Opciono kasnije `flip` za tranzistore/OpAmp.
- **Geometrija i SVG** (`ui/geometry.js`, `ui/canvas.js`): `sizeOf(node)` zamenjuje `w` i `h` za `90°/270°`;
  `pinPositions(node)` rotira pinove na mreži `GRID = 20`; `pinDirection()` već podržava sve 4 strane. Rotira se samo
  simbol komponente, dok **oznake (`label`, vrednost, očitavanja) ostaju uspravne** i pomeraju se sa strane kod
  vertikalnih elemenata.
- **UX**: taster `R` (`Shift+R` za `-90°`) + dugme „Rotiraj 90°“ u toolbar-u / inspektoru (zbog tableta i pristupačnosti)
  + desni klik na komponentu (odlučiti: brza rotacija `+90°` ili mali kontekstni meni *Rotiraj / Flip / Obriši*).

### E2: Spojnice (čvorovi za grananje) i ortogonalni A\* ruter (M) **[dizajn]**

- **Spojnica (`NODE` / `WIRE_NODE`)**: pasivni jednopinski čvor (mala puna tačka na `GRID = 20`, bez okvira).
  - **Automatski UX**: spuštanje nove žice na postojeću žicu (ili pokretanje grane sa žice) automatski ubacuje spojnicu
    na najbližu tačku mreže i deli postojeću žicu na dva segmenta; brisanjem suvišne grane može da se stopi nazad.
  - **Ručno**: dostupna i u paleti za pravljenje sabirnica (+Vcc / GND rail) i paralelnih grana.
  - **Motor**: u `engine/dc.js` / `ac.js` / `tran.js` nema otpora ni dodatnih jednačina (sve žice na istom pinu su isti
    net); ne menja `qtype` ocenjivanje.
- **Ortogonalni A\* ruter na retkoj mreži kanala** (zamena za fiksne 1/2-kanalne kandidate u `ui/dcroute.js`, bez
  WASM/`libavoid-js`/`elkjs`): čvorovi su preseci X/Y linija pinova i margina oko komponenata (~20×20 tačaka, `<1 ms`),
  podržava proizvoljan broj skretanja, izbegava tela komponenata, kažnjava skretanja, ukrštanja i preklapanje različitih
  net-ova. Deljeni modul za `electrolab` i `logiclab`.
- **Vizuelno**: automatske tačke spoja (*junction dots*) na grananjima istog net-a; opciono luk (*bridge/hop*) pri
  ukrštanju različitih net-ova.

### E3: Multiline / ručni prelomi žica (`waypoints`, M)

- **Hibridni model**: auto-ruter ostaje podrazumevan (brzo prevlačenje od pina do pina), a korisnik opciono može ručno
  da prilagodi trasu:
  1. **Povlačenje segmenta postojeće žice**: selektovana žica dobija ručice na segmentima; povlačenje snima
     `wire.waypoints: [{x, y}, ...]`.
  2. **Klik-po-klik crtanje (polyline)**: klik na pin pa klikovi na mrežu za ortogonalne prelome do ciljnog pina (`Esc`
     prekida).
  3. **Reset na auto**: dupli klik na žicu (ili dugme „Automatska trasa“) briše `waypoints` i vraća auto-ruter.
- **Kompatibilnost**: opciono polje `wire.waypoints` u JSON-u; postojeći preseti i ocenjivanje bez izmena.
