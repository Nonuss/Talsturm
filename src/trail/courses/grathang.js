// Rennstrecke „Grathang“ (Entwurf 2026-12-08-talsturm-rennen-design.md): Start am Grat, Waldschuss, Felskante,
// Sprungschneise mit sechs großen Tables, Steilhang mit Kehren, Road Gap über den Forstweg, Zielsprung.
// s in Metern waagrechter Strecke; path: [Meter, Zielrichtung in Grad] (0 = bergab, positiv nach rechts).
// Sprünge: s ist die Kante, v das Kantentempo (vom Bot gemessen), h Höhe, phi Kantenwinkel, side Umfahrung links oder rechts.

const SCHNEISE = [735, 807, 879, 951, 1023, 1095];

export const GRATHANG = {
  id: 'grathang',
  name: 'Grathang',
  seed: 9001,
  start: 3,
  splits: [480, 1160, 1600],
  finish: 1915,
  medals: { gold: 249.29, silber: 266.23, bronze: 290.44 },   // harter Bot 4:02,03 (tools/trail_bot.mjs, 9.12.2026, schnelleres Grundtempo) mal 1,03, 1,10, 1,20
  zones: [
    { kind: 'grat', diff: 'rot', name: 'Starthaus', len: 40, grade: 0.34, width: 2.4, radius: 30, path: [[1e9, 0]] },
    { kind: 'grat', diff: 'rot', name: 'Gratweg', len: 130, grade: 0.17, width: 2.4, radius: 18, path: [[30, 15], [40, -20], [1e9, 5]] },
    { kind: 'wald', diff: 'rot', name: 'Waldschuss', len: 310, grade: 0.17, width: 1.8, radius: 9, berm: true, vBank: 9,
      path: [[25, 25], [35, -25], [65, 0], [35, 30], [35, -30], [65, 0], [1e9, 20]] },
    { kind: 'platten', diff: 'schwarz', name: 'Felskante', len: 220, grade: 0.19, width: 2.4, radius: 15,
      path: [[30, -20], [30, 20], [130, 0], [1e9, -15]] },
    { kind: 'schneise', diff: 'schwarz', name: 'Sprungschneise', len: 460, grade: 0.27, width: 3.0, radius: 28, berm: true, vBank: 12,
      path: [[60, 18], [72, -18], [72, 18], [72, -18], [72, 18], [72, -18], [1e9, 0]] },
    { kind: 'kehren', diff: 'schwarz', name: 'Steilhang', len: 280, grade: 0.2, width: 2.0, radius: 7, berm: true, vBank: 4, relief: 0.4,
      path: [[20, 0], [18, 55], [18, -55], [18, 55], [18, -55], [18, 55], [18, -55], [18, 55], [18, -55], [18, 55], [18, -55], [1e9, 0]] },
    { kind: 'forstweg', diff: 'rot', name: 'Forstweg', len: 160, grade: 0.25, width: 2.6, radius: 20, path: [[1e9, 0]] },
    { kind: 'ziel', diff: 'rot', name: 'Zielhang', len: 305, grade: 0.27, width: 3.5, radius: 30, path: [[40, -15], [40, 15], [1e9, 0]] },
    { kind: 'ziel', diff: 'blau', name: 'Zielarena', len: 1e9, grade: 0.05, width: 6, radius: 40, path: [[1e9, 0]] },
  ],
  features: [
    { type: 'roots', s: 200 },
    { type: 'stepdown', s: 270, v: 7.6, h: 1.2, hl: 0.72, phi: 26, tol: 0.8, side: -1 },
    { type: 'roots', s: 330 },
    { type: 'stepdown', s: 410, v: 7.6, h: 1.2, hl: 0.72, phi: 26, tol: 0.8, side: 1 },
    { type: 'slab', s: 505 },
    { type: 'drop', s: 625, v: 10, h: 2.0, side: 1 },
    ...SCHNEISE.map((s, i) => ({ type: 'table', s, v: i ? 9.9 : 9.6, h: 2.2, phi: 38, D: 0.7, tol: 0.8, big: true, side: i % 2 ? 1 : -1 })),
    { type: 'roots', s: 1290 },
    { type: 'double', s: 1520, v: 10, h: 2.2, phi: 30, D: 0.6, tol: 0.8, lt: 10, tMax: 14, lrMax: 8, road: true, side: -1 },
    { type: 'roller', s: 1650 }, { type: 'roller', s: 1700 }, { type: 'roller', s: 1750 },
    { type: 'stepdown', s: 1880, v: 10.2, h: 3.0, hl: 1.8, phi: 32, D: 0.5, tol: 0.7, lt: 16, tMax: 22, lrMax: 8, big: true, side: 1 },
  ],
};
