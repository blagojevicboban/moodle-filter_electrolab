# ElectroLab TODO: predlozi i izmene

Ovde idu svi predlozi i planirane izmene za ElectroLab (`filter_electrolab`, `tiny_electrolab`, `qtype_electrolab`).
Urađena stavka se briše odavde i upisuje u CHANGELOG. Kod, README i CHANGELOG su na engleskom; svaki novi string ide u
`en`, `sr_lt` i `sr_cr`.

Izvor: nastavni plan i program za profil elektrotehničar informacionih tehnologija (`tit_sp_12_2024.pdf`), Elektronika
(II razred) i Osnove elektrotehnike (I i II razred). Analiza i dizajn po fazama su u issue-u #6.

## Stanje (2026-12-04)

Faze F1–F8, F10 i F11 su spojene u `main` (filter PR #7–#16, qtype PR #1–#9). Faze sa oznakom „dizajn“ urađene su bez
čekanja na odobrenje; dizajn komentari su u issue-u #6. Verzija u `version.php` je i dalje `1.0.0` (`2026120310`).

## 1. Pre release-a

- **CHANGELOG i verzija** u sva tri plugin-a: filter PR #2, #4, #7–#16 i qtype PR #1–#10 još nisu upisani u CHANGELOG.
  Sva tri plugin-a dobijaju isti `version` (`tiny` i `qtype` zavise od `filter_electrolab`); release radi release manager.
- **Banke pitanja (F9, F12)**: qtype PR #10 (49 pitanja u `examples/`, popravka Moodle XML izvoza i uvoza i čuvanja
  saveta) čeka spajanje.

## 2. Preostalo iz plana

- **Preset `cmos_inverter_transfer`** (F6): DC sweep U_izl(U_ul) CMOS invertora, prag i margine šuma.
- **Preset `square_inverter`** (F5, opciono): H-most sa četvrtkom i transformatorom.
- **Admitansa u tabeli AC analize** (OE, veze elemenata).

## 3. Primećeno u radu

- **qtype**: provera `table` u pitanju koje je napravio nastavnik bez uključene opcije za prikaz analize (`showanalyzer`)
  ne daje učeniku tabelu merenja. Predlog: forma pitanja to uključi sama ili upozori nastavnika.

## 4. Van ElectroLab-a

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
