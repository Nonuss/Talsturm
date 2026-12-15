// Hochpfad (trail/skyway.js) als Holzbau: Bretter quer, zwei Längsträger, hohe Stützen mit Kreuzstreben und ein Geländer
// bis zum Kicker. Alles als Instanzen aus einem Würfel, je Gelände-Stück nur der Teil darin.
import * as THREE from 'three';
import { skyY } from '../trail/skyway.js';

const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
const A = new THREE.Vector3(), B = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4();

/** Balken von a nach b mit Querschnitt w mal t (t zeigt nach oben). */
function beam(out, a, b, w, t) {
  const len = a.distanceTo(b);
  if (len < 1e-3) return;
  M.lookAt(a, b, Math.abs(b.y - a.y) > 0.98 * len ? v.set(1, 0, 0) : UP);
  q.setFromRotationMatrix(M);
  m.compose(v.copy(a).add(b).multiplyScalar(0.5), q, sc.set(w, t, len));
  out.push(m.clone());
}

/** Punkt auf dem Steg: Strecke s, seitlich u, dy über der Stegoberfläche. */
function at(line, f, s, u, dy, out) {
  const p = line.at(s);
  return out.set(p.x + Math.cos(p.heading) * u, skyY(f, s) + dy, p.z + Math.sin(p.heading) * u);
}

export function buildSkyDeck(g, line, terrain, f, s0, s1, gBox, mPlank, mWood) {
  const a = Math.max(s0, f.s0), b = Math.min(s1, f.sLip);
  if (a >= b) return;
  const P = f.p, hw = P.wd / 2, kick = P.sk[4][0], planks = [], wood = [];
  const rise = (s) => skyY(f, s) - line.at(s).y;
  for (let s = Math.ceil(a * 2) / 2; s < b; s += 0.5) {
    const s2 = Math.min(s + 0.5, f.sLip);
    if (rise(s) < 0.02) continue;
    // Brett quer (Längsachse des Würfels in Fahrtrichtung, Breite quer)
    at(line, f, s, 0, -0.04, A); at(line, f, s2, 0, -0.04, B);
    beam(planks, A, B, P.wd, 0.08);
    // Längsträger unter den Rändern
    for (const u of [-hw + 0.15, hw - 0.15]) { at(line, f, s, u, -0.19, A); at(line, f, s2, u, -0.19, B); beam(wood, A, B, 0.12, 0.22); }
    // Geländer bis zum Kicker
    if (s < kick && rise(s) > 1) for (const u of [-hw + 0.04, hw - 0.04]) { at(line, f, s, u, 1.0, A); at(line, f, s2, u, 1.0, B); beam(wood, A, B, 0.06, 0.07); }
  }
  // Stützen alle 2,5 m (auf festen Stellen, damit benachbarte Stücke dieselben setzen), Kreuzstreben alle 5 m
  for (let s = Math.ceil((a - f.s0) / 2.5) * 2.5 + f.s0; s < b; s += 2.5) {
    const r = rise(s);
    if (r < 0.3) continue;
    const ends = [];
    for (const u of [-hw + 0.15, hw - 0.15]) {
      at(line, f, s, u, -0.3, A);
      const yb = terrain.height(A.x, A.z) - 0.2;
      B.set(A.x, yb, A.z);
      beam(wood, B, A, 0.2, 0.2);
      ends.push([A.clone(), B.clone()]);
      if (s < kick && r > 1) { at(line, f, s, u * (hw - 0.04) / (hw - 0.15), 0, A); at(line, f, s, u * (hw - 0.04) / (hw - 0.15), 1.05, B); beam(wood, A, B, 0.08, 0.08); }
    }
    const k = Math.round((s - f.s0) / 2.5);
    if (r > 2.2 && k % 2 === 0) {
      const [[t0, b0], [t1, b1]] = ends, low = (p, t) => p.clone().lerp(t, 0.15);
      beam(wood, low(b0, t0), t1.clone().add(v.set(0, -0.3, 0)), 0.1, 0.06);
      beam(wood, low(b1, t1), t0.clone().add(v.set(0, -0.3, 0)), 0.1, 0.06);
    }
  }
  for (const [list, mat] of [[planks, mPlank], [wood, mWood]]) {
    if (!list.length) continue;
    const im = new THREE.InstancedMesh(gBox, mat, list.length);
    list.forEach((x, i) => im.setMatrixAt(i, x));
    im.castShadow = true; im.receiveShadow = true;
    im.computeBoundingSphere();
    g.add(im);
  }
}
