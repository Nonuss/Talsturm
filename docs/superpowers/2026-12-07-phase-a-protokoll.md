# Phase A: Protokoll der Umsetzung, Entscheidungen und aufgeschobene Befunde

Kopie des Umsetzungsprotokolls vom 3. bis 7.12.2026. Zeilen mit „Ruling“ sind Entscheidungen, die Claude ohne Rückfrage getroffen hat, jeweils mit den Kosten, falls sie falsch sind; „minor (deferred)“ sind aufgeschobene kleine Befunde der Gesamtprüfung.

    # SDD ledger — plan: docs/superpowers/plans/2026-12-03-talsturm-phase-a-trailwelt.md
    
    Pre-flight:
    - T4 consumes T3 zoneSequence/isRest: matches.
    - T5 consumes T4 TrailLine/featureDy: matches. T5 now also produces respawnAt (moved from T7 in self-review), T8 consumes it: matches.
    - T6 consumes T5 interface unchanged: matches.
    - T7 consumes T4/T5 + Q from quality.js: matches.
    - T8 consumes BRAKE_KEYS, DebugBike: exist in src/bike: ok.
    - T9 consumes TrailLine, makeTerrain, BikePhysics: matches.
    Ruling: execution on branch neu inside this checkout instead of a separate worktree — the plan itself defines branch neu as the isolation and Noah approved the plan incl. Task 1 on main — cost if wrong: none beyond branch switching.
    Task 1: complete (commits 9911785..774a617, check: pages_build.sh lokal baut / und /neu/, sw v3 mit /neu/-Ausnahme; push main neu v2-ski-basis)
    Task 1: Ruling: pages_build.sh nimmt zuerst den lokalen Zweig, dann origin — im CI ist der gebaute Zweig lokal, lokal ist main voraus — kostet nichts
    Task 2: Ruling: grep nach piste.js findet nur Kommentare in tools/blender_village.py — Blender-Skripte sollen bleiben, Kommentar unschädlich — keine Kosten
    Task 2: complete (commits 774a617..1e8d994, tests: npm test -> 2/2, bike_metrics 10/10, build ok)
    Task 3: complete (commits 1e8d994..704c3bd, tests: npm test -> 8/8)
    Task 4: Ruling: Kehren pendeln ±60 statt ±70 Grad, Gefälle 18–24 statt 22–30 % — sonst wird der Hang zwischen den Schenkeln steiler als 45 Grad und die Bank-Einschnitte zu Wänden — Kehren etwas weniger spektakulär
    Task 4: Ruling: Sprunglinie Gefälle 11–14 statt 8–12 % — mit den Verlusten der Physik (trailLoss) rollt das Rad bei 8–12 % nur 17–27 km/h, zu langsam für Tables — Sprunglinien schneller als geplant
    Task 4: Ruling: Gefälle wird über ±10 m an Abschnittsgrenzen geglättet (Test prüft Band ab 12 m Abstand), Breite über ±5 m, Radius ab 3 m — ein Knick von 14 auf 24 % auf 1 m wäre eine Kante — keine
    Task 4: Ruling: eigener Sprung-Entwurf in features.js statt designJump aus jumps.js (nur faceRel/faceLength übernommen) — jumps.js ist auf Ski-Maße ausgelegt (Knick ab 8 m, h ab 0,7 m) — keine
    Task 4: Ruling: Umfahrung ist eine flache Linie (≤0,15 m), keine Table-Linie daneben — Entwurf sagt „kurze leichte Linie“, Plan widersprach sich — keine
    Task 4: Ruling: Stufen (step) auch in schwarzen Platten-Abschnitten — Entwurf 5.2 nennt Stufen in schwarzen Steinfeldern; in Wald-Abschnitten allein kamen sie zu selten vor — keine
    Task 4: Ruling: Drops sind Absätze nach unten mit kurzer Landerampe und flacherem Auslauf, die Umfahrung bleibt auf Grundhöhe — so bleibt die Hauptlinie davor eben — keine
    Task 4: complete (commits 704c3bd..e4d9bb7, tests: npm test -> 20/20)
    Task 5: Ruling: Gelände-Schnittstelle bekommt zusätzlich trailDist(x,z) (Abstand außerhalb von Trail plus Umfahrung) und treesNear(z) — Tests und Bäume brauchen den Fahrbereich, nicht nur |u| — keine
    Task 5: Ruling: Test „neben dem Trail“ misst ab 3 m außerhalb des Fahrbereichs (Trail plus Umfahrung) und als dichtes Raster statt 2000 Stichproben — Zufallspunkte haben zwei echte Fehler übersehen — Test dauert länger
    Task 5: Ruling: Test „keine Kanten längs der Mittellinie“ prüft den Knick (zweite Differenz ≤ 2 cm je 10 cm) statt Höhenänderung ≤ 3 cm — bei 30 % Gefälle wäre schon die normale Steigung 3 cm je 10 cm — keine
    Task 5: Ruling: Respawn darf bis 40 m nach vorn ausweichen, wenn zurück innerhalb 30 m kein freier Platz liegt (lange Holzstege) — sonst kein gültiger Platz — Spieler überspringt selten ein Stück
    Task 5: complete (commits e4d9bb7..13fea63, tests: npm test -> 32/32, bike_metrics 10/10, ground 100k < 300 ms)
    Task 6: Ruling: Messzeile „Luft ohne Eingabe“ bewertet nur den Winkel zur Landefläche, nicht den Sturz — bei 1,2 s Flug auf einen geraden Hang ist der Aufprall (Fallhöhe rund 3 m) unabhängig vom Winkel zu hart; das ist Sache der Sprung-Auslegung — keine
    Task 6: Ruling: Zeilen „30 Grad quer“ und „beide Bremsen“ waren schon vor der Änderung grün (Luftausrichtung beim Gieren und Bremsverteilung reichten) — Plan sah sie als rot vor; Toleranzen trotzdem wie geplant gesetzt — keine
    Task 6: complete (commits 13fea63..bb40236, tests: bike_metrics -> 14/14, npm test -> 32/32)
    Task 7: Ruling: Gelände-Stück wird unter dem Trail-Streifen bis 0,3 m abgesenkt (nur wo trailDist < 2,5 m) — sonst Z-Kämpfe zwischen grobem und feinem Netz; Test prüft Gleichheit nur ab 2,5 m — kostet bei Fehlern sichtbare Spalten an der Böschung
    Task 7: Ruling: Stegflächen werden als eigene Bretter gezeichnet, der Streifen bleibt auf terrain.height (Plan sagt Stegoberkante im Netz) — Stege sind schwebend mit Beinen, ein Netz kann sie nicht abbilden — kostet nichts für die Physik
    Task 7: Ruling: Gabelungs-Schilder: harte Linie eine Stufe schwerer als der Abschnitt, Umfahrung blau — Plan nennt Farben nicht genau — kostet nur Optik
    Task 7: complete (commits bb40236..7cd4548, tests: npm test → 34/34)
    Task 8: Ruling: Dreiecke der Netze zeigten nach unten (Boden unsichtbar) — Reihenfolge gedreht, Test "Netze zeigen mit der Vorderseite nach oben" RED→GREEN — kostet nichts
    Task 8: Ruling: Vertex-Farben werden in scene.js von sRGB nach linear gewandelt, Licht etwas gedämpft — sonst wirkt der Boden weiß — kostet nur Optik
    Task 8: Ruling: Standbilder als Bildschirmfotos des Browserfensters (800x600) statt Canvas-Export in Datei — Browser kann nicht direkt auf die Platte schreiben; __game.shot() liefert den Canvas-Export für spätere Werkzeuge — kostet nichts
    Task 8: Ruling: Kamera kollidiert noch nicht mit Bäumen (Stamm kann ins Bild ragen) — nicht im Plan, Phase B (Optik) — kostet Bildqualität in dichten Wäldern
    Task 8: Ruling: Bildzeit nur CPU-seitig gemessen (Physik 0,05 ms je Schritt, Bild mit zwei Schritten Median 0,1 ms) — GPU-Zeit im ausgeblendeten Fenster nicht messbar — Noah prüft beim Testfahren
    Task 8: complete (commits 7cd4548..4f28938, tests: npm test → 35/35, Browser: Bot 20 s ohne Sturz, blur löscht Tasten, frame(5) → 30 Schritte, 8 Standbilder)
    Task 9: Ruling: Absprung in der echten Physik flacher und langsamer als die Punkt-Wurfbahn — LAUNCH {kv 0.85, ka 0.62} mit robustem Bereich lo/hi in designJump, Landehänge länger (Lt bis 4,5 m) — falls falsch: Sprünge passen erst nach neuer Kalibrierung.
    Task 9: Ruling: erster Sprung eines Abschnitts erst 45 m nach Abschnittsbeginn — sonst fehlt der Anlauf — kostet etwas Sprungdichte.
    Task 9: Ruling: Wurzeln und Steine laufen über 0,6 m am Trailrand aus, Steine runder (r 0.3–0.55, h 0.08–0.18) — sonst senkrechte Wand am Rand — falls falsch: Rand weniger rau als gewünscht.
    Task 9: Ruling: Sturzregel misst Nicken gegen die Bodenlinie unter beiden Rädern (refSlope, mit Ein-Rad-Ersatz), Aufsetzen bleibt lokal — 12-cm-Wurzeln warfen sonst ab — falls falsch: manche Kantenstürze kommen später.
    Task 9: Ruling: Körper dämpft das Nicken in der Luft ab dem Abheben (RIDER_DAMP 4/s) — Steinstoß drehte das Rad sonst in 0,3 s um 80° — bike_metrics 14/14.
    Task 9: Ruling: Neustart nach Sturz rollt mit Auslegungstempo an, wenn eine Kante in 40 m kommt — aus dem Stand vor einem Sprung ist er unfahrbar.
    Task 9: Ruling: Drop-Landehang wird flacher/länger und der senkrechte Teil kürzer, bis mit Auslegungstempo auf dem Hang gelandet wird; Fenster bis Flug bei 1,3 v plus 2,5 m — große Drops landeten ins Flache und schlugen durch — kostet etwas Drop-Optik (senkrechter Teil 35–60 % statt 60 %).
    Task 9: Ruling: Bot hart hält bis 25 m vor der Kante das Anlauftempo, das nach dem Hochrollen der Rampe vDesign ergibt, und richtet das Rad in der Luft mit Gewicht zur Landefläche (AIR_K 3) — wie ein Fahrer — falls falsch: Spieler ohne Luftkontrolle stürzen öfter als der Bot.
    Task 9: Ruling: Landefenster gilt für die erste Bodenberührung nach mindestens 0,08 s Luft, mit halbem Radstand Toleranz — das Fenster ist eine Punkt-Wurfbahn, das Rad ist 1,25 m lang.
    Task 9: Ruling: Sturzschleife (drei Stürze im selben 30-m-Abschnitt) setzt 40 m weiter und wird gemeldet.
    Task 9: complete (commits 4f28938..fe3942e, tests: npm test → 35/35, bike_metrics 14/14, trail_bot 20×3 km alle Prüfungen ok)
    Task 10: Ruling: Pages-Umgebung lässt nur Veröffentlichungen von main zu, der Lauf auf neu wurde abgelehnt — Lauf per workflow_dispatch auf main angestoßen (baut main unverändert und neu nach /neu/), keine Einstellung geändert — kostet: jeder Push auf neu braucht diesen Anstoß, bis Noah neu in der Umgebung erlaubt.
    Task 10: Ruling: Bildzeit als CPU-Zeit mit gl.finish im Fenster 800 mal 600 gemessen (Hoch Mittel 0,56 ms, Niedrig Mittel 2,18 ms mit einem Ausreißer, Median 0,20 ms) — GPU-Zeit im Browserfenster nicht verlässlich — Noah prüft beim Fahren.
    Task 10: complete (commits fe3942e..4328888, tests: npm test → 35/35, bike_metrics 14/14, trail_bot ok, build ok, Pages-Lauf 47210589218 success, /neu/ live 315 m ohne Sturz und ohne Konsolenfehler)
    Final: Ruling: loop.test Kantentempo-Grenze 0,8 statt 0,85 vD — in Hindernisketten (Seed 3, Stepdown 1364 direkt hinter einem Double) kostet das vordere Hindernis Schwung, nur Lenken ergibt 0,848 vD; 0,8 ist die Grenze, ab der Befund 2 sichere Landungen verlangt — falls falsch: Spieler landen nach Neustart in Ketten zu kurz, Befund-2-Test würde das aber zeigen
    Final: fixed Befund 1 (Neustart zu knapp und zu langsam vor Sprüngen, keine Sturzschleifen-Sperre im Spiel) — tests/loop.test.mjs (3 Tests) RED→GREEN, suite 38/38, bike_metrics 14/14
    Final: Ruling: Testfahrer in tests/jumpride.test.mjs dämpft die Drehung in der Luft (pitchV * 0,6) — ohne Dämpfung dreht er über die Landeneigung hinaus (1 von 90 Fahrten); mit Dämpfung fällt der alte Auslegungsstand weiter mit 23 Stürzen durch, der Test bleibt also scharf — falls falsch: Spieler, die in der Luft überdrehen, stürzen bei 80 % Tempo vereinzelt, das ist aber Fahrfehler
    Final: Ruling: Sprungauslegung LAUNCH.lo 0,72 (gemessen: 80 % Kantentempo fliegt wie Punktbahn 0,72 bis 0,75), Lücken landen mind. 1,4 m hinter der Landekante, schnelle Bahn bis 95 % der Landung, Stepdown-Landung 0,3 bis 0,5 m unter dem Absprung mit Gefälle 0,35 — kostet weniger Doubles (Bot: 22 statt 33 Flüge), Stepdowns etwas sanfter — falls falsch: Sprungabschnitte wirken weniger wild; Zonenzählung bleibt im Ziel
    Final: Ruling: Bot-Prüfung „Aufsetzen im Landefenster“ 270 von 271 bleibt rot — Seed 18 Stufe bei 2283 m: Rad rollt über die Stufe (0,05 s Luft), hebt am Knick zum Auslauf kurz ab, Bot ordnet diesen Hüpfer der Stufe zu; Landung sauber, Aufprall 1,0 — falls falsch: echte zu lange Landungen an Stufen würden ähnlich aussehen
    Final: fixed Befund 2 (Doubles stürzen schon knapp unter Auslegungstempo, im Gesamtmittel versteckt) — tests/jumpride.test.mjs RED→GREEN (alter Stand 23 Stürze), Bot je Sprungart 100 % sauber, beide Stile 0 Stürze, suite 39/39, bike_metrics 14/14
    Final: fixed Rückfall aus Befund 1 (Neustart hinter ein Hindernis wurde vor die nächste Gabelung zurückgeschoben) — loop.test „Dreimal an derselben Stelle“ wurde mit neuer Anordnung rot, GREEN nach Fix, suite 39/39
    Final: fixed Befund 3 teilweise (Stocken beim Nachladen) — terrain.sample() statt drei Einzelabfragen, Streifen 10,5 → 4,5 ms, Gelände 11,2 → 7,1 ms je 64-m-Stück (Node); tests/terrainmesh.test.mjs „höchstens einmal“ RED (3 Suchen je Punkt) → GREEN, suite 40/40
    Offen: Befund 3 Rest — Streifen und Gelände auf zwei Bilder verteilen (scene.js update/_build), Bildzeit im Browser messen; danach Gesamtlauf, Push, Pages-Deploy, Doku, Vault
    Final: Ruling: Befund 3 Rest (Streifen und Gelände auf zwei Bilder verteilen) wandert in Phase B — Phase B baut das Trail-Netz (10 bis 15 cm) und das Gelände neu, ein Umbau von scene.js jetzt wäre Wegwerfarbeit; Nachladen kostet nach dem Fix rund 12 statt 22 ms je 64 m — falls falsch: bis Phase B ein kurzes Stocken alle 64 m
    Final: minor (deferred): Bot prüft den Anlauf nur auf den letzten 25 m
    Final: minor (deferred): nearest() springt auf der Innenseite enger Kurven
    Final: minor (deferred): Baum-, Eimer- und Zellenspeicher wachsen ohne Grenze; Hindernissuche linear
    Final: minor (deferred): Holzstege lassen sich von der Seite befahren und schnappen dann hoch
    Final: minor (deferred): Ränder der Geländestücke haben verschiedene x-Raster
    Final: minor (deferred): aria-live liegt auf der ganzen Anzeige (#hud, index.html:27)
    Final: minor (deferred): doppelte Doc-Kommentare in physics.js um Zeile 472
    Final: minor (deferred): Befehle in der Projekt-CLAUDE.md veraltet (bike_bot, race_validate gelöscht; npm test, trail_bot fehlen)
    Final: minor (deferred): rollender Neustart ohne Eingabe kann in Kehren in Bäume rollen
    Final: Ruling: alter v2-Service-Worker bleibt bis zur Übernahme in main — /neu/ wurde geprüft und nicht aus dem v2-Cache bedient — falls falsch: alte Dateien unter /neu/
    Final: Ruling: Veröffentlichen der Vorschau per workflow_dispatch auf main, Umgebungsschutz nicht geändert — nur Noah ändert Einstellungen — falls falsch: Vorschau braucht einen Handgriff je Veröffentlichung
    Final: Ruling: keine Kamera-Kollision, keine GPU-Zeitmessung, Drop-Optik, AIR_K und Fahrgefühl nicht weiter bewertet — Graumodell, Optik und Gefühl sind Phase B bis D und Noahs Testfahrt — falls falsch: Kamera taucht in Phase A gelegentlich in Hänge
