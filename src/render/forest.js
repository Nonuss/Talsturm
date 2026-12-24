// Wald, Steine und Pflanzen als Instanzen je Trailstück (Liste aus terrain/scatter.js).
// Bäume liegen für die ganze Welt gemeinsam in treepool.js (Feinheitsstufen nach Abstand, nur das Blickfeld).
// Pflanzen nur bis q.plants Meter sichtbar. Ohne Modelle: Kegel für Bäume, Kästen für Steine, keine Pflanzen.
import * as THREE from 'three';
import { ultraTrees } from './ultratrees.js';
import { classify, ultraForest } from './ultra.js';
import { leafMaterial, laubTextur, nadelTextur, floraModels } from './ultraflora.js';
import { laubbaum } from './laubbaum.js';
import { SUN_DIR } from './sky.js';
import { TreePool } from './treepool.js';
import { beschneien } from './schnee.js';
import { M } from '../game/mood.js';

const FIRS = ['TreeA', 'TreeB', 'TreeC'], LAUB = { BeechA: 51, BeechB: 67 }, ONE = [1, 1, 1];
// Helligkeit je Baum verschieden, dazu Tönung der Welt (biome.js)
function treeTint(t, out) {
  const k = 0.82 + 0.3 * (((t.x * 0.37 + t.z * 0.71) % 1 + 1) % 1), w = t.tint || ONE;
  out[0] = k * 0.98 * w[0]; out[1] = k * w[1]; out[2] = k * 1.02 * w[2];
}

/** Winter: Schnee auf den Zweigen; Buchen behalten wie in echt ihr braunes, trockenes Laub. */
function winterlaub(L, laub = false) {
  if (M.schnee) { beschneien(L.mat, laub ? 0.7 : 0.94, laub ? 0.35 : -0.55, 2.2, 'BLATT'); if (laub) L.mat.color.setRGB(2.1, 0.72, 0.5); }
  return L;
}

/** Der dunkle Kern der Fichten (erkennbar an seiner Farbe) löst sich vor der Kamera auf wie die Zweige; Stämme bleiben. */
function kernNah(mat) {
  const vor = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, r) => {
    vor?.call(mat, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
{ float nd = length(vViewPosition); if (nd < 3.5 && vColor.g < 0.08 && vColor.g > 1.7 * vColor.r && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > smoothstep(1.2, 3.5, nd)) discard; }`);
  };
  mat.customProgramCacheKey = () => key + 'kern';
  return mat;
}

export class Forest {
  constructor(models, q, scene) {
    this.models = models; this.q = q; this.scene = scene;
    this.mat = kernNah(beschneien(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }), 0.96, 0.25, 2.4));
    this.plants = new Set();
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
    this.ultra = u; ultraForest(this.mat, u, sunDir); kernNah(this.mat);
    if (u.flora) this.leaf = { nadel: winterlaub(leafMaterial(u.flora.tex.nadel, sunDir, undefined, true)), laub: winterlaub(leafMaterial(u.flora.tex.laub, sunDir, undefined, true), true) };
  }

  /** Gruppe mit allen Instanzen eines Trailstücks. */
  build({ trees, rocks, plants }) {
    const grp = new THREE.Group();
    if (!this.models) { this._fallback(grp, trees, rocks); return grp; }
    const by = new Map();
    this.pool ||= new TreePool(this.scene, this.q, this.mat, (n) => this._levels(n));
    grp.userData.trees = this.pool.add(trees.filter((t) => this.models[t.m]), treeTint);
    for (const it of [...rocks, ...plants]) {
      if (M.schnee && /^(Fern|GrassTuft)/.test(it.m)) continue;   // liegt unter dem Schnee
      if (!this.models[it.m]) continue;
      if (!by.has(it.m)) by.set(it.m, []);
      by.get(it.m).push(it);
    }
    for (const [name, list] of by) {
      if (this.ultra) classify(name, this.models[name]);
      const im = this._instances(this.models[name], list);
      const plant = /^(GrassTuft|GrassTuftF|Fern|Stump|Shrub)$/.test(name);
      im.castShadow = !/^(GrassTuft|GrassTuftF|Fern)$/.test(name);
      grp.add(im);
      if (plant) { im.userData.plant = true; this.plants.add(im); im.addEventListener('dispose', () => this.plants.delete(im)); }
    }
    return grp;
  }

  _instances(geo, list) {
    const im = new THREE.InstancedMesh(geo, this.mat, list.length), o = this._o, c = this._c;
    list.forEach((t, i) => {
      o.position.set(t.x, t.y, t.z); o.rotation.set(0, t.rot, 0); o.scale.setScalar(t.scale); o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
      const w = t.tint || ONE;   // Tönung der Welt (biome.js)
      im.setColorAt(i, c.setRGB(0.98 * w[0], w[1], 1.02 * w[2]));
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

  update(camPos, camera = null) {
    for (const im of this.plants) im.visible = im.boundingSphere.center.distanceTo(camPos) - im.boundingSphere.radius < this.q.plants;
    if (this.pool) this.pool.update(camera);
  }

  // Stufen je Baumart: Fichten nah und mittel aus Zweigkarten (ultraflora.js), auf Ultra mit Nadelfoto, sonst mit gezeichneten Zweigen.
  // Fern überall die grobe Fichte mit rund 480, ganz fern mit rund 70 Dreiecken. Laubbäume auf jeder Stufe aus Ästen und Blattkarten (laubbaum.js).
  _levels(name) {
    const v = FIRS.indexOf(name), base = this.models[name], cls = (g) => { if (this.ultra) classify('Tree', g); return { geo: g }; };
    base.computeBoundingBox();
    if (LAUB[name]) {
      const B = this.leaf?.laub || (this.laub ||= winterlaub(leafMaterial(laubTextur(), SUN_DIR, undefined, true), true));
      const teil = (fern) => { const g = laubbaum(name, LAUB[name], fern); return [cls(g.trunk), { geo: g.leaf, mat: B.mat, depth: B.depth }]; };
      return { near: teil(false), far: teil(true), height: base.boundingBox.max.y };
    }
    const height = base.boundingBox.max.y;
    if (v < 0) return { near: [cls(base)], far: [cls(base)], height };
    const fl = (this.leaf ? this.ultra.flora.models : (this.fichten ||= floraModels(false)))[name], L = this.leaf?.nadel || (this.nadel ||= winterlaub(leafMaterial(nadelTextur(), SUN_DIR, undefined, true)));
    const teil = (f) => [cls(f.trunk), { geo: f.leaf, mat: L.mat, depth: L.depth }];
    return { near: teil(fl), mid: teil(fl.fern), far: [cls(ultraTrees(this.models, 2)[v])], last: [cls(ultraTrees(this.models, 3)[v])], height };
  }

  /** Bäume eines verworfenen Stücks entfernen */
  drop(set) { this.pool?.remove(set); }
  /** Vor dem Neubau mit anderen Modellen oder Materialien */
  reset() { this.pool?.clear(); }

  dispose() {
    this.reset();
    for (const x of [this.mat, this.mCrown, this.mTrunk, this.mRock, this.gCrown, this.gTrunk, this.gRock]) x.dispose();
  }
}
