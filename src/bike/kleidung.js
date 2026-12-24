// Helme und Trikots im Laden (v43): nur Aussehen, keine Fahrwerte. Ohne DOM und THREE.
// Helm-Farben: [Name, Kopfteil, Streifen, Unterteil], Trikot-Farben: [Name, Haupt, Dunkel, Akzent, Hose].
// muster: wie gezeichnet wird (kleidbild.js). req 'aufgaben': Geschenk, wenn alle Aufgaben geschafft sind,
// req 'serien': Geschenk für Gold in allen drei Cups.
export const HELME = [
  { id: 'wegwart', marke: 'Farnhart', name: 'Wegwart', price: 0, muster: 'zonen', text: 'Der Helm vom ersten Tag. Sitzt, schützt, fertig.',
    farben: [['Papier', '#eee9dd', '#c6d64a', '#3f6b52'], ['Enzian', '#e8ebf0', '#f0b429', '#2b4a9c'], ['Beere', '#f2e6e6', '#f2c14e', '#8c2f4d']] },
  { id: 'dohle', marke: 'Steinkar', name: 'Dohle', price: 250, muster: 'zonen', text: 'Schwarz wie der Vogel am Gipfelkreuz, mit einem farbigen Schnabel.',
    farben: [['Gelbschnabel', '#1c1f21', '#f2b21c', '#101213'], ['Rotschnabel', '#1c1f21', '#e0402c', '#101213'], ['Eis', '#22282c', '#8fd3e6', '#14181a']] },
  { id: 'kaefer', marke: 'Klapotetz', name: 'Glückskäfer', price: 400, muster: 'punkte', text: 'Punkte bringen Glück. Sagen zumindest die Punkte.',
    farben: [['Rot', '#c92a22', '#141414', '#1a1a1a'], ['Gelb', '#e8b51e', '#1a1a1a', '#22211c'], ['Türkis', '#1f9c93', '#f2efe6', '#17211b']] },
  { id: 'kuh', marke: 'Farnhart', name: 'Kuhfleck', price: 600, muster: 'flecken', text: 'Von der Kuhweide direkt in den Startbogen.',
    farben: [['Braun', '#efe9dc', '#7a4526', '#7a4526'], ['Schwarz', '#f2f0ea', '#1d1c1b', '#1d1c1b'], ['Lila', '#f2eef2', '#7b4fa0', '#7b4fa0']] },
  { id: 'glut', marke: 'Steinkar', name: 'Abendglut', price: 850, muster: 'verlauf', text: 'Ein Farbverlauf wie der Himmel nach der letzten Gondel.',
    farben: [['Glut', '#f2a31c', '#c42a4a', '#3a1740'], ['Nordlicht', '#7be08a', '#1c7fa0', '#1b1c4a'], ['Morgen', '#ffd9c2', '#6aa7d6', '#27466e']] },
  { id: 'spiegel', marke: 'Steinkar', name: 'Gletscherspiegel', price: 1200, muster: 'metall', text: 'Lack mit Metall darin. Im Gegenlicht sieht man dich zuerst.',
    farben: [['Silber', '#cfd6da', '#2f6fd6', '#5a6468'], ['Kupfer', '#c98253', '#1d2a26', '#5e3a26'], ['Smaragd', '#1f8f63', '#e9d9a0', '#0f3d2c']] },
  { id: 'gold', marke: 'Talsturm', name: 'Goldhaube', price: 3000, muster: 'metall', text: 'Ganz in Gold. Wer sie trägt, sollte auch so fahren.',
    farben: [['Gold', '#d9a53a', '#1a1a18', '#8c6320'], ['Rotgold', '#d98a5e', '#241816', '#8c4a30'], ['Weißgold', '#ece4cc', '#b08a35', '#a89868']] },
];
export const TRIKOTS = [
  { id: 'passe', marke: 'Farnhart', name: 'Passe', price: 0, muster: 'passe', text: 'Dunkle Schultern, heller Bauch, ein Streifen in Farnlicht.',
    farben: [['Fichte', '#3f6b52', '#24382e', '#c2d14a', '#4a4c4b'], ['Enzian', '#3a63b0', '#1c2c55', '#f0b429', '#3a3f48'], ['Beere', '#a83a5c', '#4a1a2e', '#f2c14e', '#3d3a3c']] },
  { id: 'ringel', marke: 'Klapotetz', name: 'Ringel', price: 200, muster: 'ringel', text: 'Streifen gehen immer. Auch kopfüber.',
    farben: [['Matrose', '#ece8dc', '#23345c', '#c9402f', '#2b3550'], ['Biene', '#e8b51e', '#1d1c1a', '#f2efe6', '#2a2927'], ['Minze', '#bfe3d0', '#2c7a66', '#f2efe6', '#33403b']] },
  { id: 'karo', marke: 'Farnhart', name: 'Holzknecht', price: 350, muster: 'karo', text: 'Kariert wie das Hemd im Holzstadel, aber viel schneller.',
    farben: [['Rot', '#b3271e', '#2a1512', '#e6c9a8', '#4b4238'], ['Blau', '#2f5f9e', '#14233c', '#d6dde6', '#3a3a40'], ['Senf', '#c08a1e', '#3a2a12', '#f0e2bf', '#45403a']] },
  { id: 'punkte', marke: 'Klapotetz', name: 'Bergfloh', price: 500, muster: 'punkte', text: 'Große Punkte für kleine Leute, die hoch springen.',
    farben: [['Rot', '#efece3', '#c92a22', '#c92a22', '#e4e0d6'], ['Farn', '#17211b', '#c6d64a', '#c6d64a', '#1c2620'], ['Enzian', '#2b4a9c', '#f2efe6', '#f0b429', '#28304a']] },
  { id: 'schwung', marke: 'Steinkar', name: 'Schwung', price: 700, muster: 'schwung', text: 'Drei Bahnen quer über die Brust, wie eine Linie durch den Anlieger.',
    farben: [['Glut', '#1d2326', '#e4572e', '#f2b21c', '#23292c'], ['Eis', '#e6ecee', '#2f6fd6', '#12b5c9', '#2c3a48'], ['Moos', '#e4e0cf', '#6f8440', '#2f4a35', '#4a4a3c']] },
  { id: 'nummer', marke: 'Steinkar', name: 'Startnummer 21', price: 900, muster: 'nummer', text: 'Mit Nummer auf Brust und Rücken. Sieht sofort nach Rennen aus.',
    farben: [['Weiß', '#eceae3', '#16181a', '#d33a2c', '#1f2224'], ['Orange', '#e4682a', '#17191a', '#f6f1e4', '#1f2224'], ['Blau', '#1f4fa8', '#f2f0ea', '#f2c12e', '#1a2030']] },
  { id: 'gipfel', marke: 'Farnhart', name: 'Alpenglühen', price: 1300, muster: 'gipfel', text: 'Die Bergkette rund um den Bauch, dahinter geht die Sonne unter.',
    farben: [['Abend', '#f0923c', '#3a1f4a', '#ffd98a', '#2b2436'], ['Mitternacht', '#2c4a86', '#0d1428', '#dfe6f2', '#171b28'], ['Frühling', '#8fcfe0', '#2f6b4a', '#fbf4dc', '#3a4a40']] },
  { id: 'karte', marke: 'Steinkar', name: 'Höhenlinien', price: 1700, muster: 'karte', text: 'Eine Wanderkarte zum Anziehen. Verfahren kann man sich trotzdem.',
    farben: [['Nacht', '#17211b', '#c6d64a', '#c6d64a', '#1d2621'], ['Papier', '#ebe4d0', '#b5653a', '#2f6fd6', '#5a5040'], ['Koralle', '#d9584a', '#ffe3cf', '#ffe3cf', '#3a2a2c']] },
  { id: 'pokal', marke: 'Talsturm', name: 'Pokaljäger', price: 0, req: 'serien', muster: 'schwung', text: 'Nur für alle, die Almcup, Waldcup und Gipfelcup gewonnen haben.',
    farben: [['Gold', '#f1ead6', '#d9a53a', '#17211b', '#23292c'], ['Nacht', '#15181c', '#d9a53a', '#eee9dd', '#1a1d20'], ['Farn', '#17211b', '#c6d64a', '#e2a92f', '#1c2620']] },
  { id: 'meister', marke: 'Talsturm', name: 'Bergmeister', price: 0, req: 'aufgaben', muster: 'meister', text: 'Gibt es nicht zu kaufen. Nur für alle, die jede Aufgabe geschafft haben.',
    farben: [['Schwarzgold', '#121413', '#d9a53a', '#d9a53a', '#161817'], ['Weißgold', '#efeadd', '#b98a2c', '#b98a2c', '#dcd6c6'], ['Farngold', '#1d3a2a', '#e0bf62', '#e0bf62', '#17261d']] },
];
export const KLEIDER = { helm: HELME, trikot: TRIKOTS };
export const kleidById = (art, id) => KLEIDER[art].find((k) => k.id === id) || KLEIDER[art][0];
