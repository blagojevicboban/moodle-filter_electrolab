# ElectroLab TODO: predlozi i izmene

Ovde idu svi predlozi i planirane izmene za ElectroLab (`filter_electrolab`, `tiny_electrolab`, `qtype_electrolab`).
Urađena stavka se briše odavde i upisuje u CHANGELOG. Kod, README i CHANGELOG su na engleskom; svaki novi string ide u
`en`, `sr_lt` i `sr_cr`.

Izvor: nastavni plan i program za profil elektrotehničar informacionih tehnologija (`tit_sp_12_2024.pdf`), Elektronika
(II razred) i Osnove elektrotehnike (I i II razred). Analiza i dizajn po fazama su u issue-u #6.

## Stanje (2026-12-04)

Faze F1–F12 su spojene u `main` (filter PR #7–#17, qtype PR #1–#10). Faze sa oznakom „dizajn“ urađene su bez
čekanja na odobrenje; dizajn komentari su u issue-u #6. Verzija u `version.php` je i dalje `1.0.0` (`2026120310`).

## 1. Pre release-a

- **CHANGELOG i verzija** u sva tri plugin-a: filter PR #2, #4 i #7 nadalje i qtype PR #1 nadalje još nisu upisani u CHANGELOG.
  Sva tri plugin-a dobijaju isti `version` (`tiny` i `qtype` zavise od `filter_electrolab`); release radi release manager.

## 2. Van ElectroLab-a

Kulonov zakon, električno polje (linije sila, vektor polja), magnetno polje provodnika i navojka, Lorencova i
elektrodinamička sila, histerezis, DC motor i generator, obrtno magnetno polje: to nisu kola nego polja. Ako se rade, to je
poseban modul (npr. panel `FIELD` sa tačkastim naelektrisanjima i provodnicima) ili zaseban plugin; prvo pitati
maintainera da li je to u opsegu ElectroLab-a.

---

## 8. Editor šeme: rotacija, spojnice, rutiranje i multiline veze (deljeno sa LogicLab-om)

Predlog (2026-12-04) za unapređenje crtanja i preglednosti šema u oba plugina (`filter_electrolab` i `filter_logiclab`),
bez teških eksternih zavisnosti (čist JS/SVG, 100 % kompatibilno sa Moodle AMD i postojećim presetima / `qtype` ocenjivanjem).

### E3: Multiline / ručni prelomi žica (`waypoints`, M)

- **Hibridni model**: auto-ruter ostaje podrazumevan (brzo prevlačenje od pina do pina), a korisnik opciono može ručno
  da prilagodi trasu:
  1. **Povlačenje segmenta postojeće žice**: selektovana žica dobija ručice na segmentima; povlačenje snima
     `wire.waypoints: [{x, y}, ...]`.
  2. **Klik-po-klik crtanje (polyline)**: klik na pin pa klikovi na mrežu za ortogonalne prelome do ciljnog pina (`Esc`
     prekida).
  3. **Reset na auto**: dupli klik na žicu (ili dugme „Automatska trasa“) briše `waypoints` i vraća auto-ruter.
- **Kompatibilnost**: opciono polje `wire.waypoints` u JSON-u; postojeći preseti i ocenjivanje bez izmena.
