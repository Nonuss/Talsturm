// Haltung des Fahrers ohne Browser (in Node getestet): Knochen aus dem GLB, Zwei-Gelenk-IK für Arme und Beine,
// Kurbel, Haltung aus dem Fahrzustand und eine Puppe aus Punkten für den Sturz.
// Modellraum wie im GLB: +y oben, -z vorn, +x rechts, Ursprung Hinterachse (ausgefedert).

// ---------------------------------------------------------------- kleine Vektor- und Quaternion-Rechnung
export const v3 = (x = 0, y = 0, z = 0) => [x, y, z];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const dist = (a, b) => len(sub(a, b));

export function qmul(a, b) {
  const [ax, ay, az, aw] = a, [bx, by, bz, bw] = b;
  return [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
}
export const qinv = (q) => [-q[0], -q[1], -q[2], q[3]];
export function qrot(q, v) {
  const [x, y, z, w] = q, [vx, vy, vz] = v;
  const tx = 2 * (y * vz - z * vy), ty = 2 * (z * vx - x * vz), tz = 2 * (x * vy - y * vx);
  return [vx + w * tx + y * tz - z * ty, vy + w * ty + z * tx - x * tz, vz + w * tz + x * ty - y * tx];
}
export function qaxis(axis, ang) {
  const a = norm(axis), s = Math.sin(ang / 2);
  return [a[0] * s, a[1] * s, a[2] * s, Math.cos(ang / 2)];
}
/** kürzeste Drehung von Richtung a nach Richtung b (beide Einheitsvektoren) */
export function qfromTo(a, b) {
  const d = dot(a, b);
  if (d < -0.999999) {
    const ax = Math.abs(a[0]) < 0.9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0]);
    return qaxis(ax, Math.PI);
  }
  const c = cross(a, b), q = [c[0], c[1], c[2], 1 + d], l = Math.hypot(...q);
  return q.map((x) => x / l);
}
/** Drehung, die das Paar (oben0, rechts0) auf (oben1, rechts1) bringt */
export function qfromFrames(up0, r0, up1, r1) {
  const q1 = qfromTo(norm(up0), norm(up1));
  const rr = qrot(q1, r0);
  const u = norm(up1);
  const a = norm(sub(rr, mul(u, dot(rr, u)))), b = norm(sub(r1, mul(u, dot(r1, u))));
  const ang = Math.atan2(dot(cross(a, b), u), dot(a, b));
  return qmul(qaxis(u, ang), q1);
}
const Y = [0, 1, 0];

// ---------------------------------------------------------------- Skelett
export const BONES = ['Hips', 'Spine', 'Chest', 'Neck', 'Head', 'ShoulderL', 'UpperArmL', 'ForeArmL', 'HandL',
  'ShoulderR', 'UpperArmR', 'ForeArmR', 'HandR', 'ThighL', 'ShinL', 'FootL', 'ThighR', 'ShinR', 'FootR'];

/** Ruhelage aus den Knoten (lokale Lage t, Drehung r, Elternname); Rückgabe mit Kopfpunkt und Drehung im Modellraum */
export function restFromNodes(list) {
  const by = Object.fromEntries(list.map((n) => [n.name, n]));
  const out = {};
  const visit = (name) => {
    if (out[name]) return out[name];
    const n = by[name], par = n.parent && by[n.parent] ? visit(n.parent) : null;
    const head = par ? add(par.head, qrot(par.q, n.t)) : n.t.slice();
    const q = par ? qmul(par.q, n.r) : n.r.slice();
    return (out[name] = { name, parent: par ? n.parent : null, t: n.t.slice(), r: n.r.slice(), head, q });
  };
  for (const n of list) visit(n.name);
  const order = BONES.filter((b) => out[b]);
  const H = (b) => out[b].head;
  const L = {
    thigh: dist(H('ThighL'), H('ShinL')), shin: dist(H('ShinL'), H('FootL')),
    upper: dist(H('UpperArmL'), H('ForeArmL')), fore: dist(H('ForeArmL'), H('HandL')),
  };
  return { bones: out, order, L };
}

// ---------------------------------------------------------------- IK und Kurbel
/** Zwei-Gelenk-IK: Mittelgelenk zwischen a und Ziel t, Knick zur Seite von pole */
export function ik2(a, t, l1, l2, pole) {
  let d = sub(t, a);
  const L = Math.max(Math.abs(l1 - l2) + 1e-3, Math.min(len(d), (l1 + l2) * 0.9995));
  d = norm(d);
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  let p = sub(pole, mul(d, dot(pole, d)));
  if (len(p) < 1e-6) p = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [0, 0, -1];
  return add(add(a, mul(d, x)), mul(norm(p), h));
}

/** Kurbel: dreht beim Treten mit der Trittfrequenz aus dem Tempo, sonst stellt sie sich waagrecht (Grundstellung) */
/** Kurbel mit Schwung (10.12.): Trittfrequenz baut sich in rund 0,15 s auf, beim Aufhören laufen die Beine
 *  kurz nach und die Kurbel pendelt weich in die Grundstellung, rechter Fuß vorn. eff ist die Tretkraft 0 bis 1. */
export class Crank {
  constructor() { this.angle = 0; this.w = 0; this.eff = 0; }
  update(dt, pedalling, speed) {
    this.eff += ((pedalling ? 1 : 0) - this.eff) * (1 - Math.exp(-dt / (pedalling ? 0.12 : 0.25)));
    if (pedalling) {
      const cad = Math.min(14, Math.max(4, speed / 0.37 / 2.6));    // rad/s an der Kurbel (Übersetzung rund 2,6)
      this.w += (cad - this.w) * (1 - Math.exp(-dt / 0.15));
    } else {
      // gedämpfte Feder zur nächsten Grundstellung, die der Schwung erreicht
      const tgt = Math.round((this.angle + this.w * 0.25) / (2 * Math.PI)) * 2 * Math.PI, wn = 6;
      for (let t = dt; t > 1e-6; t -= 1 / 120) {
        const h = Math.min(t, 1 / 120);
        this.w += (wn * wn * (tgt - this.angle) - 2 * wn * this.w) * h;
        this.angle += this.w * h;
      }
      return this.wrap();
    }
    this.angle += this.w * dt;
    return this.wrap();
  }
  wrap() {
    if (this.angle > 1e4) this.angle -= 2 * Math.PI * Math.floor(this.angle / (2 * Math.PI));
    return this.angle;
  }
  /** Wiegen des Rads im Tritt (rad, + kippt nach links): weg vom drückenden Bein, langsam und im Wiegetritt stärker */
  rock(speed) {
    const A = 0.045 + 0.045 * (1 - Math.min(1, Math.max(0, (speed - 4) / 6)));
    return A * this.eff * Math.sin(this.angle + Math.PI / 4);
  }
}

// ---------------------------------------------------------------- Vorwärtskette mit Zielen
/**
 * Setzt alle Knochen von der Wurzel aus. rootPos/rootQ: Kopf und Drehung von Hips im Modellraum.
 * target(name, head) liefert einen Punkt, auf den der Knochen zeigen soll, oder null (folgt dem Elternknochen).
 * Rückgabe: { q, head } je Knochen im Modellraum.
 */
export function solveFK(rest, rootPos, rootQ, target) {
  const q = {}, head = {};
  for (const name of rest.order) {
    const b = rest.bones[name];
    if (!b.parent) { head[name] = rootPos; q[name] = rootQ; continue; }
    head[name] = add(head[b.parent], qrot(q[b.parent], b.t));
    let cand = qmul(q[b.parent], b.r);
    const t = target(name, head[name], q);
    if (t) {
      const d0 = qrot(cand, Y), d1 = sub(t, head[name]);
      if (len(d1) > 1e-6) cand = qmul(qfromTo(d0, norm(d1)), cand);
      if (t.yaw) cand = qmul(qaxis([0, 1, 0], t.yaw), cand);   // Drehung um die Hochachse (Oberkörper)
    }
    q[name] = cand;
  }
  return { q, head };
}

// Fuß auf dem Pedal (wie in tools/blender_rider.py): Ballen seitlich und knapp über der Pedalachse
export const BALL_X = 0.125, BALL_UP = 0.028;

/**
 * Haltung auf dem Rad. bike: { gripL, gripR, pedalL, pedalR } im Modellraum (Griffe gelenkt, Pedale gedreht);
 * bikeRest: dieselben Punkte in Ruhelage; body: { hip:[dx,dy,dz], pitch, roll, head } aus bodyPose().
 */
export function solveRide(rest, bikeRest, bike, body) {
  const B = rest.bones, Lg = rest.L;
  const hipsQ = qmul(qaxis([1, 0, 0], -body.pitch * 0.35), qmul(qaxis([0, 0, 1], body.roll), B.Hips.q));
  const rootPos = add(B.Hips.head, body.hip);
  // Ziele für Hände und Füße aus der Ruhelage mitbewegt
  const ballRest = (s) => add(bikeRest['pedal' + s], [s === 'L' ? -BALL_X : BALL_X, BALL_UP, 0]);
  const ball = (s) => add(bike['pedal' + s], [s === 'L' ? -BALL_X : BALL_X, BALL_UP, 0]);
  const ankleT = {}, wristT = {}, toeT = {};
  for (const s of ['L', 'R']) {
    const b0 = ballRest(s), b1 = ball(s);
    // Ferse leicht nach unten, wenn das Pedal vorn ist (Zug durch die Wade)
    const fwd = -(bike['pedal' + s][2] - (bike.pedalL[2] + bike.pedalR[2]) / 2) / 0.17;
    const heel = qaxis([1, 0, 0], 0.12 * fwd);
    ankleT[s] = add(b1, qrot(heel, sub(B['Foot' + s].head, b0)));
    toeT[s] = add(b1, qrot(heel, [0, -0.004, -0.075]));
    wristT[s] = add(bike['grip' + s], sub(B['Hand' + s].head, bikeRest['grip' + s]));
  }
  // Trick-Pose: Ziele für Füße und Hände zur Pose hin mischen (k von 0 bis 1)
  const tr = body.trick, k = tr && TRICK[tr.kind] ? tr.k : 0;
  const handT = { L: bike.gripL, R: bike.gripR };
  if (k > 0.01) {
    const T = TRICK[tr.kind];
    for (const s of ['L', 'R']) {
      const sg = s === 'L' ? -1 : 1;
      const leg = T.leg && T.leg(s, sg);
      if (leg) {
        const a = add(add(B['Thigh' + s].head, body.hip), leg[0]);
        ankleT[s] = mix(ankleT[s], a, k);
        toeT[s] = mix(toeT[s], add(a, leg[1]), k);
      }
      if (T.lift) {   // Hände über den Griffen schweben lassen
        const g = add(bike['grip' + s], [sg * 0.1, 0.2, 0.04]);
        wristT[s] = mix(wristT[s], add(g, sub(B['Hand' + s].head, bikeRest['grip' + s])), k);
        handT[s] = mix(bike['grip' + s], g, k);
      }
      if (T.arms) {
        const w = add(add(B['UpperArm' + s].head, body.hip), [sg * 0.5, 0.3, 0.1]);
        wristT[s] = mix(wristT[s], w, k);
        handT[s] = mix(bike['grip' + s], add(w, [sg * 0.11, 0.05, 0]), k);
      }
    }
  }
  // Arme: Ellbogen gehen beim Einfedern, Abfangen und in der Luft nach außen und unten (wie beim echten Fahren)
  const flex = Math.max(0, Math.min(1, body.flex || 0));
  const tgt = (name, h, q) => {
    const s = name.slice(-1);
    switch (name) {
      case 'Spine': case 'Chest': {
        const b = B[name], d = qrot(b.q, Y);
        const p = add(h, qrot(qaxis([1, 0, 0], -body.pitch * (name === 'Chest' ? 0.65 : 0.45)), d));
        // Oberkörper dreht leicht mit in die Kurve, die Schultern folgen dem Lenker
        if (name === 'Chest') p.yaw = Math.max(-0.2, Math.min(0.2, -(body.look || 0) * 0.22 + (body.steer || 0) * 0.4));
        return p;
      }
      case 'ShoulderL': case 'ShoulderR': {
        // Schlüsselbein folgt der Hand ein Stück (Schulter zieht vor, wenn der Lenker weit weg ist)
        const b = B[name], d = qrot(qmul(q[b.parent], b.r), Y);
        const Ls = dist(b.head, B['UpperArm' + s].head);
        let dl = sub(wristT[s], add(B['Hand' + s].head, body.hip));
        const n = len(dl);
        if (n > 0.12) dl = mul(dl, 0.12 / n);
        return add(add(h, mul(d, Ls)), mul(dl, 0.22));
      }
      case 'Neck': case 'Head': {
        const d = qrot(B[name].q, Y);
        return add(h, qrot(qaxis([0, 0, 1], -(body.look || 0) * 0.45), qrot(qaxis([1, 0, 0], body.head), d)));
      }
      case 'UpperArmL': case 'UpperArmR':
        return ik2(h, wristT[s], Lg.upper, Lg.fore, [(s === 'L' ? -1 : 1) * (0.35 + 0.35 * flex), 0.35 - 0.15 * flex, 0.45 - 0.1 * flex]);
      case 'ForeArmL': case 'ForeArmR': return wristT[s];
      case 'HandL': case 'HandR': return handT[s];
      case 'ThighL': case 'ThighR':
        { const sg = s === 'L' ? -1 : 1; return ik2(h, ankleT[s], Lg.thigh, Lg.shin, [sg * (0.15 + 1.2 * Math.max(0, sg * (body.knee || 0))), 0.2, -1]); }
      case 'ShinL': case 'ShinR': return ankleT[s];
      case 'FootL': case 'FootR': return toeT[s];
      default: return null;
    }
  };
  const sol = solveFK(rest, rootPos, hipsQ, tgt);
  // Blick in die Kurve: Kopf dreht um die Hochachse zur Innenseite
  const yaw = -Math.max(-0.6, Math.min(0.6, (body.look || 0) * 0.9));
  if (Math.abs(yaw) > 1e-3 && sol.q.Head) sol.q.Head = qmul(qaxis([0, 1, 0], yaw), sol.q.Head);
  return sol;
}

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** Trick-Posen: Knöchelziel relativ zum Hüftgelenk und Richtung zur Fußspitze (Modellraum, -z vorn), Körper */
export const TRICK = {
  // Superman: beide Beine gestreckt nach hinten, Körper flach über dem Rad
  superman: { leg: (s, sg) => [[sg * 0.1, 0.16, 0.82], [0, -0.03, 0.13]], hip: [0, 0.1, -0.12], pitch: 0.55, head: -0.35 },
  // No-Hander: Hände weg vom Lenker, Arme seitlich hoch, Oberkörper aufrecht
  nohander: { arms: true, hip: [0, 0.07, 0.06], pitch: -0.25, head: 0.15 },
  // Can-Can: rechtes Bein über das Oberrohr nach vorn auf die linke Seite
  cancan: { leg: (s) => (s === 'R' ? [[-0.5, -0.12, -0.5], [-0.04, -0.02, -0.12]] : null), hip: [0.05, 0.04, 0], roll: -0.12 },
  // Nac-Nac: linkes Bein über das Hinterrad nach rechts hinten
  nacnac: { leg: (s) => (s === 'L' ? [[0.55, 0.12, 0.55], [0.06, -0.02, 0.1]] : null), hip: [-0.05, 0.06, 0.04], roll: 0.15 },
  // Spezialtricks: Hocke bei Flips (Körper kompakt über dem Rad, Kopf zieht die Drehung)
  tuck: { hip: [0, -0.13, 0.05], pitch: 0.4, head: -0.25 },
  // Tailwhip: beide Füße weg von den Pedalen, Beine seitlich gespreizt, das Rad dreht unter dem Körper
  tailwhip: { leg: (s, sg) => [[sg * 0.42, -0.2, 0.08], [sg * 0.05, -0.03, -0.1]], hip: [0, 0.1, 0.04], pitch: -0.1, head: 0.1 },
  // Barspin: Hände kurz vom Lenker nach oben, der Lenker dreht frei
  barspin: { lift: true, hip: [0, 0.05, 0.02], pitch: -0.08, head: -0.3 },
  // Tabletop: Rad flach zur Seite gedrückt, Körper bleibt oben, Knie zum Rad
  table: { leg: (s, sg) => [[sg * 0.12 + 0.18, -0.42, -0.06], [0.02, -0.02, -0.12]], hip: [0.12, 0.04, 0], roll: 0.35, head: 0.1 },
};

/**
 * Körperhaltung aus dem Fahrzustand (alles schon geglättet oder roh, die Glättung macht der Aufrufer).
 * st: { weight, crouch, pump, air, hop, lean, man } → hip-Versatz, Vorlage, Seitenneigung, Kopf
 */
export function bodyPose(st) {
  const w = st.weight || 0, cr = st.crouch || 0, air = st.air || 0, hop = st.hop || 0;
  // man > 0 Manual: Hüfte weit hinten und tief, Arme gestreckt; man < 0 Nose Manual: Körper über den Lenker
  const mb = Math.max(0, st.man || 0), mf = Math.max(0, -(st.man || 0));
  const ab = st.absorb || 0, ln = st.lean || 0;   // Landung abfangen, Schräglage
  // Pumpen: an der Vorderseite einer Welle einfedern, an der Rückseite das Rad mit gestreckten Beinen wegdrücken
  const pd = Math.max(-0.3, Math.min(0.3, st.pumpD || 0));
  const rk = st.rock || 0, bob = (st.pedE || 0) * 0.012 * (1 - Math.cos(2 * (st.crank || 0) + Math.PI / 2));   // Tritt
  const down = bob + 0.02 + cr * 0.07 + air * 0.06 + hop * 0.1 + (st.pump || 0) + mb * 0.16 - mf * 0.03 + ab * 0.13 - pd * 0.26;
  const tr = st.trick, T = tr && TRICK[tr.kind], k = T ? tr.k : 0, th = (T && T.hip) || [0, 0, 0];
  return {
    // Kurve: das Rad liegt schräger als der Körper, Hüfte leicht nach außen (wie auf losem Boden gefahren)
    hip: [th[0] * k - ln * 0.07 + rk * 0.35, -down + th[1] * k, -w * 0.15 + air * 0.03 + th[2] * k + mb * 0.17 - mf * 0.12 + ab * 0.03 - pd * 0.06],
    pitch: w * 0.16 + cr * 0.1 + air * 0.12 + hop * 0.1 + ((T && T.pitch) || 0) * k + mb * 0.05 + mf * 0.2 + ab * 0.2 + pd * 0.3,
    roll: ln * 0.34 - rk * 0.6 + ((T && T.roll) || 0) * k,
    // Kurve: Kopf bleibt waagrecht und schaut hinein, inneres Knie nach außen
    look: ln, knee: ln * (1 - k), steer: st.steer || 0,
    // Arme beugen: Einfedern, Abfangen, Hocke in der Luft, Manual; Pumpen an der Vorderseite der Welle
    flex: cr * 0.7 + Math.max(0, ab) * 1.1 + air * 0.35 + hop * 0.5 + mf * 0.4 + Math.max(0, -pd) * 0.8 + ((T && T.pitch) ? 0.3 * k : 0),
    head: -(w * 0.16 + cr * 0.1 + air * 0.12 + ab * 0.2) * 0.8 + ((T && T.head) || 0) * k + mb * 0.25 - mf * 0.1,
    trick: tr,
  };
}

// ---------------------------------------------------------------- Puppe für den Sturz
export const RAG = ['HipC', 'Neck', 'HeadT', 'ShL', 'ShR', 'ElL', 'ElR', 'WrL', 'WrR', 'HipL', 'HipR', 'KnL', 'KnR', 'AnL', 'AnR'];
const LIMBS = [['ShL', 'ElL'], ['ElL', 'WrL'], ['ShR', 'ElR'], ['ElR', 'WrR'], ['HipL', 'KnL'], ['KnL', 'AnL'], ['HipR', 'KnR'], ['KnR', 'AnR'],
  ['Neck', 'HeadT'], ['ShL', 'HeadT'], ['ShR', 'HeadT']];
const TORSO = ['HipC', 'Neck', 'ShL', 'ShR', 'HipL', 'HipR'];

/** Gelenkpunkte der Puppe aus einer gelösten Haltung (Modell- oder Weltraum, wie die Eingabe) */
export function ragJoints(sol) {
  const h = sol.head;
  return {
    HipC: h.Spine, Neck: h.Neck, HeadT: add(h.Head, qrot(sol.q.Head, [0, 0.21, 0])),
    ShL: h.UpperArmL, ShR: h.UpperArmR, ElL: h.ForeArmL, ElR: h.ForeArmR, WrL: h.HandL, WrR: h.HandR,
    HipL: h.ThighL, HipR: h.ThighR, KnL: h.ShinL, KnR: h.ShinR, AnL: h.FootL, AnR: h.FootR,
  };
}

/** Punkte mit festen Abständen (Verlet), Boden mit Reibung. ground(x, z, y) liefert die Bodenhöhe.
 *  spin { c, w }: Drehung beim Abwurf (rad/s um die Achse w, Mitte c), damit sich der Körper überschlägt oder abrollt.
 *  Knie beugen nur nach vorn, Ellbogen nicht nach vorn durch; der Rumpf gibt etwas nach. hits: Aufschläge für Staub und Ton. */
export class Ragdoll {
  constructor(joints, vel, spin = null) {
    this.p = RAG.map((n) => joints[n].slice());
    this.o = this.p.map((p) => {
      const v = spin ? add(vel, cross(spin.w, sub(p, spin.c))) : vel;
      return sub(p, mul(v, 1 / 120));
    });
    this.idx = Object.fromEntries(RAG.map((n, i) => [n, i]));
    this.c = [];
    const link = (a, b, k) => this.c.push([this.idx[a], this.idx[b], dist(joints[a], joints[b]), k]);
    const lo = ['HipL', 'HipR', 'HipC'], hi = ['ShL', 'ShR', 'Neck'];
    for (let i = 0; i < TORSO.length; i++) for (let j = i + 1; j < TORSO.length; j++) {
      const a = TORSO[i], b = TORSO[j], bend = (lo.includes(a) && hi.includes(b)) || (hi.includes(a) && lo.includes(b));
      link(a, b, bend && !(a === 'HipC' && b === 'Neck') ? 0.3 : 1);   // Rumpf biegt und dreht sich etwas
    }
    for (const [a, b] of LIMBS) link(a, b, 1);
    // weiche Grenzen gegen Durchknicken: Hand nicht durch die Schulter, Fuß nicht durch die Hüfte
    for (const [a, b] of [['ShL', 'WrL'], ['ShR', 'WrR'], ['HipL', 'AnL'], ['HipR', 'AnR']]) this.c.push([this.idx[a], this.idx[b], dist(joints[a], joints[b]) * 0.55, -1]);
    this.rad = RAG.map((n) => (n === 'HeadT' ? 0.12 : n === 'HipC' ? 0.11 : 0.06));
    this.rest = 0;
    this.hits = [];
    const I = this.idx;
    this.hinges = [[I.HipL, I.KnL, I.AnL, 1], [I.HipR, I.KnR, I.AnR, 1], [I.ShL, I.ElL, I.WrL, -1], [I.ShR, I.ElR, I.WrR, -1]];
  }
  /** Knie nach vorn, Ellbogen nach hinten (s = 1 Knie, -1 Ellbogen), vorn aus dem Becken */
  _hinges() {
    const P = this.p, I = this.idx;
    const r = norm(sub(P[I.HipR], P[I.HipL])), u = norm(sub(P[I.Neck], P[I.HipC])), f = cross(u, r);
    for (const [ia, ib, ic, s] of this.hinges) {
      const A = P[ia], K = P[ib], C = P[ic], ac = sub(C, A), l2 = dot(ac, ac) || 1e-6;
      const t = Math.max(0, Math.min(1, dot(sub(K, A), ac) / l2)), off = sub(K, add(A, mul(ac, t))), d = dot(off, f) * s;
      const min = s > 0 ? 0.03 : -0.02;
      if (d < min) { const m = (min - d) * s * 0.7, O = this.o[ib]; K[0] += f[0] * m; K[1] += f[1] * m; K[2] += f[2] * m; O[0] += f[0] * m; O[1] += f[1] * m; O[2] += f[2] * m; }   // ohne Schwung zu erzeugen
    }
  }
  step(dt, ground) {
    const P = this.p, O = this.o, n = P.length, g = 9.81 * dt * dt;
    let moved = 0;
    const touch = this.touch || (this.touch = new Uint8Array(n));
    for (let i = 0; i < n; i++) {
      const p = P[i], o = O[i];
      const vx = (p[0] - o[0]) * 0.998, vy = (p[1] - o[1]) * 0.998, vz = (p[2] - o[2]) * 0.998;
      o[0] = p[0]; o[1] = p[1]; o[2] = p[2];
      p[0] += vx; p[1] += vy - g; p[2] += vz;
    }
    for (let it = 0; it < 10; it++) {
      for (const [a, b, L, k] of this.c) {
        const pa = P[a], pb = P[b];
        const dx = pb[0] - pa[0], dy = pb[1] - pa[1], dz = pb[2] - pa[2], d = Math.hypot(dx, dy, dz) || 1e-6;
        if (k < 0 && d >= L) continue;                    // Mindestabstand
        const f = (d - L) / d * 0.5 * (k > 0 ? k : 1);
        pa[0] += dx * f; pa[1] += dy * f; pa[2] += dz * f;
        pb[0] -= dx * f; pb[1] -= dy * f; pb[2] -= dz * f;
      }
      if (it % 3 === 0) this._hinges();
      for (let i = 0; i < n; i++) {
        const p = P[i], gy = ground(p[0], p[2], p[1] + 1) + this.rad[i];
        if (p[1] < gy) {
          p[1] = gy;
          const o = O[i], vy = (o[1] - p[1]) / dt;   // Fallgeschwindigkeit (positiv nach unten)
          if (!touch[i] && it === 0 && vy > 2.5 && (i === 0 || i === 2 || i > 8)) this.hits.push({ x: p[0], y: gy - this.rad[i], z: p[2], v: vy });
          touch[i] = 1;
          if (o[1] < p[1] - 1e-4) o[1] += (p[1] - o[1]) * 0.6;   // Aufprall schluckt den Großteil
        }
      }
    }
    // Gleitreibung am Boden wie beim Rad (5,5 m/s² plus Anteil vom Tempo), je Punkt mit Bodenkontakt
    for (let i = 0; i < n; i++) {
      if (!touch[i]) continue;
      touch[i] = 0;
      const p = P[i], o = O[i], vx = (p[0] - o[0]) / dt, vz = (p[2] - o[2]) / dt, sp = Math.hypot(vx, vz);
      if (sp < 1e-4) continue;
      const k = Math.max(0, sp - (7 + 0.3 * sp) * dt) / sp;
      o[0] = p[0] - vx * k * dt; o[2] = p[2] - vz * k * dt;
    }
    for (let i = 0; i < n; i++) moved = Math.max(moved, dist(P[i], O[i]) / dt);
    this.speed = moved;
    return moved;
  }
  joints() { return Object.fromEntries(RAG.map((nm, i) => [nm, this.p[i]])); }
}

/** Knochen nach den Punkten der Puppe (Punkte im Modellraum) */
export function solveRag(rest, J) {
  const B = rest.bones;
  const r0 = ragJoints({ head: Object.fromEntries(Object.entries(B).map(([k, b]) => [k, b.head])), q: Object.fromEntries(Object.entries(B).map(([k, b]) => [k, b.q])) });
  const qT = qfromFrames(sub(r0.Neck, r0.HipC), sub(r0.HipR, r0.HipL), sub(J.Neck, J.HipC), sub(J.HipR, J.HipL));
  const rootQ = qmul(qT, B.Hips.q);
  const rootPos = add(J.HipC, qrot(qT, sub(B.Hips.head, r0.HipC)));
  const T = {
    Spine: J.Neck, Chest: J.Neck, Neck: J.HeadT, Head: J.HeadT,
    ShoulderL: J.ShL, UpperArmL: J.ElL, ForeArmL: J.WrL, ShoulderR: J.ShR, UpperArmR: J.ElR, ForeArmR: J.WrR,
    ThighL: J.KnL, ShinL: J.AnL, ThighR: J.KnR, ShinR: J.AnR,
  };
  return solveFK(rest, rootPos, rootQ, (name) => T[name] || null);
}
