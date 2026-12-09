// Feste Rennstrecke: gleiche Schnittstelle wie TrailLine, aber Abschnitte, Richtungsverlauf, Anlieger und Hindernisse
// kommen aus einem Plan (src/trail/courses/*.js) statt aus dem Zufall. Gelände, Grafik und Physik bleiben gleich.
import { TrailLine } from './line.js';
import { buildFeature } from './features.js';
import { mulberry32, clamp, smoothstep } from '../mathutil.js';

const DEG = Math.PI / 180;
// Plan nennt die Kante; buildFeature erwartet den Anfang des Hindernisses (Sprünge 6 m, Drops 3 m davor)
const LIP_OFF = { table: 6, double: 6, stepdown: 6, drop: 3, step: 3 };
const SURF = { roots: 'wurzel', slab: 'fels', deck: 'holz' };
// Auf den großen Kanten der Strecke hebt das Rad mit vollem Kantentempo ab (Bot gemessen 8.12.: Landepunkte passen zu kv 1,0)
const KV = 1;

export class CourseLine extends TrailLine {
  constructor(plan) {
    super(plan.seed);
    this.plan = plan;
    this.desc = { course: plan.id };
    this.worldSeed = 0; this.valleyOff = 0;   // Rennstrecke: immer dieselbe Kulisse
    this.end = plan.finish;
    let s = 0;
    const n = plan.zones.length;
    this.zones = plan.zones.map((z, i) => {
      const o = { i, kind: z.kind, diff: z.diff, name: z.name, len: z.len, s0: s, s1: i === n - 1 ? 1e9 : s + z.len, spec: z };
      s += z.len;
      return o;
    });
    this.zp = plan.zones.map((z) => ({ grade: z.grade, width: z.width, relief: z.relief ?? 1, undul: 0 }));
    this.ctl = { zone: -1, k: 0, left: 0 };
    this.featZone = Infinity;   // keine Zufallshindernisse
    this.ensure(plan.finish + 300);
    this._place();
  }

  _zonesTo() {}   // Abschnitte stehen fest

  ensure(sMax) { while (this.fin < sMax + 2) this._generate(64); }

  /** Richtung folgt dem Plan: je Teilstück [Meter, Zielrichtung in Grad], Drehrate höchstens 1/Radius. */
  _stepHeading(s, h) {
    const zi = this._zoneIdx(s), z = this.zones[zi], c = this.ctl, P = z.spec.path || [[1e9, 0]];
    if (c.zone !== zi) { c.zone = zi; c.k = 0; c.left = P[0][0]; }
    while (c.left <= 0 && c.k < P.length - 1) c.left += P[++c.k][0];
    c.left -= 1;
    const R = z.spec.radius || 20;
    return h + clamp((P[c.k][1] * DEG - h) * 0.5, -1 / R, 1 / R);
  }

  _bankRaw(s) {
    const z = this.zoneAt(s);
    if (!z.spec.berm) return 0;
    const kap = (this.H[s + 1] - this.H[Math.max(0, s - 1)]) / (s === 0 ? 1 : 2), v = z.spec.vBank || 8;
    return Math.sign(kap) * Math.min(Math.atan((v * v * Math.abs(kap)) / 9.81), 35 * DEG) * smoothstep(0.03, 0.05, Math.abs(kap));
  }

  /** Hindernisse aus dem Plan; ein Sprung, der sich nicht auslegen lässt, ist ein Fehler im Plan. */
  _place() {
    const out = this.plan.features.map((d, i) => {
      const zone = this.zoneAt(d.s), rnd = mulberry32(this.plan.seed * 31 + i * 977 + 5);
      const f = buildFeature(d.type, d.s - (LIP_OFF[d.type] || 0), this, zone, rnd, { kv: KV, ...d });
      if (!f) throw new Error(`${this.plan.id}: ${d.type} bei ${d.s} m lässt sich nicht auslegen`);
      const w = this.widthAt(f.sLip ?? f.s0), bw = 1.2;
      f.bypass = d.side ? { side: d.side, offset: w / 2 + 1.8 + bw / 2, width: bw, s0: f.s0 - 4, s1: f.s1 + 4 } : null;
      f.surface = SURF[d.type] || 'erde';
      if (d.road) f.road = true;
      return f;
    });
    this.features = out.sort((a, b) => a.s0 - b.s0);
  }
}
