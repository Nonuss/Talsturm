# Talsturm: Fortschritt und Phasenplan

Bergab-Mountainbike-Spiel auf der Technik von Gipfelsturm (Three.js 0.187, Vite). Konzept, Bestandsaufnahme, Physikmodell und Design-System stehen in `KONZEPT.md`. Neueste Einträge stehen oben.

## Stand

| Punkt | Wert |
|---|---|
| Aktuelle Phase | Ausbau zum spielbaren Spiel (Noahs Auftrag vom 7.12.2026), Reihenfolge Welt, Fahrer, Tricks, Trails. **Stufe 1 Welt fertig** (8.12.), **Stufe 2 Fahrer und Rad fertig** (8.12.), **Stufe 3 Tricks fertig** (8.12.2026, Plan `docs/superpowers/plans/2026-12-08-talsturm-stufe3-tricks.md`): 360 und mehr, Backflip, Frontflip, Whip, vier Posen, Manual, Nose Manual, Bunny Hop mit Vorspannen, Punkte mit Kombi, dazu große Tables (1,4 bis 1,8 m) in steilen Sprunglinien. Vorschau `https://nonuss.github.io/Talsturm/neu/`. Seit 8.12. neuer Auftrag: Fahrgefühl wie Descenders (nur das Prinzip, eigener Look). Reihenfolge: 1. Physik und Lenkung (**fertig** 8.12., Entwurf `docs/superpowers/specs/2026-12-08-talsturm-handling-design.md`), 2. Menü mit Endlos und Rennen plus das Rennen „Grathang“ (**fertig** 8.12., Entwurf `docs/superpowers/specs/2026-12-08-talsturm-rennen-design.md`), 3. Sprunglinien ausbauen (Serien aus vier bis sechs großen Sprüngen, Anlieger dazwischen), als Gabelungen im Endlos-Trail (Etappe 2, **fertig** 8.12.), davor Etappe 1 Fahrspaß nach Noahs Testfahrt (**fertig** 8.12.: verzeihende Stürze, neue Tasten, leichtere Kehren mit Lenkhilfe, Steine mit Kollision, Manual-Haltung und Trick-Zoom), 4. realistischer Fahrer und Rad. `neu` kommt erst nach Noahs OK nach `main`. |
| Letzter Prüflauf | 25.12.2026 (Ton bei Musik, v49): `npm test` 313 von 314 (nur der Zeittest `ground()` unter Last, einzeln grün), Bau ohne Fehler; Physik und Strecke unverändert. Davor 25.12.2026 (Kuhglocken, v48): `npm test` 313 von 314 (nur der Zeittest `ground()` unter Last, einzeln grün), Bau ohne Fehler; Physik und Strecke unverändert. Davor 24.12.2026 (Feinschliff, v47): `npm test` 312 von 313 (nur der Zeittest `ground()` unter Last, einzeln grün), Bau ohne Fehler; Bots nicht neu, Physik und Strecke unverändert. Davor 24.12.2026 (Rennserie, v46): `npm test` 312 von 313 (nur der Zeittest `ground()` unter Last, einzeln grün), Bau ohne Fehler; Bots nicht neu, Physik und Strecke unverändert. Davor 24.12.2026 (Winter, v45): `npm test` 307 von 308 (nur der Zeittest `ground()` unter Last, einzeln grün), `bike_metrics` 14 von 14, Bau ohne Fehler; Bots nicht neu, Physik und Strecke unverändert. Davor 24.12.2026 (Tiere, Himmel, Fichten, Naturklang, v44): `npm test` 304 von 305 (nur der Zeittest `ground()` unter Last, einzeln 208 ms und grün), Bau ohne Fehler; Bots nicht neu, Physik und Strecke unverändert. Davor 24.12.2026 (Aufgaben, Helme, Trikots, v43): `npm test` 301 von 302 (nur der Zeittest `ground()` unter Last), Bau ohne Fehler; Bots nicht neu, Physik und Strecke unverändert. Davor 24.12.2026 (Wiederholung, v42): `npm test` 296 von 297 (nur der Zeittest `ground()` unter Last), Bau ohne Fehler; Bots nicht neu, Physik und Strecke unverändert. Davor 24.12.2026 (Slopestyle, v41): `npm test` 291 von 292 (nur der Zeittest `ground()` unter Last), Slopestyle-Bot und Grathang-Bot grün, Bau ohne Fehler. Davor 24.12.2026 (Wheelie im Sprung und Titellied, v38): `npm test` 275 von 276 (nur der Zeittest `ground()` unter Last, einzeln grün), `bike_metrics` 14 von 14, `park_check`, `park_bot` und beide Bots grün und unverändert (Grathang hart 4:05,17, vorsichtig 4:14,37), Bau ohne Fehler. Davor 24.12.2026 (letzte zwei Lieder, v37): `npm test` 274 von 274, Bau ohne Fehler; Bots nicht neu, Physik und Strecke unverändert. Davor 23.12.2026 (vier Lieder, v36): `npm test` 273 von 274 (nur der Zeittest `ground()` unter Last, einzeln grün), Bau ohne Fehler; Bots nicht neu, Physik und Strecke unverändert. Davor 23.12.2026 (Wheelie, v35): `npm test` alle bis auf den Zeittest `ground()` unter Last, `bike_metrics` 14 von 14, `park_check`, `park_bot` und beide Bots grün und unverändert (Grathang hart 4:05,17, vorsichtig 4:14,37), Bau ohne Fehler. Davor 23.12.2026 (Dämpfer, v34): `npm test` 267 von 268 (nur der Zeittest `ground()` unter Last, einzeln grün), `bike_metrics` 14 von 14, Bau ohne Fehler; Bots nicht neu, Physik und Strecke unverändert. Davor 23.12.2026 (drei Lieder, v33): `npm test` 258 von 259 (nur der Zeittest `ground()` unter Last, einzeln grün), Bau ohne Fehler; Bots nicht neu, Physik und Strecke unverändert. Davor 23.12.2026 (Controller, v32): `npm test` 258 von 259 (nur der Zeittest `ground()` unter Last, einzeln grün), `bike_metrics` 14 von 14, `park_check`, `park_bot` und beide Bots grün und unverändert (Grathang hart 4:05,17, vorsichtig 4:14,37), Bau ohne Fehler. Davor 23.12.2026 (Goldzeiten und Musik, v31): `npm test` 245 von 246 (nur der Zeittest `ground()` unter Last), `bike_metrics` 14 von 14, `park_check`, `park_bot` und beide Bots grün und unverändert, Bau ohne Fehler. Davor 23.12.2026 (Karte, Gondelstationen, Buchen, v30): `npm test` 241 von 242 (nur der Zeittest `ground()` unter Last, einzeln 209 ms und grün), `bike_metrics` 14 von 14, `park_check`, `park_bot` und beide Bots grün und unverändert (Grathang hart 4:05,17, vorsichtig 4:14,37), Bau ohne Fehler. Davor 22.12.2026 (Musik, Räder, Ego-Sicht, v29): `npm test` 230 von 231 (nur der Zeittest `ground()` unter Last, einzeln grün), `bike_metrics` 14 von 14, `park_check`, `park_bot` und beide Bots grün und unverändert, Bau ohne Fehler. Davor 22.12.2026 (Radladen, Figuren, Ton, v28): `npm test` 226 von 227 (nur der Zeittest `ground()` unter Last, einzeln grün), `bike_metrics` 14 von 14, `park_check`, `park_bot` und beide Bots grün und mit dem Startrad unverändert, Bau ohne Fehler. Davor 22.12.2026 (Wiese, Strecke und Licht, v27): `npm test` 215 von 216 (nur der Zeittest `ground()` unter Last, einzeln 206 ms und grün), `bike_metrics` 14 von 14, `park_check`, `park_bot` und beide Bots grün und unverändert, Bau ohne Fehler. Davor 21.12.2026 (Leben am Berg, v26): `npm test` 209 von 210 (nur der Zeittest `ground()` unter Last, einzeln 208 ms und grün), `bike_metrics` 14 von 14, `park_check`, `park_bot` und beide Bots grün, Bau ohne Fehler. Davor 21.12.2026 (Berg und Downhill, v25): `npm test` 201 von 202 (nur der Zeittest `ground()` unter Last), `bike_metrics` 14 von 14, `park_check`, `park_bot` und beide Bots grün, Bau ohne Fehler. Davor 17.12.2026 (Scirotrail, v23): `npm test` 201 von 202 (nur der Zeittest `ground()` unter fremder Last, einzeln 207 ms und grün), `bike_metrics` 14 von 14, `park_check` und `park_bot` grün (alle zehn Trailstücke ohne Sturz), beide Bots grün und unverändert, Bau ohne Fehler. Davor 17.12.2026 (Ego-Standard und Ultra, v22): `npm test` 201 von 202 (nur der Zeittest `ground()` unter fremder Last), `bike_metrics` 14 von 14, beide Bots grün und unverändert, Bau ohne Fehler. Davor 17.12.2026 (Stürze, Ego-Sicht, Dörfer, v21): `npm test` 201 von 202 (nur der Zeittest `ground()` unter fremder Last), `bike_metrics` 14 von 14, beide Bots grün und unverändert, Bau ohne Fehler. Davor 16.12.2026 (neuer Helm, v20): `npm test` 197 von 198 (nur der Zeittest `ground()` unter fremder Last, iCloud-Abgleich lief), `bike_metrics` 14 von 14, beide Bots grün und unverändert, Bau ohne Fehler. Davor 16.12.2026 (Fahrer mit Stoff, v19): `npm test` 197 von 198 (nur der Zeittest `ground()` unter Last), `bike_metrics` 14 von 14, beide Bots grün und unverändert, Bau ohne Fehler. Davor 15.12.2026 (Grafikstufen, Blumenwiese, Almen, v18): `npm test` 197 von 198 (nur der Zeittest `ground()` unter fremder Last; im direkten Vergleich gleich schnell wie v17, rund 80 ms), `bike_metrics` 14 von 14, beide Bots grün (Endlos alle 19 Prüfungen, hart 267 von 267 Landungen sauber, 42 Gabeln; Grathang unverändert 4:05,02 und 4:14,35), Bau ohne Fehler. Davor 15.12.2026 (Flüsse, Welten, Hochpfade, v17): `npm test` 187 von 188 (nur der Zeittest `ground()` unter fremder Last), `bike_metrics` 14 von 14, beide Bots grün (Endlos alle 19 Prüfungen, hart 267 von 267 Landungen sauber, 11 von 11 Hochpfaden, 42 Gabeln; Grathang unverändert 4:05,02 und 4:14,35), Bau ohne Fehler. Davor 14.12.2026 (Canyons, Fahrer, ruhigere Luftdrehung, v16): `npm test` 180 von 181 (nur der Zeittest `ground()` unter 300 ms schlägt fehl, weil eine andere Sitzung parallel Videos rechnete, Last bis 164; der alte Stand fällt unter derselben Last genauso durch, 910 bis 940 ms), `bike_metrics` 14 von 14, beide Bots grün (Endlos alle 18 Prüfungen, vorsichtig 0 Stürze, hart 249 von 249 Landungen sauber und im Fenster, Anlauf 301 von 301, 40 Gabeln; Grathang hart 4:05,02, vorsichtig 4:14,35, unverändert), Bau ohne Fehler. Davor 10.12.2026 (natürliche Bewegungen und Rotfels, v15): `npm test` 181 von 181, `bike_metrics` 14 von 14, beide Bots grün (Endlos alle 18 Prüfungen, vorsichtig 0 Stürze, hart 251 von 251 Landungen sauber und im Fenster, Anlauf 302 von 302, 40 Gabeln; Grathang hart 4:05,02, vorsichtig 4:14,30), Bau ohne Fehler. Davor 9.12.2026 (Fahrgefühl, Mega-Linien, Spezialtricks, Ego-Sicht, v14): `npm test` 180 von 180, `bike_metrics` 14 von 14, beide Bots grün nach Etappe B (Endlos alle 18 Prüfungen, vorsichtig 0 Stürze, hart 267 von 268 Landungen sauber, Anlauf 307 von 307, 48 Gabeln; Grathang hart 4:04,79, vorsichtig 4:13,69, Medaillen bleiben), danach Physik und Strecke unverändert, Bau ohne Fehler. Davor 9.12.2026 (Spielgefühl schneller und steiler, v13): `npm test` 171 von 171, `bike_metrics` 14 von 14, beide Bots grün (Endlos alle 18 Prüfungen, 213 von 213 Landungen sauber; Grathang hart 4:02,03, vorsichtig 4:09,66), Bau ohne Fehler. Davor 9.12.2026 (Landungen, Welten, Pumpen, Ton): `npm test` 171 von 171, `bike_metrics` 14 von 14, beide Bots grün (Endlos alle 17 Prüfungen, 331 von 332 Landungen sauber; Grathang hart 4:20,07, vorsichtig 4:29,77), Bau ohne Fehler. Davor 9.12.2026 (Welt je Start, Lenker, Landung, Anlieger): alles grün, Zahlen im Verlauf. Davor 8.12.2026 (Gabelungen, Etappe 2): `npm test` 164 von 164 (neu `tests/branch.test.mjs`); `node tools/bike_metrics.mjs` 14 von 14; `node tools/trail_bot.mjs` alle 17 Prüfungen grün (0 Stürze, 274 von 274 Landungen sauber und im Fenster, Anlauf 306 von 306, 82 Gabeln auf 60 km, hart fährt alle 62 Sprunglinien, vorsichtig alle 20 Wellenwege); `COURSE=grathang node tools/trail_bot.mjs` grün und unverändert (Zielzeit hart 4:19,96, vorsichtig 4:31,02); `npm run build` ohne Fehler. Davor 8.12. (Fahrspaß, Etappe 1): `npm test` 154 von 154; `node tools/bike_metrics.mjs` 14 von 14 (Stoppie statt Überschlag); `node tools/trail_bot.mjs` alle Prüfungen grün (0 Stürze, 245 von 245 Landungen sauber, Anlauf 317 von 317); `COURSE=grathang node tools/trail_bot.mjs` grün (0 Stürze, 11 von 11, Zielzeit hart 4:19,96, vorsichtig 4:31,02); `npm run build` ohne Fehler. Davor 8.12. (Menü und Rennen): `npm test` 137 von 137; `node tools/bike_metrics.mjs` 14 von 14; `node tools/trail_bot.mjs` alle Prüfungen grün (vorsichtig und hart 0 Stürze, hart 246 von 246 Landungen sauber und im Landefenster, Anlauf 317 von 317, unverändert); `COURSE=grathang node tools/trail_bot.mjs` alle Prüfungen grün (0 Stürze, 11 von 11 Landungen sauber, Zielzeit hart 4:20,26, vorsichtig 4:31,21); `npm run build` ohne Fehler. Bildzeit siehe Verlauf. |
| Offene Fehler | keine der Stufe „kaputt“; Beobachtungen siehe Offen |
| Cache | `main`: `talsturm-v2` (online seit 3.12.2026); `neu`: `talsturm-v49` (24.12.2026) |
| Lokal | `npm run dev`, dann `http://localhost:5184` (auf Zweig `neu` Titelmenü mit Endlos, Rennen und Scirotrail, `?mode=endlos`, `?mode=rennen` und `?mode=park` überspringen das Menü, `?q=` nimmt ultra, high, mid, low oder minimal; der Knopf „Steuerung“ unten links zeigt die Tasten oder, wenn zuletzt ein Controller benutzt wurde, dessen Belegung, I blendet die Messwerte ein, C wechselt die Kamera, R setzt neu auf, `?seed=` und `?q=` in der Adresse) |
| Entwicklung | 3.12.2026 bis spätestens 11.2.2027 (höchstens zehn Wochen, Noahs Vorgabe) |
| Veröffentlichung | im Frühjahr 2027, genauer Tag offen (Noah entscheidet) |
| Vorlage | `ski-vorlage.nosync/` = Gipfelsturm v60 (Commit 279b96f), nur lesen, nie ändern, nichts ins Ski-Repository pushen |
| Code | `spiel.nosync/` mit eigenem Git, Repository `Nonuss/Talsturm` (öffentlich). Zweig `main` online unter `https://nonuss.github.io/Talsturm/`, Zweig `neu` (Neuaufbau) als Vorschau unter `https://nonuss.github.io/Talsturm/neu/`; jeder Push auf einen der beiden baut beide (GitHub Actions, `tools/pages_build.sh`) |

## Entscheidungen (2026-12-02, Planungschat)

| Frage | Entscheidung |
|---|---|
| Name | Talsturm |
| Kern | Ein endloser Sommerberg wie bei Gipfelsturm, der Natur-Trail und Bikepark-Abschnitte mischt, realistisch wie echtes Biken und immer abwechselnd. Dazu Downhill-Rennen mit Rennserie. Kein Heli-Modus. |
| Linien | Keine eigene Spielidee, sondern wie auf echten Trails: an Drops, Steinfeldern und großen Sprüngen gibt es oft eine Umfahrung. |
| Physik | Eigenes Modell (zwei Radkontakte, Federung, Reibkreis, Lenken über Schräglage), keine Physik-Bibliothek |
| Handy | Joystick links (lenken, Gewicht), rechts Treten, Bremse V und H, Hop; Auto-Treten als Einstellung |
| Repository | Neues öffentliches Repository, Kopie ohne Ski-Historie, Ordner `spiel.nosync`. Noah legt das Repository selbst an (`gh repo create`), weil das Anlegen öffentlicher Repositories bei Gipfelsturm von der Sicherheitsprüfung blockiert wurde. |
| Später, offen | Dual Slalom, Enduro, dauerhafte Bremswellen, Willkommens-Trikot für Gipfelsturm-Spieler |

## Regeln für jeden Bauchat

- Zuerst diese Datei und den Abschnitt der aktuellen Phase lesen, dazu `KONZEPT.md`.
- Gipfelsturm nie verändern. Teile werden aus `ski-vorlage.nosync/` nach `spiel.nosync/` kopiert und dort angepasst.
- Beide Spiele liegen auf `nonuss.github.io`, also auf demselben Ursprung: jeder `localStorage`-Schlüssel beginnt mit `talsturm_`, der Cache-Name lautet `talsturm-vN`, der Service Worker gilt nur für `/talsturm/`.
- Keine Gedankenstriche in Texten, die im Spiel sichtbar werden. Keine erfundenen Fakten.
- Nach jedem größeren Schritt committen. Nicht in zwei Sitzungen zugleich im selben Ordner arbeiten.
- Prüfen statt annehmen: Bot in Node, Standbilder per Canvas-Export (im ausgeblendeten Browserfenster laufen keine Animationsbilder), Bildzeit auf allen Grafikstufen.
- Erkenntnisse aus Gipfelsturm gelten weiter (Vault-Notiz „Gipfelsturm (Three.js-Skispiel)“, Abschnitt Erkenntnisse), vor allem: Detailschichten aus demselben Gitter wie der Boden und knapp darunter, Spuren als Band, Gelände-Stufen mit flächigem Krümmungs-Scan suchen, von Hand gewählte Grafikstufe bleibt fest, nie unter echte Auflösung rendern.
- Am Ende jeder Phase: Eintrag oben unter Verlauf, Version im Cache-Namen hochzählen, Vault-Notiz „Talsturm (Bike-Spiel)“ nachführen.

## Phasen

Zeitangaben sind Richtwerte innerhalb der zehn Wochen.

### Phase 0: Grundlage (3. bis 4.12.)

- **Ziel:** Lauffähige Kopie mit eigenem Namen, ohne Heli und Ski-Sonderteile, online.
- **Dateien:** `spiel.nosync/` als Kopie von `ski-vorlage.nosync/` ohne `.git`; `index.html`, `public/sw.js` (`talsturm-v1`), `public/manifest.webmanifest`, `vite.config.js` (Muster `talsturm-v`), `package.json` (Name `talsturm`), alle `localStorage`-Schlüssel auf `talsturm_`; Heli-Dateien, `avalanche.js` und Heli-Tools entfernt, Menü ohne Heli-Feld; `CLAUDE.md` im Repository nach Vault-Vorlage; `docs/` mit dieser Datei und `KONZEPT.md` (im Projektordner bleibt je ein Hinweis auf den neuen Ort).
- **Abnahme:** `npm run build` ohne Fehler; Spiel startet lokal im Freeride und im Rennen; kein Verweis auf Heli mehr erreichbar; keine Schlüssel mit `gipfelsturm_` (Prüfung per `grep`); Noah hat `Nonuss/talsturm` angelegt, Push auf `main` baut die Seite.
- **Prüfung:** Build, `grep -r gipfelsturm_ src` leer, Standbild Menü und Fahrt, `node tools/race_validate.mjs` läuft noch mit der Ski-Physik als Rauchtest.

### Phase 1: Rad-Prototyp (5. bis 13.12.), größtes Risiko

- **Ziel:** Ein Rad aus Grundkörpern fährt sich gut auf dem bestehenden Gelände (Schnee-Optik bleibt), Boden überall „Erde fest“.
- **Dateien:** `src/bike/physics.js` (Modell aus `KONZEPT.md` Abschnitt 3, Bausteine 1 bis 9 und 11, 240-Hz-Teilschritte), `src/bike/debugbike.js` (Rahmen, Gabel, zwei Räder aus Grundkörpern, Federweg sichtbar, Fahrer als Kapsel), Debug-Anzeige (Reibkreis je Rad, Radlasten, Federweg, Schräglage, Sturzgrund in Klartext), Tasten nach `KONZEPT.md`, Umschalter Ski/Rad in `main.js` nur während der Entwicklung; `tools/bike_metrics.mjs`, `tools/bike_bot.mjs`.
- **Abnahme:** alle Zielbänder aus der Tabelle „Woran man gutes Fahrgefühl misst“ in `KONZEPT.md` erreicht oder mit Begründung angepasst; Bot fährt die vier Rennpisten vorsichtig ohne Sturz; 10.000 Zufallsstarts ohne NaN und ohne Durchfallen; Noah fährt drei Minuten und sagt, dass es sich gut anfühlt (das ist die eigentliche Abnahme).
- **Prüfung:** `node tools/bike_metrics.mjs` gibt eine Tabelle Ist gegen Ziel aus; `node tools/bike_bot.mjs`; Standbilder in Kurve, Landung und Überschlag; Bildzeit Hoch vorher und nachher (Physik darf unter 1 ms je Bild kosten).

### Neuer Phasenplan A bis H (Entwurf vom 3.12.2026)

Der Entwurf `docs/superpowers/specs/2026-12-03-talsturm-neu-design.md` ersetzt die alten Phasen 2 bis 8 (Fahrer, Sommerberg, Optik, Tricks, Menü, Handy, Startreife auf Grundlage der Ski-Strecken). Neu gebaut wird eine eigene Trail-Welt: eine endlose Linie mit Abschnitten, die sich nach echten Trails abwechseln (Flow, Sprunglinie, Wurzelwald, Drop-Zone, Holz, Kehren, Felsplatten, Alm), an schweren Stellen mit Umfahrung.

| Phase | Inhalt | Abnahme durch Noah | Zeitraum |
|---|---|---|---|
| A | Trail-Welt als Graumodell: Linie, Abschnitte, Sprünge, Drops, Anlieger, Umfahrungen, Gelände drumherum; Physik angebunden; Kamera; Debug-Rad | Fährt sich wie ein Trail: kurvig, springt, schwierige Stellen | 4. bis 13.12. (gebaut am 3.12., Testfahrt offen) |
| B | Boden und Wald: feines Trail-Netz, Texturen aus Blender, Gras, Pflanzen, Bäume, Licht, Staub | Sieht gut aus, nah und fern | 14. bis 24.12. |
| C | Fahrer und Rad aus Blender, Haltungen, Pumpen, Sturz mit Ablösen | Fahrer sieht realistisch aus und arbeitet mit | 27.12. bis 7.1. |
| D | Tricks, Punkte, Serie, Münzen | Tricks machen Spaß und sind lesbar | 8. bis 17.1. |
| E | Rennen: vier Strecken, Zeit, Geist, Medaillen | | 18. bis 24.1. |
| F | Menü, Anzeige, Design-System, Shop, Tutorial | | 25. bis 31.1. |
| G | Handy, Gamepad, Ton, Leistung | | 1. bis 7.2. |
| H | Spieltest, Rechtstexte, Startreife | | 8. bis 11.2. |

Jede Phase bekommt einen eigenen Bauplan unter `docs/superpowers/plans/`.

## Offen

- Controller (v32): nur mit einem Schein-Controller geprüft, nicht mit echter Hardware. Noahs Testfahrt: Lenkt der Stick fein genug (Kurve und Totzone in `src/game/gamepad.js`)? Passt das Hochschnippen für den Sprung? Vibration angenehm? Belegungsbilder von Descenders waren nicht einsehbar (Bot-Prüfung der Seite), belegt sind nur Hocke, Pumpen und Sprung am rechten Stick sowie LB plus rechter Stick für Posen. Trigger, Knöpfe und die großen Tricks auf LB und RB sind eigene Festlegungen.
- Noahs Testfahrt v31: Ist Gold jetzt schwer genug, aber noch zu schaffen? Gefallen die Lieder (nur gemessen, nicht angehört)?
- Noahs Urteil zu den Liedern steht aus (nur gemessen, nicht angehört). Neues Lied: in Gemini je Lied einen neuen Chat, gratis drei bis vier Lieder je Zeitfenster, aufbereiten mit `tools/lied.sh`, dann in `LIEDER` (`src/game/music.js`) und `public/audio/QUELLEN.md` eintragen.
- Noahs Testfahrt v30: Gefällt die neue Karte, ist sie gut lesbar? Sind die Sprünge zu den Stationen praktisch? Bleibt das Bild an den Gondeln durchgehend hell? Gefallen die Laubbäume?
- Noahs Testfahrt v29: Klingt der Sturz jetzt natürlich (die Laute sind nach Messwerten gewählt, nicht angehört)? Ist die Musik laut genug und oft genug (Pausen 1,5 bis 3 Minuten)? Gefallen alle Räder und die Ego-Sicht?
- Noahs Testfahrt v28: Spürt man den Unterschied der Räder? Sind die Preise richtig (Schätzung rund 20 Münzen je Minute, nicht mit einem Menschen gemessen)? Gefallen Fahrer und Menschen?
- Noahs Testfahrt v38: Stürzt man aus dem Wheelie im Sprung jetzt oft genug, aber nicht schon bei kleinen Wellen (Grenzen `MAN_AIR` und `MAN_HOP` in `physics.js`)? Gefällt das Titellied?
- Noahs Testfahrt v43: Sind die Aufgaben gut gestaffelt und die Preise für Helme und Trikots richtig (Schätzung, nicht mit einem Menschen gemessen)?
- Noahs Testfahrt v46: Sind die drei Cups gut gestaffelt (Almcup leicht, Gipfelcup schwer)? Die Stärke der Gegner ist geschätzt, nicht mit einem Menschen gemessen.
- Noahs Testfahrt v45: Gefällt der Winter, ist die Fahrlinie im Schnee gut zu sehen? Klingt der Winterwind gut (nicht angehört)?
- Noahs Testfahrt v44: Gefallen Tiere und Ballone, kommen sie oft genug? Klingen Vögel, Kuhglocken und Muhen gut (nur gemessen, nicht angehört)?
- v47, beobachtet: Im Regen auf Ultra ist der Rand des Talbodens von weit oben noch schwach zu sehen, auf Sparsam ist er leicht gezackt.
- Noahs Testfahrt v27: Genug Gras auf den Wiesen? Ist das Licht auf Ultra ruhig genug? Gefällt die Oberfläche der Strecke? Läuft Ultra flüssig?
- v26, noch zu prüfen: Fahrgäste in den Gondeln aus der Nähe, die Kuh mit Helm am Trail (im Standbild verdeckte eine Fichte die Sicht).
- Noahs Testfahrt v24 bis v26: Ego-Sicht im Salto, Riesendrops, Rennen (Medaillen erreichbar?), Fundstücke, andere Radfahrer (stören sie?).
- Noahs Testfahrt v22: Ist Ultra am starken Rechner schön und flüssig genug? Wie fühlt sich die Ego-Sicht im Sturz an?
- Noahs Testfahrt Scirotrail (v23): Fühlt sich der Berg wie ein echter Bikepark an? Sind die Trails abwechslungsreich genug, die Lifte nicht zu langsam, die Karte gut lesbar? Der Sessellift fährt vom Tal zur Waldlichtung (nicht zur Mittelstation). Pumptrack ist klein (ein Oval im Tal), weil das Tal sonst zu voll wird. Die Häuser sind die Dorfmodelle aus v21 mit Namensschild, die Arbeiter sind einfache Figuren aus Grundkörpern.
- Noahs Testfahrt v21: Sind die Stürze wuchtig genug und nicht zu lang? Bleibt die Ego-Sicht im Sprung klar? Gefallen Höfe und Dorf mit Kirche, sind es zu wenige oder zu viele (rund eine Stelle je 2,3 km, ein Dorf je rund 10 km)?
- Noahs Testfahrt v20: Gefällt der neue Helm (Farben, Schirm, Brille)? Wirkt das Gesicht in der Öffnung natürlich?
- Noahs Testfahrt v19: Wirkt das Trikot mit Falten echt? Sind die Armbewegungen natürlich (Ellbogen beim Einfedern nach außen, Schultern folgen dem Lenker)?
- Noahs Testfahrt v18: Passt Auto auf dem Laptop (startet auf Hoch, senkt bei unter 40 Bildern je Sekunde)? Gefallen Blumenwiese, Heustadel, Almhütten und Zäune? Ist Ultra schön genug und flüssig genug? Fahrermodell: seit v19 neuer Blender-Fahrer mit Stoffsimulation (kein KI-Modell, Meshy-Download war im Test nicht möglich).
- Noahs Testfahrt v17: Sehen die Flüsse echt aus? Gefallen die Welten? Hochpfad hoch genug, Sprung groß genug, Landung nicht zu hart (Aufprall rund 7 statt 5 bei großen Tables)?
- Noahs Testfahrt v12: Wirken die drei Welten und ihre Übergänge? Sind Landungen jetzt weich genug und bleibt der Schwung? Ist Pumpen (Shift am Boden) spürbar und nicht zu stark? Passen die Geräusche (Taste M schaltet sie)?
- Noahs Testfahrt v16: Canyons groß genug? Sprung über Schlucht und Fluss gut? Luftdrehung ruhig genug? Gefällt der neue Fahrer? Bildzeit ohne fremde Last neu messen (am 14.12. lief parallel eine Videoberechnung).
- Noahs Testfahrt v15: Fühlt sich Lenken weich und trotzdem direkt an? Wirkt das Treten mit Wiegen und auslaufender Kurbel echt? Sind die Kurven rund? Gefällt Rotfels mit Felstürmen und geschichteten Bergen?
- Welten, offen: Rotfels hat seit 10.12. Sandsteintürme, Wüstenbüsche und geschichtete Fernberge, aber noch einzelne Fichten und die getönten grauen Steinmodelle; der Nebelwald hat keinen echten Bodennebel, nur dichten Dunst; Sprünge und Abschnitte sind je Welt gleich gebaut, nur die Mischung und das Gefälle ändern sich (Nebelwald 15 Prozent steiler).
- Noahs Testfahrt 9.12.: Fühlt sich die Fahrt jetzt weich an (vor allem auf einem 120-Hz-Bildschirm)? Hält das Rad in den Anliegern? Ist der Lenkeinschlag zu stark oder zu schwach (Werte in `rider.js`)? Wirkt das Abfangen der Landung echt? Weitere Fahrerbewegungen (Pumpen sichtbar, Blick in die Kurve, Knie nach außen) wären der nächste Schritt.
- Stufe 1 Welt, beobachtet: Felsplatten haben eine harte, helle Kante zum Erdboden; Buchenkronen sind von unten sehr dunkel; einzelne Bildspitzen bis 24 ms beim Nachladen (Nachladen auf zwei Bilder verteilen steht noch aus).
- Noahs Testfahrt Stufe 1 (Vorschau `/neu/`): Sieht die Welt gut aus, nah und fern?
- Weiter (Noahs Auftrag vom 7.12.2026): Stufe 1 bis 3 fertig; offen Stufe 4 coolere, zufällige aber spannende und abwechselnde Trails mit schnelleren Sprüngen (Noah, 8.12.: Sprünge mit mehr Tempo und besseren Gelegenheiten). Vorgezogen sind nur die großen Tables in Sprunglinien.
- Stufe 3, offen: Tabletop ist nicht gebaut; Pumpen ist seit 9.12. da (Shift am Boden). Große Tables gibt es nur, wo das Gefälle mit Treten mindestens 8 m/s an der Kante erlaubt (rund 2 je 3 km); auf flacheren Sprunglinien bleiben die normalen Tables mit rund 0,7 s Flug, zu kurz für Flip und 360. Mehr Tempo und mehr Gelegenheiten sind Stufe 4. Handy-Knöpfe für Tricks fehlen noch (Phase G). Noahs Testfahrt Stufe 3 offen: Fühlen sich Drehen, Flip und Manual gut an?
- Noahs Testfahrt neue Lenkung: Fällt das Rad noch beim Lenken um? Passt die Schräglage zum Tempo? Fühlt sich das Antippen der Tasten weich genug an?
- Nächste Schritte nach Noahs Reihenfolge: Sprunglinien (Schritt 3), dann Fahrer und Rad (Schritt 4, für ein KI-Modell vorher Noah mit Preis fragen). Jeder Schritt bekommt einen kurzen Entwurf und Noahs OK.
- Gabelungen (Etappe 2), offen: Noahs Testfahrt (Sind die Sprunglinien cool genug? Liest man das Schild rechtzeitig?). Eine Gabel kommt im Mittel alle rund 730 m (82 auf 60 km, Noahs Wunsch war jeder ein bis zwei Abschnitte, also rund alle 300 bis 600 m). Grenzen: In Kehren gibt es keine Gabel, und Gabel wie Zusammenführung brauchen ein Stück Trail ohne Anlieger. Auf flachen Zweigen sind die Tables etwas niedriger (ab 1,1 m statt 1,4 m), weil der Anlauf kurz ist. Der Ruckler beim Erzeugen eines Abschnitts bleibt (bis rund 130 ms in Node, siehe Nachladen).
- Fahrspaß (Etappe 1), offen: Noahs Testfahrt (Fühlt es sich verzeihend genug an? Passen die neuen Tasten? Hilft die Lenkhilfe in den Kehren, ohne zu bevormunden?).
- Rennen „Grathang“, offen: Noahs Testfahrt (Sind die Sprünge cool genug? Sind die Medaillen erreichbar?). Luftzeiten liegen unter den Zielen des Entwurfs, weil saubere Landung Vorrang hatte: Sprungschneise rund 1,2 bis 1,3 s bei rund 35 km/h (Ziel 45 bis 50), Zielsprung 1,26 s (Ziel rund 2 s), Road Gap 6,3 m (Ziel 12 m); Bot-Zeit 4:20 statt 2,5 bis 3 Minuten. Mehr Tempo und Weite gehen über Schritt 3. Die Zielarena ist ein flaches, dunkles Wiesenstück; der Start auf dem Grat wirkt eher wie eine Alm als wie ein Grat über der Baumgrenze. Auf Ultra kostet die Rennausstattung etwas Bildzeit (95 % unter 20 ms, im Endlos unter 11 ms).
- Standbild Lenkung: eine Baumkrone direkt vor der Kamera erscheint als schwarze Fläche (Kamera stößt noch nicht an Bäume, siehe unten).
- Nachladen: Das Auslegen einer Sprunglinie dauert bis rund 250 ms (vor Stufe 3 bis 236 ms), weil jeder Sprung über viele Flugbahnen gesucht wird. Gibt einen Ruckler, wenn ein neuer Abschnitt entsteht (gemessen auf Mittel bis 38 ms im Bild). In Stufe 4 auf mehrere Bilder oder einen Worker verteilen.
- Stufe 2, beobachtet: Der Fahrer liegt nach dem Sturz gestreckt (die Puppe hat keine Gelenkgrenzen an Knie und Ellbogen); Pumpen ist nur Darstellung (Tempo durch Pumpen noch offen, siehe Stufe 3); rider.glb ist 0,8 MB (Reifen mit vielen Stollen), bei Bedarf verkleinern; Noahs Testfahrt Stufe 2 offen.
- Nachladen: Trail-Streifen und Gelände eines Stücks noch im selben Bild gebaut (rund 12 ms); in Phase B beim Neubau von Trail-Netz und Gelände auf zwei Bilder verteilen.
- Kleine Befunde der Gesamtprüfung (aufgeschoben): Bot prüft Anlauf nur auf 25 m; nearest() springt innen in engen Kurven; Speicher für Bäume und Zellen ohne Grenze; Holzstege von der Seite befahrbar; Geländestück-Ränder mit verschiedenen x-Rastern; aria-live auf der ganzen Anzeige; doppelte Kommentare in physics.js; rollender Neustart kann in Kehren in Bäume rollen.
- Kehren sind Richtungswechsel um rund 120 Grad, keine echten Spitzkehren (Hinweis an Noah).
- Noahs Testfahrt Phase A (Vorschau `/neu/`): Fährt es sich wie ein Trail (kurvig, springt, schwierige Stellen)? Wechseln die Abschnitte spürbar? Ist alles machbar?
- Phase A: Der harte Bot richtet das Rad in der Luft mit Gewicht zur Landefläche aus, wie ein Fahrer es tut. Wer in der Luft nichts drückt, landet öfter unsauber (das Rad dreht sich ohne Eingabe nur langsam zur Fläche). Bei der Testfahrt beobachten.
- Die Kamera kollidiert noch nicht mit Bäumen. Seit Stufe 1 ragen Kronen kaum in den Trail, ein Stamm am Kurvenrand kann aber noch ins Bild kommen.
- Phase A: Große Drops haben einen langen, flachen Landehang und einen kürzeren senkrechten Teil (35 bis 60 Prozent der Höhe), damit man nicht ins Flache landet. Ob das als Drop noch genug hermacht, zeigt die Optik in Phase B.
- Noahs Testfahrt Phase 1: Lenkt es schnell genug? War jeder Sturz verständlich? Will ich nochmal?
- Beobachten beim Testen: Vorderrad, das beim vollen Ziehen der Vorderbremse anfangs blockiert, bleibt blockiert, bis die Bremse unter 75 Prozent der Haftung fällt (gewollt: ein rutschendes Rad greift erst nach dem Lösen wieder). Fühlt sich das zäh an, Hysterese verkleinern.
- Die Radkontakte rechnen ohne Schräglage (Aufstandspunkte unter dem Rahmen); die Darstellung kippt um die Aufstandslinie. Reicht für Phase 1, in Phase 2 prüfen.
- Gipfelsturm-Pisten haben Kuppen von fast flach auf 40 Grad (bei rund 1.270 m und 2.025 m in Super-G und Abfahrt): mit mehr als rund 30 km/h fliegt man über den Steilhang und schlägt durch. Lesbar, aber für Räder später entschärfen (Phase 3, eigene Strecken).
- Unerreichbare Heli-Reste: `src/physics.js` (Ski) prüft noch `cfg.heli`, `src/piste.js` hat Heli-Stilzonen, `src/snow.js` HELISUN-Abschnitte. Laufen nie, beim Umbau in Phase 3 und 4 entfernen.
- `tools/piste_validate.mjs` schreibt seine Berichte noch nach `docs/` statt `docs/gipfelsturm/`.
- Noch Ski-Texte: Tutorial (im Rad-Modus abgeschaltet), Dialog Steuerung, Menü-Hintergrundfahrt (fährt mit dem Rad und Ski-Eingaben), Spuren im Schnee (zwei Ski-Linien), Geist zeichnet die Ski-Haltung auf. Alles Phase 2 bis 6.
- Genauer Veröffentlichungstag im Frühjahr 2027 (Noah).
- Markenrecherche „Talsturm“ (nur Websuche gemacht, kein Spiel mit dem Namen gefunden).
- Fels-Modelle aus `models.glb` übernehmbar oder neu bauen.
- Sommer-Optik, noch offen: Menütexte und Menü-Hintergrund sind noch Ski („Pulverhänge“, Disziplinen, Ski und Snowboard), Rennserien-Stimmungen (`cup.js`) noch Winter, Grasschicht nahe am Fahrer (`powder.js` ist aus), Lärchen und Buchen (erster Lärchen-Versuch in Blender sah nach Palme aus und wurde verworfen), Signatur-Moment im Anlieger. Der Sessellift steht noch an der Rennpiste (passt zum Bikepark, Bike-Haken fehlen).
- Pflanzen am Trail: rund 12.000 Stück im Freeride; gezeichnet werden nur Abschnitte bis rund 200 m (Ultra 260 m), auf Mittel, Niedrig und Sparsam ausgedünnt nach der Baumdichte. Bildzeit auf schwachen Geräten in Phase 7 messen.
- Dual Slalom und Enduro nach dem Start.
- Ob Gipfelsturm-Spieler ein Willkommens-Trikot bekommen.
- Portal-Fassung (CrazyGames oder ähnlich) nach dem Start.

## Verlauf

### 2026-12-25: Während eines Lieds nur Lied, Rad und Fahrer (v49)

- Noah: Beim Lied will er nur das Rad, das Lied, die Sprünge und die Rufe des Fahrers hören. v48 hatte nur die Kuhglocken stumm geschaltet.
- Zwei Kanäle in `src/game/sound.js`: `master` für Rad und Fahrer (Reifen, Freilauf, Rutschen, Kette, Landung, Aufprall, Rufe) und `umwelt` für alles andere (Fahrtwind, Vögel, Glocken, Muhen, Regen, Winterwind, Grillen, Publikum, Raketen). Läuft ein Lied (`Musik.laeuft`), ist `umwelt` stumm, ebenso alle Pieptöne (`beepStumm`: Countdown, Münzen, Fundstücke). Danach kommt die Umwelt sanft zurück. Gilt überall, auch bei Slopestyle und Siegerehrung.
- Neue Klänge gehören in `umwelt`, wenn sie nicht vom Rad oder Fahrer kommen.
- Gemessen im Spiel bei Regen mit Jubel und Rakete: Umwelt ohne Lied 0,127, mit Lied 0; Ruf und Landung kommen durch. Rennstart: mit Musik 0 Pieptöne, ohne 4. Cache talsturm-v49.

### 2026-12-25: Kuhglocken schweigen bei Musik (v48)

- Noah: Läuft schon ein Lied, soll man nicht auch noch die Kuhglocken hören. Die Glocken (`glocken()` in `src/game/sound.js`) werden jetzt leiser, je lauter das Lied zu hören ist (`Musik.pegel`), bei vollem Lied sind sie stumm. In der Ruhe zwischen den Liedern und bei ausgeschalteter Musik läuten sie wie bisher. Das seltene Muhen und die Vögel bleiben.
- Gemessen im Spiel, 11 m neben einer Kuh: ohne Lied 0,37, mit Lied 0, danach wieder 0,31 (17 m). Cache talsturm-v48.

### 2026-12-24: Feinschliff (Noahs Auftrag „richtig WOW“, v47, Etappe 9 von 9)

- Talboden im Scirotrail: Die gerade Kante war keine Stufe im Gelände, sondern ein Farbsprung. Das Fleckenmuster der Wiese endete am Rand des feinen Geländes. Die Talflanken (`src/render/flanks.js`) haben jetzt denselben Ton und laufen weich aus, im Regen ebenso dunkel.
- Fichten: Der dunkle Kern löst sich direkt vor der Kamera auf wie die Zweige, nur der Stamm bleibt (`src/render/forest.js`).
- Slopestyle und Rennen am schmalen Handy: Die Uhr steht rechts statt über dem Text links.
- Geprüft im Browser: Tal auf Hoch, Niedrig und Ultra im Regen, Winter, Sparsam; Fichte auf Hoch und Ultra; Slopestyle bei 390 mal 844 bis zum Ergebnis; keine Konsolenfehler.
- Bildzeit (Große Linie ab 2160 m, 80 Bilder, 1024 mal 768, Mittel und 95 %), wie bisher: Ultra 29,1 und 30,2 ms, Hoch 18,7 und 19,9, Mittel 15,1 und 23,6, Niedrig 7,8 und 14,6, Sparsam 7,0 und 9,4.
- Standbilder `docs/img/v47-*.jpg`. Cache talsturm-v47.

### 2026-12-24: Rennserie mit Punkten, Pokal und Siegerehrung (Noahs Auftrag „richtig WOW“, v46, Etappe 8 von 9)

- Neu unter Rennen: drei Cups im Scirotrail (`src/game/serie.js`). Almcup (drei Rennen), Waldcup (drei) und Gipfelcup (vier), zusammen jede der zehn Strecken einmal. Punkte nach Platz: 10, 7, 5, 3. Bei Gleichstand zählt die kürzere Gesamtzeit.
- Vroni, Xaver und Burgi haben Lieblingsstrecken und je Cup eine Tagesform, deshalb gewinnt nicht immer dieselbe Person. Sind die Gegner in den Einstellungen aus, zählen ihre Zeiten trotzdem.
- Nach jedem Rennen kommt der Zwischenstand. Eine angefangene Serie bleibt gespeichert (`talsturm_serie`), Pokale unter `talsturm_pokale`. Den Pokal gibt es schon im Ziel, auch wenn man die Siegerehrung auslässt.
- Siegerehrung im Tal (`src/render/siegerehrung.js`): Bühne mit Podest, der Erste hebt den Pokal, Publikum, Konfetti, Feuerwerk, langsame Kamera. Dazu 500, 250 oder 120 Münzen. Gold in allen drei Cups schaltet das Trikot „Pokaljäger“ frei.
- Vroni und Burgi sind jetzt auch in den anderen Rennen Frauenfiguren.
- Geprüft im Browser: Almcup mit drei Rennen (Ziel per Prüfhilfe vorgezogen, nicht ganz ausgefahren), Weitermachen nach Neuladen, Plätze 1 und 4, Nacht, Handyformat, keine Konsolenfehler. Jubel nicht angehört.
- Bildzeit der Siegerehrung (`ehrungZeit` in `tools/browser_zeit.js`, 80 Bilder, 1024 mal 768, Mittel und 95 %): Ultra 21,7 und 22,9 ms, Hoch 13,2 und 16,0, Mittel 6,9 und 7,4, Niedrig 5,7 und 8,5, Sparsam 3,5 und 5,0.
- Test neu `tests/serie.test.mjs`. Standbilder `docs/img/v46-*.jpg`. Cache talsturm-v46.

### 2026-12-24: Winter als sechste Stimmung (Noahs Auftrag „richtig WOW“, v45, Etappe 7 von 9)

- Neue Stimmung „Winter“ (`src/render/schnee.js`, `?stimmung=schnee`): Schneedecke auf Boden, Bäumen, Dächern, Felsen und Fernbergen, leichter Schneefall bei tiefer Sonne. Auf der Fahrlinie scheint die Erde durch, Buchen behalten braunes Laub, aus dem Schnee schauen einzelne trockene Halme.
- Die Reifen ziehen eine Spur, statt Staub stiebt Schnee. Am Weg stehen Schneemänner mit Radhelm, die beim Umfahren zerstieben, und Fichten mit Lichterketten.
- Nur Bild und Ton, das Fahrgefühl bleibt gleich. Beim Wechsel kommt der Winter im Endlos und im Scirotrail, in Rennen nur, wenn man ihn fest wählt. Kühe bleiben im Stall, Vögel sind still, dafür rauscht der Wind (nicht angehört).
- Geprüft im Browser: Ultra, Hoch, Mittel, Niedrig, Sparsam, Scirotrail mit Tal, Rotfels, Schneemann umgefahren, keine Konsolenfehler.
- Bildzeit (Große Linie ab 2160 m, 80 Bilder, 1024 mal 768, Mittel und 95 %): Ultra 29,9 und 31,4 ms (Nachmittag 29,3 und 30,7), Hoch 19,1 und 20,5 (18,3 und 20,3), Mittel 15,4 und 20,2, Niedrig 9,9 und 18,2, Sparsam 5,9 und 9,6 (8,3 und 10,2).
- Test neu `tests/winter.test.mjs`. Standbilder `docs/img/v45-*.jpg`. Cache talsturm-v45.

### 2026-12-24: Tiere, Ballone, neue Fichten und Naturklang (Noahs Auftrag „richtig WOW“, v44, Etappe 6 von 6)

- Tiere (`src/render/leben.js`, `tiere.js`): Hirsche und Rehe stehen im Endlos und im Scirotrail auf freien Stellen neben dem Trail und fliehen, gut die Hälfte der Rudel springt vor dem Fahrer quer über den Weg. Sie sind kein Hindernis. Kühe grasen auf Almen und an der Kuhweide, wer hineinfährt, stürzt („Gegen eine Kuh gefahren“). In den Rennen des Grathangs stehen keine Tiere.
- Himmel: Vogelschwärme, auffliegende Vögel, Greifvögel, Schmetterlinge, Heißluftballone (morgens mehr, nachts von innen leuchtend) und Gleitschirme. Regen und Nacht lassen weg, was dort nicht passt.
- Fichten: Auf allen Stufen jetzt Äste aus Zweigkarten statt grober Kegel. Zweige direkt vor der Kamera lösen sich auf. Das Nadelfoto auf Ultra war farblos und wird beim Laden grün.
- Morgennebel lag auf Ultra wie ein grauer Schleier über den Bäumen. Er bleibt jetzt unten am Boden und beginnt erst in einigem Abstand.
- Klang: echte Vogelstimmen (leiser im Fahrtwind, nicht bei Nacht und Regen), Kuhglocken und Muhen nach Abstand (CC0, `public/audio/QUELLEN.md`). Nicht angehört.
- Überschriften im Menü bleiben in schmalen Fenstern im Bild (660 Pixel geprüft).
- Geprüft im Browser: Ultra am Morgen, Hoch, Mittel am Abend, Sparsam, Nacht, Rehe über dem Trail, Sturz an einer Kuh. Niedrig nur gemessen, nicht angesehen.
- Bildzeit (Große Linie ab 2160 m, Nachmittag, 90 Bilder, 1024 mal 768, Mittel und 95 %): Ultra 30,4 und 32,3 ms, Hoch 17,3 und 18,8, Mittel 16,6 und 21,2, Niedrig 7,1 und 13,3 (ein einzelnes Bild 90), Sparsam 6,7 und 9,1. Ultra und Hoch damit wie bei v39.
- Tests neu `tests/leben.test.mjs`. Standbilder `docs/img/v44-*.jpg`. Cache talsturm-v44.

### 2026-12-24: Aufgaben, Helme und Trikots (Noahs Auftrag „richtig WOW“, v43, Etappe 5 von 6)

- Laden mit drei Regalen: Räder, Helme (7) und Trikots (9), je drei Farben (`src/bike/kleidung.js`). Der Fahrer steht zum Anprobieren auf dem eigenen Rad, die Kamera fährt an Helm oder Trikot heran. Nur Aussehen, keine Fahrwerte. Q und E oder LB und RB wechseln das Regal. Gespeichert unter `talsturm_kleider`.
- Trikots sind echte Muster auf dem Kleidungsbild (`src/bike/kleidbild.js`): Ringel, Karo, Punkte, Startnummer, Bergkette, Höhenlinien und andere. `tools/falten.py` trennt dafür Falten und Farbe (`falten.webp`, 82 KB), deshalb bleiben alle Falten sichtbar. Ärmel und Handschuhe passen auch in der Ego-Sicht dazu.
- Helme: neue Farben je Eckpunkt, Punkte und Kuhflecken scharf im Shader, Metalliclack.
- Aufgaben (`src/game/aufgaben.js`): immer drei zugleich (Fahren, Tricks, Rennen und Berg), zusammen 36, je 30 bis 400 Münzen. Geschafft kommt die nächste nach. Zu sehen klein im Titelmenü und in der Pause. Wer alle schafft, bekommt das Trikot „Bergmeister“, das man nicht kaufen kann. Gespeichert unter `talsturm_aufgaben`.
- Geprüft im Browser: alle Helme und Trikots, Laden am Handyformat, Fahrt mit neuem Outfit von außen und in der Ego-Sicht, eine Aufgabe geschafft mit Meldung und Münzen, keine Konsolenfehler. Umziehen dauert 68 ms.
- Bildzeit nicht neu gemessen: gleiche Netze und gleich großes Bild wie vorher. `npm test` 301 von 302 (nur der Zeittest `ground()` unter Last), neu `tests/aufgaben.test.mjs`. Standbilder `docs/img/v43-*.jpg`. Cache talsturm-v43.

### 2026-12-24: Wiederholung, Foto und Video (Noahs Auftrag „richtig WOW“, v42, Etappe 4 von 6)

- Taste V, Pause oder Ergebnis: Die letzten 18 Sekunden laufen als Film ab, auch Stürze. „Regie“ schneidet selbst zwischen Kameras am Streckenrand, von vorn, von der Seite und Drohne, Sprünge laufen in Zeitlupe. Dazu Seite, Vorn, Drohne, Kreisen und eine freie Kamera (Maus ziehen, Rad zoomt).
- Foto in mindestens 2560 Punkten Breite mit kleinem Schriftzug, Video der Wiederholung ohne Ton (MP4, sonst WebM). Beides landet nur auf dem eigenen Rechner.
- Controller: A spielt, Y wechselt die Kamera, X macht ein Foto, Steuerkreuz spult, rechter Stick dreht, B zurück.
- Technik: `src/game/replay.js` speichert 40-mal je Sekunde die Lage von 35 Teilen (1 MB, 0,009 ms je Aufnahme) und sucht Kameraplätze mit freier Sicht. Bedienung in `src/ui/replayui.js`. Neustarts werden zu Kameraschnitten.
- Geprüft im Browser: Slopestyle auf Hoch mit Sturz, Endlos auf Ultra am Anfang der Aufnahme, Handyformat, Foto (2560 mal 1440), Video, keine Konsolenfehler. Nicht geprüft: Abspielen des fertigen Videos, echter Controller.
- `npm test` 296 von 297 (nur der Zeittest `ground()` unter Last), neu `tests/replay.test.mjs`. Standbilder `docs/img/v42-*.jpg`. Cache talsturm-v42.

### 2026-12-24: Slopestyle mit Jury, Publikum und Feuerwerk (Noahs Auftrag „richtig WOW“, v41, Etappe 3 von 6)

- Neuer Wettbewerb unter Rennen: eigene Strecke mit fünf großen Tables und einem Zielsprung (`src/trail/courses/slopestyle.js`, `?mode=slopestyle`), im Abendrot. Es gibt keine Uhr, eine Jury bewertet jeden Sprung.
- Wertung (`src/game/contest.js`): drei Noten bis 10 für Schwierigkeit, Landung und Vielfalt. Wiederholte Tricks zählen weniger, der letzte Sprung zählt doppelt, die Endnote geht bis 100. Dazu sieben erfundene Starter mit festen Noten (Vroni 78,4, Xaver 61,7, Burgi 42,6 für Gold, Silber und Bronze). Bestnote unter `talsturm_wettbewerb_slopestyle`.
- Arena (`src/trail/courses/arena.js`, `src/render/arena.js`): Zuschauer an jeder Landung, die jubeln und hüpfen, zwei Tribünen, Jurystand, Werbebanden der erfundenen Radmarken und eine Anzeigetafel mit Note und Platz.
- Feuerwerk und Konfetti (`src/render/fireworks.js`) nach guten Sprüngen und im Ziel, auch bei Gold in allen anderen Rennen. Jubel und Knall aus dem Rechner, nicht angehört.
- Geprüft: beide Bots 0 Stürze, 6 von 6 Landungen sauber. Im Browser eine ganze Fahrt mit sechs Spezialtricks: Endnote 83,9, Gold (Prüfhilfe `tools/browser_slope.js`). Grathang unverändert (hart 4:05,17, vorsichtig 4:14,37).
- Bildzeit am Zielsprung mit Publikum und Feuerwerk (100 Bilder, 1024 mal 768, Mittel und 95 %): Ultra 26,3 und 27,4 ms (ein einzelnes Bild 205,6), Hoch 17,6 und 19,1, Mittel 12,0 und 20,1, Niedrig 7,1 und 10,3, Sparsam 3,2 und 3,9.
- `npm test` 291 von 292 (nur der Zeittest `ground()` unter Last), Bau ohne Fehler. Standbilder `docs/img/v41-*.jpg`. Cache talsturm-v41.

### 2026-12-24: Gegner und eigener Geist in allen Rennen (Noahs Auftrag „richtig WOW“, v40, Etappe 2 von 6)

- In jedem der elf Rennen fahren jetzt drei erfundene Gegner mit: Vroni fährt genau die Goldzeit, Xaver Silber, Burgi Bronze. Wer schon geschlagen ist, fehlt beim nächsten Mal; mit Gold fährt Vroni weiter mit.
- Ihre Fahrten sind Aufnahmen des Rennfahrers aus `tools/renn_bot.mjs` (`GEISTER=1`, `public/ghosts/`, zusammen 0,4 MB), je Medaille gedehnt. Nach jeder Änderung an Physik oder Strecke `MEDAILLEN=1 GEISTER=1 node tools/renn_bot.mjs` (rund 50 s). Ein Test prüft, dass Aufnahmen und Medaillen zusammenpassen.
- Die eigene Bestfahrt wird aufgenommen (`talsturm_geist_<strecke>`) und fährt als leuchtender Geist mit (`src/game/ghost.js`, `rivals.js`, `src/render/ghosts.js`).
- Anzeige oben links: Platz und Abstand zum Nächsten in Sekunden. Startaufstellung nebeneinander. Niemand ist ein Hindernis. Abschaltbar in den Einstellungen (`talsturm_gegner`).
- Wiesenflow oben: Bot-Zeit 229,72 statt 229,66 s, Medaillen um Hundertstel nachgezogen. Countdown besser lesbar, Streckenschild überdeckt die Zwischenzeit nicht mehr.
- Kosten der vier Räder am Start (Mittel mit und ohne): Ultra 23,7 und 22,9 ms, Hoch 11,3 und 10,6, Mittel 8,3 und 7,4, Niedrig 2,8 und 2,2, Sparsam 1,9 und 1,5.
- `npm test` 286 von 287 (nur der Zeittest `ground()` unter Last), Bau ohne Fehler; Physik und Strecke unverändert. Standbilder `docs/img/v40-*.jpg`. Cache talsturm-v40.

### 2026-12-24: Fünf Stimmungen, Nachtfahrt und Regen (Noahs Auftrag „richtig WOW“ vom 24.12., v39, Etappe 1 von 6)

- Plan für alle Etappen: `docs/superpowers/specs/2026-12-24-talsturm-wow-design.md`.
- Neu (`src/game/mood.js`): Nachmittag wie bisher, Morgen mit Bodennebel, Abendrot mit glühenden Gipfeln, Nacht, Regen. Ohne feste Wahl bringt jeder Start eine andere, im Titelbild und in Rennen nur die hellen. Einstellungen, Stimmung (`talsturm_stimmung`), Testhilfe `?stimmung=`.
- Nacht (`src/render/moodfx.js`): Stirnlampe als echter Lichtkegel, Mond, Sterne und Milchstraße, Glühwürmchen, Laternen alle 14 m neben jedem Trail (Lichtfleck als Netz, kein echtes Licht).
- Regen: Tropfen im Shader, dunkler nasser Boden, Pfützen mit Spiegelung und Ringen, kein Staub. Nur Bild und Ton, das Fahrgefühl bleibt gleich, damit die Goldzeiten stimmen.
- Klang der Stimmungen im Rechner erzeugt: Regenrauschen und Grillen. Nicht angehört.
- Test neu `tests/mood.test.mjs`, Messhilfe `tools/browser_zeit.js`. Unteransichten im Menü werden in niedrigen Fenstern oben nicht mehr abgeschnitten.
- Bildzeit (Große Linie ab 2160 m, 100 Bilder, Fenster 1024 mal 768, Mittel und 95 %):

| Stufe | Nachmittag | Nacht | Regen |
|---|---|---|---|
| Ultra | 32,9 / 41,3 ms | 32,8 / 35,2 ms | 33,7 / 36,5 ms |
| Hoch | 17,2 / 19,7 ms | 18,9 / 21,5 ms | 19,0 / 21,5 ms |
| Niedrig | 9,0 / 11,7 ms | 11,2 / 16,1 ms | nicht gemessen |
| Sparsam | nicht gemessen | 7,8 / 11,8 ms | 8,6 / 11,0 ms |

- `npm test` 280 von 281 (nur der Zeittest `ground()` unter Last), `bike_metrics` 14 von 14, Bau ohne Fehler; Bots nicht neu, Physik und Strecke unverändert. Cache talsturm-v39.

### 2026-12-24: Wheelie dreht im Sprung weiter, Titellied (Noahs Auftrag vom 24.12., v38)

- Befund Noah: Der Wheelie aus v35 war zu leicht, das Rad blieb auch im Sprung oben stehen. Gemessen auf sechs Trails: Bei Flügen bis 0,8 s (Vorschau) stürzte mit gehaltenem Stick niemand.
- Neu (`src/bike/physics.js`): Nur noch kleine Hüpfer (Vorschau unter 0,6 s, echt höchstens 0,4 s) hält der Fahrer oben. Bei einem Sprung dreht das Rad mit vollem Schwung nach hinten weiter: Wer nicht loslässt, stürzt oder schafft bei sehr großen Sprüngen den Backflip. Gilt für Stick und Pfeiltaste.
- Danach gemessen (Endstand): 111 von 130 Sprüngen mit gehaltenem Stick enden im Sturz, bei kleinen Hüpfern 1 von 256. Wer nach 0,15 s in der Luft loslässt, landet jeden Sprung (131), nach 0,25 s stürzen 39 von 97. Im Browser mit Schein-Controller am ersten Table der Sprunglinie bestätigt. Nicht mit echtem Controller geprüft.
- Titellied „Gravity and Gold“ aus Gemini, nur Instrumente, 2:52, in Schleife (`TITEL` in `src/game/music.js`). Läuft im Hauptmenü mit Unteransichten und im Radladen, blendet beim Losfahren aus und kommt beim Fahren nie. Sperrt der Browser den Ton, beginnt es mit dem ersten Klick oder Tastendruck. Nicht angehört.
- Goldzeiten nicht neu gerechnet: Der Rennfahrer fährt ohne Wheelie. Tests neu in `tests/wheelie.test.mjs` und `tests/music.test.mjs`. Cache talsturm-v38.

### 2026-12-24: Letzte zwei Streckenlieder, jede Strecke hat ihr Lied (Noahs Auftrag vom 23.12., v37)

- Neu aus Gemini, nur Instrumente: „Meadow at Twilight“ (Wiesenflow unten, ruhiger Drum and Bass mit Klavier) und „Boots in the Mire“ (Wurzelwerk unten, stampfender Blues-Rock mit Slide-Gitarre). Je 2:56 lang, mit `tools/lied.sh` auf gleiche Lautheit gebracht. Damit haben der Grathang und alle zehn Trails im Scirotrail ihr eigenes Lied.
- Im Browser geprüft: Im Rennen setzt auf beiden Strecken ihr Lied ein und läuft weiter, keine Konsolenfehler. Die Tonausgabe des Rechners hing dabei (auch Systemtöne), deshalb ohne Lautsprecher geprüft (`setSinkId({ type: 'none' })`). Nicht angehört. Cache talsturm-v37.

### 2026-12-23: Vier weitere Streckenlieder (Noahs Auftrag vom 23.12., v36)

- Neu aus Gemini, nur Instrumente: „Curb Jump“ (Sprunglinie, Funk und Big Beat), „Root And Bone“ (Wurzelwerk oben, dunkle Trommeln), „Gravity’s Edge“ (Downhill oben, Punk-Metal), „Iron Teeth“ (Downhill unten, Neurofunk mit Gitarren). Je knapp drei Minuten, mit `tools/lied.sh` auf gleiche Lautheit gebracht.
- Im Browser geprüft: Im Rennen setzt auf jeder der vier Strecken ihr Lied ein, keine Konsolenfehler. Nicht angehört.
- Danach war das Gratis-Kontingent leer (frei ab 24.12., 4:07 Uhr). Es fehlen Wiesenflow unten und Wurzelwerk unten. Cache talsturm-v36.

### 2026-12-23: Wheelie bleibt oben (Noahs Befund vom 23.12., v35)

- Befund Noah: Am Controller hebt das Vorderrad mit dem linken Stick nach unten nur kurz und klappt wieder nach vorn. Nachgestellt an 156 Stellen auf sechs Trails, je 3 s Stick unten: nur 69 hielten durch, dazu 35 Stürze.
- Ursachen: Ab 25 Prozent Gefälle startete der Manual gar nicht (das Gewicht hob nur kurz). Jeder kleine Hüpfer beendete ihn, und mit gehaltenem Stick startete er nicht neu, in der Luft wurde daraus ein ungewollter Backflip.
- Neu (`src/bike/physics.js`): Start bis rund 45 Prozent Gefälle. Bei kurzen Flügen (bis 0,8 s) hält der Fahrer das Rad oben und rollt danach im Wheelie weiter, nach 1,2 s Wheelie bei jedem Flug. Nur kurz vor einem großen Sprung gezogen dreht weiter den Backflip. Gilt auch für die Pfeiltaste.
- Stick (`src/game/gamepad.js`): Einmal hinten, bleibt der Wheelie beim Mitlenken und leichten Nachlassen. Er endet, wenn der Stick deutlich zurückgeht oder man bremst.
- Danach: 155 von 156 halten durch. Im Browser mit Schein-Controller acht von acht Läufen je 5 s ohne Sturz. Nicht mit echtem Controller geprüft. Tests neu `tests/wheelie.test.mjs`. Cache talsturm-v35.

### 2026-12-23: Neue Dämpfer an allen Rädern (Noahs Auftrag vom 23.12., v34)

- Befund: Die Feder hing nur an der Kolbenstange und federte nicht mit, der Ausgleichsbehälter schwebte daneben. Beim Downhill steckte der Dämpfer im Unterrohr, beim Trailrad hing er an einer langen Lasche in der Luft.
- Neu (`tools/blender_raeder.py`): dieselbe Bauart bei allen vier Rahmenformen, Augen mit Buchse, Laschen und Bolzen am Rahmen, gerade Wippe. Enduro und Downhill mit Stahlfeder zwischen zwei Tellern und angebautem Behälter, Trail und Dirt mit Luftdämpfer. Kolbenstange in der Farbe der Gabel, Feder in der Akzentfarbe. Das Skript sucht dem vorderen Auge freien Platz und bricht ab, wenn der Dämpfer irgendwo im Federweg ein Rohr berührt.
- Im Spiel ist die Feder ein eigenes Teil (`ShockCoil`) und staucht sich beim Einfedern mit (`feder` in `src/bike/bikemodel.js`, `src/bike/rider.js`). Nur Darstellung, Fahrgefühl und Werte unverändert.
- Die anderen Radfahrer und die Räder der Gäste haben denselben Rahmen und Dämpfer (`tools/blender_mitrad.py`, Feder dort fest).
- Test neu `tests/daempfer.test.mjs` (alle neun Räder über den ganzen Federweg). Im Browser alle neun Räder im Laden und vier voll eingefedert angesehen, keine Konsolenfehler. `raeder.glb` 2,26 statt 2,06 MB. Bildzeit nicht neu gemessen. Cache talsturm-v34.

### 2026-12-23: Drei weitere Streckenlieder (Noahs Auftrag vom 23.12., v33)

- Neu aus Gemini, nur Instrumente: „Switchback Swagger“ (Kuhweide, Alpen-Folkrock), „Apex Of The Ridge“ (Große Linie, Stadionrock), „Copper Canyon Gravity“ (Freeride, Wüstenrock). Je rund 2:56 lang, mit `tools/lied.sh` auf gleiche Lautheit gebracht.
- Im Browser geprüft: Dateien laden, im Rennen setzt auf jeder der drei Strecken ihr Lied ein. Nicht angehört.
- Das Gratis-Kontingent war danach leer (füllt sich um 23:07 wieder auf). Sechs Strecken fehlen noch. Cache talsturm-v33.

### 2026-12-23: Controller-Steuerung mit zwei Sticks (Noahs Auftrag vom 23.12., v32)

- Auftrag Noah: Controller integrieren, sehr nach dem Prinzip von Descenders. Neu `src/game/gamepad.js` (reine Abbildung, in Node getestet), angebunden in `src/main.js` (`padFrame`). Das zuletzt benutzte Gerät gilt, die Tasten bleiben unverändert.

| Controller | Wirkung |
|---|---|
| RT, LT | treten und bremsen, stufenlos |
| Linker Stick | lenken, ganz zurück Manual, ganz vor Nose Manual; in der Luft drehen, Backflip, Frontflip |
| Rechter Stick | runter halten Hocke, loslassen pumpt, hochschnippen springt; in der Luft seitlich Whip |
| LB plus rechter Stick | Posen und Tabletop |
| LB und RB plus rechter Stick, LB plus X, Y, B | die übrigen neun Spezialtricks |
| RB, A, X, Y | driften, springen oder Lift, neu aufsetzen, Kamera |
| Ansicht, Menü, Steuerkreuz | Karte, Pause, Musik und nächstes Lied |

- Physik (`physics.js`), nur zusätzliche Eingaben, ohne sie rechnet alles wie vorher: `hopOnly` (Loslassen pumpt nur oder springt), `tweak` (Rad bis rund 50 Grad quer, kommt beim Loslassen zurück), `pose` (Pose, während Salto und Drehung weitergehen).
- Lenken ohne Tastenrampe, Lenkhilfe in Kurvenrichtung schwächer als mit Tasten (0,25 statt 0,6).
- Menüs, Rennliste, Radladen und Karte gehen ganz mit dem Controller. „Steuerung“ zeigt die Namen von Xbox, PlayStation oder Nintendo. Trennt sich der Controller beim Fahren, kommt die Pause. Vibration bei Landung und Sturz, abschaltbar (`talsturm_vibration`).
- Tests neu `tests/gamepad.test.mjs`, Prüfhilfe `tools/browser_pad.js` (Schein-Controller). Im Browser: 50 s Grathang und 45 s Endlos ohne Sturz, acht Tricks sauber gelandet, Lift, Karte, Laden, Pause, keine Konsolenfehler. Cache talsturm-v32. Bildzeit nicht neu gemessen, am Bild ändert sich nichts.

### 2026-12-23: Schwere Goldzeiten, Musikknopf, erste eigene Lieder (Noahs Auftrag vom 23.12., v31)

- Goldzeiten: Bisher kamen sie aus dem gemütlichen Autopiloten. Jetzt fährt ein Rennfahrer (neu `tools/renn_bot.mjs`, echte Physik, sieben Fahrstile je Strecke), der immer tritt und so spät wie möglich bremst. Gold ist seine beste sturzfreie Zeit mal 1,02, Silber mal 1,10, Bronze mal 1,22, alles in `src/trail/medals.js` (`MEDAILLEN=1 node tools/renn_bot.mjs` schreibt neu, nach jeder Änderung an Physik oder Strecke nötig). Gefahren mit dem Startrad. `tools/park_times.mjs` entfällt.

| Strecke | Gold vorher | Gold jetzt |
|---|---|---|
| Grathang | 4:12,4 | 3:01,7 |
| Wiesenflow oben | 4:43,2 | 3:54,3 |
| Kuhweide | 4:14,9 | 3:34,1 |
| Große Linie | 3:49,3 | 3:06,6 |
| Freeride | 5:28,5 | 4:14,1 |
| Wiesenflow unten | 4:46,6 | 4:01,8 |
| Sprunglinie | 4:52,1 | 4:05,9 |
| Wurzelwerk oben | 3:29,1 | 2:16,5 |
| Downhill oben | 3:18,1 | 2:07,4 |
| Wurzelwerk unten | 4:04,7 | 2:34,7 |
| Downhill unten | 3:49,6 | 2:16,7 |

- Musikknopf: Neben „Steuerung“ stehen zwei kleine Knöpfe, Musik an oder aus (Taste L) und nächstes Lied (Taste N). Der Titel erscheint kurz.
- Lieder (`src/game/music.js`): Eine Strecke kann ihr eigenes Lied haben, es setzt beim Losfahren und im Rennen ein. Ein Lied kommt frühestens nach drei anderen wieder, auch beim Überspringen. Beim freien Fahren 40 bis 90 s Ruhe zwischen den Liedern.
- Neu aus Gemini, nur Instrumente: „The Ridge Between Clouds“ (Grathang), „Wheels On The Trail“ (Wiesenflow oben), „Alpine Duality“ (überall). Danach war das Kontingent erschöpft, neun Strecken fehlen noch (siehe Offen).
- Tests: `tests/music.test.mjs` neu geschrieben, Goldzeiten in `tests/parklife.test.mjs` und `tests/race.test.mjs`. Cache talsturm-v31. Bildzeit nicht neu gemessen, am Bild ändern sich nur zwei Knöpfe.

### 2026-12-23: Neue Karte mit Sprung zu den Stationen, kein schwarzes Bild, neue Laubbäume (Noahs Auftrag vom 23.12., v30)

- Tasten: Die Hinweiszeile während der Fahrt ist weg. Unten links steht ein kleiner Knopf „Steuerung“, er hält das Spiel an und zeigt die Tasten (`index.html`, `src/main.js`, `src/ui/menu.js`).
- Schwarzes Bild: Einige Figuren hatten Flächen ohne Richtung (Normale null). Daraus wurden ungültige Bildpunkte, und die Nachbearbeitung auf Ultra verteilte sie über das ganze Bild. Jetzt werden die Richtungen beim Laden ergänzt (neu `src/render/normals.js`), der Stoff-Shader und die Nachbearbeitung fangen ungültige Werte ab. Auf Ultra vorher 74 von 300 Bildern mit ungültigen Werten, meist ganz schwarz, jetzt 0 von 400 (Mittelstation und Talstation, Prüfhilfe `tools/browser_schwarz.js`).
- Laubbäume (neu `src/render/laubbaum.js`, `florakit.js`): Die Kugel in der Mitte war die alte Krone. Buchen bestehen jetzt aus Stamm, Ästen und Blattkarten, auf allen Stufen. Kollision und Standorte unverändert.
- Karte (`src/ui/parkmap.js`, neu `src/ui/maplayout.js`): neu gezeichnetes Panorama mit Trails, Liften, Stationen, Hütten und Legende. Die Schilder suchen sich freie Plätze, `tests/karte.test.mjs` prüft, dass sich keine zwei überdecken.
- Sprung zu den Stationen (neu `src/trail/park/stops.js`, `src/game/parkplay.js`, `src/main.js`): Karte mit M öffnen, Station anklicken oder 1 bis 5 drücken (Gipfel, Mittelstation, Waldlichtung, Talstation, Sessellift). Geht auch aus der Gondel; ein laufendes Rennen wird dabei abgebrochen.
- Fehler gefunden, der seit v23 da war: Beim Mitfahren in Gondel und Sessellift blieb das Bild stehen (`park.camera is not a function`, ein Feld überdeckte die Methode gleichen Namens). Die Methode heißt jetzt `rideCam`, ein Test sichert das ab.
- Tests neu `tests/karte.test.mjs`, `tests/laubbaum.test.mjs`, `tests/normals.test.mjs`. Standbilder `docs/img/v30-karte.jpg`, `v30-laubbaum.jpg`. Cache talsturm-v30.
- Bildzeit im direkten Vergleich, v29 und v30 abwechselnd am selben Tag (120 Bilder, Fenster 1024 mal 768, Mittel und 95 %). Kein messbarer Verlust. Die Werte liegen in beiden Fassungen über den gestrigen, der Rechner war also insgesamt langsamer. Große Linie ist das Mittel aus zwei Läufen, die Buchen am unteren Wiesenflow (ab 2150 m) je ein Lauf:

| Stufe | Große Linie v29 | Große Linie v30 | Buchen v29 | Buchen v30 |
|---|---|---|---|---|
| Ultra | 33,8 / 49,4 ms | 33,4 / 48,2 ms | 29,9 / 43,2 ms | 27,3 / 43,0 ms |
| Hoch | 19,0 / 26,1 ms | 18,4 / 25,9 ms | 15,1 / 21,7 ms | 14,9 / 22,0 ms |
| Mittel | 19,0 / 25,3 ms | 19,3 / 26,8 ms | 16,1 / 23,8 ms | 10,7 / 14,8 ms |
| Niedrig | 9,7 / 15,5 ms | 8,8 / 14,5 ms | 9,2 / 16,3 ms | 9,0 / 16,3 ms |
| Sparsam | 8,5 / 13,0 ms | 8,5 / 12,1 ms | 6,7 / 9,3 ms | 4,8 / 7,9 ms |

### 2026-12-22: Musik, bessere Räder, einheitliche Ego-Sicht, kein Horrorschrei (Noahs Auftrag vom 22.12., v29)

- Schrei: Beide Schreie sind entfernt. Bei rund zwei von drei schnelleren Stürzen kommt ein kurzer, leiserer Schrecklaut, beim Aufschlag ein kurzes „au“ (CC0, `public/audio/QUELLEN.md`).
- Räder (neu `tools/blender_radteile.py`, `tools/blender_raeder.py` umgebaut): Kotflügel an allen Rädern entfernt. Alle Räder haben jetzt Stollenreifen, Laufräder mit Speichen, Bremsscheiben, Kassette, Schaltwerk, Kette, ein eigenes Cockpit mit Bremshebeln und Leitungen und einen neuen Sattel. `raeder.glb` 2,06 statt 0,44 MB.
- Ego-Sicht (`src/bike/rider.js`, `src/game/camera.js`): Griffe, Lenkermitte und Vorderrad liegen bei den vier Rahmenformen im Bild an denselben Stellen. Das Auge bleibt nahe seiner ruhigen Lage am Rad, auch im Salto und Manual; vorher wanderte es nach hinten und man sah abgeschnittene Ärmel. Vom Fahrer bleiben Arme und Hände im Bild. Handgelenke am Trikot beidseitig gleich.
- Musik (neu `src/game/music.js`): „Sun Over The Ridge“ läuft beim freien Fahren ab und zu, zuerst nach 15 bis 30 s, danach mit 1,5 bis 3 Minuten Ruhe. „Apex Momentum“ läuft in jedem Rennen. Pause und Menü blenden aus. Eigener Schalter „Musik“ in den Einstellungen (`talsturm_musik`), der Schalter für den Ton schaltet auch die Musik stumm. Beide Dateien zusammen 5,6 MB, erst bei Bedarf geladen.
- Tests neu `tests/music.test.mjs`. Prüfhilfe `tools/browser_raeder.js`. Standbilder `docs/img/v29-*.jpg`. Cache talsturm-v29.
- Bildzeit (Große Linie ab 2160 m, 160 Bilder, Fenster 1024 mal 768). Im Mittel bis 2 ms über v28, die 95-Prozent-Werte auf Ultra und Hoch höher (v28: 38,3 und 18,5 ms). Das eigene Rad kostet im selben Lauf ein und aus rund 0,9 ms (Ultra) und 0,2 ms (Hoch), die Spitzen bleiben auch ohne Rad. Ein Lauf mit v28 unter gleichen Bedingungen steht aus:

| Stufe | Mittel | 95 % | längstes |
|---|---|---|---|
| Ultra | 32,2 ms | 49,0 ms | 63,5 ms |
| Hoch | 16,9 ms | 24,0 ms | 31,8 ms |
| Mittel | 13,1 ms | 20,2 ms | 31,0 ms |
| Niedrig | 7,3 ms | 12,2 ms | 22,0 ms |
| Sparsam | 4,3 ms | 9,3 ms | 18,9 ms |

### 2026-12-22: Radladen, Rekorde, echte Figuren, echte Geräusche (Noahs Aufträge vom 19.12. und 22.12., v28, Etappe 5 von 5)

- Radladen (`src/render/shop3d.js`, `src/game/shop.js`, `src/bike/bikes.js`): neun Räder der erfundenen Marken Farnhart, Steinkar und Klapotetz in den Klassen Trail, Enduro, Downhill und Dirt, je drei Farben, dazu die „Legende“ (6.000 Münzen und Gold in allen elf Rennen). Drehpodest, Wandräder, Werte mit Unterschied zum eigenen Rad, Tastatur und Handy. Zugang klein im Titelmenü. Markennamen nur per Websuche geprüft.
- Vier Rahmenformen aus Blender (`tools/blender_raeder.py`, `public/models/raeder.glb`, 0,4 MB), `src/bike/bikemodel.js` färbt sie um und schreibt die Marke aufs Unterrohr. Achsen, Griffe und Pedale bleiben gleich, deshalb passt die Haltung.
- Werte wirken in der Physik (`bikeParams` in `physics.js`): Rollen, Federweg, Wendigkeit, Griff, Tricks. Das Startrad ist genau das bisherige Rad, Strecken und Medaillen bleiben gleich. Gemessen mit `tools/rad_vergleich.mjs`: rollend auf 15 % Gefälle 33,4 bis 37,7 km/h, Umlegen 0,26 bis 0,35 s, Drehung in der Luft 280 bis 373 Grad je Sekunde, harte Landung ab 3,6 bis 6,0 m/s. `RAD=<id>` lässt die Bots mit einem Rad fahren: alle neun Räder ohne Sturz durch den Grathang und über alle zehn Trails.
- Münzen fürs Fahren, Tricks, Rennen und neue Fundstücke. Rekorde je Modus (Punkte, beste Kombi, Weite im Endlos), Meldung „Neuer Rekord!“, Anzeige im Titelmenü. Alles lokal unter `talsturm_muenzen`, `talsturm_raeder`, `talsturm_rad`, `talsturm_rekorde`.
- Figuren aus Microsoft Rocketbox (MIT, `public/models/QUELLEN.md`): Gäste, Arbeiter, Mitfahrer und der Körper des Fahrers (`tools/blender_figuren.py`, `blender_koerper.py`). Andere Radfahrer treten und bewegen sich.
- Ton aus echten Aufnahmen (CC0, `public/audio/QUELLEN.md`): Reifen, Wind, Freilauf, Landungen, Jubel nach guten Tricks, Schrei beim Sturz.
- Hauptmenü: nur Endlos, Scirotrail und Rennen groß, Shop und Einstellungen klein rechts unten, Fundstücke in den Einstellungen.
- Tests neu `tests/shop.test.mjs`, `tests/sound.test.mjs`. Standbilder `docs/img/v28-*.jpg`. Cache talsturm-v28.
- Bildzeit (Große Linie ab 2160 m, 160 Bilder, Fenster 1024 mal 768), praktisch wie v27:

| Stufe | Mittel | 95 % | längstes |
|---|---|---|---|
| Ultra | 30,4 ms | 38,3 ms | 69,2 ms |
| Hoch | 15,5 ms | 18,5 ms | 31,6 ms |
| Mittel | 11,2 ms | 12,1 ms | 19,4 ms |
| Niedrig | 6,6 ms | 12,8 ms | 14,2 ms |
| Sparsam | 4,5 ms | 7,8 ms | 16,8 ms |

### 2026-12-22: Dichte Wiesen, neue Trailoberfläche, ruhiges Licht (Noahs Auftrag vom 19.12., v27, Etappe 4 von 5)

- Zuerst Last gesenkt: Bäume der ganzen Welt liegen in gemeinsamen Netzen (neu `src/render/treepool.js`), gezeichnet wird nur das Blickfeld, vier Feinheitsstufen nach Abstand. Gelände und Streifen sind in der Ferne gröber (`gridLod`). Große Linie ab 2160 m, vor dem neuen Gras gemessen: Ultra 9,8 statt 29,2 Millionen Dreiecke, Hoch 5,7 statt 14,5.
- Wiese (`src/render/meadow.js` neu): drei Ringe aus Graskacheln bis 165 m (Ultra), 120 m (Hoch), 85 m (Mittel), Niedrig 26 m, Sparsam ohne. Halme und Boden teilen dieselbe Farbformel, deshalb keine Kante.
- Strecke: Böden von Poly Haven (CC0), festgefahrene Erde auf der Fahrlinie und lose, steinige Erde am Rand, feuchte Stellen, auf Ultra kleine Steinchen (nur Bild, keine Physik). Moos am Waldrand läuft jetzt bis an den Streifen.
- Fehler behoben, der schon in v26 da war: Das grobe Gelände stach in Mulden als grüner Fleck durch die Strecke (`sinkUnderStrip`). Messpunkte im Park 3392 vorher, 20 jetzt (von 45073).
- Licht auf Ultra: neutrale Tonkurve, weniger Leuchten, schwächere Lichtstrahlen und Bewegungsunschärfe, hellere Schatten. Unter Ultra hellere Schatten im Wald. Nebelschwaden gehen weich in den Boden über.
- Stoffe (neu `src/render/fabric.js`): Jersey und Jeansstoff von Poly Haven für Fahrer, Arbeiter und Gäste.
- Tests neu `tests/wiese.test.mjs`, zwei neue in `tests/terrainmesh.test.mjs`. Messhilfe `tools/browser_probe.js`. Standbilder `docs/img/v27-*.jpg`. Cache talsturm-v27.
- Bildzeit an derselben Stelle wie bei v26 (Große Linie ab 2160 m, 160 Bilder, Fenster 1024 mal 768):

| Stufe | Mittel v27 | 95 % v27 | Mittel v26 | 95 % v26 |
|---|---|---|---|---|
| Ultra | 29,5 ms | 31,8 ms | 39,4 ms | 46,4 ms |
| Hoch | 16,1 ms | 21,2 ms | 21,0 ms | 24,1 ms |
| Mittel | 12,5 ms | 20,1 ms | 16,1 ms | 18,1 ms |
| Niedrig | 5,8 ms | 9,9 ms | 7,1 ms | 11,7 ms |
| Sparsam | 5,8 ms | 8,6 ms | 5,6 ms | 10,6 ms |

### 2026-12-21: Leben am Berg, Zeitrennen und Fundstücke (Noahs Auftrag vom 19.12., v26, Etappe 3 von 5)

- Menschen (`tools/blender_people.py`, `public/models/people.glb`, `src/render/people.js`, `guests.js`, `src/trail/park/guests.js`): 286 Gäste in 84 Gruppen, volle Terrassen (Bergrestaurant 86 Prozent), Schlangen an den Liften, Zuschauer an großen Sprüngen. Umgefahrene Gäste stehen wieder auf. Arbeiter nutzen dasselbe Modell.
- Andere Radfahrer (`src/trail/park/riders.js`): 14 auf den Trails und einer am Pumptrack; sie weichen an den Rand aus, wenn der Spieler kommt.
- Zeitrennen (`src/game/parkraces.js`, Bögen in `raceprops.js`): alle zehn Trails, Start fliegend am Bogen, zwei Zwischenzeiten, Bestzeit und Medaillen. Medaillen aus dem schnellen Autopiloten (`tools/park_times.mjs`). Menü „Rennen“ mit elf Strecken, `?mode=park&rennen=<id>`.
- Fundstücke (`src/trail/eggs.js`, `src/render/eggs.js`): 26 Szenen, im Scirotrail jede an festem Platz, im Endlos rund alle 400 m eine. Sammlung im Menü, gemerkt unter `talsturm_funde`.
- Tests neu `tests/parklife.test.mjs`. Standbilder `docs/img/v26-*.jpg`. Cache talsturm-v26.
- Bildzeit (Große Linie ab 2160 m, 160 Bilder, Mittel und 95 %): Ultra 39,4 und 46,4 ms, Hoch 21,0 und 24,1, Mittel 16,1 und 18,1, Niedrig 7,1 und 11,7, Sparsam 5,6 und 10,6. Andere Stelle als bei v25, deshalb nicht direkt vergleichbar.

### 2026-12-21: Berg aus einem Guss, Downhill mit Riesendrops und Steinfeldern (Noahs Auftrag vom 19.12., v25, Etappe 2 von 5)

- Auftrag Noah: Was sind die Einkerbungen und Stufen? Sie wirken nicht echt. Downhill ist langweilig, es braucht Riesendrops und Steine. Der Berg soll nicht abwechselnd steil und gerade sein, sondern „ein wilder Berg, der gezähmt wurde“.
- Antwort: Die Einkerbungen waren die Drops und Stufen. Der Trail wurde dort nur auf seiner eigenen Breite abgesenkt, der Hang daneben blieb hoch, so entstand ein Graben. Jetzt sind sie Kanten im Hang: Der Hang fällt links und rechts mit, die Stirn ist ein Felsband, große Brocken rahmen die Landung (`features.js`, `terrain.js`, `parkterrain.js`, neu `src/terrain/ledgerocks.js`).
- Downhill in allen Welten: Drops 3 bis 5,5 m in schwarzen Drop-Zonen, größere Steinfelder, dichtere Wurzeln, neue Steilrinne (`chute`).
- Berg im Scirotrail (`park.js`, `parkterrain.js`): Übergänge zwischen steil und flach über 150 m statt Knick, Gegensatz auf 60 Prozent, Rücken und Rinnen in der Falllinie, Felsgruppen auf den Rücken. Höhen der Plätze unverändert.
- Fels: grau statt weiß, keine Streifen auf senkrechten Stirnen (`biome.js`, `groundmat.js`, `terrainmesh.js`).
- Werkzeug: `trail_bot` und `park_bot` rechnen auf mehreren Kernen (`tools/pool.mjs`, `CORES` begrenzt), `park_bot` 21 statt rund 100 s bei gleichem Ergebnis.
- Vergleichsdaten `endless-features.json` neu (Trail ändert sich gewollt), drei Tests an Felsbänder angepasst.
- Standbilder `docs/img/v25-berg.jpg`, `v25-riesendrop.jpg`, `v25-steinfeld.jpg`. Cache talsturm-v25.
- Kleiner Fehler behoben: War das erste Bild älter als der Spielstart, wurde die Bildzeit negativ und das Spiel konnte im Scirotrail beim Start stehen bleiben (`src/main.js`).
- Prüfung: siehe Stand. `park_bot`: alle zehn Trailstücke ohne Sturz; `trail_bot`: alle 19 Prüfungen grün (vorsichtig 0 Stürze, hart 255 von 255 Landungen sauber, 35 von 35 Drops, 42 Gabeln); Grathang hart 4:05,17, vorsichtig 4:14,37, Medaillen bleiben.
- Bildzeit im Downhill unten ab 430 m (180 Bilder mit Autopilot, Fenster 1024 mal 768, CPU plus Warten auf die Grafikkarte). An fünf Stellen im stehenden Bild gleich teuer wie die Online-Fassung v24 (Hoch 15,6 bis 21,6 gegen 14,3 bis 20,7 ms):

| Stufe | Mittel | 95 % | längstes | Auflösung |
|---|---|---|---|---|
| Ultra | 38,3 ms | 43,4 ms | 70,2 ms | 2,0 |
| Hoch | 16,7 ms | 19,3 ms | 28,9 ms | 2,0 |
| Mittel | 12,6 ms | 14,4 ms | 20,6 ms | 1,6 |
| Niedrig | 6,5 ms | 15,2 ms | 22,4 ms | 1,25 |
| Sparsam | 5,6 ms | 9,6 ms | 21,2 ms | 1,0 |

- Befund: Im Wald des Scirotrails zeichnet schon Hoch rund 10 Millionen Dreiecke (Fichten). Wird in v27 zusammen mit dem Gras angegangen.

### 2026-12-19: Ego-Sicht dreht bei Saltos und Drehungen mit, kein Helmrest mehr (Noahs Auftrag vom 19.12., v24, Etappe 1 von 5)

- Auftrag Noah: bei Saltos und Drehungen eine ordentliche Ego-Sicht wie bei Gipfelsturm, nur die Tricks auf 1 bis 0 von außen, und nur wenn Ego eingestellt ist; bei hohem Tempo sah man einen Teil des Helms. Entwurf für alle Etappen `docs/superpowers/specs/2026-12-19-talsturm-v24-design.md` (Strecke und Downhill, Leben, Rennen und Easter Eggs, Ultra, Shop und Bestwerte folgen).
- Kamera (`src/game/camera.js`): In der Luft blendet die Ego-Sicht ab rund 20 Grad Flip oder Drehung zur Lage des Rahmens über (voll ab rund 50 Grad, rein schnell, raus in rund 0,5 s nach der Landung). Man sieht den Salto und die 360 aus dem Kopf, Lenker und Hände bleiben im Bild. Die Verfolgerkamera übernimmt nur noch bei Spezialtricks; vorher übernahm sie schon bei Flips über 110 Grad. Im Modus Verfolger bleibt alles wie bisher.
- Helm (`src/bike/rider.js`, `src/main.js`): Neben der Kugel um die Kamera schneidet eine zweite Kugel (0,55 m) um das Auge Helm und Schirm weg. Bei Tempo sitzt die Kamera bis 0,26 m neben dem Auge, dann ragte der Schirm als grüner Bogen ins Bild.
- Geprüft im Browser (Seed 7, großer Table bei 899 m): 360 mit Ego, Kamera dreht mit, saubere Landung, Rückblende in 0,5 s; Tailwhip auf 1 von außen; Verfolger unverändert. `npm test` 201 von 202 (nur der Zeittest `ground()` unter Last), `bike_metrics` 14 von 14, Bau ohne Fehler. Physik unverändert, Bots deshalb nicht neu.
- Standbilder `docs/img/v24-ego-360.jpg`, `v24-ego-tempo.jpg`. Cache talsturm-v24.
- Offen: An den Ärmeln sieht man in der Drehung den Schnittrand des Stoffs.

### 2026-12-17: Bikepark Scirotrail (Noahs Auftrag vom 17.12., v23, Teil 3 von 3)

- Auftrag Noah: ein Berg, „komplett realistisch aufgebaut“, wie ein echter Bikepark, mit Liften, verschiedenen Trails ohne Wechsel mitten im Trail (nur an Plätzen), Karte auf M mit Animation, Restaurants, Liftstationen und Arbeitern, die sich immer gleich bewegen; fährt man in einen hinein, stürzen beide. Name „Scirotrail“. Noahs Wahl: rund 1.000 Höhenmeter, Gondel und Sessellift, Lifte zum Mitfahren und mit der Leertaste überspringbar, Pumptrack und Übungsbereich, in Etappen gebaut. Entwurf `docs/superpowers/specs/2026-12-17-scirotrail-design.md`.
- Stufe 1 Berg (Commit b242562, `src/trail/park/`, `src/terrain/parkterrain.js`, Menüpunkt „Scirotrail“, `?mode=park`): Berg mit rund 990 Höhenmetern über 3,5 km, vier Plätze (Gipfel, Mittelstation, Waldlichtung, Tal) mit Wegschildern, zehn Trailstücke in Schwierigkeitsfarben: vom Gipfel Wiesenflow (grün), Kuhweide (blau), Große Linie (rot), Freeride (schwarz) zur Mittelstation, von dort Wiesenflow und Sprunglinie ins Tal, Wurzelwerk (rot) und Downhill (schwarz) über die Waldlichtung ins Tal. Ein Trail wechselt nur an Plätzen. Wald nach Höhenzonen. Neu `tools/park_bot.mjs` und `tools/park_check.mjs`.
- Stufe 2 Lifte (Commit 437755f): Gondel in zwei Sektionen (Tal, Mittelstation, Gipfel) und Sessellift (Tal, Waldlichtung) mit Stationen, Stützen, Seilen und umlaufenden Kabinen. An der Talstation Leertaste: einsteigen, Kamera sitzt in der Kabine, Leertaste überspringt. Stationen und Stützen sind Hindernisse.
- Stufe 3 Karte (Commit dc672c2): M holt die Karte gefaltet aus der Tasche, klappt sie auf und hält sie mit beiden Händen (Panorama mit Relief, Wald, Trails in Farben, Liften, Plätzen, eigener Lage); M steckt sie ein. Geht auch in der Gondel.
- Stufe 4 Leben am Berg (neu `src/trail/park/places.js`, `crew.js`, `skillpark.js`, `src/render/crew.js`, `parkprops.js`): Gipfelhütte, Bergrestaurant, Talrestaurant und Trailbau-Stadel aus den Dorfmodellen, mit Namensschild, Terrasse (Biertische, Bänke, Sonnenschirme) und Radständern. 14 Arbeiter auf festen Wegen: Liftpersonal an den Stationen, Kellner zwischen den Tischen, Bautrupps im Tal, einer am Trailbau-Stadel und vier Trailarbeiter am Rand von Wiesenflow, Kuhweide, Wurzelwerk und Downhill (rechen, schaufeln, schauen), alle im gleichen Takt hin und her mit Pause am Ende. Fährt man einen an (ab 1,5 m/s), stürzt der Fahrer mit „Gegen einen Arbeiter gefahren“, der Arbeiter fällt um, bleibt rund 3 s liegen und steht wieder auf. Im Tal ein Pumptrack (Oval mit Anliegern und Wellen) und eine Übungslinie mit zwei Tables (0,45 und 0,7 m) auf eigenem feinem Bodennetz. Häuser, Tische und Arbeiter sind Hindernisse, Bäume und Steine halten Abstand zu den Häusern.
- Prüfung: siehe Stand. `park_bot`: alle zehn Trailstücke ohne Sturz und ohne fremden Weg. Im Browser: Zusammenstoß mit Arbeiter löst beide Stürze aus, Pumptrack und Übungslinie ohne Sturz befahrbar, keine Konsolenfehler.
- Bildzeit je Bild an der Einfahrt ins Tal (Restaurant, Pumptrack, Lifte und Arbeiter im Bild, 300 Bilder, Fenster 1024 mal 768, CPU plus Warten auf die Grafikkarte; das erste Bild nach dem Laden braucht 90 bis 500 ms für die Shader):

| Stufe | Mittel | 95 % | Auflösung |
|---|---|---|---|
| Ultra | 24,1 ms | 24,9 ms | 2,0 |
| Hoch | 10,8 ms | 11,7 ms | 2,0 |
| Mittel | 7,9 ms | 8,8 ms | 1,6 |
| Niedrig | 2,8 ms | 3,6 ms | 1,25 |
| Sparsam | 2,2 ms | 3,2 ms | 1,0 |

- Standbilder `docs/img/scirotrail-gipfelhuette.jpg`, `scirotrail-tal.jpg`, `scirotrail-uebungslinie.jpg`, `scirotrail-arbeiter-sturz.jpg`. Cache talsturm-v23.
- Offen: Noahs Testfahrt (siehe Offen).

### 2026-12-17: Ego-Sicht als Standard und Ultra mit Fotomaterialien (Noahs Auftrag vom 17.12., v22, Teil 1 von 3)

- Auftrag Noah (Teil 1 und 2 von drei): Ego-Sicht als Standard, auch beim Sturz, außer man stellt um; Ultra „deutlich“ schöner mit echten Lichteffekten, realistischen Reifen, schöneren Häusern, Bäumen und Bergen, nur auf Ultra. Teil 3, der Bikepark „Scirotrail“, folgt in eigenen Etappen.
- Ego-Sicht (`src/game/camera.js`, `src/bike/rider.js`, `src/main.js`, Commit 410bdba): Kamera startet in der Ego-Sicht (gemerkt unter `talsturm_kamera`, C schaltet um). Beim Sturz bleibt das Auge im Kopf der Puppe: Blick aus Kopfbewegung und Oberkörper, Neigung begrenzt, Horizont rollt mit, nie unter den Boden. Das Menü fährt im Hintergrund weiter mit der Verfolgerkamera. Ton liegt jetzt auf T (M wird die Karte).
- Ultra (neu `src/render/ultra.js`, `src/render/ultraflora.js`, Commit 347172b): freie CC0-Materialien von Poly Haven und ambientCG (Quellen in `public/textures/ultra/QUELLEN.md`, rund 11 MB, nur auf Ultra geladen): Erde, Waldboden, Gras und Fels im Boden, Bretter, Putz, Stein, Schindeln und Rinde auf Häusern und Stämmen, jeweils mit Farbe, Normalen und Rauheit, dreiseitig projiziert und ab 140 bis 260 m ausgeblendet. Himmelslicht aus einem HDR-Panorama (Spiegelungen und weiches Umgebungslicht). Fichten und Buchen in der Nähe als Kartenbäume mit echten Nadel- und Blattbildern, Schatten durch die Blätter und Licht, das durch das Laub scheint. Fernberge mit 2,8-fach feinerem Netz und zusätzlichen Graten.
- Reifen (alle Stufen): dunkles Gummi mit Staub auf Lauffläche und Flanke, matt mit leichtem Glanz.
- Bildzeit je Bild am Dorf (Seed 7, Fenster 1024 mal 768, Pixeldichte 2, Rechner unter Last durch die Bots): Ultra 37,3 ms im Mittel, 95 % 40,2 ms (Kartenbäume rund 4 bis 7 ms, Nachbearbeitung rund 14 ms wie bisher); Hoch 7,7 ms, 95 % 10,0 ms. Mittel, Niedrig und Sparsam nicht neu gemessen, dort ändert sich nur das Reifenmaterial. Ultra ist damit klar eine Stufe für starke Rechner.
- Prüfung: `npm test` 201 von 202 (nur der Zeittest `ground()` unter fremder Last), `bike_metrics` 14 von 14, `trail_bot` alle 19 Prüfungen grün und unverändert (vorsichtig 0 Stürze, hart 267 von 267 Landungen sauber, 42 Gabeln), Grathang unverändert (hart 4:05,02, vorsichtig 4:14,35), Bau ohne Fehler, keine Konsolenfehler.
- Standbilder `docs/img/v22-ultra-dorf.jpg`, `v22-ultra-wald.jpg`, `v22-ego-sturz.jpg`. Cache talsturm-v22.
- Offen: Noahs Testfahrt am starken Rechner (Ist Ultra schön genug? Flüssig genug? Fühlt sich die Ego-Sicht im Sturz gut an oder wird einem übel?). Nächster Teil: Scirotrail.

### 2026-12-16 und 17.12.: Echte Stürze, klare Ego-Sicht, Höfe und Dörfer aus Blender (Noahs Auftrag vom 16.12., v21)

- Auftrag Noah: „Mach jetzt mal ordentliche Stürze, mach mit Blender wirklich gute Modelle für die Häuser und mehrere Dinge rundherum, die schön sind, aber es sollte nicht überall Dörfer geben und Häuser, sondern eher nur vereinzelt, und halt teilweise größere Dörfer, auch mit Kirche und so. Mach jetzt auch eine ordentliche Ego-Perspektive, bei der man nicht noch Teile des Skins sieht, und die auch bei Jumps dann noch klar bleibt.“
- Stürze (neu `src/bike/crash.js`, `physics.js`, `pose.js`, `rider.js`, `main.js`): Das Rad wird beim Sturz ein eigener starrer Körper mit Lage, Drehung und Kontaktpunkten (Felgen, Lenkerenden, Pedale, Sattel). Je nach Grund überschlägt es sich über den Lenker, kippt nach hinten oder rutscht seitlich weg, schlägt auf, springt und rollt aus. Der Fahrer löst sich und fliegt als Puppe mit Gelenken weiter; Gelenke drücken ihn nicht mehr mit Schwung auseinander (Puppe kam vorher nicht zur Ruhe). Bei jedem Aufschlag Staub und ein dumpfer Schlag, kurz Zeitlupe, die Kamera folgt der Puppe von oben. Eingefederte Reifen werden beim Start des Sturzes aus dem Boden gehoben.
- Ego-Sicht (`camera.js`, `rider.js`): Schultern, Hals und Helm werden in einer Kugel um das Auge weggeschnitten (nur im Bild, der Schatten bleibt ganz), Hände und Lenker bleiben sichtbar. In der Luft folgt der Blick der Flugrichtung, die Neigung ist begrenzt (38 Grad nach unten, 10 nach oben), der Horizont bleibt ruhig. Bei Flips über 110 Grad, Spezialtricks und Sturz übernimmt die Verfolgerkamera.
- Dorfmodelle (neu `tools/blender_dorf.py`, `public/models/dorf.glb`, 4,1 MB, rund 72.000 Dreiecke mit eingebackener Umgebungsverdeckung): Bauernhof mit Stall, Balkon und Blumen, zwei Wohnhäuser, Gasthof, Kirche mit Zwiebelturm, Uhren, Laterne, goldenem Kreuz, Friedhofsmauer und Gräbern, Kapelle, Heustadel, Brunnen, Holzstoß, Maibaum, Bank, Wegkreuz, Zaun.
- Verteilung (neu `src/terrain/village.js`, `terrain.js`, `forms.js`): rund alle 0,7 bis 1,6 km eine Stelle, die Hälfte Einzelhöfe, drei Zehntel Weiler mit Kapelle, ein Fünftel Dörfer mit Kirche, Gasthof und Maibaum. Nie in Rotfels, nur auf Wiese, nie auf der Rennstrecke; passt eine Stelle nicht, rückt sie bis 500 m weiter oder fällt aus. Gemessen auf 18 km: 8 Stellen (rund eine je 2,3 km), davon ein Dorf mit Kirche. Unter jedem Gebäude wird der Hang eben (5 m weicher Rand), Höfe stehen auf einer Lichtung (9 m ohne Bäume), Gebäude sind Hindernisse. Die alten Heustadel und Almhütten aus Code stehen nicht mehr frei herum, Heumandl und Schrägzäune sind seltener.
- Prüfung: `npm test` 201 von 202 (nur der Zeittest `ground()` unter fremder Last; direkt gemessen 115 statt 103 ms mit und ohne Dörfer), neu `tests/village.test.mjs` (Häufigkeit, Abstand, Rotfels, ebene Fläche, keine Bäume, Kollision, Reihenfolge), `tests/alm.test.mjs` angepasst, `tests/sink.test.mjs` misst am tiefsten Punkt des Rads; `bike_metrics` 14 von 14; `trail_bot` alle 19 Prüfungen grün und unverändert (vorsichtig 0 Stürze, hart 267 von 267 Landungen sauber, 42 Gabeln); Grathang unverändert (hart 4:05,02, vorsichtig 4:14,35); Bau ohne Fehler.
- Bildzeit je Bild am Dorf mit Kirche (Seed 7, 350 Bilder mit Autopilot, CPU plus Warten auf die Grafikkarte), gemessen während die Bots liefen und iCloud abglich, deshalb über den Werten von v20. Das Dorf selbst kostet auf Hoch im selben Lauf abwechselnd ein und aus rund 0,8 ms:

| Stufe | Mittel | 95 % | längstes |
|---|---|---|---|
| Ultra | 22,7 ms | 25,9 ms | 37,9 ms |
| Hoch | 16,9 ms | 21,9 ms | 28,8 ms |
| Mittel | 11,1 ms | 13,7 ms | 17,0 ms |
| Niedrig | 5,3 ms | 7,2 ms | 12,6 ms |
| Sparsam | 4,1 ms | 5,2 ms | 7,3 ms |

- Standbilder `docs/img/v21-dorf-kirche.jpg`, `v21-hof.jpg`, `v21-hof-trail.jpg`, `v21-ego-sprung.jpg`, `v21-sturz.jpg`, `v21-sturz-liegen.jpg`. Cache talsturm-v21.
- Offen: Noahs Testfahrt (Sind die Stürze wuchtig genug und nicht zu lang? Bleibt die Ego-Sicht im Sprung klar? Gefallen Höfe und Dorf, sind es zu wenige oder zu viele?). Bildzeit ohne fremde Last neu messen. Am Rand einer ebenen Fläche entsteht am Hang ein kleiner Absatz wie eine Terrasse.

### 2026-12-16: Neuer Helm (Noahs Auftrag vom 16.12., v20)

- Auftrag Noah: „Ja, Helm neu“ (Folgeschritt zu v19, der alte Helm hatte Streifen mit Stufen, eine aufgemalte Gesichtsöffnung und eine orange Brille).
- Neu `tools/blender_helmet.py`, von `tools/blender_rider.py` eingebunden: Fullface-Schale mit echter Gesichtsöffnung (Rand auf eine runde Kontur gezogen), Innenschale mit Polstern und Gummirand, Kinnbügel mit Gitter, Lüftungen als Mulden (Stirn, Kuppel, hinten, Kinn). Im Helm ein Kopf mit Nase und Kinn, unter der Brille sichtbar. Schirm als dünne Platte entlang der Stirn mit zwei Schrauben an den Schläfen. Brille mit getöntem Glas (oben violett, unten grünlich, spiegelnd), rundem Rahmen mit Haltern in Farnlicht und Band außen um den Helm. Lackierung je Eckpunkt mit weichen Kanten: Kopfteil Papier, breiter Farnbogen, Unterteil und Kinnbügel im Grün des Trikots. Umgebungsverdeckung wie beim Stoff eingebacken.
- Helm 14.400 statt 3.676 Dreiecke, Fahrer 49.519, `rider.glb` 4,3 statt 3,5 MB.
- Bildzeit je Bild (Seed 7 ab 400 m, 380 Bilder mit Autopilot, Fenster 1024 mal 768, Fahrer alle 20 Bilder ein und aus; iCloud-Abgleich lief mit voller Last):

| Stufe | Mittel | 95 % | Auflösung | Fahrer kostet |
|---|---|---|---|---|
| Ultra | 17,3 ms | 22,2 ms | 2,0 | rund 0,2 ms |
| Hoch | 8,9 ms | 11,1 ms | 2,0 | unter der Messschwankung |
| Mittel | 6,4 ms | 10,6 ms | 1,6 | rund 0,1 ms |
| Niedrig | 2,6 ms | 6,3 ms | 1,25 | rund 0,2 ms |
| Sparsam | 1,8 ms | 3,0 ms | 1,0 | rund 0,2 ms |

- Prüfung: siehe Stand; Haltungstest mit dem neuen Modell grün. Standbilder `docs/img/v20-helm-vorn.jpg`, `v20-helm-hinten.jpg`, `v20-fahrer.jpg`. Cache talsturm-v20.
- Offen: Noahs Testfahrt. Die Farbkanten am Farnbogen sind leicht weich und an schrägen Stellen etwas unruhig (Farben je Eckpunkt, keine Textur).

### 2026-12-16: Fahrer mit echtem Stoff und natürlicheren Armen (Noahs Auftrag vom 16.12., v19)

- Auftrag Noah: Meshy erlaubte im kostenlosen Test keinen Download, deshalb „das Modell in Blender extrem verbessern, mit realistischem Gewand mit Falten, realistischen Arm-Bewegungen“. Kein KI-Modell gekauft.
- Neu `tools/blender_cloth.py`: Körper, Trikot und Shorts entstehen in A-Haltung (Arme schräg nach unten, Beine gestreckt). Eine Kopie des Spiel-Skeletts zieht sie in 40 Bildern in die Fahrhaltung, Blenders Stoffsimulation lässt den Stoff dabei fallen und stauen (Kollision mit dem Körper, Stecknadeln an Kragen, Bündchen, Bund und halb am Saum). Ergebnis bei Bild 58: Falten an Ellbogen, Bauch, Rücken, Hüfte und Knie. Danach feines Rauschen geglättet, ausgedünnt, Körper unter den Stoff gedrückt und verdeckte Flächen entfernt (Rand zwei Ringe zurückgenommen, damit er nicht zerfranst), Umgebungsverdeckung aus Cycles in die Eckpunktfarben gebacken (tiefe Falten dunkler). Farben je Eckpunkt mit weichen Kanten: Passe in Farnlicht, Farnstreifen an den Bündchen, dunkler Kragen, Saum und Seitennaht.
- `tools/blender_rider.py`: nutzt das neue Gewand; Handschuhe, Knieschoner, Schuhe und Helm bleiben aus Code, die Hüfttasche entfällt. `RIDER_OLD=1` baut zum Vergleich den alten Fahrer. Gewichte des Körpers aus Blenders Wärmeverteilung, die Kleidung übernimmt sie. Ein Lauf dauert rund 6 Minuten. Fahrer 39.106 statt 12.716 Dreiecke, `rider.glb` 3,5 statt 0,98 MB.
- Spiel (`src/bike/rider.js`): eigenes Stoffmaterial für Trikot und Shorts (beidseitig, feines Strickmuster als Normalen aus den UV, weicher Glanz am Rand).
- Arme (`src/bike/pose.js`): Schlüsselbeine folgen den Händen ein Stück, die Ellbogen gehen beim Einfedern, Abfangen, Pumpen und in der Luft nach außen und unten, der Oberkörper dreht leicht mit Lenker und Kurve.
- Bildzeit je Bild mit Fahrer (Seed 7 ab 400 m, 400 Bilder mit Autopilot, Fenster 1024 mal 768, Pixeldichte 2, Fahrer alle 20 Bilder ein und aus, ohne fremde Last):

| Stufe | Mittel | 95 % | Auflösung | Fahrer kostet |
|---|---|---|---|---|
| Ultra | 16,4 ms | 17,1 ms | 2,0 | rund 0,2 ms |
| Hoch | 8,4 ms | 10,2 ms | 2,0 | unter der Messschwankung |
| Mittel | 6,2 ms | 9,8 ms | 1,6 | unter der Messschwankung |
| Niedrig | 2,0 ms | 3,4 ms | 1,25 | rund 0,4 ms |
| Sparsam | 2,2 ms | 3,4 ms | 1,0 | rund 0,3 ms |

- Prüfung: `npm test` 197 von 198 (nur der Zeittest `ground()` unter fremder Last, Bots liefen parallel), `bike_metrics` 14 von 14, `trail_bot` alle 19 Prüfungen grün (vorsichtig 0 Stürze, hart 267 von 267 Landungen sauber, 42 Gabeln), Grathang unverändert (hart 4:05,02, vorsichtig 4:14,35), Bau ohne Fehler. Haltungstest (Hände und Füße unter 1 cm an Griff und Pedal) mit dem neuen Modell grün.
- Standbilder `docs/img/v19-fahrer-seite.jpg`, `v19-fahrer-vorn.jpg`, `v19-fahrer-nohander.jpg`. Cache talsturm-v19.
- Offen: Noahs Testfahrt (Wirkt der Stoff echt? Sind die Arme natürlich? Ellbogen zu weit draußen?). Helm seit v20 neu. Saum rutscht im Sitzen hinten etwas hoch, darunter sieht man das dunkle Unterhemd.

### 2026-12-15: Grafikstufen wie bei Gipfelsturm, Blumenwiese und Almen (Noahs Auftrag vom 15.12., v18)

- Auftrag Noah: Umgebung interessanter, vor allem die Blumenwiese; endlich das gute Fahrermodell; Grafikstufen, die sich wie bei Gipfelsturm dem Laptop anpassen, aber fest bleiben, wenn man sie selbst wählt, von viel niedriger bis viel schöner als bisher.
- Grafikwahl (`src/graphics.js`, Menü „Grafik“ im Titel und in der Pause): Auto plus Ultra, Hoch, Mittel, Niedrig, Sparsam. Auto rät die Stufe aus Grafikkarte, Kernen und Speicher, regelt unter 50 Bildern je Sekunde die Auflösung herunter (nie unter die echte Auflösung), senkt bei anhaltend unter 40 Bildern die Stufe, merkt sie sich (`talsturm_grafik_auto`) und probiert nach langer guter Zeit eine Stufe höher (höchstens Hoch). Von Hand gewählt bleibt fest (`talsturm_grafik`), eine andere Stufe lädt neu. Ultra zeigt einen Hinweis, wenn es ruckelt. Test `tests/graphics.test.mjs`.
- Sparsam und Niedrig viel leichter: Gelände neben dem Trail gröber (Sparsam 1,5 m nah, 6 m fern), Trailstreifen gröber, kürzere Sicht, kein Nebel, gröbere Fernberge.
- Ultra viel schöner (`src/render/post.js`): Nachbearbeitung mit Umgebungsverdeckung, Lichtstrahlen, Bewegungsunschärfe bei Tempo, Tiefenunschärfe in den Trick-Kameras, Leuchten und Farbabstimmung. Auf Bildschirmen mit hoher Pixeldichte ohne Kantenglättung im Zwischenbild (kostete 11 ms).
- Blumenwiese (`src/render/meadow.js`): Graswiese aus echten Halmbüscheln um die Kamera (Ultra 52.000, Hoch 24.000, Mittel 9.000), Blumen in Flecken mit drei Köpfen je Büschel (Margerite, Arnika, Glockenblume, Klee, selten Mohn), Wind, Gegenlicht, auf Almen dicht, im Wald und in Rotfels kaum.
- Almen (`src/render/almforms.js`, `src/terrain/terrain.js`): Heustadel, Almhütten mit Steinsockel, roten Fensterläden und Bank, Heumandl und Schrägzäune aus Code, auf Wiesen neben dem Trail (Alm voll, Flow, Sprung und andere seltener, nie in Rotfels), als Hindernisse. Rund 3 bis 10 Gebäude, 15 bis 30 Heumandl je 6 km. Test `tests/alm.test.mjs`.
- Felsstruktur: Talflanken und Fernberge bekommen die Felstextur dreiseitig nach der Lage; Staub vor der Kamera wird durchsichtig, kein Leuchtfleck mehr.
- Bildzeit je Bild (Seed 7 ab 400 m, 400 Bilder mit Autopilot, Fenster 1024 mal 768, Pixeldichte 2, CPU plus Warten auf die Grafikkarte, im ausgeblendeten Fenster):

| Stufe | Mittel | 95 % | Auflösung |
|---|---|---|---|
| Ultra | 22,3 ms | 23,4 ms | 2,0 |
| Hoch | 9,5 ms | 9,8 ms | 2,0 |
| Mittel | 6,7 ms | 8,5 ms | 1,6 |
| Niedrig | 1,8 ms | 2,3 ms | 1,25 |
| Sparsam | 1,5 ms | 2,1 ms | 1,0 |

- Fahrermodell: nicht geändert. Für ein KI-Modell steht die Preisfrage an Noah noch aus (Regel: vorher Preis nennen).
- Standbilder `docs/img/v18-wiese-ultra.jpg`, `v18-alm-ultra.jpg`, `v18-sparsam.jpg`. Cache talsturm-v18.

### 2026-12-15: Echte Flüsse, schönere Welten und Hochpfade über die Bäume (Noahs Auftrag vom 14.12., v17)

- Auftrag Noah: Die Flüsse sehen komisch aus und sollen realistisch sein; die anderen Arten der Maps schöner; im Wald teilweise Routen über die Bäume mit Holzbrücken, auf denen man hoch hinauffährt und dann mit viel Schwung einen Riesensprung macht.
- Flüsse (Commit 9359869): geschwungener Bach mit Stufen, Kiesufer, Wasser mit Strömung, Spiegelung und Wildwasser.
- Welten (Commit 25e9a6d): Nebelschwaden und bedeckter Himmel im Nebelwald, Moos, dichte Wiesen mit Blumen, mehr Farn.
- Hochpfad (Commit 1c7035c, `src/trail/skyway.js`, `src/render/skydeck.js`): In Holz- und Waldabschnitten ab 230 m (nicht in Rotfels) läuft der Trail auf bis 250 m gerade. Ein 2,4 m breiter Holzsteg fällt dort nur mit 3 Prozent, der Hang darunter steiler, so steigt er bis 9,3 bis 10,5 m über den Boden und über die Kronen der Fichten daneben (sie wachsen dort niedriger, unter dem Steg steht kein Stamm). Oben eine Kuppe, dann eine Abfahrt mit 29 Grad, ein 12 m langer Kicker aus Holz (bleibt mindestens 0,9 m über dem Boden, Kante 2,3 bis 2,7 m hoch, 24 bis 28 Grad) und eine Stepdown-Landung aus Erde. Mit Geländer, Stützen alle 2,5 m und Kreuzstreben. Daneben eine 1,2 m breite Umfahrung am Boden. Neustart auf dem Steg setzt vor den Steg.
- Gemessen (Bot hart, 60 km): 11 Hochpfade, 11 von 11 sauber gelandet, 1,2 bis 1,6 s Luft, rund 12 bis 14 m/s an der Kante, Abflug genau an der Kante (Seed 7: Kante 1148,25, Abflug 1148,54). Aufprall im Mittel 6,9 (große Doubles 5,9, große Tables 4,9): spürbar, aber sauber. Steilere Landehänge machten es schlechter (man landet dann hinter dem Hang im Flachen), deshalb ist der Kicker flacher als bei großen Tables.
- Gabeln: Hochpfade in Holzabschnitten gehen vor, im Wald weicht der Hochpfad einer Gabel (und rückt im geraden Stück nach hinten, wenn er dort passt). 42 Gabeln auf 60 km (vorher 40).
- Prüfung: `npm test` 187 von 188 (nur der Zeittest `ground()` unter 300 ms schlägt fehl, weil eine andere Sitzung parallel rechnete, Last 7 bis 23; gemessen warm gleich schnell wie vorher, rund 90 ms je 100.000 Aufrufe), neu `tests/skyway.test.mjs`; `bike_metrics` 14 von 14; `trail_bot` alle 19 Prüfungen grün (vorsichtig 0 Stürze, hart 267 von 267 Landungen sauber und im Fenster, Anlauf 320 von 320, 42 Gabeln); Grathang unverändert (hart 4:05,02, vorsichtig 4:14,35); Bau ohne Fehler. Vergleichsdaten `endless-features.json` mit `tools/make_fixtures.mjs` neu (Trail ändert sich gewollt).
- Bildzeit je Bild auf dem Hochpfad (Seed 7 ab 1000 m, 600 Bilder, 1024 mal 768 Pixel, CPU plus Warten auf die Grafikkarte), unter fremder Last:

| Stufe | Mittel | 95 % | längstes |
|---|---|---|---|
| Ultra | 17,0 ms | 27,5 ms | 77,1 ms |
| Hoch | 12,4 ms | 21,4 ms | 76,9 ms |
| Mittel | 9,6 ms | 15,9 ms | 50,5 ms |
| Niedrig | 3,5 ms | 6,6 ms | 44,0 ms |
| Sparsam | 4,5 ms | 6,4 ms | 34,1 ms |

- Cache talsturm-v17.
- Offen: Noahs Testfahrt (Sehen die Flüsse jetzt echt aus? Gefallen die Welten? Ist der Hochpfad hoch genug, der Sprung groß genug, die Landung nicht zu hart? Hochpfade kommen rund alle 5 bis 6 km Wald vor, mehr ginge nur auf Kosten der Gabeln). Bildzeit ohne fremde Last neu messen.

### 2026-12-14: Canyons in Rotfels, besserer Fahrer, ruhigere Luftdrehung (Noahs Auftrag vom 10.12., v16)

- Auftrag Noah: das bessere Fahrermodell, seitliche Drehungen in der Luft weniger empfindlich, Rotfels-Berge viel größer, durch einen Canyon fahren und wieder hinaus, über einen Canyon und über einen Fluss springen, „einfach jetzt wirklich mal coole Landschaft“.
- Luftdrehung (Commit 0367235): Drehrate um die Hochachse 7,5 statt 9 rad/s, Anstieg weicher (5 statt 6 je s). Ein kurzes Antippen dreht weniger weit.
- Canyons (`src/terrain/canyon.js`, Commit a3c1478): In Rotfels führen Abschnitte (Flow, Sprung, Mega, Drop, Platten, Alm, ab 150 m und ohne enge Kurve) mit 62 Prozent Wahrscheinlichkeit in eine Schlucht. Die Wände wachsen über 50 m aus dem Boden, stehen 3,5 bis 7,5 m neben dem Fahrbereich (in Kurven 1,5 m weiter, damit die Kamera frei bleibt), sind 22 bis 52 m hoch, haben Buchten und einen Absatz auf halber Höhe; oben liegt eine Hochfläche, die 75 bis 125 m neben dem Trail in den Hang übergeht. Auf den Wänden stehen keine Bäume, Steine oder Pflanzen. Auf 60 km Bot-Strecke: 23,4 km Rotfels, davon 10,1 km in 44 Canyons.
- Sprünge über Schlucht und Fluss: Doubles in Rotfels springen über eine Lücke im Boden (Schlucht 9 bis 15 m tief mit Wasser am Grund, oder Fluss 2,4 m tief). Daneben führt eine 2 m breite Holzbrücke als Umfahrung, die 12 m früher einfädelt. Auf 60 km 15 Schluchten und 15 Flüsse, in Rotfels also rund alle 780 m einer. Die Lücke beginnt erst 0,8 m hinter der Kante, damit das Vorderrad beim Absprung nicht hineinschaut.
- Berge: Talflanken in Rotfels 1,8-fach höher und in Terrassen gestuft wie Tafelberge, Sandsteinschichten auf Wänden und Flanken nach der Höhe, Fernberge halb so viel höher.
- Fahrer (`tools/blender_rider.py`, Commit 2a5de58): Fullface-Helm aus einem Guss (Kinnbügel aus der Schale gezogen, Gesichtsöffnung, Brille mit Band, Schirm), Trikot mit breiten Schultern, Brustkorb, Falten an der Taille und Passe in Farnlicht, Ärmel mit Bizeps und Unterarm, Handschuhe mit vier Fingern um den Griff und Daumen darunter, Knieschoner vorn mit Riemen, Wade, Schuhe mit dicker Sohle und Klettriemen, weite Shorts in Olivgrau, Hüfttasche, kürzerer Hals. Weiter 19 Knochen, Haltung und Sturzpuppe unverändert. 12.716 statt 7.742 Dreiecke, `rider.glb` 0,98 MB.
- Befund beim Prüfen: `bypassAt` suchte Umfahrungen nur 12 m vor einem Hindernis, die Brücke beginnt aber 20 m davor (12 m plus 8 m Rampe). Fenster auf 20 m erweitert.
- Bildzeit je Bild (600 Bilder mit Autopilot in Rotfels, Seed 3, 1024 mal 768 Pixel, CPU plus Warten auf die Grafikkarte), gemessen während eine andere Sitzung Videos rechnete (Last 35 bis 60), deshalb deutlich über den Werten vom 10.12.:

| Stufe | Mittel | 95 % | längstes |
|---|---|---|---|
| Ultra | 19,4 ms | 31,1 ms | 66,1 ms |
| Hoch | 15,2 ms | 20,8 ms | 34,5 ms |
| Mittel | 14,1 ms | 23,6 ms | 67,4 ms |
| Niedrig | 6,5 ms | 12,4 ms | 21,2 ms |
| Sparsam | 6,2 ms | 13,3 ms | 23,5 ms |

- Fahrer und Rad kosten im selben Lauf abwechselnd ein und aus 0,8 ms je Bild (Hoch, 57.688 Dreiecke mit Schatten, rund 10.000 mehr als vorher). Ein Vergleich mit dem alten Stand unter gleicher Last steht aus.
- Standbilder `docs/img/fahrer-v16-seite.jpg`, `fahrer-v16-hinten.jpg`, `canyon-v16-schlucht.jpg`. Cache talsturm-v16.
- Offen: Noahs Testfahrt (Sind die Canyons groß genug? Fühlt sich der Sprung über Schlucht und Fluss gut an? Ist die Luftdrehung jetzt ruhig genug? Gefällt der Fahrer?). Bildzeit ohne fremde Last neu messen.

### 2026-12-10: Natürliche Bewegungen und lebendigeres Rotfels (Noahs Auftrag vom 10.12., v15)

- Auftrag Noah: Die Bewegungen wirken unnatürlich; die ganze Aufgabe nur dafür nutzen, sie natürlich zu machen, vom Treten über das Lenken bis zu Kurven ohne Knick. Dazu, wenn möglich, Rotfels weniger karg.
- Messung zuerst (`tools/motion_metrics.mjs`, Tastenfahrer auf 6 Strecken je 1.200 m): Gierbeschleunigung (Ruck in der Drehung) im Mittel 6,63 rad/s², Krümmungssprünge der Linie 0,093 je Meter. Nachher mit Joystick-ähnlicher Eingabe (`STICK=1`) 0,91 rad/s².
- Kurven (`line.js`, `course.js`): Die Richtung ändert sich jetzt über Übergangsbögen (Krümmung wächst und fällt weich, wie bei Straßen und Bahngleisen), statt sofort voll einzulenken. Krümmungssprünge im Mittel 0,037 statt 0,093 je Meter. An Gabelungen gehen die Höhen beider Wege weich ineinander über (vorher bis 4,8 cm Stufe am Wechsel).
- Lenken (`physics.js`, `input.js`, `main.js`): Die Drehung hat Trägheit (0,05 s), Rutschen und Gegenlenken setzen weich statt an harten Schwellen ein, die Haftgrenze baut sich langsamer ab als auf. Die Tasten wirken nach Haltedauer: kurz angetippt 35 Prozent, nach 0,7 s voll, danach glättet eine Feder ohne Überschwingen. Gierbeschleunigung im Mittel 2,36 statt 6,63 rad/s², ruckartige Richtungswechsel 0,34 statt 0,45 je Sekunde.
- Treten (`pose.js`, `rider.js`): Die Kurbel hat Schwung, läuft nach dem Treten aus und pendelt in die Grundstellung mit dem rechten Fuß vorn. Beim Treten wiegt sich das Rad leicht um die Aufstandslinie (im Wiegetritt bei wenig Tempo stärker), Hüfte und Oberkörper gehen gegen, der Körper wippt mit jedem Tritt. Beim Einlenken drückt der Fahrer kurz gegen (Gegenlenken aus der Änderung der Schräglage).
- Strecke: Gabelungen nur, wo im Umkreis von 15 m keine enge Kurve liegt; lange Sprünge (über 14 m Flug) nur auf fast gerader Linie, sonst landete man neben der Mitte.
- Rotfels (`render/rockforms.js`, `terrain/forms.js`): vier Sandsteintürme aus Code (schlanker Turm mit Deckstein, hoher Turm mit Absätzen, Tafelblock, gestapelte Blöcke), mit senkrechten Rinnen und Bändern in Creme, Orange und Rot, bis rund 25 m hoch, als Hindernisse mit Kollision. Dazu Wüstenbüsche statt Farn, Sandflecken und dunkle Schlieren im Boden, waagrechte Sandsteinschichten auf den Fernbergen (alle Grafikstufen) und klarere Luft.
- Steine liegen jetzt auch 30 m nach einer Mega-Linie mindestens 2 m neben dem Trail (der vorsichtige Bot kam aus einer Umfahrung mit 42 km/h zurück und traf einen Stein am Rand). Grathang-Medaillen aus der neuen harten Bot-Zeit 4:05,02: Gold 4:12,37, Silber 4:29,52, Bronze 4:54,02.
- Prüfung: siehe Stand. Bildzeit Hoch in Rotfels (240 Bilder mit Autopilot): Mittel 5,7 bis 10,8 ms, 95 Prozent 8,5 bis 15,9 ms, einzelne Spitzen beim ersten Zeichnen und Nachladen.
- Offen: Noahs Testfahrt (Fühlt sich Lenken jetzt weich und trotzdem direkt an? Wirkt das Treten echt? Sind die Kurven rund?). Rotfels hat noch einzelne Fichten.

### 2026-12-09: Fahrgefühl, Mega-Linien, Spezialtricks und Ego-Sicht (Noahs Auftrag vom 9.12., v14)

- Auftrag Noah: Fahren realistisch und weich wie bei Descenders, kein Wegdriften in Steilkurven, Driften nur mit Shift, Pumpen anders lösen, auf 1 bis 0 coole Tricks mit Rundum-Animation wie bei Gipfelsturm und mitgehender Kamera, gute Ego-Sicht, abwechslungsreiche Strecken mit viel größeren Sprüngen. Pumpen: Noah wählte Leertaste halten. Entwurf `docs/superpowers/specs/2026-12-09-talsturm-fahrgefuehl-trail-tricks-design.md`.
- Etappe A Fahren (Commit ff564f5): Ohne Shift halten die Reifen 30 Prozent mehr und das Hinterrad dreht kaum ein, Shift am Boden lässt das Hinterrad los (Drift). Leertaste halten federt ein, Loslassen hinter einer Kuppe pumpt, sonst Hop. Lenkhilfe glättet die Tasten in Kurvenrichtung, Zweige führen nicht mehr vor engen Kurven zurück.
- Etappe B Strecke (Commit b07b455): neue Abschnittsart Mega-Linie (24 bis 28 Prozent Gefälle, fast gerade, Tables und Doubles 2,8 bis 3,5 m hoch mit 8 bis 12 m Lücke, Anlauframpe bis 9 m, 70 m Anlauf, mindestens zwei je Abschnitt, Flug über 1,4 s). Wellen in Gruppen zu vier bis sechs zum Pumpen, gerade Stücke in Flow, Sprung, Drop, Platten und Alm. Neustart sucht bis 80 m zurück, Steine halten Abstand zu Hindernissen. Test `tests/megaline.test.mjs`.
- Etappe C Spezialtricks (Commit cf5078d, `src/game/specials.js`): zehn feste Abläufe auf 1 bis 0 nach dem Prinzip der Gipfelsturm-Spezialtricks: Tailwhip, Barspin, Tabletop, 360 Superman, Backflip No-Hander, Flatspin 360, Frontflip Can-Can, Backflip Tailwhip, Cork 720, Doppel-Backflip (700 bis 4.500 Punkte). Start nur, wenn die restliche Flugzeit reicht, sonst Meldung „Zu wenig Höhe“; zu früh gelandet heißt Sturz. Zeitlupe bis 0,4, Kamera umkreist, fährt seitlich mit oder schaut von unten, weich ein- und ausgeblendet. Der Rahmen dreht beim Tailwhip um das Steuerrohr, beim Barspin schweben die Hände über dem Lenker, bei Flips geht der Fahrer in die Hocke. Im Browser landen alle zehn Tricks auf einem Mega-Sprung sauber und zählen in der Kombi. Test `tests/specials.test.mjs`.
- Etappe D Ego-Sicht (Commit 7aa74a7, Taste C): Kamera knapp über und hinter dem Kopf, Kopf und Hals ausgeblendet, Vorderrad und Lenker unten im Bild, Blick weich aus Rahmen und Flugrichtung, Neigung halb mit der Schräglage, Bildwinkel 88 bis 94 Grad. Bei Sturz und Spezialtrick übernimmt die Verfolgerkamera.
- Offen: Noahs Testfahrt (Hält das Rad in Steilkurven? Fühlt sich Pumpen mit der Leertaste gut an? Sind die Spezialtricks gut erreichbar und lesbar? Passt die Ego-Sicht?). Der Fahrer ist weiter das Modell aus Stufe 2; ein neues, realistischeres Modell ist der nächste Schritt (für ein KI-Modell vorher Noah mit Preis fragen). Spezialtricks brauchen rund 0,6 bis 1,3 s Restflug, gehen also vor allem auf großen Tables und Mega-Linien. Cache talsturm-v14.

### 2026-12-09: Spielgefühl überarbeitet, schneller und steiler (Noahs Auftrag vom 9.12., v13)

- Steilkurve kippt nicht mehr (`physics.js`): Die Schräglage ist geteilt in den Anteil zum Boden und den Anteil, den die Querneigung des Anliegers trägt. Am Ausgang baut sich der Boden-Anteil langsam zurück, statt umzuschlagen. Gemessen: Schräglage zum Boden am Kurvenausgang 31 bis 42 Grad statt bis 66, im Browser in der Steilkurve bei Seed 3 höchstens 18 Grad. Commit abc401d.
- Fahrgefühl: Nur weiche, gut getroffene Landungen behalten ihren Schwung, flache verlieren Tempo; Pumpen stärker (PUMP 2,2); die Kamera weitet sich mit dem Tempo und federt leicht mit. Commit abc401d.
- Trail (`line.js`, `features.js`): Gefälle je Art höher (Flow 14 bis 19 %, Sprunglinie 17 bis 21 %, Platten 17 bis 22 %), kürzere Abschnitte mit mehr Richtungswechsel, dazu Wellen im Gefälle, sodass der Berg mal steiler, mal flacher wird. Lange Geraden gibt es nur noch in Sprunglinien, die steil auf große Tables führen. Sprünge wachsen mit dem Auslegungstempo (Tables bis rund 2,4 m, Doubles und Stepdowns höchstens 1,7 m, längere Landungen). Gleichgewichtstempo jetzt rund 34 km/h auf 15 % und 47 km/h auf 22 %.
- Zweige an Gabeln übernehmen die Querneigung eines Anliegers der Hauptlinie (vorher bis 8 cm Stufe). Das liegende Rad bremst auf steilem Hang stärker.
- Fahrer (`pose.js`, `rider.js`): Beim Pumpen federt er an der Vorderseite einer Welle ein und drückt das Rad an der Rückseite mit gestreckten Beinen weg; in der Kurve liegt das Rad schräger als der Körper, die Hüfte geht nach außen, das innere Knie nach außen, der Kopf bleibt waagrecht und schaut hinein.
- Bot und Autopilot fahren schneller (Flow 9, Sprunglinie 10, Alm 10 m/s). Grathang: harter Bot 4:02,03 statt 4:20, Medaillen neu daraus: Gold 4:09,29, Silber 4:26,23, Bronze 4:50,44.
- Prüfung: `npm test` 171 von 171; `node tools/bike_metrics.mjs` 14 von 14; `node tools/trail_bot.mjs` alle 18 Prüfungen grün (vorsichtig 0 Stürze, hart 213 von 213 Landungen sauber und im Fenster, Anlauf 221 von 221, 51 Gabeln); `COURSE=grathang node tools/trail_bot.mjs` grün (0 Stürze, 11 von 11, Zielzeit hart 4:02,03, vorsichtig 4:09,66); `npm run build` ohne Fehler. Vorlagen `endless-features.json` und `heights-seed3.json` neu erzeugt (Trail ändert sich gewollt). Commits abc401d, 654002c; Cache talsturm-v13.
- Offen: Noahs Testfahrt (Kippen behoben? Tempo und Steilheit richtig? Wald mit engen Kehren nicht zu schwer? Sind die neuen Medaillen erreichbar?).

### 2026-12-09: Weiche Landungen, drei Welten, Pumpen und Ton (Noahs Auftrag vom 9.12., v12)

- Landungen (`physics.js`): Nach einem Sprung dämpfen die Beine mit (Druck- und Zugdämpfung bis vierfach, klingt in 0,35 s ab), und bei sauberer Landung wird die Hälfte des Aufpralls genommen, davon 60 Prozent als Vortrieb. Gemessen auf Grathang und drei Endlos-Welten (20 Landungen über 0,4 s Luft): Einfedern im Mittel 59 statt 95 Prozent, kein Durchschlagen mehr im Mittel, Tempo nach 0,5 s ohne Bremsen im Mittel gleich statt minus 4,4 Prozent, Abheben nach der Landung 3 statt 6. Test `tests/landing.test.mjs`.
- Welten (`src/trail/biome.js`): Sommerwald, Rotfels (orange Sandsteinberge, karg, mehr Felsplatten und Drops, kaum Bäume) und Nebelwald (dunkel, dicht, 15 Prozent steiler, dichter Dunst). Jede Welt hält vier bis sieben Abschnitte, dann wechselt sie zufällig; über 300 m gleiten Bodenfarben, Talflanken, Fernberge, Himmel, Dunst, Baum- und Steindichte ineinander. Eigene Abschnittsnamen je Welt. Die Rennstrecke bleibt unverändert. Test `tests/biome.test.mjs`, Netzbau weiter unter 8 ms je Stück.
- Pumpen: Shift am Boden drückt; auf der Rückseite einer Welle schiebt das an, auf der Vorderseite bremst es, Dauerdrücken bringt nichts. Auf einer Wellenbahn rund 0,36 m/s je Welle. Test `tests/pump.test.mjs`.
- Ton (`src/game/sound.js`): Fahrtwind, Reifen je Boden, Freilauf-Surren beim Rollen, Rutschen, Landungen und Aufprall, alles aus Web Audio ohne Dateien. M schaltet, gemerkt unter `talsturm_ton`; stumm in Pause, Menü und im Hintergrund.
- Commits 676143f, 842c924, f3049c6, 1344aba; Cache talsturm-v12.

### 2026-12-09: Eigene Welt je Start, Starthaus, Lenker, Landung und Anlieger (Noahs Auftrag vom 9.12.)

- Endlos: Der Trail war schon je Start zufällig, aber Talflanken, Hangrelief und Fernberge hingen nicht vom Zufallswert ab, und der erste Abschnitt war immer ein blauer Flow. Jetzt hat jede Welt eigene Flanken (`valleyOff` in `line.js`, `valleyRise` mit Versatz), eigene Fernberge (`Sky` mit Zufallswert) und beginnt mit blauem Flow oder Alm. Die Rennstrecke bleibt unverändert (Versatz 0).
- Endlos-Start mit Starttor, Starthaus und zwei Fahnen (`buildStartProps` in `raceprops.js`), wie beim Rennen.
- Lenker: dreht jetzt sichtbar mit der Eingabe (rund 15 Grad bei 10 km/h, 7 Grad bei 40 km/h, langsam wie bisher aus der Gierrate), in der Luft beim Whip leicht. Die Hände folgen dem Lenker.
- Fahrer: fängt Landungen mit Armen und Beinen ab (gedämpfte Feder nach Aufprallstärke), in Kurven liegt das Rad schräger als der Körper, Hüfte leicht nach außen.
- Kamera: Richtung und Höhe weicher nachgeführt, sackt bei der Landung kurz mit ein, neigt sich leicht mit der Schräglage.
- Weiche Zwischenbilder: Das Bild mischt jetzt die Lage zwischen den letzten beiden Physikschritten (`lerpView` in `loop.js`). Vorher ruckelte es auf Bildschirmen mit 120 oder 144 Hz, weil je Bild mal null, mal ein, mal zwei Schritte liefen.
- Anlieger (Ursache des Wegrutschens): Anlieger haben rund 7 m Radius, die Lenkung erlaubte bei 30 km/h aber nur rund 10 bis 14 m, weil die Querneigung nicht mittrug. Jetzt trägt die Neigung zur Kurve hin (bis 30 Grad) die Kurve wie eine Steilkurve, und quer stützt der Boden entlang seiner Normale. Messung mit einem Tastenfahrer (Lenken nur ganz oder gar nicht, 5 Strecken): Stürze 23 statt 2, Rutschen über 8 Grad 1,1 statt 0,2 Prozent, Hinterrad am Limit 3,4 statt 0,8 Prozent (jeweils vorher und nachher).
- Prüfung: `npm test` 166 von 166 (neu: Welt je Start, Starthaus-Abschnitt, weiche Zwischenbilder); `node tools/bike_metrics.mjs` 14 von 14; `node tools/trail_bot.mjs` alle 17 Prüfungen grün (vorsichtig 0 Stürze, hart 277 von 278 Landungen sauber, 278 von 278 im Fenster, Anlauf 310 von 310, 85 Gabeln); `COURSE=grathang node tools/trail_bot.mjs` grün (0 Stürze, 11 von 11, Zielzeit hart 4:19,90, vorsichtig 4:29,72, Medaillen unverändert); `npm run build` ohne Fehler. Standbilder: zwei Zufallswerte mit verschiedenen Bergen und Starttor, Lenker eingeschlagen in der Kurve, Fahrer nach der Landung eingefedert. Vorlagen `endless-features.json` und `heights-seed3.json` neu erzeugt (Startabschnitt und Hangrelief ändern sich gewollt). Cache `talsturm-v11`.

### 2026-12-08: Gabelungen im Endlos-Trail (Etappe 2, Schritt 3 Sprunglinien)

- Neu `src/trail/branch.js`: Der Endlos-Trail teilt sich für 160 bis 300 m. Die Wege laufen durch Wald getrennt bis rund 25 m auseinander (Mitte mindestens 12 m, höchstens D plus 8 m) und treffen sich wieder. In Flow- und Technik-Abschnitten ist der Zweig eine Sprunglinie mit mindestens zwei großen Tables; in Sprung-Abschnitten ist der Zweig ein Wellenweg zum Umfahren. Ein Schild an der Gabel zeigt beide Wege (Name und Farbe der Schwierigkeit).
- Der Zweig folgt der geglätteten Hauptlinie mit seitlichem Abstand und liegt auf demselben Hang. Wo sich die Wege überlagern, übernimmt er Höhe, Querneigung und Breite der Hauptlinie, deshalb gibt es an der Gabel keine Stufe (höchstens 4 cm neben dem Trail im Übergang zum Hang).
- Gelände, Wald, Steine, Mesh, Spielschleife, Kamera, Lenkhilfe und Autopilot kennen den Weg, auf dem man fährt (`locate` mit Spielraum, damit man an der Gabel nicht hin und her springt). Erzeugung bleibt gleich, egal in welcher Reihenfolge Stücke angefragt werden.
- Tables auf Zweigen werden nach dem Tempo ausgelegt, das man auf dem kurzen Anlauf wirklich erreicht (Gefälle der 40 m davor, weniger Treten); sind sie dafür zu hoch, werden sie bis 1,1 m niedriger statt zu entfallen.
- Bot: hart fährt Sprunglinien, vorsichtig Wellenwege; auf flachen Sprunglinien tritt der harte Stil bis zum Anlauftempo voll. Ein kurzer Hüpfer auf der Rampe mit Aufsetzen gleich hinter der Kante zählt wie hinuntergerollt (nicht als Flug außerhalb des Fensters).
- Neue Tests `tests/branch.test.mjs` (Häufigkeit, Abstand, Arten, freie Gabel, Gefälle, Höhe längs und quer, Bäume, locate, Reihenfolge). Vorlagen `endless-features.json` neu erzeugt (Hindernisse an Gabeln entfallen gewollt). Standbilder geprüft (Schild Sprunglinie und Wellenweg, Zweig mit Table). Cache `talsturm-v10`.

### 2026-12-08: Fahrspaß nach Noahs Testfahrt (Etappe 1 vor den Gabelungen)

Noahs Befund: zu wenig fehlerverzeihend, enge Serpentinen sehr schwer, Tasten unlogisch, Steine mitten auf dem Trail ohne Kollision, Manual sieht nicht nach Manual aus. „Es sollte eigentlich ein Spaß-Spiel sein.“

- **Stürze:** nur noch bei Aufprall an Baum, Fels, Zaun oder Wand, bei einer Landung mehr als 60 Grad quer, mehr als 65 Grad Nase unten oder 72 Grad Nase oben, bei einem angefangenen Flip oder Dreher, der mehr als 35 bzw. 45 Grad schief aufkommt, und bei voll gehaltener Pose. Harte Landungen, Überschlag beim Bremsen, blockiertes oder wegrutschendes Vorderrad und überzogener Manual geben einen Wackler mit Tempoverlust; der Fahrer fängt das Rad ab (Nase über 22 Grad unten oder 42 Grad oben drückt er zurück, die Vorderbremse dosiert er im Stoppie). Messstand: „Nur Vorderbremse voll“ heißt jetzt Stoppie bis 29 Grad, kein Sturz.
- **Tasten:** W treten, S bremsen (beide), A D lenken und drehen, Pfeil runter Manual und Backflip, Pfeil hoch Nose Manual und Frontflip, Pfeil links rechts wie A D, Shift plus Pfeil Pose. Einzelbremsen auf Tasten entfallen.
- **Kehren:** Radius 7 statt 4,5 m, Gefälle 13 bis 17 statt 18 bis 24 Prozent, Breite 2,0 bis 2,6 m, längere Schenkel; im Grathang Steilhang Radius 7 statt 5 m, 20 statt 24 Prozent. Neu `src/game/assist.js`: Lenkhilfe unter rund 10 m/s in engen Kurven, zieht die Tastatur-Lenkung zur Trailmitte voraus; bewusstes Gegenlenken und Umfahrungen bleiben frei. Test: ein Tastatur-Fahrer ist in drei Kehrenabschnitten 1,6 statt 19,3 s neben dem Trail.
- **Steine:** stehen jetzt im Gelände (wie die Bäume) mit ganzem Umriss mindestens 0,3 m neben dem Fahrbereich, auch neben anderen Kehrenschenkeln, und sind Hindernisse (Typ Fels, Höhe aus dem Modell). Vorher wurden bis zu 2,4 m breite Steine nur 0,3 m neben die Trailmitte gesetzt und ragten hinein.
- **Manual:** eigene Haltung (Hüfte 17 cm weiter hinten und 16 cm tiefer, Arme gestreckt, Nose Manual über dem Lenker), Zielwinkel 26 statt 20 Grad. Die Kamera zoomt bei Manual, Flip, Drehung und Pose heran (rein in rund 0,2 s, raus in 0,4 s, Blickwinkel 8 Grad enger) und geht beim Manual 1,3 m zur Seite, damit das Vorderrad im Profil sichtbar ist.
- Medaillen Grathang aus der neuen Bot-Zeit 4:19,96: Gold 4:27,76, Silber 4:45,96, Bronze 5:11,95.
- Browser: ein einfacher Tastatur-Fahrer (nur W, S, A, D) fährt im Rennen 40 s ohne Sturz, 6 Landungen, 4 davon mit Wackler; keine Konsolenfehler. Standbild `docs/img/manual.jpg`. Cache `talsturm-v9`.

### 2026-12-08: Menü und Rennen „Grathang“ (Descenders-Fahrgefühl, Schritt 2)

- Auftrag Noah: Menü mit Endlos und Rennen, dazu ein Rennen, das „ganz besonders“ ist, weil die Endlos-Strecken langweilig wirken; in Erinnerung bleiben sollen „richtig coole Jumps, mit guten Tricks“. Gewertet wird nur die Zeit. Entwurf `docs/superpowers/specs/2026-12-08-talsturm-rennen-design.md`, Plan `docs/superpowers/plans/2026-12-08-talsturm-rennen.md`.
- Strecke (`src/trail/course.js`, `src/trail/courses/grathang.js`): von Hand geplante, immer gleiche Strecke von rund 1,9 km: Gratweg, zwei Stepdowns, Felskante mit Umfahrung, Sprungschneise mit sechs großen Tables im Takt (jeder mit Umfahrung), Road Gap über einen Forstweg, Zielsprung als großer Stepdown. Sprünge über das gemessene Tempo an der Kante ausgelegt (Option `kv`, Endlos-Strecken bitgleich, Test mit Vergleichsdaten).
- Physik (`src/bike/physics.js`): Beim Abfahren über eine Kante mit Lücke (Double, Stepdown) misst die Bezugsneigung nicht mehr in die Lücke hinein; vorher kippte der Bot dort „nach hinten ab“.
- Rennen (`src/game/race.js`): Countdown 3 s, Uhr in den festen Schritten der Schleife, drei Zwischenzeiten mit Abstand zur Bestfahrt (grün schneller, rot langsamer), Ziel erst nach allen Zwischenzeiten, Bestzeit unter `talsturm_rennen_grathang`, kaputter Speicher wird übergangen. Wer 3 m hinter das Absperrband gerät, wird zurückgesetzt, die Uhr läuft weiter. Medaillen aus der harten Bot-Zeit 4:20,26: Gold 4:28,07, Silber 4:46,29, Bronze 5:12,31.
- Ausstattung (`src/render/raceprops.js`): Absperrband an Pflöcken alle 4 m beidseits, Starttor mit Zeitnehmerhütte, Bögen an den Zwischenzeiten, Zielbogen in Farnlicht, Fahnen, Fangnetz in der Zielarena, Prallschutz an Stämmen nahe am Trail, Kiesweg unter dem Road Gap.
- Menü (`src/ui/menu.js`, `src/ui/ui.css`): Titel „Talsturm“ in Big Shoulders Stencil Display, dahinter fährt der Autopilot (`src/game/autopilot.js`) den Grathang; Endlos, Rennen mit Bestzeit, Steuerung. Esc öffnet die Pause (Weiter, Neustart, Menü), nach dem Ziel ein Ergebnis auf Papier mit Zeit, Bestzeit, Abstand und Zwischenzeiten. Alles mit Pfeilen oder W S und Eingabetaste bedienbar, Auswahl immer sichtbar. Schriften Instrument Sans und JetBrains Mono, alle selbst gehostet (OFL). Countdown-Töne 660 Hz und 990 Hz erst nach einer Eingabe.
- Prüfung: siehe Stand; neu `tests/course.test.mjs`, `coursejumps.test.mjs`, `race.test.mjs`, `raceprops.test.mjs`, `menu.test.mjs`. Menü, Pause, Ergebnis und Steuerung bei 1440, 1024 und 390 Pixel Breite angesehen. Backflip über einem Schneise-Table landet sauber.
- Bildzeit je Bild (600 Bilder mit Autopilot, Fenster 1024 mal 768 Pixel, CPU plus Warten auf die Grafikkarte):

| Stufe | Rennen Mittel | Rennen 95 % | Rennen längstes | Endlos Mittel | Endlos 95 % | Endlos längstes |
|---|---|---|---|---|---|---|
| Ultra | 10,6 ms | 19,7 ms | 23,3 ms | 9,4 ms | 10,1 ms | 16,1 ms |
| Hoch | 7,7 ms | 8,4 ms | 18,9 ms | 7,4 ms | 7,9 ms | 8,7 ms |
| Mittel | 6,2 ms | 6,7 ms | 16,8 ms | 6,2 ms | 8,5 ms | 23,0 ms |
| Niedrig | 2,6 ms | 3,8 ms | 10,8 ms | 2,3 ms | 3,1 ms | 7,8 ms |
| Sparsam | 2,1 ms | 3,6 ms | 8,1 ms | 1,9 ms | 2,9 ms | 3,9 ms |

- Standbilder `docs/img/rennen-*.jpg` (Menü, Start, Sprungschneise mit Backflip, Road Gap, Zielsprung, Ziel, Ergebnis). Cache `talsturm-v8`.

### 2026-12-08: Physik und Lenkung (Descenders-Fahrgefühl, Schritt 1)

- Auftrag Noah: „Das Fahrrad fällt um, einfach weil man lenkt, und das Handling, besonders dass es immer, unabhängig der Situation, so eine extreme Steilkurve macht, ist nicht gut.“ Dazu: komplett ins Descenders-Gefühl, nichts darf schlechter werden. Entwurf `docs/superpowers/specs/2026-12-08-talsturm-handling-design.md`.
- Ursache: Die Eingabe setzte immer die volle Schräglage von 42 Grad, egal wie schnell. Langsam ergab das eine viel zu enge Kurve, auf losem Boden überstieg sie die Haftung und das Vorderrad rutschte weg.
- Neu (`src/bike/physics.js`): Die Eingabe gibt eine Kurve vor, gedeckelt durch den kleinsten Radius (3,5 m) und die Haftung des Bodens (55 Prozent bei 4 m/s bis 78 Prozent ab 10 m/s). Die Schräglage folgt daraus: bei 4 m/s rund 20 Grad, bei 8 m/s rund 32 Grad, bei 14 m/s unter 40 Grad, auf Wurzeln und losem Boden flacher. Weggerutscht wird erst deutlich und länger über der Haftung, Lenken allein wirft auf keinem Boden mehr ab.
- Tastatur (`src/game/input.js`, `SteerRamp`): Am Boden lenkt A und D weich an (voll nach rund 0,25 s), Loslassen und Gegenlenken gehen schneller. In der Luft bleibt es direkt, die Tricks sind unverändert. Bot und Joystick sind nicht betroffen.
- Strecke (`src/trail/features.js`): Ein Sprung oder Drop wird nur gesetzt, wenn man nach der letzten engen Kurve davor ohne Treten aufs Auslegungstempo kommt (Seed 12 hatte eine Stufe für 11 m/s direkt nach einer Kurve mit 7 m Radius). Damit ist auch der alte Befund auf Seed 18 weg.
- Prüfung: neu `tests/handling.test.mjs` (7 Tests: langsam enge Kurve mit wenig Schräglage, Schräglage wächst mit dem Tempo, kein Sturz durch Lenken auf allen Böden von 3 bis 14 m/s, Wurzeln flacher als Erde, Lenkwechsel, Tastenrampe, Antippen); `bike_metrics` Kurvenantwort misst jetzt gegen die erreichte Schräglage (0,28 s, Ziel 32 Grad, Radius 8,9 m bei 8 m/s). Bot siehe Stand.
- Bildzeit je Bild (600 Bilder mit Bot, Seed 7):

| Stufe | Mittel | 95 % | längstes |
|---|---|---|---|
| Ultra | 10,0 ms | 10,9 ms | 11,6 ms |
| Hoch | 8,6 ms | 9,8 ms | 10,5 ms |
| Mittel | 8,1 ms | 9,8 ms | 10,7 ms |
| Niedrig | 5,6 ms | 7,4 ms | 9,2 ms |
| Sparsam | 4,0 ms | 5,6 ms | 7,1 ms |

- Standbild `docs/img/handling-kurve.jpg` (Kurve mit 27 km/h und 26 Grad Schräglage). Cache `talsturm-v7`.

### 2026-12-08: Stufe 3 Tricks

- Auftrag Noah: „Passt, mach jetzt die nächste Stufe (3)“, dazu vom 8.12.: Fahrgefühl mit Tricks besser, Sprünge mit mehr Tempo. Vorbild für die Steuerung ist Descenders, nur das Prinzip. Plan `docs/superpowers/plans/2026-12-08-talsturm-stufe3-tricks.md`.
- Physik (`src/bike/physics.js`): In der Luft drehen A und D das Rad um die Hochachse (bis 9 rad/s, steigt in den ersten 0,2 s an, kurz antippen gibt einen Whip), W und S flippen (bis 9 rad/s, ohne Eingabe richtet es sich zur Landung aus und dreht einen fast fertigen Flip zu Ende). Winkel werden gewickelt, gelandet wird modulo 360 Grad; wer kopfüber in Bodennähe kommt, stürzt. Shift plus Richtung hält eine Pose (W Superman, S No-Hander, A Can-Can, D Nac-Nac), wer sie bei der Landung noch hält, stürzt. Manual mit S am Boden (neu drücken), Nose Manual mit Shift plus W, beide als Regler auf einen Zielwinkel; Vorderbremse oder Loslassen beendet sie. Bunny Hop: Leertaste halten spannt vor, Loslassen springt, an der Kante gibt es mehr Höhe.
- Wertung (`src/game/tricks.js`, in Node getestet): 360 und mehr, Backflip, Frontflip, mehrfach mit Aufschlag, Whip, Posen nach Haltezeit, Manual nach Dauer. Tricks bilden eine Kombi mit Faktor bis 5, die 1,6 s nach der letzten Landung gutgeschrieben wird. Wacklig gelandet zählt halb, ein Sturz löscht die Kombi.
- Fahrer (`src/bike/pose.js`, `rider.js`): vier Posen über die IK-Ziele für Hände und Füße, Vorspannen beim Hop aus der Physik, Lenker in der Luft gerade. Kamera folgt in der Luft der Flugrichtung, nicht dem Rahmen. Anzeige: laufender Trick, Kombi mit Faktor, Meldungen und Gesamtpunkte.
- Große Tables (`src/trail/features.js`): In Sprunglinien mit genug Gefälle 1,4 bis 1,8 m hoch, steilere Kante (34 bis 39 Grad), bis 10 m lange Landung, ausgelegt auf das Tempo, das man mit Treten erreicht (mindestens 8 m/s an der Kante, rund 1 s Flug), mit 25 m Anlauf nach dem vorigen Hindernis. Dort gehen 360, Backflip, Frontflip und Posen; ohne Trick weicher Aufprall (rund 4 m/s). Erster Versuch mit 11 m/s an der Kante ließ sich fast nie auslegen und war mit Treten nicht erreichbar, deshalb verworfen. Der harte Bot holt in der Sprunglinie vor großen Tables schon 90 m vorher Schwung.
- Prüfung: `npm test` 101 von 101 (neu `tests/tricks.test.mjs` mit 10 Tests, `tests/pose.test.mjs` prüft alle Posen); `bike_metrics` 14 von 14; Bot siehe Stand; Bau ohne Fehler. Physik mit Wertung 0,08 ms je Bild.
- Bildzeit je Bild (600 Bilder mit Bot, Seed 7, CPU plus Warten auf die Grafikkarte):

| Stufe | Mittel | 95 % | längstes |
|---|---|---|---|
| Ultra | 9,6 ms | 10,7 ms | 14,6 ms |
| Hoch | 7,6 ms | 10,8 ms | 19,6 ms |
| Mittel | 6,4 ms | 13,3 ms | 37,8 ms |
| Niedrig | 3,4 ms | 9,0 ms | 12,6 ms |
| Sparsam | 2,0 ms | 5,2 ms | 7,3 ms |

- Standbilder `docs/img/stufe3-*.jpg` (360, Backflip, Superman, No-Hander, Can-Can, Nac-Nac). Cache `talsturm-v6`.

### 2026-12-08: Stufe 2 Fahrer und Rad, Befunde aus Noahs Testfahrt

- Noahs Befunde vom 8.12.: Bäume standen zu dicht am Trail (2.598 Stämme näher als 1,5 m am Fahrbereich, in Kehren fuhr die Kamera durch Kronen). Jetzt freier Streifen von 2,5 m ohne Stamm, Waldrand bis 8 m nach außen dichter (`src/terrain/terrain.js`, Test in `tests/scatter.test.mjs`). Commit 5e8ac56.
- Einsinken: Beim Sturz lag die Physik 0,3 m über dem Boden, die Darstellung kippt aber um eine Linie gut 1 m darunter, das Rad stak bis 82 cm im Boden. Jetzt liegt die Aufstandslinie auf dem Boden und der Rahmen folgt dem Gefälle (`subCrashed` in `src/bike/physics.js`, `tests/sink.test.mjs`). Beim Fahren neben dem Trail höchstens rund 18 cm an Stufenkanten. Commit ee37ea0. Dazu: das liegende Rad glitt hangab knapp über dem Boden fast ohne Reibung weiter (8 m/s über 3 s), jetzt 5 cm Spielraum, es rutscht aus (Test in `tests/sink.test.mjs`).
- Rad und Fahrer ganz aus Blender per Skript (`tools/blender_kit.py`, `blender_bike.py`, `blender_rider.py`, Ergebnis `public/models/rider.glb`, 0,8 MB): Enduro-Rad mit Rahmen in Lehm, Hinterbau mit Stahlfeder-Dämpfer, Federgabel, Stollenreifen, Scheibenbremsen, Kette, Kurbel und Pedalen (16.128 Dreiecke); Fahrer mit Fullface-Helm, Brille, Trikot in Nadelwald mit Farnlicht, Shorts, Knieschonern, Handschuhen und Schuhen (7.742 Dreiecke), Skelett mit 19 Knochen, Gewichte selbst gerechnet.
- Im Spiel (`src/bike/rider.js`): Gabel taucht entlang ihrer Achse ein, Hinterbau dreht um den Drehpunkt, Dämpfer folgt, Lenker schlägt nach der Gierrate ein, Kurbel dreht beim Treten und steht sonst waagrecht. Haltung (`src/bike/pose.js`): Hände am Lenker und Füße auf den Pedalen über Zwei-Gelenk-IK, Gewicht vor und zurück, Hocke beim Einfedern, Pumpen mit der Federung, Hocke in der Luft, Vorspannen beim Hop, Gegenneigen in der Kurve. Beim Sturz fliegt der Fahrer als Puppe aus 15 Punkten weiter, rutscht aus und bleibt liegen.
- Prüfung: `tests/pose.test.mjs` (über 400 Lagen: Knochenlängen, Hände und Füße unter 1 cm, Kurbel, Puppe über dem Boden und in Ruhe); im Browser tiefster Knochen beim Sturz 4 cm über dem Boden.
- Bildzeit je Bild (600 Bilder mit Bot, Seed 7, Fenster 1024 mal 768 Pixel, CPU plus Warten auf die Grafikkarte); Fahrer und Rad kosten 0,009 ms je Bild:

| Stufe | Mittel | 95 % | längstes |
|---|---|---|---|
| Ultra | 9,6 ms | 10,3 ms | 18,7 ms |
| Hoch | 7,5 ms | 8,0 ms | 12,8 ms |
| Mittel | 6,1 ms | 6,9 ms | 20,1 ms |
| Niedrig | 2,3 ms | 3,1 ms | 5,2 ms |
| Sparsam | 2,1 ms | 3,6 ms | 8,6 ms |

- Standbilder `docs/img/stufe2-*.jpg` (Blender, Seite, schräg, Luft, Sturz), `docs/img/fix-*.jpg`. Cache `talsturm-v5`.

### 2026-12-08: Stufe 1 Welt (Ausbau zum spielbaren Spiel)

- Himmel mit Sonne, Wolken und Dunst, Fernberge; Kamera reicht jetzt bis 20 km (`src/render/sky.js`).
- Talflanken links und rechts als eigene Streifen bis 2.000 m voraus, Farbe nach Höhe und Neigung wie bei den Gipfeln, weicher Übergang ins Gras am Fuß (`src/render/flanks.js`).
- Wald, Steine, Pflanzen als Instanzen je Trailstück (`src/terrain/scatter.js`, `src/render/forest.js`): Fichten aus Gipfelsturm im Sommer umgefärbt, auf Ultra in drei Feinheitsstufen, zwei Buchen aus Blender (`tools/blender_trees.py`). Kronen ragen höchstens 0,3 m (Fichten) bzw. 2 m hoch oben (Buchen) in den Trail, die Kamera fährt nicht mehr durch Äste; Stämme nahe am Trail bleiben auf jeder Stufe sichtbar.
- Bodentexturen ganz aus Blender (`tools/blender_textures.py`): Erde mit Kieseln und Krümeln, Waldboden mit Laub und Nadeln, Gras, Fels, Holz; nahtlos über einen flachen Torus im 4D-Rauschen, zusammen 2,5 MB. Bodenmaterial mischt sie nach Bodenart (`src/render/groundmat.js`), Grundfarbe bleibt die Eckpunktfarbe.
- Staub hinter dem Hinterrad nach Tempo, Rutschen und Boden, leuchtet im Gegenlicht, beim Rutschen fliegen Erdbrocken (`src/render/dust.js`).
- Bildzeit je Bild (600 Bilder mit Bot, Seed 7, Fenster 1234 mal 1680 Pixel, CPU plus Warten auf die Grafikkarte):

| Stufe | Mittel | 95 % | längstes |
|---|---|---|---|
| Ultra | 8,6 ms | 14,4 ms | 24,4 ms |
| Hoch | 7,7 ms | 15,7 ms | 24,0 ms |
| Mittel | 8,8 ms | 15,6 ms | 20,9 ms |
| Niedrig | 6,9 ms | 10,1 ms | 12,6 ms |
| Sparsam | 3,1 ms | 7,0 ms | 8,8 ms |

- Standbilder `docs/img/stufe1-*.jpg` (Alm, Drop, Holz, Kehren, Platten, Sprung, Wald, Staub, Flanken).

### 2026-12-07: Gesamtprüfung Phase A, drei Befunde behoben

- Neustart nach Sturz vor Sprüngen jetzt vor der Gabelung und mit Anlauftempo; nach drei Stürzen an derselben Stelle Neustart hinter dem Hindernis (`src/game/loop.js`, Test `tests/loop.test.mjs`).
- Doubles und Stepdowns auch mit 80 Prozent Kantentempo sicher: langsame Auslegungsbahn nach Messung 0,72, Landung mindestens 1,4 m hinter der Landekante, Stepdown-Landung höher und flacher (Test `tests/jumpride.test.mjs`). Der Bot prüft saubere Landungen je Sprungart.
- Netzbau fragt das Gelände je Gitterpunkt nur einmal ab (`terrain.sample`), Nachladen etwa halb so teuer.
- Vorschau `/neu/` neu veröffentlicht.

### 2026-12-03: Phase A Trail-Welt (Neuaufbau, Zweig `neu`)

- Entwurf `docs/superpowers/specs/2026-12-03-talsturm-neu-design.md` und Plan `docs/superpowers/plans/2026-12-03-talsturm-phase-a-trailwelt.md`, umgesetzt in zehn Schritten auf Zweig `neu`.
- Neu: `src/trail/` (endlose Linie, Abschnitte mit Schwierigkeit und Abwechslungsregeln, Hindernisse mit Umfahrungen), `src/terrain/` (Gelände drumherum, Bodenarten), `src/render/` (Graumodell mit Trail-Band, Gelände-Stücken, Bäumen, Schildern, Holzstegen), `src/game/` (feste Schleife 120 Hz, Tasten, Verfolgerkamera, Anzeige), `tools/trail_bot.mjs`.
- Physik: Sturzregel misst gegen die Bodenlinie unter beiden Rädern, der Körper dämpft das Nicken in der Luft, Neustart vor Sprüngen rollend. `bike_metrics` weiter 14 von 14.
- Sprünge über die echte Physik kalibriert (das Rad hebt flacher und langsamer ab als ein Punkt), Drops mit langem Landehang, erster Sprung eines Abschnitts erst nach 45 m Anlauf, Wurzeln und Steine laufen am Rand aus.
- Prüfung: siehe Stand. Standbilder der Abschnitte in `docs/img/phaseA-*.jpg`.

### 2026-12-03: Sommer-Trail (Grundoptik aus Phase 4 vorgezogen)

- Auf Noahs Wunsch nach dem ersten Online-Gang: „Es soll wirklich nach Biketrail aussehen.“
- `src/snow.js` wird `src/ground.js`: Erdspur je Spur mit leichtem Schlängeln (`course.trailMeander`), dunkle glatte Fahrlinie, Kiesel, rötlicher Lehm in Flecken, abgefahrener Saum; Erde an Sprüngen und Anliegern (`piste.surfLook`); Wiese mit Halmen und Blüten, Waldboden, Fels mit Schichtung; Reifen- und Bremsspuren über die Spuren-Textur; Gegenlicht lässt Gras leuchten.
- Blender (`tools/blender_trail.py`, `public/models/trail.glb`, 53 KB): Holzzaun mit gespaltenen Pfosten, Trailpfosten mit Farbkappe statt Pistenstangen, Farn, Baumstumpf, Grasbüschel mit und ohne Blüten. Winter-Modelle aus `models.glb` werden beim Laden umgefärbt (Schneeweiß zu Nadelgrün, Fels, Holz).
- Licht und Himmel: später Nachmittag, Sonne im Gegenlicht, warmes Sonnenlicht, Fernberge mit Wald, Almwiesen, warmem Fels, Altschnee nur in hohen Rinnen.
- Dunst: Gelände bekam vorher am Sichtende vollen Nebel und leuchtete weiß vor den Fernbergen. Jetzt steigt der Nebel so an wie der Dunst der Fernberge (Freeride bis `max(3000, Sicht mal 3,5)` m, Rennen 12.500 m). Der Boden spiegelt den Himmel nur noch zu 15 Prozent (vorher glänzte ferner Boden im flachen Blick).
- Staub hinter dem Hinterrad nach Boden und Rutschen, Erdbrocken beim Rutschen, Pollen statt Diamantstaub, Reifenspuren je Rad.
- Prüfung: Messstand 10 von 10, Bot ohne Sturz im vorsichtigen Stil, Build ohne Fehler, keine Konsolenfehler lokal und online. Standbilder `docs/img/sommer-wiese.jpg`, `sommer-wald.jpg`, `sommer-waldbahn.jpg`, `sommer-rennen.jpg`.
- Commit 7c93a89, Cache `talsturm-v2`, online.

### 2026-12-03: Phase 1 Rad-Prototyp

- `src/bike/physics.js`: eigenes Modell nach `KONZEPT.md` Abschnitt 3, ohne Bibliothek, läuft gleich in Node und im Spiel. Radkontakt mit Radius-Filter (fünf Punkte), Reifen als steife Feder mit masseloser Achse, Federung mit progressivem Ende, Dämpfer mit Druck- und Zugstufe (ab 0,4 m/s flacher) und Durchschlag, implizit gelöst. Reibkreis je Rad, Bremshebel mit Zugzeit 0,1 s, Blockieren mit Hysterese, Treten (350 W Dauer, kurz 900 W, leer ab rund 50 km/h), Lenken über Ziel-Schräglage (42 Grad, Zeitkonstante 0,14 s), unter 3 m/s direktes Lenken, Gewicht plus minus 0,2 m und Lenker-Moment des Fahrers, Luftsteuerung, Landung sauber oder hart, Aufsetzen des Vorderrads nach Stufen, Hindernisse und Wand-Regel aus Gipfelsturm, zwei Teilschritte mit 240 Hz. Boden überall Erde fest (µ 0,95).
- Angepasst gegenüber dem Konzept, mit Grund: Ziel-Schräglage 42 statt 50 Grad, weil auf Erde fest (µ 0,95) bei 50 Grad jede volle Kurve wegrutschen würde (tan 42° = 0,9). Verluste im Gelände (0,08 je s mal Tempo) zusätzlich zum Luftwiderstand, sonst läge das Endtempo auf 30 Prozent bei rund 93 km/h.
- `tools/bike_metrics.mjs`, Ist gegen Ziel: Kurvenantwort 0,33 s (Ziel 0,25 bis 0,40); Bremsweg aus 40 km/h 9,6 m ohne Blockieren (9 bis 12); nur Vorderbremse mit Gewicht vorn aus 30 km/h: Überschlag nach 0,36 s; Stufe 10 cm: ruhig nach 0,49 s; Stufe 35 cm ohne Eingabe harte Landung (Vorderrad setzt mit 2,8 m/s bei minus 16 Grad auf), mit Gewicht hinten und mit Bunny Hop sauber; Endtempo 30 Prozent 58 km/h (45 bis 60); Ruhelage zittert nicht (0,000 Grad); 2 bis 3 µs je Spielschritt.
- `tools/bike_bot.mjs`: vorsichtig auf allen vier Pisten ohne Sturz, alle Tore. Mittel und schnell stürzen nur an den zwei großen Kuppen („Federung durchgeschlagen, Landung zu hart“) und im Riesentorlauf schnell einmal „Vorderrad weggerutscht“. 10.000 Zufallsstarts mit Zufallseingaben, schräg und aus der Luft: 0 NaN, 0 Durchfallen, tiefster Punkt 0,0 cm unter dem Gelände; alle Stürze mit Grund in Klartext.
- Fehler gefunden und behoben: Seitenkraft wurde vorher ganz aus dem Querrutschen gerechnet, dadurch schmierte bei blockiertem Hinterrad das Vorderrad weg (jetzt zählt nur der Kurvenbedarf, das andere Rad übernimmt den Rest); die Überschlag-Regel griff auch in der Luft über einem Steilhang (jetzt nur mit Vorderrad am Boden); Sturzgrund bei Vorderbremse vor Landung gereiht.
- Darstellung: `src/bike/debugbike.js` (Rahmen, Gabel mit sichtbarem Federweg, Dämpfer, Räder mit Speichen, Fahrer als Kapsel, kippt um die Aufstandslinie), `src/bike/debughud.js` (Reibkreis je Rad, Radlasten, Federweg, Schräglage, Nicken, Bremse, Landung, Sturzgrund). `main.js`: Rad-Tasten nach Konzept, Taste N schaltet Ski und Rad (`talsturm_dev_rad`), Taste I die Anzeige, Rad-Hinweisleiste, Zurückspulen mit tiefer Kopie der Radzustände, Tricks und Ski-Tutorial im Rad-Modus aus.
- Im Browser: keine Konsolenfehler; Physik 0,008 ms je Spielschritt, rund 0,015 ms je Bild (Grenze 1 ms). Standbilder `docs/img/phase1-kurve.jpg`, `phase1-landung.jpg`, `phase1-ueberschlag.jpg`.
- Commits 8e87929, 182f4c8, 728c0c9 und dieser Eintrag.

### 2026-12-03: Phase 0 Grundlage

- `spiel.nosync/` als Kopie von Gipfelsturm v60 ohne `.git`, eigenes Git mit Zweig `main`, Commit 7287097.
- Name Talsturm in `index.html`, `package.json` (Port 5184), Manifest und Service Worker (`talsturm-v1`, Muster in `vite.config.js`).
- Heli-Dateien, `avalanche.js`, Heli-Tools und Heli-Teile in `course.js`, `world.js`, `powder.js`, `audio.js`, `main.js` entfernt; Menü hat drei Modi. Social-Box im Shop entfernt.
- Alle Speicherschlüssel auf `talsturm_` (`grep -r gipfelsturm_ src` leer), Gipfelsturm-Berichte nach `docs/gipfelsturm/`.
- `CLAUDE.md` nach Vault-Vorlage, `docs/FORTSCHRITT.md` und `docs/KONZEPT.md`; im Projektordner zeigen beide Dateien auf den neuen Ort.
- Geprüft: Build ohne Fehler, Freeride und Rennen starten ohne Konsolenfehler, im Speicher nur `talsturm_`-Schlüssel.
- Repository `Nonuss/Talsturm` von Noah im Browser angelegt, `main` gepusht (3.12.). Pages noch einschalten.

### 2026-12-02: Planung

- Gipfelsturm v60 als Lesekopie nach `ski-vorlage.nosync/` geklont (Commit 279b96f).
- Bestandsaufnahme, Konzept, Physikmodell, Optik, Design-System und Namen in `KONZEPT.md`.
- Entscheidungen von Noah siehe oben. Nichts gebaut.
