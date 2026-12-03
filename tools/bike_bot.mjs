// Bot für die Fahrradphysik: fährt die vier Rennpisten mit der echten Physik (vorsichtig, mittel, schnell) und prüft danach
// 10.000 Zufallsstarts auf NaN und Durchfallen durch das Gelände. Aufruf:  node tools/bike_bot.mjs  [Anzahl Zufallsstarts]
import * as C from '../src/course.js';
import { BikePhysics, BRAKE_KEYS } from '../src/bike/physics.js';

const clamp = C.clamp;
const DT = 1 / 120;
// Tempo-Obergrenzen je Disziplin und Fahrstil (m/s); das Rad ist langsamer als Ski, die Pisten sind Skipisten
const VMAX = { sl: [6, 8, 10], gs: [8, 11, 14], sg: [10, 14, 18], dh: [11, 15, 20] };
const STYLE = ['vorsichtig', 'mittel', 'schnell'];
const TRACE = process.env.TRACE ? process.env.TRACE.split(',').map((v, i) => (i ? +v : v)) : null;

/** Lenkung wie ein Fahrer: Zielpunkt voraus, daraus Gierrate, daraus Schräglage */
function steerTo(b, tx, LA) {
  const e = Math.atan2(tx - b.pos.x, LA) - b.heading;
  const err = Math.atan2(Math.sin(e), Math.cos(e));
  const v = Math.max(2, b.speed);
  const yaw = clamp(err * 2.2, -3, 3);
  const lean = Math.atan(yaw * v / 9.81);
  return clamp(lean / b.B.leanMax, -1, 1);
}

function race(disc, style) {
  C.setMode(false, 1, 'freeride', disc);
  const b = new BikePhysics();
  b.reset(C.START_D - 1);
  b.vel.copy(b.fwd).multiplyScalar(4);
  const vMax = VMAX[disc][style];
  const inp = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false };
  let t = 0, gi = 0, passed = 0, missed = 0, top = 0, hard = 0, air = 0;
  const crashes = [];
  const G = C.gates;
  const PTS = G.map((g, k) => { const n = G[k + 1]; const inner = n ? Math.sign(n.x - g.x) : 0; return { d: g.d, x: g.x + inner * g.half * 0.45 }; });
  while (t < 600) {
    const p = b.pos, d = -p.z;
    if (d >= C.FINISH_D) break;
    while (gi < G.length && d >= G[gi].d) { if (Math.abs(p.x - G[gi].x) < G[gi].half + 0.25) passed++; else missed++; gi++; }
    const LA = 3 + b.speed * 0.45, dT = d + LA;
    let tx = C.centerX(dT);
    for (let k = Math.max(0, gi - 1); k < G.length; k++) {
      if (G[k].d >= dT) {
        const a = k > 0 ? PTS[k - 1] : { d: C.START_D, x: C.centerX(C.START_D) }, c = PTS[k];
        tx = a.x + (c.x - a.x) * clamp((dT - a.d) / Math.max(1, c.d - a.d), 0, 1);
        break;
      }
    }
    const want = steerTo(b, tx, LA);
    inp.steer += clamp(want - inp.steer, -8 * DT, 8 * DT);
    // Tempo: Grenze aus der Krümmung der Linie voraus (vor der Kurve bremsen, in der Kurve nur leicht), sonst treten
    let curv = 0;
    for (const ahead of [6, 12, 20]) {
      const xa = C.centerX(d + ahead), xb = C.centerX(d + ahead + 6), xc = C.centerX(d + ahead + 12);
      curv = Math.max(curv, Math.abs(xa - 2 * xb + xc) / 36);
    }
    let lim = Math.min(vMax, Math.sqrt(0.55 * 9.81 / Math.max(1e-3, curv)));
    // Kanten lesen: wird es voraus plötzlich steiler (Kuppe), langsam drüber, sonst fliegt man über den Steilhang hinaus
    const hAt = (dd) => C.groundAt(b.pos.x + (C.centerX(dd) - C.centerX(d)), -dd, 1e9);
    const sl = (dd) => (hAt(dd - 1.5) - hAt(dd + 1.5)) / 3;   // Gefälle bergab (positiv)
    const s0 = sl(d);
    for (let a2 = 3; a2 <= 30; a2 += 3) {
      const brk2 = Math.atan(sl(d + a2)) - Math.atan(s0);   // positiv: es wird steiler
      if (brk2 > 0.2) lim = Math.min(lim, Math.max(4.5, 11 - brk2 * 9 + a2 * 0.12 * (style + 1)));
    }
    const over = b.speed - lim;
    const leanK = 1 - Math.min(0.8, Math.abs(b.lean) / b.B.leanMax);   // in Schräglage weniger bremsen
    const brk = over > 0 ? clamp(over / 2.5, 0, 1) * leanK : 0;
    inp.brakeF = BRAKE_KEYS.both[0] * brk; inp.brakeR = BRAKE_KEYS.both[1] * brk;
    inp.pedal = b.speed < lim - 2 && Math.abs(inp.steer) < 0.5 ? 1 : 0;
    if (b.grounded) inp.weight = brk > 0.2 ? -0.6 : 0;
    else {
      // in der Luft: Rad zur Landefläche drehen (Gefälle dort, wo der Flug in etwa 0,3 s ankommt)
      const fx = b.pos.x + b.vel.x * 0.3, fz = b.pos.z + b.vel.z * 0.3;
      const hx = Math.sin(b.heading), hz = -Math.cos(b.heading);
      const land = Math.atan2(C.groundAt(fx + hx, fz + hz, 1e9) - C.groundAt(fx - hx, fz - hz, 1e9), 2);
      inp.weight = clamp((b.pitch - land) * 4, -1, 1);
    }
    b.step(DT, inp);
    if (TRACE && TRACE[0] === disc && style === 0 && d > TRACE[1] && d < TRACE[2] && Math.round(t * 120) % 3 === 0) console.log(`  d=${d.toFixed(1)} v=${b.speed.toFixed(1)} gr=${b.grounded ? 1 : 0} pitch=${(b.pitch * 57.3).toFixed(1)} rel=${(b.pitchRel || 0).toFixed(1)} lean=${(b.lean * 57.3).toFixed(0)} steer=${inp.steer.toFixed(2)} br=${brk.toFixed(2)} uf=${b.w[0].utilS.toFixed(2)} ur=${b.w[1].utilS.toFixed(2)} Nf=${b.w[0].N.toFixed(0)} Nr=${b.w[1].N.toFixed(0)} slope=${(Math.atan2(C.groundAt(b.pos.x, b.pos.z - 1, 1e9) - C.groundAt(b.pos.x, b.pos.z + 1, 1e9), 2) * 57.3).toFixed(1)} ${b.crashed > 0 ? b.crashWhy : ''}`);
    for (const ev of b.events) {
      if (ev.type === 'crash') crashes.push(`${ev.why} bei ${Math.round(d)} m`);
      if (ev.type === 'hardland') hard++;
      if (ev.type === 'respawn') { b.reset(Math.max(C.START_D, d - 5)); }
    }
    b.events.length = 0;
    if (!b.grounded) air += DT;
    top = Math.max(top, b.speed);
    t += DT;
  }
  return { disc, style, t, passed, missed, gates: G.length, crashes, top: Math.round(top * 3.6), hard, air };
}

// ---------------------------------------------------------------- Rennpisten
let bad = 0;
console.log('Bot auf den Rennpisten (Gipfelsturm-Gelände, Boden Erde fest)\n');
for (const disc of C.DISC_ORDER) {
  for (let s = 0; s < 3; s++) {
    const r = race(disc, s);
    const fail = s === 0 && r.crashes.length > 0;
    if (fail) bad++;
    console.log(`${(fail ? 'NEIN ' : 'OK   ')}${C.DISCIPLINES[disc].name.padEnd(14)} ${STYLE[s].padEnd(10)}  Zeit ${r.t.toFixed(1).padStart(6)} s, max ${String(r.top).padStart(3)} km/h, Tore ${r.passed}/${r.gates}, harte Landungen ${r.hard}, Luft ${r.air.toFixed(1)} s, Stürze ${r.crashes.length}${r.crashes.length ? ': ' + r.crashes.slice(0, 4).join('; ') : ''}`);
  }
}
console.log('\nZiel: vorsichtig ohne Sturz; mittel und schnell dürfen stürzen, aber nur mit lesbarem Grund.\n');

// ---------------------------------------------------------------- Zufallsstarts
const N = +(process.argv[2] || 10000);
const rnd = C.mulberry32(4711);
let nan = 0, fall = 0, crashes = 0, steps = 0, worst = 0;
const why = new Map();
const t0 = process.hrtime.bigint();
for (let k = 0; k < N; k++) {
  const mode = k % 5;
  if (mode < 4) C.setMode(false, 1 + (k % 7), 'freeride', C.DISC_ORDER[mode]);
  else { C.setMode(true, 1 + (k % 13), 'freeride'); }
  const d = mode < 4 ? C.START_D + rnd() * (C.FINISH_D - C.START_D - 30) : 20 + rnd() * 700;
  if (mode === 4) for (let i = Math.max(0, Math.floor((d - 100) / C.CHUNK)); i <= Math.floor((d + 200) / C.CHUNK); i++) C.genChunk(i);
  const bd = C.bounds(d);
  const b = new BikePhysics();
  b.reset(d, bd.c + (rnd() * 2 - 1) * bd.u * 0.9, (rnd() * 2 - 1) * 1.2);
  const sp = rnd() * 22;
  b.vel.copy(b.fwd).multiplyScalar(sp);
  b.vel.y += (rnd() - 0.5) * 6;
  b.pos.y += rnd() * 2.5;   // auch aus der Luft starten
  b.pitch += (rnd() - 0.5) * 0.8;
  const inp = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false };
  for (let s = 0; s < 240; s++) {
    if (s % 30 === 0) {
      inp.steer = rnd() * 2 - 1; inp.weight = rnd() * 2 - 1; inp.pedal = rnd() < 0.3 ? 1 : 0;
      const br = rnd(); inp.brakeF = br < 0.2 ? 1 : br < 0.4 ? 0.3 : 0; inp.brakeR = br > 0.7 ? 1 : 0; inp.hop = rnd() < 0.1;
    }
    b.step(DT, inp); steps++;
    for (const ev of b.events) if (ev.type === 'crash') { crashes++; why.set(ev.why, (why.get(ev.why) || 0) + 1); }
    b.events.length = 0;
    const p = b.pos;
    if (!Number.isFinite(p.x + p.y + p.z + b.vel.x + b.vel.y + b.vel.z + b.pitch + b.heading + b.lean + b.w[0].s + b.w[1].s)) { nan++; break; }
    // Durchfallen: Schwerpunkt oder eine Achse unter dem Gelände
    const g = C.groundAt(p.x, p.z, p.y);
    let under = g - p.y;
    for (const W of b.w) under = Math.max(under, C.groundAt(W.ax, W.az, W.ay) - W.ay);
    worst = Math.max(worst, under);
    if (under > 0.05) { fall++; break; }
  }
}
const us = Number(process.hrtime.bigint() - t0) / 1000 / steps;
console.log(`Zufallsstarts: ${N}, je 2 s, mit Zufallseingaben, Start auch in der Luft und schräg`);
console.log(`  NaN: ${nan}   Durchfallen: ${fall}   tiefster Punkt unter dem Gelände: ${(worst * 100).toFixed(1)} cm   Stürze ${crashes}`);
console.log(`  Sturzgründe: ${[...why.entries()].sort((a, b) => b[1] - a[1]).map(([w, n]) => `${w} ${n}`).join(', ')}`);
console.log(`  Rechenzeit je Spielschritt mit echtem Gelände: ${us.toFixed(1)} µs`);
if (nan || fall) bad++;
console.log(bad ? `\n${bad} Prüfungen nicht bestanden` : '\nAlle Prüfungen bestanden');
process.exitCode = bad ? 1 : 0;
