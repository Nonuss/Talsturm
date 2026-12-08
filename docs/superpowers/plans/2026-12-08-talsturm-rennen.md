# Menü und Rennen „Grathang“ Bauplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Titelmenü mit Endlos und Rennen plus eine von Hand gebaute Rennstrecke „Grathang“ mit großen, landbaren Sprüngen, Zeitnahme und Rennausstattung.

**Architecture:** Eine `CourseLine` erbt von `TrailLine` und ersetzt nur Abschnittsfolge, Richtungsregler, Anlieger und Hindernisse durch Daten aus `src/trail/courses/grathang.js`; Gelände, Grafik und Physik bleiben unverändert. Rennlogik (`race.js`) ist DOM-frei und hängt sich über einen neuen `onTick` an die Spielschleife. Menü, Rennanzeige und Rennausstattung sind eigene Module, `main.js` wählt den Modus über `?mode=`.

**Tech Stack:** Three.js 0.187, Vite 8, Node-Tests (`node --test`), Schriften über @fontsource (OFL).

**Spec:** `docs/superpowers/specs/2026-12-08-talsturm-rennen-design.md`

## Global Constraints

- Physik nur in `src/bike/physics.js`, hier unverändert.
- Endlos bleibt Bit für Bit gleich: gleiche Hindernisse je Startwert wie Commit 046fe44, Bot weiter alle Prüfungen grün, `bike_metrics` 14 von 14.
- `localStorage`-Schlüssel beginnen mit `talsturm_` (Rennen: `talsturm_rennen_grathang`). Cache `talsturm-v8` bei der Veröffentlichung.
- Keine Gedankenstriche in sichtbaren Texten, Kommentare kurz auf Deutsch, Dateien unter 40 KB.
- Nur die Zeit zählt; Uhr läuft bei Sturz und Zurücksetzen weiter; Zurücksetzen ab 3 m außerhalb des Absperrbands.
- Linie fällt in z streng, Richtung höchstens 60 Grad von bergab.
- Design-System aus `KONZEPT.md` Abschnitt 4 (Nadelwald `#17211B`, Papier `#EEE9DD`, Farnlicht `#C6D64A`, Radius 2 px, Big Shoulders Stencil, Instrument Sans, JetBrains Mono).

## Review Focus

- Neustart nach Sturz direkt vor einem Sprung der Strecke: muss mit Anlauftempo rollen (gilt über `loop.place`, Test in Task 4).
- Sturz oder Zurücksetzen hinter der Ziellinie oder vor dem Start: Uhr darf nicht doppelt starten oder nach dem Ziel weiterlaufen (Test in Task 4).
- Esc während des Countdowns und im Ergebnisbild: kein zweiter Countdown, kein laufender Bot im Rennen (Task 6, Prüfung im Browser).
- Zurücksetzen an der Felskante neben der Umfahrung: das Absperrband umschließt beide Linien, die Umfahrung gilt nicht als außerhalb (Test in Task 4).
- Bestzeit-Speicher fehlt, ist kaputt oder stammt aus einer anderen Streckenfassung: Rennen läuft ohne Bestzeit weiter (Test in Task 4).

---

### Task 1: Sprünge mit vorgegebenem Tempo, Endlos unverändert

**Files:**
- Modify: `src/trail/features.js` (`designJump`, `designDrop`, `build`)
- Create: `tests/fixtures/endless-features.json` (vor der Änderung erzeugt)
- Test: `tests/coursejumps.test.mjs`

**Interfaces:**
- Produces: `designJump(type, sLip, g, rnd, diff, big = false, opts = {})` mit `opts.v` (Kantentempo m/s), `opts.h` (Starthöhe m), `opts.phi` (Kantenwinkel Grad), `opts.hl` (Landehöhe beim Stepdown); `designDrop(type, sLip, g, h, v = vEq(g))`; `export function buildFeature(type, s, line, zone, rnd, opts = {})` (bisher internes `build`, setzt bei Sprüngen und Drops `opts` durch).

- [ ] **Step 1:** Vor jeder Änderung Momentaufnahme schreiben: für Startwerte 1, 7, 12 je `new TrailLine(seed).ensure(3000)`, dann `features` als JSON (Felder `type, s0, s1, sLip, sLand0, sLand1, vDesign, height`) nach `tests/fixtures/endless-features.json`.
- [ ] **Step 2: Tests schreiben** `tests/coursejumps.test.mjs`:
  - `Endlos unverändert`: dieselbe Rechnung gleich der Momentaufnahme (`deepStrictEqual`).
  - `vorgegebenes Tempo wird übernommen`: `designJump('table', 100, 0.2, mulberry32(1), 'schwarz', true, { v: 13, h: 1.8, phi: 38 })` liefert `vDesign === 13`, `height` 1.8, `sLand1 > sLand0`.
  - `Stepdown mit tiefer Landung`: `designJump('stepdown', 100, 0.18, rnd, 'schwarz', false, { v: 14, h: 2.2, hl: 1.0, phi: 36 })` liefert `p.hl === 1.0` und ein Ergebnis ungleich null.
  - `Drop mit Tempo`: `designDrop('drop', 100, 0.19, 2.0, 11).vDesign === 11`.
- [ ] **Step 3:** Tests laufen lassen, die drei neuen schlagen fehl.
- [ ] **Step 4:** Umsetzen. Ohne `opts` exakt der alte Rechenweg (gleiche Zufallszüge in gleicher Reihenfolge). Mit `opts.v` ist `v` fest statt aus Gefälle und Anstieg; `opts.h` ersetzt den Zufallswert der Höhe (der Zufallszug passiert trotzdem nicht, `rnd` wird nur ohne `opts.h` gerufen); `opts.phi` ersetzt den Kantenwinkel; die Höhenschleife darf weiter absenken, wenn nichts passt.
- [ ] **Step 5:** `npm test` grün (alle bisherigen plus neue).
- [ ] **Step 6:** Commit `feat: Sprünge mit vorgegebenem Tempo für feste Strecken`.

### Task 2: Feste Strecke `CourseLine` mit Sprungschneise und Zielsprung zuerst

**Files:**
- Create: `src/trail/course.js`, `src/trail/courses/grathang.js`, `src/trail/make.js`
- Modify: `src/render/meshworker.js`, `src/render/scene.js:40`, `src/terrain/terrain.js:17`, `src/terrain/scatter.js:7-13`
- Test: `tests/course.test.mjs`

**Interfaces:**
- Consumes: `buildFeature` aus Task 1.
- Produces:
  - `class CourseLine extends TrailLine`, `constructor(plan)`; Felder `plan`, `desc = { course: plan.id }`, `seed = plan.seed`, `end` (s der Ziellinie).
  - `makeLine(desc)` in `make.js`: `{ seed }` gibt `TrailLine`, `{ course: 'grathang' }` gibt `CourseLine`. `TrailLine` bekommt `this.desc = { seed }`.
  - Plan-Format `grathang.js`: `export const GRATHANG = { id: 'grathang', name, seed: 9001, start: 3, splits: [s1, s2, s3], finish, medals: { gold, silber, bronze }, zones: [{ kind, diff, name, len, grade, width, radius, berm, vBank, path: [[meter, gradRichtung], ...] }], features: [{ type, s, h, phi, v, hl, side }] }`. Letzte Zone ist der Auslauf und gilt bis s = 1e9.
  - Neue Abschnittsarten `grat`, `schneise`, `forstweg`, `ziel` in `TREES` (0, 0.25, 0.6, 0), `MIX` und `BEECH_SHARE`.
- [ ] **Step 1: Tests** `tests/course.test.mjs`:
  - `Strecke ist fest`: zwei `makeLine({ course: 'grathang' })` haben gleiche `X, Z, Y` bis `end + 100` und gleiche `features`.
  - `fällt streng und bleibt im Winkel`: `Z[s+1] < Z[s]` und `|H[s]| <= 60°` für alle s bis `end + 200`.
  - `Abschnitte und Zwischenzeiten`: `zoneAt(500).kind === 'platten'`, `zoneAt(900).kind === 'schneise'`, `splits` streng steigend und `< finish`.
  - `Sprungschneise`: sechs Sprünge mit `sLip` in der Zone `schneise`, je `vDesign >= 12`; ein Stepdown nach `splits[2]` mit `height >= 2`.
  - `Drop mit Umfahrung`: ein `drop` mit `bypass` in der Zone `platten`.
  - `Auslauf geht weiter`: `at(finish + 500)` liefert Werte ohne Fehler, Zone `ziel`.
  - `Endlos über makeLine gleich`: `makeLine({ seed: 7 })` gleich `new TrailLine(7)` in den ersten 500 m.
- [ ] **Step 2:** Tests schlagen fehl.
- [ ] **Step 3:** `CourseLine` umsetzen: überschreibt `_zonesTo` (nichts tun, Zonen kommen aus dem Plan), `_stepHeading` (folgt `path`, Drehrate höchstens `1/radius`), `_bankRaw` (nur bei `berm`, Tempo `vBank`), `ensure` (Linie weiter erzeugen; Hindernisse einmal nach dem Erzeugen bis `finish + 50` über `buildFeature` mit festem `mulberry32(plan.seed)`, `bypass` und `surface` wie in `placeFeatures`). Im Konstruktor ganze Strecke bis `finish + 300` erzeugen.
- [ ] **Step 4:** Daten `grathang.js` nach Entwurf (Starthaus 0 bis 30 mit 0,35 Gefälle, Grat, Waldschuss bis 480, Felskante bis 700, Sprungschneise 700 bis 1160 mit sechs Sprüngen im Abstand von rund 72 m und Anliegern dazwischen, Steilhang mit Kehren bis 1440, Forstweg mit Road Gap bis 1600, Zielhang mit Wellen und Zielsprung, Ziel rund 1915, Auslauf). Gerade Stücke von mindestens 10 m vor jeder Kante bis hinter die Landung.
- [ ] **Step 5:** Worker und Szene: `scene.js` schickt `{ line: line.desc }`, `meshworker.js` baut mit `makeLine`.
- [ ] **Step 6:** `npm test` grün; Commit `feat: feste Rennstrecke Grathang als CourseLine`.

### Task 3: Bot auf der Rennstrecke, Daten abstimmen

**Files:**
- Modify: `tools/trail_bot.mjs`, `src/trail/courses/grathang.js`

**Interfaces:**
- Consumes: `makeLine`, `GRATHANG`.
- Produces: `COURSE=grathang node tools/trail_bot.mjs` fährt die Strecke einmal je Stil bis `finish`, gibt je Sprung `Art, s, Kante gemessen/ausgelegt, Luftzeit, sauber, im Fenster` und die Zielzeit aus; Prüfungen: vorsichtig 0 Stürze, hart alle Landungen sauber und im Fenster, Anlauf jedes Sprungs innerhalb ±15 % (`CRUISE` bekommt die neuen Arten).
- [ ] **Step 1:** Bot erweitern (ohne Streckenwahl unverändert).
- [ ] **Step 2:** Laufen lassen, gemessene Kantentempi in die Daten (`v`) übernehmen, Höhen und Winkel so stellen, dass Sprungschneise 1,2 bis 1,6 s und Zielsprung rund 2 s Luft erreichen, ohne die Landeprüfung zu verletzen. Wiederholen, bis alle Prüfungen grün sind.
- [ ] **Step 3:** Endlos-Bot ohne `COURSE` weiter alle Prüfungen grün.
- [ ] **Step 4:** Commit `test: Bot fährt Grathang, Sprünge abgestimmt` mit Luftzeiten im Text.

### Task 4: Rennlogik

**Files:**
- Create: `src/game/race.js`
- Modify: `src/game/loop.js` (Haken `onTick(s, u)` am Ende von `tick`)
- Test: `tests/race.test.mjs`

**Interfaces:**
- Produces: `class Race { constructor(plan, store = globalThis.localStorage); state ('countdown'|'run'|'done'); t; cd; splits[]; best; start(); tick(dt, s); result() }`, `tapeOffset(line, s, side) -> m` (Abstand des Absperrbands von der Mitte, schließt Umfahrungen ein), `offCourse(line, s, u) -> bool` (mehr als 3 m außerhalb), `formatTime(sec) -> '1:23,45'`, `medal(t, plan) -> 'gold'|'silber'|'bronze'|null`.
- [ ] **Step 1: Tests** `tests/race.test.mjs`:
  - Countdown 3 s, erst dann `run`; `tick` vor dem Start erhöht `t` nicht.
  - Zwischenzeiten werden genau einmal beim Überfahren gesetzt, auch wenn `s` nach einem Neustart zurückspringt.
  - Ziel: `state === 'done'`, `t` bleibt danach fest, Bestzeit gespeichert unter `talsturm_rennen_grathang` mit `{ v: 1, best, splits }`.
  - Bestzeit nur bei schnellerer Zeit; kaputter Speicherinhalt oder `v` ungleich 1 ergibt `best === null` ohne Fehler; fehlendes `localStorage` geht.
  - Abstand zur Bestzeit je Zwischenzeit (`delta` negativ = schneller).
  - `offCourse`: Mitte nein, `tapeOffset + 3.1` ja, auf der Umfahrung der Felskante nein.
  - `formatTime(83.456) === '1:23,46'`, `medal`.
  - `GameLoop.onTick` wird je Schritt mit `s` und `u` gerufen.
- [ ] **Step 2:** Tests schlagen fehl. **Step 3:** umsetzen. **Step 4:** grün. **Step 5:** Commit `feat: Rennuhr, Zwischenzeiten, Bestzeit`.

### Task 5: Rennausstattung und Rennmodus im Spiel

**Files:**
- Create: `src/render/raceprops.js`, `src/game/racehud.js`
- Modify: `src/main.js`, `index.html`
- Test: `tests/raceprops.test.mjs`

**Interfaces:**
- Consumes: `Race`, `tapeOffset`, `offCourse`, `formatTime`, `GRATHANG`.
- Produces: `buildRaceProps(line, plan, terrain, Q) -> THREE.Group` (Pflöcke als `InstancedMesh` alle 4 m beidseits auf `tapeOffset`, Band als Streifen, Starthaus, drei Zwischenzeit-Bögen, Zielbogen, Fangnetz, Fahnen mit „Talsturm“, Prallschutz an Stämmen bis 1,5 m außerhalb des Fahrbereichs, Forstweg quer unter dem Road Gap); reine Lagenrechnung `propLayout(line, plan, terrain)` ohne THREE für den Test. `RaceHud` mit `countdown(n)`, `time(t)`, `split(i, delta)`, `result(r)`.
- [ ] **Step 1: Test** `tests/raceprops.test.mjs`: `propLayout` liefert Pflöcke beidseits über die ganze Strecke im Abstand 4 m ±0,5, keinen Pflock im Fahrbereich, Bögen bei `splits` und `finish`, Starthaus bei `start`.
- [ ] **Step 2:** Test schlägt fehl. **Step 3:** umsetzen; `main.js` mit `mode = qs.get('mode')`: `rennen` baut `makeLine({ course: 'grathang' })`, Rennausstattung, `Race`; `R` setzt neu auf (Uhr läuft), Countdown hält die Schleife an, Absperrung über `offCourse` in `onTick`. Tricks laufen sichtbar weiter, zählen aber nicht in die Wertung.
- [ ] **Step 4:** `npm test` grün; im Browser `?mode=rennen&q=high`: Standbilder Starthaus, Sprungschneise, Road Gap, Zielsprung; Konsole ohne Fehler.
- [ ] **Step 5:** Commit `feat: Rennmodus mit Absperrband, Bögen, Starthaus und Zeitanzeige`.

### Task 6: Menü, Pause, Ergebnis, Schriften, Countdown-Ton

**Files:**
- Create: `src/ui/menu.js`, `src/ui/ui.css`, `src/game/autopilot.js`, `src/game/beep.js`
- Modify: `src/main.js`, `index.html`, `package.json` (@fontsource-Pakete)

**Interfaces:**
- Consumes: `Race`, `RaceHud`.
- Produces: `Menu` mit `show(view)` für `'titel' | 'pause' | 'ergebnis' | 'steuerung'`, Rückrufe `onEndlos`, `onRennen`, `onWeiter`, `onNeustart`, `onMenu`; `autopilot(inp, P, line, s)` (Lenken auf die Mitte, Tempo nach Abschnitt und Sprung, wie der harte Bot, nur für den Menühintergrund); `beep(freq, dur)`.
- [ ] **Step 1:** Ohne `mode`: Grathang mit Autopilot im Hintergrund, Titel „Talsturm“, Knöpfe Endlos, Rennen, Steuerung; Rennen schaltet Autopilot ab und startet am Starthaus ohne Neuladen; Endlos lädt mit `?mode=endlos`. Esc im Spiel: Pause (Weiter, Neustart, Menü); Ergebnis nach dem Ziel (Zeit, Medaille, Bestzeit, Nochmal, Menü). Tastatur: Pfeile und Enter bedienen alle Knöpfe, Fokus sichtbar.
- [ ] **Step 2:** Schriften über `npm i @fontsource/big-shoulders-stencil-display @fontsource/instrument-sans @fontsource/jetbrains-mono` (Paketnamen vorher mit `npm view` prüfen) und in `main.js` einbinden.
- [ ] **Step 3:** Countdown-Töne: 3 kurze bei 660 Hz, Start 990 Hz, erst nach einer Nutzereingabe (Autoplay-Regel).
- [ ] **Step 4:** Browser: Menü, Pause, Ergebnis, Steuerung bei 1440, 1024 und 390 Pixel Breite; reduzierte Bewegung ohne Übergänge; keine Gedankenstriche in Texten (`grep` über `src/ui` und `index.html`).
- [ ] **Step 5:** Commit `feat: Titelmenü, Pause, Ergebnis, Schriften, Countdown-Ton`.

### Task 7: Prüfen, Medaillen, veröffentlichen

- [ ] **Step 1:** `npm test`, `node tools/bike_metrics.mjs`, `node tools/trail_bot.mjs` (Endlos), `COURSE=grathang node tools/trail_bot.mjs`, `npm run build`.
- [ ] **Step 2:** Medaillengrenzen aus der harten Bot-Zeit: Gold Botzeit mal 1,03, Silber 1,10, Bronze 1,20 in `grathang.js`.
- [ ] **Step 3:** Bildzeit auf allen Stufen im Rennen und im Endlos-Modus.
- [ ] **Step 4:** Cache `talsturm-v8`, `docs/FORTSCHRITT.md`, Push `neu`, Deploy, online prüfen; Vault-Notiz und `Index.md`.
