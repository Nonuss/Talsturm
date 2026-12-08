# Talsturm Stufe 3: Tricks (Plan)

Stand 2026-12-08. Auftrag Noah: „Passt, mach jetzt die nächste Stufe (3)“, dazu vom 8.12.: „das Fahrgefühl mit den Tricks und so muss auch besser werden“. Vorbild für die Steuerung: Descenders (nur das Prinzip, nichts nachbauen).

## Ziel

Echte Trick-Mechanik: Drehungen und Flips in der Luft, Whip, vier Posen, Manual und Nose Manual, Bunny Hop mit Vorspannen. Punkte werden erst nach sauberer Landung gutgeschrieben, ein Sturz löscht sie.

## Steuerung

| Aktion | Taste |
|---|---|
| Drehen in der Luft (Whip bei kurzem Antippen, 360 bei Halten) | A / D |
| Backflip, Frontflip | S / W in der Luft halten |
| Posen | Shift plus W (Superman), S (No-Hander), A (Can-Can), D (Nac-Nac), vor der Landung loslassen |
| Manual | S auf flachem Boden neu drücken und halten |
| Nose Manual | Shift plus W am Boden |
| Bunny Hop | Leertaste halten (vorspannen), loslassen; an einer Kante loslassen gibt mehr Höhe |

## Schritte

- [x] Physik (`src/bike/physics.js`): Drehrate in der Luft bis 9 rad/s (steigt in den ersten 0,2 s an), Flip bis 9 rad/s, Winkel gewickelt (Landung prüft modulo 360 Grad), Sturz kopfüber in Bodennähe, Bunny Hop mit Vorspannen und Absprung an der Kante, Manual und Nose Manual als Regler auf einen Zielwinkel, Pose als Zustand mit Sturz bei Landung in der Pose, Summen für Drehung, Flip, Whip und Posen je Sprung.
- [x] Tests zuerst (`tests/tricks.test.mjs`): 360 und Backflip landen sauber, halbe Drehung stürzt, Pose bei Landung stürzt, Manual hält, Hop mit Vorspannen höher als ohne, Kante gibt mehr Höhe.
- [x] Trick-Wertung (`src/game/tricks.js`, Node-testbar): Namen, Punkte, Kombi-Faktor, gesichert nach sauberer Landung, Sturz löscht.
- [x] Fahrer: Posen in `pose.js` (Ziele für Hände und Füße gemischt), Vorspannen aus der Physik, Lenker in der Luft ruhig.
- [x] Kamera folgt in der Luft der Flugrichtung, nicht dem Rahmen.
- [x] Anzeige: Trickname, laufende Punkte, Kombi, gesicherte Gesamtpunkte.
- [x] Prüfen: `npm test`, `bike_metrics` 14 von 14, `trail_bot` (nur der bekannte Befund), Bau, Bildzeit auf allen Stufen, Standbilder der Posen.
- [x] Veröffentlichen mit Cache `talsturm-v6`, FORTSCHRITT, Vault, Bericht.

## Bewusst nicht in Stufe 3

Pumpen (Tempo aus Senken) und Tabletop: beides braucht eigene Abstimmung; als Vorschlag für später notiert. Schnellere Sprünge und bessere Gelegenheiten sind Stufe 4; vorgezogen wurden nur große Tables in Sprunglinien (steilere Kante, rund 11 m/s, rund 1,2 s Flug), damit Flips und 360 überhaupt Platz haben.
