// Haltung des Fahrers: Knochenlängen bleiben, Füße auf den Pedalen, Hände am Lenker, Kurbel, Sturzpuppe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { restFromNodes, solveRide, bodyPose, Crank, ik2, dist, add, qrot, qaxis, sub, BALL_X, BALL_UP,
  Ragdoll, ragJoints, solveRag, BONES, TRICK } from '../src/bike/pose.js';

// Knoten aus dem GLB lesen (ohne Three.js)
const buf = fs.readFileSync(new URL('../public/models/rider.glb', import.meta.url));
const json = JSON.parse(buf.slice(20, 20 + buf.readUInt32LE(12)).toString());
const parent = {};
json.nodes.forEach((n, i) => (n.children || []).forEach((c) => (parent[c] = json.nodes[i].name)));
const list = json.nodes.map((n, i) => ({ name: n.name, parent: BONES.includes(parent[i]) ? parent[i] : null, t: n.translation || [0, 0, 0], r: n.rotation || [0, 0, 0, 1] }))
  .filter((n) => BONES.includes(n.name));
const node = (nm) => json.nodes.find((n) => n.name === nm).translation;
const rest = restFromNodes(list);
const bikeRest = { gripL: node('P_GripL'), gripR: node('P_GripR'), pedalL: node('PedalL'), pedalR: node('PedalR') };
const BB = node('P_BB');

function bikeAt(crank, steer) {
  const pedal = (s) => { const o = s === 'R' ? [0, 0, -0.17] : [0, 0, 0.17]; return add(BB, qrot(qaxis([1, 0, 0], crank), o)); };
  const ax = sub(node('P_HeadTop'), node('P_HeadBot')), q = qaxis(ax, steer);
  const grip = (g) => add(node('P_HeadTop'), qrot(q, sub(g, node('P_HeadTop'))));
  return { gripL: grip(bikeRest.gripL), gripR: grip(bikeRest.gripR), pedalL: pedal('L'), pedalR: pedal('R') };
}

function checkSolve(sol, bike, tag) {
  // Knochenlängen: Abstand Kopf zu Kopf des Kindes gleich der Ruhelage
  for (const b of rest.order) {
    const par = rest.bones[b].parent;
    if (!par) continue;
    const d0 = dist(rest.bones[b].head, rest.bones[par].head), d1 = dist(sol.head[b], sol.head[par]);
    assert.ok(Math.abs(d1 - d0) < 1e-6, `${tag}: ${b} Länge ${d1} statt ${d0}`);
  }
  for (const s of ['L', 'R']) {
    // Hand: Spitze des Handknochens (Länge aus der Ruhelage) am Griff
    const hl = dist(rest.bones['Hand' + s].head, bikeRest['grip' + s]);
    const tip = add(sol.head['Hand' + s], qrot(sol.q['Hand' + s], [0, hl, 0]));
    const eh = dist(tip, bike['grip' + s]);
    assert.ok(eh < 0.01, `${tag}: Hand ${s} ${(eh * 100).toFixed(1)} cm neben dem Griff`);
    // Fuß: Abstand Knöchel zu Ballen wie in Ruhe, Ballen über dem Pedal
    const ball = add(bike['pedal' + s], [s === 'L' ? -BALL_X : BALL_X, BALL_UP, 0]);
    const ballRest = add(bikeRest['pedal' + s], [s === 'L' ? -BALL_X : BALL_X, BALL_UP, 0]);
    const want = dist(rest.bones['Foot' + s].head, ballRest), got = dist(sol.head['Foot' + s], ball);
    assert.ok(Math.abs(got - want) < 0.01, `${tag}: Fuß ${s} ${((got - want) * 100).toFixed(1)} cm vom Pedal`);
  }
}

test('IK hält die Längen und trifft das Ziel', () => {
  const a = [0, 0, 0], t = [0.3, -0.5, -0.2];
  const m = ik2(a, t, 0.45, 0.44, [0, 0, -1]);
  assert.ok(Math.abs(dist(a, m) - 0.45) < 1e-9 && Math.abs(dist(m, t) - 0.44) < 1e-9);
  assert.ok(m[2] < -0.1, 'Knie zeigt zur Pol-Seite');
});

test('Ruhelage: Hände am Lenker, Füße auf den Pedalen', () => {
  const sol = solveRide(rest, bikeRest, bikeAt(0, 0), bodyPose({}));
  checkSolve(sol, bikeAt(0, 0), 'Ruhe');
});

test('Haltungen in allen Lagen erreichbar (Gewicht, Hocke, Luft, Hop, Kurve, Lenken, Kurbel)', () => {
  const cases = [];
  for (const weight of [-1, 0, 1]) for (const crouch of [0, 1]) for (const air of [0, 1]) for (const lean of [-0.7, 0.7])
    cases.push({ weight, crouch, air, lean, hop: air ? 0 : crouch, pump: crouch * 0.04 });
  for (const weight of [-1, 1]) for (const pumpD of [-0.3, 0.3]) for (const lean of [-0.7, 0.7]) cases.push({ weight, crouch: 0.5, lean, hop: 0.2, pumpD });   // Pumpen
  let n = 0;
  for (const st of cases) for (const crank of [0, 1.3, Math.PI / 2, 2.4, Math.PI, 4.2, 5.6]) for (const steer of [-0.45, 0, 0.45]) {
    const bike = bikeAt(crank, steer);
    checkSolve(solveRide(rest, bikeRest, bike, bodyPose(st)), bike, JSON.stringify({ st, crank, steer }));
    n++;
  }
  assert.ok(n > 400);
});

test('Kurbel dreht beim Treten und steht sonst waagrecht', () => {
  const c = new Crank();
  for (let i = 0; i < 120; i++) c.update(1 / 60, true, 6);
  assert.ok(c.angle > 5, `nur ${c.angle.toFixed(2)} rad in 2 s`);
  for (let i = 0; i < 180; i++) c.update(1 / 60, false, 6);
  const off = Math.abs(c.angle - Math.round(c.angle / Math.PI) * Math.PI);
  assert.ok(off < 0.02, `Kurbel steht ${off.toFixed(3)} rad schief`);
});

test('Sturzpuppe bleibt über dem Boden, behält die Form und kommt zur Ruhe', () => {
  const ground = (x, z) => -0.15 * z * 0 + 0.1 * Math.sin(x * 0.7) - 0.25 * z;   // schräger, welliger Hang
  for (const vel of [[0, 2, -9], [3, 1, -5], [0, 0, 0]]) {
    const sol = solveRide(rest, bikeRest, bikeAt(0, 0), bodyPose({}));
    const J0 = ragJoints(sol);
    // Modell über den Hang heben
    const lift = 1.2 - ground(0, 0);
    const J = Object.fromEntries(Object.entries(J0).map(([k, p]) => [k, [p[0], p[1] + lift, p[2]]]));
    const r = new Ragdoll(J, vel);
    let low = 1;
    for (let i = 0; i < 120 * 6; i++) {
      r.step(1 / 120, ground);
      r.p.forEach((p, k) => { low = Math.min(low, p[1] - (ground(p[0], p[2]) + r.rad[k])); });
    }
    assert.ok(low > -0.03, `Punkt ${(-low * 100).toFixed(1)} cm im Boden`);
    for (const [a, b, L, k] of r.c) if (k > 0) assert.ok(Math.abs(dist(r.p[a], r.p[b]) - L) < 0.03, `Abstand ${dist(r.p[a], r.p[b]).toFixed(3)} statt ${L.toFixed(3)}`);
    assert.ok(r.speed < 0.25, `bewegt sich nach 6 s noch mit ${r.speed.toFixed(2)} m/s`);
    // Knochen folgen der Puppe: Kopf der Oberschenkel an den Hüftpunkten
    const rs = solveRag(rest, r.joints());
    assert.ok(dist(rs.head.ThighL, r.joints().HipL) < 0.05, 'Hüfte links passt nicht');
  }
});

test('Trick-Posen: Knochen behalten ihre Länge, Füße und Hände gehen dorthin, wo die Pose sie will', () => {
  const lenOk = (sol, tag) => {
    for (const b of rest.order) {
      const par = rest.bones[b].parent;
      if (!par) continue;
      const d0 = dist(rest.bones[b].head, rest.bones[par].head), d1 = dist(sol.head[b], sol.head[par]);
      assert.ok(Math.abs(d1 - d0) < 1e-6, `${tag}: ${b} Länge ${d1} statt ${d0}`);
    }
  };
  const bike = bikeAt(0, 0);
  const base = solveRide(rest, bikeRest, bike, bodyPose({ air: 1 }));
  for (const kind of Object.keys(TRICK)) for (const k of [0.5, 1]) {
    const sol = solveRide(rest, bikeRest, bike, bodyPose({ air: 1, trick: { kind, k } }));
    lenOk(sol, `${kind} ${k}`);
    if (k < 1) continue;
    const moved = (b) => dist(sol.head[b], base.head[b]);
    if (kind === 'superman') assert.ok(moved('FootL') > 0.3 && moved('FootR') > 0.3, 'Superman: Füße bleiben am Pedal');
    if (kind === 'nohander') assert.ok(moved('HandL') > 0.25 && moved('HandR') > 0.25, 'No-Hander: Hände bleiben am Lenker');
    if (kind === 'cancan') assert.ok(moved('FootR') > 0.3 && moved('FootL') < 0.1, 'Can-Can: rechtes Bein');
    if (kind === 'nacnac') assert.ok(moved('FootL') > 0.3 && moved('FootR') < 0.1, 'Nac-Nac: linkes Bein');
  }
});

test('Manual: Hüfte deutlich hinter der Gewicht-zurück-Haltung, Nose Manual vorn, beide erreichbar', () => {
  const back = bodyPose({ weight: -1 }), man = bodyPose({ weight: -1, man: 1 }), nose = bodyPose({ weight: 1, man: -1 });
  assert.ok(man.hip[2] - back.hip[2] >= 0.15, `Manual nur ${(man.hip[2] - back.hip[2]).toFixed(2)} m weiter hinten`);
  assert.ok(man.hip[1] < back.hip[1] - 0.08, 'Hüfte im Manual nicht tiefer');
  assert.ok(nose.hip[2] < bodyPose({ weight: 1 }).hip[2] - 0.1, 'Nose Manual nicht weiter vorn');
  for (const st of [{ weight: -1, man: 1 }, { weight: 1, man: -1 }]) for (const crank of [0, Math.PI / 2, Math.PI]) {
    const bike = bikeAt(crank, 0);
    checkSolve(solveRide(rest, bikeRest, bike, bodyPose(st)), bike, JSON.stringify(st));
  }
});

test('Kurbel: Schwung ohne Sprung, danach weich in die Grundstellung mit rechtem Fuß vorn', () => {
  const c = new Crank(); let prev = 0, wPrev = 0, worst = 0;
  for (let i = 0; i < 360; i++) {
    const a = c.update(1 / 120, i < 180, 8), w = (a - prev) * 120;
    if (i > 0) worst = Math.max(worst, Math.abs(w - wPrev));
    prev = a; wPrev = w;
  }
  assert.ok(worst < 1.2, `Drehzahl springt um ${worst.toFixed(2)} rad/s je Schritt`);
  const r = ((c.angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  assert.ok(Math.min(r, 2 * Math.PI - r) < 0.05 && Math.abs(c.w) < 0.2, `Stellung ${r.toFixed(2)}, Drehzahl ${c.w.toFixed(2)}`);
  // Wiegen nur beim Treten, höchstens rund 5 Grad
  const d = new Crank(); let top = 0;
  for (let i = 0; i < 240; i++) { d.update(1 / 120, true, 3); top = Math.max(top, Math.abs(d.rock(3))); }
  assert.ok(top > 0.03 && top < 0.1, `Wiegen ${top.toFixed(3)}`);
});
