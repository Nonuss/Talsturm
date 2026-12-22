// Räder im Shop (v28): eigene, erfundene Marken in den Klassen Trail, Enduro, Downhill und Dirt. Ohne DOM und THREE.
// st: Werte 1 bis 10, 5 = Startrad (bikeParams in physics.js macht daraus Fahrwerte, Tricks auch Punkte).
// model: Rahmenform aus raeder.glb; farben: [Rahmen, Akzent, Felge], alle Farben eines gekauften Rads sind frei wählbar.
export const STATS = [['roll', 'Rollen'], ['travel', 'Federweg'], ['turn', 'Wendigkeit'], ['grip', 'Griff'], ['trick', 'Tricks']];
export const KLASSEN = { trail: 'Trail', enduro: 'Enduro', downhill: 'Downhill', dirt: 'Dirt', legende: 'Legende' };

const LEHM = ['Lehm', '#b5653a', '#c6d64a', '#111312'];
export const BIKES = [
  { id: 'wegwart', marke: 'Farnhart', name: 'Wegwart 160', klasse: 'enduro', model: 'enduro', price: 0,
    text: 'Dein erstes Rad. Kann alles, ohne irgendwo herauszustechen.', st: { roll: 5, travel: 5, turn: 5, grip: 5, trick: 5 },
    farben: [LEHM, ['Fichte', '#2f5a48', '#e8e2d2', '#111312'], ['Schiefer', '#4a5560', '#e0a030', '#111312']] },
  { id: 'eichkatz', marke: 'Farnhart', name: 'Eichkatz 130', klasse: 'trail', model: 'trail', price: 300,
    text: 'Leichtes Trailrad mit kurzem Federweg. Flitzt durch enge Kehren, mag aber keine Riesendrops.', st: { roll: 6, travel: 3, turn: 8, grip: 5, trick: 5 },
    farben: [['Himmel', '#3f86b8', '#f2efe6', '#111312'], ['Honig', '#d99a26', '#1c1f1e', '#111312'], ['Moos', '#6f8440', '#eee9dd', '#111312']] },
  { id: 'floh', marke: 'Klapotetz', name: 'Floh', klasse: 'dirt', model: 'dirt', price: 500,
    text: 'Kurz, niedrig und fast ohne Federweg. Dreht am schnellsten, rumpelt im Steinfeld.', st: { roll: 6, travel: 2, turn: 8, grip: 3, trick: 8 },
    farben: [['Kirsche', '#a81f2d', '#f2efe6', '#e8e2d2'], ['Beton', '#8f9593', '#e4572e', '#111312'], ['Minze', '#79c2a4', '#1c1f1e', '#111312']] },
  { id: 'mure', marke: 'Steinkar', name: 'Mure 200', klasse: 'downhill', model: 'downhill', price: 800,
    text: 'Downhiller mit Doppelbrückengabel. Bügelt Steine und Drops glatt, in Kehren eher träge.', st: { roll: 5, travel: 9, turn: 3, grip: 7, trick: 3 },
    farben: [['Basalt', '#2b2e31', '#e4572e', '#111312'], ['Eis', '#dfe6e8', '#2f6fd6', '#111312'], ['Schwefel', '#d8cf2a', '#16181a', '#111312']] },
  { id: 'grat', marke: 'Steinkar', name: 'Grat 175', klasse: 'enduro', model: 'enduro', price: 1100,
    text: 'Enduro für ruppige Rennen: mehr Federweg und Griff als das Startrad, rollt trotzdem gut.', st: { roll: 7, travel: 7, turn: 5, grip: 7, trick: 5 },
    farben: [['Petrol', '#17606a', '#f0a53a', '#111312'], ['Sand', '#c9b48a', '#1c1f1e', '#111312'], ['Nacht', '#1d2740', '#c6d64a', '#111312']] },
  { id: 'gams', marke: 'Steinkar', name: 'Gams 140', klasse: 'trail', model: 'trail', price: 1500,
    text: 'Trailrad mit dem leichtesten Lauf. Das schnellste Rad auf flachen und kurvigen Trails.', st: { roll: 9, travel: 4, turn: 9, grip: 6, trick: 5 },
    farben: [['Granit', '#5b6163', '#d9532c', '#111312'], ['Enzian', '#2b3f9c', '#e8e2d2', '#111312'], ['Alpenrose', '#c2456a', '#f2efe6', '#111312']] },
  { id: 'kapriole', marke: 'Klapotetz', name: 'Kapriole', klasse: 'dirt', model: 'dirt', price: 1900,
    text: 'Für die großen Tricks gebaut: höchste Drehrate und die meisten Trickpunkte.', st: { roll: 7, travel: 4, turn: 8, grip: 5, trick: 10 },
    farben: [['Violett', '#5e3a8c', '#c6d64a', '#e8e2d2'], ['Weiß', '#e9e6dd', '#d33a2c', '#d33a2c'], ['Kupfer', '#a8653c', '#1c1f1e', '#111312']] },
  { id: 'donnerkar', marke: 'Steinkar', name: 'Donnerkar 210', klasse: 'downhill', model: 'downhill', price: 2400,
    text: 'Rennmaschine für schwarze Trails: ruhig bei vollem Tempo, schluckt jeden Riesendrop.', st: { roll: 8, travel: 10, turn: 4, grip: 9, trick: 4 },
    farben: [['Glut', '#c43d1b', '#f0d23c', '#111312'], ['Gletscher', '#8fc3d1', '#16181a', '#111312'], ['Tarn', '#4c5a3a', '#d98a2b', '#111312']] },
  { id: 'legende', marke: 'Talsturm', name: 'Legende', klasse: 'legende', model: 'enduro', price: 6000, req: 'gold',
    text: 'Alles auf Spitzenwert. Nur für alle, die in jedem Rennen Gold geholt haben.', st: { roll: 9, travel: 9, turn: 9, grip: 9, trick: 9 },
    farben: [['Altgold', '#b08a35', '#111312', '#b08a35'], ['Obsidian', '#141618', '#c9a35a', '#c9a35a'], ['Farnlicht', '#c6d64a', '#17211b', '#17211b']] },
];
export const bikeById = (id) => BIKES.find((b) => b.id === id) || BIKES[0];
/** Trickpunkte: 5 = normal, je Stufe 4 Prozent */
export const trickMul = (b) => 1 + 0.04 * (b.st.trick - 5);
