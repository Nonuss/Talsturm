// Slopestyle „Gipfelwiese“ (v41): kurze Strecke für den Wettbewerb. Steiler Anlauf, fünf große Sprünge im Takt, am Ende der
// Zielsprung vor den Tribünen. Aufbau wie grathang.js. Jeder Sprung hat eine Umfahrung, gewertet wird nur, wer springt.
const S = [150, 236, 322, 408, 494];

export const SLOPESTYLE = {
  id: 'slopestyle',
  name: 'Slopestyle',
  seed: 9107,
  start: 3,
  splits: [],
  finish: 640,
  zones: [
    { kind: 'schneise', diff: 'rot', name: 'Startrampe', len: 60, grade: 0.32, width: 3.4, radius: 40, path: [[1e9, 0]] },
    { kind: 'schneise', diff: 'schwarz', name: 'Slopestyle', len: 520, grade: 0.27, width: 4, radius: 60, path: [[1e9, 0]] },
    { kind: 'ziel', diff: 'schwarz', name: 'Zielsprung', len: 50, grade: 0.25, width: 5, radius: 60, path: [[1e9, 0]] },
    { kind: 'ziel', diff: 'blau', name: 'Zielarena', len: 1e9, grade: 0.05, width: 8, radius: 60, path: [[1e9, 0]] },
  ],
  features: [
    ...S.map((s, i) => ({ type: 'table', s, v: 11.2, h: 2.9, phi: 40, D: 0.7, tol: 0.8, big: true, side: i % 2 ? 1 : -1 })),
    { type: 'stepdown', s: 580, v: 11.4, h: 3.6, hl: 2.0, phi: 36, D: 0.5, tol: 0.7, lt: 16, tMax: 26, lrMax: 9, big: true, side: 1 },
  ],
};
