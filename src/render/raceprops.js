// Rennausstattung der festen Strecke: Absperrband auf Pflöcken, Starthaus, Zwischenzeit-Bögen, Zielbogen, Fangnetz,
// Fahnen, Prallschutz an trailnahen Stämmen, Forstweg unter dem Road Gap. Lage als reine Rechnung (propLayout, in Node
// getestet), Modelle aus Grundkörpern, sparsam für alle Grafikstufen (Pflöcke als eine Instanz-Gruppe, Band als ein Streifen).
import * as THREE from 'three';
import { beschneien } from './schnee.js';
import { tapeOffset } from '../game/race.js';

const STAKE = 4, TAPE_H = 0.85, ARCH_H = 3.4, NET_H = 1.6;
const COL = { wood: 0x8a6b4a, dark: 0x17211b, paper: 0xeee9dd, fern: 0xc6d64a, clay: 0xb5653a, gravel: 0x8f8573, net: 0x2a3a31 };

const at = (line, terrain, s, u) => {
  const p = line.at(s), x = p.x + Math.cos(p.heading) * u, z = p.z + Math.sin(p.heading) * u;
  return { s, u, x, z, y: terrain.height(x, z), heading: p.heading };
};

/** Lage aller Teile ohne THREE. */
export function propLayout(line, plan, terrain) {
  const s0 = plan.start + 3, s1 = plan.finish + 40;
  line.ensure(s1 + 20);
  const stakes = [], nets = [];
  for (let s = s0; s <= s1; s += STAKE) {
    for (const side of [-1, 1]) {
      const k = at(line, terrain, s, side * tapeOffset(line, s, side));
      if (terrain.trailDist(k.x, k.z) <= 0.2) continue;   // läge im Fahrbereich eines anderen Kehrenschenkels
      k.side = side;
      stakes.push(k);
    }
  }
  // Fangnetz statt Band an den Seiten der Zielarena
  for (let s = plan.finish - 40; s <= s1; s += 2) for (const side of [-1, 1]) {
    const k = at(line, terrain, s, side * (tapeOffset(line, s, side) + 0.5));
    if (terrain.trailDist(k.x, k.z) > 0.2) nets.push({ ...k, side });
  }
  const gate = (s, kind, i) => {
    const half = Math.max(tapeOffset(line, s, -1), tapeOffset(line, s, 1)) + 0.3;
    return { ...at(line, terrain, s, 0), kind, i, half };
  };
  const arches = [...plan.splits.map((s, i) => gate(s, 'split', i)), gate(plan.finish, 'finish', plan.splits.length)];
  const start = gate(plan.start, 'start', -1);
  // Prallschutz: Stämme bis 4 m außerhalb des Fahrbereichs (näher steht keiner, freier Streifen 2,5 m)
  const pads = [], seen = new Set();
  for (let s = plan.start; s <= s1; s += 20) terrain.treesNear(line.at(s).z);
  for (const t of terrain.trees) {
    if (seen.has(t) || terrain.trailDist(t.x, t.z) >= 4) continue;
    const s = line.nearest(t.x, t.z).s;
    if (s < plan.start || s > s1) continue;
    seen.add(t);
    pads.push({ x: t.x, z: t.z, y: terrain.height(t.x, t.z), r: t.r });
  }
  const gap = line.features.find((f) => f.road);
  const road = gap ? { s: gap.sLip + gap.p.T / 2, width: 3.6, half: 30 } : null;
  if (road) road.pts = [];
  if (road) for (let u = -road.half; u <= road.half; u += 1.5) for (const d of [-road.width / 2, road.width / 2]) road.pts.push(at(line, terrain, road.s + d, u));
  const flags = [start, arches[arches.length - 1]].flatMap((g) => [-1, 1].map((side) => ({ ...at(line, terrain, g.s + 1.5, side * (g.half + 1.2)), side })));
  return { stakes, nets, arches, start, pads, road, flags };
}

/** Streifentextur: Farnlicht und Nadelwald im Wechsel (Absperrband). */
function stripeTex() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 8;
  const g = c.getContext('2d');
  g.fillStyle = '#c6d64a'; g.fillRect(0, 0, 32, 8); g.fillStyle = '#17211b'; g.fillRect(32, 0, 32, 8);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Schrift auf Stoff (Bogen, Fahne). */
function textTex(text, w = 512, h = 96, bg = '#17211b', fg = '#eee9dd', up = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (up) { g.translate(w / 2, h / 2); g.rotate(-Math.PI / 2); g.translate(-h / 2, -w / 2); [w, h] = [h, w]; }   // senkrecht lesbar (Fahne)
  g.fillStyle = fg; g.font = `800 ${Math.round(h * 0.62)}px "Big Shoulders Stencil Display", Impact, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h * 0.54);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/** Band als senkrechter Streifen entlang einer Pflockreihe; Lücken über 12 m werden nicht überspannt. */
function tapeGeometry(rows) {
  const pos = [], uv = [], idx = [];
  for (const row of rows) {
    let len = 0;
    for (let i = 0; i < row.length; i++) {
      const k = row[i];
      if (i) len += Math.hypot(k.x - row[i - 1].x, k.z - row[i - 1].z);
      const b = pos.length / 3;
      pos.push(k.x, k.y + TAPE_H - 0.04, k.z, k.x, k.y + TAPE_H + 0.04, k.z);
      uv.push(len / 1.2, 0, len / 1.2, 1);
      if (i && k.s - row[i - 1].s <= 12.5) idx.push(b - 2, b, b - 1, b - 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Bogen über den Trail: zwei Pfosten, Querbalken, Banner mit Schrift. */
export function arch(a, label, M, shadows) {
  const g = new THREE.Group();
  g.position.set(a.x, a.y, a.z);
  g.rotation.y = -a.heading;   // lokale x-Achse quer zum Trail
  const box = new THREE.BoxGeometry(1, 1, 1);
  for (const side of [-1, 1]) {
    const p = new THREE.Mesh(box, M.dark);
    p.scale.set(0.22, ARCH_H, 0.22); p.position.set(side * a.half, ARCH_H / 2, 0);
    p.castShadow = shadows; g.add(p);
  }
  const beam = new THREE.Mesh(box, M.dark);
  beam.scale.set(a.half * 2 + 0.22, 0.2, 0.22); beam.position.set(0, ARCH_H, 0); beam.castShadow = shadows;
  const W = a.half * 2, ban = new THREE.Mesh(new THREE.PlaneGeometry(W, 0.7), new THREE.MeshBasicMaterial({ map: textTex(label, 768, 96, a.kind === 'finish' ? '#c6d64a' : '#17211b', a.kind === 'finish' ? '#17211b' : '#eee9dd'), side: THREE.DoubleSide }));
  ban.position.set(0, ARCH_H - 0.5, 0.12);   // Fläche zeigt nach +z lokal, also zum Fahrer, der von bergauf kommt
  ban.material.side = THREE.FrontSide;
  const back = ban.clone(); back.position.z = -0.12; back.rotation.y = Math.PI;   // Rückseite, von unten lesbar
  g.add(beam, ban, back);
  return g;
}

/** Starthaus: Holzhütte der Zeitnahme neben dem Starttor (über dem Trail stünde sie der Kamera im Weg). */
function startHouse(a, M, shadows) {
  const g = new THREE.Group();
  g.position.set(a.x, a.y, a.z);
  g.rotation.y = -a.heading;
  const box = new THREE.BoxGeometry(1, 1, 1), W = 2.6, D = 2.4, H = 2.5, x0 = a.half + 1.9;
  const add = (m, sx, sy, sz, x, y, z) => { const o = new THREE.Mesh(box, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.castShadow = shadows; o.receiveShadow = shadows; g.add(o); return o; };
  add(M.wood, W, H, D, x0, H / 2, 1.2);
  const roof = add(M.dark, W + 0.5, 0.14, D + 0.5, x0, H + 0.15, 1.2);
  roof.rotation.z = 0.1;
  add(M.dark, 1.2, 0.7, 0.05, x0, 1.5, 1.2 - D / 2 - 0.03);   // Fenster zur Strecke
  return g;
}

/** Ganze Ausstattung als Gruppe. */
export function buildRaceProps(line, plan, terrain, Q) {
  const L = propLayout(line, plan, terrain), root = new THREE.Group(), shadows = Q.shadow > 0;
  root.name = 'rennausstattung';
  const M = {
    wood: beschneien(new THREE.MeshLambertMaterial({ color: COL.wood }), 0.95, 0.5), dark: new THREE.MeshLambertMaterial({ color: COL.dark }),
    stake: new THREE.MeshLambertMaterial({ color: COL.paper }), pad: new THREE.MeshLambertMaterial({ color: COL.clay }),
    tape: new THREE.MeshLambertMaterial({ map: stripeTex(), side: THREE.DoubleSide }),
    net: new THREE.MeshLambertMaterial({ color: COL.net, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
    road: new THREE.MeshLambertMaterial({ color: COL.gravel }),
  };
  // Pflöcke: eine Instanz-Gruppe
  const inst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.035, 1, 5), M.stake, L.stakes.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, TAPE_H + 0.15, 1), p = new THREE.Vector3();
  L.stakes.forEach((k, i) => { p.set(k.x, k.y + (TAPE_H + 0.15) / 2 - 0.05, k.z); inst.setMatrixAt(i, m.compose(p, q, sc)); });
  inst.frustumCulled = false;
  root.add(inst);
  const rows = [-1, 1].map((side) => L.stakes.filter((k) => k.side === side && k.s < plan.finish - 40));
  root.add(new THREE.Mesh(tapeGeometry(rows), M.tape));
  // Fangnetz in der Zielarena
  const netRows = [-1, 1].map((side) => L.nets.filter((k) => k.side === side));
  const ng = tapeGeometry(netRows);
  const np = ng.attributes.position;
  for (let i = 0; i < np.count; i += 2) { np.setY(i, np.getY(i) - TAPE_H + 0.04); np.setY(i + 1, np.getY(i + 1) - TAPE_H - 0.04 + NET_H); }
  root.add(new THREE.Mesh(ng, M.net));
  // Bögen und Starthaus
  L.arches.forEach((a) => root.add(arch(a, a.kind === 'finish' ? 'ZIEL' : `ZWISCHENZEIT ${a.i + 1}`, M, shadows)));
  root.add(arch(L.start, 'START', M, shadows), startHouse(L.start, M, shadows));
  // Fahnen mit „Talsturm“
  const flagMat = new THREE.MeshBasicMaterial({ map: textTex('TALSTURM', 96, 512, '#17211b', '#c6d64a', true), side: THREE.DoubleSide });
  for (const f of L.flags) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.6, 5), M.dark);
    pole.position.set(f.x, f.y + 1.8, f.z);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 2.6), flagMat);
    cloth.position.set(f.x - f.side * Math.cos(f.heading) * 0.32, f.y + 2.2, f.z - f.side * Math.sin(f.heading) * 0.32);
    // schräg zum ankommenden Fahrer und zur Trailmitte gedreht, damit die Schrift von vorn lesbar ist
    const nx = -Math.sin(f.heading) - f.side * Math.cos(f.heading), nz = Math.cos(f.heading) - f.side * Math.sin(f.heading);
    cloth.rotation.y = Math.atan2(nx, nz);
    root.add(pole, cloth);
  }
  // Prallschutz an Stämmen
  if (L.pads.length) {
    const pi = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1.8, 10), M.pad, L.pads.length);
    L.pads.forEach((t, i) => { const r = t.r + 0.07; p.set(t.x, t.y + 0.9, t.z); pi.setMatrixAt(i, m.compose(p, q, new THREE.Vector3(r, 1, r))); });
    pi.frustumCulled = false;
    root.add(pi);
  }
  // Forstweg: Kiesstreifen quer unter dem Road Gap, liegt knapp über dem Gelände
  if (L.road) {
    const n = L.road.pts.length / 2, pos = [], idx = [];
    for (const k of L.road.pts) pos.push(k.x, k.y + 0.04, k.z);
    for (let i = 1; i < n; i++) { const a = (i - 1) * 2, b = i * 2; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const road = new THREE.Mesh(g, M.road);
    road.material.side = THREE.DoubleSide; road.receiveShadow = shadows;
    root.add(road);
  }
  root.traverse((o) => { if (o.isMesh && o.receiveShadow === false) o.receiveShadow = shadows && o.geometry.type === 'BoxGeometry'; });
  return root;
}

/** Endlos: Starttor mit Starthaus und zwei Fahnen am Beginn des Trails (ohne Band und Zeitnahme). */
export function startLayout(line, terrain, s) {
  line.ensure(s + 20);
  const half = line.at(s).width / 2 + 0.6;
  const start = { ...at(line, terrain, s, 0), kind: 'start', i: -1, half };
  const flags = [-1, 1].map((side) => ({ ...at(line, terrain, s + 1.5, side * (half + 1.2)), side }));
  return { start, flags };
}

export function buildStartProps(line, terrain, Q, s) {
  const L = startLayout(line, terrain, s), root = new THREE.Group(), shadows = Q.shadow > 0;
  root.name = 'starthaus';
  const M = { wood: beschneien(new THREE.MeshLambertMaterial({ color: COL.wood }), 0.95, 0.5), dark: new THREE.MeshLambertMaterial({ color: COL.dark }) };
  root.add(arch(L.start, 'START', M, shadows), startHouse(L.start, M, shadows));
  const flagMat = new THREE.MeshBasicMaterial({ map: textTex('TALSTURM', 96, 512, '#17211b', '#c6d64a', true), side: THREE.DoubleSide });
  for (const f of L.flags) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.6, 5), M.dark);
    pole.position.set(f.x, f.y + 1.8, f.z);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 2.6), flagMat);
    cloth.position.set(f.x - f.side * Math.cos(f.heading) * 0.32, f.y + 2.2, f.z - f.side * Math.sin(f.heading) * 0.32);
    const nx = -Math.sin(f.heading) - f.side * Math.cos(f.heading), nz = Math.cos(f.heading) - f.side * Math.sin(f.heading);
    cloth.rotation.y = Math.atan2(nx, nz);
    root.add(pole, cloth);
  }
  return root;
}

/** Scirotrail: Start- und Zielbogen samt Zwischenzeiten je Trail; Gruppen werden nach Entfernung ein- und ausgeblendet. */
export function buildParkArches(races, terrain, Q) {
  const root = new THREE.Group(), shadows = Q.shadow > 0; root.name = 'parkbögen';
  const M = { dark: new THREE.MeshLambertMaterial({ color: COL.dark }) };
  for (const { trail, plan } of races.list) {
    const add = (s, kind, label) => {
      const half = Math.max(tapeOffset(trail, s, -1), tapeOffset(trail, s, 1)) + 0.2;
      const g = arch({ ...at(trail, terrain, s, 0), kind, half }, label, M, shadows);
      g.matrixAutoUpdate = false; g.updateMatrixWorld(true); g.updateMatrix(); root.add(g);
    };
    add(plan.start, 'start', plan.name.toUpperCase());
    plan.splits.forEach((s, i) => add(s, 'split', `ZWISCHENZEIT ${i + 1}`));
    add(plan.finish, 'finish', 'ZIEL');
  }
  root.view = (cam) => { for (const g of root.children) g.visible = Math.hypot(g.position.x - cam.position.x, g.position.z - cam.position.z) < 260; };
  return root;
}
