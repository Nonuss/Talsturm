// Leben am Berg (v44): Rehe und Hirsche am Waldrand fliehen vor dem Fahrer, Kühe grasen auf der Alm, Vögel fliegen auf,
// Greifvögel kreisen, Schmetterlinge tanzen über der Wiese, Gleitschirme und Heißluftballone ziehen durchs Tal.
// Nur Bild (Kühe sind Hindernisse). Tageszeit und Grafikstufe bestimmen, was unterwegs ist.
import * as THREE from 'three';
import { M } from '../game/mood.js';
import { vierbeiner, tierMat, vogel, falter, flatterMat, ballon, schirm } from './tiere.js';

const hash = (a, b = 0) => { const t = Math.sin(a * 12.9898 + b * 78.233 + 4.1) * 43758.5453; return t - Math.floor(t); };
export const FELD = 95;   // Länge eines Feldes entlang des Trails, je Feld höchstens eine Gruppe
const SICHT = { ultra: 230, high: 190, mid: 160, low: 120, minimal: 80 };
/** Wie viele Fluggeräte und Tiere je Stimmung und Stufe. */
export function plan(tier, mood = M) {
  const k = { ultra: 1, high: 1, mid: 0.8, low: 0.5, minimal: 0 }[tier] ?? 1, R = mood.regen, W = mood.schnee, N = mood.nacht, frueh = mood.id === 'morgen' || mood.id === 'abend';
  return {
    ballon: R ? 0 : Math.ceil((N ? 3 : frueh ? 5 : 3) * Math.max(0.4, k)), schirm: R || N ? 0 : Math.ceil(3 * Math.max(0.34, k)), greif: R || N ? 0 : k ? 2 : 1,
    schwarm: R || N ? 0 : Math.round(16 * k), falter: R || N || W ? 0 : Math.round((mood.id === 'tag' ? 22 : 10) * k), auf: R || N ? 0 : Math.round(8 * k), wild: true,
  };
}
/** Was in Feld k steht: kuh auf der Alm, sonst wild oder nichts; fest je Welt und Feld. */
export function feldArt(k, seed, alm, winter = M.schnee) {
  const h = hash(k, seed % 977);
  if (alm && !winter) return h < 0.85 ? 'kuh' : null;   // im Winter stehen die Kühe im Stall
  return h < (winter ? 0.42 : 0.3) ? 'wild' : null;
}

const O = new THREE.Object3D();
class Gruppe {   // Instanzen einer Art mit einem Attribut je Tier
  constructor(scene, geo, mat, n, attr, size, depth = null, schatten = false) {
    this.n = n; this.g = geo.clone(); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size).setUsage(THREE.DynamicDrawUsage);
    this.g.setAttribute(attr, this.a);
    this.mesh = new THREE.InstancedMesh(this.g, mat, n); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.castShadow = schatten; if (depth) this.mesh.customDepthMaterial = depth;
    scene.add(this.mesh);
  }
  set(i, x, y, z, rx, ry, rz, s, ...v) {
    if (i >= this.n) return;
    O.position.set(x, y, z); O.rotation.set(rx, ry, rz, 'YXZ'); O.scale.setScalar(s); O.updateMatrix(); O.matrix.toArray(this.mesh.instanceMatrix.array, i * 16); this.a.set(v, i * this.a.itemSize);
  }
  fertig(n) { this.mesh.count = Math.min(n, this.n); this.mesh.visible = n > 0; if (n) { this.mesh.instanceMatrix.needsUpdate = true; this.a.needsUpdate = true; } }
}

export class Leben {
  /** tiere: Wild und Kühe am Trail (nicht in Rennen mit Absperrband). */
  constructor(scene, terrain, Q, { tiere = true } = {}) {
    this.terrain = terrain; this.P = plan(Q.tier); this.sicht = SICHT[Q.tier] || 160; this.t = 0; this.tiere = tiere; this.felder = new Map(); this.kuhD = 1e9;   // Abstand der nächsten Kuh für den Ton
   
    const sh = Q.shadow > 0, P = this.P;
    if (tiere) {
      const T = tierMat();
      this.wild = ['hirsch', 'hirschkuh'].map((a) => new Gruppe(scene, vierbeiner(a), T.m, 8, 'aS', 4, T.depth, sh));
      this.kuh = new Gruppe(scene, vierbeiner('kuh'), T.m, 16, 'aS', 4, T.depth, sh);
    }
    const F = flatterMat(true);
    this.vogelK = new Gruppe(scene, vogel('klein'), F, P.schwarm + P.auf + 1, 'aF', 3); this.vogelG = new Gruppe(scene, vogel('greif'), F, 3, 'aF', 3);
    if (P.falter) {
      this.falter = new Gruppe(scene, falter(), flatterMat(false), P.falter, 'aF', 3);
      this.fl = Array.from({ length: P.falter }, (_, i) => ({ x: 1e6, y: 0, z: 0, a: hash(i) * 6.28, s: 0.034 + 0.02 * hash(i, 3), ph: hash(i, 5) * 9 }));
      const col = [[1, 0.75, 0.12], [0.95, 0.95, 0.9], [0.95, 0.32, 0.08], [0.25, 0.42, 0.95], [0.98, 0.9, 0.35]];
      this.fl.forEach((_, i) => this.falter.mesh.setColorAt(i, new THREE.Color().setRGB(...col[i % 5])));
    }
    this.kreis = Array.from({ length: P.greif }, (_, i) => ({ p: null, r: 26 + 14 * i, a: i * 2.4, w: (i ? -1 : 1) * 0.24, h: 26 + i * 16 }));
    this.schwarm = { p: null, a: 0 };
    this.aufs = []; this.aufT = 6;
    // Himmel: Ballone und Schirme als einzelne Netze; nachts glühen die Hüllen
    const stoff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), glut = [];
    this.himmel = [];
    for (let i = 0; i < P.ballon; i++) {
      const b = ballon(i), g = new THREE.Group();
      let m = stoff;
      if (M.nacht || M.id === 'abend') { m = stoff.clone(); m.emissive = new THREE.Color(1, 0.62, 0.3); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= diffuseColor.rgb;'); }; glut.push([m, i]); }
      g.add(new THREE.Mesh(b.huelle, m), new THREE.Mesh(b.korb, stoff)); scene.add(g);
      this.himmel.push({ g, art: 'ballon', i, dreh: hash(i, 8) * 6, m: m === stoff ? null : m });
    }
    for (let i = 0; i < P.schirm; i++) { const g = new THREE.Mesh(schirm(i), stoff); scene.add(g); this.himmel.push({ g, art: 'schirm', i, a: hash(i, 2) * 6.28, r: 45 + 25 * hash(i, 4), w: (i % 2 ? -1 : 1) * 0.16 }); }
    this.neu = true;
  }

  /** Fluggerät weit voraus ins Tal setzen; erst: beim Start auch schon näher. */
  _setze(h, cam, erst) {
    const r = Math.random, n = h.art === 'ballon' ? this.P.ballon : this.P.schirm, q = (h.i + r() * 0.6) / n;
    const vor = h.art === 'ballon' ? (erst ? 230 + q * 620 : 650 + r() * 300) : (erst ? 160 + q * 330 : 420 + r() * 160);
    const seit = (h.i % 2 ? 1 : -1) * (h.art === 'ballon' ? 45 + r() * 150 : 40 + r() * 70);
    // der Berg fällt vor dem Fahrer rund 16 Prozent ab: Höhe gegen die Blicklinie, nicht gegen den Boden
    h.p = new THREE.Vector3(cam.x + seit, cam.y + vor * (h.art === 'ballon' ? -0.05 + 0.15 * r() : -0.03 + 0.09 * r()), cam.z - vor);
  }

  _feld(path, k, s) {
    const T = this.terrain, seed = path.seed || path.line?.seed || 1, mitte = (k + 0.5) * FELD, p = path.at(mitte), end = path.fin ?? Infinity;
    if (mitte > end - 30 || mitte < 60) return { L: [] };
    const alm = path.id === 'kuhweide' || (T.zoneKindAt && T.zoneKindAt(p.z) === 'alm'), art = feldArt(k, seed, alm);
    if (!art) return { L: [] };
    const seite = hash(k, 7) < 0.5 ? -1 : 1, L = [], n = art === 'kuh' ? 3 + Math.floor(hash(k, 9) * 3) : 2 + Math.floor(hash(k, 9) * 2.6);
    const abst = art === 'kuh' ? 8 : 8 + hash(k, 11) * 5, quer = art === 'wild' && hash(k, 13) < 0.55;   // quer: springt weit vor dem Fahrer über den Trail
    for (let i = 0; i < n * 5 && L.length < n; i++) {
      const q = path.at(mitte + (hash(k, i + 20) - 0.5) * (art === 'kuh' ? 46 : 14)), u = seite * (q.width / 2 + abst + hash(k, i + 40) * (art === 'kuh' ? 12 : 6));
      const x = q.x + Math.cos(q.heading) * u, z = q.z + Math.sin(q.heading) * u;
      if (!platzFrei(T, x, z, art === 'kuh' ? 4.5 : 6)) continue;
      if (art === 'wild') { const a = path.at(mitte - 24); if (!sichtFrei(T, a.x, a.z, x, z)) continue; }
      if (L.some((o) => Math.hypot(o.x - x, o.z - z) < 2.6)) continue;
      L.push({ art, bulle: art === 'wild' && !L.length && hash(k, 3) < 0.55, x, z, y: T.height(x, z), ry: hash(k, i + 60) * 6.28, s: 0.92 + 0.16 * hash(k, i + 70), ph: hash(k, i + 80) * 20, lauf: 0, kopf: 1, flieh: 0, v: 0, ab: seite, h: q.heading, quer });
    }
    return { L, art, s: mitte };
  }
  /** Kühe sind Hindernisse. */
  colliders(z, cb, x) { for (const f of this.felder.values()) if (f.art === 'kuh') for (const o of f.L) if (Math.abs(o.z - z) < 3 && Math.abs(o.x - x) < 3) cb({ x: o.x, z: o.z, r: 0.55 * o.s, type: 'kuh', wer: 'eine Kuh', top: o.y + 1.5 }); }

  update(dt, camera, pos, path, ps, vel) {
    dt = Math.min(dt, 0.1); this.t += dt;
    const cam = camera.position, t = this.t;
    if (this.tiere && path) this._tiere(dt, path, ps, pos);
    this._voegel(dt, cam, pos, path, ps, vel);
    if (this.falter) this._falter(dt, cam);
    for (const h of this.himmel) {
      if (!h.p || h.p.z > cam.z + 260 || h.p.z < cam.z - 1300 || Math.abs(h.p.x - cam.x) > 700) this._setze(h, cam, this.neu);
      if (h.art === 'ballon') {
        h.p.x += dt * 0.7 * (h.i % 3 - 1); h.p.y += dt * 0.25 * Math.sin(t * 0.07 + h.i);
        h.g.position.set(h.p.x, h.p.y + Math.sin(t * 0.21 + h.i * 2) * 1.5, h.p.z); h.g.rotation.set(Math.sin(t * 0.4 + h.i) * 0.012, h.dreh + t * 0.03, 0);
        if (h.m) { const f = Math.sin(t * 0.9 + h.i * 2.3); h.m.emissiveIntensity = (M.nacht ? 0.5 : 0.12) * (0.35 + Math.max(0, f) ** 2 * (1.6 + 0.25 * Math.sin(t * 23 + h.i))); }
      } else {
        h.a += dt * h.w; const s = Math.sign(h.w);
        h.g.position.set(h.p.x + Math.cos(h.a) * h.r, h.p.y + Math.sin(t * 0.15 + h.i) * 5, h.p.z + Math.sin(h.a) * h.r);
        h.g.rotation.set(0, Math.atan2(-Math.sin(h.a) * s, Math.cos(h.a) * s), -s * (0.3 + 0.05 * Math.sin(t + h.i)), 'YXZ');
      }
    }
    this.neu = false;
  }

  _tiere(dt, path, s, pos) {
    const id = path.id || path.sFork || 0, k0 = Math.max(0, Math.floor((s - 60) / FELD)), k1 = Math.floor((s + this.sicht) / FELD);
    for (const [k, f] of this.felder) if ((f.id !== id || f.k < k0 || f.k > k1) && !f.L.some((o) => Math.hypot(o.x - pos.x, o.z - pos.z) < this.sicht * 0.8 && f.id !== id)) this.felder.delete(k);
    for (let k = k0; k <= k1; k++) { const key = `${id}:${k}`; if (!this.felder.has(key)) { const f = this._feld(path, k, s); f.id = id; f.k = k; this.felder.set(key, f); break; } }   // je Bild höchstens ein Feld
    const n = [0, 0], T = this.terrain, t = this.t; let kn = 0; this.kuhD = 1e9;
    for (const f of this.felder.values()) for (const o of f.L) {
      const dx = o.x - pos.x, dz = o.z - pos.z, d = Math.hypot(dx, dz);
      if (o.art === 'kuh') {
        this.kuhD = Math.min(this.kuhD, d);
        const soll = d < 14 ? -0.05 : Math.sin(t * 0.13 + o.ph) > -0.35 ? 1.02 + 0.05 * Math.sin(t * 2.1 + o.ph) : 0.1;
        o.kopf += (soll - o.kopf) * Math.min(1, dt * 1.4);
        this.kuh.set(kn++, o.x, o.y, o.z, 0, o.ry, 0, o.s, 0, 0, o.kopf, 0); continue;
      }
      // Wild: äst, hebt den Kopf, wenn jemand kommt, und flieht vom Trail weg
      if (!o.flieh && d < (o.quer ? 31 : 29) + 3 * Math.sin(o.ph)) { o.flieh = 1; const u = o.quer ? -o.ab : o.ab; o.ziel = Math.atan2(u * Math.cos(o.h) + 0.5 * Math.sin(o.h), u * Math.sin(o.h) - 0.5 * Math.cos(o.h)) + 0.2 * Math.sin(o.ph); }
      const soll = o.flieh ? 0.15 : d < 62 ? -0.05 : Math.sin(t * 0.17 + o.ph) > -0.2 ? 1.85 : 0;
      o.kopf += (soll - o.kopf) * Math.min(1, dt * (o.flieh ? 6 : 2));
      let y = o.y, rx = 0;
      if (o.flieh) {
        o.v = Math.min(11, o.v + dt * 14); o.lauf = Math.min(1, o.v / 8); o.ph += dt * (6 + o.v * 0.75);
        const da = Math.atan2(Math.sin(o.ziel - o.ry), Math.cos(o.ziel - o.ry)); o.ry += Math.max(-dt * 4, Math.min(dt * 4, da));
        const x = o.x + Math.sin(o.ry) * o.v * dt, z = o.z + Math.cos(o.ry) * o.v * dt, gy = T.height(x, z);
        if (!o.quer && T.trailDist && T.trailDist(x, z) < 5) o.ziel = Math.atan2(o.ab * Math.cos(o.h), o.ab * Math.sin(o.h));   // nicht über den Trail
        T.colliders(z, (c) => { const ex = x - c.x, ez = z - c.z; if (ex * ex + ez * ez < (c.r + 1.6) ** 2) o.ziel += dt * 4 * Math.sign(ex * Math.cos(o.ry) - ez * Math.sin(o.ry) || 1); }, x);
        const steig = (gy - o.y) / Math.max(0.01, o.v * dt); o.x = x; o.z = z; o.y += (gy - o.y) * Math.min(1, dt * 14);
        y = o.y + Math.max(0, Math.sin(o.ph + 0.6)) * 0.42 * o.lauf; rx = -Math.atan(Math.max(-0.7, Math.min(0.7, steig))) * 0.7 - Math.sin(o.ph + 1.4) * 0.16 * o.lauf;
        if (d > this.sicht || d > 95) { o.weg = true; continue; }
      }
      const g = o.bulle ? 0 : 1; this.wild[g].set(n[g]++, o.x, y, o.z, rx, o.ry, 0, o.s, o.ph, o.lauf, o.kopf, 0);
    }
    for (const f of this.felder.values()) if (f.L.some((o) => o.weg)) f.L = f.L.filter((o) => !o.weg);
    this.wild.forEach((g, i) => g.fertig(n[i])); this.kuh.fertig(kn);
  }

  _voegel(dt, cam, pos, path, s, vel) {
    const t = this.t; let n = 0;
    // Schwarm zieht in weiten Bögen über das Tal
    if (this.P.schwarm) {
      const S = this.schwarm;
      if (!S.p || S.p.distanceTo(cam) > 260) { S.a = Math.random() < 0.5 ? 0.9 : -0.9; S.p = new THREE.Vector3(cam.x - Math.sin(S.a) * 120, cam.y + 14 + Math.random() * 16, cam.z - 130); S.dreh = -S.a * 0.02; }
      S.a += dt * (S.dreh + 0.12 * Math.sin(t * 0.3)); const vx = Math.sin(S.a) * 11, vz = -Math.cos(S.a) * 11; S.p.x += vx * dt; S.p.z += vz * dt; S.p.y += dt * (Math.sin(t * 0.4) * 1.2 - 0.9);
      const ry = Math.atan2(vx, vz);
      for (let i = 0; i < this.P.schwarm; i++) {
        const a = hash(i, 1) * 6.28 + 0.25 * Math.sin(t * 0.5 + i), r = 2 + 7 * hash(i, 2), glied = Math.sin(t * 0.7 + i * 1.7);
        this.vogelK.set(n++, S.p.x + Math.cos(a) * r + Math.sin(t * 0.9 + i) * 0.8, S.p.y + (hash(i, 3) - 0.5) * 4 + Math.sin(t * 1.3 + i * 2) * 0.5, S.p.z + Math.sin(a) * r, -0.05, ry + 0.15 * Math.sin(t + i), 0.2 * glied, 0.34, t * 17 + i * 1.9, glied > 0.55 ? 0.12 : 0.75, 0.15);
      }
    }
    // Vögel im Gras fliegen auf, wenn der Fahrer kommt
    if (this.P.auf && path) {
      this.aufT -= dt;
      if (this.aufT < 0 && !this.aufs.length && vel && vel.length() > 3) {
        const q = path.at(Math.min(s + 15 + vel.length() * 0.9, (path.fin ?? 1e9) - 5)), se = Math.random() < 0.5 ? -1 : 1, u = se * (q.width / 2 + 2.5 + Math.random() * 3), x0 = q.x + Math.cos(q.heading) * u, z0 = q.z + Math.sin(q.heading) * u;
        this.aufT = 14 + Math.random() * 22;
        if (Number.isFinite(x0)) for (let i = 0; i < 3 + Math.random() * (this.P.auf - 3); i++) { const x = x0 + (Math.random() - 0.5) * 3, z = z0 + (Math.random() - 0.5) * 3, a = Math.atan2(se * Math.cos(q.heading), se * Math.sin(q.heading)) + (Math.random() - 0.5) * 1.1; this.aufs.push({ x, y: this.terrain.height(x, z) + 0.1, z, a, v: 5 + Math.random() * 3, t: -Math.random() * 0.35, ph: Math.random() * 6 }); }
      }
      for (const v of this.aufs) {
        v.t += dt; if (v.t < 0) continue;
        v.x += Math.sin(v.a) * v.v * dt; v.z += Math.cos(v.a) * v.v * dt; v.y += (3.6 - v.t * 0.55) * dt; v.a += dt * 0.35 * Math.sin(v.ph);
        this.vogelK.set(n++, v.x, v.y, v.z, -0.35, v.a, 0.15 * Math.sin(v.t * 3 + v.ph), 0.17, v.t * 42 + v.ph, 1.0, 0.1);
      }
      this.aufs = this.aufs.filter((v) => v.t < 6);
    }
    this.vogelK.fertig(n); n = 0;
    for (const k of this.kreis) {
      if (!k.p || Math.hypot(k.p.x - cam.x, k.p.z - cam.z) > 190) k.p = new THREE.Vector3(cam.x + (Math.random() - 0.5) * 70, cam.y + k.h * 0.55, cam.z - 120 - Math.random() * 45);
      k.a += dt * k.w; const s1 = Math.sign(k.w);
      this.vogelG.set(n++, k.p.x + Math.cos(k.a) * k.r, k.p.y + Math.sin(t * 0.2 + k.r) * 3, k.p.z + Math.sin(k.a) * k.r, 0, Math.atan2(-Math.sin(k.a) * s1, Math.cos(k.a) * s1), -s1 * 0.32, 1.15, t * 5.5 + k.r, Math.sin(t * 0.35 + k.r) > 0.72 ? 0.42 : 0.03, 0.13);
    }
    this.vogelG.fertig(n);
  }

  _falter(dt, cam) {
    const T = this.terrain, t = this.t, R = 17;
    let neu = 3;
    this.fl.forEach((f, i) => {
      const dx = f.x - cam.x, dz = f.z - cam.z;
      if (dx * dx + dz * dz > R * R * 1.5 && neu > 0) {
        neu--; const a = Math.random() * 6.283, r = R * (0.45 + 0.55 * Math.random()), x = cam.x + Math.cos(a) * r, z = cam.z + Math.sin(a) * r, sf = T.surface(x, z);
        if (!sf || sf.name !== 'Gras' || (T.palAt && T.palAt(z).meadow < 0.5)) { f.aus = true; return; }
        f.aus = false; f.x = x; f.z = z; f.g = T.height(x, z); f.y = f.g + 0.6;
      }
      if (f.aus || !f.g) { this.falter.set(i, 0, -999, 0, 0, 0, 0, 0.0001, 0, 0, 0); return; }
      f.a += dt * (Math.sin(t * 1.7 + f.ph) * 2.4 + Math.sin(t * 0.6 + f.ph * 2) * 1.2); f.x += Math.sin(f.a) * dt * 1.3; f.z += Math.cos(f.a) * dt * 1.3;
      if (((i + Math.floor(t * 8)) & 7) === 0) f.g = T.height(f.x, f.z);
      f.y += (f.g + 0.75 + 0.35 * Math.sin(t * 0.8 + f.ph) - f.y) * Math.min(1, dt * 2);
      this.falter.set(i, f.x, f.y + Math.abs(Math.sin(t * 9 + f.ph)) * 0.07, f.z, -0.25, f.a, 0, f.s * 1.25, t * 30 + f.ph * 5, 0.85, 0.35);
    });
    this.falter.fertig(this.fl.length);
  }
}

/** Freie Sicht vom Trail (ax, az) zum Tier: kein Stamm nahe der Linie. */
export function sichtFrei(T, ax, az, x, z) {
  const n = Math.ceil(Math.hypot(x - ax, z - az) / 3); let ok = true;
  for (let i = 1; i < n && ok; i++) { const px = ax + (x - ax) * i / n, pz = az + (z - az) * i / n; T.colliders(pz, (c) => { if (Math.hypot(c.x - px, c.z - pz) < c.r + 1.5) ok = false; }, px); }
  return ok;
}
/** Steht hier nichts und ist es weit genug vom Trail (dist in m)? */
export function platzFrei(T, x, z, dist) {
  if (T.trailDist && T.trailDist(x, z) < dist) return false;
  const y = T.height(x, z); if (!Number.isFinite(y)) return false;
  if (Math.abs(T.height(x + 1.2, z) - T.height(x - 1.2, z)) > 1.3 || Math.abs(T.height(x, z + 1.2) - T.height(x, z - 1.2)) > 1.5) return false;
  const s = T.surface(x, z); if (s && s.name !== 'Gras') return false;
  let ok = true; T.colliders(z, (c) => { if (Math.hypot(c.x - x, c.z - z) < c.r + 1.4) ok = false; }, x);
  return ok;
}
