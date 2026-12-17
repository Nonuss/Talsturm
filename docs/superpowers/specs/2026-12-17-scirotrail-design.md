# Scirotrail: Bikepark-Berg (Entwurf 17.12.2026)

## Auftrag (Noah, 17.12.2026)

„Modelliere einen Berg, der komplett realistisch aufgebaut ist, mit Karte (man drückt M für Karte, dann sieht man eine Animation, wie er eine Karte des Berges rausholt. Dann sieht man halt den Berg). Der Berg soll wie ein echter Bikepark sein, mit Liften, verschiedenen Trails (aber innerhalb eines Trails kein Wechsel, außer halt bei so einem Platz, wo dann wieder verschiedene weitergehen). Und mach es auch cool zu erkunden, mit Restaurants, Liftstationen und Arbeitern, die sich immer gleich bewegen (wenn man in sie reinfährt, dann stürzen beide). So wie ein echter Bikepark, aber nenn es Scirotrail.“

Noahs Antworten: Lifte zum Mitfahren, mit Leertaste überspringbar. Aufbau wie vorgeschlagen (siehe unten). Eigenes Streckendesign, nichts von echten Parks nachgebaut.

## Ziele

- Ein fester Berg mit rund 1.000 Höhenmetern, gleich bei jedem Start, den man kennenlernen kann.
- Trails mit Namen und Farbe, die sich nur an Plätzen teilen. Innerhalb eines Trails keine Gabeln.
- Gondel Tal, Mittelstation, Gipfel und ein Sessellift im oberen Teil, zum Mitfahren.
- Karte auf M mit Animation, zeigt Berg, Trails, Lifte und die eigene Lage.
- Gipfelhütte, Mittelstation mit Terrasse, Talrestaurant, Liftpersonal und Arbeiter auf festen Wegen; Zusammenstoß heißt Sturz für beide.
- Pumptrack und Übungsgelände im Tal.

Nicht-Ziele: kein Nachbau eines echten Parks, keine Zeitwertung im Park (Rennen bleibt Grathang), keine Mehrspieler.

## Aufbau des Bergs

| Platz | Strecke bergab (m) | Höhe (m) | Was dort ist |
|---|---|---|---|
| Gipfel | 0 bis 60 | 0 | Gondel-Bergstation, Sessellift-Bergstation, Gipfelhütte, Start von vier Trails |
| Mittelstation | rund 1.700 | rund -500 | Gondel-Mittelstation mit Terrasse, Start von vier Trails |
| Waldlichtung | rund 2.550 | rund -760 | Kreuzung von Wurzelwerk und Downhill |
| Tal | rund 3.350 | rund -1.000 | Gondel-Talstation, Talrestaurant, Pumptrack, Übungsgelände |

Trails (Farbe, Abschnittsarten):

| Teil | Trails |
|---|---|
| Gipfel bis Mittelstation | Wiesenflow (grün, Alm und Flow), Kuhweide (blau, Flow mit Anliegern), Große Linie (rot, große Sprünge), Freeride (schwarz, Holz, Drops, Platten) |
| Mittelstation bis Tal | Wiesenflow (grün), Sprunglinie (blau, Tables) |
| Mittelstation bis Waldlichtung bis Tal | Wurzelwerk (rot, Wurzeln, Wald), Downhill (schwarz, steil, Drops, Kehren) |

Die Gondel läuft gerade in der Falllinie in der Mitte (Schneise ohne Bäume), die Trails liegen links und rechts davon in eigenen Bahnen und kreuzen sich nie; an den Plätzen fächern sie auf.

## Ansätze (Technik, meine Entscheidung)

1. **Mittelachse als Linie, Trails als Wege daneben (gewählt).** Der Berg wird an einer unsichtbaren Achse in der Falllinie aufgehängt (sie ist zugleich die Gondeltrasse). Gelände, Netzbau in Stücken, Fernsicht und Bäume laufen wie bisher an dieser Achse entlang; die Trails sind Wege wie die Zweige der Gabelungen (eigene x, z, Höhe, Hindernisse) und werden vom Gelände eingeschnitten. Nutzt fast alles Vorhandene (Physik, Hindernisse, Streifen, Kamera, Neustart).
2. Echtes Höhenfeld über den ganzen Berg mit eigener Darstellung in Kacheln: freier, aber Netzbau, Fernsicht und Bäume müssten neu gebaut werden.
3. Je Trail eine eigene Welt (wie Grathang) und Wechsel per Ladebildschirm: einfach, aber kein zusammenhängender Berg, keine Karte mit allem.

Ansatz 1, weil er einen echten zusammenhängenden Berg ergibt und das Vorhandene weiterverwendet.

## Technik

- `src/trail/park/plan.js`: Plätze, Höhenverlauf der Achse, Trails als Folge von Etappen mit Ziel (x, Strecke) und Abschnittsart.
- `src/trail/park/park.js`: `ParkLine` (Achse, Schnittstelle wie TrailLine, `virtual`) und `ParkTrail` (Weg mit Schnittstelle wie ein Zweig, mehrere Abschnitte, Hindernisse werden je Abschnitt bei Bedarf gesetzt). Die Linie folgt den Etappen mit begrenzter Richtung (höchstens rund 60 Grad aus der Falllinie, damit z streng fällt) und Kurvenradius je Art. Höhe aus dem Hang bei gleichem z, geglättet.
- `src/terrain/parkterrain.js`: Gelände mit gleicher Schnittstelle wie `makeTerrain`; Plätze eben, Bäume über die ganze Breite nach einer Waldkarte, Gondelschneise frei.
- Spiel: Menüpunkt „Scirotrail“, `?mode=park`. Start am Gipfel. Am Trailende rollt man auf den Platz und wählt den nächsten Trail durch Hineinfahren.
- Lifte (Etappe 2): Gondeln und Sessel laufen am Seil; an der Station Einsteigen, Fahrt in der Ego-Sicht, Leertaste springt zur Bergstation.
- Karte (Etappe 3): M holt eine gefaltete Karte hervor, die sich entfaltet; Inhalt aus den Plandaten gezeichnet (Schummerung, Trails in Farbe, Lifte, Plätze, eigene Lage).
- Hütten und Arbeiter (Etappe 4): Gebäude aus Blender, Arbeiter laufen feste Schleifen; Zusammenstoß: Sturz des Fahrers und Fallen des Arbeiters.

## Etappen, je online

1. Berg, Trails, Plätze mit Schildern, Menüpunkt (Lifte vorerst als Sprung zur Bergstation mit Leertaste an der Station).
2. Gondel und Sessellift zum Mitfahren, Stationen.
3. Karte auf M.
4. Gipfelhütte, Mittelstation mit Terrasse, Talrestaurant, Personal und Arbeiter, Pumptrack und Übungsgelände.

## Offen für den Bau

- Genaue Etappen der Trails werden mit einem Prüfwerkzeug abgestimmt (Gefälle 8 bis 30 Prozent, kein Trail näher als 12 m an einem anderen außerhalb der Plätze, Bahn innerhalb ±125 m).
- Das Setzen der Hindernisse beim ersten Nähern kostet Rechenzeit (wie im Endlos-Trail); messen.
