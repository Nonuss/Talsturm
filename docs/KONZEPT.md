# Konzept: Talsturm (Projekt 21, Bergab-Mountainbike-Spiel)

> **Hinweis (3.12.2026):** Die Grundidee dieses Konzepts (Rad auf den Ski-Strecken von Gipfelsturm, Phasen 2 bis 8) ist ersetzt durch den Entwurf `docs/superpowers/specs/2026-12-03-talsturm-neu-design.md`: eigene Trail-Welt mit Sprüngen, Tricks und schwierigen Stellen, Phasen A bis H (siehe `FORTSCHRITT.md`). Gültig bleiben hier vor allem das Physikmodell (Abschnitt 3), das Design-System (Abschnitt 4), die Namensprüfung und die Regeln zum gemeinsamen Ursprung.

Planungsstand vom 2026-12-02. Name: **Talsturm** (von Noah gewählt am 2026-12-02, vorher Arbeitsname Gipfelsturm Bike). Grundlage ist Gipfelsturm v60 (Commit 279b96f, Three.js 0.187, Vite), nur gelesen aus `ski-vorlage.nosync/`. Gipfelsturm selbst wird nie verändert.

## Zusammenfassung

- Rund 60 Prozent des Codes lassen sich übernehmen oder anpassen (Gelände-Fassade, Zonen-Grammatik, Chunks, Licht, Stimmungen, Grafikstufen, Geist, Rennserie, Shop-Logik, Zurückspulen, Touch, Bots). Neu sind Fahrradphysik, Fahrer auf dem Rad, Boden-Shader, Staub und Reifenspuren, Ton.
- Kern (Noahs Entscheidung): **ein endloser Sommerberg wie bei Gipfelsturm**, realistisch wie echtes Biken und immer abwechselnd, dazu Downhill-Rennen mit Rennserie. Kein Heli. Mehrere Linien an schwierigen Stellen (Umfahrung oder harte Linie) sind eine Zutat, nicht der Kern.
- Physik: eigenes Modell mit zwei Radkontakten, Federung, Lenken über Schräglage, Reibkreis je Rad und Haftung je Boden. Kein Physik-Paket. Erst Fahrgefühl, dann Optik.
- Optik: Sommerberg am späten Nachmittag, Staub im Gegenlicht, eigenes Design-System ohne das Orange von Gipfelsturm.
- Wichtig: Beide Spiele liegen unter `nonuss.github.io`, also auf **demselben Ursprung**. Speicherschlüssel und Service Worker brauchen ein eigenes Präfix, sonst überschreiben sich Bestzeiten, Shop und Cache.

---

## 1. Bestandsaufnahme: was aus Gipfelsturm übernommen wird

Aufwand: gering (unter einer Sitzung), mittel (ein bis zwei Sitzungen), hoch (drei und mehr Sitzungen).

### Übernehmen (fast unverändert)

| Datei | Begründung | Aufwand |
|---|---|---|
| `src/mathutil.js` | Rauschen, Zufall, Hilfsfunktionen sind sportartunabhängig. | gering |
| `src/jumps.js` | Sprung-Auslegung über die echte Flugbahn (Fallhöhe der Landung, Kicker, Klippen) gilt für Räder genauso; nur die Reibwerte im Tempo-Modell kommen aus der neuen Physik. | gering |
| `src/donate.js` | Spendenknopf, nur eigener Link. | gering |
| `src/quality.js` | Stufen Ultra bis Sparsam und Auto bleiben; Felder wie `patch` und `dust` werden zu Gras-Schicht und Staub umgedeutet. | gering |
| `vite.config.js`, `.github/workflows/pages.yml` | Bau und Veröffentlichung auf GitHub Pages wie gehabt; nur das Versionsmuster im Cache-Namen ändern. | gering |
| `tools/terrain_scan.mjs`, `terrain_scan2.mjs`, `savepng.mjs`, `jumpview.*`, `layouts.*` | Gelände-Stufen finden ist für Räder noch wichtiger als für Ski (ein 20-cm-Sprung im Höhenfeld ist eine Kante). Standbild-Werkzeuge bleiben. | gering |

### Anpassen

| Datei | Was sich ändert | Aufwand |
|---|---|---|
| `src/course.js` | Die Fassade (`height`, `groundAt`, `groundNormal`, Kollisionen, Chunks, `setMode`) bleibt, weil Physik und Welt daran hängen. Neu: `surfaceAt` liefert Bodenart und Haftung (Erde, lose Erde, Wurzeln, Fels, Gras, Schlamm), Tore werden zu Zeitmessbändern und Streckenbändern, der Heli-Zweig fällt weg. | mittel |
| `src/piste.js` | Die Zonen-Grammatik mit Routen und fünf Spuren ist der wertvollste Teil: daraus werden Trails mit mehreren Linien. Neue Zonenarten (Singletrail, Anlieger, Wurzelfeld, Steinfeld, Drop, Table, Double, Step-down, Steilstück mit Kehren, Alm-Wiese, Forstweg-Querung), Breite 1 bis 3 m statt Pisten. | hoch |
| `src/world.js` | Chunk-Aufbau, Instanzen mit Detailstufen, Licht, Himmel, Stimmungen, Fernberge bleiben. Neu: Sommer-Bergkulisse (Fels, Grasbänder, Altschnee nur in Rinnen), Laub- und Mischwald, Zäune und Trailschilder, kein Lift oder ein Sessellift mit Bike-Haken. | mittel bis hoch |
| `src/snow.js` → `src/ground.js` | Schnee-Material wird Boden-Shader. Die Spuren-Technik (mitwanderndes Render-Target, Band statt Rechtecke, weicher Rand) wird für Reifenspuren und Bremsrillen übernommen. | mittel bis hoch |
| `src/powder.js` → `src/grass.js` | Die mitwandernde Detailschicht wird zur Gras- und Krautschicht nahe am Fahrer. Die Erkenntnisse aus v59 und v60 gelten: gleiches Gitter wie der Boden, Grund knapp unter den Boden legen. | mittel |
| `src/particles.js` | Spray wird Staub und Erdbrocken, Schneefall wird Regen und Pollen, Diamantstaub wird Staub im Gegenlicht. Luftwiderstand je Teilchen bleibt. | mittel |
| `src/ultratrees.js`, `src/ultraglsl.js` | Fichten bleiben (Bergwald), Schneepolster fallen weg, Lärchen und Buchen kommen dazu. Felsrelief bleibt, Schnee in den Rinnen wird zu Geröll und Gras. | mittel |
| `src/cup.js` | Aufbau (Strecke plus Stimmung plus Medaillen aus dem Bot) bleibt, Inhalte neu: zehn Rennen mit Sommer-Stimmungen. | gering |
| `src/ghost.js` | Aufzeichnung bleibt. Die Probe wächst um Lenkwinkel, Federweg vorn und hinten, Raddrehung und Rahmenlage; abgespielt wird Rad plus Fahrer statt Skifahrer. | gering |
| `src/shop.js` | Wallet, Besitz, Anlegen bleiben. Katalog neu (Bikes, Helme, Trikots). Eigene Schlüssel `bike_` statt `gipfelsturm_`. Der Kasten mit 1.000 Punkten für Abos wird nicht übernommen, weil Instagram und TikTok belohnte Follows untersagen. | gering |
| `src/shop3d.js` | Laden bleibt, Wandregal wird Bike-Wandhalter, Puppe trägt Helm und Trikot, Drehständer zeigt das Rad. | mittel |
| `src/touch.js` | Querformat-Drehung, Joystick, Neigen, Container-Abfragen bleiben. Neue Belegung mit Treten, zwei Bremsen und Gewicht. | mittel |
| `src/tour.js` | Menü-Rundgang bleibt, Texte neu. | gering |
| `src/main.js` | Spielschleife mit fester Schrittweite (1/120 s), Zurückspulen, Kamera, Menü, HUD, Tutorial bleiben. Ski-Teile (Nose Butter, Slash, zehn Spezialtricks, Heli, Freeride-World-Tour-Wertung, Lawine) fallen weg. Empfehlung: beim Umbau aufteilen in `game.js`, `camera.js`, `hud.js`, `menu.js`, `rewind.js`, `tricks.js`. Mit 178 KB ist die Datei für einen Bauchat zu groß, um sie sicher zu ändern. | hoch |
| `index.html`, `public/sw.js`, `public/manifest.webmanifest` | Neuer Name, neuer Cache-Name (`bike-v1` statt `gipfelsturm-v60`), eigener Geltungsbereich des Service Workers. | gering |
| `tools/race_validate.mjs`, `piste_validate.mjs`, `cup_fast.mjs`, `cup_validate.mjs` | Aufbau der Bots bleibt (echte Spielphysik in Node, Ideallinie, Stile vorsichtig bis schnell). Neue Fahrlogik für Räder, neue Messgrößen. | mittel |
| `tools/blender_skier.py`, `blender_props.py` | Vorlage für Blender-Skripte von Fahrer, Rad, Trailschildern, Holzelementen. | mittel |

### Neu

| Datei | Inhalt | Aufwand |
|---|---|---|
| `src/bike/physics.js` | Fahrradphysik (Abschnitt 3). Ersetzt `physics.js`. Übernommen werden nur Bausteine: Hindernis-Kollision über `nearColliders`, Wand-Regel ab 60 Grad, Ereignisliste. | hoch, größtes Risiko |
| `src/bike/rider.js` | Fahrer auf dem Rad: Hände am Lenker, Füße auf den Pedalen, Becken frei. Zwei-Gelenk-IK und Skinning-Ansatz aus `skier.js` werden übernommen, das Modell ist neu. | hoch |
| `src/bike/bikemodel.js` | Rad als Modell: Rahmen, Gabel mit Federweg, Dämpfer, Räder mit Drehung, Lenker, Kurbel. | mittel |
| `src/bike/gear.js` | Bikes mit Werten und Geometrie, Helme, Trikots. Aufbau wie `gear.js` (`statMul`). | mittel |
| `src/audio.js` | Neu, aber synthetisch wie bisher: Freilauf, Reifen auf Erde und Kies, Federung, Kette, Bremsen, Fahrtwind. Hintergrund-Stummschaltung aus v56 übernehmen. | mittel |
| `src/style.css` | Eigenes Design-System (Abschnitt 4). | mittel |
| `tools/bike_metrics.mjs` | Messstand ohne Browser: Bremsweg, Kurvenantwort, Stufe, Landung, Stabilität (Abschnitt 3). | mittel |

### Nicht übernehmen

| Datei | Warum |
|---|---|
| `heliberg.js`, `heligen.js`, `heliworker.js`, `heliworld.js`, `helifar.js` | Heli-Modus entfällt. Die Technik (Berg im Web Worker, Fernsicht) bleibt im Kopf für einen späteren Modus „Gipfelabfahrt“. |
| `avalanche.js` | Gehört zum Heli-Modus. |
| `tools/heli_*.mjs`, `rail_test.mjs` | Heli-Tests; Rail-Test erst, wenn Holzstege kommen. |
| `public/models/models.glb` | Skifahrer, Hütten und Dörfer im Schnee. Fels-Modelle können übernommen werden, wenn sie ohne Schnee aussehen. |

---

## 2. Spielkonzept

### Ehrgeiz, Lesart, Regler

- **Stufe:** Spiel als Ganzes B (Markant), Startbildschirm und Signatur-Moment mit C-Anspruch wie bei Gipfelsturm. Menüs und Einstellungen Stufe A: nie kaputt.
- **Lesart:** Ein Sommerberg am späten Nachmittag, warme Erde, Staub im Gegenlicht. Menü und HUD wirken wie Trailschild und Startnummer, nicht wie eine Web-App.
- **Regler:** VARIANCE 6 (Schilder dürfen schräg hängen, das Spielbild bleibt ruhig), MOTION 7 (Bewegung kommt aus dem Fahren, das Menü bleibt knapp), DENSITY 5 (HUD zeigt Zeit, Tempo und Linie, nicht mehr).

### Drei Richtungen

| Richtung | Kern | Stärke | Schwäche |
|---|---|---|---|
| Sicher: Gipfelsturm auf Rädern | Gleiche Modi wie beim Ski (Rennen, Freeride, Freestyle), Sommer-Optik | wenig Risiko, schnell fertig | austauschbar, ein weiteres Bike-Spiel |
| **Mutig: Linienwahl** | Jede Sektion hat zwei bis drei Linien: Umfahrung, schnelle Linie, harte Linie über Drop oder Steinfeld, markiert mit Trailschildern. Die Physik belohnt den richtigen Bremspunkt und das richtige Gewicht. Das Risiko-Konto aus Gipfelsturm wird zum Flow-Konto. | baut direkt auf den fünf Spuren in `piste.js` auf; jede Fahrt ist eine Entscheidung | Generator muss Linien sauber trennen und zusammenführen |
| Verrückt: Der Berg merkt sich dich | Bremswellen und Spurrillen bleiben von Lauf zu Lauf liegen, ein Gewitter macht während der Fahrt Wurzeln glatt und Erde zu Schlamm, der Geist zieht eine Staubfahne | unverwechselbar | Speicher und Aufwand offen, schwer zu prüfen |

**Entscheidung (Noah, 2026-12-02):** Kern ist der endlose Berg wie bei Gipfelsturm, realistisch und immer abwechselnd, dazu Rennen. Aus „Linienwahl“ bleibt, was auch echte Trails haben: an Drops, Steinfeldern und großen Sprüngen gibt es oft eine Umfahrung neben der harten Linie (die fünf Spuren aus `piste.js` machen das möglich). Aus „Verrückt“ bleiben die Regen-Stimmung mit nassen Wurzeln in der Rennserie und die Staubfahne des Geists.

**Leitidee:** Ein endloser Sommerberg, der nie gleich bleibt und den man lesen muss: Erde, Wurzeln und Steine antworten ehrlich auf Gewicht, Bremse und Schräglage, wie beim echten Biken.

**Abwechslung im Endlos-Berg** (Zonen-Grammatik wie bei Gipfelsturm, jede Zone 150 bis 400 m): flowiger Waldtrail mit Anliegern, Wurzelteppich im Fichtenwald, Steinfeld und Felsplatten, Steilstück mit engen Kehren, offene Almwiese mit Tempo, Drop-Zone mit Umfahrung, Sprunglinie (Tables, Doubles, Step-downs), Holzstege und Northshore-Elemente, Bachquerung, Forstweg-Querung als Ruhezone, seltene Big-Line mit großem Drop. Dazu seltene Orte wie bei den Holzhackerhütten: Almhütte, Heustadel, Weidezaun mit Gatter.

**Signatur-Moment:** Anbremsen vor einem Anlieger im Gegenlicht. Das Hinterrad versetzt kurz, die Staubfahne leuchtet in der tiefen Sonne, die Gabel taucht ein, der Reifen zieht eine Spur, dann Rausdrücken und Beschleunigen. Wird nach der Physik als Erstes gebaut, wenn die Optik dran ist.

### Modi

| Modus | Beschreibung | Zum Start im Frühjahr |
|---|---|---|
| Endlos-Berg (Kern) | Ein endloser Sommerberg, der Natur-Trail und Bikepark-Abschnitte mischt (siehe Abwechslung oben). Tricks und saubere Linien füllen das Punktekonto, gesichert erst nach sauberer Landung, ein Sturz löscht es. | ja |
| Downhill-Rennen | Feste Strecken gegen die Uhr (vier Grundstrecken wie die vier Disziplinen bei Gipfelsturm, von kurz und technisch bis lang und schnell), Zwischenzeiten, Geist der Bestzeit, Medaillen aus dem Bot. Dazu die Rennserie mit zehn Rennen und Stimmungen. | ja |
| Dual Slalom | Zwei parallele Kurse, gegen Bot oder Geist. | später, offen |
| Enduro | Mehrere Wertungsprüfungen mit Transfer. | später, offen |

### Tricks

- **Am Boden:** Manual (Gewicht zurück und halten, Balance über W und S), Nose Manual, Bunny Hop (pressen und lösen), Pumpen in Senken (Tempo ohne Treten).
- **In der Luft:** Whip (Rad quer, A/D), Tabletop (Rad flach legen, A/D mit Gewicht), Backflip und Frontflip (S oder W beim Absprung halten), Posen mit Trickknopf plus Richtung: Superman, No-Hander, Can-Can, Nac-Nac. Drehungen um 360 (Lenker drehen) später.
- **Landung:** sauber, wenn beide Räder innerhalb einer Toleranz zur Landefläche und zur Flugrichtung aufsetzen. Zielwerte stehen in Abschnitt 3.

### Steuerung (Vorschlag)

> Überholt: Tasten seit 8.12., Controller seit 23.12.2026 (v32), siehe `FORTSCHRITT.md`.

| Aktion | Tastatur | Gamepad | Handy |
|---|---|---|---|
| Lenken (Schräglage), in der Luft Whip | A / D | linker Stick seitlich | Joystick links seitlich |
| Gewicht vor / zurück, in der Luft Flip | W / S | linker Stick hoch und runter | Joystick links hoch und runter |
| Treten | Pfeil hoch | A | Knopf rechts (halten), wahlweise Auto-Treten |
| Beide Bremsen | Pfeil runter | beide Schultertasten | beide Bremsknöpfe zugleich (ein Daumen über beide) |
| Hinterradbremse allein | Pfeil links | LT | Knopf H |
| Vorderradbremse allein | Pfeil rechts | RT | Knopf V |
| Bunny Hop, Absprung pressen | Leertaste (halten, loslassen) | B | Knopf Hop |
| Trick-Posen | Shift plus Richtung | X plus Stick | Stern-Knopf plus Wischen |
| Zurückspulen, Respawn, Kamera | Q, F, C | Y, Back, Stick-Druck | Knöpfe oben wie bei Gipfelsturm |

Die Bremsverteilung bei „beide Bremsen“ folgt dem Gewicht: weit vorn mehr Vorderrad, hinten mehr Hinterrad. Wer sie einzeln will, nimmt die Einzeltasten.

### Fortschritt und Shop

- Münzen wie bei Gipfelsturm rund 20 je Minute guten Fahrens. Nur Spielpunkte, kein echtes Geld, keine Zufallskisten.
- Bikes in vier Klassen mit Werten, die in der Physik wirken: Trail (wendig, wenig Federweg), Enduro (Allrounder), Downhill (ruhig bei Tempo, träge in engen Kehren), Dirt (kurz, leicht, beste Tricks, schwach in Steinfeldern). Werte: Rollen, Federweg, Wendigkeit, Griff, Tricks.
- Helme (Halbschale, Fullface), Trikots, Hosen, Handschuhe, Rahmenfarben.
- Legenden-Bike erst nach Spitzenzeiten in allen Downhill-Rennen, wie der Legenden-Ski.
- Idee, offen: Weil beide Spiele denselben Ursprung haben, kann das Bike-Spiel erkennen, ob jemand Gipfelsturm gespielt hat, und ein Willkommens-Trikot schenken (nur lesen, nie schreiben).

### Was wir ausdrücklich nicht nachbauen

Es gibt bekannte Bike-Spiele mit zufällig erzeugten Strecken und mit flachem Low-Poly-Look. Zufällige Strecken sind ein Gattungsmerkmal und erlaubt, aber Name, Figuren, Streckenlayouts, Fortschrittssystem und Look werden nicht übernommen. Unser Look kommt aus dem Licht von Gipfelsturm (Himmelslicht, Felsrelief, Gegenlicht), nicht aus flachen Farbflächen.

---

## 3. Fahrradphysik (größtes Risiko)

### Modell

Ein Starrkörper „Rad plus Fahrer“ mit zwei Radkontakten, eigener Integration in fester Schrittweite. Keine Physik-Bibliothek: so bleibt alles in Node als Bot testbar und deterministisch wie bei Gipfelsturm.

**Zustand:** Position des Schwerpunkts, Geschwindigkeit, Lage als Quaternion (Gieren, Nicken, Rollen), Drehgeschwindigkeit um Nick- und Rollachse, Federweg vorn und hinten, Raddrehzahl vorn und hinten, Lenkwinkel, Gewichtsverlagerung.

**Startwerte zum Abstimmen (keine Messwerte):** Radstand 1,25 m, Raddurchmesser 29 Zoll (Radius rund 0,37 m), Masse Fahrer 75 kg plus Rad 16 kg, Schwerpunkthöhe rund 1,0 m, Federweg vorn 170 mm und hinten 160 mm, Gewichtsverlagerung plus minus 0,2 m.

**Bausteine:**

1. **Radkontakt mit Radius-Filter.** Je Rad wird das Höhenfeld an fünf Punkten unter dem Reifenumfang abgetastet und der höchste genommen. Dadurch rollt ein großes Rad über kleine Wurzeln, statt in jede Delle zu fallen. Kein Gelände-Rauschen unterhalb der Radgröße ins Fahrgefühl lassen.
2. **Reifen als steife Feder** (wenige Zentimeter Einfederung), darüber **Federung als Feder mit Dämpfer** entlang Gabel und Hinterbau, mit Durchschlag am Ende des Federwegs. Daraus entstehen die Radlasten vorn und hinten.
3. **Reibkreis je Rad.** Längskraft (Treten, Bremsen) und Querkraft (Kurve) teilen sich die Haftung `µ(Boden) mal Radlast`. Querkraft aus dem Schräglaufwinkel mit weicher Sättigung. Wer mehr verlangt, rutscht: Hinterrad versetzt (Drift, beherrschbar), Vorderrad schmiert weg (Sturz, wenn schräg).
4. **Bremsen.** Bremsmoment je Rad. Übersteigt es die Haftung, blockiert das Rad, die Reibung fällt auf den Gleitwert. Vorderradbremse plus Gewicht vorn plus hohe Verzögerung hebt das Hinterrad; kippt der Rahmen über einen Grenzwinkel, folgt der **Sturz über den Lenker**.
5. **Lenken über Schräglage.** Die Eingabe setzt eine Ziel-Schräglage (bis rund 50 Grad). Die Schräglage folgt mit einer Zeitkonstante, die Kurvenrate ergibt sich aus der koordinierten Kurve: Gierrate gleich g mal tan(Schräglage) durch Tempo. Unter rund 3 m/s wird auf direktes Lenken über den Lenkwinkel übergeblendet (Kehren in Schritttempo), wie Gipfelsturm zwischen Carven und Drehen überblendet.
6. **Gewicht vor und zurück.** Verschiebt den Schwerpunkt entlang des Rahmens: ändert die Radlasten, das Nicken bei Landungen, macht Manuals möglich (Vorderrad entlastet) und erhöht vorn die Überschlag-Gefahr.
7. **Treten.** Antriebskraft am Hinterrad aus Leistung durch Tempo, gedeckelt durch Haftung. Nur mit Hinterrad am Boden. Startwerte: 350 W Dauer, kurz 900 W.
8. **Luft.** Schwerkraft und Luftwiderstand; Nicken und Gieren des Rads relativ zur Flugbahn über die Eingaben, mit begrenzter Drehbeschleunigung. Ohne Eingabe richtet sich das Rad langsam nach der Flugbahn aus.
9. **Landung.** Aufprall über beide Federelemente. Sauber, wenn Rahmen und Landefläche nicht mehr als rund 20 Grad im Nicken und Rad und Flugrichtung nicht mehr als rund 25 Grad im Gieren auseinander liegen. Durchschlag plus zu hohe Aufprallgeschwindigkeit heißt Sturz, knapp darunter harte Landung mit Tempoverlust. Vorderrad zuerst auf flachem Boden mit Gewicht vorn heißt Überschlag.
10. **Haftung je Boden** (Startwerte für das Spiel, keine Messwerte):

| Boden | µ trocken | µ nass | Rollwiderstand | Rütteln | Staub |
|---|---|---|---|---|---|
| Erde fest | 0,95 | 0,60 | gering | gering | viel |
| Erde lose, Schotter | 0,65 | 0,50 | mittel | mittel | viel |
| Wurzeln | 0,60 quer, 0,35 längs | 0,25 | gering | hoch | wenig |
| Fels, Steinplatten | 0,85 | 0,55 | gering | hoch | keiner |
| Gras, Wiese | 0,60 | 0,40 | hoch | gering | keiner |
| Schlamm | 0,40 | 0,30 | sehr hoch | gering | Spritzer |

Bei Wurzeln hängt die Haftung vom Winkel zwischen Reifen und Wurzel ab: quer darüber hält, längs darauf rutscht. Das macht das Lesen des Bodens spielbar.

11. **Hindernisse und Wände** über die bestehende Kollision (`nearColliders`) und die Wand-Regel ab 60 Grad aus Gipfelsturm.
12. **Schrittweite.** Spielschleife 120 Hz wie bisher, darin zwei Teilschritte mit 240 Hz für die steifen Reifenfedern. Kosten messen.

### Was der erste Prototyp testet (Phase 1)

- Rad aus Grundkörpern auf der bestehenden Gipfelsturm-Rennpiste und dem Freeride-Gelände, Boden überall „Erde fest“, Schnee-Optik bleibt vorerst.
- Debug-Anzeige: Reibkreis je Rad, Radlasten als Balken, Federweg, Schräglage, Grund jedes Sturzes in Klartext („Vorderrad blockiert“, „Landung zu steil“, „Vorderrad weggerutscht“).
- Messstand `tools/bike_metrics.mjs` und Bot `tools/bike_bot.mjs` in Node.

### Woran man gutes Fahrgefühl misst

| Messgröße | Zielband (zum Abstimmen) |
|---|---|
| Kurvenantwort: volle Eingabe bis 90 Prozent der Ziel-Schräglage | 0,25 bis 0,40 s |
| Bremsweg aus 40 km/h, Erde fest, beide Bremsen, Gewicht hinten | 9 bis 12 m ohne Überschlag |
| Nur Vorderbremse voll, Gewicht vorn, aus 30 km/h | Überschlag muss passieren |
| Stufe 10 cm bei 15 km/h, keine Eingabe | kein Sturz, Rahmen beruhigt sich in unter 1 s |
| Stufe 35 cm bei 15 km/h ohne Gewicht hinten | harte Landung oder Sturz; mit Gewicht hinten oder Bunny Hop kein Sturz |
| Endtempo auf 30 Prozent Gefälle, rollen lassen | 45 bis 60 km/h |
| Ruhelage auf ebenem Boden | kein Zittern: Nicken unter 0,2 Grad, Federweg ruhig |
| Stabilität | 10.000 Zufallsstarts ohne NaN, ohne Durchfallen durch das Gelände |
| Bot auf der Rennpiste | fährt durch ohne Sturz bei vorsichtigem Stil, Stürze beim schnellen Stil nur mit lesbarem Grund |
| Mensch | Noah fährt drei Minuten und beantwortet: Lenkt es schnell genug? War jeder Sturz verständlich? Will ich nochmal? |

---

## 4. Optik und Design-System

### Sommerberg

- **Boden-Shader** (`ground.js`): mischt Erde, lose Erde, Wurzeln, Fels, Gras und Schlamm nach der Bodenkarte aus `surfaceAt`; Trailmitte dunkler und glatter gefahren, Ränder mit Laub und Nadeln; Mikrorelief per Normalen, nicht per Geometrie.
- **Reifenspuren** über die Spuren-Textur aus `snow.js`: Profilabdruck in Erde und Schlamm, Rutschspur beim Bremsen, keine Spur auf Fels.
- **Staub:** Fahne hinter dem Hinterrad nach Tempo und Bodenart, schwer beim Bremsen, hängt in der Luft und leuchtet im Gegenlicht (Streuung nach Sonnenwinkel).
- **Gras und Kraut** als mitwandernde Schicht nahe am Fahrer, weiter weg als Textur.
- **Wald:** Fichten aus `ultratrees.js` ohne Schnee, dazu Lärchen und Buchen; Lichtungen und Almwiesen.
- **Licht:** Himmelslicht und Lichtstrahlen aus Ultra bleiben; warme, tiefe Sonne als Standard.

### Stimmungen (Rennserie)

Später Nachmittag (Standard), Morgennebel im Wald, Mittagshitze mit viel Staub, Gewitterregen mit nassen Wurzeln und Schlamm, Abendrot, Nachtfahrt mit Lampe am Lenker (Lichtkegel), Herbstlaub (spätere Saison), Föhnsturm mit klarer Fernsicht.

### Design-System (Vorschlag)

| Wert | Festlegung | Grund |
|---|---|---|
| Grundfarbe | Nadelwald `#17211B`, Fläche `#22302A` | dunkler Waldboden statt Winternacht |
| Papier | `#EEE9DD` | gebleichtes Holz der Trailschilder |
| Akzent | Farnlicht `#C6D64A` | Licht auf Farn; bewusst kein Orange wie bei Gipfelsturm |
| Nebenfarbe | Lehm `#B5653A`, nur für Flächen und Staub, nie für Knöpfe | Bezug zum Boden |
| Signal | Bestzeit `#7FB069`, Fehler `#D64933` | |
| Schriftpaar | Big Shoulders Stencil Display (Titel, Zahlen groß), Instrument Sans (Text), JetBrains Mono (Zeiten, tabellarisch) | Schablonenschrift wie gesprühte Trailmarkierung |
| Radius | 2 px | gesägte Holzkante |
| Abstände | Raster 4 px | |
| Symbole | Phosphor, Strich 1,75 px | |
| Modus | dunkel im Spiel, Papier für Shop und Ergebnis | |

Vor dem Bau der Oberfläche (Phase 4) folgt die Recherche nach Leitfaden Teil 0: mindestens drei aktuelle ausgezeichnete Seiten, zwei aus fremden Branchen, je ein übernommenes Prinzip. Das ist noch offen.

---

## 5. Namen

Grobe Prüfung per Websuche am 2026-12-02. Keine Markenrecherche (EUIPO, Patentamt) gemacht; die ist vor einem Verkauf oder Portal-Start nötig.

| Name | Begründung | Grobe Prüfung |
|---|---|---|
| **Talsturm** (gewählt) | Gegenstück zu Gipfelsturm: hinauf im Winter, hinab im Sommer. Kurz, deutsch, als Familie erkennbar. | kein Spiel mit diesem Namen gefunden |
| Staublinie | Staubfahne und Linienwahl in einem Wort, passt zur Leitidee | kein Spiel gefunden |
| Wurzelwerk | Bild für den Boden, den man lesen muss | kein Spiel gefunden |
| Erdrausch | Wie ein Pulverrausch, nur im Sommer | kein Spiel gefunden |
| Gipfelsturm Trail | Nutzt die bestehende Marke und Reichweite der Videos | „Gipfelsturm“ nur als Begriff fürs Bergauffahren gefunden |

Verworfen: „Dustline“ (schon ein Steam-Spiel und Browser-Spiele mit diesem Namen).

---

## Verknüpfungen

- `FORTSCHRITT.md` (Phasenplan)
- Vault: Gipfelsturm (Three.js-Skispiel), Gipfelsturm Geld verdienen (Ideen und Recht), App-Projekt-Ablauf
