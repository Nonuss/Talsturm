# Talsturm: Fortschritt und Phasenplan

Bergab-Mountainbike-Spiel auf der Technik von Gipfelsturm (Three.js 0.187, Vite). Konzept, Bestandsaufnahme, Physikmodell und Design-System stehen in `KONZEPT.md`. Neueste Einträge stehen oben.

## Stand

| Punkt | Wert |
|---|---|
| Aktuelle Phase | Phase 1 (Rad-Prototyp) gebaut und gemessen; offen ist Noahs Testfahrt von drei Minuten (eigentliche Abnahme). Auf Noahs Wunsch vorgezogen: Grundoptik Sommer-Trail aus Phase 4 (Boden, Pflanzen, Holz, Licht, Staub). Phase 0 fertig. |
| Letzter Prüflauf | 3.12.2026 nach dem Sommer-Umbau: `node tools/bike_metrics.mjs` 10 von 10 im Zielband; `node tools/bike_bot.mjs` alle vier Rennpisten vorsichtig ohne Sturz, 10.000 Zufallsstarts ohne NaN und ohne Durchfallen; `npm run build` ohne Fehler; online ohne Konsolenfehler |
| Offene Fehler | keine der Stufe „kaputt“; Beobachtungen siehe Offen |
| Cache | `talsturm-v2` (online seit 3.12.2026) |
| Lokal | `npm run dev`, dann `http://localhost:5184` (Taste N schaltet Ski und Rad, I blendet die Debug-Anzeige aus) |
| Entwicklung | 3.12.2026 bis spätestens 11.2.2027 (höchstens zehn Wochen, Noahs Vorgabe) |
| Veröffentlichung | im Frühjahr 2027, genauer Tag offen (Noah entscheidet) |
| Vorlage | `ski-vorlage.nosync/` = Gipfelsturm v60 (Commit 279b96f), nur lesen, nie ändern, nichts ins Ski-Repository pushen |
| Code | `spiel.nosync/` mit eigenem Git (Zweig `main`), Repository `Nonuss/Talsturm` (öffentlich), online unter `https://nonuss.github.io/Talsturm/` (Pages über GitHub Actions, jeder Push auf `main` veröffentlicht) |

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

### Phase 2: Fahrer, Kamera, Sturz (14. bis 20.12.)

- **Ziel:** Ein glaubwürdiger Fahrer auf einem echten Rad-Modell, der mitarbeitet: aufstehen in Abfahrten, in Kurven neigen, Arme und Beine federn, Bunny Hop und Pumpen.
- **Dateien:** `src/bike/rider.js` (IK aus `skier.js`), `src/bike/bikemodel.js`, `tools/blender_rider.py`, `tools/blender_bike.py`, `public/models/talsturm.glb`; Fahrer als eigene Masse auf einer Feder in der Physik (Pumpen gewinnt Tempo, Vorspannen vor dem Hop); Kamera hinter dem Fahrer mit Blick voraus, Ego-Sicht auf C; Sturz mit Fahrer, der vom Rad geht, Rad rollt weiter.
- **Abnahme:** Hände bleiben am Lenker und Füße auf den Pedalen in allen Lagen (Bild für Bild geprüft); Pumpen durch eine Senke bringt messbar Tempo; Bunny Hop über 40 cm Hindernis; Kamera ruckelt nicht bei Bodenwellen.
- **Prüfung:** Standbildreihe von Kurve, Hop, Manual, Landung, Sturz; Bot-Messung Tempo mit und ohne Pumpen; Bildzeit auf allen Stufen.

### Phase 3: Sommerberg und Haftung (21.12. bis 3.1.)

- **Ziel:** Der endlose Berg aus Natur-Trail und Bikepark-Abschnitten mit echter Bodenkarte und Haftung je Boden, abwechselnd wie bei Gipfelsturm, dazu vier Downhill-Strecken.
- **Dateien:** `src/piste.js` als `src/trail.js` (neue Zonen: Waldtrail mit Anliegern, Wurzelteppich, Steinfeld, Kehren, Almwiese, Drop-Zone mit Umfahrung, Sprunglinie, Holzstege, Bachquerung, Forstweg-Querung, Big-Line), `src/course.js` (Bodenkarte, Haftungstabelle, Zeitmessbänder statt Tore, vier Rennstrecken statt vier Disziplinen), `src/jumps.js` (Tempo-Modell mit Radreibung), Wurzeln und Steine als Gelände plus Kollisionen; `tools/trail_validate.mjs`, `tools/terrain_scan.mjs` angepasst.
- **Abnahme:** Bot fährt 20 Seeds je 3 km; Sprünge und Drops landen bei Anlauftempo auf der Landung (wie bei Gipfelsturm ausgelegt); jede Zonenart kommt in 20 Seeds mindestens fünfmal vor; keine Gelände-Stufe über 8 cm im Trail ohne Absicht; Haftung je Boden im Bot sichtbar (Bremsweg auf Wurzeln länger als auf Erde).
- **Prüfung:** `node tools/trail_validate.mjs` mit Bericht `docs/validation_trail.json`; Flächenscan; Reliefbild je Seed; Standbilder jeder Zonenart (noch mit Grundoptik).

### Phase 4: Sommer-Optik und Signatur-Moment (4. bis 13.1.)

- **Ziel:** Der Berg sieht nach Sommer aus, der Signatur-Moment (Anbremsen vor dem Anlieger im Gegenlicht mit leuchtender Staubfahne) sitzt.
- **Dateien:** `src/ground.js` (Boden-Shader, Reifenspuren aus der Spuren-Technik von `snow.js`), `src/grass.js` (aus `powder.js`), `src/particles.js` (Staub, Erdbrocken, Regen), `src/world.js` (Sommer-Kulisse, Wald, Almhütten, Stimmungen), `src/ultratrees.js` (Fichten ohne Schnee, Lärchen, Buchen), `src/ultraglsl.js`, `src/quality.js`.
- **Abnahme:** Signatur-Moment als Standbildreihe abgenommen von Noah; keine sichtbaren Ränder der Grasschicht (Differenzbild mit und ohne); Bildzeit bei 2560 mal 1440: Hoch höchstens wie Gipfelsturm (27 bis 32 ms), Mittel, Niedrig, Sparsam entsprechend; nichts erinnert an bekannte Bike-Spiele.
- **Prüfung:** Standbilder je Stimmung und Zonenart auf allen Grafikstufen, Bildzeit-Tabelle, Selbstprüfung mit Leitfaden Teil 5 und 5c.

### Phase 5: Tricks, Wertung, Rennen (14. bis 24.1.)

- **Ziel:** Das Spiel macht Spaß über längere Zeit: Tricks und Punktekonto im Endlos-Berg, Downhill-Rennen mit Zeit, Geist und Rennserie.
- **Dateien:** `src/tricks.js` (Manual, Whip, Tabletop, Flips, Posen, saubere Landung), Punktekonto aus `main.js`, `src/ghost.js` (Rad-Probe), `src/cup.js` (zehn Rennen mit Sommer-Stimmungen, Regen mit nassen Wurzeln, Nacht mit Lampe), `tools/cup_fast.mjs` (Medaillenzeiten).
- **Abnahme:** jeder Trick vom Bot sauber gelandet und mit falscher Haltung gestürzt; Medaillen aus dem schnellsten fehlerfreien Bot; Geist bleibt nach Neustart sichtbar; Münzen rund 20 je Minute.
- **Prüfung:** Trick-Bot, Cup-Bot, Standbilder je Trick, Münzrechnung in `tools/gear_stats.mjs`.

### Phase 6: Menü, Design-System, Shop, Tutorial (25. bis 31.1.)

- **Ziel:** Eigenes Gesicht: Startbildschirm, HUD, Shop als 3D-Laden, Zurückspulen, Tutorial, alles im Design-System aus `KONZEPT.md`.
- **Dateien:** vorher Award-Recherche nach Leitfaden Teil 0 (mindestens drei Seiten, zwei aus fremden Branchen); `src/style.css`, `index.html`, `src/hud.js`, `src/menu.js`, `src/shop.js`, `src/shop3d.js`, `src/bike/gear.js` (Bikes in vier Klassen mit Werten, Helme, Trikots, Legenden-Bike), `src/tour.js`, `src/rewind.js`; `main.js` dabei aufteilen.
- **Abnahme:** Menü vollständig mit Tastatur, Maus und Finger; alle sichtbaren Texte gelesen (keine Gedankenstriche); Werte der Bikes wirken messbar in der Physik; Zurückspulen gibt keine Punkte doppelt; Leitfaden-Checkliste Teil 10.
- **Prüfung:** Standbilder Menü bei Desktop, 667 mal 375 und 390 px; `node tools/gear_stats.mjs`; Bot mit jedem Bike.

### Phase 7: Handy, Gamepad, Ton, Leistung (1. bis 7.2.)

- **Ziel:** Läuft gut auf Handy und schwachem Laptop, klingt nach Rad.
- **Dateien:** `src/touch.js` (Joystick, Treten, Bremse V und H, Hop, Auto-Treten), Gamepad-Steuerung, `src/audio.js` (Freilauf, Reifen je Boden, Federung, Kette, Bremsen, Wind), Leistungsfeinschliff.
- **Abnahme:** auf dem iPhone spielbar im Querformat, nichts überlappt; Sparsam auf schwachem Gerät flüssig; Ton pausiert im Hintergrund; Gamepad steuert alles.
- **Prüfung:** Bildzeit aller Stufen, Handy-Test durch Noah, Standbilder der Touch-Oberfläche.

### Phase 8: Spieltest und Startreife (8. bis 11.2.)

- **Ziel:** Fertig zum Veröffentlichen im Frühjahr.
- **Dateien:** Fehlerliste aus dem Spieltest, Impressum und Datenschutz (nur lokale Speicherung, keine Daten nach außen), `src/donate.js` mit Link, Version im Cache.
- **Abnahme:** Noah hat Endlos-Berg und alle Rennen gespielt; keine offenen Fehler der Stufe „kaputt“; Rechtstexte stehen; Markenrecherche für „Talsturm“ (EUIPO, Patentamt) gemacht oder als offen vermerkt.
- **Prüfung:** alle Bots, Standbilder, Bildzeit-Tabelle, Leitfaden-Checkliste Teil 10.

## Offen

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
