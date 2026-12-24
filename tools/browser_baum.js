// Prüfhilfe für den Browser (nur Entwicklung): Fichten aller Feinheitsstufen nebeneinander vor hellem Himmel.
import * as THREE from 'three';
import { floraModels, nadelTextur, leafMaterial } from '../src/render/ultraflora.js';
import { ultraTrees } from '../src/render/ultratrees.js';
import { SUN_DIR } from '../src/render/sky.js';
export function baeume(G, { ort = [0, 5.2, 24], ziel = [0, 5.2, 0], fov = 45 } = {}) {
  const S = new THREE.Scene(), F = floraModels(false), L = leafMaterial(nadelTextur(), SUN_DIR, undefined, true), T = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  S.background = new THREE.Color(0x9fb8d0); S.add(new THREE.HemisphereLight(0xbfd4ff, 0x5a5a3a, 1.6));
  const sun = new THREE.DirectionalLight(0xffe2b8, 3); sun.position.set(8, 9, 12); S.add(sun);
  ['TreeA', 'TreeB', 'TreeC'].forEach((n, i) => { const x = i * 6.5 - 13; S.add(...[new THREE.Mesh(F[n].trunk, T), new THREE.Mesh(F[n].leaf, L.mat)].map((m) => { m.position.x = x; return m; })); });
  [new THREE.Mesh(F.TreeA.fern.trunk, T), new THREE.Mesh(F.TreeA.fern.leaf, L.mat)].forEach((m) => { m.position.x = 6.5; S.add(m); });
  const far = new THREE.Mesh(ultraTrees(G.world.models || G.world.forest.models, 2)[0], T); far.position.x = 12.5; S.add(far);
  const c = new THREE.PerspectiveCamera(fov, 1280 / 720, 0.1, 200); c.position.set(...ort); c.lookAt(...ziel);
  G.renderer.render(S, c);
  return [F.TreeA.leaf.index.count / 3, F.TreeA.fern.leaf.index.count / 3];
}
