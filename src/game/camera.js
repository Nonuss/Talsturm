// Verfolgerkamera: 4,5 m hinter und 1,8 m über dem Fahrer, Blick weich aus Fahrtrichtung (in der Luft Flugrichtung) und Trail 8 m voraus.
// Nie tiefer als 0,8 m über dem Boden. Standard ist die Fahrersicht (Ego), C schaltet um, die Wahl bleibt gespeichert. Bei Tricks zoomt sie leicht heran (wie Gipfelsturm),
// beim Manual zusätzlich etwas zur Seite, damit das gehobene Vorderrad im Profil zu sehen ist.
import * as THREE from 'three';

const V = new THREE.Vector3(), W = new THREE.Vector3(), F = new THREE.Vector3(), S = new THREE.Vector3(), L = new THREE.Vector3(), R = new THREE.Vector3();
const FOV = 70, UP = new THREE.Vector3(0, 1, 0);
const QG = new THREE.Quaternion(), QF = new THREE.Quaternion(), QP = new THREE.Quaternion(), MB = new THREE.Matrix4(), XA = new THREE.Vector3(1, 0, 0), ZB = new THREE.Vector3();

export class ChaseCam {
  constructor(camera, terrain) {
    this.cam = camera; this.T = terrain;
    let m = 'fahrer';
    try { if (globalThis.localStorage && localStorage.getItem('talsturm_kamera') === 'chase') m = 'chase'; } catch { /* ohne Speicher */ }
    this.mode = m;
    this.headF = new THREE.Vector3(); this.crashT = 0;
    this.tief = 0.42;   // Ego: Blick rund 23 Grad unter der Rahmenrichtung, so liegen Lenker und Hände im unteren Bildteil
    this.pos = new THREE.Vector3(); this.look = new THREE.Vector3();
    this.init = false;
    this.zoom = 0; this.side = 0;
    this.dir = new THREE.Vector3(0, 0, -1); this.y = 0; this.dip = 0; this.dipV = 0; this.roll = 0; this.landT = 9;
    this.egoL = new THREE.Vector3(); this.egoDir = new THREE.Vector3(0, 0, -1); this.egoAir = 0; this.egoY = 0; this.egoTw = 0;
  }
  /** Lage der Trick-Kamera: orbit fährt halb herum, side von der Seite, hero tief von vorn, bullet ganz herum */
  special(out, sp, p, F) {
    const u = sp.u, a0 = sp.a0;
    const at = (a, r, h) => out.set(p.x + Math.sin(a) * r, p.y + h, p.z + Math.cos(a) * r);
    const fa = Math.atan2(F.x, F.z);   // Winkel der Flugrichtung
    switch (sp.mode) {
      case 'orbit': return at(a0 + u * Math.PI * 1.1, 4.4, 1.1 - 0.5 * u);
      case 'side': return at(fa + Math.PI / 2 + (u - 0.5) * 0.5, 5.2, 0.5);
      case 'hero': return at(fa + 0.45 - u * 0.4, 5.0, -0.6 + 0.4 * u);
      default: return at(a0 + u * Math.PI * 2, 3.8, 0.6 + 0.4 * Math.sin(u * Math.PI));   // bullet
    }
  }
  toggle() {
    this.mode = this.mode === 'chase' ? 'fahrer' : 'chase'; this.init = false; this.egoInit = false;
    try { localStorage.setItem('talsturm_kamera', this.mode); } catch { /* ohne Speicher */ }
  }

  /** Ego beim Sturz: Auge im Kopf der Puppe. Der Blick folgt der Flugrichtung des Kopfes und dem Oberkörper, aber
   *  gedämpft, Neigung und Rollen begrenzt, damit man den Sturz spürt, ohne dass sich das Bild überschlägt. */
  egoCrash(dt, phys, head) {
    const cam = this.cam, T = this.T;
    if (!this.egoInit) { this.egoL.copy(head); this.headV = (this.headV || new THREE.Vector3()).set(0, 0, 0); this.crashT = 0; }
    this.crashT += dt;
    // Kopfbewegung schätzen (für die Blickrichtung), Auge folgt dem Kopf fast direkt
    W.copy(head).sub(this.egoL).divideScalar(Math.max(dt, 1e-3));
    this.headV.lerp(W, 1 - Math.exp(-dt * 6));
    this.egoL.lerp(head, this.egoInit ? 1 - Math.exp(-dt * 30) : 1);
    V.copy(this.egoL); V.y += 0.06;
    const g = T.ground(V.x, V.z, V.y) + 0.22;   // nie in den Boden
    if (V.y < g) V.y = g;
    // Zielrichtung: schnell = Flugrichtung des Kopfes, langsam = Blick des Oberkörpers, immer etwas zum Horizont
    const hv = this.headV.length();
    F.copy(this.headF);
    if (hv > 1.5) F.lerp(W.copy(this.headV).divideScalar(hv), Math.min(1, (hv - 1.5) / 3));
    const h = Math.hypot(F.x, F.z);
    if (h < 0.15) F.set(this.egoDir.x, F.y, this.egoDir.z);
    const h2 = Math.hypot(F.x, F.z) || 1, pa = Math.max(-0.75, Math.min(0.25, Math.atan2(F.y, h2)));
    F.set(F.x / h2 * Math.cos(pa), Math.sin(pa), F.z / h2 * Math.cos(pa));
    // träge nachführen: am Anfang des Sturzes schneller (der Ruck), danach ruhig
    const k = this.crashT < 0.4 ? 5 : 2.2;
    this.egoDir.lerp(F, 1 - Math.exp(-dt * k)).normalize();   // auch beim Übergang: Blick läuft vom Fahren weiter
    this.egoInit = true;
    cam.position.copy(V);
    cam.lookAt(W.copy(V).add(this.egoDir));
    // Rollen aus der seitlichen Kopfbewegung, höchstens rund 25 Grad
    R.crossVectors(this.egoDir, UP).normalize();
    const rl = Math.max(-0.45, Math.min(0.45, this.headV.dot(R) * 0.06));
    this.roll += (rl - this.roll) * (1 - Math.exp(-dt * 4));
    cam.rotateZ(-this.roll);
    if (Math.abs(cam.fov - 90) > 0.05 || cam.near !== 0.05) { cam.fov = 90; cam.near = 0.05; cam.updateProjectionMatrix(); }
  }

  /** Ego-Sicht: Augen im Helm (eye: Weltpunkt vom Fahrermodell). Das Auge folgt dem Rahmen; in der Luft bleibt es fast
   *  fest am Rahmen (die Hocke zieht den Kopf nicht zum Lenker), der Blick folgt der Flugbahn, der Horizont bleibt
   *  gerade und der Blick nach unten begrenzt, damit man die Landung sieht. */
  ego(dt, phys, eye) {
    const cam = this.cam, up = phys.frameUp, fw = phys.frameFwd;
    R.crossVectors(fw, up).normalize();
    if (eye) V.copy(eye); else V.copy(phys.pos).addScaledVector(up, 0.62);
    V.sub(phys.pos);
    L.set(V.dot(R), V.dot(up), V.dot(fw));
    const air = !phys.grounded && phys.airTime > 0.08;
    this.egoAir = this.egoInit ? this.egoAir + ((air ? 1 : 0) - this.egoAir) * (1 - Math.exp(-dt * (air ? 6 : 3))) : 0;
    if (!this.egoInit) this.egoL.copy(L);
    else this.egoL.lerp(L, 1 - Math.exp(-dt / (air ? 0.12 : 0.05)));
    V.copy(phys.pos).addScaledVector(R, this.egoL.x).addScaledVector(up, this.egoL.y).addScaledVector(fw, this.egoL.z);
    // Blick: Rahmenrichtung, in der Luft mehr zur Flugrichtung; Ruckeln aus Wurzeln geglättet
    F.copy(fw);
    const vl = phys.vel.length(), ka = this.egoAir;
    if (ka > 0.01 && vl > 3) F.lerp(W.copy(phys.vel).divideScalar(vl), 0.6 * ka).normalize();
    // Neigung des Blicks in der Luft begrenzen: höchstens 38 Grad nach unten, 10 nach oben
    const h = Math.hypot(F.x, F.z), pa = Math.atan2(F.y, h), pc = Math.max(-0.66, Math.min(0.17, pa));
    if (ka > 0.01 && h > 1e-3) { const p = pa + (pc - pa) * ka; F.set(F.x / h * Math.cos(p), Math.sin(p), F.z / h * Math.cos(p)); }
    if (this.egoInit) this.egoDir.lerp(F, 1 - Math.exp(-dt * 9)).normalize(); else this.egoDir.copy(F);
    // Augenhöhe am Boden ruhiger als der Kopf (Federung schlägt nicht ganz durch), in der Luft direkt
    this.egoY = this.egoInit ? this.egoY + (V.y - this.egoY) * (1 - Math.exp(-dt * (18 + 40 * ka))) : V.y;
    V.y = this.egoY;
    this.egoInit = true;
    cam.position.copy(V).addScaledVector(this.egoDir, 0.04);
    // leicht nach unten: am Boden zum Rahmen, in der Luft zur Welt (Horizont bleibt ruhig)
    S.copy(up).multiplyScalar(-this.tief * (1 - ka)); S.y -= (this.tief + 0.06) * ka;
    cam.lookAt(W.copy(cam.position).add(this.egoDir).add(S));
    const rl = phys.crashed <= 0 ? (phys.lean || 0) * 0.5 * (1 - ka) : 0;
    this.roll += (rl - this.roll) * (1 - Math.exp(-dt * 6));
    cam.rotateZ(-this.roll);
    // Saltos und Drehungen wie bei Gipfelsturm: ab rund 20 Grad Drehung dreht der Blick voll mit dem Rad
    // (Rahmen vorn, leicht nach unten), der Horizont kippt mit; nach der Landung weich zurück.
    const turn = air ? Math.max(Math.abs(phys.airFlip || 0), Math.abs(phys.airSpin || 0)) : 0;
    const tw = Math.min(1, Math.max(0, (turn - 0.35) / 0.5));
    this.egoTw += (tw - this.egoTw) * (1 - Math.exp(-dt * (tw > this.egoTw ? 10 : 5)));
    if (this.egoTw > 0.002) {
      QG.copy(cam.quaternion);
      ZB.copy(fw).negate();
      MB.makeBasis(R, up, ZB);
      QF.setFromRotationMatrix(MB).multiply(QP.setFromAxisAngle(XA, -0.9 * this.tief));
      cam.quaternion.slerpQuaternions(QG, QF, this.egoTw);
    }
    const ks = Math.min(1, Math.max(0, (phys.speed - 6) / 10));
    const fov = 88 + 6 * ks;   // weit wie eine Actionkamera
    if (Math.abs(cam.fov - fov) > 0.05 || cam.near !== 0.05) { cam.fov = fov; cam.near = 0.05; cam.updateProjectionMatrix(); }
  }

  /** Braucht die Kamera gerade einen Augenpunkt? (forceChase: Menühintergrund, forceEye: Karte in der Hand) */
  wantsEye() { return (this.mode === 'fahrer' || this.forceEye) && !this.forceChase; }

  /** sp: Spezialtrick-Kamera { mode, u, a0 } mit Gewicht w (0 bis 1), sonst null; eye: Augenpunkt für die Ego-Sicht,
   *  beim Sturz der Kopf der Puppe (Blickrichtung in headF) */
  update(dt, phys, line, sp = null, eye = null) {
    let p = phys.pos;
    const cam = this.cam;
    // Ego-Sicht, auch beim Sturz (Auge im Kopf der Puppe) und bei Saltos; nur bei Spezialtricks (1 bis 0) übernimmt die
    // Verfolgerkamera.
    const ego = this.wantsEye();
    const crashEgo = ego && phys.crashed > 0 && !!eye;
    if (crashEgo !== this.wasCrashEgo) this.egoInit = false;   // Wechsel Fahren und Sturz: neu ansetzen
    this.wasCrashEgo = crashEgo;
    this.egoOn = ego && (crashEgo || (phys.crashed <= 0 && !(sp && sp.w > 0.05)));   // Saltos bleiben in Ego, nur Spezialtricks außen
    if (this.egoOn) { if (crashEgo) this.egoCrash(dt, phys, eye); else this.ego(dt, phys, eye); this.init = false; return; }
    this.egoInit = false;
    if (cam.near !== 0.3) { cam.near = 0.3; cam.updateProjectionMatrix(); }
    // Sturz: Kamera folgt dem Fahrer (focus, Mitte der Puppe), Richtung bleibt und dreht langsam zur Seite
    const crash = phys.crashed > 0 && this.init;
    if (crash && this.focus) p = this.focus;
    if (crash) {
      this.dir.applyAxisAngle(UP, dt * 0.35);
    } else {
      // Blickrichtung: Fahrtrichtung (bei Tempo) gemischt mit dem Trail voraus
      const n = line.nearest(p.x, p.z), a = line.at(n.s + 8);   // line: Weg des Fahrers (auch Zweig)
      // in der Luft und bei Tempo folgt der Blick der Flugrichtung, nicht dem Rahmen (Drehungen und Whips)
      const vh = Math.hypot(phys.vel.x, phys.vel.z);
      if (vh > 2 && !phys.grounded) F.set(phys.vel.x / vh, 0, phys.vel.z / vh);
      else F.set(Math.sin(phys.heading), 0, -Math.cos(phys.heading));
      W.set(a.x - p.x, 0, a.z - p.z);
      if (W.lengthSq() > 1) F.lerp(W.normalize(), 0.4).normalize();
      // Richtung weich nachführen (kein Ruck bei Lenkkorrekturen und Wurzeln)
      if (this.init) this.dir.lerp(F, 1 - Math.exp(-dt * 4.5)).normalize(); else this.dir.copy(F);
    }
    F.copy(this.dir);
    // Landung: Kamera sackt kurz mit ein und federt zurück
    const lt = phys.landT ?? 9;
    if (lt < this.landT && phys.lastLand) this.dipV -= Math.min(1.6, 0.15 + 0.13 * Math.max(0, phys.lastLand.impact || 0));
    this.landT = lt;
    for (let t = Math.min(dt, 0.5); t > 1e-6; t -= 1 / 120) {
      const h = Math.min(t, 1 / 120);
      this.dipV += (-70 * this.dip - 13 * this.dipV) * h;
      this.dip = Math.max(-0.5, Math.min(0.3, this.dip + this.dipV * h));
    }
    // Trick: Manual, Flip, Drehung oder Pose in der Luft; rein schnell, raus langsam
    const man = phys.manual && phys.manualT > 0.2 && phys.crashed <= 0;
    const trick = man || (!phys.grounded && phys.airTime > 0.25 && phys.crashed <= 0 && (Math.abs(phys.pitchV) > 2 || Math.abs(phys.yawRate) > 3 || phys.pose > 0.3));
    const ez = (on, a, b) => 1 - Math.exp(-dt * (on ? a : b));
    this.zoom += ((trick ? 1 : 0) - this.zoom) * ez(trick, 5, 2.5);
    this.side += ((man ? 1 : 0) - this.side) * ez(man, 3, 2);
    const z = this.zoom;
    const want = V.copy(p).addScaledVector(F, crash ? -4.2 : -4.5 + 1.4 * z);
    want.x += F.z * 1.3 * this.side; want.z -= F.x * 1.3 * this.side;   // nach rechts versetzt
    // Höhe ruhiger als die Lage (Unebenheiten schlagen nicht durch)
    const hy = p.y + (crash ? 2.5 : 1.8 - 0.5 * z);   // beim Sturz höher, Blick von oben auf den Fahrer
    this.y = this.init ? this.y + (hy - this.y) * (1 - Math.exp(-dt * 5)) : hy;
    // Rütteln aus der Federung, nur bei Tempo spürbar
    const sv = phys.grounded && phys.crashed <= 0 ? ((phys.w[0].sv || 0) + (phys.w[1].sv || 0)) / 2 : 0;
    want.y = this.y + this.dip + Math.max(-0.05, Math.min(0.05, sv * 0.012)) * Math.min(1, phys.speed / 12);
    const k = this.init ? 1 - Math.exp(-dt * 6) : 1;
    this.pos.lerp(want, k);
    this.pos.y = want.y;
    const g = this.T.ground(this.pos.x, this.pos.z, this.pos.y) + 0.8;
    if (this.pos.y < g) this.pos.y = g;
    if (crash) { W.copy(p); W.y += 0.3; }   // Sturz: Blick auf den Fahrer
    else { W.copy(p).addScaledVector(F, 6); W.y = p.y + 0.4 + this.dip * 0.5; }
    this.look.lerp(W, this.init ? 1 - Math.exp(-dt * 8) : 1);
    this.init = true;
    cam.position.copy(this.pos);
    if (sp && sp.w > 0.001) {   // Spezialtrick: eigene Kamera um den Fahrer, weich eingeblendet
      this.special(S, sp, p, F);
      const g2 = this.T.ground(S.x, S.z, S.y) + 0.5;
      if (S.y < g2) S.y = g2;
      cam.position.lerp(S, sp.w);
      L.copy(this.look).lerp(p, sp.w);
      cam.lookAt(L);
    } else cam.lookAt(this.look);
    // leicht mit der Schräglage mitneigen
    const rl = phys.grounded && phys.crashed <= 0 ? (phys.lean || 0) * 0.12 : 0;
    this.roll += (rl - this.roll) * (1 - Math.exp(-dt * 4));
    cam.rotateZ(-this.roll);
    // Tempo: Bild weitet sich ab rund 25 km/h, bei 60 km/h um 14 Grad
    const ks = Math.min(1, Math.max(0, (phys.speed - 7) / 10));
    this.fovS = (this.fovS ?? 0) + (ks - (this.fovS ?? 0)) * (1 - Math.exp(-dt * 2));
    const fov = FOV - 8 * z + 14 * this.fovS * (1 - z) - (sp ? 6 * sp.w : 0);
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }
}
