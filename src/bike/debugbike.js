// Rad aus Grundkörpern für Phase 1: zeigt, was die Physik tut (Federweg, Nicken, Schräglage, Gewicht, Raddrehung).
// Das echte Modell kommt in Phase 2. Ursprung der Gruppe ist der Schwerpunkt; vorn ist -z, oben +y.
import * as THREE from 'three';

const mat = (c, r = 0.6, m = 0.1) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });

/** Zylinder zwischen zwei Punkten (für Rohre); wird bei jedem Bild neu ausgerichtet */
function tube(r, m) {
  const g = new THREE.CylinderGeometry(r, r, 1, 10);
  g.translate(0, 0.5, 0);
  const o = new THREE.Mesh(g, m);
  o.castShadow = true;
  return o;
}
const UPV = new THREE.Vector3(0, 1, 0), DV = new THREE.Vector3();
function span(o, a, b) {
  DV.subVectors(b, a);
  const len = DV.length();
  o.position.copy(a);
  o.scale.set(1, Math.max(1e-3, len), 1);
  o.quaternion.setFromUnitVectors(UPV, DV.multiplyScalar(1 / Math.max(1e-6, len)));
}

export class DebugBike {
  constructor(B) {
    this.B = B;
    // Außen: Drehpunkt auf dem Boden unter dem Schwerpunkt (so kippt das Rad in Schräglage um die Aufstandslinie);
    // innen: alles relativ zum Schwerpunkt
    this.root = new THREE.Group();
    this.root.name = 'debugbike';
    this.inner = new THREE.Group();
    this.root.add(this.inner);
    const frameM = mat(0xd9572b, 0.45, 0.3), darkM = mat(0x23262b, 0.7, 0.2), tireM = mat(0x141414, 0.9), rimM = mat(0xb8bcc2, 0.35, 0.8);
    const stanM = mat(0xe0b040, 0.3, 0.7), riderM = mat(0x2f6f8f, 0.7), skinM = mat(0xd0a27c, 0.8), helmM = mat(0xf2f2f2, 0.4);
    this.wheels = [];
    for (let i = 0; i < 2; i++) {
      const w = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.TorusGeometry(B.r - 0.04, 0.045, 10, 36), tireM);
      tire.rotation.y = Math.PI / 2;
      tire.castShadow = true;
      w.add(tire);
      // Speichen als zwei Balken, damit man die Drehung sieht (blockiert = steht)
      for (let k = 0; k < 2; k++) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.02, (B.r - 0.06) * 2, 0.03), k ? rimM : mat(0xffcc33, 0.5));
        sp.rotation.x = k * Math.PI / 2;
        w.add(sp);
      }
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 12), darkM);
      hub.rotation.z = Math.PI / 2;
      w.add(hub);
      this.wheels.push(w);
      this.inner.add(w);
    }
    // Rahmen: Unterrohr, Oberrohr, Sitzrohr, Steuerrohr, Hinterbau, Dämpfer
    this.down = tube(0.035, frameM); this.top = tube(0.03, frameM); this.seat = tube(0.03, frameM); this.head = tube(0.04, frameM);
    this.stay = tube(0.022, frameM); this.stay2 = tube(0.02, frameM); this.shock = tube(0.03, darkM); this.shockIn = tube(0.016, stanM);
    // Gabel: Standrohre fest am Rahmen, Tauchrohre an der Achse; die Überlappung zeigt den Federweg
    this.stan = tube(0.022, stanM); this.lower = tube(0.032, darkM);
    this.bar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.035, 0.035), darkM);
    this.saddle = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.04, 0.26), darkM);
    for (const o of [this.down, this.top, this.seat, this.head, this.stay, this.stay2, this.shock, this.shockIn, this.stan, this.lower, this.bar, this.saddle]) this.inner.add(o);
    // Fahrer als Kapsel mit Kopf; folgt Gewicht und Federweg
    this.rider = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.62, 6, 12), riderM);
    body.position.y = 0.45; body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), helmM);
    head.position.set(0, 0.98, -0.05); head.castShadow = true;
    const arms = tube(0.045, skinM);
    this.arms = arms;
    this.rider.add(body, head);
    this.inner.add(this.rider, arms);
    this.body = body;
    this.v = { a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), d: new THREE.Vector3(), e: new THREE.Vector3() };
    this.eu = new THREE.Euler(0, 0, 0, 'YXZ');
  }

  /** Lage und Teile aus dem Physikzustand setzen. */
  update(p) {
    const B = this.B, V = this.v;
    // Höhe des Schwerpunkts über dem Boden entlang Rahmen-Oben
    const hC = B.H - (p.w[0].s + p.w[1].s) / 2 + B.r - 0.02;
    this.eu.set(p.pitch, -p.heading, 0);
    this.root.quaternion.setFromEuler(this.eu);
    this.root.position.copy(p.pos).addScaledVector(V.a.set(0, 1, 0).applyQuaternion(this.root.quaternion), -hC);
    this.eu.set(p.pitch, -p.heading, -p.lean);
    this.root.quaternion.setFromEuler(this.eu);
    if (p.crashed > 0 && p.tumble) {   // Sturz: Lage aus dem Überschlag (crash.js)
      this.root.quaternion.copy(p.tumble.q);
      this.root.position.copy(p.pos).addScaledVector(V.a.set(0, 1, 0).applyQuaternion(this.root.quaternion), -hC);
    }
    this.inner.position.set(0, hC, 0);
    const a = B.com + B.shift * (p.weight || 0);
    const xs = [B.wheelbase - a, -a];
    // Achsen im Rahmen (lokal): entlang -z, unter dem Schwerpunkt um H minus Federweg
    const ax = [], ay = [];
    for (let i = 0; i < 2; i++) {
      ax[i] = -xs[i];
      ay[i] = -(B.H - p.w[i].s);
      const w = this.wheels[i];
      w.position.set(0, ay[i], ax[i]);
      w.rotation.x = -p.w[i].angle;
    }
    // feste Rahmenpunkte (ausgefedert gerechnet, damit der Rahmen beim Einfedern ruhig bleibt)
    const yA = -B.H;
    const bb = V.a.set(0, yA + 0.02, -xs[1] - 0.45);              // Tretlager
    const headLo = V.b.set(0, yA + 0.42, -xs[0] + 0.2);           // unten am Steuerrohr
    const headHi = V.c.set(0, yA + 0.58, -xs[0] + 0.26);          // oben am Steuerrohr
    const seatTop = V.d.set(0, yA + 0.62, -xs[1] - 0.25);         // Sattelstütze oben
    span(this.down, bb, headLo); span(this.top, seatTop, headHi); span(this.seat, bb, seatTop); span(this.head, headLo, headHi);
    // Gabel: Standrohr fest von der Krone schräg nach unten, Tauchrohr von der Achse nach oben
    const axleF = V.e.set(0, ay[0], ax[0]);
    const dir = new THREE.Vector3().subVectors(axleF, headLo).normalize();
    const crownToAxleExt = new THREE.Vector3(0, yA, ax[0]).sub(headLo).length();
    const stanEnd = headLo.clone().addScaledVector(dir, crownToAxleExt - 0.12);
    span(this.stan, headLo, stanEnd);
    const lowTop = axleF.clone().addScaledVector(dir, -(0.32));
    span(this.lower, axleF, lowTop);
    // Hinterbau: Kettenstrebe vom Tretlager zur Achse, Sitzstrebe zur Wippe, Dämpfer
    const axleR = new THREE.Vector3(0, ay[1], ax[1]);
    span(this.stay, bb, axleR);
    const rocker = seatTop.clone().lerp(bb, 0.45);
    span(this.stay2, axleR, rocker);
    const shockEnd = bb.clone().lerp(headLo, 0.45);
    span(this.shock, shockEnd, rocker);
    this.shockIn.visible = false;
    this.bar.position.copy(headHi).add(new THREE.Vector3(0, 0.08, 0.03));
    this.saddle.position.copy(seatTop).add(new THREE.Vector3(0, 0.03, 0));
    // Fahrer: steht auf den Pedalen über dem Tretlager, Hüfte folgt dem Gewicht, federt mit dem Rahmen
    const w = p.weight || 0;
    const crouch = Math.min(1, (p.w[0].s + p.w[1].s) / (B.travel[0] + B.travel[1]) * 1.2);
    this.rider.position.set(0, yA + 0.1 - crouch * 0.12, -xs[1] - 0.35 - w * 0.22);
    // der Fahrer bleibt eher aufrecht zur Schwerkraft: gegen das Nicken des Rahmens etwas gegenhalten
    this.rider.rotation.x = -0.4 - w * 0.15 - ((p.pitchRel || 0) / 57.3) * 0.5;
    if (p.crashed > 0) this.rider.rotation.x = -0.45 - (p.crashPose || 0) * 1.1;
    // Arme von den Schultern zum Lenker
    const sh = new THREE.Vector3(0, 0.78, -0.05).applyEuler(this.rider.rotation).add(this.rider.position);
    span(this.arms, sh, this.bar.position);
  }
}
