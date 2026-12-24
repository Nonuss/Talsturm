// Lifte im Bikepark sichtbar: Stationen, Stützen, Seile, umlaufende Gondeln und Sessel (aus Code, Eckpunktfarben).
// Die Lage jeder Kabine kommt aus trail/park/lifts.js (cabinAt), dieselbe Rechnung nutzt die Mitfahrt.
import * as THREE from 'three';
import { Kit } from './almforms.js';
import { beschneien } from './schnee.js';
import { cabinAt, cableY, STATIONS } from '../trail/park/lifts.js';

const lin = (c) => c.map((v) => v ** 2.2);
const STEEL = lin([0.55, 0.57, 0.6]), DARKST = lin([0.22, 0.23, 0.25]), CONCRETE = lin([0.66, 0.64, 0.6]);
const GLASS = lin([0.16, 0.22, 0.26]), ROOF = lin([0.2, 0.21, 0.22]), FERN = lin([0.78, 0.84, 0.29]);
const WOOD = lin([0.45, 0.32, 0.2]), CAB = lin([0.86, 0.85, 0.8]), SEAT = lin([0.13, 0.15, 0.14]);

/** Umlaufzeit-Versatz je Lift; die Mitfahrt setzt ihn so, dass Kabine 0 gerade unten einsteigt. */
export function liftU(L, i, time, phase) {
  const n = Math.floor(2 * L.len / L.def.gapC), gap = 2 * L.len / n;
  return ((time * L.def.v + phase + i * gap) % (2 * L.len) + 2 * L.len) % (2 * L.len);
}
export const cabinCount = (L) => Math.floor(2 * L.len / L.def.gapC);

/** Gondel 2 m breit, Ursprung am Seil: Gehänge nach unten, Kabine ohne Glas (von innen frei), Fenster mit Rahmen. */
function gondelGeo(hang) {
  const K = new Kit(5), y = -hang, W = 1.9, D = 1.9, H = 2.0;
  K.box(0, -0.1, 0, 0.5, 0.35, 0.9, DARKST);   // Klemme am Seil
  K.box(0, -hang / 2 + 0.2, -0.05, 0.1, hang - 0.9, 0.1, STEEL);   // Gehänge
  K.box(0, y + H / 2 + 0.05, 0, 0.8, 0.12, 0.8, STEEL);
  K.box(0, y - H / 2 + 0.05, 0, W, 0.1, D, DARKST);   // Boden
  K.box(0, y + H / 2, 0, W, 0.12, D, CAB);   // Dach
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(sx * (W / 2 - 0.05), y, sz * (D / 2 - 0.05), 0.1, H, 0.1, CAB);
  // Brüstung unten und Streifen in Farnlicht, darüber offen (Fenster)
  for (const [w, d, x, z] of [[W, 0.06, 0, D / 2], [W, 0.06, 0, -D / 2], [0.06, D, W / 2, 0], [0.06, D, -W / 2, 0]]) {
    K.box(x, y - H / 2 + 0.3, z, w, 0.5, d, CAB);
    K.box(x, y - H / 2 + 0.6, z, w, 0.1, d, FERN);
    K.box(x, y + H / 2 - 0.15, z, w, 0.18, d, CAB);
  }
  K.box(0, y - H / 2 + 0.4, 0.62, W - 0.3, 0.06, 0.34, SEAT);   // Bänke
  K.box(0, y - H / 2 + 0.4, -0.62, W - 0.3, 0.06, 0.34, SEAT);
  return K.geo();
}

/** Vierersessel, Ursprung am Seil: Bügel, Sitz, Lehne, Schutzbügel mit Fußraste. */
function sesselGeo(hang) {
  const K = new Kit(6), y = -hang;
  K.box(0, -0.1, 0, 0.4, 0.3, 0.7, DARKST);
  K.box(0, -hang / 2 + 0.1, 0.25, 0.08, hang - 0.4, 0.08, STEEL);
  K.box(0, y + 0.35, 0.25, 2.4, 0.08, 0.08, STEEL);
  K.box(0, y, 0, 2.3, 0.1, 0.55, SEAT);   // Sitz
  K.box(0, y + 0.4, 0.3, 2.3, 0.6, 0.08, SEAT);   // Lehne
  for (const sx of [-1, 1]) K.box(sx * 1.15, y + 0.2, 0.05, 0.06, 0.5, 0.6, STEEL);
  K.box(0, y + 0.42, -0.55, 2.2, 0.05, 0.05, STEEL);   // Schutzbügel
  K.box(0, y - 0.45, -0.55, 2.0, 0.05, 0.3, STEEL);   // Fußraste
  return K.geo();
}

/** Station: Betonsockel, Halle mit Fensterband, Pultdach, Umlenkrad; Ursprung am Boden, Seil entlang z. */
function stationGeo(S, hS) {
  const K = new Kit(9), W = S.w * 2, L = S.l * 2, big = S.kind === 'gondel', H = hS + (big ? 2.2 : 1.4);
  K.box(0, 0.6, 0, W, 1.2, L, CONCRETE);
  K.box(0, 1.2 + (H - 1.2) / 2, 0, W - 0.4, H - 1.2, L - 0.6, big ? CAB : WOOD);
  K.box(0, hS - 0.2, 0, W - 0.3, 1.0, L - 0.4, GLASS);   // Fensterband in Seilhöhe
  K.box(0, H + 0.2, 0, W + 0.8, 0.4, L + 1.0, ROOF);
  K.box(0, H - 0.3, L / 2 + 0.3, W + 0.4, 0.5, 0.25, FERN);   // Band mit Farnlicht
  K.box(0, H - 0.3, -L / 2 - 0.3, W + 0.4, 0.5, 0.25, FERN);
  // Durchfahrt für die Kabinen offen lassen ist zu teuer: dunkle Öffnungen an beiden Stirnseiten
  K.box(0, hS - 1.2, L / 2 - 0.25, W * 0.8, 3.2, 0.1, DARKST);
  K.box(0, hS - 1.2, -L / 2 + 0.25, W * 0.8, 3.2, 0.1, DARKST);
  // Umlenkrad am Ende
  const g = new THREE.CylinderGeometry(S.w * 0.75, S.w * 0.75, 0.25, 24).toNonIndexed();
  g.translate(0, hS + 0.3, L / 2 - 1);
  K._add(g, DARKST);
  return K.geo();
}

/** Stütze: Rohr von y0 bis y, Querträger mit Rollen für beide Seile. */
function towerGeo(h, track, big) {
  const K = new Kit(3), r = big ? 0.45 : 0.3;
  const g = new THREE.CylinderGeometry(r * 0.75, r, h, 10).toNonIndexed();
  g.translate(0, h / 2, 0);
  K._add(g, STEEL);
  K.box(0, 0.25, 0, r * 4, 0.5, r * 4, CONCRETE);
  K.box(0, h + 0.2, 0, track * 2 + 1.4, 0.35, 0.5, STEEL);   // Querträger (quer zum Seil entlang x)
  for (const sx of [-1, 1]) { K.box(sx * track, h + 0.45, 0, 0.25, 0.25, big ? 2.4 : 1.6, DARKST); K.box(sx * track, h + 0.75, 0, 0.08, 0.6, 0.08, STEEL); }
  K.box(0, h - 1.2, r + 0.05, 0.4, 2.4, 0.05, STEEL);   // Leiter
  return K.geo();
}

/** Seil als dünnes Band (zwei gekreuzte Streifen), Punkte alle 8 m mit Durchhang. */
function cableGeo(L, side) {
  const pos = [], ox = -L.uz * L.def.track * side, oz = L.ux * L.def.track * side, r = 0.035;
  const n = Math.ceil(L.len / 8);
  for (let i = 0; i < n; i++) {
    const t0 = L.len * i / n, t1 = L.len * (i + 1) / n;
    const a = [L.ax + L.ux * t0 + ox, cableY(L, t0), L.az + L.uz * t0 + oz], b = [L.ax + L.ux * t1 + ox, cableY(L, t1), L.az + L.uz * t1 + oz];
    for (const [dx, dy, dz] of [[0, r, 0], [r * L.uz, 0, -r * L.ux]]) {
      pos.push(a[0] - dx, a[1] - dy, a[2] - dz, b[0] - dx, b[1] - dy, b[2] - dz, b[0] + dx, b[1] + dy, b[2] + dz);
      pos.push(a[0] - dx, a[1] - dy, a[2] - dz, b[0] + dx, b[1] + dy, b[2] + dz, a[0] + dx, a[1] + dy, a[2] + dz);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

export class LiftView {
  constructor(lifts, terrain, shadow) {
    this.lifts = lifts;
    this.group = new THREE.Group();
    this.phase = lifts.map(() => 0);
    const mat = beschneien(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.25, side: THREE.DoubleSide }), 0.95, 0.72);
    const mCable = new THREE.MeshBasicMaterial({ color: 0x1b1c1e, side: THREE.DoubleSide });
    const done = new Set();
    for (const L of lifts) {
      for (const id of [L.def.from, L.def.to]) {
        if (done.has(id)) continue;
        done.add(id);
        const S = STATIONS[id], m = new THREE.Mesh(stationGeo(S, L.def.hS), mat);
        m.position.set(S.x, terrain.height(S.x, S.z), S.z);
        m.rotation.y = Math.atan2(L.ux, L.uz);   // Seil entlang der Fahrt
        m.castShadow = shadow; m.receiveShadow = true;
        this.group.add(m);
      }
      for (const T of L.towers) {
        const m = new THREE.Mesh(towerGeo(T.y - T.y0, L.def.track, L.def.kind === 'gondel'), mat);
        m.position.set(T.x, T.y0, T.z);
        m.rotation.y = Math.atan2(L.ux, L.uz);
        m.castShadow = shadow;
        this.group.add(m);
      }
      for (const side of [-1, 1]) this.group.add(new THREE.Mesh(cableGeo(L, side), mCable));
      const geo = L.def.kind === 'gondel' ? gondelGeo(L.def.hang) : sesselGeo(L.def.hang);
      const n = cabinCount(L), inst = new THREE.InstancedMesh(geo, mat, n);
      inst.castShadow = shadow;
      inst.frustumCulled = false;
      L.inst = inst;
      this.group.add(inst);
    }
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.p = new THREE.Vector3(); this.s = new THREE.Vector3(1, 1, 1); this.c = {};
    this.update(0);
  }

  /** Kabinen auf dem Seil weiterbewegen (time in s); die eigene Kabine ist eine davon, die Kamera sitzt darin. */
  update(time) {
    this.lifts.forEach((L, li) => {
      const n = cabinCount(L);
      for (let i = 0; i < n; i++) {
        const c = cabinAt(L, liftU(L, i, time, this.phase[li]), this.c);
        this.e.set(0, c.yaw, 0);
        this.q.setFromEuler(this.e);
        this.p.set(c.x, c.cy, c.z);
        this.m.compose(this.p, this.q, this.s);
        L.inst.setMatrixAt(i, this.m);
      }
      L.inst.instanceMatrix.needsUpdate = true;
    });
  }
}
