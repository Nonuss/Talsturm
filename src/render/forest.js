// Wald, Steine und Pflanzen als Instanzen je Trailstück (Liste aus terrain/scatter.js).
// Ultra: Fichten in drei Feinheitsstufen nach Abstand zur Kamera (LOD_R1, LOD_R2 wie Gipfelsturm), neu verteilt nach 5 m.
// Pflanzen nur bis q.plants Meter sichtbar. Ohne Modelle: Kegel für Bäume, Kästen für Steine, keine Pflanzen.
import * as THREE from 'three';
import { ultraTrees } from './ultratrees.js';
import { classify, ultraForest } from './ultra.js';
import { leafMaterial } from './ultraflora.js';

export const LOD_R1 = 110, LOD_R2 = 380;
const FIRS = ['TreeA', 'TreeB', 'TreeC'], ONE = [1, 1, 1];

export class Forest {
  constructor(models, q) {
    this.models = models; this.q = q;
    this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
    this.lods = []; this.plants = new Set(); this.lodPos = new THREE.Vector3(1e9, 0, 0);
    this._o = new THREE.Object3D(); this._c = new THREE.Color();
    // Ersatzformen
    this.mCrown = new THREE.MeshLambertMaterial({ color: 0x2f4a30 });
    this.mTrunk = new THREE.MeshLambertMaterial({ color: 0x5b4636 });
    this.mRock = new THREE.MeshLambertMaterial({ color: 0x8a877f });
    this.gCrown = new THREE.ConeGeometry(1, 1, 7).translate(0, 0.5, 0);
    this.gTrunk = new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0);
    this.gRock = new THREE.DodecahedronGeometry(1, 0);
  }

  /** Ultra: Fotomaterialien und Gegenlicht im Laub (ultra.js) */
  setUltra(u, sunDir) {
    this.ultra = u; ultraForest(this.mat, u, sunDir);
    if (u.flora) this.leaf = { nadel: leafMaterial(u.flora.tex.nadel, sunDir), laub: leafMaterial(u.flora.tex.laub, sunDir) };
  }

  /** Gruppe mit allen Instanzen eines Trailstücks. */
  build({ trees, rocks, plants }) {
    const grp = new THREE.Group();
    if (!this.models) { this._fallback(grp, trees, rocks); return grp; }
    const by = new Map();
    for (const it of [...trees, ...rocks, ...plants]) {
      if (!this.models[it.m]) continue;
      if (!by.has(it.m)) by.set(it.m, []);
      by.get(it.m).push(it);
    }
    for (const [name, list] of by) {
      if (this.ultra) classify(name, this.models[name]);
      const im = this._instances(this.models[name], list, /^(Tree|Beech)/.test(name));
      const plant = /^(GrassTuft|GrassTuftF|Fern|Stump|Shrub)$/.test(name);
      im.castShadow = !/^(GrassTuft|GrassTuftF|Fern)$/.test(name);
      grp.add(im);
      if (plant) { im.userData.plant = true; this.plants.add(im); im.addEventListener('dispose', () => this.plants.delete(im)); }
      const v = FIRS.indexOf(name);
      if (this.q.ultra && (v >= 0 || (this.leaf && /^Beech/.test(name)))) this._attachLod(im, v, name);
    }
    return grp;
  }

  _instances(geo, list, tint) {
    const im = new THREE.InstancedMesh(geo, this.mat, list.length), o = this._o, c = this._c;
    list.forEach((t, i) => {
      o.position.set(t.x, t.y, t.z); o.rotation.set(0, t.rot, 0); o.scale.setScalar(t.scale); o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
      const k = tint ? 0.82 + 0.3 * (((t.x * 0.37 + t.z * 0.71) % 1 + 1) % 1) : 1;
      const w = t.tint || ONE;   // Tönung der Welt (biome.js)
      im.setColorAt(i, c.setRGB(k * 0.98 * w[0], k * w[1], k * 1.02 * w[2]));
    });
    im.receiveShadow = true;
    im.computeBoundingSphere();
    return im;
  }

  _fallback(grp, trees, rocks) {
    const o = this._o;
    if (trees.length) {
      const cr = new THREE.InstancedMesh(this.gCrown, this.mCrown, trees.length), tr = new THREE.InstancedMesh(this.gTrunk, this.mTrunk, trees.length);
      trees.forEach((t, i) => {
        const h = t.scale * 12;
        o.rotation.set(0, 0, 0);
        o.position.set(t.x, t.y + h * 0.15, t.z); o.scale.set(h * 0.18, h * 0.85, h * 0.18); o.updateMatrix(); cr.setMatrixAt(i, o.matrix);
        o.position.set(t.x, t.y, t.z); o.scale.set(0.25, h * 0.2, 0.25); o.updateMatrix(); tr.setMatrixAt(i, o.matrix);
      });
      cr.castShadow = tr.castShadow = true;
      grp.add(cr, tr);
    }
    if (rocks.length) {
      const rk = new THREE.InstancedMesh(this.gRock, this.mRock, rocks.length);
      rocks.forEach((t, i) => { o.position.set(t.x, t.y, t.z); o.rotation.set(0, t.rot, 0); o.scale.set(t.scale, t.scale * 0.6, t.scale); o.updateMatrix(); rk.setMatrixAt(i, o.matrix); });
      rk.castShadow = true;
      grp.add(rk);
    }
  }

  // Ultra: weitere Instanz-Netze je Baumgruppe, die vorhandene trägt die grobe Fassung. Mit Fotokarten (ultraflora.js):
  // nah Kartenbaum (Stamm und Karten), mittel die feine Fichte aus ultratrees.js (Buchen: direkt grob)
  _attachLod(im, v, name) {
    const n = im.count, mk = (geo, mat, depth) => {
      if (this.ultra) classify('Tree', geo);
      const m = new THREE.InstancedMesh(geo, mat, n);
      m.count = 0; m.castShadow = true; m.receiveShadow = true;
      if (depth) m.customDepthMaterial = depth;
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
      im.parent.add(m);
      return m;
    };
    const fl = this.leaf && this.ultra.flora.models[name], lv = [];
    if (fl) { const L = /^Beech/.test(name) ? this.leaf.laub : this.leaf.nadel; lv.push([mk(fl.trunk, this.mat), mk(fl.leaf, L.mat, L.depth)]); }
    else lv.push([mk(ultraTrees(this.models, 0)[v], this.mat)]);
    if (v >= 0) lv.push([mk(ultraTrees(this.models, 1)[v], this.mat)]);
    lv.push([im]);
    const e = { lv, n, mats: im.instanceMatrix.array.slice(0, n * 16), cols: im.instanceColor.array.slice(0, n * 3), sphere: im.boundingSphere.clone(), allFar: false, dead: false };
    if (v >= 0) im.geometry = ultraTrees(this.models, 2)[v];
    if (this.ultra) classify('Tree', im.geometry);
    im.addEventListener('dispose', () => { e.dead = true; for (const l of lv.slice(0, -1)) for (const m of l) m.dispose(); });
    this.lods.push(e);
    this.lodDirty = true;
  }

  update(camPos) {
    for (const im of this.plants) im.visible = im.boundingSphere.center.distanceTo(camPos) - im.boundingSphere.radius < this.q.plants;
    if (!this.lods.length || (!this.lodDirty && camPos.distanceToSquared(this.lodPos) < 25)) return;
    this.lodPos.copy(camPos); this.lodDirty = false;
    this.lods = this.lods.filter((e) => !e.dead);
    const R1 = LOD_R1 * LOD_R1, R2 = LOD_R2 * LOD_R2, cx = camPos.x, cz = camPos.z, cnt = [0, 0, 0];
    for (const e of this.lods) {
      const c = e.sphere.center, far = Math.hypot(c.x - cx, c.z - cz) - e.sphere.radius > LOD_R2;
      if (far && e.allFar) continue;
      const { n, mats, cols, lv } = e, last = lv.length - 1;
      cnt[0] = cnt[1] = cnt[2] = 0;
      for (let i = 0; i < n; i++) {
        const k = i * 16, dx = mats[k + 12] - cx, dz = mats[k + 14] - cz, d2 = dx * dx + dz * dz;
        const l = far ? last : d2 < R1 ? 0 : d2 < R2 && last === 2 ? 1 : last, j = cnt[l]++;
        for (const m of lv[l]) { m.instanceMatrix.array.set(mats.subarray(k, k + 16), j * 16); m.instanceColor.array.set(cols.subarray(i * 3, i * 3 + 3), j * 3); }
      }
      for (let l = 0; l <= last; l++) for (const m of lv[l]) {
        m.count = cnt[l]; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
        m.boundingSphere = e.sphere;
      }
      e.allFar = cnt[last] === n;
    }
  }

  dispose() {
    for (const x of [this.mat, this.mCrown, this.mTrunk, this.mRock, this.gCrown, this.gTrunk, this.gRock]) x.dispose();
  }
}
