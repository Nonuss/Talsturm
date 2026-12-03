# Talsturm neu, Phase A: Trail-Welt als Graumodell

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ein endloser, schmaler Trail mit wechselnden Abschnitten (Art und Schwierigkeit), Sprüngen, Drops, Anliegern, Holzstegen, Wurzeln und Umfahrungen, als Graumodell fahrbar mit der bestehenden Fahrradphysik, Kamera hinter dem Fahrer und Vorschau unter `/Talsturm/neu/`.

**Architecture:** Der Trail ist eine Mittellinie mit Abtastwerten je Meter (`src/trail/`), aus der Abschnitte und Hindernisse folgen. Das Gelände (`src/terrain/`) wird um die Linie herum berechnet und liefert der Physik dieselbe Schnittstelle wie bisher `course.js`. Darstellung (`src/render/`) und Spielschleife (`src/game/`) sind dünne Schichten darüber; alles unter `src/trail/`, `src/terrain/` und `src/bike/physics.js` läuft ohne DOM in Node.

**Tech Stack:** Three.js 0.187, Vite 8, Node 22 (`node --test` für Tests, keine neue Abhängigkeit), GitHub Actions und Pages.

**Spec:** `docs/superpowers/specs/2026-12-03-talsturm-neu-design.md` (Abschnitte 5.1 bis 5.6, 5.9 bis 5.11 betreffen Phase A). Boden, Fahrer, Tricks und Rennen sind spätere Phasen mit eigenen Plänen.

## Global Constraints

- Gipfelsturm nie verändern, `ski-vorlage.nosync/` nur lesen, nichts ins Ski-Repository pushen.
- Jeder `localStorage`-Schlüssel beginnt mit `talsturm_`. Cache-Name `talsturm-vN` in `public/sw.js`, bei jeder Veröffentlichung von `main` hochzählen.
- Fahrradphysik nur in `src/bike/physics.js`, ohne Physik-Bibliothek, deterministisch, in Node lauffähig. Jede Änderung daran gegen `node tools/bike_metrics.mjs` prüfen.
- Keine Gedankenstriche in sichtbaren Spieltexten, keine erfundenen Fakten, Kommentare kurz auf Deutsch.
- Keine Datei über rund 40 KB.
- Achsen wie bisher: Fahrtrichtung bergab ist grob -z, rechts +x, oben +y; `d = -z`.
- Die Trail-Linie ist in z streng fallend (jede Höhe z hat genau einen Trailpunkt), Richtung höchstens 80 Grad von bergab (-z) weg. So bleiben `centerX(d)` und die z-Streifen der Physik gültig; Kehren entstehen als Zickzack mit bis zu 160 Grad Richtungswechsel.
- Schwierigkeit: `blau`, `rot`, `schwarz`. Arten: `flow`, `sprung`, `wald`, `drop`, `holz`, `kehren`, `platten`, `alm`.
- Abschnitte 150 bis 400 m. Nie zwei schwarze hintereinander, nie zweimal dieselbe Art hintereinander, nach höchstens drei anspruchsvollen Abschnitten eine Ruhezone (`alm` oder `flow` in `blau`).
- Umfahrung je Hindernis: jeder Drop über 0,5 m, jeder Sprung mit Lücke (Double, Gap), jede Stufe über 0,3 m in Steinfeldern und jeder Holzsteg über 1,0 m Höhe.
- Hauptlinie vorsichtig fahrbar: Sprünge auf der Hauptlinie ohne Umfahrung sind Tables.
- Landung sauber bis 35 Grad Nicken zur Fläche und 30 Grad Gieren zur Flugrichtung.
- Download von Dateien nur nach Noahs OK im Chat.

## Review Focus

- Zwischen den Schenkeln einer Kehre (zwei Trailstücke wenige Meter auseinander) darf das Gelände keine Klippe oder Rinne bekommen, weil der nächste Trailpunkt die Seite wechselt. Erwartet: weicher Hang, Steigung höchstens 50 Grad. Test in Task 5.
- Respawn nach Sturz oder mit R darf nie auf einer Rampe, Landung, Kante oder einem Holzsteg landen. Erwartet: Start auf ebenem Trail ohne Hindernis im Umkreis von 4 m. Test in Task 5.
- Wer neben den Trail fährt, darf nicht in Wände oder Löcher fallen. Erwartet: Gelände bis 25 m neben dem Trail höchstens 45 Grad steil, keine Senke tiefer als 1,5 m. Test in Task 5.
- Steile Abschnitte vor einer Sprunglinie dürfen das Anlauftempo nicht über die Auslegung treiben. Erwartet: Ohne Bremsen und ohne Treten liegt das Tempo an jeder Absprungkante innerhalb von ±25 Prozent der Auslegung. Test in Task 9.
- Fokusverlust des Fensters (Tab wechseln) mit gedrückter Taste und lange Bildpausen dürfen das Rad nicht weiterfahren oder springen lassen. Erwartet: Eingaben auf null, Zeitschritt höchstens 0,25 s je Bild. Prüfung in Task 8.

---

### Task 1: Zweig `neu`, Merkzeichen und Vorschau auf Pages

**Files:**
- Modify (auf `main`): `.github/workflows/pages.yml`, `public/sw.js`
- Create (auf `main`): `tools/pages_build.sh`

**Interfaces:**
- Produces: Vorschau `https://nonuss.github.io/Talsturm/neu/` aus Zweig `neu`, v2-Spiel weiter unter `/Talsturm/`.

- [ ] **Step 1:** `git tag v2-ski-basis` auf dem aktuellen `main` (Commit mit dem Entwurf), dann `git branch neu`.
- [ ] **Step 2:** `tools/pages_build.sh` schreiben: baut `main` nach `out/` und, falls der Zweig `neu` existiert, `neu` nach `out/neu/` (je eigener Arbeitsordner über `git worktree add`, `npm ci`, `npm run build`, `dist` kopieren). Ausgabe nach `$1` (Standard `site/`).
- [ ] **Step 3:** `.github/workflows/pages.yml`: Auslöser `push` auf `main` und `neu`; Checkout mit `fetch-depth: 0`; statt `npm ci && npm run build` das Skript `bash tools/pages_build.sh site`; hochladen `site`. Diese Workflow-Datei gilt auch im Zweig `neu` (dort identisch halten).
- [ ] **Step 4:** `public/sw.js` auf `main`: im `fetch`-Handler als erste Zeile alle Anfragen ignorieren, deren Pfad `/neu/` enthält (`return` ohne `respondWith`); Cache auf `talsturm-v3`. Grund: Der Service Worker von v2 würde sonst die Startseite der Vorschau als seine `index.html` speichern.
- [ ] **Step 5:** Lokal prüfen: `bash tools/pages_build.sh "$SCRATCH/site-test"` (`$SCRATCH` = Scratchpad der Sitzung, nicht `/tmp`), dann `ls "$SCRATCH/site-test/index.html" "$SCRATCH/site-test/neu/index.html"` zeigt beide Dateien.
- [ ] **Step 6:** Commit auf `main`, `git push origin main neu v2-ski-basis`. Warten, bis der Lauf grün ist (`gh run list -R Nonuss/Talsturm -L 1`). Prüfen: `curl -s https://nonuss.github.io/Talsturm/sw.js | grep talsturm-v3` und `curl -s -o /dev/null -w "%{http_code}" https://nonuss.github.io/Talsturm/neu/` ergibt `200`.

### Task 2: Leere Grundlage im Zweig `neu`

**Files:**
- Delete: `src/course.js`, `src/piste.js`, `src/physics.js`, `src/skier.js`, `src/powder.js`, `src/cup.js`, `src/gear.js`, `src/shop.js`, `src/shop3d.js`, `src/tour.js`, `src/touch.js`, `src/ghost.js`, `src/audio.js`, `src/ultratrees.js`, `src/ultraglsl.js`, `src/world.js`, `src/ground.js`, `src/particles.js`, `src/main.js`, `src/style.css`; `tools/race_validate.mjs`, `tools/piste_validate.mjs`, `tools/cup_fast.mjs`, `tools/cup_validate.mjs`, `tools/gear_stats.mjs`, `tools/terrain_scan.mjs`, `tools/terrain_scan2.mjs`, `tools/layouts.*`, `tools/jumpview.*`, `tools/bike_bot.mjs`
- Keep: `src/bike/physics.js`, `src/bike/debugbike.js`, `src/bike/debughud.js`, `src/jumps.js`, `src/mathutil.js`, `src/quality.js`, `src/donate.js`, `tools/bike_metrics.mjs`, `tools/*.py`, `tools/*.blend`, `public/`
- Modify: `src/bike/physics.js` (Import von `course.js` und `courseTerrain` entfernen; `constructor(terrain)` ohne Standardwert), `index.html` (neu, schlicht: Leinwand `#c`, Titel „Talsturm Vorschau“, kein Service Worker), `package.json` (Skript `"test": "node --test tests/"`)
- Create: `src/main.js` (zeigt vorerst nur eine leere Szene mit Himmelsfarbe), `tests/smoke.test.mjs`

Die alten Dateien sind über das Merkzeichen `v2-ski-basis` jederzeit lesbar; Teile für spätere Phasen (Himmel und Fernberge aus `world.js`, Spuren aus `ground.js`, Staub aus `particles.js`) werden dann von dort geholt.

- [ ] **Step 1: Test schreiben** `tests/smoke.test.mjs`: `import { BikePhysics } from '../src/bike/physics.js'`; Testboden flach (Form wie `ground()` in `tools/bike_metrics.mjs`); `new BikePhysics(flat).reset(0, 0, 0)`; nach 120 Schritten `step(1/120, IDLE())` mit `IDLE` wie in `tools/bike_metrics.mjs` (alle Eingaben null, `hop: false`) ist `crashed === 0` und `Number.isFinite(pos.y)`.
- [ ] **Step 2:** `npm test` schlägt fehl (Import von `course.js` aus `physics.js` existiert nach dem Löschen nicht mehr).
- [ ] **Step 3:** Dateien löschen, `physics.js` und `index.html` anpassen, `src/main.js` anlegen.
- [ ] **Step 4:** `npm test` grün; `node tools/bike_metrics.mjs` zeigt „10 von 10 im Zielband“; `npm run build` ohne Fehler; `grep -rn "course.js\|piste.js" src tools` leer.
- [ ] **Step 5:** Commit „Grundlage neu: Ski-Code entfernt“ auf `neu`.

### Task 3: Abschnitte (`src/trail/zones.js`)

**Files:**
- Create: `src/trail/zones.js`, `tests/zones.test.mjs`

**Interfaces:**
- Consumes: `mulberry32` aus `src/mathutil.js`.
- Produces:
  - `export const KINDS = ['flow','sprung','wald','drop','holz','kehren','platten','alm']`
  - `export const DIFFS = { flow:['blau','rot'], sprung:['rot','schwarz'], wald:['rot','schwarz'], drop:['rot','schwarz'], holz:['blau','rot','schwarz'], kehren:['rot','schwarz'], platten:['rot','schwarz'], alm:['blau'] }`
  - `export function zoneSequence(seed: number, count: number): Zone[]` mit `Zone = { i, kind, diff, len, s0, s1, name }`; `s0` des ersten Abschnitts ist 0, `s1 = s0 + len`, lückenlos.
  - `export function isRest(z: Zone): boolean` (`alm`, oder `flow` in `blau`).

- [ ] **Step 1: Tests schreiben** (`tests/zones.test.mjs`):
  - `zoneSequence(7, 40)` ist deterministisch (zweimal gleich, `deepEqual`).
  - Präfix: `zoneSequence(7, 30)` ist gleich den ersten 30 Einträgen von `zoneSequence(7, 40)`.
  - Erster Abschnitt `kind === 'flow' && diff === 'blau'`.
  - Für die Startwerte 1 bis 20 je 60 Abschnitte: `150 <= len <= 400`; `diff` aus `DIFFS[kind]`; nie zwei `schwarz` hintereinander; nie gleiche `kind` hintereinander; höchstens drei nicht-ruhige Abschnitte am Stück; `name` nicht leer und ohne Gedankenstrich (`/[–—]/`).
  - Über die Startwerte 1 bis 20, je die ersten 3000 m: jede Art kommt zusammen mindestens fünfmal vor.
- [ ] **Step 2:** `npm test` schlägt fehl (Modul fehlt).
- [ ] **Step 3:** `zones.js` umsetzen. Erzeugung Abschnitt für Abschnitt aus `mulberry32(seed)`, Regeln beim Ziehen erzwingen (verbotene Wahl neu ziehen). Namen aus einer kleinen Liste je Art (Wahl des Bauenden, keine Namen aus anderen Spielen).
- [ ] **Step 4:** `npm test` grün.
- [ ] **Step 5:** Commit.

### Task 4: Trail-Linie und Hindernisse (`src/trail/line.js`, `src/trail/features.js`)

**Files:**
- Create: `src/trail/line.js`, `src/trail/features.js`, `tests/line.test.mjs`, `tests/features.test.mjs`

**Interfaces:**
- Consumes: `zoneSequence`, `isRest` (Task 3); `designJump`, `jumpRel`, `touchdown` aus `src/jumps.js`; `mulberry32`, `vnoise` aus `src/mathutil.js`.
- Produces:
  - `export class TrailLine` mit `constructor(seed: number)`, `ensure(sMax: number): void` (erzeugt Abschnitte und Abtastwerte lazy bis `sMax`), `at(s: number): Sample` (linear zwischen Meterwerten), `nearest(x: number, z: number): { s, u }` (`u` seitlicher Abstand, positiv rechts in Fahrtrichtung), `sAtZ(z: number): number`, `zoneAt(s): Zone`, `features: Feature[]` (wächst mit `ensure`).
  - `Sample = { s, x, z, y, heading, width, bank, zone }`; `heading` in Radiant, 0 = bergab (-z), positiv nach rechts (+x); `bank` Querneigung in Radiant, positiv hebt die Kurvenaußenseite.
  - `Feature = { type, s0, s1, sLip?, sLand0?, sLand1?, vDesign?, height, bypass: Bypass|null, surface }` mit `type` aus `'table','double','stepdown','drop','roller','roots','rocks','deck','slab','step'`.
  - `Bypass = { side: -1|1, offset: number, s0, s1 }` (Linie verläuft von `s0` bis `s1` seitlich um `offset` Meter versetzt, mit weichem Ein- und Ausfädeln über je 8 m).
  - `export function featureDy(line: TrailLine, s: number, u: number): { dy: number, surface: string, deck: number|null }` (Höhe des Hindernisses über der Trail-Grundfläche, Bodenart, Oberkante eines Holzstegs oder `null`).

Werte je Art (Gefälle längs Trail in Prozent, Breite in m, kleinster Kurvenradius in m):

| Art | Gefälle | Breite | Radius | Hindernisse |
|---|---|---|---|---|
| flow | 9 bis 14 | 2,0 bis 2,6 | 12 | Anlieger in jeder Kurve unter 25 m Radius (Querneigung aus Tempo, höchstens 35 Grad), `roller`, kleine `table` |
| sprung | 8 bis 12 | 2,5 bis 3,0 | 25 | rot: 3 bis 6 `table` im Rhythmus; schwarz: dazu `double` und `stepdown` mit Umfahrung (Table-Linie daneben) |
| wald | 14 bis 20 | 1,2 bis 1,6 | 7 | `roots` (Wurzeln 5 bis 12 cm, schräg), `rocks`; schwarz: `step` 0,3 bis 0,5 m mit Umfahrung |
| drop | 15 bis 20 | 1,5 bis 2,0 | 15 | 2 bis 4 `drop` (rot 0,5 bis 1,0 m, schwarz 1,0 bis 2,0 m), jeder mit Umfahrung |
| holz | 8 bis 12 | 1,0 bis 1,4 | 15 | `deck` 0,3 bis 1,5 m hoch, Auf- und Abfahrt als Rampe; über 1,0 m mit Umfahrung am Boden |
| kehren | 22 bis 30 | 1,3 bis 1,8 | 4,5 | Zickzack, Richtung pendelt zwischen +70 und -70 Grad |
| platten | 15 bis 22 | 2,0 bis 3,0 | 15 | `slab` (Fels, Kanten 15 bis 30 cm, überrollbar) |
| alm | 6 bis 9 | 3,0 bis 4,0 | 30 | `roller` |

Hindernisse halten 15 m Abstand zu Abschnittsgrenzen und 10 m zueinander. Sprünge werden mit `designJump` für das Auslegungstempo `vDesign` gebaut; `vDesign` ist das Tempo, das ein Rad ohne Bremsen und Treten an der Kante hat (Schätzung aus Gefälle, Roll- und Luftwiderstand mit den Werten aus `BIKE` in `physics.js`, vom Bot in Task 9 bestätigt).

- [ ] **Step 1: Tests schreiben** (`tests/line.test.mjs`), Startwerte 1 bis 5, je `ensure(3000)`, Abtastung je 1 m:
  - `z` streng fallend; `|heading| <= 80°`; Abstand aufeinanderfolgender Punkte zwischen 0,9 und 1,1 m.
  - Gefälle, Breite und kleinster Radius (aus drei Punkten im Abstand von 2 m) liegen im Band der Tabelle für die Art von `zoneAt(s)`, mit 1 m Übergang an Abschnittsgrenzen.
  - `nearest()` für 500 Zufallspunkte mit `|u| <= 3` neben dem Trail liefert `s` auf 0,5 m und `u` auf 0,05 m genau.
  - Präfix: `ensure(1000)` danach `ensure(3000)` gibt dieselben ersten 1000 Abtastwerte wie direkt `ensure(3000)`.
- [ ] **Step 2: Tests schreiben** (`tests/features.test.mjs`), Startwerte 1 bis 20, je `ensure(3000)`:
  - Jeder `drop` über 0,5 m, jede `double`, `stepdown`, jeder `step` über 0,3 m und jedes `deck` über 1,0 m hat `bypass !== null`; jede andere Sprungart auf der Hauptlinie ist `table`.
  - Hindernisse überlappen nicht und halten die Abstände.
  - Für jeden Sprung: Wurfbahn ab `sLip` mit `vDesign` und Absprungwinkel aus dem Profil trifft zwischen `sLand0` und `sLand1` auf (`touchdown` aus `jumps.js` oder eigene Wurfbahn gegen `featureDy`).
  - `featureDy` auf der Umfahrung (`u = side * offset`) ist innerhalb von `bypass.s0..s1` höchstens 0,15 m.
- [ ] **Step 3:** `npm test` schlägt fehl.
- [ ] **Step 4:** `line.js` und `features.js` umsetzen. `nearest()` sucht per Binärsuche über `z` und prüft dann die Punkte in ±40 m Umkreis (Kehren liegen in z nah beieinander).
- [ ] **Step 5:** `npm test` grün.
- [ ] **Step 6:** Commit.

### Task 5: Gelände und Physik-Schnittstelle (`src/terrain/terrain.js`)

**Files:**
- Create: `src/terrain/terrain.js`, `tests/terrain.test.mjs`
- Modify: `src/bike/physics.js` (Tabelle `GROUND` erweitern)

**Interfaces:**
- Consumes: `TrailLine`, `featureDy` (Task 4); `fbm`, `vnoise` aus `src/mathutil.js`.
- Produces:
  - `export function makeTerrain(line: TrailLine): Terrain` mit den Feldern der Physik-Schnittstelle `ground(x,z,y)`, `normal(x,z,y,out)`, `surface(x,z)` (Eintrag aus `GROUND`), `edge(x,z)`, `colliders(z, cb, x)`, `bounds(d)` (`{ c: centerX(d), u: 120 }`), `meshEnd()` (`Infinity`), `centerX(d)`; dazu `height(x,z)` (ohne Holzstege), `trees: Tree[]` (`{ x, z, r, h }`, wächst mit `line.ensure`), `respawnAt(s): { s, x, z, heading }`.
  - `GROUND` in `physics.js`: `erde` (µ 0,95), `lose` (0,65), `wurzel` (0,55), `fels` (0,85), `holz` (0,8), `gras` (0,6), je mit `name`, `mu`, `muWet`, `crr` wie der bestehende Eintrag.

Gelände-Aufbau: Im Trail (`|u| <= width/2`) gilt Trailhöhe plus Querneigung plus `featureDy`. Bis 3 m dahinter weicher Übergang (Böschung). Außen ein Berghang, der grob nach -z fällt und dem Trail folgt, mit Rauschen. Formeln wählt der Bauende, die Tests legen die Eigenschaften fest. Holzstege: `ground(x,z,y)` liefert die Stegoberkante, wenn `y >= deck - 0.3`, sonst den Boden darunter. Bäume: im Wald dicht, sonst locker, nie näher als `width/2 + 0.8` m an Trail oder Umfahrung; Kollision Typ `baum`.

- [ ] **Step 1: Tests schreiben** (`tests/terrain.test.mjs`), Startwerte 1 bis 5, je `ensure(3000)`:
  - Auf der Mittellinie gleicht `height` der Trailhöhe plus `featureDy(s, 0).dy` auf 1 cm.
  - Längs der Mittellinie in 10-cm-Schritten: außerhalb von Hindernissen kein Höhensprung über 3 cm je Schritt.
  - Review Focus Kehren: 2000 Zufallspunkte in `kehren`-Abschnitten zwischen zwei Schenkeln: Steigung (Betrag des Gradienten) höchstens `tan(50°)`.
  - Review Focus daneben fahren: 2000 Zufallspunkte mit 3 m `< |u| <=` 25 m: Steigung höchstens `tan(45°)`; Höhe höchstens 1,5 m unter dem Mittel der vier Nachbarn im Abstand von 2 m.
  - `normal()` liefert Einheitsvektoren mit `y > 0`.
  - Kein Baum näher als `width/2 + 0.8` an Trail oder Umfahrung.
  - `surface()` auf `roots` ist `wurzel`, auf `slab` `fels`, auf `deck` `holz`, auf dem Trail sonst `erde`, außerhalb `gras`.
  - Review Focus Respawn: für `s` alle 7 m bis 3000 liegt `respawnAt(s)` auf dem Trail (`|u| < 0.3`), ohne Hindernis (`featureDy(...).dy` ungleich null oder Steg) im Umkreis von 4 m, und `s` des Ergebnisses liegt höchstens 30 m vor dem gewünschten.
  - 100.000 Aufrufe `ground()` dauern unter 300 ms.
- [ ] **Step 2:** `npm test` schlägt fehl.
- [ ] **Step 3:** `terrain.js` mit `respawnAt` umsetzen, `GROUND` erweitern.
- [ ] **Step 4:** `npm test` grün; `node tools/bike_metrics.mjs` weiter 10 von 10.
- [ ] **Step 5:** Commit.

### Task 6: Physik fehlerverzeihend (`src/bike/physics.js`)

**Files:**
- Modify: `src/bike/physics.js` (`land()`, Luftsteuerung in `sub()`), `tools/bike_metrics.mjs` (vier neue Zeilen)

**Interfaces:**
- Consumes: Physik-Schnittstelle (Task 5), unverändert.
- Produces: `BikePhysics` mit unveränderter Schnittstelle; `lastLand.clean` nach neuer Toleranz.

- [ ] **Step 1: Messzeilen schreiben** in `tools/bike_metrics.mjs`:
  - „Landung 30 Grad Nase unten auf 20 Prozent Gefälle, 8 m/s“: Ergebnis sauber (`clean === true`), kein Sturz.
  - „Landung 30 Grad Gieren zur Flugrichtung“: sauber, kein Sturz.
  - „Beide Bremsen voll aus 30 km/h auf 25 Prozent Gefälle, Gewicht Mitte“: kein Sturz.
  - „Luft ohne Eingabe, 1,2 s Flug von einer 30-Grad-Kante auf 25 Prozent Gefälle“: Nicken zur Landefläche beim Aufsetzen höchstens 15 Grad.
- [ ] **Step 2:** `node tools/bike_metrics.mjs` zeigt die neuen Zeilen als nicht erfüllt.
- [ ] **Step 3:** Umsetzen: In `land()` `clean = |dPitch| <= 35 && dYaw <= 30`; Sturzgrenzen bleiben deutlich darüber (`dYaw > 50`, `dPitch < -50`, `dPitch > 60`). In der Luft ohne Eingabe richtet sich das Nicken mit einer Zeitkonstante von rund 0,5 s zur Steigung der voraussichtlichen Landestelle aus (Wurfbahn voraus abtasten über `T.ground`). Bremsverteilung bei Taste „beide“ so, dass Zeile 3 hält.
- [ ] **Step 4:** `node tools/bike_metrics.mjs`: alle Zeilen im Zielband (bisherige 10 plus 4).
- [ ] **Step 5:** Commit.

### Task 7: Graumodell-Darstellung (`src/render/`)

**Files:**
- Create: `src/render/terrainmesh.js` (reine Netzberechnung, Node-testbar), `src/render/scene.js` (Szene, Licht, Himmel, Nebel, Streifen laden und entfernen, Bäume, Schilder, Stege), `tests/terrainmesh.test.mjs`

**Interfaces:**
- Consumes: `TrailLine`, `featureDy`, `makeTerrain` (Tasks 4 und 5); `Q` aus `src/quality.js`.
- Produces:
  - `export function buildTrailStrip(terrain, line, s0, s1, step = 0.25): { positions: Float32Array, colors: Float32Array, index: Uint32Array }` (Band über Trail und Umfahrungen, 0,25 m Raster quer und längs).
  - `export function buildTerrainChunk(terrain, z0, z1, xC, halfW, step = 1): { positions, colors, index }`.
  - `export class GreyWorld { constructor(scene, line, terrain); update(camPos: Vector3, d: number): void; dispose(): void }` (lädt Streifen von `d - 150` bis `d + 700` m in Stücken von 64 m, höchstens ein neues Stück je Bild außer direkt beim Fahrer).

Farben im Graumodell: Trail nach Bodenart (Erde graubraun, Wurzel dunkler gestreift, Fels hellgrau, Holz braun), Umfahrung etwas heller, Gelände graugrün, Bäume als Kegel mit Stamm, Holzstege als Kästen, an jedem Abschnittsanfang ein Pfosten mit Schild in der Schwierigkeitsfarbe (Blau `#2F6FD6`, Rot `#D33A2C`, Schwarz `#1A1A1A`), an jeder Gabelung zwei kleine Schilder (Farbe der harten und der leichten Linie). Licht: Halbkugellicht und Sonne von vorn (Richtung wie `SUN_DIR` in `v2-ski-basis:src/world.js`), Schatten ab Stufe Mittel; Himmel als Farbverlauf; Nebel linear 0 bis 3000 m.

- [ ] **Step 1: Tests schreiben** (`tests/terrainmesh.test.mjs`): `buildTrailStrip` und `buildTerrainChunk` für Startwert 3 und `s` 0 bis 300: keine `NaN`; jede Eckpunkthöhe gleich `terrain.height` (Stegflächen: Stegoberkante) auf 1 mm; Indizes im Bereich.
- [ ] **Step 2:** `npm test` schlägt fehl.
- [ ] **Step 3:** Umsetzen.
- [ ] **Step 4:** `npm test` grün.
- [ ] **Step 5:** Commit.

### Task 8: Spielschleife, Steuerung, Kamera (`src/game/`, `src/main.js`)

**Files:**
- Create: `src/game/input.js`, `src/game/camera.js`, `src/game/loop.js`, `src/game/hud.js`
- Modify: `src/main.js`, `index.html` (Anzeige: Tempo, Strecke, Abschnittsschild beim Eintritt)

**Interfaces:**
- Consumes: alles aus Tasks 4 bis 7; `BikePhysics`, `BRAKE_KEYS`; `DebugBike` und Debug-Anzeige aus `src/bike/debugbike.js` und `src/bike/debughud.js`.
- Produces:
  - `export function readInput(keys: Set<string>): { steer, weight, pedal, brakeF, brakeR, hop }`. Belegung nach Entwurf 5.4: A/D lenken, W/S Gewicht, Pfeil hoch treten, Pfeil runter beide Bremsen (`BRAKE_KEYS.both`), Leertaste Hop, R Respawn, C Kamera, I Debug-Anzeige. Trick-Tasten erst in Phase D.
  - `export class ChaseCam { constructor(camera, terrain); update(dt, phys, line): void; toggle(): void }`: hinter dem Fahrer 4,5 m, 1,8 m hoch, Richtung weich aus Fahrtrichtung und Trail 8 m voraus; nie unter `terrain.ground + 0.8`; Umschalten auf Fahrersicht.
  - `window.__game = { advance(sec, noRender), frame(dtReal): number, setAuto(fn), paused, phys, line, terrain, camera, scene, renderer }` (wie in v2: `advance` rechnet feste Schritte 1/120 s, rendert nur das letzte Bild; `frame` ist ein normales Bild der Schleife mit der echten Bildzeit und gibt die Zahl der gerechneten Schritte zurück).

- [ ] **Step 1:** `src/game/input.js` mit `readInput` und einem Fenster-Hörer, der bei `blur` und `visibilitychange` alle Tasten löscht.
- [ ] **Step 2:** `loop.js`: feste Schrittweite 1/120 s, aufgelaufene Zeit je Bild höchstens 0,25 s; Sturz: nach `crashed` auf `respawnAt(s - 10)`; R sofort `respawnAt(s)`.
- [ ] **Step 3:** `camera.js`, `hud.js`, `main.js` zusammensetzen; Start mit zufälligem Startwert auf `s = 5`.
- [ ] **Step 4: Prüfen im Browser** (`npm run dev`, `http://localhost:5184`): keine Konsolenfehler; `__game.advance(20)` mit einem Bot über `setAuto`, der der Linie folgt: Rad fährt, Kamera folgt, Schild erscheint beim Abschnittswechsel. Review Focus Fokus: im Browser `keydown` für `ArrowUp` auslösen, dann `window.dispatchEvent(new Event('blur'))`, danach `readInput` liefert `pedal === 0`. Lange Pause: `__game.frame(5)` gibt höchstens 30 zurück.
- [ ] **Step 5:** Standbilder per Bildschirmfoto je Art (acht Bilder) nach `docs/img/phaseA-<art>.jpg`.
- [ ] **Step 6:** Commit.

### Task 9: Trail-Bot (`tools/trail_bot.mjs`)

**Files:**
- Create: `tools/trail_bot.mjs`

**Interfaces:**
- Consumes: `TrailLine`, `makeTerrain`, `BikePhysics`.

- [ ] **Step 1:** Bot schreiben: folgt der Hauptlinie oder einer Umfahrung mit Vorausschau-Lenkung (wie der Browser-Bot in v2), Tempo nach Zielwert je Art. Stile: `vorsichtig` (alle Umfahrungen, Kehren 3 bis 4 m/s, sonst höchstens Auslegung), `hart` (keine Umfahrung, an Sprüngen und Drops weder Bremse noch Treten ab 25 m vor der Kante).
- [ ] **Step 2:** Prüfungen mit Ausgabe als Tabelle und Rückgabewert 1 bei Fehler:
  - Startwerte 1 bis 20 je 3 km `vorsichtig`: 0 Stürze.
  - `hart`: jeder Sturz hat einen Grund (`crashWhy` nicht leer); Anteil sauberer Landungen an Sprüngen mindestens 90 Prozent; Aufsetzpunkt jedes Sprungs zwischen `sLand0` und `sLand1`.
  - Review Focus Anlauf: Tempo an jeder Absprungkante im Stil `hart` innerhalb ±25 Prozent von `vDesign`.
  - Zählung je Art über alle Startwerte (mindestens 5) und Bestätigung der Abwechslungsregeln.
- [ ] **Step 3:** `node tools/trail_bot.mjs` grün. Weicht `vDesign` ab, die Schätzung in `features.js` nachstellen und Task-4-Tests erneut laufen lassen.
- [ ] **Step 4:** Commit.

### Task 10: Vorschau veröffentlichen und Abnahme vorbereiten

**Files:**
- Modify: `docs/FORTSCHRITT.md` (Stand, neuer Phasenplan A bis H ersetzt Phasen 2 bis 8, Verlauf-Eintrag), `docs/KONZEPT.md` (Hinweis oben: Grundidee ersetzt durch den Entwurf vom 2026-12-03)
- Vault: `02_Projekte/Spiele/Talsturm (Bike-Spiel).md`, `Index.md`

- [ ] **Step 1:** `npm test`, `node tools/bike_metrics.mjs`, `node tools/trail_bot.mjs`, `npm run build`: alles grün, Ausgaben in den Bericht.
- [ ] **Step 2:** Bildzeit im Browser messen (Stufen Hoch und Niedrig, Mittelwert über 120 Bilder), in `FORTSCHRITT.md` eintragen.
- [ ] **Step 3:** Docs und Vault nachführen, Commit, `git push origin neu`; Lauf grün; `https://nonuss.github.io/Talsturm/neu/` im Browser öffnen, Abschnitt fahren, keine Konsolenfehler.
- [ ] **Step 4:** Noah um die Testfahrt bitten mit den Fragen: Fährt es sich wie ein Trail (kurvig, springt, schwierige Stellen)? Wechseln die Abschnitte spürbar? Ist alles machbar? Erst nach seinem OK wird `neu` in `main` übernommen (eigener Schritt, nicht Teil dieses Plans).
