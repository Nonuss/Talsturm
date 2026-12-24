// Bausteine der Bäume aus Karten (ultraflora.js, laubbaum.js): Netzsammler, Röhre, Karte.
import * as THREE from 'three';

export const DIMS = { TreeA: [11.6, 2.9], TreeB: [8.6, 2.6], TreeC: [14.6, 3.3], BeechA: [16.9, 7.2], BeechB: [14.2, 6.0] };
export const BARK = [0.3, 0.22, 0.16];
export function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export class Builder {
  constructor(uv = false) { this.p = []; this.n = []; this.c = []; this.uv = uv ? [] : null; this.i = []; }
  vert(p, n, c, uv) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(c[0], c[1], c[2]); if (this.uv) this.uv.push(uv[0], uv[1]); return this.p.length / 3 - 1; }
  geo(cls) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (cls != null) {   // Klassen je Eckpunkt wie ultra.js (Stamm 5, Kern 6)
      const a = new Float32Array(this.p.length / 3);
      for (let i = 0; i < a.length; i++) { const r = this.c[i * 3], g = this.c[i * 3 + 1]; a[i] = r > g ? 5 : r + g < 0.1 ? 0 : 6; }   // Kern ohne Durchleuchten
      g.setAttribute('mcls', new THREE.BufferAttribute(a, 1));
    }
    g.setIndex(this.i);
    g.computeBoundingSphere();
    g.userData.shared = true;
    return g;
  }
}
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Kegelstumpf von a nach b (Stamm, Ast, Kern) */
export function tube(B, a, b, ra, rb, seg, col) {
  const ax = b.clone().sub(a), up = ax.clone().normalize(), t = Math.abs(up.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0);
  const u = new THREE.Vector3().crossVectors(up, t).normalize(), w = new THREE.Vector3().crossVectors(up, u);
  const base = B.p.length / 3;
  for (let i = 0; i <= seg; i++) {
    const f = (i / seg) * Math.PI * 2, d = u.clone().multiplyScalar(Math.cos(f)).addScaledVector(w, Math.sin(f));
    B.vert(a.clone().addScaledVector(d, ra), d, col); B.vert(b.clone().addScaledVector(d, rb), d, col);
  }
  for (let i = 0; i < seg; i++) { const k = base + i * 2; B.i.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
}

/** Karte: Ansatz p, Richtung d (Länge L), Breite W quer in Richtung s, Bildausschnitt r; Normale halb zur Kronenmitte hinaus */
export function card(B, p, d, s, L, W, r, center, flipU = false, bend = 0) {
  const tip = p.clone().addScaledVector(d, L);
  const mid = p.clone().addScaledVector(d, L * 0.5); mid.y -= bend * 0.5;
  tip.y -= bend;
  const cn = new THREE.Vector3().crossVectors(d, s).normalize();
  const nrm = (q) => { const o = q.clone().sub(center); o.y *= 0.6; return o.normalize().multiplyScalar(0.75).addScaledVector(cn, cn.dot(o) >= 0 ? 0.25 : -0.25).normalize(); };
  const base = B.p.length / 3, hw = W / 2, col = B.cardCol || [1, 1, 1];
  const [u0, v0, u1, v1] = r, uA = flipU ? u0 : u1, uB = flipU ? u1 : u0, um = (u0 + u1) / 2;
  const pts = [[p, uA], [mid, um], [tip, uB]];
  for (const [q, u] of pts) {
    const f = B.innen ? (q === p ? B.innen : q === mid ? (1 + B.innen) / 2 : 1.12) : 1, c = f === 1 ? col : col.map((v) => v * f);   // innen dunkler, Spitze heller
    B.vert(q.clone().addScaledVector(s, -hw), nrm(q), c, [u, 1 - v1]);
    B.vert(q.clone().addScaledVector(s, hw), nrm(q), c, [u, 1 - v0]);
  }
  for (let k = 0; k < 2; k++) { const a = base + k * 2; B.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
}
