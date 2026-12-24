// Prüfhilfe für den Browser (nur Entwicklung): alle Tiere und Fluggeräte als Bild.
import * as THREE from 'three';
import { vierbeiner, tierMat, vogel, falter, flatterMat, ballon, schirm } from '../src/render/tiere.js';
export function tiere(G, was = 'vier', dreh = 0.9) {
  const S = new THREE.Scene(); S.background = new THREE.Color(0x9fb8d0); S.add(new THREE.HemisphereLight(0xbfd4ff, 0x6a6a4a, 1.6));
  const sun = new THREE.DirectionalLight(0xffe2b8, 3); sun.position.set(8, 9, 12); S.add(sun);
  const inst = (g, m, at, o) => { const h = g.clone(), I = new THREE.InstancedMesh(h, m, 1); for (const [k, v] of Object.entries(at)) h.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(v), v.length)); const p = new THREE.Object3D(); p.position.set(...o.p); p.rotation.set(0, o.r ?? dreh, 0); p.scale.setScalar(o.s || 1); p.updateMatrix(); I.setMatrixAt(0, p.matrix); S.add(I); };
  const c = new THREE.PerspectiveCamera(32, 1280 / 720, 0.1, 400), T = tierMat().m;
  if (was === 'vier') { inst(vierbeiner('hirsch'), T, { aS: [0, 0, 0, 0] }, { p: [-3.6, 0, 0] }); inst(vierbeiner('hirschkuh'), T, { aS: [0, 0, 1.9, 0] }, { p: [-1.4, 0, 0] }); inst(vierbeiner('hirsch'), T, { aS: [1, 1, 0.2, 0] }, { p: [0.8, 0, 0], r: 1.6 }); inst(vierbeiner('kuh'), T, { aS: [0, 0, 0, 0] }, { p: [3.6, 0, 0] }); inst(vierbeiner('kuh'), T, { aS: [0, 0, 1.0, 0] }, { p: [1.5, 0, -4], r: 2.2 }); c.position.set(0, 1.7, 11); c.lookAt(0, 1, 0); }
  if (was === 'luft') { inst(vogel('greif'), flatterMat(true), { aF: [0.5, 0.35, 0.12] }, { p: [-3, 1, 0], r: 0.4 }); inst(vogel('klein'), flatterMat(true), { aF: [1.6, 0.8, 0] }, { p: [0, 1, 0], r: 0.4 }); inst(falter(), flatterMat(false), { aF: [1, 0.3, 0.4] }, { p: [3, 1, 0], r: 0.4 }); c.position.set(0, 4, 8); c.lookAt(0, 1, 0); }
  if (was === 'himmel') { const L = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }); for (let k = 0; k < 4; k++) { const b = ballon(k); for (const g of [b.huelle, b.korb]) { const m = new THREE.Mesh(g, L); m.position.set(k * 19 - 38, 0, 0); S.add(m); } } for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(schirm(k), L); m.position.set(34, k * 12, 0); m.rotation.y = 0.5; S.add(m); } c.position.set(0, 10, 88); c.lookAt(0, 10, 0); }
  c.updateMatrixWorld(); G.renderer.render(S, c); G.renderer.render(S, c);
}
