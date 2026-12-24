# Talsturm: großer Ausbau ab v39 (Noahs Auftrag vom 24.12.2026)

Wörtlich: „Arbeite einfach so lang am Spiel weiter, bis das Limit aus ist, und danach noch weiter! Mach es jetzt einfach so richtig richtig gut, noch viel viel mehr Sachen dazu, einfach so richtig WOW, selbst im Vergleich zu jetzt.“ Noah ist unterwegs, Entscheidungen trifft der Bauchat und schreibt sie hier auf.

Regeln: je Etappe eine Version, geprüft, committet, auf `neu` veröffentlicht, Eintrag in `FORTSCHRITT.md` und Vault. Nichts kaufen, keine neuen Downloads ohne OK, `main` bleibt unberührt, Hauptmenü behält drei große Knöpfe. Physik und Strecken der Bestzeiten bleiben gleich (sonst Goldzeiten neu rechnen).

| Etappe | Version | Inhalt | Stand |
|---|---|---|---|
| 1 | v39 | Stimmungen: Nachmittag (wie bisher), Morgen, Abendrot, Nacht mit Helmlampe, Sternen, Mond und Glühwürmchen, Regen mit nassem Boden | fertig, online |
| 2 | v40 | Rennen: Geist der Bestzeit und Geister für Gold, Silber und Bronze | fertig, online |
| 3 | v41 | Slopestyle-Wettbewerb: eigene Strecke mit großen Sprüngen, Jury-Wertung, Publikum, Feuerwerk | fertig, online |
| 4 | v42 | Wiederholung der letzten Sekunden mit Kameras und Fotomodus | fertig, online |
| 5 | v43 | Aufgaben mit Münzen, dazu Helme und Trikots im Laden | fertig, online |
| 6 | v44 | Leben: Vögel, Schmetterlinge, Rehe, Gleitschirme, Heißluftballone; Feinschliff und bekannte Fehler aus „Offen“ | fertig, online |

Technik Etappe 1: Die Stimmung steht beim Laden der Seite fest (`?stimmung=`, sonst Einstellung `talsturm_stimmung`). `SUN_DIR` in `src/render/sky.js` ist ein gemeinsamer Vektor, den alle Shader als Verweis nutzen: vor dem Weltaufbau setzen, dann passen Fernberge, Wiese, Wasser und Nebel. Bildzeit je Stufe messen, Nacht und Regen dürfen auf Sparsam nur Farbe sein.
