# Talsturm neu: Entwurf

Stand 2026-12-03. Ersetzt die Grundidee „Gipfelsturm auf Rädern“ aus `docs/KONZEPT.md`. Was dort zu Name, Design-System, gemeinsamer Herkunft mit Gipfelsturm und Geld steht, gilt weiter, soweit hier nichts anderes steht.

## 1. Absicht

Noah ist mit dem jetzigen Talsturm (Phase 1 plus Sommer-Optik, online als v2) sehr unzufrieden: Es sieht schlecht aus, vor allem der Boden, es fühlt sich nicht nach Radfahren an, es gibt keine Tricks, und beim Sturz fliegt ein Ski weg. Die Ursache liegt in der Grundlage: Die Welt ist ein breiter Ski-Hang (20 bis 60 m, gleichmäßig steil), auf den eine Erdspur nur aufgemalt ist. Man fährt deshalb geradeaus, und der Boden hat keine Form.

Ziel ist ein Mountainbike-Spiel mit dem Gefühl von Descenders: Kamera hinter dem Fahrer, bergab, viel springen, Tricks, schwierige Stellen, Flow. Dazu endlos wie Gipfelsturm, mit Abschnitten nach dem Vorbild echter Trails, deren Art und Schwierigkeit sich abwechseln. Alles soll gut machbar sein. Der Fahrer soll realistisch aussehen.

Wörtlich von Noah: „Radfahren ist nicht dasselbe wie Skifahren, die wollen viel mehr springen und Tricks machen und schwierige Stellen haben und nicht nur geradeaus fahren.“ Und: „Ich will einfach so ein Gefühl wie bei Descenders schaffen, aber halt auch Endless, und dass du dich halt auch bei echten Trails orientierst.“

## 2. Ziele, Nicht-Ziele, Anti-Ziele

**Ziele**
- Der Trail ist das Spielfeld: ein schmaler Weg mit eigener Form, in den Berg geschnitten, der kurvt, springt, abfällt und technisch wird.
- Endlos-Berg als Kern: Abschnitte wie auf echten Trails, Art und Schwierigkeit wechseln sich ab, nie lange dasselbe.
- Schwer, aber fair (Noahs „gut machbar“, siehe Abschnitt 6.4): an jedem einzelnen harten Hindernis eine leichte Umfahrung (siehe 5.2); Sprünge so gebaut, dass man bei normalem Tempo in der Landung ankommt; Landungen verzeihen viel.
- Tricks in der Luft mit Punkten, die erst nach sauberer Landung zählen.
- Realistischer Fahrer auf einem realistischen Rad, der sichtbar mitarbeitet.
- Ein Boden, der nach Erde, Wurzeln, Steinen und Wald aussieht, nah und fern.
- Downhill-Rennen auf festen Strecken mit Zeit und Geist bleiben (Entscheidung vom 2026-12-02).

**Nicht-Ziele (vorerst)**
- Mehrspieler, Online-Bestenlisten.
- Bergauf fahren, Enduro-Transfers, Dual Slalom.
- Freies Gelände abseits des Trails als Spielfläche. Man kann neben den Trail fahren, aber dort gibt es nichts zu tun.
- Vollständige Rennserie mit zehn Stimmungen vor dem Start der Grundmodi.

**Anti-Ziele (wäre ein Fehlschlag, selbst wenn es technisch läuft)**
- Geradeaus über einen breiten Hang fahren.
- Ein Boden, der wie eine bemalte Fläche wirkt.
- Stürze, die man nicht versteht oder die ohne klaren Fehler passieren.
- Ski-Reste jeder Art (Tore, Ski, Pisten-Wortwahl, Schnee-Logik).
- Ein Nachbau von Descenders oder eines anderen Spiels: kein Name, keine Figuren, kein Streckenlayout, kein Punktesystem mit deren Begriffen, kein Look. Übernommen wird nur das Gattungsgefühl (Kamera hinter dem Fahrer, zufällige Abfahrten, Luft-Tricks), das viele Spiele teilen.

## 3. Rahmen

- Browser-Spiel, Three.js 0.187 und Vite wie bisher, veröffentlicht über GitHub Pages aus `Nonuss/Talsturm` (Zweig `main`, jeder Push veröffentlicht).
- Gleicher Ursprung wie Gipfelsturm (`nonuss.github.io`): jeder `localStorage`-Schlüssel beginnt mit `talsturm_`, Cache-Name `talsturm-vN` in `public/sw.js`, bei jeder Veröffentlichung hochzählen.
- Gipfelsturm wird nie verändert; `ski-vorlage.nosync/` wird nur gelesen.
- Fahrradphysik ohne Physik-Bibliothek, deterministisch, in Node lauffähig (kein DOM), damit Messstand und Bots weiter funktionieren.
- Zeitrahmen: Entwicklung bis spätestens 11.2.2027 (Noahs Vorgabe von höchstens zehn Wochen ab 3.12.2026), Veröffentlichung im Frühjahr 2027.
- Leistung: Ziel 60 Bilder je Sekunde auf einem aktuellen Laptop in der Stufe Hoch; Grafikstufen Ultra bis Sparsam bleiben (`src/quality.js`).
- Keine Gedankenstriche in sichtbaren Spieltexten, keine erfundenen Fakten, Kommentare kurz auf Deutsch.
- Dateien herunterladen (zum Beispiel Texturen aus freien Bibliotheken) nur nach Noahs ausdrücklichem OK im Chat, mit Dateiname, Quelle und Größe.

## 4. Ansätze

| Ansatz | Kurz | Vorteil | Nachteil |
|---|---|---|---|
| **1. Neues Spiel auf frischer Grundlage (gewählt)** | Neuer, schlanker Code im selben Repository, gebaut um den Trail herum. Gezielt übernommen: Fahrradphysik, Licht und Himmel, Bot-Tests, Grafikstufen, Veröffentlichung. | Keine Ski-Reste, kleine Dateien, alles passt zur neuen Idee. | Die ersten ein bis zwei Wochen sieht man weniger, Menü, Shop und Rennen entstehen neu. |
| 2. Umbau des bestehenden Codes | Ski-Hang behalten, Trail-Generator obendrauf. | Schneller sichtbare Ergebnisse. | Ski-Bauweise steckt überall (fünf breite Spuren, Tore, Ski-Sturz, `main.js` mit 161 KB); Aufräumen kostet fast so viel wie neu, Reste bleiben. |
| 3. Spiele-Engine (Godot, Unity) | Neu in einer Engine mit Web-Export. | Fertige Werkzeuge. | Schwerer und langsamer im Browser, Editoren kaum von Claude bedienbar, funktionierende Physik und Technik verloren. Verworfen. |

Noah hat am 2026-12-03 Ansatz 1 gewählt. Begründung: Er will ausdrücklich eine neue Philosophie, und Fahrgefühl und Boden scheitern genau an der Ski-Grundlage, die Ansatz 2 behalten würde.

## 5. Was entschieden ist

### 5.1 Spielgefühl und Kamera
- Kamera hinter und leicht über dem Fahrer, folgt weich der Fahrtrichtung und dem Trail, schaut in Kurven etwas voraus. Bei hohem Tempo leicht weiter weg und flacher. Zweite Kamera aus der Sicht des Fahrers auf Taste C.
- Tempo kommt aus dem Gefälle, aus Pumpen in Senken und aus Treten auf flachen Stücken. Bremsen kostet Flow.
- Die Welt ist ein Trail, nicht ein Hang: Der Fahrer soll die Linie lesen, Kurven anbremsen, über Sprünge gehen, schwierige Stellen meistern oder umfahren.

### 5.2 Endlos-Berg: Trail als Linie mit Abschnitten
- Der Trail ist eine Mittellinie (Kurve im Raum) mit Breite, Querneigung (für Anlieger) und Höhenprofil. Der Berg wird um den Trail herum erzeugt: Der Trail wird in das Gelände geschnitten, Böschungen gehen weich ins Umland über.
- Der Trail besteht aus Abschnitten von 150 bis 400 m. Jeder Abschnitt hat eine **Art** und eine **Schwierigkeit**. Am Anfang jedes Abschnitts steht ein Trailschild mit Name und Farbe, wie im Bikepark.
- **Schwierigkeit**: blau (leicht), rot (mittel), schwarz (schwer). Farben wie in europäischen Bikeparks.
- **Arten** (nach echten Trails):

| Art | Was drin ist | Schwierigkeit |
|---|---|---|
| Flowtrail | Anlieger, Wellen (Roller), kleine Tables, schnell und rund | blau, rot |
| Sprunglinie | Folge von Tables, Doubles und Step-downs mit gleichem Rhythmus | rot, schwarz |
| Waldtrail technisch | Wurzelteppiche, Steinfelder, enge Bäume, kleine Absätze | rot, schwarz |
| Drop-Zone | Drops von 0,5 bis 2 m, daneben eine Umfahrung | rot, schwarz |
| Northshore | Holzstege, schmale Brücken, Holz-Anlieger und Holz-Drops | blau, rot, schwarz |
| Steilstück mit Kehren | steil, enge Spitzkehren, Bremsen nötig | rot, schwarz |
| Steinplatten | große Felsplatten, Rollen über Kanten | rot, schwarz |
| Almweg | breit, ruhig, ausrollen, Ausblick | blau (Ruhezone) |

- **Abwechslung**: Auf eine schwarze Zone folgt nie direkt eine zweite schwarze; nach höchstens drei anspruchsvollen Abschnitten kommt eine Ruhezone (Almweg oder blauer Flowtrail); dieselbe Art kommt nie zweimal hintereinander. Die Schwierigkeit steigt mit der Strecke nicht stetig an, sie wechselt wie bei Gipfelsturm.
- **Umfahrungen** gibt es je Hindernis, nicht als zweiter Trail neben einem ganzen Abschnitt: Jeder Drop über 0,5 m, jeder Sprung mit Lücke (Double, Gap), jede Stufe in schwarzen Steinfeldern und jeder hohe Holzsteg hat eine kurze leichte Linie daneben (wenige Meter versetzt, trifft danach wieder auf den Haupttrail). Gabelungen sind mit Schild markiert (Farbe der harten und der leichten Linie).
- Was dann noch auf dem Haupttrail liegt, muss auch vorsichtig fahrbar sein: Sprünge in der Sprunglinie sind Tables (überrollbar), Kehren und Wurzeln sind mit Bremsen und Schritttempo schaffbar. Die Schildfarbe sagt, wie schwer der Abschnitt auf der harten Linie ist.
- **Sprünge** werden aus der Flugbahn ausgelegt wie in `src/jumps.js` (Landefläche nach äquivalenter Fallhöhe, Übergangsradien nach Tempo), mit dem Anlauftempo des Rads am Absprung. Wer normal fährt, landet in der Landung; zu langsam heißt Table oder Knuckle, zu schnell heißt flach im Auslauf.
- Wälder, Lichtungen, Almwiesen und Felsen säumen den Trail; Bäume stehen nah am Trail im Wald, nie auf der Fahrlinie.
- Zufall aus einem Startwert; derselbe Startwert ergibt denselben Berg.

### 5.3 Rennen
- Vier feste Downhill-Strecken aus demselben Generator mit festem Startwert und festgelegter Abschnittsfolge, von kurz und technisch bis lang und schnell. Start- und Zielbogen, Zeitmessung, Zwischenzeiten, Geist der Bestzeit, Medaillen aus dem schnellsten fehlerfreien Bot.
- Keine Tore. Wer den Trail verlässt und eine Abkürzung nimmt, wird über Kontrollpunkte auf dem Trail erkannt (alle Kontrollpunkte müssen in Reihenfolge durchfahren sein).
- Rennserie mit Stimmungen erst nach dem Start der Grundmodi.

### 5.4 Steuerung
| Aktion | Tastatur | Gamepad |
|---|---|---|
| Lenken (Schräglage); in der Luft drehen (Spin) | A / D | linker Stick seitlich |
| Gewicht vor und zurück; in der Luft Vorwärts- und Rückwärtssalto | W / S | linker Stick hoch und runter |
| Treten | Pfeil hoch | rechter Trigger |
| Bremsen (beide, Verteilung nach Gewicht) | Pfeil runter | linker Trigger |
| Pumpen und Absprung: halten zum Vorspannen, loslassen zum Abziehen (Bunny Hop auf flachem Boden) | Leertaste | A |
| Trick: halten plus Richtung | Umschalt plus Pfeiltasten | rechter Stick |
| Respawn auf dem Trail | R | Y |
| Kamera | C | Stick-Druck |

Einzelne Bremsen vorn und hinten fallen weg (zu kleinteilig für das gewünschte Gefühl). Handy-Steuerung kommt in einer späteren Phase.

### 5.5 Tricks und Punkte
- Luft-Tricks: Whip (Rad quer), Tabletop (Rad flach), Superman, No-Hander, No-Footer, Can-Can, Vorwärts- und Rückwärtssalto, Drehungen um 180 und 360 Grad. Am Boden: Manual (Gewicht zurück halten) und Nose-Manual.
- Punkte zählen erst nach sauberer Landung. Mehrere Tricks ohne Sturz und ohne Stillstand bauen eine Serie mit Faktor auf. Ein Sturz löscht nur die offene Serie, nicht die gesicherten Punkte.
- Shop zum Start nur mit Aussehen: Rahmenfarben, Helme, Trikots, Hosen; ein einziges Rad für alle. Radklassen mit eigenem Fahrverhalten (Trail, Enduro, Downhill, Dirt aus `KONZEPT.md`) frühestens nach dem Start.
- Münzen für den Shop aus Punkten und Strecke, Ziel rund 20 je Minute guten Fahrens wie bei Gipfelsturm. Nur Spielpunkte, kein echtes Geld, keine Zufallskisten.

### 5.6 Fahrphysik
- Grundlage ist `src/bike/physics.js` (Messstand 10 von 10). Er spricht das Gelände über eine Schnittstelle an (`ground`, `normal`, `surface`, `edge`, `colliders`, `bounds`), die der neue Trail-Berg liefert.
- Neu dazu: Fahrer als eigene Masse auf einer Feder über dem Rad (Pumpen bringt Tempo, Vorspannen vor dem Absprung), Pumpen und Abziehen über die Leertaste, Spin- und Salto-Steuerung in der Luft, Haftung je Boden (Erde, lose Erde, Wurzeln, Fels, Holz, Gras) nach `KONZEPT.md` Abschnitt 3.
- Fehlerverzeihend (Noahs „gut machbar“): In der Luft richtet sich das Rad ohne Eingabe langsam zur Landefläche aus. Landung gilt als sauber bis rund 35 Grad Abweichung im Nicken zur Fläche und rund 30 Grad im Gieren zur Flugrichtung (das Konzept hatte 20 und 25 Grad); knapp darüber ist sie hart (Tempoverlust), erst deutlich darüber folgt ein Sturz. Kein Überschlag durch normales Bremsen auf dem Trail; Überschlag nur bei Vorderrad zuerst mit viel Tempo in eine Stufe oder einen Drop.
- Stürze nur bei klaren Fehlern, jeder mit Grund in Klartext (wie bisher in der Debug-Anzeige).

### 5.7 Fahrer und Rad
- Fahrer und Rad werden ganz in Blender gebaut (Python-Skript im Ordner `tools/`, Ausgabe als GLB in `public/models/`), über den Blender-Zugang von Claude, ohne heruntergeladenen Grundkörper (Noahs Entscheidung vom 2026-12-03). Realistisch heißt hier: echte Proportionen und Bewegungen; Helm, weite Kleidung und Protektoren verdecken, was bei gebauten Menschen künstlich wirkt. Die Kamera zeigt den Fahrer meist von hinten.
- Fahrer: menschliche Proportionen, Fullface-Helm mit Brille, weites Trikot, lange Hose, Knieschoner, Handschuhe, Schuhe. Skelett mit Gewichtung (Skinning), Hände per Zwei-Gelenk-IK am Lenker, Füße auf den Pedalen, Becken frei. Haltungen: sitzend beim Treten, stehend in der Grundhaltung, tief in Kurven und über Wurzeln, Arme und Beine federn Landungen, Körper geht bei Tricks mit (Superman streckt die Beine nach hinten, No-Hander hebt die Hände).
- Rad: Enduro- oder Downhill-Rad mit Rahmen, Federgabel mit sichtbarem Einfedern, Dämpfer, Kurbel und Pedale, die sich mitdrehen, Räder mit Reifenprofil und Speichen, Bremsscheiben, Lenker mit Griffen.
- Sturz: Der Fahrer löst sich vom Rad, fliegt nach Physik weiter, rollt sich ab und bleibt liegen; das Rad kippt und rutscht eigenständig weiter. Danach Respawn auf dem Trail kurz vor der Sturzstelle.
- Aussehen ohne Gesichtsdetails, weil der Helm das Gesicht verdeckt.

### 5.8 Boden und Welt
- Der Trail ist ein eigenes, feines Netz (Raster rund 10 bis 15 cm) über der Mittellinie, getrennt vom groben Gelände. Darin sind Fahrrinne, Bremswellen vor Kurven, Wurzeln und Kanten echte Form, nicht nur Farbe. Größere Steine und Wurzeln sind Modelle mit Kollision.
- Bodenarten im Trail: festgefahrene Erde (Fahrlinie), lose Erde und Kies am Rand, Wurzeln, Fels, Holz (Northshore), Nadeln und Laub im Wald. Haftung und Optik kommen aus derselben Bodenkarte.
- Aussehen über gekachelte Texturen mit Farbe, Normalen und Rauheit, statt rein im Shader gerechnetem Rauschen. Die Texturen entstehen in Blender aus prozeduralen Materialien und werden gebacken (Erde, Waldboden, Gras, Fels, Holz). Reicht das nicht, schlägt Claude freie Fototexturen (CC0) vor und lädt sie erst nach Noahs OK.
- Nah am Fahrer echte Grashalme (Instanzen mit Wind), Farn, Büsche, Blumen und Laub bis an den Trailrand; weiter weg nur noch die Textur. Bäume: Fichten (vorhanden, ohne Schnee) und Buchen (neu aus Blender); Lärchen später.
- Licht: später Nachmittag, Sonne im Gegenlicht, Lichtstrahlen im Wald; Staub hinter dem Hinterrad, der im Gegenlicht leuchtet (Signatur-Moment aus `KONZEPT.md`).
- Fernberge, Himmel und Dunst aus dem bisherigen Code (Sommerfassung vom 3.12.2026), mit der Erkenntnis, dass der Nebel so ansteigen muss wie der Dunst der Fernberge.

### 5.9 Code und Repository
- Gleiches Repository. Vor dem Umbau bekommt der jetzige Stand das Git-Tag `v2-ski-basis`. Der neue Code entsteht im Zweig `neu` und ersetzt nach Abnahme von Phase A den alten Code in `main` (die Geschichte bleibt im Git).
- Übernommen und angepasst: `src/bike/physics.js`, `tools/bike_metrics.mjs`, `tools/bike_bot.mjs`, `src/jumps.js`, `src/mathutil.js`, `src/quality.js`, Himmel, Licht und Fernberge aus `src/world.js`, die Spuren-Technik aus `src/ground.js`, `src/particles.js` (Staub), `public/sw.js`, `.github/workflows/pages.yml`, `src/donate.js`.
- Nicht übernommen: `piste.js`, `course.js` (Ski-Gelände), `physics.js` (Ski), `skier.js`, `powder.js`, `cup.js`, `gear.js`, `shop3d.js`, `tour.js` und `main.js` als Ganzes. Einzelne Ideen daraus (Rennserie, Geist, Shop-Laden, Zurückspulen) werden bei Bedarf neu geschrieben.
- Kleine Module statt einer großen Hauptdatei, keine Datei über rund 40 KB. Grobe Gliederung: `src/trail/` (Linie, Abschnitte, Sprünge, Umfahrungen), `src/terrain/` (Gelände um den Trail, Gelände-Schnittstelle für die Physik), `src/bike/` (Physik, Rad-Modell), `src/rider/` (Fahrer, Haltungen, Sturz), `src/render/` (Boden, Pflanzen, Himmel, Licht, Teilchen), `src/game/` (Schleife, Kamera, Modi, Punkte, Tricks), `src/ui/` (Menü, Anzeige).

### 5.10 Reihenfolge (Risiko zuerst)
| Phase | Inhalt | Abnahme durch Noah | Zeitraum |
|---|---|---|---|
| A | Trail-Welt als Graumodell: Linie, Abschnitte, Sprünge, Drops, Anlieger, Umfahrungen, Gelände drumherum; Physik angebunden; Kamera; Debug-Rad | Fährt sich wie ein Trail: kurvig, springt, schwierige Stellen | 4. bis 13.12. |
| B | Boden und Wald: feines Trail-Netz, Texturen aus Blender, Gras, Pflanzen, Bäume, Licht, Staub | Sieht gut aus, nah und fern | 14. bis 24.12. |
| C | Fahrer und Rad aus Blender, Haltungen, Pumpen, Sturz mit Ablösen | Fahrer sieht realistisch aus und arbeitet mit | 27.12. bis 7.1. |
| D | Tricks, Punkte, Serie, Münzen | Tricks machen Spaß und sind lesbar | 8. bis 17.1. |
| E | Rennen: vier Strecken, Zeit, Geist, Medaillen | | 18. bis 24.1. |
| F | Menü, Anzeige, Design-System, Shop, Tutorial | | 25. bis 31.1. |
| G | Handy, Gamepad, Ton, Leistung | | 1. bis 7.2. |
| H | Spieltest, Rechtstexte, Startreife | | 8. bis 11.2. |

Nach jeder Phase: veröffentlichen, Standbilder, Bericht, Eintrag in `docs/FORTSCHRITT.md`, Vault-Notiz „Talsturm (Bike-Spiel)“ nachführen.

**Veröffentlichen während des Umbaus:** Der Umbau läuft im Zweig `neu`. Der Pages-Ablauf baut beide Zweige: `main` (v2) unter `/Talsturm/`, `neu` unter `/Talsturm/neu/`. So testet Noah jede Phase über die Internetseite, während v2 online bleibt. Die neue Fassung bekommt während der Vorschau keinen eigenen Service Worker; geprüft wird, dass der Service Worker von v2 die Seiten unter `/neu/` nicht aus seinem Cache bedient. Nach Noahs Abnahme von Phase A wird `neu` in `main` übernommen, ab dann wie gewohnt (Cache hochzählen bei jeder Veröffentlichung).

### 5.11 Prüfen
- Messstand `tools/bike_metrics.mjs` mit neuen Zeilen: Pumpen durch eine Senke bringt messbar Tempo; Bunny Hop über 40 cm; Landung bis 35 Grad sauber; normales Bremsen ohne Überschlag.
- Trail-Bot in Node: fährt 20 Startwerte je 3 km vorsichtig und mit allen Umfahrungen ohne Sturz; auf der schweren Linie Stürze nur mit Grund. Jede Art kommt in 20 Startwerten mindestens fünfmal vor; die Abwechslungsregeln aus 5.2 werden gezählt und nie verletzt; jeder Sprung landet bei Anlauftempo in der Landefläche.
- Standbilder je Art und Schwierigkeit, Bildzeit-Tabelle je Grafikstufe, keine Konsolenfehler.
- Noahs Testfahrt am Ende jeder Phase mit A bis D ist die eigentliche Abnahme.

## 6. Dem Bauenden überlassen
- Genaue Formeln für Trail-Linie, Querneigung, Gelände-Übergang und Abschnittslängen.
- Netzauflösung und Detailstufen von Trail und Gelände, solange 5.8 und die Leistungsziele erfüllt sind.
- Genaue Trick-Punktwerte und Serienfaktoren; Feinabstimmung der Landetoleranzen innerhalb von „schwer, aber fair“.
- Namen der Abschnitte auf den Schildern (ohne Gedankenstriche, keine Namen aus anderen Spielen).
- Aufbau der Rennstrecken innerhalb der Vorgabe „kurz und technisch bis lang und schnell“.
- Texturgröße und Anzahl der Kacheln.

### 6.4 Festlegungen von Claude (von Noah nicht ausdrücklich bestätigt)
- „Gut machbar“ wird als „schwer, aber fair“ gelesen: Umfahrung an jeder harten Stelle, verzeihende Landungen, Stürze nur bei klaren Fehlern. Noah hat auf die Rückfrage dazu nur allgemein mit „Ja“ geantwortet.
- Rennen bleiben (Entscheidung vom 2026-12-02), ohne Tore, mit Kontrollpunkten.
- Einzelne Bremsen vorn und hinten entfallen.
- Shop zum Start nur Aussehen, ein Rad; Radklassen nach dem Start (Noah hat auf die Rückfrage dazu noch nicht geantwortet).
- Umgang mit dem alten Stand: Tag `v2-ski-basis`, Umbau im Zweig `neu` mit Vorschau unter `/Talsturm/neu/`, Übernahme in `main` nach Abnahme von Phase A.
- Umfahrungen je Hindernis statt paralleler Trails; Sprunglinien aus überrollbaren Tables auf der Hauptlinie.
- Phasenplan A bis H ersetzt die Phasen 2 bis 8 aus `docs/FORTSCHRITT.md`.

## 7. Ausbau zum spielbaren Spiel (Nachtrag 7.12.2026)

### 7.1 Absicht
Noah nach Phase A, wörtlich: „Und jetzt machst du es mal wirklich schön! … ich will jetzt mal wirklich ein schönes Fahrermodell, Berge daneben wie bei Gipfelsturm, coolere Trails, und echte Trick-Mechanik, orientiere dich bei Descenders. Und die Strecken sollten random sein, aber auch spannend, und abwechselnd. Es soll einfach jetzt von einem schlechten Prototypen zu einem guten Spiel werden, das Leute wirklich spielen.“

Fertig ist der Ausbau, wenn Noah die Vorschau fährt und sagt, es fühlt sich wie ein gutes Spiel an: schöner Fahrer, Berge und Wald, abwechselnde, spannende Zufallsstrecken, Tricks, die Spaß machen. Der Ausbau ersetzt die Phasen B, C und D aus 5.10 und erweitert sie; E bis H bleiben.

### 7.2 Abgleich mit dem Entwurf
| Wunsch | Steht schon in | Neu oder schärfer |
|---|---|---|
| Schönes Fahrermodell | 5.7 (Phase C) | Maßstab ist „wirklich schön“ in Standbildern von hinten, von der Seite und im Sprung, nicht nur „realistisch“ |
| Berge daneben wie bei Gipfelsturm | 5.8 (nur Fernberge) | Neu: hohe Talflanken links und rechts des Trails in mittlerer Entfernung (300 bis 2.000 m), wie die Felswände neben der Freeride-Piste von Gipfelsturm; dazu Fernberge, Himmel und Dunst |
| Coolere Trails | 5.2 (acht Arten) | Neue Elemente und Abfolgen mit Spannungsbogen, seltene Höhepunkte (7.5) |
| Zufällig, spannend, abwechselnd | 5.2 (Abwechslungsregeln) | Dramaturgie über mehrere Abschnitte, Varianten innerhalb einer Art, Landmarken (7.5) |
| Trick-Mechanik nach Descenders | 5.5 (Liste), 5.4 (Tasten) | Steuerung, Serie und Risiko gegen Belohnung genau festgelegt (7.6). Vorbild nur für das Gefühl: keine Namen, Begriffe, Strecken oder Grafik daraus |

### 7.3 Reihenfolge (Noahs Wahl vom 7.12.2026: „Welt zuerst“)
| Stufe | Inhalt | Abnahme durch Noah |
|---|---|---|
| 1 Welt | Berge, Talflanken, Himmel, Licht, Dunst, Wald, Boden mit Texturen, Gras am Trail, Staub; Nachladen auf zwei Bilder verteilt | Sieht nach Sommerberg aus, nah und fern |
| 2 Fahrer und Rad | Modell aus Blender, Haltungen, Pumpen sichtbar, Sturz mit Ablösen | Fahrer ist wirklich schön und arbeitet mit |
| 3 Tricks | Luftdrehungen, Saltos, Posen, Manual, Punkte, Serie, Münzen; Pumpen und Vorspannen in der Physik | Tricks machen Spaß und sind lesbar |
| 4 Trails | neue Elemente, Spannungsbogen, Höhepunkte, Landmarken | Strecken sind spannend und abwechselnd |

Begründung: Stufe 1 ist schnell sichtbar (Fernberge und Himmel der Sommerfassung liegen im Tag `v2-ski-basis`), danach kommen die zwei größten Risiken (Fahrer, Trick-Gefühl). Trails zuletzt, weil neue Elemente die Tricks brauchen, um ihren Reiz zu zeigen. Nach jeder Stufe: Tests, Bot-Lauf, Vorschau, Bericht, `docs/FORTSCHRITT.md`, Vault.

### 7.4 Stufe 1 Welt
- **Fernberge, Himmel, Dunst, Licht** aus `v2-ski-basis:src/world.js` (Sommerfassung) und Gipfelsturm (`ski-vorlage.nosync/src/world.js`, `ultraglsl.js`) übernehmen und auf die Trail-Welt anpassen: Gipfel wandern mit dem Fahrer mit, Nebel steigt wie der Dunst der Fernberge an, Sonne im Gegenlicht, später Nachmittag.
- **Talflanken** (neu): Der Trail läuft in einem breiten Tal. Links und rechts steigt das Gelände ab rund 250 m Abstand zur Trail-Mitte zu Bergflanken mit 400 bis 1.200 m Höhe an: unten Wald, darüber Almen, oben Felswände und Grate, wie bei Gipfelsturm aus Schichten (Makroform, Rippen in Falllinie, Erosion; nur gestrecktes Relief in Flanken). Der Trail bleibt in x nahe der Talachse (heute rund ±100 m um x = 0), deshalb folgt das Tal der z-Achse; die Flanken schließen an den Rand der Gelände-Stücke (±170 m um den Trail) ohne Kante an. Gebaut als eigenes grobes Netz, das mit dem Fahrer nachgeladen wird; Farbe nach Höhe und Neigung wie die Fernberge. Nur Kulisse, nicht befahrbar.
- **Wald**: Fichten aus Gipfelsturm (`ultratrees.js`) ohne Schnee, dazu Buchen aus Blender; Detailstufen nach der Gipfelsturm-Erkenntnis; Bäume nie auf der Fahrlinie.
- **Boden**: Trail-Netz fein (rund 15 cm quer), Bodenarten aus der Bodenkarte; Texturen in Blender aus prozeduralen Materialien gebacken (Erde, Waldboden, Gras, Fels, Holz) mit Farbe, Normalen, Rauheit. Gras und Farn als Instanzen bis rund 40 m, weiter weg nur Textur.
- **Staub** hinter dem Hinterrad, leuchtet im Gegenlicht (Signatur-Moment).
- **Nachladen** auf zwei Bilder verteilt (offen aus Phase A).
- Grafikstufen Ultra bis Sparsam wirken auf Bäume, Gras, Talflanken-Auflösung und Schatten; Bildzeit je Stufe messen.

### 7.5 Stufe 4 Trails (spannend und abwechselnd)
- **Neue Elemente** (je mit Auslegung über die echte Physik und Umfahrung, wo hart): Anlieger-Ketten im Flow, Roller-Ketten zum Pumpen, Step-up, Gap über Bach oder Graben, Hip (Absprung schräg zur Fahrtrichtung, Landung seitlich versetzt), Holz-Drop am Ende eines Northshore-Stegs, Roll-in über eine Felsplatte, Wallride aus Holz (nur wenn die Physik das trägt, sonst gestrichen).
- **Varianten je Art**: jede Art hat zwei bis drei Spielarten (zum Beispiel Sprunglinie „Rhythmus“ mit kleinen Tables und „Groß“ mit wenigen weiten Sprüngen), damit dieselbe Art sich nicht gleich anfühlt.
- **Spannungsbogen**: Abschnitte werden zu Folgen von drei bis fünf Abschnitten gruppiert, die sich steigern (Aufbau, Höhepunkt, Auslauf in eine Ruhezone). Etwa alle 1,5 bis 2,5 km ein seltener Höhepunkt: eine große Linie mit dem größten Sprung oder Drop der Fahrt, mit Umfahrung.
- **Landmarken**: Aussichtspunkt mit Blick ins Tal, Holzbrücke über eine Schlucht, Lichtung mit Lichtstrahlen, Almhütte. Sie geben dem Zufall Orte, an die man sich erinnert.
- Die Regeln aus 5.2 gelten weiter; der Bot prüft sie und dazu: jede neue Art und jedes neue Element kommt in 20 Startwerten vor, alle Elemente sind bei Auslegungstempo sauber fahrbar.

### 7.6 Stufe 3 Tricks (Gefühl nach dem Vorbild Descenders, eigene Umsetzung)
- **Steuerung in der Luft** (Tasten aus 5.4): A und D drehen um die Hochachse (Spin), W und S drehen vorwärts und rückwärts (Salto). Die Drehung folgt der Taste mit Trägheit, ohne Eingabe läuft sie gedämpft aus. Umschalt plus Pfeiltaste hält eine Pose: hoch Superman, runter No-Hander, links Whip, rechts Tabletop. Can-Can und No-Footer kommen dazu, wenn die vier gut sind.
- **Risiko gegen Belohnung**: Eine Pose bringt Punkte, solange sie gehalten wird; wer sie bei der Landung noch hält, stürzt. Drehungen zählen in Schritten (180, 360, Salto) und nur, wenn die Landung in der Toleranz aus 5.6 liegt. Knapp außerhalb: harte Landung, die Serie endet, kein Sturz.
- **Am Boden**: Manual (S halten, Balance über W und S), Nose-Manual (W halten), Pumpen (Leertaste in Senken, bringt Tempo), Vorspannen und Abziehen an Kanten (mehr Höhe).
- **Punkte und Serie**: Jeder sauber gelandete Trick erhöht den Serienfaktor. Die Serie läuft weiter, solange der nächste Trick innerhalb weniger Sekunden folgt; ein Manual zwischen zwei Sprüngen hält sie am Leben. Bremsen bis zum Stillstand, harte Landung oder Sturz beendet sie; ein Sturz löscht nur die offene Serie. Gesicherte Punkte zeigt die Anzeige groß, die offene Serie daneben.
- **Lesbarkeit**: Trickname und Punkte erscheinen kurz am Bildrand in der Schrift des Design-Systems, ohne Gedankenstriche, ohne fremde Begriffe aus dem Vorbild.
- **Münzen** aus gesicherten Punkten und Strecke, Ziel rund 20 je Minute guten Fahrens (5.5).
- **Physik**: Drehungen und Saltos über die Lage als Quaternion (heute nur Nicken und Gieren getrennt), Fahrer als eigene Masse auf einer Feder (5.6) für Pumpen und Vorspannen. Alles in `src/bike/physics.js`, deterministisch, Messstand bekommt neue Zeilen (Salto in Auslegungszeit möglich, 360 auf großem Sprung möglich, Pose bei Landung führt zum Sturz, Pumpen bringt Tempo).

### 7.7 Stufe 2 Fahrer und Rad
- Wie 5.7. Bewertet wird nach Standbildern aus vier Blickwinkeln (hinten, seitlich, schräg vorn, im Sprung); Ziel ist „wirklich schön“, nicht „brauchbar“. Ein Skript `tools/blender_rider.py` baut Fahrer und Rad, Ausgabe `public/models/rider.glb`, ohne heruntergeladenen Grundkörper.
- Schönheit entsteht hier aus Proportionen, weiten Stoffformen mit Falten, Helm mit Brille, Protektoren, Schuhen und einem detaillierten Rad, nicht aus Gesichtsdetails. Materialien mit Rauheit und leichtem Stoffglanz, Farben nach Design-System (Trikot im Akzent Farnlicht, wechselbar im späteren Shop).
- Haltungen und Tricks laufen über ein Skelett und IK in `src/rider/`, nicht über fertige Animationen; die Physik bleibt der Takt.

### 7.8 Festlegungen von Claude (von Noah nicht ausdrücklich bestätigt)
- „Berge daneben“ heißt Talflanken in mittlerer Entfernung plus Fernberge, nicht befahrbares Gelände.
- „Coolere Trails“ heißt neue Elemente, Varianten, Spannungsbogen und Landmarken wie in 7.5.
- Trick-Belegung und die vier ersten Posen wie in 7.6; Wallride nur, wenn die Physik ihn sauber trägt.
- Der Ausbau läuft weiter auf Zweig `neu`, Vorschau unter `/Talsturm/neu/`; `neu` kommt erst mit Noahs OK nach `main`.
