// Scirotrail Stufe 4: Hütten und Gasthäuser auf den Plätzen, ihre Terrassen und die Wege der Arbeiter.
// Lagen mit einem Suchlauf über freie, ebene Flächen gewählt (mindestens 3 m neben jedem Trail, frei von Liften und Stationen).
// s talwärts (z = -s), rot wie THREE rotation.y: die Vorderseite des Modells (+z) zeigt nach (sin rot, cos rot).

import { DORF } from '../../terrain/forms.js';
import { SKILL_BOXES } from './skillpark.js';

const PI = Math.PI;
export const HOUSES = [
  { id: 'gipfelhuette', name: 'Gipfelhütte', m: 'DorfHausB', x: -15, s: 32, rot: PI, tables: 8, cols: 4 },
  { id: 'bergrestaurant', name: 'Bergrestaurant', m: 'DorfHausA', x: -31, s: 1702, rot: PI / 2, tables: 12, cols: 4 },
  { id: 'werkzeug', name: 'Trailbau', m: 'DorfStadel', x: -120, s: 2543, rot: PI, tables: 0 },
  { id: 'talrestaurant', name: 'Talrestaurant', m: 'DorfGasthof', x: 20, s: 3493, rot: 0, tables: 8, cols: 4 },
];

/** Punkt im Modellraum des Hauses (lx quer, lz nach vorn) in Weltlage x, z (wie village.js). */
export function toWorld(H, lx, lz) {
  const c = Math.cos(H.rot), sn = Math.sin(H.rot);
  return { x: H.x + lx * c + lz * sn, z: -H.s - lx * sn + lz * c };
}

/** Tische der Terrasse vor dem Haus: cols je Reihe (2 oder 4), Gang in der Mitte; lx, lz im Modellraum. */
export function terrace(H) {
  const z1 = DORF[H.m].z1, out = [], at = [-1.9, 1.9, -5.1, 5.1];
  for (let i = 0; i < H.tables; i++) {
    const lx = at[i % H.cols], lz = z1 + 1.7 + Math.floor(i / H.cols) * 2.7, p = toWorld(H, lx, lz);
    out.push({ ...p, lx, lz, rot: H.rot });
  }
  return out;
}

/** Gang zwischen den Tischen: von der Tür bis hinter die letzte Reihe (Weg des Kellners). */
export function aisle(H) {
  const z1 = DORF[H.m].z1, rows = Math.ceil(H.tables / H.cols);
  return [toWorld(H, 0, z1 + 0.7), toWorld(H, 0, z1 + 3 + (rows - 1) * 2.7)];
}

/** Orte für die Trailkarte: Hütten und die Übungsflächen im Tal. */
export function parkPois() {
  return [
    ...HOUSES.map((H) => ({ x: H.x, z: -H.s, name: H.name })),
    ...SKILL_BOXES.map((B) => ({ x: (B.x0 + B.x1) / 2, z: -(B.s0 + B.s1) / 2, name: B.name })),
  ];
}
