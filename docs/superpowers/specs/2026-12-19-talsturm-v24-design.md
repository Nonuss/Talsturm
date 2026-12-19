# Talsturm v24 bis v28: Ego in der Luft, wilder Berg, Leben, Ultra, Shop

Entwurf vom 19.12.2026 nach Noahs Auftrag vom 17.12. (Antworten am 19.12.).

## Auftrag (Noah, gekürzt)

- Ego-Sicht auch bei Saltos und Drehungen wie bei Gipfelsturm; nur bei den Tricks auf 1 bis 0 von außen. Nur wenn Ego eingestellt ist. Bei hohem Tempo sieht man ein Stück Helm, das muss weg.
- Berg interessanter: Rennen, sehr viele Easter Eggs, die zum Biken passen. Viel mehr Menschen am Bergrestaurant, andere Radfahrer an Stellen, wo sie nicht stören.
- Einkerbungen und Stufen in der Strecke wirken unecht. Downhill-Strecken werden ihrem Namen nicht gerecht: Riesendrops, Steine. Der Berg soll wie ein wilder Berg wirken, der gezähmt wurde, nicht steil, gerade, steil.
- Ultra: realistisches, nicht übertriebenes Licht; wenn möglich realistischer, vor allem sehr viel Gras auf Wiesen und eine bessere Strecke.
- Grafiken für Fahrer und Bauarbeiter aus Poly Haven.
- Danach Shop im Gipfelsturm-Stil mit realistischen Rädern mit verschiedenen Stärken; Highscores lokal wie bei Gipfelsturm.

## Entscheidungen (Noah, 19.12.)

| Frage | Entscheidung |
|---|---|
| Rennen | Im Scirotrail: jeder Trail auch als Zeitrennen mit Start- und Zielbogen, Bestzeit, Medaillen |
| Easter Eggs | Feste Fundstellen im Scirotrail, seltene Zufallsfunde im Endlos-Berg, gezählt und gemerkt |
| Radnamen | Eigene Marken, echten Rädern nachempfunden |

## Befunde

- Einkerbungen: Drops und Absätze senken den Boden nur auf Trailbreite (`features.js`, `dy * mainShare`), so entsteht ein Graben mit Seitenwänden und flachen Stufen. Echte Drops sind Kanten (Fels, Holz) über dem Hang, gelandet wird auf dem Hang.
- Downhill im Scirotrail: Drops höchstens 2 m, Wurzeln 11 cm, Steine 18 cm.
- Poly Haven hat keine Menschen. Nutzbar: Stoffe (cotton_jersey, denim, Leder) für Kleidung, Gras, Felsbrocken, Wurzeln, Felswände, Fichten (CC0, Download erlaubt).

## Etappen (je geprüft, committet, online)

1. **v24 Ego in der Luft:** Kamera bleibt bei Flips, Drehungen, Posen und Whips im Kopf und dreht mit dem Körper (Blick nach vorn entlang des Rahmens, Horizont darf kippen). Nur Spezialtricks 1 bis 0 und Sturz bleiben außen (Sturz seit v22 Ego). Helmteile nie im Bild, auch bei hohem Tempo (Schnittkugel um das Auge passt sich Bildwinkel und Kameraversatz an).
2. **v25 Strecke:** Drops und Absätze als Kanten ohne Graben (Absprung ragt aus dem Hang, Landung auf dem Hang). Downhill (Endlos schwarz, Scirotrail Downhill und Freeride): Riesendrops 3 bis 6 m mit Umfahrung, Steinfelder aus großen Felsbrocken mit Kollision, Wurzelteppiche, steile Rinnen. Gefälle der Scirotrail-Trails folgt dem Hang weich (kein Wechsel steil, flach, steil), der Hang bekommt Rinnen, Kuppen und Felsen; Plätze gehen weich in den Hang über.
3. **v26 Leben:** Gäste an den Restaurants (sitzend, stehend, mit Rad), andere Radfahrer auf eigenen Wegen abseits der Trails und als Wartende am Lift, viele Easter Eggs, Scirotrail-Rennen mit Bestzeiten.
4. **v27 Ultra:** Licht ruhiger (weniger Leuchten und Lichtstrahlen, natürliche Belichtung), sehr dichtes Gras auf Wiesen, bessere Trailoberfläche, Stoffe aus Poly Haven für Fahrer und Arbeiter. Bildzeit auf allen Stufen messen.
5. **v28 Shop und Bestwerte:** Shop im Gipfelsturm-Stil (3D-Laden), Räder eigener Marken in den Klassen Trail, Enduro, Downhill, Dirt mit Werten, die in der Physik wirken (Rollen, Federweg, Wendigkeit, Griff, Tricks), Münzen aus Fahren, Bestwerte lokal unter `talsturm_`.

## Grenzen

- Physik bleibt in `src/bike/physics.js`, `bike_metrics` 14 von 14, alle Bots grün.
- Keine echten Marken, keine erfundenen Fakten, keine Gedankenstriche im sichtbaren Text.
- Gipfelsturm nur lesen (Shop-Vorbild aus `ski-vorlage.nosync`).
