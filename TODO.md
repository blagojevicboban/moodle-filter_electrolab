# ElectroLab TODO: predlozi i izmene

Ovde idu svi predlozi i planirane izmene za ElectroLab (`filter_electrolab`, `tiny_electrolab`, `qtype_electrolab`).
Urađena stavka se briše odavde i upisuje u CHANGELOG. Kod, README i CHANGELOG su na engleskom; svaki novi string ide u
`en`, `sr_lt` i `sr_cr`.

Izvor: nastavni plan i program za profil elektrotehničar informacionih tehnologija (`tit_sp_12_2024.pdf`), Elektronika
(II razred) i Osnove elektrotehnike (I i II razred). Analiza i dizajn po fazama su u issue-u #6.

## Stanje (2026-12-05)

Faze F1–F12 i editor (E1–E3) su spojeni u `main` i ulaze u verziju 1.1.0 (`2026120500`). Faze sa oznakom „dizajn“
urađene su bez čekanja na odobrenje; dizajn komentari su u issue-u #6.

## 2. Van ElectroLab-a

Kulonov zakon, električno polje (linije sila, vektor polja), magnetno polje provodnika i navojka, Lorencova i
elektrodinamička sila, histerezis, DC motor i generator, obrtno magnetno polje: to nisu kola nego polja. Ako se rade, to je
poseban modul (npr. panel `FIELD` sa tačkastim naelektrisanjima i provodnicima) ili zaseban plugin; prvo pitati
maintainera da li je to u opsegu ElectroLab-a.
