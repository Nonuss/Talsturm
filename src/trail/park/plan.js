// Scirotrail (Entwurf 2026-12-17-scirotrail-design.md): fester Bikepark-Berg mit rund 1.000 Höhenmetern.
// Koordinaten: x quer (rechts positiv), s = Strecke bergab entlang der Achse (Gondeltrasse, x = 0), z = -s.
// Trails laufen in eigenen Bahnen links und rechts der Gondel und teilen sich nur an Plätzen.
// Etappen: [Abschnittsart, Schwierigkeit, Ziele [[x, s], ...]]; die Linie folgt den Zielen mit begrenzter Richtung.

export const PARK_W = 205;        // Trails bleiben innerhalb ±PARK_W
export const INNER = 238;         // ab hier steigen die Bergflanken (Gelände-Stücke enden bei HALF)
export const HALF = 250;          // Gelände-Stücke reichen bis ±HALF

// Gefälle der Achse: [bis s, Gefälle]; an den Grenzen über ±25 m weich. Steilstufen (0,36 bis 0,38) wechseln mit
// Bänken (0,17): auf den Bänken laufen Sprunglinien fast gerade, in den Steilstufen ziehen die Trails mit Anliegern quer.
export const PROFILE = [
  [75, 0.03], [300, 0.36], [480, 0.17], [800, 0.38], [1000, 0.17], [1300, 0.38], [1480, 0.17], [1655, 0.36],
  [1745, 0.04], [1900, 0.38], [2100, 0.17], [2400, 0.38], [2505, 0.30], [2595, 0.12],
  [2800, 0.38], [3000, 0.17], [3250, 0.38], [3420, 0.30], [1e9, 0.03]];
export const END = 4400;          // so weit reicht die Achse (Talboden hinter dem Tal)

export const PLAZAS = {
  gipfel: { name: 'Gipfel', x: 0, s: 45, r: 30 },
  mittel: { name: 'Mittelstation', x: 0, s: 1700, r: 30 },
  lichtung: { name: 'Waldlichtung', x: -120, s: 2550, r: 22 },
  tal: { name: 'Tal', x: 0, s: 3470, r: 42 },
};

// Zickzack zwischen xa und xb, n Ziele gleichmäßig von s0 bis s1 (erstes Ziel bei xa)
const zig = (xa, xb, s0, s1, n) => Array.from({ length: n }, (_, i) => [i % 2 ? xb : xa, s0 + (s1 - s0) * (i + 1) / n]);

export const TRAILS = [
  // Gipfel bis Mittelstation. Bahnen: Freeride [-205, -130], Große Linie [-118, -22], Kuhweide [22, 112], Wiesenflow [125, 205]
  { id: 'wiesenflow1', name: 'Wiesenflow', diff: 'gruen', from: 'gipfel', to: 'mittel', legs: [
    ['alm', [[70, 80], [200, 140]]],
    ['alm', zig(130, 200, 140, 300, 5)],
    ['flow', zig(130, 200, 300, 480, 3)],
    ['flow', zig(200, 130, 480, 800, 9)],
    ['alm', zig(200, 130, 800, 1000, 3)],
    ['flow', zig(200, 130, 1000, 1300, 8)],
    ['alm', zig(200, 130, 1300, 1480, 3)],
    ['flow', zig(200, 135, 1480, 1620, 4)],
    ['flow', [[105, 1672]]],
  ] },
  { id: 'kuhweide', name: 'Kuhweide', diff: 'blau', from: 'gipfel', to: 'mittel', legs: [
    ['flow', [[26, 85], [108, 130]]],
    ['flow', zig(30, 108, 130, 300, 4)],
    ['sprung', [[40, 480]]],
    ['flow', zig(108, 30, 480, 800, 7)],
    ['sprung', [[108, 1000]]],
    ['flow', zig(30, 108, 1000, 1300, 6)],
    ['sprung', [[40, 1480]]],
    ['flow', zig(108, 30, 1480, 1630, 3)],
    ['flow', [[14, 1668]]],
  ] },
  { id: 'grosselinie', name: 'Große Linie', diff: 'rot', from: 'gipfel', to: 'mittel', legs: [
    ['flow', [[-30, 90], [-112, 160]]],
    ['mega', [[-28, 280]]],
    ['sprung', [[-110, 480]]],
    ['flow', zig(-28, -112, 480, 800, 6)],
    ['sprung', [[-30, 1000]]],
    ['flow', zig(-112, -28, 1000, 1300, 6)],
    ['sprung', [[-110, 1480]]],
    ['drop', [[-30, 1600]]],
    ['flow', [[-16, 1665]]],
  ] },
  { id: 'freeride', name: 'Freeride', diff: 'schwarz', from: 'gipfel', to: 'mittel', legs: [
    ['platten', [[-70, 80], [-150, 150]]],
    ['drop', [[-200, 230]]],
    ['holz', [[-135, 300]]],
    ['platten', zig(-200, -135, 300, 480, 3)],
    ['drop', zig(-135, -200, 480, 700, 4)],
    ['holz', [[-135, 800]]],
    ['wald', zig(-200, -135, 800, 1000, 3)],
    ['drop', zig(-135, -200, 1000, 1220, 4)],
    ['holz', [[-135, 1300]]],
    ['platten', zig(-200, -135, 1300, 1480, 3)],
    ['drop', [[-200, 1580]]],
    ['flow', [[-70, 1660]]],
  ] },
  // Mittelstation bis Tal. Bahnen: Downhill [-205, -128], Wurzelwerk [-112, -22], Sprunglinie [22, 135], Wiesenflow [148, 205]
  { id: 'wiesenflow2', name: 'Wiesenflow', diff: 'gruen', from: 'mittel', to: 'tal', legs: [
    ['flow', [[70, 1735], [200, 1790]]],
    ['flow', zig(152, 200, 1790, 1900, 4)],
    ['alm', zig(152, 200, 1900, 2100, 4)],
    ['flow', zig(152, 200, 2100, 2505, 11)],
    ['alm', zig(152, 200, 2505, 2800, 5)],
    ['alm', zig(152, 200, 2800, 3000, 4)],
    ['flow', zig(152, 200, 3000, 3400, 11)],
    ['alm', [[110, 3440]]],
  ] },
  { id: 'sprunglinie', name: 'Sprunglinie', diff: 'blau', from: 'mittel', to: 'tal', legs: [
    ['flow', [[26, 1740], [130, 1790]]],
    ['flow', zig(30, 130, 1790, 1900, 3)],
    ['sprung', [[130, 2100]]],
    ['flow', zig(30, 130, 2100, 2400, 6)],
    ['flow', zig(30, 130, 2400, 2595, 3)],
    ['flow', zig(130, 30, 2595, 2800, 4)],
    ['sprung', [[130, 3000]]],
    ['flow', zig(30, 130, 3000, 3250, 5)],
    ['flow', zig(30, 100, 3250, 3400, 3)],
    ['flow', [[22, 3445]]],
  ] },
  { id: 'wurzelwerk1', name: 'Wurzelwerk', diff: 'rot', from: 'mittel', to: 'lichtung', legs: [
    ['wald', [[-22, 1745], [-95, 1800]]],
    ['wald', zig(-28, -100, 1800, 2100, 7)],
    ['platten', zig(-28, -100, 2100, 2400, 5)],
    ['wald', [[-100, 2535]]],
  ] },
  { id: 'downhill1', name: 'Downhill', diff: 'schwarz', from: 'mittel', to: 'lichtung', legs: [
    ['drop', [[-80, 1728], [-165, 1785]]],
    ['kehren', zig(-145, -198, 1785, 1900, 4)],
    ['drop', [[-145, 2100]]],
    ['wald', zig(-198, -140, 2100, 2300, 4)],
    ['drop', [[-200, 2400]]],
    ['kehren', zig(-140, -195, 2400, 2500, 3)],
    ['wald', [[-140, 2540]]],
  ] },
  { id: 'wurzelwerk2', name: 'Wurzelwerk', diff: 'rot', from: 'lichtung', to: 'tal', legs: [
    ['wald', [[-95, 2585], [-30, 2630]]],
    ['wald', zig(-105, -30, 2630, 2800, 4)],
    ['platten', [[-105, 3000]]],
    ['wald', zig(-30, -105, 3000, 3300, 6)],
    ['wald', zig(-30, -80, 3300, 3400, 2)],
    ['wald', [[-28, 3440]]],
  ] },
  { id: 'downhill2', name: 'Downhill', diff: 'schwarz', from: 'lichtung', to: 'tal', legs: [
    ['drop', [[-150, 2590], [-198, 2630]]],
    ['kehren', zig(-135, -198, 2630, 2800, 5)],
    ['drop', [[-135, 3000]]],
    ['wald', zig(-198, -135, 3000, 3250, 5)],
    ['drop', [[-200, 3380]]],
    ['wald', [[-70, 3440]]],
  ] },
];
