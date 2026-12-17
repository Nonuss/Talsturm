// Almen (15.12.): Heustadel, Almhütte, Heumandl und Schrägzaun aus Code, flach schattiert mit Eckpunktfarben.
// Maße für Kollision und Platz stehen in terrain/forms.js (ALM). Ursprung am Boden, Längsseite entlang x.
import * as THREE from 'three';
import { mulberry32 } from '../mathutil.js';

const lin = (c) => c.map((v) => v ** 2.2);
const WOOD = lin([0.36, 0.25, 0.17]), WOOD2 = lin([0.27, 0.19, 0.13]), GREY = lin([0.42, 0.39, 0.35]);
const SHINGLE = lin([0.3, 0.27, 0.25]), STONE = lin([0.6, 0.58, 0.53]), HAY = lin([0.72, 0.62, 0.36]);
const DARK = lin([0.08, 0.07, 0.06]), RED = lin([0.55, 0.13, 0.1]), WHITE = lin([0.85, 0.83, 0.78]);

export class Kit {
  constructor(seed) { this.pos = []; this.col = []; this.rnd = mulberry32(seed); }
  /** Quader mit Mitte (x, y, z), Größe (w, h, d), um y gedreht; Farbe je Fläche leicht verschieden. */
  box(x, y, z, w, h, d, c, ry = 0, rz = 0) {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    g.rotateZ(rz); g.rotateY(ry); g.translate(x, y, z);
    this._add(g, c);
  }
  /** Satteldach: First entlang x, Breite w (x), Tiefe d (z), Höhe h über y0, Stärke t. */
  roof(y0, w, d, h, t, c) {
    const s = Math.hypot(d / 2, h), a = Math.atan2(h, d / 2);
    for (const side of [-1, 1]) {
      const g = new THREE.BoxGeometry(w, t, s).toNonIndexed();
      g.rotateX(side * a); g.translate(0, y0 + h / 2, side * d / 4);
      this._add(g, c);
    }
  }
  /** Giebeldreieck an x = ±w/2 von y0 bis y0 + h. */
  gable(x, y0, d, h, c) {
    const p = [[x, y0, -d / 2], [x, y0, d / 2], [x, y0 + h, 0]];
    for (const order of [[0, 1, 2], [0, 2, 1]]) for (const i of order) { this.pos.push(...p[i]); this.col.push(...c); }
  }
  _add(g, c) {
    const P = g.attributes.position.array;
    for (let i = 0; i < P.length; i += 9) {
      const k = 0.88 + this.rnd() * 0.2;
      for (let j = 0; j < 3; j++) { this.pos.push(P[i + j * 3], P[i + j * 3 + 1], P[i + j * 3 + 2]); this.col.push(c[0] * k, c[1] * k, c[2] * k); }
    }
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    return g;
  }
}

/** Heustadel 5 mal 4 m: senkrechte, verwitterte Bretter auf Steinsockeln, steiles Schindeldach, Tor vorn. */
function stadel() {
  const K = new Kit(31), W = 5, D = 4, H = 2.7;
  for (const [x, z] of [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2]]) K.box(x * 0.96, 0.15, z * 0.94, 0.5, 0.5, 0.5, STONE);
  const n = 18;   // Bretter mit kleinen Lücken (dunkler Kern dahinter)
  K.box(0, 0.4 + H / 2, 0, W - 0.2, H, D - 0.2, DARK);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, c = K.rnd() < 0.5 ? WOOD : GREY;
    K.box(-W / 2 + t * W, 0.4 + H / 2, D / 2, W / n * 0.86, H, 0.08, c);
    K.box(-W / 2 + t * W, 0.4 + H / 2, -D / 2, W / n * 0.86, H, 0.08, K.rnd() < 0.5 ? WOOD2 : GREY);
  }
  for (let i = 0; i < 14; i++) {
    const t = (i + 0.5) / 14, c = K.rnd() < 0.5 ? WOOD : GREY;
    K.box(W / 2, 0.4 + H / 2, -D / 2 + t * D, 0.08, H, D / 14 * 0.86, c);
    K.box(-W / 2, 0.4 + H / 2, -D / 2 + t * D, 0.08, H, D / 14 * 0.86, WOOD2);
  }
  K.box(0.4, 0.4 + 0.95, D / 2 + 0.06, 1.6, 1.9, 0.06, WOOD2);   // Tor
  K.box(0.4, 0.4 + 0.95, D / 2 + 0.1, 1.5, 0.12, 0.05, WOOD, 0, 0.9);   // Strebe
  K.box(0, 0.4 + H + 0.08, 0, W + 0.1, 0.16, D + 0.1, WOOD2);
  K.gable(W / 2 + 0.04, 0.4 + H, D, 1.9, WOOD);
  K.gable(-W / 2 - 0.04, 0.4 + H, D, 1.9, WOOD2);
  K.roof(0.4 + H, W + 0.9, D + 1.0, 1.9 * (D + 1.0) / D, 0.14, SHINGLE);
  return K.geo();
}

/** Almhütte 7 mal 5,5 m: gemauertes Erdgeschoss, Blockbau darüber, Fenster mit Läden, flaches Dach mit Steinen. */
function huette() {
  const K = new Kit(57), W = 7, D = 5.5;
  K.box(0, 0.7, 0, W, 1.6, D, STONE);
  for (let i = 0; i < 9; i++) K.box(0, 1.6 + i * 0.22 + 0.11, 0, W + (i % 2 ? 0.3 : 0.1), 0.22, D + (i % 2 ? 0.1 : 0.3), i % 2 ? WOOD : WOOD2);
  const top = 1.6 + 9 * 0.22;
  for (const x of [-1.8, 1.8]) {   // Fenster vorn mit roten Läden
    K.box(x, 2.45, D / 2 + 0.18, 0.8, 0.8, 0.04, DARK);
    K.box(x, 2.45, D / 2 + 0.2, 0.06, 0.8, 0.03, WHITE);
    for (const s of [-1, 1]) K.box(x + s * 0.62, 2.45, D / 2 + 0.2, 0.42, 0.9, 0.05, RED);
  }
  K.box(0, 1.15, D / 2 + 0.04, 1.0, 1.9, 0.06, WOOD2);   // Tür
  K.box(-W / 2 - 0.02, 2.45, 0, 0.04, 0.7, 0.7, DARK);
  K.gable(W / 2 + 0.1, top, D + 0.2, 1.3, WOOD);
  K.gable(-W / 2 - 0.1, top, D + 0.2, 1.3, WOOD2);
  K.roof(top, W + 1.4, D + 1.4, 1.3 * (D + 1.4) / D, 0.16, SHINGLE);
  for (let i = 0; i < 7; i++) K.box(-W / 2 + 0.4 + i * (W - 0.8) / 6, top + 0.75, (i % 2 ? 1 : -1) * 1.4, 0.35, 0.25, 0.3, STONE);   // Steine auf dem Dach
  K.box(2.0, top + 1.2, -0.6, 0.55, 1.4, 0.55, STONE);   // Kamin
  K.box(-1.2, 0.45, D / 2 + 1.1, 1.8, 0.1, 0.35, WOOD);   // Bank vor der Hütte
  for (const x of [-1.9, -0.5]) K.box(x, 0.22, D / 2 + 1.1, 0.1, 0.44, 0.3, WOOD2);
  return K.geo();
}

/** Heumandl: Heuhaufen um einen Pfahl, 1,9 m hoch. */
function heu() {
  const K = new Kit(83);
  const g = new THREE.ConeGeometry(0.7, 1.55, 9, 3).toNonIndexed();
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y > -0.7 && y < 0.7) { P.setX(i, P.getX(i) * 1.12); P.setZ(i, P.getZ(i) * 1.12); } }
  g.translate(0, 0.78, 0);
  K._add(g, HAY);
  K.box(0, 1.65, 0, 0.07, 0.5, 0.07, WOOD2);
  return K.geo();
}

/** Schrägzaun 3 m entlang x: Pfostenpaare, schräg gelegte Spelten, oben gebunden. */
function zaun() {
  const K = new Kit(97);
  for (const x of [-1.5, 0, 1.5]) for (const z of [-0.07, 0.07]) K.box(x, 0.6, z, 0.07, 1.2, 0.07, WOOD2);
  for (let i = 0; i < 8; i++) K.box(-1.35 + i * 0.39, 0.55, 0, 0.05, 1.35, 0.03, K.rnd() < 0.5 ? GREY : WOOD, 0, -0.62);
  return K.geo();
}

/** Alle Almformen als Modelle (Name zu Geometrie), passend zu forest.js. */
export function almForms() {
  return { AlmStadel: stadel(), AlmHuette: huette(), AlmHeu: heu(), AlmZaun: zaun() };
}
