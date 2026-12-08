# Talsturm: Handling nach Descenders-Prinzip (Entwurf)

Stand 2026-12-08. Auftrag Noah: „Das Fahrrad fällt um, einfach weil man lenkt, und das Handling, besonders dass es immer, unabhängig der Situation, so eine extreme Steilkurve macht, ist nicht gut. Ich will jetzt komplett ins Descenders-Feeling gehen. Du darfst viel verändern, aber nichts darf schlechter werden!“ Reihenfolge mit Noah abgestimmt: zuerst Physik, dann Menü mit Endlos und Rennen, dann Sprunglinien, dann realistischer Fahrer.

## Ursache heute

- Volle Lenkeingabe heißt immer 42 Grad Schräglage (`leanMax`), sobald man schneller als 4 m/s fährt. Bei 5 m/s ist das eine Kurve mit 3 m Radius und sieht aus wie Umfallen.
- Verlangt die Schräglage mehr Haftung, als der Boden hat (Wurzeln 0,55, Gras 0,6), stürzt man nach 0,25 s mit „Vorderrad weggerutscht“. Lenken allein wirft also ab.
- Die Tastatur gibt sofort volle Eingabe; kurzes Antippen ist schon eine harte Kurve.

## Ziel (Descenders-Prinzip, nichts nachgebaut)

- Die Eingabe gibt eine Kurve vor, die zu Tempo und Boden passt; die Schräglage ergibt sich daraus wie beim echten Rad. Langsam: enge Kurve mit wenig Schräglage. Schnell: weite Kurve, Schräglage bis knapp unter die Haftgrenze des Bodens.
- Lenken allein wirft nie ab. Ein Vorderrad am Limit schiebt (lenkt schwächer), das Hinterrad versetzt. Stürze kommen von Landungen, Hindernissen, Bremsen und echtem Überfordern (Bodenwechsel, Schlag in voller Schräglage).
- Tastatur lenkt am Boden weich an (rund 0,25 s bis voll), Loslassen geht schneller; in der Luft bleibt sie direkt, damit Drehungen und Whips sofort kommen.

## Ansatz

1. Physik (`src/bike/physics.js`): Ziel-Schräglage = atan(Eingabe mal aMax / g) mit aMax = kleinerer Wert aus v² durch kleinsten Radius (3,5 m) und 0,78 mal µ des Bodens mal g. Untersteuern und Drift wie bisher. „Vorderrad weggerutscht“ nur noch, wenn das Vorderrad deutlich und länger über der Haftung liegt (Auslastung über 1,3, Schräglage über 20 Grad, 0,4 s).
2. Eingabe (`src/game/input.js`): Lenkrampe nur für die Tastatur, nur am Boden.
3. Prüfen: neue Tests `tests/handling.test.mjs`; `bike_metrics` bleibt 14 von 14 (Kurvenantwort misst gegen die neue Ziel-Schräglage), `trail_bot` ohne neue Befunde, Bildzeit gleich.

Verworfen: nur `leanMax` senken (bleibt unabhängig vom Tempo, enge Kehren würden unmöglich); Lenkrampe in der Physik (verzögert Bots und Luftdrehungen).

## Nicht in diesem Schritt

Menü, Rennen, Sprunglinien, Fahrermodell (eigene Schritte danach).
