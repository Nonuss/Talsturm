// Scirotrail Stufe 4: Terrassen vor den Hütten (Biertische, Bänke, Schirme), Radständer, Namensbretter,
// Schilder an Pumptrack und Übungslinie. Lagen aus trail/park/places.js und skillpark.js.
import * as THREE from 'three';
import { Kit } from './almforms.js';
import { beschneien } from './schnee.js';
import { HOUSES, terrace, toWorld } from '../trail/park/places.js';
import { DORF } from '../terrain/forms.js';
import { PUMP, LANE } from '../trail/park/skillpark.js';

const WOOD = [0.55, 0.38, 0.22], WOOD_D = [0.36, 0.24, 0.14], STEEL = [0.45, 0.47, 0.48];
const SHADE = [[0.78, 0.84, 0.29], [0.93, 0.91, 0.86]];   // Farnlicht und Papier im Wechsel
const FONT = '800 120px "Big Shoulders Stencil Display", Impact, sans-serif';

/** Biertisch mit zwei Bänken (Längsachse x), Schirm in der Mitte. */
function table(K, x, y, z, ry, i) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  const b = (lx, yy, lz, w, h, d, col) => { const [px, pz] = at(lx, lz); K.box(px, y + yy, pz, w, h, d, col, ry); };
  b(0, 0.76, 0, 2.2, 0.05, 0.62, WOOD);
  for (const lx of [-0.85, 0.85]) { b(lx, 0.38, 0, 0.05, 0.74, 0.5, WOOD_D); }
  for (const lz of [-0.62, 0.62]) {
    b(0, 0.46, lz, 2.2, 0.045, 0.26, WOOD);
    for (const lx of [-0.85, 0.85]) b(lx, 0.23, lz, 0.05, 0.44, 0.22, WOOD_D);
  }
  // Schirm: Stange und achteckiges Dach
  b(0, 1.3, 0, 0.05, 2.0, 0.05, STEEL);
  const [px, pz] = at(0, 0), col = SHADE[i % 2];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const g = new THREE.BoxGeometry(1.08, 0.03, 0.9).toNonIndexed();
    g.translate(0.62, 0, 0); g.rotateZ(-0.32); g.rotateY(a); g.translate(px, y + 2.42, pz);
    K._add(g, col);
  }
}

/** Radständer: Bügel aus Stahl in einer Reihe (Längsachse x). */
function rack(K, x, y, z, ry, n = 5) {
  const c = Math.cos(ry), s = Math.sin(ry);
  for (let i = 0; i < n; i++) {
    const lx = (i - (n - 1) / 2) * 0.75;
    for (const lz of [-0.3, 0.3]) K.box(x + lx * c + lz * s, y + 0.4, z - lx * s + lz * c, 0.05, 0.8, 0.05, STEEL, ry);
    K.box(x + lx * c, y + 0.8, z - lx * s, 0.05, 0.05, 0.65, STEEL, ry);
  }
  K.box(x, y + 0.03, z, (n - 1) * 0.75 + 0.4, 0.06, 0.3, STEEL, ry);
}

/** Brett mit Schablonenschrift (Papier auf Waldgrün oder Farbe). */
function board(text, w, h, bg = '#17211b', fg = '#eee9dd') {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = Math.round(1024 * h / w);
  const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = fg; x.fillRect(16, 16, c.width - 32, 8); x.fillRect(16, c.height - 24, c.width - 32, 8);
  x.font = FONT; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, c.width / 2, c.height / 2 + 6, c.width - 80);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const face = new THREE.MeshLambertMaterial({ map: tex }), wood = new THREE.MeshLambertMaterial({ color: 0x5a3e26 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), [wood, wood, wood, wood, face, wood]);
  m.castShadow = true;
  return m;
}

export class ParkProps {
  /** terrain: Bikepark-Gelände (height); shadow: Schatten werfen. */
  constructor(terrain, shadow = true) {
    this.group = new THREE.Group();
    this.group.name = 'Terrassen';
    const K = new Kit(77), H = (x, z) => terrain.height(x, z);
    for (const h of HOUSES) {
      terrace(h).forEach((T, i) => table(K, T.x, H(T.x, T.z), T.z, T.rot, i));
      // Radständer neben der Terrasse
      if (h.tables) { const D = DORF[h.m], p = toWorld(h, D.hx + 2.2, D.z1 + 1.5); rack(K, p.x, H(p.x, p.z), p.z, h.rot + Math.PI / 2); }
    }
    const geo = K.geo(), mesh = new THREE.Mesh(geo, beschneien(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), 0.96, 0.45));
    mesh.castShadow = shadow; mesh.receiveShadow = true;
    this.group.add(mesh);
    this.terrain = terrain;
  }

  /** Namensbretter und Schilder (erst nach dem Laden der Schrift). */
  signs() {
    const T = this.terrain, post = new THREE.MeshLambertMaterial({ color: 0x5a3e26 });
    for (const h of HOUSES) {
      const D = DORF[h.m], b = D.body || D, p = toWorld(h, 0, b.z1 + 0.08), y = T.height(p.x, p.z);
      const m = board(h.name.toUpperCase(), Math.min(4.2, 2 * b.hx * 0.6), 0.62);
      m.position.set(p.x, y + 3.0, p.z); m.rotation.y = h.rot;
      this.group.add(m);
    }
    // Schilder auf Pfosten: Pumptrack am Rand oben, Übungslinie am Anfang; Blick bergauf (zum Platz)
    for (const [text, x, s] of [['PUMPTRACK', PUMP.x0 - 6, PUMP.sA - 4.5], ['ÜBUNGSLINIE', LANE.x + 2.6, LANE.s0 + 1]]) {
      const z = -s, y = T.height(x, z), m = board(text, 1.7, 0.42, '#c6d64a', '#17211b');
      m.position.set(x, y + 1.85, z);
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 0.12), post);
      p.position.set(x, y + 1.05, z - 0.05); p.castShadow = true;
      this.group.add(m, p);
    }
  }
}
