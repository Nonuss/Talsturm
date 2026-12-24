// Fahrradphysik: Rad plus Fahrer, zwei Radkontakte, zwei Teilschritte je 1/120 s, in Node lauffähig.
// heading 0 ist -z.
import * as THREE from 'three';
import { Tumble, crashKind } from './crash.js';

const G = 9.81;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const DEG = Math.PI / 180;

// ---- Werte (Startwerte zum Abstimmen, keine Messwerte)
export const BIKE = {
  mass: 91,  // Fahrer 75 kg plus Rad 16 kg
  inertia: 17,  // Nickträgheit um den Schwerpunkt (kg m²)
  wheelbase: 1.25,
  r: 0.37,  // 29 Zoll
  com: 0.52,  // Schwerpunkt vor der Hinterachse (m), Gewicht neutral
  shift: 0.2,  // Gewichtsverlagerung plus minus (m)
  H: 0.67,  // Schwerpunkt über der Achslinie bei ausgefederter Federung
  travel: [0.17, 0.16],  // Federweg vorn, hinten
  kSpring: [8750, 10850],  // Federrate (N/m), etwa 25 und 30 Prozent Sag
  prog: 5,  // ab 75 Prozent Federweg progressiv
  cComp: [460, 580], cReb: [1050, 1250],  // Dämpfer Druck- und Zugstufe (N s/m)
  knee: 0.4,  // ab hier wird der Dämpfer flacher (m/s)
  riderTorque: 180,  // Zug oder Druck am Lenker (N m)
  kTire: 120000,  // Reifen als steife Feder (N/m)
  cTire: 1400,  // Reifendämpfung, nur bei Durchschlag
  leanMax: 42 * DEG,  // höchste Schräglage (tan 42° = 0,9 < µ Erde fest)
  rMin: 3.5, gripUse: [0.55, 0.78],  // kleinster Radius, Haftungsanteil bei 4 und 10 m/s
  leanTau: 0.14,  // Zeitkonstante der Schräglage (90 Prozent nach rund 0,32 s)
  steerMax: 34 * DEG,  // Lenkwinkel bei direktem Lenken (Kehren in Schritttempo)
  slipTau: 0.03,  // Abbau des Querrutschens (Schräglaufsteifigkeit)
  brakeMax: [1.2, 0.7],  // Bremskraft voll, in Vielfachen des Gewichts
  leverTau: 0.1,  // Zugzeit des Bremshebels (s)
  muRearK: 0.97,  // hinten weniger Seitenhalt: Drift statt Sturz
  slideMu: 0.8,  // Gleitreibung blockiert / Haftung
  pDauer: 350, pKurz: 900, sprintJ: 3200,  // Treten: Dauer, kurz, Vorrat (J)
  driveMax: 520,  // höchste Antriebskraft am Hinterrad (N)
  cda: 0.42,  // Luftwiderstand 0,5 rho cw A (N pro (m/s)²)
  crr: 0.03,  // Rollwiderstand Erde fest
  trailLoss: 0.08,  // Verluste durch Unebenheiten (1/s mal Tempo)
  spin: 7.5,  // Drehrate Luft um die Hochachse (rad/s), ruhiger seit 10.12.
  flip: 9,  // höchste Flip-Rate (rad/s), ein Flip dauert rund 0,8 s
  grip: 1,  // Reifen: Faktor auf die Haftung des Bodens
  hard: 4.5,  // ab diesem Aufprall (m/s) gilt eine Landung als hart
};

/** Rad aus dem Shop: Werte 1 bis 10 (5 = Startrad) werden zu Änderungen an BIKE. Startrad ergibt genau BIKE. */
export function bikeParams(st = {}) {
  const d = (k) => ((st[k] ?? 5) - 5), B = BIKE, o = { ...B };
  // Rollen: weniger Rollwiderstand und Verluste
  o.crr = B.crr * (1 - 0.05 * d('roll')); o.trailLoss = B.trailLoss * (1 - 0.045 * d('roll'));
  // Federweg: mehr Weg bei gleichem Sag, verzeiht härtere Landungen
  const t = 1 + 0.05 * d('travel');
  o.travel = B.travel.map((x) => x * t); o.kSpring = B.kSpring.map((x) => x / t); o.hard = B.hard + 0.3 * d('travel');
  // Wendigkeit: legt schneller um, engere Kehren
  const w = 1 - 0.06 * d('turn');
  o.leanTau = B.leanTau * w; o.rMin = B.rMin * (1 - 0.04 * d('turn')); o.steerMax = B.steerMax * (1 + 0.03 * d('turn'));
  o.gripUse = B.gripUse.map((x) => x * (1 + 0.02 * d('turn')));   // wendige Räder nutzen in der Kurve mehr vom Griff
  o.grip = 1 + 0.02 * d('grip');
  o.spin = B.spin * (1 + 0.05 * d('trick')); o.flip = B.flip * (1 + 0.045 * d('trick'));
  return o;
}

// Bremshebel vorn, hinten für S, dazu einzeln
export const BRAKE_KEYS = { both: [0.27, 0.42], rear: [0, 1], front: [1, 0] };

// Haftung je Boden (Startwerte)
export const GROUND = {
  erde: { name: 'Erde fest', mu: 0.95, muWet: 0.6, crr: 1 },
  lose: { name: 'Erde lose', mu: 0.65, muWet: 0.5, crr: 1.6 },
  wurzel: { name: 'Wurzeln', mu: 0.55, muWet: 0.25, crr: 1 },
  fels: { name: 'Fels', mu: 0.85, muWet: 0.55, crr: 0.8 },
  holz: { name: 'Holz', mu: 0.8, muWet: 0.45, crr: 0.8 },
  gras: { name: 'Gras', mu: 0.6, muWet: 0.4, crr: 2.5 },
};

// Gelände: terrain.js im Spiel, Testböden im Messstand

const tN = new THREE.Vector3(), tT = new THREE.Vector3(), tL = new THREE.Vector3();
const FH = new THREE.Vector3(), FR = new THREE.Vector3(), FF = new THREE.Vector3(), FU = new THREE.Vector3();
const ACC = new THREE.Vector3(), TMP = new THREE.Vector3();
const RIDER_DAMP = 4;   // Dämpfung des Nickens durch den Körper in der Luft (1/s)
const UP = new THREE.Vector3(0, 1, 0);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const ABS_K = 3, LAND_N = 0.5, LAND_G = 0.6, PUMP = 3, GRIP_K = 1.3;   // Landung: Dämpfung, Anteil Aufprall, davon Vortrieb; Pumpen
// Grenzen für einen Landesturz in Grad
const LAND_YAW = 60, LAND_NOSE = 65, LAND_TAIL = 72;
// Abfangen am Boden ab hier (Grad zur Bodenlinie)
const MAN_UP = 26 * DEG, MAN_SLOPE = -24 * DEG, MAN_AIR = 0.6, MAN_HOP = 0.4;   // Manual: Winkel, steilster Hang; bis zu dieser Flugzeit (geschätzt, echt) ist es nur ein Hüpfer, den er übersteht
const CATCH_NOSE = 22 * DEG, CATCH_TAIL = 42 * DEG;
/** Pose aus Shift plus Richtung: hoch Superman, runter No-Hander, links Can-Can, rechts Nac-Nac */
export const POSES = { superman: 'Superman', nohander: 'No-Hander', cancan: 'Can-Can', nacnac: 'Nac-Nac' };
function poseOf(inp) {
  const w = inp.weight || 0, s = inp.steer || 0;
  if (Math.abs(w) < 0.3 && Math.abs(s) < 0.3) return null;
  if (Math.abs(w) >= Math.abs(s)) return w > 0 ? 'superman' : 'nohander';
  return s < 0 ? 'cancan' : 'nacnac';
}

function wheelState() {
  return { s: 0, sv: 0, pen: 0, N: 0, F: 0, Fx: 0, Fy: 0, cap: 0, util: 0, utilS: 0, lock: false, lockT: 0, bottom: false,
    contact: false, offT: 0, touch: 0, touchT: 9, spin: 0, angle: 0, ax: 0, ay: 0, az: 0, nx: 0, ny: 1, nz: 0 };
}

export class BikePhysics {
  constructor(terrain) {
    if (!terrain) throw new Error('BikePhysics braucht ein Gelände');
    this.T = terrain;
    this.B = { ...BIKE };
    this.pos = new THREE.Vector3();        // Schwerpunkt
    this.vel = new THREE.Vector3();
    this.normal = new THREE.Vector3(0, 1, 0);
    this.fwd = new THREE.Vector3(0, 0, -1);
    this.right = new THREE.Vector3(1, 0, 0);
    this.frameFwd = new THREE.Vector3(0, 0, -1);
    this.frameUp = new THREE.Vector3(0, 1, 0);
    this.airStart = new THREE.Vector3();
    this.events = [];
    this.w = [wheelState(), wheelState()];   // 0 vorn, 1 hinten
    this.gs = { glide: 1, turn: 1, pow: 1, trick: 1, grip: 1 };
    this.subSteps = 2;
    this.reset(1);
  }
  setGearStats(m) { this.gs = m || this.gs; }
  /** Rad wechseln (Werte aus bikes.js); B bleibt dasselbe Objekt, Darstellung und Anzeige lesen mit */
  setBike(st) { Object.assign(this.B, bikeParams(st)); }

  // ---- Start, Respawn
  reset(d, x0, heading) {
    const T = this.T, B = this.B;
    const x = x0 === undefined ? T.centerX(d) : x0, z = -d;
    this.heading = heading !== undefined ? heading : Math.atan2(T.centerX(d + 6) - T.centerX(d), 6);
    this.vel.set(0, 0, 0);
    this.pitchV = 0;
    this.lean = 0; this.leanT = 0; this.leanF = 0; this.leanB = 0; this.aF = undefined;
    this.yawRate = 0;
    this.weight = 0;       // geglättete Gewichtsverlagerung -1 hinten bis +1 vorn
    this.crashed = 0; this.tumble = null; this.crashKind = '';
    this.crashWhy = '';
    this.crashPose = 0;
    this.grounded = true;
    this.airTime = 0;
    this.gap = 0;
    this.speed = 0;
    this.aLat = 0; this.skid = 0; this.slip = 0; this.pressure = 1;
    this.pow = 0; this.off = 0; this.sink = 0; this.grind = null; this.onDeck = false;
    this.sprint = B.sprintJ;
    this.landT = 9; this.lastLand = null; this.hard = 0; this.absorbK = 0;
    this.lsT = 0; this.lsV = undefined;
    this.washT = 0; this.endoWhy = '';
    this.frontBrakeT = 0;
    this.hopCool = 0; this.preload = 0; this.hopPrev = false; this.pumpT = 0; this.pumpK = 0; this.flipHold = 0;
    this.airSpin = 0; this.airFlip = 0; this.whip = 0; this.pose = 0; this.poseKind = null; this.poseT = {};
    this.manual = 0; this.manAir = this.manSwing = false; this.manWait = 0; this.manualT = 0; this.manualOff = 0; this.wPrev = 0; this.trickPrev = false;
    this.lev = [0, 0];
    this.dbgT = 0;
    // Lage am Boden: Nicken nach dem Gefälle, Federn im Sag
    const sinH = Math.sin(this.heading), cosH = Math.cos(this.heading);
    const hb = T.ground(x - sinH * 0.6, z + cosH * 0.6, 1e9), hf = T.ground(x + sinH * 0.6, z - cosH * 0.6, 1e9);
    this.pitch = Math.atan2(hf - hb, 1.2);
    const g0 = T.ground(x, z, 1e9);
    const sag = [B.travel[0] * 0.25, B.travel[1] * 0.3];
    for (let i = 0; i < 2; i++) { this.w[i].s = sag[i]; this.w[i].sv = 0; this.w[i].lock = false; this.w[i].lockT = 0; this.w[i].spin = 0; }
    this.pos.set(x, g0 + B.r + B.H - 0.045 + 0.02, z);
    this.airStart.copy(this.pos);
    // kurz einschwingen lassen
    const zero = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false };
    for (let k = 0; k < 90; k++) { this.sub(1 / 240, zero); this.vel.x = 0; this.vel.z = 0; this.vel.y *= 0.5; this.pitchV *= 0.5; }
    this.vel.set(0, 0, 0); this.pitchV = 0;
    this.events.length = 0;
    this.airStart.copy(this.pos);
    this.frame();
  }

  /** Rahmenachsen aus Gieren und Nicken. */
  frame() {
    const ch = Math.cos(this.heading), sh = Math.sin(this.heading), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    FH.set(sh, 0, -ch);
    FR.set(ch, 0, sh);
    FF.set(sh * cp, sp, -ch * cp);
    FU.set(-sh * sp, cp, ch * sp);
    this.frameFwd.copy(FF); this.frameUp.copy(FU);
  }

  // ---- Schritt
  step(dt, inp) {
    const n = this.subSteps, h = dt / n;
    for (let k = 0; k < n; k++) this.sub(h, inp);
    this.out();
  }

  /** Werte für Kamera, Spuren und Anzeige. */
  out() {
    const v = this.vel;
    this.speed = v.length();
    FH.set(Math.sin(this.heading), 0, -Math.cos(this.heading));
    this.fwd.copy(FH).addScaledVector(this.normal, -FH.dot(this.normal)).normalize();
    this.right.crossVectors(this.fwd, this.normal).normalize();
  }

  sub(dt, inp) {
    const B = this.B, T = this.T, M = B.mass, p = this.pos, v = this.vel;
    const surf = T.surface(p.x, p.z);
    const mu = surf.mu * B.grip * (this.gs.grip || 1);
    if (this.crashed > 0) { this.subCrashed(dt); return; }

    // ---- Gewicht (Fahrer verlagert in etwa 0,15 s)
    const wIn = clamp(inp.weight || 0, -1, 1);
    this.weight += (wIn - this.weight) * Math.min(1, dt / 0.15);
    const a = B.com + B.shift * this.weight;            // Schwerpunkt vor der Hinterachse
    const xs = [B.wheelbase - a, -a];   // Achsen längs des Rahmens

    // ---- Tempo in Fahrtrichtung, Schräglage, Gierrate
    FH.set(Math.sin(this.heading), 0, -Math.cos(this.heading));
    FR.set(Math.cos(this.heading), 0, Math.sin(this.heading));
    const vH = v.x * FH.x + v.z * FH.z;   // Tempo waagrecht längs
    const sp = Math.abs(vH);
    const steer = clamp(inp.steer || 0, -1, 1);
    const kb = smooth(2.0, 4.0, sp);   // 0 direkt, 1 über Schräglage
    const onGround = this.w[0].contact || this.w[1].contact;
    this.drift = onGround && !!inp.drift && sp > 3;
    // Eingabe gibt Querbeschleunigung vor
    // Anlieger: Querneigung zur Kurve hin trägt mit
    const sl = onGround ? Math.asin(clamp(this.normal.x * FR.x + this.normal.z * FR.z, -1, 1)) : 0;
    const bIn = clamp(sl * clamp(steer * 3, -1, 1), -0.17, 0.52);
    const gu = B.gripUse, aMax = Math.min((sp * sp) / B.rMin, G * Math.tan(Math.atan((this.drift ? 1.1 : gu[0] + (gu[1] - gu[0]) * smooth(4, 10, sp)) * mu) + bIn));
    const lm = B.leanMax + Math.max(0, bIn);
    // Schräglage = leanF (zum Boden) plus leanB (Querneigung)
    this.leanF += this.lean - this.leanF - this.leanB;   // Eingriffe von außen
    this.aF = (this.aF ?? aMax) + (aMax - (this.aF ?? aMax)) * (1 - Math.exp(-dt / (aMax > (this.aF ?? 0) ? 0.03 : 0.12)));   // Haftung sinkt weich
    this.leanT = onGround ? clamp(Math.atan((steer * this.aF) / G), -lm, lm) * kb : this.lean * 0.98;
    const bG = clamp(sl, -0.52, 0.52);
    const bOld = this.leanB;
    this.leanB += (bG - bOld) * (1 - Math.exp(-dt / (onGround ? 0.1 : 0.4)));
    const fT = this.leanT - this.leanB;
    // Lage zum Boden wächst nur durch abnehmende Querneigung: langsamer hinein
    const slow = Math.abs(fT) > Math.abs(this.leanF) && Math.abs(this.leanB) < Math.abs(bOld) - 1e-5 ? 2.5 : 1;
    this.leanF += (fT - this.leanF) * (1 - Math.exp(-dt / (B.leanTau * slow)));
    if (onGround) this.leanF = clamp(this.leanF, -B.leanMax - 0.1, B.leanMax + 0.1);   // höchstens rund 48 Grad
    this.lean = this.leanF + this.leanB;
    let yaw = 0;
    if (onGround) {
      const yLean = G * Math.tan(this.lean) / Math.max(sp, 2.0);
      const yDir = vH * Math.tan(steer * B.steerMax * (this.gs.turn || 1)) / B.wheelbase;
      yaw = yDir + (yLean - yDir) * kb;
      // Vorderrad am Limit untersteuert, Hinterrad driftet
      const lf = this.loadF ?? 1, uf = 1 + (this.w[0].utilS - 1) * lf, ur = 1 + (this.w[1].utilS - 1) * lf;
      if (uf > 1) yaw /= 1 + (Math.min(uf, 2.5) - 1) * 0.7;
      // Hinterrad über Haftung dreht ein, mit Shift voll
      if (ur > 1 && sp > 4) yaw += Math.sign(this.lean || steer) * smooth(-0.1, 0.1, ur - uf) * (this.drift ? Math.min(1.2, (ur - 1) * 1.6) : Math.min(0.8, (ur - 1) * 1.2));
      // ab 30 Grad Quer lenkt der Fahrer gegen
      const vlat0 = v.x * FR.x + v.z * FR.z;
      const drift = Math.atan2(vlat0, Math.max(1, sp));
      yaw += drift * 2.5 * smooth(25 * DEG, 35 * DEG, Math.abs(drift));
      // Rahmen träge: Gierrate folgt in 0,05 s, springt nie
      yaw = this.yawRate + (yaw - this.yawRate) * (1 - Math.exp(-dt / 0.05));
    } else {
      // Luft: A/D dreht (antippen Whip, halten ganze Drehung); losgelassen dreht der
      // Fahrer zur nächsten Lage in Flugrichtung zurück, in einer Pose nicht
      const vh = Math.hypot(v.x, v.z);
      let dif = 0;
      if (vh > 1) { dif = Math.atan2(v.x, -v.z) - this.heading; dif = Math.atan2(Math.sin(dif), Math.cos(dif)); }
      const st = inp.trick || this.manAir ? 0 : steer;
      // kurzer Hüpfer: Kurve läuft weiter, ab 0,1 s Luft dreht A/D
      const ka = smooth(0.1, 0.25, this.airTime);
      // Controller: rechter Stick legt das Rad bis rund 50 Grad quer, losgelassen kommt es zurück
      const want = this.yawRate * (1 - ka) + (Math.abs(st) > 0.1 ? st * B.spin : clamp((dif + (inp.tweak || 0) * 0.9) * 3.5, -5, 5)) * ka;
      yaw = this.yawRate + (want - this.yawRate) * Math.min(1, (Math.abs(st) > 0.1 ? 5 : 8) * dt);
      if (Math.abs(this.airSpin) < Math.PI) this.whip = Math.max(this.whip, Math.abs(dif));
      this.airSpin += yaw * dt;
    }
    this.yawRate = yaw;
    this.heading += yaw * dt;
    this.frame();

    // ---- Räder: Kontakt, Federung, Radlast
    ACC.set(0, -G * M, 0);                                // Summe der Kräfte (N)
    let tau = 0;   // Nickmoment, + Nase hoch
    const r = B.r;
    let contacts = 0;
    for (let i = 0; i < 2; i++) {
      const W = this.w[i];
      const x = xs[i];
      // Achse bei ausgefederter Federung
      const ax = p.x + FF.x * x - FU.x * B.H, ay = p.y + FF.y * x - FU.y * B.H, az = p.z + FF.z * x - FU.z * B.H;
      // Radius-Filter: Achshöhe, bei der der Reifen aufliegt
      let need = -1e9;
      for (let k = -2; k <= 2; k++) {
        const u = k * 0.4 * r;
        const g = T.ground(ax + FH.x * u, az + FH.z * u, ay);
        const hN = g + Math.sqrt(r * r - u * u);
        if (hN > need) need = hN;
      }
      W.need = need; W.hx = ax; W.hz = az;   // Bodenlinie für die Sturzregel
      T.normal(ax, az, ay, tN);
      const beta = Math.max(0.3, FU.y * tN.y);            // Achse entlang des Federwegs gegen die Bodennormale
      const P0 = (need - ay) * tN.y;                        // Einfederung des Reifens bei ausgefederter Federung
      const T0 = B.travel[i], ks = B.kSpring[i] * (this.gs.susp || 1);
      const sNow = W.s;
      const spr = (s) => ks * s + (s > 0.75 * T0 ? B.prog * ks * (s - 0.75 * T0) : 0);
      const kEff = ks + (sNow > 0.75 * T0 ? B.prog * ks : 0);
      const pen0 = P0 - beta * sNow;
      let sv;
      const kt = B.kTire;
      // implizit: Reifen - Feder = Dämpfer(sv)
      const solve = (A, K) => {
        // nach Sprüngen dämpfen die Beine mit (klingt in 0,35 s ab)
        const ab = 1 + this.absorbK * Math.exp(-this.landT / 0.35), cc = B.cComp[i] * ab, cr = B.cReb[i] * (1 + (ab - 1) * 0.6), kn = B.knee * ab;
        let s1 = A / (K + (A >= 0 ? cc : cr));
        if (Math.abs(s1) <= kn) return s1;
        const sg = Math.sign(s1), c = sg > 0 ? cc : cr, c2 = c / 3;
        return (A - sg * kn * (c - c2)) / (K + c2);
      };
      if (pen0 > 0) {
        sv = solve(kt * beta * pen0 - spr(sNow), (kt * beta * beta + kEff) * dt);
        if (P0 - beta * (sNow + sv * dt) < 0) sv = solve(-spr(sNow), kEff * dt);
      } else sv = solve(-spr(sNow), kEff * dt);
      let s = sNow + sv * dt;
      W.bottom = false;
      if (s >= T0) { s = T0; sv = 0; W.bottom = true; }
      if (s < 0) { s = 0; sv = 0; }
      W.s = s; W.sv = sv;
      const pen = P0 - beta * s;
      W.pen = pen;
      let F = 0;
      if (pen > 0) {
        F = kt * pen * beta;
        if (W.bottom) F = Math.max(0, F + B.cTire * (-(v.x * tN.x + v.y * tN.y + v.z * tN.z)));
        contacts++;
      }
      if (pen > 0 && !W.contact && W.offT > 0.1) {
        // Rad setzt auf: Aufprall entlang der Bodennormale
        const vy = v.y + this.pitchV * x * Math.cos(this.pitch);
        W.touch = Math.max(0, -(v.x * tN.x + vy * tN.y + v.z * tN.z));
        W.touchT = 0;
        this.touchdown(i);
      }
      W.offT = pen > 0 ? 0 : W.offT + dt;
      W.touchT += dt;
      W.contact = pen > 0;
      W.N = pen > 0 ? F / beta : 0;
      W.F = F;
      W.nx = tN.x; W.ny = tN.y; W.nz = tN.z;
      // Achse und Aufstandspunkt (für Darstellung und Moment)
      W.ax = ax + FU.x * s; W.ay = ay + FU.y * s; W.az = az + FU.z * s;
      // Federkraft längs am Rahmen, quer an der Normale (Anlieger trägt)
      const D = this.manual ? tN : TMP.copy(FU).addScaledVector(FR, tN.x * FR.x + tN.z * FR.z).normalize();
      ACC.addScaledVector(D, F);
      const rx = (W.ax - p.x) * FH.x + (W.az - p.z) * FH.z, ry = W.ay - p.y;
      const fx = F * (D.x * FH.x + D.z * FH.z), fy = F * D.y;
      tau += rx * fy - ry * fx;
    }
    const grounded = contacts > 0;
    // Nase schon weit unten: nicht weiter nach vorn drücken
    const relW = grounded ? wrap(this.pitch - this.refSlope()) : 0;
    if (grounded && !this.manual) tau -= this.weight * B.riderTorque * (this.weight > 0 ? 1 - smooth(6 * DEG, 16 * DEG, -relW) : 1);

    // ---- Längskräfte: Treten, Bremsen, Rollen; Blockieren
    tN.set(0, 0, 0);
    for (const W of this.w) if (W.contact) { tN.x += W.nx * W.N; tN.y += W.ny * W.N; tN.z += W.nz * W.N; }
    if (grounded) tN.normalize(); else T.normal(p.x, p.z, p.y, tN);
    this.normal.lerp(tN, Math.min(1, dt * 30)).normalize();
    tT.copy(FH).addScaledVector(tN, -FH.dot(tN)).normalize();     // Längsrichtung auf dem Boden
    tL.crossVectors(tT, tN).normalize();                            // quer (rechts)
    const vL = v.dot(tT), vLat = v.dot(tL);
    // Treten: Leistung durch Tempo, kurz mehr aus dem Vorrat
    const ped = clamp(inp.pedal || 0, 0, 1);
    let drive = 0;
    if (ped > 0 && this.w[1].contact) {
      const extra = this.sprint > 0 ? B.pKurz - B.pDauer : 0;
      const P = (B.pDauer + extra) * ped * (1 - smooth(13.5, 16.5, vL));
      drive = Math.min(B.driveMax * ped, P / Math.max(vL, 1.5));
      this.sprint = Math.max(0, this.sprint - extra * ped * dt);
    } else this.sprint = Math.min(B.sprintJ, this.sprint + 120 * dt);
    // Bremshebel zieht in rund 0,1 s
    const lev = this.lev;
    lev[0] += (clamp(inp.brakeF || 0, 0, 1) - lev[0]) * Math.min(1, dt / B.leverTau);
    lev[1] += (clamp(inp.brakeR || 0, 0, 1) - lev[1]) * Math.min(1, dt / B.leverTau);
    this.frontBrakeT = lev[0] > 0.3 ? this.frontBrakeT + dt : 0;
    const sgn = vL >= 0 ? 1 : -1;
    let fxSum = 0;
    // Hinterrad kommt hoch: Vorderbremse etwas auf (Stoppie statt Überschlag)
    const relB = grounded ? wrap(this.pitch - this.refSlope()) : 0;
    const endo = 1 - 0.7 * smooth(18 * DEG, 30 * DEG, -relB);
    for (let i = 0; i < 2; i++) {
      const W = this.w[i];
      const muI = i === 0 ? mu : mu * B.muRearK;
      const lim = muI * W.N;
      const brake = lev[i] * B.brakeMax[i] * M * G * (i === 0 ? endo : 1);
      let Fx = 0;
      if (!W.contact) {
        W.lock = lev[i] > 0.5;   // in der Luft steht das gebremste Rad
        W.Fx = 0; W.cap = 0; W.util = 0;
        continue;
      }
      // Blockieren mit Hysterese
      if (!W.lock && brake > lim && Math.abs(vL) > 0.4) W.lock = true;
      else if (W.lock && (brake < lim * 0.75 || Math.abs(vL) < 0.2)) W.lock = false;
      if (W.lock) Fx = -sgn * B.slideMu * lim;
      else {
        // nicht über den Stillstand hinaus bremsen
        const stop = Math.abs(vL) * M / dt * (W.N / Math.max(1, this.w[0].N + this.w[1].N));
        Fx = -sgn * Math.min(brake, stop);
        if (i === 1 && drive > 0) Fx += Math.min(drive, lim);
        Fx -= sgn * Math.min(B.crr * surf.crr * W.N, stop);
      }
      W.lockT = W.lock ? W.lockT + dt : 0;
      W.Fx = Fx;
      fxSum += Fx;
      // Reibkreis: Längskraft fehlt quer
      W.cap = W.lock ? 0.3 * B.slideMu * lim : Math.sqrt(Math.max(0, lim * lim - Fx * Fx));
      W.lim = lim;
      ACC.addScaledVector(tT, Fx);
      // Längskraft unten am Reifen: Bremsen drückt die Nase
      const cx = (W.ax - W.nx * r - p.x) * FH.x + (W.az - W.nz * r - p.z) * FH.z, cy = W.ay - W.ny * r - p.y;
      const fx = Fx * (tT.x * FH.x + tT.z * FH.z), fy = Fx * tT.y;
      tau += cx * fy - cy * fx;
    }

    // ---- Luftwiderstand und Verluste im Gelände
    const vv = v.length();
    if (vv > 1e-4) {
      const drag = B.cda * vv * vv + (grounded ? B.trailLoss * M * vv : 0);
      ACC.addScaledVector(v, -drag / vv);
    }

    // ---- Seitenkraft: Reifen bauen Querrutschen ab, begrenzt durch den Reibkreis;
    // die Auslastung zählt nur, was Kurve und Hang verlangen.
    let fySum = 0;
    if (grounded) {
      const side = ACC.dot(tL);
      const need = -(M * vLat / B.slipTau + side);
      const turn = M * vH * this.yawRate - side;
      const nSum = Math.max(1, this.w[0].N + this.w[1].N);
      this.loadF = smooth(0.15, 0.45, nSum / (M * G));   // entlastet: Grenze zählt nicht
      const [wf, wr] = this.w;
      // Shift: Hinterrad lässt los, sonst mehr Halt
      const cf = wf.cap * (this.drift ? 1 : GRIP_K), cr = wr.cap * (this.drift ? 0.45 : GRIP_K);
      let fr = wr.contact ? clamp(need * wr.N / nSum, -cr, cr) : 0;
      let ff = wf.contact ? clamp(need - fr, -cf, cf) : 0;
      if (wr.contact) fr = clamp(need - ff, -cr, cr);
      wf.Fy = ff; wr.Fy = fr;
      for (const [W, c] of [[wf, cf], [wr, cr]]) W.util = W.contact ? Math.abs(turn * W.N / nSum) / Math.max(1, c) : 0;
      fySum = ff + fr;
      ACC.addScaledVector(tL, fySum);
    } else { this.loadF = 0; for (const W of this.w) { W.Fy = 0; W.util = 0; } }
    for (const W of this.w) W.utilS += ((W.contact ? W.util : 0) - W.utilS) * Math.min(1, dt / 0.05);

    // ---- Nicken in der Luft: Pfeil hoch oder runter dreht, sonst zur Flugbahn
    if (!grounded) {
      // Wheelie über eine Welle: der Fahrer hält das Rad oben. Bei einem Sprung dreht es mit Schwung nach hinten weiter (Noah, 24.12.): wer nicht loslässt, stürzt oder schafft den Backflip
      if (this.grounded) { this.manAir = this.manSwing = false; if (this.manual > 0) { this.lsT = 0; this.landingSlope(); this.manAir = this.lsAir < MAN_AIR; this.manSwing = !this.manAir; } }
      else if (this.manAir && this.airTime > MAN_HOP) { this.manAir = false; this.manSwing = true; }
      const wIn2 = inp.trick || this.manAir ? 0 : inp.weight || 0;
      const air = smooth(0.06, 0.3, this.airTime);
      // Pfeil halten dreht Front- oder Backflip (bis B.flip rad/s)
      // kurz halten richtet nur aus, ab rund 0,3 s wird es ein Flip
      this.flipHold = Math.abs(wIn2) > 0.1 ? (this.manSwing ? 0.4 : this.flipHold + dt) : 0;
      if (wIn2 > -0.1) this.manSwing = false;
      if (Math.abs(wIn2) > 0.1) this.pitchV += (-wIn2 * B.flip * (0.3 + 0.7 * smooth(0.12, 0.4, this.flipHold)) - this.pitchV) * Math.min(1, 10 * air * dt);
      else {
        // ohne Eingabe zur Landestelle (rund 0,5 s)
        // über 150 Grad dreht er fertig statt zurück
        let d = wrap(this.landingSlope() + (this.manAir ? MAN_UP : 0) - this.pitch);
        if (Math.abs(d) > 2.6 && Math.abs(this.pitchV) > 1.5 && Math.sign(d) !== Math.sign(this.pitchV)) d += Math.sign(this.pitchV) * 2 * Math.PI;
        const gain = this.manAir || Math.abs(this.pitchV) > 2 ? 4 : 2;   // aus einem Flip heraus zieht er schneller fertig
        this.pitchV += (clamp(d * gain * smooth(0.2, 0.5, this.airTime), -B.flip, B.flip) - this.pitchV) * Math.min(1, (RIDER_DAMP + 4 * air) * dt);
      }
      // Pose (Shift plus Richtung): baut sich in rund 0,25 s auf
      const want = this.airTime <= 0.08 ? null : inp.pose || (inp.trick ? poseOf(inp) : null);   // inp.pose: Controller, Drehen geht weiter
      if (want && (this.pose === 0 || want === this.poseKind)) { this.poseKind = want; this.pose = Math.min(1, this.pose + dt * 4); }
      else this.pose = Math.max(0, this.pose - dt * 5);
      if (this.pose > 0.8) this.poseT[this.poseKind] = (this.poseT[this.poseKind] || 0) + dt;
      this.airFlip += this.pitchV * dt;
    } else this.pose = Math.max(0, this.pose - dt * 5);

    // ---- Manual (Pfeil runter), Nose Manual (Pfeil hoch): Fahrer hält das Rad
    // auf einem Zielwinkel zur Bodenlinie
    const wRaw = inp.weight || 0;
    if (grounded) {
      const ref = this.refSlope();
      this.manAir = false;
      // neu gezogen: gilt eine halbe Sekunde, falls es gerade noch nicht geht (Landung, Kante)
      this.manWait = wRaw >= -0.3 || (inp.brakeF || 0) + (inp.brakeR || 0) >= 0.2 ? 0 : (this.wPrev || 0) > -0.3 ? 0.5 : Math.max(0, this.manWait - dt);
      const fresh = this.manWait > 0;
      if (!this.manual && sp > 2 && ref > MAN_SLOPE && this.landT > 0.3 && (inp.brakeF || 0) + (inp.brakeR || 0) < 0.2) {
        if (fresh || (inp.trick && wRaw < -0.3 && !this.trickPrev)) this.manual = 1;
        else if (inp.trick && wRaw > 0.3 && !this.trickPrev) { this.manual = -1; this.pitchV -= 1.6; v.addScaledVector(tN, 0.5); }   // Hinterrad lupfen
      }
    }
    if (this.manual) {
      const [wf, wr] = this.w, k = this.manual;
      const hold = k > 0 ? wRaw < -0.3 : inp.trick && wRaw > 0.3;
      const other = k > 0 ? wf : wr;
      this.manualOff = other.contact ? this.manualOff + dt : 0;
      if (!hold || !(grounded || this.manAir) || sp < 1.5 || this.manualOff > (k > 0 || this.manualT < 0.5 ? 0.6 : 0.25) || (inp.brakeF || 0) > 0.2) { this.manual = 0; this.manualOff = 0; this.manAir = false; this.manWait = 0; }
      else {
        this.manualT += dt;
        const rel = this.pitch - this.refSlope(), target = k > 0 ? MAN_UP : -13 * DEG;   // gut sichtbar (8.12.)
        if (grounded) this.pitchV += (clamp((target - rel) * 6, -2.5, 2.5) - this.pitchV) * Math.min(1, (k > 0 ? 20 : 70) * dt);   // vorn: Körper über den Lenker
      }
    } else this.manualT = 0;
    this.wPrev = wRaw; this.trickPrev = !!inp.trick;
    // Abfangen am Boden: Nase weit unten oder oben, Fahrer drückt zurück
    if (grounded) {
      const rel = wrap(this.pitch - this.refSlope()), kc = Math.min(1, 14 * dt);
      if (rel < -CATCH_NOSE) this.pitchV += (Math.max(this.pitchV, Math.min(4, (-CATCH_NOSE - rel) * 9)) - this.pitchV) * kc;
      else if (rel > CATCH_TAIL) this.pitchV += (Math.min(this.pitchV, -Math.min(4, (rel - CATCH_TAIL) * 9)) - this.pitchV) * kc;
    }

    // ---- Leertaste: halten federt ein, loslassen pumpt (Kuppe, Rückseite) oder springt
    const hg = (u) => T.ground(p.x + FH.x * u, p.z + FH.z * u, 1e9);
    const d = grounded ? clamp((hg(-1) - hg(1)) / 2 - (hg(-6) - hg(6)) / 12, -0.3, 0.3) : 0;
    this.pumpHold = grounded && !!inp.hop && !this.manual;
    this.pumpD = 0;
    if (this.pumpT > 0) {
      this.pumpT -= dt;
      if (grounded && d > 0) { v.addScaledVector(FH, G * PUMP * this.pumpK * d * dt); this.pumpD = d; }
    }
    if (inp.hop && (grounded || this.airTime < 0.12)) this.preload = Math.min(1, this.preload + dt / 0.35);
    // voraus steiler als im Mittel, dahinter keine Kante: pumpen
    else if (!inp.hop && this.hopPrev && this.preload > 0.05 && inp.hopOnly !== 'hop' && grounded && !this.manual && d > -0.03
      && (hg(0) - hg(2)) / 2 - (hg(-6) - hg(6)) / 12 > 0.03 && (hg(0) - hg(-1.5)) / 1.5 + (hg(-6) - hg(6)) / 12 < 0.2) {
      this.pumpT = 0.35; this.pumpK = 0.4 + 0.6 * this.preload; this.preload = 0;
      this.events.push({ type: 'pump' });
    } else if (!inp.hop && this.hopPrev && this.preload > 0.05 && inp.hopOnly !== 'pump' && this.hopCool <= 0 && (grounded || this.airTime < 0.12)) {
      const up = grounded ? tN : UP;
      v.addScaledVector(up, 1.5 + 1.7 * this.preload);
      this.pitchV += 0.3 + 0.6 * this.preload;
      this.hopCool = 0.4;
      this.events.push({ type: 'jump', pop: !grounded, preload: this.preload });
      this.preload = 0;
    }
    if (!inp.hop) this.preload = Math.max(0, this.preload - dt * 4);
    this.hopPrev = !!inp.hop;
    this.hopCool = Math.max(0, (this.hopCool || 0) - dt);

    // ---- Integration
    v.addScaledVector(ACC, dt / M);
    p.addScaledVector(v, dt);
    this.pitchV += tau / B.inertia * dt;
    this.pitchV *= 1 - Math.min(1, 0.6 * dt);
    this.pitch += this.pitchV * dt;
    // Rad-Drehung für die Darstellung
    for (let i = 0; i < 2; i++) {
      const W = this.w[i];
      W.spin = W.lock ? 0 : W.contact ? vL / r : W.spin * (1 - Math.min(1, dt * 0.3));
      W.angle += W.spin * dt;
    }

    // ---- Luft und Landung
    if (!grounded) {
      if (this.grounded) { this.airTime = 0; this.airStart.copy(p); this.airSpin = 0; this.airFlip = 0; this.whip = 0; this.poseT = {}; }
      this.airTime += dt;
    } else if (!this.grounded && this.airTime > 0.15) this.land(tN, xs);
    // Winkel gewickelt halten
    this.pitch = wrap(this.pitch);
    this.heading = wrap(this.heading);
    this.grounded = grounded;
    this.landT += dt;
    this.hard = Math.max(0, this.hard - dt);

    // ---- Querbeschleunigung, Rutschen (für Anzeige und Spuren)
    this.aLat += ((grounded ? vH * this.yawRate : 0) - this.aLat) * Math.min(1, dt * 10);
    this.skid = grounded ? Math.abs(vLat) + (this.w[1].lock ? Math.abs(vL) : 0) : 0;
    this.slip = Math.atan2(vLat, Math.max(0.5, Math.abs(vL)));

    this.constrain(dt, tN);
    if (this.crashed <= 0) this.checkCrash(dt, tN);
  }

  /** Ein Rad setzt nach einer Stufe auf. Vorderrad zuerst und steil heißt hart. */
  touchdown(i) {
    const W = this.w[i];
    if (i !== 0 || this.w[1].contact === undefined) return;
    const rel = this.pitchRel || 0;
    this.lastTouch = { impact: W.touch, rel };
    // nach Landung auf dem Hinterrad setzt das Vorderrad nach
    if (W.touch > 2.3 && rel < -12 && this.hard <= 0 && this.landT > 0.35) {
      this.hard = 0.5;
      this.vel.multiplyScalar(0.88);
      this.events.push({ type: 'hardland', why: 'Vorderrad zuerst aufgesetzt' });
    }
  }

  /** Neigung des Geländes (in Fahrtrichtung) an der Stelle, wo die Flugbahn voraussichtlich aufsetzt.
   *  Alle 1/30 s neu berechnet; ohne Treffer innerhalb von 2,5 s die Neigung der Flugbahn. */
  landingSlope() {
    const p = this.pos, v = this.vel, T = this.T;
    this.lsT = (this.lsT || 0) - 1;
    if (this.lsT > 0 && this.lsV !== undefined) return this.lsV;
    this.lsT = 8;
    const fx = Math.sin(this.heading), fz = -Math.cos(this.heading);
    let res = Math.atan2(v.y, Math.max(0.5, Math.hypot(v.x, v.z)));
    this.lsAir = 9;   // Flugzeit bis dorthin (s)
    for (let t = 0.05; t < 2.5; t += 0.05) {
      const x = p.x + v.x * t, z = p.z + v.z * t, y = p.y + v.y * t - 0.5 * G * t * t;
      const g = T.ground(x, z, y);
      if (y - 0.75 <= g) {
        const a = T.ground(x + fx * 0.6, z + fz * 0.6, y), b = T.ground(x - fx * 0.6, z - fz * 0.6, y);
        res = Math.atan2(a - b, 1.2); this.lsAir = t;
        break;
      }
    }
    this.lsV = res;
    return res;
  }

  /** Bezugsneigung längs der Fahrtrichtung: Linie zwischen den Rädern, sonst um das aufsetzende Rad über 1,2 m
   *  (keine Steinflanke, keine Lücke unter dem anderen Rad). */
  refSlope() {
    const [wf, wr] = this.w, T = this.T;
    if (wf.contact && wr.contact) return Math.atan2(wf.need - wr.need, Math.max(0.3, Math.hypot(wf.hx - wr.hx, wf.hz - wr.hz)));
    const W = wr.contact && !wf.contact ? wr : wf, y = W.need + 1;
    const hb = T.ground(W.hx - FH.x * 0.6, W.hz - FH.z * 0.6, y), hf = T.ground(W.hx + FH.x * 0.6, W.hz + FH.z * 0.6, y);
    // Absprung an einer Kante mit Lücke: nur die Rampe hinter dem Hinterrad zählt
    if (W === wr && this.grounded && this.landT > 0.5) {   // nur beim Abfahren über die Kante
      const h0 = T.ground(W.hx, W.hz, y), sb = (h0 - hb) / 0.6; if ((hf - h0) / 0.6 < sb - 0.8) return Math.atan(sb); }
    return Math.atan2(hf - hb, 1.2);
  }

  land(n, xs) {
    const v = this.vel, p = this.pos;
    // Landefläche nach refSlope, nicht die Flanke eines Steins.
    // Normale: quer wie die Fläche, längs wie die Bezugsneigung.
    const slope = this.refSlope();
    const q = clamp(n.x * FR.x + n.z * FR.z, -0.9, 0.9), c = Math.sqrt(1 - q * q);
    TMP.set(FR.x * q - FH.x * Math.sin(slope) * c, Math.cos(slope) * c, FR.z * q - FH.z * Math.sin(slope) * c);
    const vn = -v.dot(TMP);
    const dPitch = wrap(this.pitch - slope) / DEG;
    const vh = Math.hypot(v.x, v.z);
    let dYaw = 0;
    if (vh > 1) { dYaw = Math.atan2(v.x, -v.z) - this.heading; dYaw = Math.abs(Math.atan2(Math.sin(dYaw), Math.cos(dYaw))) / DEG; }
    const dist = Math.hypot(p.x - this.airStart.x, p.z - this.airStart.z);
    const clean = Math.abs(dPitch) <= 35 && dYaw <= 30;
    this.lastLand = { impact: vn, dPitch, dYaw, clean, front: this.w[0].contact && !this.w[1].contact };
    this.landT = 0;
    this.absorbK = ABS_K * clamp(this.airTime / 0.6, 0, 1);
    this.events.push({ type: 'land', impact: Math.max(0, vn), airTime: this.airTime, dist, clean, dPitch, dYaw,
      spin: this.airSpin, flip: this.airFlip, whip: this.whip, poses: { ...this.poseT } });
    // Verzeihend (Noah, 8.12.): Sturz nur ganz quer oder schief
    if (this.pose > 0.8) this.crash('Pose nicht rechtzeitig gelöst');
    // halber Flip oder Dreher: strengere Grenze
    else if (Math.abs(this.airFlip) > 60 * DEG && Math.abs(dPitch) > 35) this.crash('Flip nicht fertig gedreht');
    else if (Math.abs(this.airSpin) > 100 * DEG && dYaw > 45) this.crash('Drehung nicht fertig gedreht');
    else if (dYaw > LAND_YAW) this.crash('Landung quer zur Fahrtrichtung');
    else if (dPitch < -LAND_NOSE) this.crash('Landung kopfüber auf dem Vorderrad');
    else if (dPitch > LAND_TAIL) this.crash('Landung zu flach, nach hinten gekippt');
    else if (!clean || vn > this.B.hard) {
      this.hard = 0.5; v.multiplyScalar(clamp(1 - 0.05 - 0.012 * Math.max(0, vn - this.B.hard) - (clean ? 0 : 0.05), 0.75, 0.95));
      this.events.push({ type: 'hardland', why: clean ? 'harte Landung' : 'schiefe Landung' });
    }
    // saubere Landung: nur wer weich trifft, behält den Schwung
    if (this.crashed <= 0 && clean && vn > 0) {
      const e0 = v.lengthSq();
      v.addScaledVector(TMP, vn * LAND_N);
      const e1 = v.lengthSq(), kg = LAND_G * (1 - smooth(2.5, 5.5, vn));
      v.multiplyScalar(Math.sqrt((e1 + kg * (e0 - e1)) / Math.max(e1, 1e-6)));
    }
  }

  /** Sicherheitsnetz gegen Durchfallen, Geländerand, Wand-Regel, Hindernisse. */
  constrain(dt, n) {
    const T = this.T, p = this.pos, v = this.vel, B = this.B;
    // Achsen nie unter den Boden
    for (const W of this.w) {
      const g = T.ground(W.ax, W.az, W.ay);
      const lack = g + B.r * 0.55 - W.ay;
      if (lack > 0) { p.y += lack; if (v.y < 0) v.y = 0; }
    }
    const gc = T.ground(p.x, p.z, p.y);
    if (p.y < gc + 0.25) { p.y = gc + 0.25; if (v.y < 0) v.y = 0; }
    // Gelände-Rand und Ende des Geländes
    const d = -p.z, bd = T.bounds(d);
    if (Math.abs(p.x - bd.c) > bd.u) { p.x = bd.c + Math.sign(p.x - bd.c) * bd.u; v.x *= 0.5; }
    const end = T.meshEnd();
    if (d > end - 20) { p.z = -(end - 20); v.z = 0; }
    if (d < -40) { p.z = 40; v.z = Math.min(v.z, 0); }
    // Wand-Regel: steiler als 60 Grad ist eine Wand
    const wf = this.w[0];
    if (wf.contact && wf.ny < 0.5) {
      const hl = Math.hypot(wf.nx, wf.nz) || 1, wx = wf.nx / hl, wz = wf.nz / hl;
      const into = -(v.x * wx + v.z * wz);
      if (into > 0) {
        v.x += wx * into; v.z += wz * into;
        if (v.y > 0) v.y *= 0.3;
        if (into > 6 && this.crashed <= 0) this.crash('Gegen eine steile Wand gefahren');
      }
    }
    // Hindernisse: Streifen lenkt ab, frontal heißt Sturz
    const foot = p.y - 0.9;
    T.colliders(p.z, (c) => {
      if (c.top !== undefined ? foot > c.top + 0.2 : this.gap >= 2.5) return;
      const dx = p.x - c.x, dz = p.z - c.z, rr = c.r + 0.3, d2 = dx * dx + dz * dz;
      if (d2 >= rr * rr) return;
      const dl = Math.sqrt(d2) || 1e-3, nx = dx / dl, nz = dz / dl;
      p.x = c.x + nx * rr; p.z = c.z + nz * rr;
      const into = -(v.x * nx + v.z * nz);
      if (c.type === 'weich') { if (into > 0) { v.x += nx * into * 1.3; v.z += nz * into * 1.3; } v.multiplyScalar(0.8); return; }
      const limit = c.type === 'fels' || c.type === 'felswand' ? 2.6 : c.type === 'zaun' ? 2.4 : c.type === 'person' ? 1.5 : 3.5;
      if (this.crashed <= 0 && into > limit) {
        const what = { baum: 'einen Baum', fels: 'einen Felsen', felswand: 'eine Felswand', zaun: 'einen Zaun', haus: 'ein Gebäude', mast: 'eine Liftstütze', person: 'einen Arbeiter', tisch: 'einen Tisch' }[c.type] || 'ein Hindernis', wer = c.wer || what;
        this.events.push({ type: 'hit', what: c.type, id: c.id, vx: v.x, vz: v.z });
        this.crash(`Gegen ${wer} gefahren`);
        v.multiplyScalar(0.3);
      } else if (into > 0) { v.x += nx * into * 1.2; v.z += nz * into * 1.2; v.multiplyScalar(1 - Math.min(0.25, into * 0.04)); }
    }, p.x);
    // Abstand der Räder zum Boden (für Kamera und Anzeige)
    this.gap = Math.max(0, -Math.max(this.w[0].pen, this.w[1].pen) / Math.max(0.3, n.y));
  }

  /** Sturz-Regeln mit lesbarem Grund. */
  checkCrash(dt, n) {
    const B = this.B;
    // Rahmen gegen refSlope, negativ = Nase unten
    const [wf, wr] = this.w;
    const rel = (this.pitch - this.refSlope()) / DEG;
    // Für Aufsetzen und Anzeige zählt die Fläche unter dem Rad
    const tt = TMP.copy(FH).addScaledVector(n, -FH.dot(n)).normalize();
    this.pitchRel = (this.pitch - Math.asin(clamp(tt.y, -1, 1))) / DEG;
    if (rel < -LAND_NOSE - 10 && wf.contact) {   // nur mit Vorderrad am Boden
      const why = this.frontBrakeT > 0.15 ? 'Über den Lenker: zu stark vorn gebremst'
        : this.landT < 0.6 ? 'Über den Lenker: Landung auf dem Vorderrad'
        : 'Über den Lenker: Vorderrad hängen geblieben';
      this.crash(why); return;
    }
    if (rel > 88 && (wr.contact || this.grounded)) { this.crash(this.manual > 0 ? 'Aus dem Manual nach hinten gekippt' : 'Nach hinten abgekippt'); return; }
    // Kopfüber oder quer in Bodennähe (Flip nicht fertig): Sturz
    if (!this.grounded && this.airTime > 0.2 && Math.abs(wrap(this.pitch - this.refSlope())) > 100 * DEG) {
      const p = this.pos, up = p.y - this.T.ground(p.x, p.z, p.y);
      if (up < 0.75) { this.crash('Kopfüber aufgeschlagen, Flip nicht fertig gedreht'); return; }
    }

    // Vorderrad blockiert oder schmiert: kein Sturz, nur Rutscher
    this.washT = wf.contact && ((wf.utilS > 1.3 && Math.abs(this.lean) > 20 * DEG) || (wf.lock && wf.lockT > 0.12)) ? this.washT + dt : Math.max(0, this.washT - dt * 2);
    if (this.washT > 0.3) { this.lean *= 1 - Math.min(1, 6 * dt); this.vel.multiplyScalar(1 - Math.min(1, 0.6 * dt)); }
    // Durchschlag bei einer harten Landung: Wackler, nie Sturz
    if ((wf.bottom || wr.bottom) && this.landT < 0.3 && this.lastLand && this.lastLand.impact > 4.2 && this.hard <= 0) { this.hard = 0.4; this.vel.multiplyScalar(0.92); this.events.push({ type: 'hardland' }); }
  }

  /** Gestürzt: das Rad überschlägt sich als eigener Körper (crash.js), danach Respawn. */
  subCrashed(dt) {
    const tb = this.tumble || this.startTumble();
    this.crashed -= dt;
    tb.step(dt, this.T);
    tb.anchor(this.pos); this.vel.copy(tb.v);
    FF.set(0, 0, -1).applyQuaternion(tb.q); FU.set(0, 1, 0).applyQuaternion(tb.q);
    this.frameFwd.copy(FF); this.frameUp.copy(FU);
    if (Math.hypot(FF.x, FF.z) > 0.2) this.heading = Math.atan2(FF.x, -FF.z);
    this.pitch = Math.asin(clamp(FF.y, -1, 1)); this.pitchV = 0;
    this.grounded = tb.rest > 0;
    this.crashPose = Math.min(1, this.crashPose + dt * 2.5);
    for (const W of this.w) { W.contact = false; W.N = 0; W.Fx = 0; W.Fy = 0; W.util = 0; W.utilS = 0; }
    this.aLat = 0; this.skid = 0;
    if (this.crashed <= 0) this.events.push({ type: 'respawn' });
  }
  startTumble() {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.pitch, -this.heading, -this.lean, 'YXZ'));
    this.tumble = new Tumble(this, q, this.crashKind || 'side', Math.floor(Math.abs(this.pos.x * 7 + this.pos.z * 13))).unsink(this.T);
    this.tumble.anchor(this.pos);
    return this.tumble;
  }

  /** Zustand für das Zurückspulen (tiefe Kopie, Räder eingeschlossen). */
  snap() {
    const r = {};
    for (const k in this) {
      const v = this[k];
      if (k === 'events' || k === 'gs' || k === 'T' || k === 'B' || k === 'tumble' || typeof v === 'function') continue;
      if (v && v.isVector3) r[k] = v.clone();
      else if (k === 'w') r.w = v.map((W) => ({ ...W }));
      else if (Array.isArray(v)) r[k] = v.slice();
      else if (v && typeof v === 'object') r[k] = { ...v };
      else r[k] = v;
    }
    return r;
  }
  load(r) {
    for (const k in r) {
      const v = r[k];
      if (v && v.isVector3) this[k].copy(v);
      else if (k === 'w') v.forEach((W, i) => Object.assign(this.w[i], W));
      else if (Array.isArray(v)) this[k] = v.slice();
      else if (v && typeof v === 'object') this[k] = { ...v };
      else this[k] = v;
    }
  }

  crash(why = 'Sturz') {
    if (this.crashed > 0) return;
    this.crashed = this.crashDur = clamp(2.6 + this.speed * 0.06, 2.8, 4.0);
    this.crashWhy = why;
    this.crashPose = 0;
    this.crashKind = crashKind(why); this.crashV0 = this.vel.clone();
    this.tumble = null; this.startTumble();
    this.events.push({ type: 'crash', why, kind: this.crashKind });
  }

}
