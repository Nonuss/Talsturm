# Projekt
Talsturm: Browser-Spiel, bergab mit dem Mountainbike, auf der Technik von Gipfelsturm (Three.js 0.187, Vite). Eigene Marke, nichts von bekannten Bike-Spielen nachbauen.
Ehrgeiz-Stufe: Spiel B, Startbildschirm und Signatur-Moment mit C-Anspruch, Menüs und Einstellungen A.
Leitidee: „Ein endloser Sommerberg, der nie gleich bleibt und den man lesen muss: Erde, Wurzeln und Steine antworten ehrlich auf Gewicht, Bremse und Schräglage.“
Signatur: Anbremsen vor einem Anlieger im Gegenlicht, Staubfahne leuchtet. Regler: VARIANCE 6, MOTION 7, DENSITY 5.
Konzept: @docs/KONZEPT.md · Phasenplan und Stand: @docs/FORTSCHRITT.md · Regeln: Oculi Vibecoding-Leitfaden Fassung 3

# Befehle
- npm run dev: Entwicklungsserver auf Port 5184
- npm run build: Produktionsbau, muss ohne Fehler durchlaufen
- npm test: alle Tests in tests/ (Node, ohne Browser)
- node tools/bike_metrics.mjs: Messstand der Fahrradphysik, Tabelle Ist gegen Ziel
- node tools/trail_bot.mjs: Bot auf 20 Zufallsstrecken je 3 km, vorsichtig und hart, mit Prüfliste (SEED0, DBG, TRACE als Umgebungsvariablen)
- Blender -b --factory-startup -P tools/blender_textures.py -- public/textures: Bodentexturen neu backen (ebenso blender_trees.py für die Buchen)

# Regeln
- Gipfelsturm nie verändern. Die Lesekopie liegt im Projektordner unter ski-vorlage.nosync und wird nur gelesen. Nichts ins Ski-Repository pushen.
- Beide Spiele liegen auf nonuss.github.io (derselbe Ursprung): jeder localStorage-Schlüssel beginnt mit talsturm_, der Cache-Name lautet talsturm-vN (public/sw.js), Version bei jeder Veröffentlichung hochzählen.
- Fahrradphysik nur in src/bike/physics.js, ohne Physik-Bibliothek, deterministisch und in Node lauffähig (kein DOM, kein THREE-Renderer).
- Erst messen, dann drehen: jede Änderung an der Physik gegen tools/bike_metrics.mjs prüfen.
- Keine Gedankenstriche in Texten, die im Spiel sichtbar werden. Keine erfundenen Fakten. Kommentare kurz auf Deutsch.
- Häufig committen. Nicht in zwei Sitzungen zugleich im selben Ordner arbeiten.

# Prüfen
- Standbilder per Canvas-Export (im ausgeblendeten Browserfenster laufen keine Animationsbilder), Testhilfen über window.__game.
- Bildzeit auf allen Grafikstufen messen; die Physik darf unter 1 ms je Bild kosten.
- Belege zeigen (Befehlsausgabe, Standbild), nie nur „fertig“ melden.

# Arbeitsweise mit Noah
- Erklärungen kurz, einfaches Deutsch, wenige Anglizismen, keine Emojis.
- Entscheidungen: höchstens zwei Optionen, klare Empfehlung, je ein Satz Begründung.
- Etappenweise arbeiten. Nach jeder Etappe: Stand prüfen, Git-Commit, Bericht in drei bis fünf Sätzen.
- Nur bauen, was im Auftrag steht. Erweiterungen vorschlagen, nur mit OK umsetzen.
- Fortschritt in docs/FORTSCHRITT.md festhalten.
