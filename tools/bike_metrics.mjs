// Messstand der Fahrradphysik (KONZEPT Abschnitt 3): jede Messgröße auf einem eigenen Testboden, Tabelle Ist gegen Ziel.
// Aufruf:  node tools/bike_metrics.mjs          (mit -v je Test eine Zeitreihe)
import * as THREE from 'three';
import { BikePhysics, BRAKE_KEYS, GROUND } from '../src/bike/physics.js';

const VERBOSE = process.argv.includes('-v');
const DT = 1 / 120;
const DEG = 180 / Math.PI;

/** Testboden aus einer Höhenfunktion h(x, d); d ist die Strecke bergab (z = -d). */
function ground(h) {
  const H = (x, z) => h(x, -z);
  return {
    ground: (x, z) => H(x, z),
    normal: (x, z, y, out) => {
      const e = 0.12;
      const hx = (H(x + e, z) - H(x - e, z)) / (2 * e), hz = (H(x, z + e) - H(x, z - e)) / (2 * e);
      return out.set(-hx, 1, -hz).normalize();
    },
    surface: () => GROUND.erde,
    edge: () => 0,
    colliders: () => {},
    bounds: () => ({ c: 0, u: 1e6 }),
    meshEnd: () => 1e6,
    centerX: () => 0,
  };
}
const flat = ground(() => 0);
const slope = (p) => ground((x, d) => -p * d);
const stepDown = (dEdge, hgt) => ground((x, d) => (d < dEdge ? 0 : -hgt));

const IDLE = () => ({ steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false });

function bike(T, speed, d = 0) {
  const b = new BikePhysics(T);
  b.reset(d, 0, 0);
  b.vel.set(0, 0, -speed);
  return b;
}
/** fährt bis cond() oder maxT; gibt Zeit, Ereignisse und Spuren zurück */
function run(b, inpFn, maxT, cond) {
  let t = 0; const ev = []; const log = [];
  while (t < maxT) {
    const inp = inpFn(t, b);
    b.step(DT, inp);
    t += DT;
    for (const e of b.events) ev.push({ ...e, t });
    b.events.length = 0;
    if (VERBOSE && Math.round(t * 120) % 6 === 0) log.push(`${t.toFixed(2)} d=${(-b.pos.z).toFixed(2)} v=${b.speed.toFixed(2)} pitch=${(b.pitch * DEG).toFixed(1)} sf=${(b.w[0].s * 1000).toFixed(0)} sr=${(b.w[1].s * 1000).toFixed(0)} Nf=${b.w[0].N.toFixed(0)} Nr=${b.w[1].N.toFixed(0)} lean=${(b.lean * DEG).toFixed(1)} ${b.crashed > 0 ? 'STURZ ' + b.crashWhy : ''}`);
    if (cond && cond(t, b)) break;
  }
  return { t, ev, log };
}
const crashOf = (r) => r.ev.find((e) => e.type === 'crash');

const rows = [];
function row(name, ist, ziel, ok, note = '') { rows.push({ name, ist, ziel, ok, note }); }

// ---------------------------------------------------------------- 1 Kurvenantwort
{
  // Ziel-Schräglage hängt seit dem Handling-Umbau von Tempo und Boden ab: gemessen wird gegen die erreichte Lage nach 1,2 s
  const b = bike(flat, 8);
  const tr = [];
  const r = run(b, (t) => ({ ...IDLE(), steer: 1, pedal: 0.3 }), 2, (t, bb) => { tr.push([t, bb.lean]); return t > 1.2; });
  const target = tr[tr.length - 1][1], hit = tr.find(([, l]) => l >= 0.9 * target), t90 = hit ? hit[0] : null;
  const c = crashOf(r);
  row('Kurvenantwort bis 90 % Schräglage (8 m/s)', t90 === null ? 'nie' : `${t90.toFixed(2)} s`, '0,25 bis 0,40 s', t90 !== null && t90 >= 0.25 && t90 <= 0.4 && !c, c ? 'Sturz: ' + c.why : `Ziel ${(target * DEG).toFixed(0)}°, Radius ${(8 / Math.max(1e-3, Math.abs(b.yawRate))).toFixed(1)} m`);
  if (VERBOSE) console.log(r.log.join('\n'));
}

// ---------------------------------------------------------------- 2 Bremsweg aus 40 km/h
{
  const v0 = 40 / 3.6;
  const b = bike(flat, v0);
  const [bf, br] = BRAKE_KEYS.both;
  let lockR = 0, lockF = 0;
  const r = run(b, () => ({ ...IDLE(), weight: -1, brakeF: bf, brakeR: br }), 6, (t, bb) => { lockF += bb.w[0].lock ? DT : 0; lockR += bb.w[1].lock ? DT : 0; return bb.speed < 0.05 || bb.crashed > 0; });
  const dist = -b.pos.z;
  const c = crashOf(r);
  row('Bremsweg aus 40 km/h, beide Bremsen, Gewicht hinten', `${dist.toFixed(1)} m`, '9 bis 12 m, kein Überschlag', dist >= 9 && dist <= 12 && !c, c ? 'Sturz: ' + c.why : `${r.t.toFixed(2)} s, blockiert vorn ${lockF.toFixed(2)} s, hinten ${lockR.toFixed(2)} s`);
  if (VERBOSE) console.log(r.log.join('\n'));
}

// ---------------------------------------------------------------- 3 Nur Vorderbremse, Gewicht vorn, 30 km/h
{
  const b = bike(flat, 30 / 3.6);
  const [bf, br] = BRAKE_KEYS.front;
  let lift = 0;   // Verzeihend seit 8.12.: das Hinterrad hebt (Stoppie), der Fahrer fängt sich, kein Überschlag
  const r = run(b, () => ({ ...IDLE(), weight: 1, brakeF: bf, brakeR: br }), 6, (t, bb) => { lift = Math.min(lift, bb.pitch); return bb.crashed > 0 || bb.speed < 0.3; });
  const c = crashOf(r);
  row('Nur Vorderbremse voll, Gewicht vorn, 30 km/h', c ? c.why : `Stoppie bis ${(-lift * DEG).toFixed(0)}°, steht nach ${r.t.toFixed(1)} s`, 'Hinterrad hebt, kein Sturz', !c && lift * DEG < -5, c ? `nach ${c.t.toFixed(2)} s` : '');
  if (VERBOSE) console.log(r.log.join('\n'));
}

// ---------------------------------------------------------------- 4 Stufe 10 cm bei 15 km/h
{
  const b = bike(stepDown(4, 0.1), 15 / 3.6);
  // Ruhe: Rahmen-Nicken und Federn bewegen sich kaum noch (gemessen ab dem Moment, in dem das Hinterrad die Kante passiert)
  let tEdge = null, tCalm = null;
  const r = run(b, () => IDLE(), 4, (t, bb) => {
    const dRear = -bb.w[1].az;
    if (tEdge === null && dRear > 4) tEdge = t;
    const calm = Math.abs(bb.pitchV) < 0.05 && Math.abs(bb.w[0].sv) < 0.03 && Math.abs(bb.w[1].sv) < 0.03;
    if (tEdge !== null) { if (!calm) tCalm = null; else if (tCalm === null) tCalm = t; }
    return t > (tEdge ?? 9) + 2;
  });
  const c = crashOf(r);
  const settle = tCalm === null ? 9 : tCalm - tEdge;
  row('Stufe 10 cm bei 15 km/h, keine Eingabe', c ? 'Sturz' : `ruhig nach ${settle.toFixed(2)} s`, 'kein Sturz, ruhig in < 1 s', !c && settle < 1, c ? c.why : '');
  if (VERBOSE) console.log(r.log.join('\n'));
}

// ---------------------------------------------------------------- 5 Stufe 35 cm bei 15 km/h
function drop35(inpFn) {
  const b = bike(stepDown(4, 0.35), 15 / 3.6);
  const r = run(b, (t, bb) => inpFn(t, bb), 4, (t, bb) => bb.crashed > 0 || -bb.pos.z > 12);
  const c = crashOf(r);
  const hard = r.ev.some((e) => e.type === 'hardland' || (e.type === 'land' && !e.clean));
  const lt = b.lastTouch;
  return { c, hard, r, note: lt ? `Vorderrad setzt auf mit ${lt.impact.toFixed(1)} m/s bei ${lt.rel.toFixed(0)}°` : '' };
}
{
  const a = drop35(() => IDLE());
  row('Stufe 35 cm bei 15 km/h, ohne Eingabe', a.c ? a.c.why : a.hard ? 'harte Landung' : 'sauber', 'harte Landung oder Sturz', !!(a.c || a.hard), a.note);
  if (VERBOSE) console.log(a.r.log.join('\n'));
  const w = drop35(() => ({ ...IDLE(), weight: -1 }));
  row('Stufe 35 cm bei 15 km/h, Gewicht hinten', w.c ? w.c.why : w.hard ? 'harte Landung' : 'sauber', 'kein Sturz', !w.c, w.note);
  if (VERBOSE) console.log(w.r.log.join('\n'));
  // Bunny Hop rund 0,25 s vor der Kante (Vorderrad noch rund 1 m davor)
  const h = drop35((t, bb) => ({ ...IDLE(), hop: -bb.w[0].az > 2.7 && -bb.w[0].az < 3.1 }));
  row('Stufe 35 cm bei 15 km/h, Bunny Hop', h.c ? h.c.why : h.hard ? 'harte Landung' : 'sauber', 'kein Sturz', !h.c, h.note);
  if (VERBOSE) console.log(h.r.log.join('\n'));
}

// ---------------------------------------------------------------- 6 Endtempo auf 30 Prozent Gefälle
{
  const b = bike(slope(0.3), 5);
  const r = run(b, () => IDLE(), 90);
  const c = crashOf(r);
  const kmh = b.speed * 3.6;
  row('Endtempo auf 30 % Gefälle, rollen lassen', `${kmh.toFixed(1)} km/h`, '45 bis 60 km/h', !c && kmh >= 45 && kmh <= 60, c ? 'Sturz: ' + c.why : '');
}

// ---------------------------------------------------------------- 7 Ruhelage auf ebenem Boden
{
  const b = bike(flat, 0);
  let pMin = 1e9, pMax = -1e9, sMin = 1e9, sMax = -1e9;
  const r = run(b, () => IDLE(), 6, (t, bb) => {
    if (t > 1) {
      pMin = Math.min(pMin, bb.pitch); pMax = Math.max(pMax, bb.pitch);
      sMin = Math.min(sMin, bb.w[0].s); sMax = Math.max(sMax, bb.w[0].s);
    }
    return false;
  });
  const jit = (pMax - pMin) * DEG, sj = (sMax - sMin) * 1000;
  const drift = Math.hypot(b.pos.x, b.pos.z);
  row('Ruhelage auf ebenem Boden (1 bis 6 s)', `Nicken schwankt ${jit.toFixed(3)}°, Federweg ${sj.toFixed(2)} mm`, 'Nicken < 0,2°, Federweg ruhig', jit < 0.2 && sj < 1 && !crashOf(r), `Lage ${(b.pitch * DEG).toFixed(2)}°, Sag vorn ${(b.w[0].s / b.B.travel[0] * 100).toFixed(0)} %, hinten ${(b.w[1].s / b.B.travel[1] * 100).toFixed(0)} %, Wegdriften ${(drift * 100).toFixed(1)} cm`);
}

// ---------------------------------------------------------------- 9 bis 12 Verzeihende Landung (Entwurf 5.6)
/** Rad knapp über einem Hang in der Luft, Nicken und Gieren relativ zur Fläche vorgegeben. */
function airLand(p, relPitchDeg, yawDeg, speed) {
  const b = bike(slope(p), speed);
  b.pos.y += 0.35;
  b.pitch += relPitchDeg / DEG;
  b.heading += yawDeg / DEG;
  b.vel.set(0, -p * speed - 1.5, -speed);
  b.pitchV = 0; b.grounded = false; b.airTime = 0.5;
  const r = run(b, () => IDLE(), 2);
  return { land: r.ev.find((e) => e.type === 'land'), c: crashOf(r) };
}
{
  const a = airLand(0.2, -30, 0, 8);
  row('Landung 30 Grad Nase unten, 20 % Gefälle, 8 m/s', a.c ? a.c.why : a.land ? (a.land.clean ? 'sauber' : 'hart') : 'keine Landung', 'sauber, kein Sturz', !!(a.land && a.land.clean && !a.c), a.land ? `Nicken ${a.land.dPitch.toFixed(0)}°` : '');
  const y = airLand(0.2, 0, 30, 8);
  row('Landung 30 Grad quer zur Flugrichtung', y.c ? y.c.why : y.land ? (y.land.clean ? 'sauber' : 'hart') : 'keine Landung', 'sauber, kein Sturz', !!(y.land && y.land.clean && !y.c), y.land ? `Gieren ${y.land.dYaw.toFixed(0)}°` : '');
}
{
  const b = bike(slope(0.25), 30 / 3.6);
  const [bf, br] = BRAKE_KEYS.both;
  const r = run(b, () => ({ ...IDLE(), brakeF: bf, brakeR: br }), 8, (t, bb) => bb.speed < 0.3 || bb.crashed > 0);
  const c = crashOf(r);
  row('Beide Bremsen aus 30 km/h, 25 % Gefälle, Gewicht Mitte', c ? c.why : `steht nach ${(-b.pos.z).toFixed(1)} m`, 'kein Sturz', !c);
}
{
  const b = bike(slope(0.25), 0);
  b.pos.y += 0.5; b.pitch = 30 / DEG; b.pitchV = 0; b.grounded = false; b.airTime = 0.2;
  b.vel.set(0, 8 * Math.sin(30 / DEG), -8 * Math.cos(30 / DEG));
  const r = run(b, () => IDLE(), 3);
  const land = r.ev.find((e) => e.type === 'land'), c = crashOf(r);
  row('Luft ohne Eingabe, 30-Grad-Kante, 25 % Gefälle', land ? `Nicken zur Fläche ${land.dPitch.toFixed(0)}° nach ${land.airTime.toFixed(2)} s` : 'keine Landung', 'höchstens 15 Grad zur Fläche', !!(land && Math.abs(land.dPitch) <= 15), c ? 'danach: ' + c.why + ' (Aufprall, kein Winkelfehler)' : '');
}

// ---------------------------------------------------------------- 8 Kosten je Spielbild
{
  const b = bike(slope(0.15), 8);
  const N = 20000;
  const t0 = process.hrtime.bigint();
  for (let k = 0; k < N; k++) { b.step(DT, { ...IDLE(), steer: Math.sin(k * 0.01) }); b.events.length = 0; if (b.crashed > 0) b.reset(-b.pos.z, 0, 0); }
  const us = Number(process.hrtime.bigint() - t0) / 1000 / N;
  row('Rechenzeit je Spielschritt (zwei Teilschritte, Node)', `${us.toFixed(1)} µs`, 'unter 1 ms je Bild', us < 500, 'je Bild laufen 1 bis 2 Spielschritte');
}

// ---------------------------------------------------------------- Ausgabe
const w0 = Math.max(...rows.map((r) => r.name.length)), w1 = Math.max(...rows.map((r) => r.ist.length)), w2 = Math.max(...rows.map((r) => r.ziel.length));
console.log('\nFahrradphysik: Ist gegen Ziel\n');
for (const r of rows) console.log(`${r.ok ? 'OK  ' : 'NEIN'}  ${r.name.padEnd(w0)}  ${r.ist.padEnd(w1)}  ${r.ziel.padEnd(w2)}  ${r.note}`);
const bad = rows.filter((r) => !r.ok).length;
console.log(`\n${rows.length - bad} von ${rows.length} im Zielband`);
process.exitCode = bad ? 1 : 0;
