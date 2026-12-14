// Flüsse (Noah, 14.12.: „sollen realistisch sein“): Unter einem Fluss-Double (Rotfels) quert ein Bach den Trail.
// Am Trail ist er so schmal wie die Lücke des Sprungs und gerade, weiter weg wird er breiter, schlängelt sich und
// fließt schräg bergab: von oben aus dem Hang heran, unten wieder hinaus. Der Spiegel fällt in Becken und kleinen
// Stufen (Kaskaden), die Ufer sind flach mit Kies; auf der Talseite hält ein Uferwall das Wasser. Er endet vor
// anderen Wegen und vor hohen Wänden. Reine Rechnung (Node, Spiel, Hintergrund-Thread).
import { smoothstep, mulberry32 } from '../mathutil.js';

const LMAX = 120;   // größte Länge je Seite (m)
const STEP = 2;
const PAD = 14;     // Tabelle des Spiegels reicht so weit über die Enden

const sm = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const terr = (q, S) => { const f = q / S, i = Math.floor(f); return (i + smoothstep(0.78, 1, f - i)) * S; };

export function makeRivers(line, where, hill) {
  const list = [];
  let scanned = 0;
  const base = (x, z) => line.at(line.sAtZ(z)).y;   // Hang ohne Relief

  /** Mittellinie über a (m quer zum Trail): ab dem Brückenende schräg bergab (k) und geschwungen. */
  const ramp = (x) => (x <= 0 ? 0 : x < 10 ? (x * x) / 20 : x - 5);
  const meander = (R, a) => {
    const w = smoothstep(R.near, R.near + 20, Math.abs(a));
    return R.k * Math.sign(a) * ramp(Math.abs(a) - R.near) + R.Am * (Math.sin(a / R.lam + R.ph) - Math.sin(R.ph)) * w;
  };
  const point = (R, a) => { const m = meander(R, a); return { x: R.Cx + R.Ax * a + R.Nx * m, z: R.Cz + R.Az * a + R.Nz * m }; };
  /** Wasserspiegel aus der Tabelle (je Meter). */
  const wyAt = (R, a) => {
    const t = Math.max(0, Math.min(R.wt.length - 1.001, a + R.Ln + PAD)), i = Math.floor(t), f = t - i;
    return R.wt[i] + (R.wt[i + 1] - R.wt[i]) * f;
  };

  function build(f) {
    const G = f.gap, T = f.p.T, sC = f.sLip + T / 2;
    line.ensure(sC + 260);
    const c = line.at(sC), n2 = line.at(sC + 1);
    let Nx = n2.x - c.x, Nz = n2.z - c.z;
    const nl = Math.hypot(Nx, Nz); Nx /= nl; Nz /= nl;
    if (G.fy === undefined) G.fy = line.at(f.sLip + T).y - G.depth;
    const r = mulberry32(line.seed * 9173 + Math.round(f.sLip * 10) + 3);
    const R = {
      f, sC, Cx: c.x, Cz: c.z, Ax: Math.cos(c.heading), Az: Math.sin(c.heading), Nx, Nz, near: G.b1 + 1.5,
      wy0: G.fy + 0.7, dep: 0.7, hw0: Math.max(0.5, T / 2 - 1.3),
      hwF: 3 + r() * 2.4, Am: 2 + r() * 4, lam: 8 + r() * 6, ph: r() * Math.PI * 2,
      k: (0.5 + r() * 0.35) * (r() < 0.5 ? -1 : 1), S: 0.5 + r() * 0.5, Ln: LMAX, Lp: LMAX,
    };
    // Spiegel je Meter: am Trail eben, sonst mit dem Hang, in Becken und Stufen
    R.wt = new Float32Array(2 * (LMAX + PAD) + 1);
    const b0 = [-1, 1].map((sg) => { const P = point(R, sg * R.near); return base(P.x, P.z); });
    for (let i = 0; i < R.wt.length; i++) {
      const a = i - LMAX - PAD;
      if (Math.abs(a) <= R.near) { R.wt[i] = R.wy0; continue; }
      const P = point(R, a), d = base(P.x, P.z) - b0[a < 0 ? 0 : 1];
      R.wt[i] = R.wy0 + Math.sign(d) * terr(Math.abs(d), R.S);
    }
    // Länge je Seite: vor anderen Wegen (anderer Abschnitt, Zweig) und vor Wänden über 10 m enden
    for (const sg of [-1, 1]) {
      let last = R.near;
      for (let a = R.near + STEP; a <= LMAX; a += STEP) {
        const P = point(R, sg * a), W = where(P.x, P.z);
        const other = W.path !== line || Math.abs(W.s - sC) > 30;
        if (other && W.out < R.hwF + 12) break;
        if (hill(P.x, P.z, 20) - wyAt(R, sg * a) > 10) break;
        last = a;
      }
      if (sg < 0) R.Ln = last; else R.Lp = last;
    }
    // Tabelle beginnt bei -LMAX: auf die echte Länge umrechnen
    const off = LMAX - R.Ln;
    R.wt = R.wt.slice(off, off + Math.ceil(R.Ln + R.Lp) + 2 * PAD + 1);
    R.flow = wyAt(R, R.Lp) < wyAt(R, -R.Ln) ? 1 : -1;   // Fließrichtung längs a
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let a = -R.Ln; a <= R.Lp; a += STEP) {
      const P = point(R, a);
      x0 = Math.min(x0, P.x); x1 = Math.max(x1, P.x); z0 = Math.min(z0, P.z); z1 = Math.max(z1, P.z);
    }
    const m = R.hwF + 22;
    R.box = [x0 - m, x1 + m, z0 - m, z1 + m];
    return R;
  }

  function scan() {
    const F = line.features;
    for (; scanned < F.length; scanned++) { const f = F[scanned]; if (f.gap && !f.gap.chasm) list.push({ f, R: null }); }
  }
  const get = (e) => e.R || (e.R = build(e.f));

  const a0 = (dx, dz, R) => dx * R.Ax + dz * R.Az;
  /** Lage zu einem Fluss: a längs, d quer zur Mittellinie, Halbbreite, Spiegel, Wassertiefe, Ende. */
  function local(R, x, z) {
    const dx = x - R.Cx, dz = z - R.Cz;
    let a = dx * R.Ax + dz * R.Az;
    if (a < -R.Ln - 14 || a > R.Lp + 14) return null;
    // nächster Punkt der Mittellinie (Newton), damit Ufer und Wasserband denselben Spiegel sehen
    const o = dx * R.Nx + dz * R.Nz, e = 0.25;
    for (let it = 0; it < 3; it++) {
      const m = meander(R, a), dm = (meander(R, a + e) - meander(R, a - e)) / (2 * e);
      a += ((a0(dx, dz, R) - a) + (o - m) * dm) / (1 + dm * dm);
    }
    const m = meander(R, a), d = Math.hypot(a0(dx, dz, R) - a, o - m), aa = Math.abs(a), L = a < 0 ? R.Ln : R.Lp;
    if (a < -R.Ln - 10 || a > R.Lp + 10) return null;
    const wide = smoothstep(R.near, R.near + 15, aa);
    // am Ende schmal und flach, wie eine Quelle in einer Rinne
    const end = L >= LMAX ? 1 : 1 - smoothstep(L - 15, L + 4, aa);
    const hw = (R.hw0 + (R.hwF - R.hw0) * wide) * (0.35 + 0.65 * end);
    return { a, d, hw, wy: wyAt(R, a), dep: R.dep * (0.25 + 0.75 * end), wide, fade: 1 - smoothstep(L, L + 8, aa) };
  }

  /** Flüsse in der Nähe von z (Querung höchstens 400 m Strecke entfernt), deren Hülle x, z enthält (in buf). */
  const buf = [];
  function nearby(x, z) {
    scan();
    buf.length = 0;
    if (!list.length) return buf;
    for (const e of list) {
      const R = get(e), B = R.box;
      if (x >= B[0] && x <= B[1] && z >= B[2] && z <= B[3]) buf.push(R);
    }
    return buf;
  }

  const out = { wet: 0 };
  /** Höhe h an x, z (o: Meter außerhalb des Fahrbereichs) mit Flussbett; setzt out.wet (0 trocken, 1 Ufer, 2 Bett). */
  function carve(x, z, h, o) {
    out.wet = 0;
    if (o <= 0 || !line.zones || !line.zones[0] || !line.zones[0].biome) return h;   // Weg oder Rennstrecke
    const N = nearby(x, z);
    for (let i = 0; i < N.length; i++) {
      const R = N[i];
      const L = local(R, x, z);
      if (!L || L.fade <= 0) continue;
      // Ufer am Trail fast senkrecht wie die Lücke, weiter weg flach (bis 9 m bei hohem Ufer)
      const bw = 0.5 + (Math.min(9, Math.max(1.6, (h - L.wy) / 0.5)) - 0.5) * L.wide;
      // Uferwall auf der Talseite: 0,35 m über dem Spiegel, fällt außerhalb mit 30 Prozent ab
      const top = Math.max(h, L.wy + 0.35 - 0.3 * Math.max(0, L.d - L.hw - bw));
      let t;
      // Bett und Ufer schneiden den Spiegel schräg (sonst zackt die Wasserlinie im 1-m-Netz)
      if (L.d < L.hw) { const q = L.d / L.hw; t = L.wy - L.dep * (1 - q * q); }
      else if (L.d < L.hw + bw) { const q = 1 - (L.d - L.hw) / bw; t = L.wy + (top - L.wy) * (1 - q * q); }
      else t = top;
      if (t === h) continue;
      // auf allen Wegen bleibt die Trailhöhe (am eigenen Trail schneidet die Lücke in features.js)
      const k = L.fade * smoothstep(0, 2.5, o);
      h += (t - h) * k;
      if (k > 0.3) out.wet = Math.max(out.wet, L.d < L.hw ? 2 : L.d < L.hw + Math.max(1.2, bw * 0.5) ? 1 : 0);
    }
    return h;
  }

  /** Liegt x, z im Flussbett oder auf dem Ufer (plus Rand m)? Dort keine Bäume und Steine. */
  function inside(x, z, m = 1) {
    if (!line.zones || !line.zones[0] || !line.zones[0].biome) return false;
    const N = nearby(x, z);
    for (let i = 0; i < N.length; i++) {
      const L = local(N[i], x, z);
      if (L && L.fade > 0 && L.d < L.hw + 2 + 3 * L.wide + m) return true;
    }
    return false;
  }

  /** Wasserbänder der Flüsse, deren Querung zwischen s0 und s1 liegt: Reihen je Meter mit Mitte, Querrichtung,
   *  Halbbreite (bis unter das Ufer), Spiegel und Gefälle. */
  function ribbons(s0, s1) {
    line.ensure(s1 + 20);
    scan();
    const res = [];
    for (const e of list) {
      if (e.f.sLip < s0 || e.f.sLip >= s1) continue;
      const R = get(e), rows = [];
      for (let a = -R.Ln - 4; a <= R.Lp + 4; a += 1) {
        const P = point(R, a), Q = point(R, a + 0.5), tx = Q.x - P.x, tz = Q.z - P.z, tl = Math.hypot(tx, tz);
        const L = local(R, P.x, P.z);
        if (!L) continue;
        rows.push({ a, x: P.x, z: P.z, y: L.wy, cx: -tz / tl, cz: tx / tl, hw: L.hw + 0.7, slope: Math.abs(wyAt(R, a + 0.5) - wyAt(R, a - 0.5)) });
      }
      res.push({ R, rows, flow: R.flow });
    }
    return res;
  }

  return { carve, out, inside, ribbons };
}
