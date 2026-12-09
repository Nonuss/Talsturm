# Entwurf: Fahrgefühl, echter Trail, Spezialtricks, Ego-Sicht (9.12.2026)

Auftrag von Noah am 9.12.2026 nach v13. Freigegeben im Chat („Setze den Plan um“), Pumpen mit gehaltener Leertaste gewählt.

## Absicht

Talsturm soll sich mit Tastatur so weich und echt fahren wie ein großes Bike-Spiel mit Controller, und der Endlos-Berg (Kern des Spiels) soll nie langweilig werden, wie der Freeride-Berg in Gipfelsturm.

## Ziele

1. Lenken weich und genau, in Steilkurven kein ungewolltes Wegrutschen. Driften nur, wenn man Shift hält.
2. Pumpen über die Leertaste: halten federt ein, loslassen streckt. Rückseite einer Welle gibt Tempo, an einer Kante gibt es den Absprung (Hop und Pumpen sind dieselbe Bewegung).
3. Endlos-Trail aus echten Bausteinen statt „Kurven, dann ein paar Sprünge“: Steingarten, Wurzelpassage, Drop vom Felsen, Road Gap über Forstweg, Hip, Step-up, Rhythmus-Wellen, Mega-Line mit Lücken von 10 bis 20 m, Kombinationen wie Drop in Anlieger. Abwechselnd, fahrbar, viel größere Sprünge.
4. Fahrer bewegt sich echt, besonders bei Tricks.
5. Tasten 1 bis 0: zehn Spezialtricks mit Ablauf, Zeitlupe und eigener Kamera wie in Gipfelsturm.
6. Gute Ego-Sicht.

## Nicht-Ziele

- Kein neues Fahrer- oder Radmodell (ein gekauftes KI-Modell nur nach Preisfrage an Noah).
- Rennstrecke Grathang bleibt in der Form; nur die Medaillen folgen der Bot-Zeit.
- Kein Nachbau bestimmter Spiele, Strecken oder Namen; nur Gattungsmerkmale.

## Gegen-Ziele

- Kein Fahrgefühl, das sich wie auf Schienen anfühlt: Ohne Shift hält das Rad, aber Tempo und Linie bleiben eigene Arbeit.
- Keine Sprünge, die man nur mit Glück landet: Jeder große Sprung bleibt mit Auslegungstempo sauber landbar (Bots prüfen).

## Ansätze

- Pumpen: (A) Leertaste halten und loslassen, gewählt; (B) automatisch beim Rollen, verworfen, weil es keine Spielerleistung ist.
- Trail: (A) neue Baustein-Abfolge mit festen, ausgelegten Abschnitten auf der bestehenden Linie, gewählt, weil Gelände, Höhenfeld, Bots und Gabeln weiterlaufen; (B) komplett neuer Generator, verworfen wegen Risiko und Zeit.
- Spezialtricks: Ablauf-Tabelle wie `SPECIALS` in Gipfelsturm (Achse, Winkel über die Zeit, Haltung, Kamera, Zeitlupe), auf das Rad übertragen.

## Etappen

A Fahren und Pumpen · B Trail · C Fahrer und Spezialtricks mit Kamera · D Ego-Sicht. Nach jeder Etappe: Tests, Messstand, beide Bots, Bau, Commit. Am Ende Veröffentlichung als v14.

## Dem Bauenden überlassen

Zahlenwerte, Trick-Auswahl und Namen, Aufbau der Bausteine, Kameraarten, solange Tests und Bots grün bleiben.
