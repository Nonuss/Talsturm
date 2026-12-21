// Aussehen der Fundstücke (trail/eggs.js): jede Szene aus Grundkörpern mit weichen Normalen, ein Netz je Fundstück.
// Blick nach +z (zum Fahrer), Boden bei y = 0. Teile unter „dreh“ oder „schweb“ bewegen sich.
import * as THREE from 'three';

const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const RUBBER = '#1b1a19', STEEL = '#b9bdc0', WOOD = '#7a5a3a', BARK = '#54402f', STONE = '#8c8982', GOLD = '#e0a92e', FERN = '#c6d64a', LEHM = '#b5653a', PAPER = '#eee9dd', DARK = '#17211b', RED = '#b8321f';

class K {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = new THREE.Matrix4(); }
  /** Lage für alle folgenden Teile. */
  at(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { this.m.compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(s, s, s)); return this; }
  add(g, col, o = {}) {
    if (o.r) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...o.r, 'YXZ')));
    g.translate(...(o.p || [0, 0, 0])); g.applyMatrix4(this.m);
    const q = g.index ? g.toNonIndexed() : g, P = q.attributes.position.array, N = q.attributes.normal.array, c = lin(col);
    for (let i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); }
    for (let i = 0; i < P.length / 3; i++) this.c.push(...c);
    return this;
  }
  ball(x, y, z, rx, ry, rz, c, r) { const g = new THREE.SphereGeometry(1, 20, 14); g.scale(rx, ry ?? rx, rz ?? rx); g.computeVertexNormals(); return this.add(g, c, { p: [x, y, z], r }); }
  box(x, y, z, w, h, d, c, r) { return this.add(new THREE.BoxGeometry(w, h, d), c, { p: [x, y, z], r }); }
  cone(x, y, z, r0, r1, h, c, r, n = 18) { return this.add(new THREE.CylinderGeometry(r1, r0, h, n), c, { p: [x, y, z], r }); }
  ring(x, y, z, R, t, c, r, seg = 34) { return this.add(new THREE.TorusGeometry(R, t, 8, seg), c, { p: [x, y, z], r }); }
  dome(x, y, z, rx, ry, rz, c, r) { const g = new THREE.SphereGeometry(1, 22, 10, 0, 6.2832, 0, 1.62); g.scale(rx, ry, rz); g.computeVertexNormals(); return this.add(g, c, { p: [x, y, z], r }); }
  /** Rohr von a nach b. */
  tube(a, b, t, c, t1 = t) {
    const A = V(...a), B = V(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(t1, t, d.length(), 10);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    return this.add(g, c, { p: A.add(B).multiplyScalar(0.5).toArray() });
  }
  /** Laufrad in der Ebene quer zu x (rollt nach z). */
  wheel(x, y, z, R, c = STEEL, t = 0.028) {
    this.ring(x, y, z, R, t, RUBBER, [0, Math.PI / 2, 0]).ring(x, y, z, R - t * 1.3, t * 0.42, c, [0, Math.PI / 2, 0]);
    this.cone(x, y, z, 0.03, 0.03, 0.1, STEEL, [0, 0, Math.PI / 2], 10);
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; this.tube([x + (i % 2 ? 0.03 : -0.03), y, z], [x, y + Math.sin(a) * (R - t), z + Math.cos(a) * (R - t)], 0.0035, STEEL); }
    return this;
  }
  /** Rad (Blick +z) mit Größe s und Rahmenfarbe. */
  bike(c = LEHM, R = 0.36, WB = 1.15) {
    const f = WB / 2, bb = [0, R - 0.02, -0.12], st = [0, R + 0.5, -0.28], hd = [0, R + 0.52, f - 0.2], hb = [0, R + 0.4, f - 0.16];
    this.wheel(0, R, -f, R).wheel(0, R, f, R);
    this.tube(bb, st, 0.02, c).tube(bb, hb, 0.026, c).tube(st, hd, 0.02, c).tube(hb, hd, 0.028, c);
    for (const x of [-0.05, 0.05]) this.tube([x, R, -f], bb, 0.012, c).tube([x, R, -f], st, 0.01, c).tube([x, R, f], [x, R + 0.42, f - 0.17], 0.016, '#2a2d2c');
    this.tube(st, [0, R + 0.62, -0.32], 0.014, '#222').ball(0, R + 0.65, -0.33, 0.07, 0.03, 0.14, '#1a1a1a');
    this.tube(hd, [0, R + 0.62, f - 0.2], 0.018, '#222').tube([-0.36, R + 0.64, f - 0.24], [0.36, R + 0.64, f - 0.24], 0.014, '#222');
    for (const x of [-1, 1]) this.tube([x * 0.27, R + 0.64, f - 0.24], [x * 0.38, R + 0.64, f - 0.24], 0.02, '#111').tube([0, bb[1], bb[2]], [x * 0.1, bb[1] - x * 0.17, bb[2]], 0.012, STEEL).box(x * 0.15, bb[1] - x * 0.17, bb[2], 0.1, 0.02, 0.09, '#222');
    return this.ring(0.05, bb[1], bb[2], 0.09, 0.012, STEEL, [0, Math.PI / 2, 0]);
  }
  helm(x, y, z, s, c, r = [0, 0, 0]) {
    this.dome(x, y, z, 0.13 * s, 0.13 * s, 0.17 * s, c, r);
    for (const i of [-1, 0, 1]) this.box(x + i * 0.055 * s, y + 0.115 * s, z, 0.018 * s, 0.03 * s, 0.2 * s, DARK, r);
    return this.box(x, y + 0.02 * s, z + 0.19 * s, 0.17 * s, 0.012 * s, 0.09 * s, DARK, r);
  }
  /** Augenpaar nach +z. */
  eyes(x, y, z, d, r, c = '#0c0c0c') { for (const k of [-1, 1]) this.ball(x + k * d, y, z, r, r, r, c).ball(x + k * d + r * 0.25, y + r * 0.35, z + r * 0.75, r * 0.3, r * 0.3, r * 0.3, '#fff'); return this; }
  rock(x, y, z, a, b, c, col = STONE, seed = 1) {
    const g = new THREE.IcosahedronGeometry(1, 2), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i), k = 1 + 0.12 * Math.sin(X * 4.1 + seed) * Math.cos(Z * 3.3 + seed * 2) + 0.08 * Math.sin(Y * 6 + seed * 3); P.setXYZ(i, X * a * k, Y * b * k, Z * c * k); }
    g.computeVertexNormals(); return this.add(g, col, { p: [x, y, z] });
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  }
}

/** Schildtext als Fläche. */
function sign(lines, w, h, bg, fg) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
  const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(14, 14, c.width - 28, c.height - 28);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  const fs = Math.min(c.height / (lines.length + 0.7) * 0.86, 120); g.font = `800 ${fs}px "Big Shoulders Stencil Display", Impact, sans-serif`;
  lines.forEach((t, i) => g.fillText(t, c.width / 2, c.height * (i + 0.8) / (lines.length + 0.6), c.width - 60));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }));
}
const put = (m, x, y, z, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };

const legs4 = (k, w, l, h, r, c) => { for (const x of [-w, w]) for (const z of [-l, l]) k.cone(x, h / 2, z, r * 0.8, r, h, c).cone(x, 0.04, z, r, r, 0.08, '#2a221c'); return k; };

// Je Fundstück: baut in K, gibt weitere Teile zurück { extra: [Mesh], dreh: {K, at, axis, v}, schweb }
const MAKE = {
  baumrad(k) {
    k.cone(0, 2.6, 0, 0.3, 0.17, 5.4, BARK).cone(0, 5.6, 0, 0.17, 0.05, 0.9, BARK);
    for (const [y, a, l] of [[2.6, 0.4, 1.3], [3.3, 2.5, 1.1], [3.9, -0.9, 1.0], [4.5, 1.6, 0.8]]) k.tube([0, y, 0], [Math.sin(a) * l, y + 0.5, Math.cos(a) * l], 0.07, BARK, 0.03).tube([Math.sin(a) * l * 0.6, y + 0.3, Math.cos(a) * l * 0.6], [Math.sin(a + 0.5) * l, y + 0.8, Math.cos(a + 0.5) * l], 0.035, BARK, 0.012);
    k.at(0.12, 2.55, 0.42, 0.5, 1.3, 0.35).bike('#2f5d8a').at();
  },
  hochrad(k) {
    k.rock(0, 0.35, 0, 1.15, 1.0, 1.0, STONE, 3).at(0, 1.28, 0, 0, 0.9, 0.05);
    k.wheel(0, 0.75, 0.1, 0.75, '#8a1f1f', 0.018).wheel(0, 0.2, -0.95, 0.2, '#8a1f1f', 0.018);
    k.tube([0, 0.2, -0.95], [0, 0.9, -0.72], 0.022, '#1c1c1c').tube([0, 0.9, -0.72], [0, 1.55, 0], 0.022, '#1c1c1c').tube([0.05, 0.75, 0.1], [0, 1.62, 0.02], 0.016, '#1c1c1c').tube([-0.05, 0.75, 0.1], [0, 1.62, 0.02], 0.016, '#1c1c1c');
    k.tube([-0.3, 1.64, -0.02], [0.3, 1.64, -0.02], 0.014, STEEL).ball(0, 1.6, -0.24, 0.09, 0.03, 0.15, '#5a3a22').at();
  },
  zwerg(k) {
    k.at(0, 0, 0, 0, 0.6, 0, 0.62).bike('#c6d64a', 0.3, 0.9).at(0, 0, 0, 0, 0.6, 0);
    k.ball(0, 0.62, -0.12, 0.15, 0.19, 0.14, '#2f5d8a').ball(0, 0.9, -0.05, 0.12, 0.12, 0.12, '#e3b08e').ball(0, 0.81, 0.02, 0.12, 0.15, 0.09, '#f2f0ea').ball(0, 0.9, 0.075, 0.03, 0.028, 0.03, '#d98a70').eyes(0, 0.94, 0.055, 0.045, 0.016);
    k.cone(0, 1.13, -0.06, 0.13, 0.005, 0.38, RED, [-0.15, 0, 0]);
    for (const x of [-1, 1]) k.tube([x * 0.12, 0.7, -0.08], [x * 0.17, 0.6, 0.17], 0.04, '#2f5d8a').ball(x * 0.17, 0.6, 0.18, 0.04, 0.04, 0.04, '#e3b08e').tube([x * 0.07, 0.5, -0.1], [x * 0.09, 0.3 - x * 0.05, 0.05], 0.05, '#4a3a2a').ball(x * 0.09, 0.27 - x * 0.05, 0.09, 0.05, 0.035, 0.08, '#2a1d14');
    k.at();
  },
  schlauch(k) {
    k.box(0, 0.05, 0, 3.0, 0.1, 1.9, '#6b5334');
    for (const [x, z, r] of [[-0.9, 0.2, 0.1], [0, -0.3, -0.08], [0.9, 0.25, 0.14]]) {
      k.box(x, 0.5, z, 0.09, 0.95, 0.07, WOOD, [0, 0, r]).box(x - r * 0.65, 0.68, z, 0.52, 0.09, 0.06, WOOD, [0, 0, r]);
      k.ring(x - r * 0.65, 0.58, z + 0.06, 0.22, 0.025, RUBBER, [0.12, 0, 0]);
    }
    for (const [x, z] of [[-0.9, 0.55], [0.9, 0.6], [0, 0.1]]) for (let i = 0; i < 5; i++) k.ball(x + Math.sin(i * 1.3) * 0.12, 0.15, z + Math.cos(i * 1.3) * 0.08, 0.035, 0.035, 0.035, ['#e8d34a', '#d85a7a', '#f2efe6'][i % 3]);
    return { extra: [put(sign(['Hier ruhen', '14 Schläuche'], 0.95, 0.42, DARK, PAPER), 0, 0.36, 0.85, -0.25)] };
  },
  kuh(k) {
    k.at(0, 0, 0, 0, 1.0, 0);
    legs4(k, 0.22, 0.52, 0.75, 0.075, '#e9e4da');
    k.ball(0, 1.05, 0, 0.38, 0.4, 0.85, '#e9e4da').ball(0.2, 1.15, -0.25, 0.24, 0.27, 0.33, '#6b3a22').ball(-0.2, 1.2, 0.3, 0.23, 0.24, 0.3, '#6b3a22').ball(0, 0.72, -0.4, 0.15, 0.11, 0.17, '#e0a79a');
    k.tube([0, 1.15, 0.7], [0, 1.42, 1.0], 0.19, '#6b3a22', 0.14).ball(0, 1.46, 1.12, 0.16, 0.17, 0.26, '#6b3a22').ball(0, 1.38, 1.34, 0.12, 0.1, 0.1, '#e8b9a8').eyes(0, 1.53, 1.28, 0.11, 0.026);
    for (const x of [-1, 1]) k.ball(x * 0.24, 1.5, 1.02, 0.13, 0.06, 0.04, '#6b3a22', [0, 0, x * 0.35]).tube([x * 0.11, 1.6, 1.0], [x * 0.24, 1.76, 1.02], 0.028, '#d9d2c0', 0.008).ball(x * 0.05, 1.41, 1.435, 0.018, 0.018, 0.01, '#5a2f2a');
    k.helm(0, 1.6, 1.1, 1.35, FERN).ring(0, 1.22, 0.86, 0.19, 0.022, '#8a2a1f', [1.0, 0, 0]).ball(0, 1.0, 1.0, 0.08, 0.09, 0.08, GOLD).tube([0, 1.2, -0.84], [0.05, 0.6, -0.92], 0.02, '#e9e4da').ball(0.05, 0.56, -0.92, 0.05, 0.09, 0.05, '#4a2a1a').at();
  },
  murmeltier(k) {
    k.rock(0, 0.02, 0, 0.5, 0.18, 0.45, STONE, 5).ball(0, 0.42, 0, 0.17, 0.27, 0.16, '#8a6a45').ball(0, 0.4, 0.07, 0.12, 0.2, 0.11, '#b8945f').ball(0, 0.75, 0.03, 0.12, 0.115, 0.14, '#8a6a45').ball(0, 0.71, 0.15, 0.065, 0.05, 0.05, '#c9a878').ball(0, 0.735, 0.195, 0.02, 0.015, 0.015, '#1a1210').eyes(0, 0.79, 0.12, 0.065, 0.019).box(0, 0.68, 0.18, 0.035, 0.04, 0.01, '#f5f0e0');
    for (const x of [-1, 1]) k.tube([x * 0.13, 0.52, 0.06], [x * 0.05, 0.47, 0.19], 0.035, '#7a5c3a').ball(x * 0.09, 0.2, 0.12, 0.06, 0.035, 0.1, '#6b4e30');
    k.helm(0, 0.82, 0.02, 0.95, RED).ball(0, 0.2, -0.22, 0.05, 0.05, 0.16, '#6b4e30', [0.4, 0, 0]);
  },
  schneemann(k) {
    k.ball(0, 0.02, 0, 0.95, 0.03, 0.85, '#9fc0cc').ball(0, 0.4, 0, 0.5, 0.45, 0.48, '#f4f7f8').ball(0.03, 0.98, 0, 0.34, 0.31, 0.33, '#f4f7f8').ball(0.07, 1.42, 0.02, 0.23, 0.22, 0.22, '#f4f7f8').cone(0.07, 1.4, 0.32, 0.035, 0.004, 0.24, '#e07a1f', [Math.PI / 2, 0, 0]);
    k.box(-0.02, 1.48, 0.2, 0.13, 0.08, 0.03, '#111').box(0.16, 1.48, 0.2, 0.13, 0.08, 0.03, '#111').box(0.07, 1.5, 0.21, 0.07, 0.015, 0.02, '#111').helm(0.07, 1.55, 0, 1.55, '#2f5d8a');
    for (const y of [0.95, 1.1]) k.ball(0.03, y, 0.32, 0.03, 0.03, 0.02, '#1c1c1c');
    k.tube([-0.3, 1.05, 0], [-0.75, 1.35, 0.1], 0.02, BARK, 0.01).tube([0.35, 1.05, 0], [0.72, 0.85, 0.25], 0.02, BARK, 0.01).cone(0.74, 0.92, 0.27, 0.04, 0.05, 0.15, '#f2c230').tube([0.75, 0.95, 0.27], [0.79, 1.12, 0.3], 0.006, RED);
  },
  ski(k) {
    k.cone(0, 0.3, 0, 0.42, 0.34, 0.6, BARK).cone(0, 0.605, 0, 0.33, 0.33, 0.02, '#c9a878').ring(0, 0.615, 0, 0.2, 0.006, '#9a7a52', [Math.PI / 2, 0, 0]);
    for (const [x, r] of [[-0.1, 0.12], [0.1, -0.1]]) k.box(x - r * 0.5, 1.3, 0, 0.1, 1.75, 0.025, '#e0672a', [0, 0, r]).box(x - r * 1.35, 2.2, 0.05, 0.095, 0.18, 0.02, '#e0672a', [0.5, 0, r]).box(x - r * 0.4, 1.1, 0.05, 0.08, 0.3, 0.07, '#22262a', [0, 0, r]);
    k.tube([-0.3, 0, 0.25], [-0.55, 1.2, 0.05], 0.012, STEEL).tube([0.32, 0, 0.25], [0.5, 1.2, 0.05], 0.012, STEEL);
    return { extra: [put(sign(['Bis zum Winter'], 0.72, 0.24, PAPER, DARK), 0, 0.33, 0.4, -0.08)] };
  },
  steinkreis(k) {
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, x = Math.sin(a) * 1.9, z = Math.cos(a) * 1.9; k.at(x, 0, z, 0, a, 0).rock(0, 0.55, 0, 0.3, 0.85, 0.2, STONE, i + 1).ring(0, 0.75, 0.21, 0.13, 0.016, '#6d6a63').ring(0, 0.75, 0.21, 0.05, 0.012, '#6d6a63'); }
    k.at(0, 0, 0).cone(0, 0.12, 0, 0.55, 0.5, 0.24, STONE, null, 9);
    return { schweb: { k: new K().at(0, 0, 0).ring(0, 0, 0, 0.3, 0.022, GOLD).ring(0, 0, 0, 0.1, 0.02, GOLD), y: 0.85 } };
  },
  ritzel(k) {
    k.cone(0, 0.12, 0, 0.55, 0.5, 0.24, STONE, null, 8).cone(0, 0.6, 0, 0.3, 0.24, 0.75, '#a5a199', null, 8).cone(0, 1.0, 0, 0.34, 0.34, 0.08, STONE, null, 8);
    const d = new K(); d.ring(0, 0, 0, 0.26, 0.03, GOLD).ring(0, 0, 0, 0.09, 0.025, GOLD);
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; d.box(Math.sin(a) * 0.31, Math.cos(a) * 0.31, 0, 0.035, 0.05, 0.035, GOLD, [0, 0, -a]); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; d.tube([Math.sin(a) * 0.08, Math.cos(a) * 0.08, 0], [Math.sin(a) * 0.26, Math.cos(a) * 0.26, 0], 0.022, GOLD); }
    return { gold: true, schweb: { k: d, y: 1.42 } };
  },
  nest(k) {
    k.cone(0, 0.5, 0, 0.07, 0.05, 1.0, WOOD).at(0, 1.1, 0, Math.PI, 0, 0).helm(0, 0, 0, 1.5, PAPER).at();
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.13 + (i % 4) * 0.018; k.tube([Math.sin(a) * r, 1.08 + (i % 3) * 0.025, Math.cos(a) * r * 1.2], [Math.sin(a + 1.2) * r, 1.1 + (i % 5) * 0.015, Math.cos(a + 1.2) * r * 1.2], 0.006, '#a98a55'); }
    for (const [x, z] of [[-0.05, 0.02], [0.05, 0.05], [0, -0.06]]) k.ball(x, 1.1, z, 0.035, 0.045, 0.035, '#8fc3cf');
    k.ball(0.02, 1.25, 0.18, 0.055, 0.06, 0.09, '#3a4a55', [0.3, 0, 0]).ball(0.02, 1.32, 0.25, 0.042, 0.042, 0.042, '#3a4a55').ball(0.02, 1.24, 0.23, 0.045, 0.045, 0.05, '#d9824a').cone(0.02, 1.315, 0.3, 0.012, 0.002, 0.04, '#e0a92e', [Math.PI / 2, 0, 0], 8).eyes(0.02, 1.335, 0.278, 0.022, 0.008);
  },
  ufo(k) {
    const d = new K(), g = new THREE.SphereGeometry(1, 36, 14); g.scale(1.9, 0.34, 1.9); g.computeVertexNormals(); d.add(g, '#9ba4a8');
    d.dome(0, 0.2, 0, 0.75, 0.62, 0.75, '#7fc9c4').ring(0, 0, 0, 1.88, 0.05, '#55606a', [Math.PI / 2, 0, 0], 48).cone(0, -0.3, 0, 0.45, 0.7, 0.12, '#30383d');
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; d.ball(Math.sin(a) * 1.62, -0.13, Math.cos(a) * 1.62, 0.08, 0.05, 0.08, i % 2 ? FERN : '#f0c040'); }
    d.ball(0, 0.38, 0, 0.17, 0.22, 0.17, '#6fae5a').eyes(0, 0.45, 0.13, 0.08, 0.05);
    d.at(0.1, -2.2, 0, 0.35, 0.8, 0.3).bike(LEHM).at();
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 1.25, 3.6, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0xc6f0a0, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
    k.ring(0, 0.04, 0, 1.25, 0.03, '#6b7a3a', [Math.PI / 2, 0, 0], 40);
    return { extra: [put(beam, 0, 1.85, 0)], schweb: { k: d, y: 3.9 } };
  },
  skelett(k) {
    const B = '#e8e2d2';
    k.box(0, 0.45, -0.05, 1.5, 0.06, 0.42, WOOD).box(0, 0.8, -0.27, 1.5, 0.3, 0.05, WOOD); for (const x of [-0.6, 0.6]) k.box(x, 0.22, -0.05, 0.08, 0.44, 0.38, '#5c4229');
    k.ball(0, 0.53, -0.08, 0.13, 0.06, 0.09, B).tube([0, 0.55, -0.12], [0, 1.02, -0.18], 0.022, B);
    for (let i = 0; i < 5; i++) k.ring(0, 0.72 + i * 0.065, -0.1, 0.13 - Math.abs(i - 2) * 0.012, 0.011, B, [Math.PI / 2 - 0.15, 0, 0]);
    k.tube([-0.19, 1.02, -0.16], [0.19, 1.02, -0.16], 0.018, B).ball(0, 1.2, -0.12, 0.095, 0.115, 0.11, B).box(0, 1.1, -0.06, 0.1, 0.05, 0.09, B).eyes(0, 1.21, -0.025, 0.037, 0.026, '#151210').helm(0, 1.25, -0.13, 1.0, '#e08a2c');
    for (const x of [-1, 1]) k.tube([x * 0.19, 1.02, -0.16], [x * 0.26, 0.76, -0.08], 0.017, B).tube([x * 0.26, 0.76, -0.08], [x * 0.14, 0.6, 0.2], 0.015, B).tube([x * 0.09, 0.53, -0.05], [x * 0.13, 0.52, 0.36], 0.024, B).tube([x * 0.13, 0.52, 0.36], [x * 0.14, 0.06, 0.38], 0.02, B).box(x * 0.14, 0.04, 0.44, 0.07, 0.05, 0.2, B);
    k.tube([1.0, 0, -0.2], [1.0, 2.2, -0.2], 0.035, STEEL);
    return { extra: [put(sign(['Shuttle', 'kommt gleich'], 0.8, 0.46, '#2f5d8a', PAPER), 1.0, 1.95, -0.15)] };
  },
  picknick(k) {
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) k.box(-1.05 + i * 0.42, 0.03, -0.6 + j * 0.42, 0.42, 0.02, 0.42, (i + j) % 2 ? '#b8321f' : '#f0ece2');
    const bear = (x, z, ry, s, c, h) => { k.at(x, 0, z, 0, ry, 0, s).ball(0, 0.42, 0, 0.32, 0.38, 0.3, c).ball(0, 0.38, 0.12, 0.2, 0.25, 0.2, '#a97f52').ball(0, 0.95, 0.03, 0.22, 0.21, 0.21, c).ball(0, 0.9, 0.2, 0.1, 0.08, 0.1, '#c9a878').ball(0, 0.94, 0.29, 0.035, 0.025, 0.02, '#14100e').eyes(0, 1.0, 0.2, 0.08, 0.022);
      for (const q of [-1, 1]) k.ball(q * 0.17, 1.12, 0, 0.075, 0.075, 0.045, c).tube([q * 0.27, 0.65, 0.05], [q * 0.2, 0.45, 0.36], 0.085, c).tube([q * 0.18, 0.14, 0.1], [q * 0.26, 0.11, 0.5], 0.11, c).ball(q * 0.26, 0.15, 0.55, 0.1, 0.13, 0.06, '#5a3f28'); if (h) k.helm(0, 1.09, 0, 1.45, h); k.at(); };
    bear(-0.85, -0.7, 0.35, 1.05, '#5a3a22', '#c6d64a'); bear(0.75, -0.75, -0.4, 0.75, '#7a5230');
    k.box(0.1, 0.17, 0.15, 0.42, 0.24, 0.28, '#a97f45').cone(-0.35, 0.12, 0.35, 0.07, 0.07, 0.17, '#e0a92e').ball(0.55, 0.08, 0.5, 0.06, 0.06, 0.06, RED).ball(0.65, 0.08, 0.42, 0.06, 0.06, 0.06, '#7a9a3a').at(1.25, 0, 0.35, 0, 0.6, 0.25).bike('#2f7a5a').at();
  },
  automat(k) {
    k.box(0, 0.95, 0, 0.95, 1.8, 0.62, '#b8321f').box(-0.12, 1.15, 0.32, 0.58, 1.1, 0.02, '#1b2224').box(0.34, 1.1, 0.325, 0.16, 0.5, 0.02, '#22282a').box(-0.12, 0.38, 0.33, 0.5, 0.2, 0.03, '#0e1112').box(0, 0.04, 0, 1.0, 0.08, 0.68, '#33383a');
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) k.ring(-0.31 + i * 0.13, 0.74 + r * 0.27, 0.35, 0.045, 0.015, [RUBBER, FERN, '#d8a33a', '#5a8ab0'][(r + i) % 4]);
    for (let i = 0; i < 6; i++) k.box(0.3 + (i % 2) * 0.07, 1.0 + Math.floor(i / 2) * 0.07, 0.34, 0.045, 0.045, 0.02, '#d9d5ca');
    return { extra: [put(sign(['Schläuche'], 0.9, 0.2, FERN, DARK), 0, 1.76, 0.318), put(sign(['nur Kleingeld'], 0.3, 0.12, PAPER, DARK), 0.32, 0.72, 0.33, 0, 0, 0.12)] };
  },
  ente(k) {
    const Y = '#f2c21e';
    k.ball(0, 0.6, -0.1, 0.72, 0.58, 0.95, Y).ball(0, 0.95, -0.95, 0.3, 0.26, 0.35, Y, [0.7, 0, 0]).ball(0, 1.45, 0.42, 0.46, 0.45, 0.46, Y).ball(0, 1.4, 0.92, 0.25, 0.08, 0.2, '#e0662a').ball(0, 1.32, 0.88, 0.2, 0.05, 0.15, '#c9531c').eyes(0, 1.58, 0.79, 0.19, 0.065).helm(0, 1.72, 0.4, 2.9, '#2f5d8a');
    for (const x of [-1, 1]) k.ball(x * 0.62, 0.72, -0.15, 0.16, 0.3, 0.5, '#e6b414', [0.3, 0, x * 0.2]);
  },
  schild(k) {
    k.tube([0, 0, 0], [0, 2.4, 0], 0.045, WOOD).box(0, 1.9, 0.03, 1.25, 0.75, 0.05, WOOD).tube([-0.45, 1.2, 0.06], [0.05, 1.42, 0.06], 0.012, STEEL);
    return { extra: [put(sign(['Achtung', 'Schwerkraft'], 1.2, 0.7, '#f2c230', '#1a1a1a'), 0, 1.9, 0.062), put(sign(['wirkt immer'], 0.8, 0.2, PAPER, DARK), 0.02, 1.35, 0.062, 0, 0, -0.06)] };
  },
  windrad(k) {
    for (const [x, z] of [[-0.6, -0.5], [0.6, -0.5], [0, 0.7]]) k.tube([x, 0, z], [0, 4.4, 0], 0.045, WOOD, 0.03);
    for (const y of [1.3, 2.6]) { const s = 1 - y / 4.4; k.tube([-0.6 * s, y, -0.5 * s], [0.6 * s, y, -0.5 * s], 0.02, WOOD).tube([0.6 * s, y, -0.5 * s], [0, y, 0.7 * s], 0.02, WOOD).tube([0, y, 0.7 * s], [-0.6 * s, y, -0.5 * s], 0.02, WOOD); }
    k.tube([0, 4.4, -0.7], [0, 4.4, 0.35], 0.035, STEEL).box(0, 4.4, -0.85, 0.02, 0.4, 0.5, LEHM);
    const d = new K(); d.ring(0, 0, 0, 0.36, 0.028, RUBBER).ring(0, 0, 0, 0.32, 0.012, STEEL);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; d.tube([0, 0, 0], [Math.sin(a) * 1.05, Math.cos(a) * 1.05, 0], 0.014, STEEL).box(Math.sin(a) * 0.78, Math.cos(a) * 0.78, 0.01, 0.24, 0.5, 0.015, i % 2 ? FERN : PAPER, [0.0, 0.35, -a]); }
    return { dreh: { k: d, at: [0, 4.4, 0.4], v: 1.7 } };
  },
  angler(k) {
    k.ball(0, 0.02, 0.9, 0.95, 0.025, 0.6, '#4a8296').rock(-0.9, 0.05, 0.7, 0.22, 0.14, 0.18, STONE, 2).rock(0.95, 0.05, 1.0, 0.2, 0.13, 0.2, STONE, 4).cone(0, 0.25, -0.35, 0.2, 0.2, 0.5, WOOD);
    k.ball(0, 0.75, -0.35, 0.2, 0.3, 0.17, '#3d5a3a').ball(0, 1.18, -0.32, 0.12, 0.14, 0.13, '#d9a583').eyes(0, 1.2, -0.2, 0.045, 0.014).cone(0, 1.3, -0.32, 0.26, 0.24, 0.02, '#a98a55').cone(0, 1.37, -0.32, 0.14, 0.12, 0.14, '#a98a55').ball(0, 1.1, -0.22, 0.09, 0.08, 0.06, '#8f8a84');
    for (const x of [-1, 1]) k.tube([x * 0.19, 0.93, -0.33], [x * 0.1, 0.78, 0.0], 0.05, '#3d5a3a').ball(x * 0.09, 0.78, 0.02, 0.045, 0.045, 0.045, '#d9a583').tube([x * 0.1, 0.52, -0.3], [x * 0.16, 0.48, 0.1], 0.08, '#4a4438').tube([x * 0.16, 0.48, 0.1], [x * 0.17, 0.08, 0.16], 0.06, '#2c3a30').ball(x * 0.17, 0.06, 0.22, 0.07, 0.05, 0.13, '#2c3a30');
    k.tube([0.05, 0.7, -0.05], [0.25, 2.1, 0.95], 0.016, '#6b4a2a', 0.006).tube([0.25, 2.1, 0.95], [0.25, 1.55, 0.98], 0.003, '#eee').at(0.25, 0.35, 0.98, 1.25, 1.2, 0, 0.62).bike('#3a7a9a').at();
  },
  biber(k) {
    k.ball(0, 0.33, -0.08, 0.24, 0.32, 0.24, '#6b4326').ball(0, 0.3, 0.06, 0.16, 0.22, 0.14, '#94683f').ball(0, 0.75, 0.0, 0.18, 0.16, 0.19, '#6b4326').ball(0, 0.68, 0.17, 0.095, 0.07, 0.08, '#a97f52').ball(0, 0.72, 0.245, 0.03, 0.022, 0.02, '#16100c').eyes(0, 0.8, 0.14, 0.085, 0.022).box(0, 0.6, 0.2, 0.06, 0.07, 0.015, '#f2e6b8').ball(0, 0.06, -0.55, 0.17, 0.035, 0.34, '#3a2a20');
    for (const x of [-1, 1]) k.ball(x * 0.14, 0.89, -0.03, 0.045, 0.045, 0.03, '#6b4326').tube([x * 0.2, 0.5, 0.0], [0.3 + x * 0.12, 0.66, 0.22], 0.055, '#5a3820').ball(x * 0.14, 0.05, 0.1, 0.08, 0.04, 0.15, '#3a2a20');
    k.cone(0.3, 0.3, 0.24, 0.045, 0.045, 0.5, FERN).tube([0.3, 0.5, 0.24], [0.3, 0.68, 0.24], 0.012, STEEL).tube([0.14, 0.68, 0.24], [0.46, 0.68, 0.24], 0.02, '#1a1a1a').box(0.3, 0.03, 0.24, 0.3, 0.03, 0.12, '#1a1a1a').tube([0.32, 0.08, 0.27], [0.75, 0.12, 0.4], 0.01, RUBBER).at(0.95, 0, 0.35, 0, 0.5, 0).wheel(0, 0.35, 0, 0.35).at();
  },
  dreirad(k) {
    k.at(0, 0, 0, 0, 0.7, 0).wheel(0, 0.26, 0.35, 0.26, FERN, 0.03).wheel(-0.26, 0.15, -0.35, 0.15, FERN, 0.03).wheel(0.26, 0.15, -0.35, 0.15, FERN, 0.03).tube([-0.26, 0.15, -0.35], [0.26, 0.15, -0.35], 0.02, STEEL).tube([0, 0.15, -0.35], [0, 0.56, 0.22], 0.03, RED).tube([0, 0.26, 0.35], [0, 0.72, 0.2], 0.022, STEEL).tube([-0.24, 0.74, 0.16], [0.24, 0.74, 0.16], 0.015, STEEL).ball(0, 0.4, -0.22, 0.11, 0.04, 0.14, '#1a1a1a').box(0, 0.36, -0.55, 0.62, 0.03, 0.16, '#1a1a1a').tube([-0.2, 0.16, -0.4], [-0.2, 0.36, -0.55], 0.012, '#1a1a1a').tube([0.2, 0.16, -0.4], [0.2, 0.36, -0.55], 0.012, '#1a1a1a');
    for (const x of [-1, 1]) { k.tube([x * 0.27, 0.74, 0.16], [x * 0.4, 0.62, 0.05], 0.004, '#e0a92e').tube([x * 0.27, 0.74, 0.16], [x * 0.42, 0.7, 0.05], 0.004, RED); }
    return { extra: [put(sign(['1'], 0.26, 0.26, PAPER, DARK), Math.sin(0.7) * 0.28, 0.66, Math.cos(0.7) * 0.28, -0.35, 0.7)] };
  },
  tandem(k) {
    k.at(0, 0, 0, 0, 1.2, 0.08); const R = 0.36, L = 2.1;
    k.wheel(0, R, -L, R).wheel(0, R, L, R).tube([0, R, -L + 0.1], [0, R, L - 0.45], 0.026, GOLD).tube([0, R + 0.5, -L + 0.35], [0, R + 0.52, L - 0.25], 0.022, GOLD).tube([0, R, L], [0, R + 0.62, L - 0.27], 0.025, '#222').tube([0, R, -L], [0, R + 0.5, -L + 0.35], 0.015, GOLD);
    for (let i = 0; i < 5; i++) { const z = -L + 0.45 + i * 0.72; k.tube([0, R, z + 0.12], [0, R + 0.64, z - 0.05], 0.018, GOLD).ball(0, R + 0.67, z - 0.05, 0.08, 0.035, 0.14, '#1a1a1a').tube([0, R + 0.5, z + 0.42], [0, R + 0.72, z + 0.42], 0.014, '#222').tube([-0.3, R + 0.73, z + 0.38], [0.3, R + 0.73, z + 0.38], 0.014, '#222').ring(0.05, R, z + 0.12, 0.09, 0.012, STEEL, [0, Math.PI / 2, 0]).box(0.14, R - 0.16, z + 0.12, 0.1, 0.02, 0.08, '#222').box(-0.14, R + 0.16, z + 0.12, 0.1, 0.02, 0.08, '#222'); }
    k.at();
  },
  sattel(k) {
    k.rock(0, 0.25, 0, 0.75, 0.55, 0.65, '#8d8a84', 7).tube([0, 0.6, 0], [0.04, 1.12, -0.05], 0.022, GOLD).ball(0.04, 1.17, -0.12, 0.13, 0.04, 0.12, GOLD).ball(0.04, 1.17, 0.06, 0.045, 0.035, 0.15, GOLD);
    for (let i = 0; i < 6; i++) k.ball(Math.sin(i * 1.05) * 0.75, 0.08, Math.cos(i * 1.05) * 0.68, 0.16, 0.06, 0.13, '#5f7a35');
    return { gold: true, extra: [put(sign(['Wer ihn zieht,', 'fährt voraus'], 0.72, 0.3, '#6e6a62', PAPER), 0, 0.3, 0.72, -0.25)] };
  },
  fuchs(k) {
    k.at(-0.2, 0, 0.5, 0, 1.75, 0).bike('#7a9a3a').at(0, 0, 0, 0, 1.75, 0).wheel(-0.38, 0.25, -0.95, 0.25).wheel(0.38, 0.25, -0.95, 0.25).box(0, 0.32, -0.95, 0.6, 0.06, 0.85, WOOD).box(-0.3, 0.45, -0.95, 0.03, 0.24, 0.85, RED).box(0.3, 0.45, -0.95, 0.03, 0.24, 0.85, RED).box(0, 0.45, -1.37, 0.6, 0.24, 0.03, RED).tube([0, 0.32, -0.55], [0, 0.4, 0.0], 0.018, STEEL);
    k.ball(0, 0.58, -1.0, 0.16, 0.22, 0.18, '#c8621f').ball(0, 0.56, -0.88, 0.09, 0.16, 0.08, '#f2ece0').ball(0, 0.9, -0.9, 0.13, 0.12, 0.13, '#c8621f').cone(0, 0.87, -0.73, 0.075, 0.018, 0.17, '#f2ece0', [Math.PI / 2, 0, 0]).ball(0, 0.875, -0.645, 0.022, 0.02, 0.02, '#111').eyes(0, 0.94, -0.79, 0.055, 0.018);
    for (const x of [-1, 1]) k.cone(x * 0.085, 1.04, -0.92, 0.05, 0.005, 0.14, '#c8621f', null, 8);
    k.tube([0.12, 0.45, -1.2], [0.42, 0.62, -1.3], 0.07, '#c8621f', 0.09).ball(0.48, 0.67, -1.32, 0.08, 0.1, 0.08, '#f2ece0').box(0, 0.93, -0.79, 0.24, 0.02, 0.05, '#111').at();
  },
  leine(k) {
    for (const x of [-1.9, 1.9]) k.tube([x, 0, 0], [x * 1.03, 2.1, 0], 0.04, WOOD).box(x * 1.03, 2.05, 0, 0.05, 0.05, 0.4, WOOD);
    k.tube([-1.95, 2.0, 0], [0, 1.9, 0], 0.005, '#ddd').tube([0, 1.9, 0], [1.95, 2.0, 0], 0.005, '#ddd');
    const shirt = (x, c, c2) => { k.box(x, 1.6, 0, 0.44, 0.56, 0.03, c).box(x - 0.29, 1.76, 0, 0.2, 0.2, 0.03, c2, [0, 0, 0.5]).box(x + 0.29, 1.76, 0, 0.2, 0.2, 0.03, c2, [0, 0, -0.5]).box(x, 1.55, 0, 0.445, 0.1, 0.034, c2); };
    shirt(-1.2, '#f2c230', '#1a1a1a'); shirt(-0.3, '#2f5d8a', PAPER); shirt(0.6, '#f0ece2', RED);
    for (const x of [1.15, 1.35]) k.box(x, 1.72, 0, 0.09, 0.32, 0.03, x > 1.2 ? FERN : RED).box(x + 0.05, 1.56, 0, 0.16, 0.08, 0.03, x > 1.2 ? FERN : RED);
    k.cone(-1.5, 0.16, 0.45, 0.2, 0.27, 0.32, '#a98a55');
  },
  thron(k) {
    k.box(0, 0.05, 0, 1.1, 0.1, 1.1, WOOD).cone(0, 0.27, 0.05, 0.15, 0.21, 0.38, '#f2f2ee').ball(0, 0.47, 0.1, 0.21, 0.05, 0.27, '#f2f2ee').ring(0, 0.51, 0.1, 0.19, 0.03, '#d9b48a', [Math.PI / 2, 0, 0]).box(0, 0.75, -0.25, 0.42, 0.42, 0.18, '#f2f2ee').box(0, 0.98, -0.25, 0.46, 0.04, 0.22, '#f2f2ee').ball(0, 0.76, -0.13, 0.17, 0.23, 0.03, '#d9b48a', [-0.1, 0, 0]);
    k.tube([0, 0.1, 0.5], [0, 1.0, 0.42], 0.022, '#222').tube([-0.36, 1.02, 0.36], [0.36, 1.02, 0.36], 0.015, '#222').tube([-0.4, 1.02, 0.36], [-0.27, 1.02, 0.36], 0.022, LEHM).tube([0.4, 1.02, 0.36], [0.27, 1.02, 0.36], 0.022, LEHM).ball(0.16, 1.05, 0.36, 0.035, 0.03, 0.035, GOLD).cone(0.48, 0.5, -0.1, 0.06, 0.06, 0.12, '#fafafa', [0, 0, Math.PI / 2]).tube([0.42, 0.1, -0.1], [0.42, 0.5, -0.1], 0.012, STEEL);
  },
};

export class EggView {
  constructor(scene, eggs, shadow, far = 170) {
    this.eggs = eggs; this.shadow = shadow; this.far = far;
    this.group = new THREE.Group(); this.group.name = 'Fundstücke'; scene.add(this.group);
    this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide });
    this.gold = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.55, emissive: 0x3a2600, emissiveIntensity: 0.5 });
    this.map = new Map(); this.t = 0;
  }
  _build(e) {
    const g = new THREE.Group(), k = new K(), o = MAKE[e.id](k) || {};
    const mesh = (kk, m = this.mat) => { const q = new THREE.Mesh(kk.geo(), m); q.castShadow = this.shadow; q.receiveShadow = true; return q; };
    g.add(mesh(k));
    for (const m of o.extra || []) g.add(m);
    if (o.dreh) { o.mesh = mesh(o.dreh.k); o.mesh.position.set(...o.dreh.at); g.add(o.mesh); }
    if (o.schweb) { o.mesh = mesh(o.schweb.k, o.gold || e.id === 'steinkreis' ? this.gold : this.mat); g.add(o.mesh); }
    g.position.set(e.x, e.y, e.z); g.rotation.y = e.rot;
    this.group.add(g);
    return { g, o };
  }
  update(dt, cam) {
    this.t += dt;
    let built = false;
    for (const e of this.eggs.list) {
      const near = Math.hypot(e.x - cam.position.x, e.z - cam.position.z) < this.far;
      let v = this.map.get(e);
      if (!v) { if (!near || built) continue; built = true; v = this._build(e); this.map.set(e, v); }   // je Bild höchstens eins bauen
      v.g.visible = near;
      if (!near || !v.o.mesh) continue;
      if (v.o.dreh) v.o.mesh.rotation.z = this.t * v.o.dreh.v;
      else { v.o.mesh.position.y = v.o.schweb.y + 0.06 * Math.sin(this.t * 1.3); v.o.mesh.rotation.y = this.t * 0.7; }
    }
    if (!this.eggs.park && this.map.size > 6) for (const [e, v] of this.map) if (!this.eggs.list.includes(e)) { this.group.remove(v.g); v.g.traverse((q) => { q.geometry?.dispose(); q.material?.map?.dispose(); }); this.map.delete(e); }
  }
}
