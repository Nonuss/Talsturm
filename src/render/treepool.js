// Bäume der ganzen geladenen Welt in wenigen gemeinsamen Netzen (v27): je Modell und Feinheitsstufe eines, statt je
// Trailstück. Gezeichnet wird nur, was im Blickfeld steht (mit Rand, neu verteilt nach 3 m oder 2,5 Grad). Nah die feine
// Fassung, weiter weg gröbere (DIST). Schatten: die nahen Bäume rundum werfen ihren eigenen, die mittleren über eine
// grobe Form, die nur in den Schattendurchgang geht.
import * as THREE from 'three';

/** Grenzen der Stufen in m: bis zur ersten Zahl nah, dann mittel, zuletzt fern. */
export const DIST = { ultra: [70, 190, 380], high: [45, 130, 280], mid: [32, 95, 220], low: [22, 60, 170], minimal: [14, 40, 130] };
const SHADOW_PAD = 12, MOVE = 3, TURN = Math.cos((2.5 * Math.PI) / 180);

/** Stufe eines Baums nach dem Abstand (0 nah, 1 mittel, 2 fern, 3 ganz fern); reine Funktion für Tests. */
export function treeLevel(d, D) { return d < D[0] ? 0 : d < D[1] ? 1 : d < D[2] ? 2 : 3; }

class Layer {
  /** Ein Instanz-Netz; count für das Bild und für den Schatten getrennt (Bild zuerst in der Liste). */
  constructor(scene, geo, mat, depth, cast) {
    Object.assign(this, { scene, geo, mat, depth, cast, cap: 0, main: 0, shadow: 0, mesh: null });
  }
  reserve(n) {
    if (n <= this.cap) return;
    this.cap = Math.max(32, Math.ceil(n * 1.4));
    this.free();
    const m = new THREE.InstancedMesh(this.geo, this.mat, this.cap);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 3), 3);
    m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    if (this.depth) m.customDepthMaterial = this.depth;
    m.castShadow = this.cast; m.receiveShadow = true; m.frustumCulled = false; m.userData.tree = true;
    m.onBeforeRender = () => { m.count = this.main; };
    m.onBeforeShadow = () => { m.count = this.shadow; };
    this.mesh = m;
    this.scene.add(m);
  }
  put(i, src, k, col) {
    this.mesh.instanceMatrix.array.set(src.subarray(k * 16, k * 16 + 16), i * 16);
    this.mesh.instanceColor.array.set(col.subarray(k * 3, k * 3 + 3), i * 3);
  }
  done(main, shadow) {
    this.main = main; this.shadow = shadow;
    if (!this.mesh) return;
    const n = Math.max(main, shadow), M = this.mesh.instanceMatrix, C = this.mesh.instanceColor;
    this.mesh.visible = n > 0; this.mesh.count = main;
    M.clearUpdateRanges(); C.clearUpdateRanges();
    if (n) { M.addUpdateRange(0, n * 16); C.addUpdateRange(0, n * 3); M.needsUpdate = C.needsUpdate = true; }
  }
  free() { if (this.mesh) { this.scene.remove(this.mesh); this.mesh.dispose(); this.mesh = null; } }
}

export class TreePool {
  /** levels(name) liefert { near, mid, far, last, height }, je Stufe eine Liste { geo, mat, depth }. */
  constructor(scene, q, mat, levels) {
    this.scene = scene; this.q = q; this.mat = mat; this.levels = levels;
    this.D = DIST[q.tier] || DIST.high;
    this.sets = new Set(); this.types = new Map(); this.dirty = false;
    this.pos = new THREE.Vector3(1e9, 0, 0); this.dir = new THREE.Vector3(); this.fov = 0;
    this._f = new THREE.Frustum(); this._m = new THREE.Matrix4(); this._d = new THREE.Vector3(); this._s = new THREE.Sphere();
    this._o = new THREE.Object3D();
  }

  /** Bäume eines Trailstücks aufnehmen; Rückgabe zum späteren Entfernen. */
  add(list, tintOf) {
    const by = new Map(), o = this._o, c = [0, 0, 0];
    for (const t of list) { if (!by.has(t.m)) by.set(t.m, []); by.get(t.m).push(t); }
    const set = [];
    for (const [name, L] of by) {
      const mats = new Float32Array(L.length * 16), cols = new Float32Array(L.length * 3), sc = new Float32Array(L.length);
      L.forEach((t, i) => {
        o.position.set(t.x, t.y, t.z); o.rotation.set(0, t.rot, 0); o.scale.setScalar(t.scale); o.updateMatrix();
        o.matrix.toArray(mats, i * 16); tintOf(t, c); cols.set(c, i * 3); sc[i] = t.scale;
      });
      set.push({ name, n: L.length, mats, cols, sc });
      if (!this.types.has(name)) this.types.set(name, this._type(name));
    }
    this.sets.add(set);
    this.dirty = true;
    return set;
  }

  remove(set) { if (this.sets.delete(set)) this.dirty = true; }

  _type(name) {
    const { near, mid, far, last, height } = this.levels(name), S = this.scene, cast = this.q.shadow > 0;
    const mk = (l, sh) => (l || []).map((p) => new Layer(S, p.geo, p.mat || this.mat, p.depth, sh));
    return { lv: [mk(near, cast), mk(mid || far, false), mk(far, false), mk(last || far, false)], sh: cast ? mk(far, true) : [], height, n: [0, 0, 0, 0], hid: 0, shN: 0, total: 0 };
  }

  /** Neu verteilen, wenn sich Ort, Blick oder Bestand geändert haben. */
  update(camera) {
    this.camera = camera = camera || this.camera;
    if (!camera) return;
    const p = camera.position, d = camera.getWorldDirection(this._d);
    if (!this.dirty && p.distanceToSquared(this.pos) < MOVE * MOVE && d.dot(this.dir) > TURN && Math.abs(camera.fov - this.fov) < 2) return;
    this.dirty = false; this.pos.copy(p); this.dir.copy(d); this.fov = camera.fov;
    this._f.setFromProjectionMatrix(this._m.multiplyMatrices(camera.projectionMatrix, this._m.copy(camera.matrixWorld).invert()));
    const D = this.D, sR = this.q.shadow > 0 ? this.q.shadowArea + SHADOW_PAD : 0, pl = this._f.planes, sets = [...this.sets].flat();
    for (const T of this.types.values()) { T.total = 0; T.n.fill(0); T.shN = 0; T.hid = 0; T.wait = T.wait || []; T.wait.length = 0; }
    for (const s of sets) this.types.get(s.name).total += s.n;
    for (const s of sets) {
      const T = this.types.get(s.name), M = s.mats;
      for (let i = 0; i < s.n; i++) {
        const k = i * 16, x = M[k + 12], y = M[k + 13], z = M[k + 14], dx = x - p.x, dz = z - p.z, dist = Math.sqrt(dx * dx + dz * dz);
        const h = T.height * s.sc[i] * 0.5, r = h * 1.15 + 3.5 + dist * 0.07;
        let vis = true;
        for (let j = 0; j < 4 && vis; j++) { const n = pl[j].normal; if (n.x * x + n.y * (y + h) + n.z * z + pl[j].constant < -r) vis = false; }
        const l = treeLevel(dist, D);
        if (vis) { for (const L of T.lv[l]) { if (T.n[l] >= L.cap) this._grow(L, T.n[l], T.total); L.put(T.n[l], M, i, s.cols); } T.n[l]++; }
        else if (l === 0 && sR) T.wait.push(s, i);
        if (l > 0 && dist < sR) { for (const L of T.sh) { if (T.shN >= L.cap) this._grow(L, T.shN, T.total); L.put(T.shN, M, i, s.cols); } T.shN++; }
      }
    }
    for (const T of this.types.values()) {
      // nahe Bäume hinter der Kamera: nur für den Schatten, hinten angehängt
      const vis0 = T.n[0];
      let n = vis0;
      for (let j = 0; j < T.wait.length; j += 2) { for (const L of T.lv[0]) { if (n >= L.cap) this._grow(L, n, T.total); L.put(n, T.wait[j].mats, T.wait[j + 1], T.wait[j].cols); } n++; }
      T.lv.forEach((ls, l) => { for (const L of ls) L.done(T.n[l], l === 0 ? n : 0); });
      for (const L of T.sh) L.done(0, T.shN);
    }
  }

  /** Netz vergrößern und schon eingetragene Bäume mitnehmen. */
  _grow(L, used, total) {
    const old = L.mesh;
    const a = old && old.instanceMatrix.array, c = old && old.instanceColor.array;
    L.reserve(Math.min(total, Math.max(used + 1, L.cap * 2)));
    if (a) { L.mesh.instanceMatrix.array.set(a.subarray(0, used * 16)); L.mesh.instanceColor.array.set(c.subarray(0, used * 3)); }
  }

  /** Alles verwerfen (andere Modelle oder Materialien). */
  clear() {
    for (const T of this.types.values()) for (const ls of [...T.lv, T.sh]) for (const L of ls) L.free();
    this.types.clear(); this.sets.clear(); this.dirty = true;
  }
}
