# Entwurf: Menü und erstes Rennen „Grathang“ (Descenders-Auftrag, Schritt 2)

Stand 8.12.2026, mit Noah abgestimmt im Chat. Zweig `neu`.

## Absicht

Noah will ein Menü mit „Endlos“ und „Rennen“ und dazu ein erstes Rennen, das „wirklich realistisch aussieht“ und „ganz besonders“ ist, weil die Endlos-Strecken im Moment noch sehr langweilig wirken. Woran man sich nach dem Rennen erinnern soll: „So richtig coole Jumps, mit guten Tricks.“ Gewertet wird nur die Zeit (Noahs Wahl): Die Sprünge sind groß genug für Flips und 360, die Tricks sind aber Kür ohne Punkte.

## Ziele

- Ein Titelmenü mit „Endlos“, „Rennen“ und „Steuerung“, Esc öffnet im Spiel ein Pausenmenü (Weiter, Neustart, Menü).
- Eine von Hand gebaute Rennstrecke „Grathang“, rund 2 km, rund 2,5 bis 3 Minuten, immer gleich.
- Herzstück sind große, sauber landbare Sprünge: die Sprungschneise mit sechs Sprüngen im Takt, das Road Gap und der Zielsprung.
- Rennausstattung, die nach echtem Downhill-Rennen aussieht: Absperrband, Starthaus, Zwischenzeit-Bögen, Zielbogen, Fangnetz, Fahnen, Prallschutz.
- Zeitnahme mit Countdown, drei Zwischenzeiten mit Abstand zur Bestzeit, Ergebnisbild mit Medaille, gespeicherte Bestzeit.

## Nicht in diesem Schritt

- Tricks zählen im Rennen nicht (Noahs Wahl). Geist der Bestzeit, weitere Strecken, Rennserie, Zuschauer (kommen mit dem neuen Fahrermodell in Schritt 4), Handy-Steuerung fürs Rennen (Phase G), Ton außer dem Countdown.
- Die Endlos-Strecken werden hier nicht umgebaut; das ist Schritt 3 (Sprunglinien). Was die Rennstrecke an Bausteinen braucht (Sprünge mit vorgegebenem Tempo), darf Schritt 3 später nutzen.

## Was nicht passieren darf

- Die Strecke wirkt wie ein weiterer Abschnitt aus dem Zufallsgenerator.
- Ein Sprung ist mit dem Tempo, das man dort tatsächlich hat, nicht sauber landbar.
- Endlos wird schlechter: Bot, Tests und Bildzeit im Endlos-Modus bleiben mindestens so gut wie mit Commit 046fe44.
- Look, Strecken oder Namen aus Descenders oder anderen Bike-Spielen. Nur das Fahrgefühl ist Vorbild.
- Gedankenstriche oder erfundene Fakten in sichtbaren Texten.

## Ansätze (mit Noah entschieden)

| Ansatz | Vorteil | Nachteil | Entscheidung |
|---|---|---|---|
| Feste Abschnitte aus dem Endlos-Baukasten | schnell, alles schon geprüft | wirkt wie Endlos, das Noah langweilig findet | verworfen (Noah) |
| **Strecke als Bauplan im Code** | jede Stelle genau geformt, gleiche Physik, Gelände und Grafik, Bot prüft jeden Sprung | Strecke fällt weiter streng bergab (keine Gegenanstiege), Linienform an das Linienmodell gebunden | **gewählt** (Noah, 8.12.) |
| Strecke als Modell in Blender | jede Form, auch Schlucht oder Felswand | Physik und Bot müssten erst auf Modellen fahren lernen, mehrere Tage ohne Springen, hohes Risiko | verworfen |
| Wertung: Tricks verkürzen die Zeit | Tricks lohnen sich | Noah will klassisch | verworfen (Noah) |
| **Wertung: nur Zeit** | klares Downhill-Rennen | Tricks sind nur Kür | **gewählt** (Noah) |

## Die Strecke „Grathang“ (Name vorläufig)

Rund 2 km, Höhenunterschied ergibt sich aus den Gefällen (rund 300 bis 350 m).

| km | Abschnitt | Inhalt |
|---|---|---|
| Start | Starthaus | Holzrampe mit rund 35 % Gefälle auf einem Grat über der Baumgrenze, Blick ins Tal, Countdown |
| 0,0 bis 0,45 | Waldschuss | schnelle Anlieger durch Fichten, Wurzeln, zwei kleine Step-downs zum Einfahren |
| 0,45 | Zwischenzeit 1 | Bogen |
| 0,45 bis 0,7 | Felskante | Felsplatten, dann schnelle Linie über einen Drop von rund 2 m oder langsamere Umfahrung |
| 0,7 bis 1,15 | Sprungschneise (Herzstück) | sechs große Sprünge im Takt in einer Schneise durch den Wald, ein Anlieger zwischen je zwei Sprüngen, 45 bis 50 km/h, Ziel 1,2 bis 1,6 s Luft |
| 1,15 | Zwischenzeit 2 | Bogen |
| 1,15 bis 1,45 | Steilhang | enge Kehren, Wurzeln, Bremspunkte |
| 1,45 bis 1,6 | Road Gap | Sprung über einen Forstweg, rund 12 m Lücke |
| 1,6 | Zwischenzeit 3 | Bogen |
| 1,6 bis 2,0 | Zielhang und Zielsprung | offene Wiese mit Wellen, dann großer Step-down über die Zielarena, Ziel rund 2 s Luft, Landung kurz vor der Zeitmessung; danach Auslauf |

Die genauen Maße (Gefälle, Radien, Sprunghöhen, Abstände) legt der Bauplan fest und der Bot bestätigt sie. Wenn sich ein Luftzeit-Ziel mit sauberer Landung nicht erreichen lässt, gilt die saubere Landung, und Noah bekommt die erreichten Werte gemeldet.

## Technik (Festlegungen)

- **Linie:** neue Klasse für eine feste Strecke (`src/trail/course.js`), die dieselbe Schnittstelle wie `TrailLine` bietet (`at`, `sAtZ`, `nearest`, `zoneAt`, `zones`, `features`, `ensure`, `gradeAt`, `widthAt`, `reliefAt`, `K`, `fin`, `seed`). Die Strecke steht als Daten in `src/trail/courses/grathang.js`: Abschnitte mit Gefälle, Breite, Richtungsverlauf und Anliegern sowie von Hand gesetzte Hindernisse. Nach dem Auslauf läuft die Linie flach weiter, damit Gelände und Kamera nie ins Leere schauen.
- **Sprünge mit vorgegebenem Tempo:** `designJump` und `designDrop` bekommen eine Variante, die mit einem vorgegebenen Kantentempo statt dem Gleichgewichtstempo des Gefälles rechnet. Die Endlos-Strecke ruft weiter die alte Form auf und bleibt Bit für Bit gleich.
- **Neue Abschnittsarten** für Grat (keine Bäume, Fels und Gras), Schneise (Bäume nur abseits), Forstweg und Zielarena, eingetragen in die Tabellen für Bäume, Streugut und Buchenanteil.
- **Gitter-Worker:** `src/render/meshworker.js` baut die Linie heute aus dem Startwert nach. Er bekommt stattdessen eine Beschreibung (Startwert oder Streckenname) und baut daraus dieselbe Linie.
- **Rennen:** `src/game/race.js` ohne DOM, in Node testbar: Countdown, Uhr in festen Schritten der Spielschleife, Zwischenzeiten, Ziel, Abstand zur Bestzeit, Medaillengrenzen, Speichern unter `talsturm_rennen_grathang` (Bestzeit und Zwischenzeiten der Bestfahrt).
- **Stürze und Absperrung:** Nach einem Sturz Neustart wie im Endlos-Modus 10 m zurück, die Uhr läuft weiter. Wer mehr als rund 3 m außerhalb des Absperrbands ist, wird an der nächsten Stelle der Strecke neu gesetzt; auch dabei läuft die Uhr weiter.
- **Medaillen:** aus dem harten Bot: Gold knapp über seiner Zeit, Silber und Bronze mit Abstand darüber. Die genauen Grenzen nach Noahs erster Fahrt nachschärfen.
- **Rennausstattung:** `src/render/raceprops.js` (Absperrband auf Pflöcken als Instanzen, Starthaus, Zwischenzeit-Bögen, Zielbogen, Fangnetz, Fahnen mit „Talsturm“, Prallschutz an trailnahen Stämmen, Forstweg). Modelle aus Grundkörpern oder Blender, sparsam für alle Grafikstufen.
- **Menü und Anzeige:** Titelmenü als Ebene über dem Spiel; im Hintergrund fährt der Bot den Grathang. „Rennen“ startet ohne Neuladen am Starthaus; „Endlos“ lädt die Seite mit `?mode=endlos` neu (sauberer als die Welt im Spiel abzubauen). Esc im Spiel öffnet das Pausenmenü. Adresszusätze `?mode=rennen` und `?mode=endlos` überspringen das Menü (für Tests). Anzeige im Rennen: Uhr groß in Monoschrift, Zwischenzeit mit Abstand (grün schneller, rot langsamer), Ergebnisbild mit Zeit, Medaille, Bestzeit, „Nochmal“ und „Menü“.
- **Design-System** aus `KONZEPT.md` Abschnitt 4: Nadelwald, Papier, Farnlicht als Akzent; Schriften Big Shoulders Stencil Display (Titel, große Zahlen), Instrument Sans (Text), JetBrains Mono (Zeiten), alle unter freier Lizenz (OFL), selbst gehostet unter `public/fonts/` (Download von Noah erlaubt am 8.12.). Radius 2 px. Menü Stufe A (nie kaputt, per Tastatur bedienbar), Startbild mit C-Anspruch.
- **Ton:** nur Countdown-Piepen über Web Audio (kurze Sinustöne), kein Hintergrundton.

## Prüfung

- `npm test` grün, neue Tests: Strecke deterministisch und im Worker gleich, jeder Sprung der Strecke mit seinem Auslegungstempo im Landefenster (Wurfbahn), Rennuhr, Zwischenzeiten, Ziel, Speichern.
- Bot auf dem Grathang (vorsichtig und hart, `tools/trail_bot.mjs` mit Streckenwahl): vorsichtig ohne Sturz, hart alle Landungen sauber und im Fenster, Anlauf jedes Sprungs innerhalb ±15 % der Auslegung; gemessene Luftzeiten je Sprung in der Ausgabe.
- Endlos unverändert: Bot wie mit 046fe44, `bike_metrics` 14 von 14.
- Bildzeit auf allen Grafikstufen im Rennen und im Endlos-Modus; Standbilder Starthaus, Sprungschneise mit Flip, Road Gap, Zielsprung, Menü, Ergebnisbild.

## Reihenfolge (Risiko zuerst)

1. Feste Linie und Sprünge mit vorgegebenem Tempo, zuerst Sprungschneise und Zielsprung, Bot bestätigt.
2. Ganze Strecke, Worker, neue Abschnittsarten.
3. Rennuhr, Zwischenzeiten, Ziel, Absperrung, Bestzeit.
4. Rennausstattung.
5. Menü, Pausenmenü, Ergebnisbild, Schriften, Countdown-Ton.
6. Prüfen, veröffentlichen, Fortschritt und Vault.

## Dem Bauenden überlassen

Genaue Maße der Strecke innerhalb der Zielwerte, Aussehen der Rennausstattung im Design-System, Medaillenfaktoren bis Noahs Fahrt, Aufbau der Menü-Ebene, ob die Rennausstattung in Blender oder aus Grundkörpern entsteht.

## Meine Festlegungen (Noah bitte prüfen)

- Name „Grathang“ vorläufig.
- Uhr läuft bei Sturz und Zurücksetzen weiter, keine Strafsekunden.
- Zurücksetzen ab rund 3 m außerhalb des Absperrbands.
- „Endlos“ aus dem Menü lädt die Seite neu (rund eine Sekunde), „Rennen“ nicht.
- Im Hintergrund des Menüs fährt der Bot den Grathang.
