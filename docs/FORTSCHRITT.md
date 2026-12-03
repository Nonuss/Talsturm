# Talsturm: Fortschritt und Phasenplan

Bergab-Mountainbike-Spiel auf der Technik von Gipfelsturm (Three.js 0.187, Vite). Konzept, Bestandsaufnahme, Physikmodell und Design-System stehen in `KONZEPT.md`. Neueste Einträge stehen oben.

## Stand

| Punkt | Wert |
|---|---|
| Aktuelle Phase | Phase 0 (Grundlage), noch nicht begonnen |
| Letzter Prüflauf | keiner, bisher nur geplant |
| Offene Fehler | keine |
| Entwicklung | 3.12.2026 bis spätestens 11.2.2027 (höchstens zehn Wochen, Noahs Vorgabe) |
| Veröffentlichung | im Frühjahr 2027, genauer Tag offen (Noah entscheidet) |
| Vorlage | `ski-vorlage.nosync/` = Gipfelsturm v60 (Commit 279b96f), nur lesen, nie ändern, nichts ins Ski-Repository pushen |
| Code | `spiel.nosync/` (wird in Phase 0 angelegt), Repository `Nonuss/talsturm`, online unter `https://nonuss.github.io/talsturm/` |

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

- Genauer Veröffentlichungstag im Frühjahr 2027 (Noah).
- Markenrecherche „Talsturm“ (nur Websuche gemacht, kein Spiel mit dem Namen gefunden).
- Fels-Modelle aus `models.glb` übernehmbar oder neu bauen.
- Dual Slalom und Enduro nach dem Start.
- Ob Gipfelsturm-Spieler ein Willkommens-Trikot bekommen.
- Portal-Fassung (CrazyGames oder ähnlich) nach dem Start.

## Verlauf

### 2026-12-02: Planung

- Gipfelsturm v60 als Lesekopie nach `ski-vorlage.nosync/` geklont (Commit 279b96f).
- Bestandsaufnahme, Konzept, Physikmodell, Optik, Design-System und Namen in `KONZEPT.md`.
- Entscheidungen von Noah siehe oben. Nichts gebaut.
