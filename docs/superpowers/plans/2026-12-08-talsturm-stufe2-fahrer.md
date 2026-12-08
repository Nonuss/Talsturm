# Talsturm Stufe 2 Fahrer und Rad, Bauplan

**Ziel:** Statt Kapsel und Röhren-Rad fährt ein schöner Fahrer auf einem echten Enduro-Rad: Fullface-Helm mit Brille, weites Trikot, Shorts, Knieschoner, Handschuhe, Schuhe; Rad mit Rahmen, Hinterbau mit Dämpfer, Federgabel, Stollenreifen, Scheibenbremsen, Kurbel und Pedalen. Der Fahrer steht auf den Pedalen und hält den Lenker, verlagert das Gewicht, geht in Kurven mit, federt und pumpt mit dem Gelände, geht in der Luft in die Hocke, tritt sichtbar. Beim Sturz löst er sich vom Rad und fällt als eigener Körper.

**Aufbau**
- `tools/blender_kit.py`: Netz-Baukasten (Röhren aus Querschnitten, Eckpunktfarbe, Material-Kennwert `_rm`), Export als GLB.
- `tools/blender_bike.py`: Rad in Rad-Koordinaten (Ursprung Hinterachse, Blender +Y vorn, +Z oben). Teile als eigene Netze: Frame, Swingarm, Shock, ForkUpper, Cockpit, ForkLower, WheelF, WheelR, TireF, TireR, Crank, PedalL, PedalR, Chain. Drehpunkte als Leer-Objekte (`P_*`).
- `tools/blender_rider.py`: Fahrer in Fahrhaltung (Ruhehaltung = neutrale Grundhaltung auf dem Rad), Skelett mit 19 Knochen, Gewichte selbst gerechnet (nächster Knochen, weich an den Gelenken). Ruft Rad und Export auf. Ergebnis `public/models/rider.glb`, Vorschaubild.
- `src/bike/pose.js` (ohne Browser, in Node getestet): Zwei-Gelenk-IK, Kurbel, Haltung aus dem Fahrzustand (Gewicht, Hocke, Pumpen, Kurve, Luft, Hop), Puppe für den Sturz (Punkte mit Abständen, Boden mit Reibung).
- `src/bike/rider.js`: lädt das GLB, setzt Teile nach der Physik (Federweg vorn entlang der Gabel, Hinterbau um den Drehpunkt, Räder, Lenker, Kurbel), Knochen aus der Haltung. Material mit Rauheit und Metall je Eckpunkt. `DebugBike` bleibt Ersatz, solange das Modell lädt oder fehlt.

**Entscheidungen**
- Echte glTF-Skins (Three.js `SkinnedMesh`) statt eigener Zwei-Knochen-Gewichte wie bei Gipfelsturm: weniger eigener Shader-Code.
- Maße und Drehpunkte stehen nur im GLB (Leer-Objekte, Knochen); `rider.js` liest sie, nichts doppelt.
- Die Physik ändert sich nicht (außer der Sturzlage aus dem Fehler vom 8.12.). Pumpen ist hier nur Darstellung; Pumpen mit Tempogewinn gehört zu Stufe 3.
- Farben nach Design-System: Trikot Nadelwald mit Farnlicht, Helm Papier mit Lehm, Rahmen Lehm metallisch.

**Prüfen**
- `tests/pose.test.mjs`: IK hält die Knochenlängen, Füße auf den Pedalen und Hände am Lenker (unter 1 cm), Kurbel dreht beim Treten und steht sonst waagrecht, Sturzpuppe bleibt über dem Boden und kommt zur Ruhe.
- Standbilder: Seitenansicht, Verfolger in Kurve, Luft, Sturz. Bildzeit Hoch und Sparsam.
- `npm test`, `bike_metrics` 14 von 14, `trail_bot`, `npm run build`.

**Schritte**
- [ ] Baukasten und Rad in Blender, Vorschaubild ansehen
- [ ] Fahrer mit Skelett, Gewichte, Export, Vorschaubild ansehen
- [ ] `pose.js` mit Tests
- [ ] `rider.js` im Spiel, Standbilder
- [ ] Sturz mit Ablösen
- [ ] Prüfen, committen, veröffentlichen
