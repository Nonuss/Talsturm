# Talsturm Stufe 1 Welt Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Aus dem grauen Trail-Modell wird ein Sommerberg: Himmel, Sonne, Dunst, Fernberge, hohe Talflanken links und rechts, Wald aus echten Modellen, Boden mit gebackenen Texturen, Gras und Farn am Trail, Staub hinter dem Hinterrad; Nachladen ohne Stocken.

**Architecture:** Alles, was rechnet (Talform, Flankennetz, Streuung von Bäumen und Pflanzen, Bodenmischung, Nachlade-Reihenfolge), liegt in reinen Funktionen ohne Browser und wird in Node getestet. `src/render/scene.js` wird zum Dirigenten, der Stücke über eine Warteschlange baut und die Teile `sky.js`, `flanks.js`, `forest.js`, `groundmat.js`, `dust.js` zusammensetzt. Texturen entstehen per Blender-Skript im Hintergrund (`Blender -b`), nicht von Hand.

**Tech Stack:** Three.js 0.187 (GLTFLoader aus `three/addons`), Vite, Node `node:test`, Blender 4 (`/Applications/Blender.app/Contents/MacOS/Blender`) mit Python und numpy.

**Spec:** `docs/superpowers/specs/2026-12-03-talsturm-neu-design.md`, Teil 7.4 (dazu 5.8 und 7.3).

## Global Constraints

- Physik nur in `src/bike/physics.js`; diese Stufe ändert sie nicht. `node tools/bike_metrics.mjs` bleibt 14 von 14.
- `npm test` grün (heute 40), `node tools/trail_bot.mjs` beide Stile ohne Sturz, `npm run build` ohne Fehler.
- localStorage-Schlüssel beginnen mit `talsturm_`; Cache-Name `talsturm-vN` (Vorschau `/neu/` hat keinen eigenen Service Worker).
- Keine Gedankenstriche in sichtbarem Spieltext, keine erfundenen Fakten, Kommentare kurz auf Deutsch, jede Datei unter 40 KB.
- `ski-vorlage.nosync/` und der Tag `v2-ski-basis` werden nur gelesen; Teile werden kopiert und angepasst.
- Keine Downloads (Texturen entstehen in Blender).
- Grafikstufen Ultra bis Sparsam aus `src/quality.js` bleiben; nie unter echte Auflösung rendern; von Hand gewählte Stufe bleibt fest.
- Gipfelsturm-Erkenntnisse: Detailflächen aus demselben Gitter und knapp unter der Hauptfläche; Nebel steigt wie der Dunst der Fernberge; Muster auf mitwandernden Objekten nie an Weltkoordinaten; Instanzen mit Detailstufen; Flanken nur mit in Falllinie gestrecktem Relief.

## Review Focus

1. Modelle oder Texturen laden nicht (404, langsames Netz): Das Spiel startet trotzdem, mit einfachen Ersatzformen und einfarbigem Boden.
2. Lange Fahrt (10 km und mehr): Speicher für Stücke, Flanken, Baum-Eimer und Zellen wächst nicht ohne Grenze.
3. Stufe Sparsam oder Niedrig: kein Absturz, deutlich weniger Pflanzen und Bäume, keine Schatten.
4. Nahtstelle zwischen Gelände-Stück und Talflanke: keine Lücke und keine Stufe, auch nicht in Kehren, wo der Trail weit nach außen schwingt.
5. Bäume, Steine oder Pflanzen auf der Fahrlinie, auf Umfahrungen, Sprüngen oder Holzstegen.

---

### Task 1: Talform und Talflanken als reine Funktion

**Files:**
- Create: `src/terrain/valley.js`
- Modify: `src/terrain/terrain.js` (Funktion `hill`)
- Test: `tests/valley.test.mjs`

**Interfaces:**
- Produces: `VALLEY = { inner: 140, foot: 260, top: 2200 }` (m, Abstand von der Talachse x = 0); `valleyRise(x: number, z: number): number` (Höhe in m über der Hanghöhe, 0 für |x| ≤ 140, Flanken 400 bis 1.200 m hoch bei |x| = 2.200, Grate und Rinnen in Falllinie der Flanke, Felsrippen); `valleyBaseY(line: TrailLine, z: number): number` (Hanghöhe, gleich der Trailhöhe an z; jenseits der erzeugten Linie mit mittlerem Gefälle 0,13 fortgesetzt, ohne `line.ensure` aufzurufen).
- `terrain.height` und `terrain.sample` liefern ab Task 1 `hill + valleyRise` für Punkte mit `out ≥ 3`, gewichtet mit `smoothstep(3, 15, out)` wie das Relief.

- [ ] **Step 1: Failing tests** in `tests/valley.test.mjs`:
  - `test('Talsohle bleibt flach')`: für 1.000 Punkte mit |x| ≤ 140 gilt `valleyRise(x, z) === 0`.
  - `test('Flanken steigen auf 400 bis 1200 m')`: Mittel von `valleyRise(±2200, z)` über z in [-5000, 0] je Seite zwischen 400 und 1200; Maximum unter 1500.
  - `test('Flanken ohne Stufen')`: zweite Differenz von `valleyRise` entlang x in Schritten von 2 m bleibt unter 3 m (keine Kanten), für 50 z-Werte.
  - `test('Trail liegt immer in der Talsohle')`: 20 Startwerte je 3.000 m, für jeden Meter `Math.abs(p.x) + p.width / 2 + 8 < VALLEY.inner` (gemessen heute 92,7 m).
  - `test('Trailhöhe unverändert')`: für Seed 3 und s in [0, 400) gilt `terrain.height(p.x, p.z)` vor und nach der Änderung gleich (Wert gegen `line.at(s).y` plus `featureDy`, Toleranz 1e-9, wie heute).
- [ ] **Step 2:** `node --test tests/valley.test.mjs` → FAIL (Modul fehlt).
- [ ] **Step 3: Implementieren.** `valleyRise`: `t = smoothstep(VALLEY.inner, VALLEY.foot, |x|)` als weicher Fuß, darüber Makroform `H(z) * ((|x| - inner) / (top - inner))^1.4` mit `H` aus `fbm(z / 1800, Seite)` zwischen 450 und 1.150; Rippen und Rinnen als `1 - |2·vnoise(z / 90, |x| / 600) - 1|` (in Falllinie der Flanke gestreckt: schnell in z, langsam in x), Anteil 12 Prozent, erst ab 40 m Höhe. `hill` addiert `valleyRise(x, z) * smoothstep(3, 15, out)`.
- [ ] **Step 4:** `npm test` → alle grün (40 alte plus 5 neue).
- [ ] **Step 5: Commit** `feat: Talform mit Flanken links und rechts (valley.js)`.

### Task 2: Nachladen über eine Warteschlange, ein Teil je Bild

**Files:**
- Create: `src/render/chunkqueue.js`
- Modify: `src/render/scene.js` (`update`, `_build`)
- Test: `tests/chunkqueue.test.mjs`

**Interfaces:**
- Produces: `class ChunkQueue { constructor({ chunk: 64, back: 150, ahead: 700 }); plan(d: number): { drop: number[], build: Array<{ k: number, part: 'strip'|'land'|'forest' }> }; done(k, part); has(k, part): boolean; size: number }`. `plan` gibt höchstens einen Teil je Aufruf zurück, außer für Stücke k mit |k − kRider| ≤ 1, deren fehlende Teile alle sofort kommen. Reihenfolge: nächstes Stück zuerst, je Stück `strip`, dann `land`, dann `forest`. Stücke außerhalb [d − back, d + ahead] stehen in `drop` und werden vergessen.
- `scene.js` baut je Teil eine Gruppe und hängt sie an die Stück-Gruppe; `_drop(k)` gibt alle Teile frei.

- [ ] **Step 1: Failing tests:** `test('höchstens ein Teil je Bild außerhalb der Fahrernähe')`; `test('Fahrerstück und Nachbarn sofort vollständig')` (nach erstem `plan(0)` sind k = 0 und 1 mit allen drei Teilen in `build`); `test('Reihenfolge strip vor land vor forest')`; `test('Stücke hinter dem Fahrer werden vergessen')` (nach `plan(5000)` ist `size` ≤ (150 + 700) / 64 + 2).
- [ ] **Step 2:** `node --test tests/chunkqueue.test.mjs` → FAIL.
- [ ] **Step 3:** `ChunkQueue` implementieren; `scene.js` ruft je Bild `plan(d)` auf und baut die Teile.
- [ ] **Step 4:** `npm test` grün; im Browser `window.__game.frame(1/60)` 600-mal mit Bot: längstes Bild (performance.now um `world.update`) unter 8 ms auf Hoch (vorher rund 12 ms je Stück).
- [ ] **Step 5: Commit** `feat: Nachladen auf mehrere Bilder verteilt`.

### Task 3: Himmel, Sonne, Dunst und Fernberge

**Files:**
- Create: `src/render/sky.js` (aus `v2-ski-basis:src/world.js`: `buildSky`, `updateSun`, Gipfel `peak` mit Sommerfarben, `HAZE`)
- Modify: `src/render/scene.js` (Licht, Himmel und Nebel dort entfernen), `src/main.js` (Renderer: `toneMapping = ACESFilmicToneMapping`, `toneMappingExposure = 1.0`, `outputColorSpace = SRGBColorSpace`)
- Test: `tests/sky.test.mjs`

**Interfaces:**
- Produces: `export const SUN_DIR` (unverändert `(-0.5, 0.4, -0.77)` normiert, zieht von `scene.js` hierher; `scene.js` exportiert es weiter für alte Importe); `class Sky { constructor(scene: THREE.Scene, quality: Q); update(camPos: Vector3, riderPos: Vector3); sun: DirectionalLight; hemi: HemisphereLight; dispose() }`; `fogFor(view: number): { near: number, far: number }` mit `far = max(3000, view * 3.5)` und `near = 220`.
- Gipfel wandern mit dem Fahrer: `peaks.position.set(0, riderPos.y + 330, riderPos.z + 1200)` wie in v2. Ultra-Wolken und Felsrelief nur bei `Q.ultra` (Define `ULTRA`).
- Schattenkamera rastet an Texeln ein (`updateSun` aus v2), Schattenfläche `Q.shadowArea`.

- [ ] **Step 1: Failing test** `test('Nebel steigt wie der Dunst der Fernberge')`: `fogFor(1000).far === 3500`, `fogFor(600).far === 3000`; `test('Sky läuft ohne Browser')`: `new Sky(new THREE.Scene(), Q)` erzeugt Himmel, Sonne und mindestens 16 Gipfel-Netze, `update` setzt `peaks.position.z` auf `riderPos.z + 1200`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** `sky.js` aus v2 übertragen, Winterteile (Sterne, Mond, Stimmungen der Rennserie) weglassen.
- [ ] **Step 4:** `npm test` grün; Standbild im Browser (Canvas-Export über `__game.shot()`) Blick talwärts: Himmel mit Sonnenhof, Fernberge im Dunst, kein weißer Geländerand am Sichtende.
- [ ] **Step 5: Commit** `feat: Himmel, Sonne, Dunst und Fernberge aus der Sommerfassung`.

### Task 4: Talflanken als mitwanderndes Netz

**Files:**
- Create: `src/render/flanks.js`
- Modify: `src/render/scene.js`
- Test: `tests/flanks.test.mjs`

**Interfaces:**
- Consumes: `valleyRise`, `valleyBaseY`, `VALLEY` (Task 1).
- Produces: `buildFlankStrip(line, z0: number, z1: number, side: -1|1, q: { flankStep: number }): { positions: Float32Array, colors: Float32Array, index: Uint32Array }` (reine Funktion): x läuft von `side * xStart(z)` bis `side * VALLEY.top`, wobei `xStart(z) = max(VALLEY.inner, side * trailX(z) + 160)` mit `trailX(z) = line.at(line.sAtZ(z)).x` (10 m innerhalb des Gelände-Stücks, das mindestens 170 m um den Trail reicht); bis `side * trailX(z) + 190` wird die Flanke um 0,5 m abgesenkt (weich auslaufend), damit das Gelände-Stück dort sicher oben liegt und keine Lücke entsteht (Gipfelsturm-Erkenntnis: Zusatzfläche knapp darunter); Spaltenabstand wächst mit dem Abstand (`flankStep` am Fuß, bis 40 m oben); Farbe nach Höhe und Neigung wie die v2-Gipfel (Wald unten bis rund 25 Prozent der Höhe, Almen auf flachen Stellen, Fels mit Schichtung in steilen Stellen, Geröll oben), gemischt mit `HAZE` nach Abstand. `class Flanks { constructor(scene, line, q); update(riderZ: number); dispose() }` hält Streifen je 256 m z von 300 m hinter bis 2.000 m vor dem Fahrer, baut höchstens einen Streifen je Bild.
- `Q` bekommt `flankStep`: ultra 6, high 8, mid 10, low 14, minimal 18.

- [ ] **Step 1: Failing tests:** `test('Flanke schließt ohne Lücke an das Gelände an')`: für Seed 3 und 9, z in Schritten von 8 m über 1.500 m: die innerste Spalte liegt innerhalb des Gelände-Stücks (`|x - trailX| ≤ 170`), jede Flankenhöhe ist höchstens 5 cm über `terrain.height(x, z)`, zwischen `xStart` und `xStart + 40` höchstens 0,55 m darunter, ab `trailX + 190` auf 5 cm gleich; `test('Flankennetz ist endlich und zeigt nach oben')` (alle Werte endlich, Normale der Dreiecke im Mittel mit y > 0); `test('Flanke wird talwärts dünner')` (Spaltenzahl je Streifen bei `flankStep` 18 kleiner als bei 6).
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Umsetzen; Material `MeshLambertMaterial({ vertexColors: true })` mit Nebel; Streifen werfen keine Schatten, empfangen keine.
- [ ] **Step 4:** `npm test` grün; Standbilder aus der Verfolgerkamera in Wald, Alm und Kehren: links und rechts stehen Bergflanken mit Wald, Almen und Fels; keine Lücke zwischen Gelände und Flanke.
- [ ] **Step 5: Commit** `feat: Talflanken links und rechts des Trails`.

### Task 5: Modelle laden, Wald und Steine statt Kegeln

**Files:**
- Create: `tools/blender_trees.py`, `public/models/trees.glb` (zwei Buchen, ohne Grundkörper aus dem Netz, Eckpunktfarben wie `models.glb`, je unter 4.000 Dreiecke)
- Create: `src/render/models.js` (Laden von `models.glb` und `trail.glb`, `summerize` aus `v2-ski-basis:src/world.js`), `src/render/ultratrees.js` (Kopie aus `ski-vorlage.nosync/src/ultratrees.js` ohne Schneepolster), `src/render/forest.js`, `src/terrain/scatter.js`
- Modify: `src/render/scene.js` (Kegel ersetzen), `src/main.js` (vor dem Start `await loadModels()`), `src/terrain/terrain.js` (`prune(zBehind)`)
- Test: `tests/scatter.test.mjs`

**Interfaces:**
- Produces: `loadModels(base = import.meta.env.BASE_URL): Promise<Record<string, BufferGeometry> | null>` (bei Fehler `null`, Konsole meldet einmal den Grund); `scatter(terrain, line, s0, s1, q): { trees: Item[], rocks: Item[], plants: Item[] }` mit `Item = { x, z, y, rot, scale, v }` (v = Modellvariante 0 bis 2), reine Funktion, deterministisch je Startwert; `class Forest { constructor(models|null, q); build(items): THREE.Group; update(camPos) }` (Ultra: Detailstufen nach `LOD_R1 = 110`, `LOD_R2 = 380` wie Gipfelsturm; Pflanzen nur bis `q.plants` m sichtbar); ohne Modelle baut `Forest` die heutigen Kegel und Kästen; `terrain.prune(zBehind)` löscht Bäume, Eimer und Zellen hinter zBehind.
- Bäume: TreeA bis C (Fichten) im Wald, Buchen (`BeechA`, `BeechB` aus `trees.glb`) gemischt in Flow-, Sprung- und Alm-Abschnitten (Anteil rund 40 Prozent dort), auf Almen einzeln; Steine RockA bis F am Trailrand in Platten-Abschnitten und im Wald; Pflanzen: GrassTuft, GrassTuftF, Fern, Stump nach Abschnittsart, dicht am Rand des Fahrbereichs (ab 0,3 m außerhalb).
- `Q` bekommt `plants` (Sichtweite in m): ultra 60, high 45, mid 35, low 25, minimal 0.

- [ ] **Step 1: Failing tests:** `test('nichts im Fahrbereich')`: für 20 Startwerte je 1.000 m hat kein Baum `trailDist < 0.8`, kein Stein und keine Pflanze `trailDist < 0.3`, und kein Gegenstand liegt innerhalb von 2 m einer Hindernis-Strecke `[f.s0, f.s1]` quer innerhalb der Umfahrung; `test('gleich bei gleichem Startwert')`; `test('Sparsam streut weniger')` (Pflanzen bei `plants: 0` gleich 0, Bäume nach `q.trees` ausgedünnt); `test('Speicher wächst nicht')`: nach `treesNear` über 10.000 m mit `prune(z + 200)` je 500 m bleibt `terrain.trees.length` unter 4.000.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Buchen per `/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P tools/blender_trees.py -- public/models/trees.glb` bauen (Stamm mit Wurzelanlauf, sich teilende Äste, Laubballen aus verformten Kugeln mit Farbabstufung innen dunkel, außen sonnig), Standbild aus Blender ansehen. Dann umsetzen. `colliders` nutzt weiter die Baumliste aus `terrain.js` (Positionen dort bleiben die Quelle; `scatter` übernimmt sie und ergänzt Steine und Pflanzen).
- [ ] **Step 4:** `npm test` grün; Browser: Spiel startet auch, wenn `models.glb` im Netzwerk-Tab blockiert wird (Ersatzformen, keine Konsolenfehler außer der einen Meldung); Standbilder Wald und Alm.
- [ ] **Step 5: Commit** `feat: Wald, Steine und Pflanzen aus Modellen, Speicher begrenzt`.

### Task 6: Bodentexturen aus Blender und Bodenmaterial

**Files:**
- Create: `tools/blender_textures.py`, `public/textures/{erde,wald,gras,fels,holz}_{col,nrm}.jpg`, `src/render/groundmat.js`
- Modify: `src/render/terrainmesh.js` (zusätzlich `mix: Float32Array`, vier Gewichte je Punkt), `src/render/scene.js` (Material für Streifen, Gelände, Stege)
- Test: `tests/terrainmesh.test.mjs` (erweitern)

**Interfaces:**
- Blender-Aufruf: `/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P tools/blender_textures.py -- public/textures`. Je Boden ein prozedurales Material (Erde: Rauschen und Voronoi für Kiesel und Krümel; Waldboden: Nadeln und Laub über Erde; Gras: dichte Halmstruktur in zwei Grüntönen; Fels: geschichteter Kalk mit Rissen; Holz: Bretter mit Maserung), gebacken als Farbe und Höhe 1024 mal 1024 (Cycles, 16 Samples), mit numpy nahtlos gemacht (Überblenden mit der um eine halbe Kachel verschobenen Fassung) und die Normalenkarte aus der Höhe gerechnet. JPEG Qualität 88; alle zehn Dateien zusammen unter 3 MB.
- `buildTrailStrip` und `buildTerrainChunk` liefern `mix` mit Gewichten `[erde, wald, gras, fels]` (Summe 1): Fahrlinie Erde, Wurzeln Erde mit Waldanteil 0,6, Fels Fels, Böschung zu Gras; Gelände im Wald (Abschnittsart `wald`, `kehren`) Waldboden, sonst Gras, auf steilen Stellen (Normale y < 0,8) Fels. Farben bleiben als Tönung (Helligkeit, Abfahrspuren).
- `makeGroundMaterial(textures|null, q): THREE.MeshStandardMaterial` mit `onBeforeCompile`: vier Texturen nach Welt-xz gekachelt (Kachel 2,5 m Erde, 3 m Wald, 2 m Gras, 4 m Fels), zweite Kachelgröße mal 3,7 eingemischt gegen sichtbare Wiederholung, Normalen gemischt nach Gewicht; ohne Texturen einfarbig nach Vertex-Farbe. Holzstege bekommen `holz`.

- [ ] **Step 1: Failing tests:** `test('Bodengewichte summieren zu 1')` für Streifen und Gelände; `test('Fahrlinie ist Erde, Böschungsrand ist Gras')` (Mitte `mix[0] > 0.8`, äußerste Spalte `mix[2] > 0.8`); `test('Platten-Abschnitt zeigt Fels')` (Seed mit Platten-Abschnitt, Mitte `mix[3] > 0.5`).
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Gewichte in `terrainmesh.js`, Blender-Skript ausführen, Material bauen.
- [ ] **Step 4:** `npm test` grün; `ls -l public/textures` unter 3 MB; Standbilder Trail nah (Kamera 1,5 m hoch): Erde mit Krümeln, Gras am Rand, keine sichtbare Kachel-Wiederholung auf 30 m.
- [ ] **Step 5: Commit** `feat: Bodentexturen aus Blender, Bodenmaterial mit Mischung`.

### Task 7: Staub im Gegenlicht

**Files:**
- Create: `src/render/dust.js` (aus `v2-ski-basis:src/particles.js`, nur Staub und Erdbrocken)
- Modify: `src/main.js` (je Bild aus der Physik füttern)
- Test: `tests/dust.test.mjs`

**Interfaces:**
- Consumes: `phys.w[1].contact`, Tempo, Schlupf (`phys.w[1].lock`, Querrutschen `phys.drift` falls vorhanden, sonst aus Geschwindigkeit und Rahmenrichtung), `terrain.surface(x, z)` (Staub nur bei `GROUND` mit `name` Erde fest oder Erde lose).
- Produces: `dustRate(speed: number, slip: number, surfaceName: string, q): number` (Teilchen je Sekunde, reine Funktion: 0 auf Fels, Holz, Gras; steigt mit Tempo ab 4 m/s und stark mit Rutschen; mal 0 bei `q.dust === false`); `class Dust { constructor(scene, q); emit(pos, vel, rate, dt); update(dt, camPos) }`, Glanz im Gegenlicht über `SUN_DIR`.

- [ ] **Step 1: Failing tests:** `dustRate` 0 auf Fels und bei Stillstand; Bremsrutschen auf Erde lose bei 8 m/s mehr als dreimal so viel wie Rollen; 0 bei `dust: false`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Umsetzen.
- [ ] **Step 4:** `npm test` grün; Standbild Anbremsen vor einer Kurve mit der Sonne vor der Kamera: Staubfahne leuchtet.
- [ ] **Step 5: Commit** `feat: Staub hinter dem Hinterrad, leuchtet im Gegenlicht`.

### Task 8: Gesamtprüfung, Bildzeit, Veröffentlichung

**Files:**
- Modify: `docs/FORTSCHRITT.md`, `CLAUDE.md` (Befehle), Vault-Notiz `02_Projekte/Spiele/Talsturm (Bike-Spiel).md`, `Index.md`
- Create: `docs/img/stufe1-*.jpg` (Standbilder je Abschnittsart, Blick auf die Flanken, Staub)

- [ ] **Step 1:** `npm test`, `node tools/bike_metrics.mjs` (14 von 14), `node tools/trail_bot.mjs` (beide Stile ohne Sturz), `npm run build` ohne Fehler; Ausgaben festhalten.
- [ ] **Step 2:** Bildzeit je Stufe (`?q=ultra|high|mid|low|minimal`): 600 Bilder mit Bot über `__game.frame`, CPU-Zeit je Bild mit `gl.finish`, Mittel und längstes Bild in eine Tabelle in `FORTSCHRITT.md`.
- [ ] **Step 3:** Standbilder per `__game.shot()` je Abschnittsart, dazu Blick zur Seite auf die Flanken und die Staubfahne; ansehen und offensichtliche Mängel beheben (eigener Commit je Mangel).
- [ ] **Step 4:** Push auf `neu`, dann `gh workflow run "Deploy to GitHub Pages" --ref main`; Vorschau `/neu/` ohne Konsolenfehler fahren.
- [ ] **Step 5:** `FORTSCHRITT.md` (Stand, Verlauf, Offen), Vault-Notiz und `Index.md` nachführen; Commit `docs: Stufe 1 Welt fertig`; Bericht an Noah in drei bis fünf Sätzen mit Standbildern.
