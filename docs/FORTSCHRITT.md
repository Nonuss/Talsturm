# Talsturm: Fortschritt und Phasenplan

Bergab-Mountainbike-Spiel auf der Technik von Gipfelsturm (Three.js 0.187, Vite). Konzept, Bestandsaufnahme, Physikmodell und Design-System stehen in `KONZEPT.md`. Neueste Einträge stehen oben.

## Stand

| Punkt | Wert |
|---|---|
| Aktuelle Phase | Ausbau zum spielbaren Spiel (Noahs Auftrag vom 7.12.2026), Reihenfolge Welt, Fahrer, Tricks, Trails. **Stufe 1 Welt fertig** (8.12.2026, Plan `docs/superpowers/plans/2026-12-07-talsturm-stufe1-welt.md`): Himmel, Sonne und Fernberge, Talflanken bis 2.000 m voraus, Wald mit Fichten und Buchen, Steine und Pflanzen, Bodentexturen aus Blender, Staub im Gegenlicht. Vorschau `https://nonuss.github.io/Talsturm/neu/`. Als Nächstes Stufe 2 Fahrer und Rad aus Blender. `neu` kommt erst nach Noahs OK nach `main`. |
| Letzter Prüflauf | 8.12.2026: `npm test` 81 von 81; `node tools/bike_metrics.mjs` 14 von 14; `node tools/trail_bot.mjs`: vorsichtig 0 Stürze, hart 271 von 271 Landungen sauber, einzig rot weiter „Aufsetzen im Landefenster“ 270 von 271 (Seed 18, siehe Offen); `npm run build` ohne Fehler. Bildzeit siehe Tabelle unten. |
| Offene Fehler | keine der Stufe „kaputt“; Beobachtungen siehe Offen |
| Cache | `main`: `talsturm-v2` (online seit 3.12.2026); `neu`: `talsturm-v4` (8.12.2026) |
| Lokal | `npm run dev`, dann `http://localhost:5184` (auf Zweig `neu` die Trail-Welt; Hilfezeile unten zeigt die Tasten, I blendet die Messwerte ein, C wechselt die Kamera, R setzt neu auf, `?seed=` und `?q=` in der Adresse) |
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

- Stufe 1 Welt, beobachtet: Felsplatten haben eine harte, helle Kante zum Erdboden; Buchenkronen sind von unten sehr dunkel; einzelne Bildspitzen bis 24 ms beim Nachladen (Nachladen auf zwei Bilder verteilen steht noch aus).
- Noahs Testfahrt Stufe 1 (Vorschau `/neu/`): Sieht die Welt gut aus, nah und fern?
- Weiter (Noahs Auftrag vom 7.12.2026): Stufe 1 Welt fertig; offen Stufe 2 schönes Fahrermodell aus Blender, Stufe 3 echte Trick-Mechanik nach dem Vorbild Descenders, Stufe 4 coolere, zufällige aber spannende und abwechselnde Trails.
- Nachladen: Trail-Streifen und Gelände eines Stücks noch im selben Bild gebaut (rund 12 ms); in Phase B beim Neubau von Trail-Netz und Gelände auf zwei Bilder verteilen.
- Trail-Bot: Prüfung „Aufsetzen im Landefenster“ zählt bei Stufen einen späteren Hüpfer am Knick zum Auslauf mit (Seed 18, 2283 m). Zuordnung im Bot verbessern, wenn Stufen umgebaut werden.
- Kleine Befunde der Gesamtprüfung (aufgeschoben): Bot prüft Anlauf nur auf 25 m; nearest() springt innen in engen Kurven; Speicher für Bäume und Zellen ohne Grenze; Holzstege von der Seite befahrbar; Geländestück-Ränder mit verschiedenen x-Rastern; aria-live auf der ganzen Anzeige; doppelte Kommentare in physics.js; rollender Neustart kann in Kehren in Bäume rollen.
- Kehren sind Richtungswechsel um rund 120 Grad, keine echten Spitzkehren (Hinweis an Noah).
- Noahs Testfahrt Phase A (Vorschau `/neu/`): Fährt es sich wie ein Trail (kurvig, springt, schwierige Stellen)? Wechseln die Abschnitte spürbar? Ist alles machbar?
- Phase A: Der harte Bot richtet das Rad in der Luft mit Gewicht zur Landefläche aus, wie ein Fahrer es tut. Wer in der Luft nichts drückt, landet öfter unsauber (das Rad dreht sich ohne Eingabe nur langsam zur Fläche). Bei der Testfahrt beobachten.
- Die Kamera kollidiert noch nicht mit Bäumen. Seit Stufe 1 ragen Kronen kaum in den Trail, ein Stamm am Kurvenrand kann aber noch ins Bild kommen.
- Phase A: Große Drops haben einen langen, flachen Landehang und einen kürzeren senkrechten Teil (35 bis 60 Prozent der Höhe), damit man nicht ins Flache landet. Ob das als Drop noch genug hermacht, zeigt die Optik in Phase B.
- Noahs Testfahrt Phase 1: Lenkt es schnell genug? War jeder Sturz verständlich? Will ich nochmal?
- Beobachten beim Testen: Vorderrad, das beim vollen Ziehen der Vorderbremse anfangs blockiert, bleibt blockiert, bis die Bremse unter 75 Prozent der Haftung fällt (gewollt: ein rutschendes Rad greift erst nach dem Lösen wieder). Fühlt sich das zäh an, Hysterese verkleinern.
- Bunny Hop ist in Phase 1 nur ein Stoß nach oben; Vorspannen und Fahrer als eigene Masse kommen in Phase 2.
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
