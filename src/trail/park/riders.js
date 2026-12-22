// Andere Radfahrer im Scirotrail (v26): fahren die Trails mit eigenem Tempo hinunter und stören nie. Kommt der Spieler
// näher, fahren sie am Rand langsamer weiter (v28, vorher blieben sie dort stehen) und lassen ihn vorbei. Keine Kollision, nur Darstellung. Ohne THREE.
import { mulberry32 } from '../../mathutil.js';
import { bypassAt } from '../features.js';
import { PUMP } from './skillpark.js';

const V = { flow: 7.5, sprung: 8.5, wald: 4.6, drop: 5.5, holz: 5.5, kehren: 4.5, platten: 5.5, alm: 8, mega: 9 };
export const NEAR_BACK = 60, NEAR_FRONT = 22;   // Spieler so nah dahinter oder davor: ausweichen

export class Riders {
  /** n Fahrer auf den Trails, dazu einer am Pumptrack; ground(x, z, y): Fahrbahnhöhe samt Holz. */
  constructor(line, ground, n = 14) {
    this.line = line; this.ground = ground;
    const r = mulberry32(line.seed * 31 + 91);
    this.list = Array.from({ length: n }, (_, i) => {
      const t = line.trails[i % line.trails.length], a = (t.stripA ?? 0) + 25, b = (t.stripB ?? t.end) - 20;
      return { id: i, t, a, b, s: a + r() * (b - a), v: 0, pace: 0.82 + r() * 0.3, u: 0, aside: 0, side: r() < 0.5 ? -1 : 1, wait: 0, x: 0, y: 0, z: 0, vy: 0, heading: 0, pitch: 0, lean: 0, roll: 0, crank: 0, cw: 0, push: 0, squat: 0, look: 0, air: false, seed: 400 + i, fresh: true };
    });
    this.list.push({ id: n, pump: true, s: 0, v: 0, pace: 0.8, u: 0, aside: 0, side: 1, wait: 0, x: 0, y: 0, z: 0, vy: 0, heading: 0, pitch: 0, lean: 0, roll: 0, crank: 0, cw: 0, push: 0, squat: 0, look: 0, air: false, seed: 470, fresh: true });
    this.update(1 / 60, null);
  }

  /** Lage auf dem Oval des Pumptracks bei Strecke s (im Kreis). */
  oval(s) {
    const L = PUMP.x1 - PUMP.x0, R = (PUMP.sB - PUMP.sA) / 2, C = Math.PI * R, T = 2 * (L + C);
    s = ((s % T) + T) % T;
    let x, q, h;   // q = Strecke talwärts, h = Blick (0 bergab ist -z)
    if (s < L) { x = PUMP.x0 + s; q = PUMP.sA; h = Math.PI / 2; }
    else if (s < L + C) { const a = (s - L) / R; x = PUMP.x1 + Math.sin(a) * R; q = PUMP.sA + R - Math.cos(a) * R; h = Math.PI / 2 - a; }
    else if (s < 2 * L + C) { x = PUMP.x1 - (s - L - C); q = PUMP.sB; h = -Math.PI / 2; }
    else { const a = (s - 2 * L - C) / R; x = PUMP.x0 - Math.sin(a) * R; q = PUMP.sB - R + Math.cos(a) * R; h = -Math.PI / 2 - a; }
    return { x, z: -q, heading: h };
  }

  /** Bewegung von Beinen und Körper: treten, wenn Tempo fehlt oder es flach ist, sonst rollen; Hocke in Luft und Steilem. */
  body(r, dt, vT, me, d) {
    r.roll = (r.roll + r.v * dt / 0.37) % 6283.185;
    const tread = !r.air && r.v > 0.6 && r.pitch > -0.2 && (r.v < vT * 0.97 || Math.sin(r.s * 0.11 + r.id * 2) > -0.2), k = 1 - Math.exp(-dt * 5);
    r.push += ((tread ? 1 : 0) - r.push) * k;
    if (tread) r.cw += (Math.min(9, Math.max(4.5, r.v / 0.37 / 2.4)) - r.cw) * k;
    else { const T = Math.PI * 2, tgt = Math.ceil((r.crank - 0.6) / T) * T; r.cw += ((tgt - r.crank) * 4 - r.cw) * k; }   // ausrollen: Pedale waagrecht
    r.crank += Math.max(0, r.cw) * dt;
    const sq = r.air ? 0.75 : Math.min(1, Math.max(0, -r.pitch * 1.6) + r.v / 30 + Math.abs(r.lean) * 0.4) * (1 - 0.6 * r.push);
    r.squat += (sq - r.squat) * k;
    const near = me && d < 14 && r.aside ? 0.5 * Math.sign(r.u || 1) : 0;   // Blick zum Spieler, der vorbeifährt
    r.look += (near + r.lean * 0.6 - r.look) * k * 0.6;
  }

  /** me: { x, z, path, s } des Spielers oder null. */
  update(dt, me) {
    dt = Math.min(dt, 0.05);
    if (dt <= 0) return;
    for (const r of this.list) {
      const d = me ? Math.hypot(me.x - r.x, me.z - r.z) : 1e9;
      let p, vT, off;
      if (r.pump) {
        const inside = me && me.x > PUMP.x0 - 12 && me.x < PUMP.x1 + 12 && -me.z > PUMP.sA - 10 && -me.z < PUMP.sB + 10;
        r.aside = inside ? 1 : 0;
        p = this.oval(r.s); vT = r.aside ? 3 : 4.6; off = r.aside ? -3.2 : 0;
      } else {
        // ausweichen: gleicher Trail und der Spieler kommt von hinten oder steht knapp davor; sonst reine Nähe
        const same = me && me.path === r.t, gap = same ? r.s - me.s : 1e9;
        const close = d < 16 || (same && gap > -NEAR_FRONT && gap < NEAR_BACK);
        if (close) { if (!r.aside) r.side = same && me.u > 0 ? -1 : r.side; r.aside = 1; r.wait = 1.5; } else if ((r.wait -= dt) <= 0) r.aside = 0;
        if (r.s >= r.b) {   // unten: kurz stehen, dann oben neu losfahren, wenn es niemand sieht
          r.v = 0; r.rest = (r.rest ?? 6) - dt;
          if (r.rest <= 0) { const q = r.t.at(r.a); if (!me || (d > 120 && Math.hypot(me.x - q.x, me.z - q.z) > 140)) { r.s = r.a; r.rest = 6 + r.id; r.fresh = true; } }
        }
        p = r.t.at(r.s);
        const b = bypassAt(r.t, r.s), q = r.t.at(Math.min(r.b, r.s + 6)), bend = Math.abs(Math.atan2(Math.sin(q.heading - p.heading), Math.cos(q.heading - p.heading))) / 6;
        vT = r.s >= r.b ? 0 : (V[r.t.zoneAt(r.s).kind] ?? 6) * r.pace / (1 + bend * 5);
        off = 0;
        if (r.aside) { off = r.side * ((b ? Math.max(p.width / 2, r.side > 0 ? b.right : b.left) : p.width / 2) + 0.95); vT = Math.max(2.4, vT * 0.6); }
      }
      r.v += Math.max(-6 * dt, Math.min(2.2 * dt, vT - r.v));
      r.u += Math.max(-2.6 * dt, Math.min(2.6 * dt, off - r.u));
      r.s += r.v * dt;
      const c = Math.cos(p.heading), sn = Math.sin(p.heading);
      const x = p.x + c * r.u, z = p.z + sn * r.u, g = this.ground(x, z, r.fresh ? 1e9 : r.y + 1), h = p.heading;
      // Boden folgt, über Kanten fliegt der Fahrer mit Schwerkraft weiter
      const fx = sn, fz = -c, g1 = this.ground(x + fx * 1.25, z + fz * 1.25, g + 1), slope = Math.atan2(g1 - g, 1.25);
      if (r.fresh) { r.y = g; r.vy = 0; r.fresh = false; }
      r.vy -= 9.81 * dt; r.y += r.vy * dt;
      r.air = r.y > g + 0.04;
      if (!r.air) { r.vy = Math.max(Math.tan(slope) * r.v, -12); r.y = g; }
      const pT = r.air ? Math.atan2(r.vy, Math.max(2, r.v)) : slope, k = 1 - Math.exp(-dt * 9);
      r.pitch += (Math.max(-0.9, Math.min(0.7, pT)) - r.pitch) * k;
      const w = Math.atan2(Math.sin(h - r.heading), Math.cos(h - r.heading));
      r.lean += (Math.max(-0.6, Math.min(0.6, Math.atan(r.v * (w / dt) / 9.81))) - r.lean) * k * 0.5;
      r.heading = h; r.x = x; r.z = z;
      this.body(r, dt, vT, me, d);
    }
  }
}
