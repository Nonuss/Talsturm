// Sturz (16.12.): Das Rad wird ein eigener starrer Körper, der sich je nach Sturzart überschlägt, aufschlägt und
// ausrollt. Ohne DOM und Zufall von außen, läuft gleich in Node und im Spiel (aufgerufen aus physics.js).
// Lage als Quaternion q, Drehung om (Welt), Schwerpunkt c. Die Physik behält ihren Bezugspunkt pos (H über der
// Achslinie), damit Darstellung und Kamera wie gewohnt rechnen: pos = c + q * (0, DZ, 0).
import * as THREE from 'three';

const G = 9.81;
const M = 16;                                   // Rad allein (kg)
const IL = new THREE.Vector3(6.1, 5.0, 1.5);    // Trägheit im Rahmen: Nicken (x), Gieren (y), Rollen (z)
const DZ = 0.25;                                // Schwerpunkt des Rads 0,25 m unter dem Bezugspunkt
/** Sturzart aus dem Grund: über den Lenker, nach hinten oder seitlich weg */
export function crashKind(why = '') {
  if (/hinten|zu flach/.test(why)) return 'back';
  if (/kopfüber|Kopfüber|Gegen|Vorderrad|Flip|Spezialtrick/.test(why)) return 'over';
  return 'side';
}

/** Punkte am Rad (Bezugspunkt-Raum, -z vorn): Felgen beider Räder, Lenkerenden, Pedale, Sattel */
export function tumblePoints(B) {
  const a = B.com, zf = -(B.wheelbase - a), zr = a, y = -B.H, P = [];
  for (const z of [zf, zr]) for (let i = 0; i < 10; i++) { const t = i / 10 * Math.PI * 2; P.push([0, y + Math.cos(t) * B.r, z + Math.sin(t) * B.r]); }
  P.push([0.39, 0.0, zf + 0.29], [-0.39, 0.0, zf + 0.29]);          // Lenkerenden
  P.push([0.2, y + 0.02, 0.07], [-0.2, y + 0.02, 0.07]);            // Pedale
  P.push([0, -0.03, zr - 0.25]);                                     // Sattel
  return P.map((p) => new THREE.Vector3(p[0], p[1] + DZ, p[2]));     // relativ zum Schwerpunkt
}

const _v = new THREE.Vector3(), _r = new THREE.Vector3(), _n = new THREE.Vector3(), _t = new THREE.Vector3(), _w = new THREE.Vector3();
const _a = new THREE.Vector3(), _qi = new THREE.Quaternion(), _dq = new THREE.Quaternion();

export class Tumble {
  /** P: Physik beim Sturz (pos, vel, Lage), kind: over, back oder side; hash: Zahl für die Seite (deterministisch) */
  constructor(P, q, kind, hash = 0) {
    this.B = P.B; this.kind = kind;
    this.q = q.clone();
    this.c = P.pos.clone().add(_v.set(0, -DZ, 0).applyQuaternion(this.q));
    this.v = P.vel.clone();
    this.pts = tumblePoints(P.B);
    const side = (P.lean || 0) > 0.05 ? 1 : (P.lean || 0) < -0.05 ? -1 : (hash & 1 ? 1 : -1);
    // Drehung im Rahmen: x Nicken (+ Nase hoch), y Gieren, z Rollen
    const sp = P.vel.length(), k = Math.min(1, sp / 10);
    const om = new THREE.Vector3();
    if (kind === 'over') { this.v.multiplyScalar(0.55); this.v.y += 1.0 * k; om.set(-(3 + 4 * k), 0.8 * side, -1.2 * side); }
    else if (kind === 'back') { this.v.multiplyScalar(0.9); this.v.y += 0.8; om.set(2 + 2 * k, -0.5 * side, 1.5 * side); }
    else { this.v.multiplyScalar(0.85); this.v.y += 0.6 * k; om.set(0.4, 1.4 * side * k, -(2.5 + 2.5 * k) * side); }
    this.om = om.applyQuaternion(this.q);
    this.rest = 0; this.sleep = false;
    this.hits = [];   // Aufschläge für Staub und Ton: { x, y, z, v }
  }

  /** Bezugspunkt der Physik (pos) aus der Lage */
  anchor(out) { return out.copy(this.c).add(_v.set(0, DZ, 0).applyQuaternion(this.q)); }

  /** Stoß j entlang d am Hebel r (Welt) */
  _imp(r, d, j) {
    this.v.addScaledVector(d, j / M);
    _a.crossVectors(r, d).multiplyScalar(j);
    this._wInv(_a);
    this.om.add(_a);
  }
  /** Trägheit invers in Weltlage auf x anwenden */
  _wInv(x) {
    _qi.copy(this.q).invert();
    x.applyQuaternion(_qi);
    x.set(x.x / IL.x, x.y / IL.y, x.z / IL.z);
    return x.applyQuaternion(this.q);
  }

  step(dt, T) {
    if (this.sleep) return;
    const v = this.v, om = this.om, c = this.c;
    v.y -= G * dt;
    c.addScaledVector(v, dt);
    const w = om.length();
    if (w > 1e-6) { _dq.setFromAxisAngle(_w.copy(om).divideScalar(w), w * dt); this.q.premultiply(_dq).normalize(); }
    // Bodenkontakt je Punkt: Stoß gegen das Eindringen, Reibung, Lage aus dem Boden heben
    let lift = 0, touch = 0;
    for (let it = 0; it < 2; it++) {
      for (const p0 of this.pts) {
        _r.copy(p0).applyQuaternion(this.q);
        const px = c.x + _r.x, py = c.y + _r.y, pz = c.z + _r.z, g = T.ground(px, pz, py + 1);
        if (py > g + 0.005) continue;
        touch++;
        if (it === 0) lift = Math.max(lift, g - py);
        T.normal(px, pz, py + 1, _n);
        _v.crossVectors(om, _r).add(v);   // Tempo am Punkt
        const vn = _v.dot(_n);
        if (vn >= 0) continue;
        // Normalstoß, leichtes Abprallen bei schnellen Aufschlägen
        const e = vn < -3 ? 0.18 : 0;
        _a.crossVectors(_r, _n); this._wInv(_a); _t.crossVectors(_a, _r);
        const kn = 1 / M + _n.dot(_t), jn = -(1 + e) * vn / kn;
        this._imp(_r, _n, jn);
        if (vn < -2 && it === 0) this.hits.push({ x: px, y: g, z: pz, v: -vn });
        // Reibung (Gras, Erde): höchstens 0,55 mal Normalstoß
        _v.crossVectors(om, _r).add(v);
        _t.copy(_v).addScaledVector(_n, -_v.dot(_n));
        const vt = _t.length();
        if (vt < 1e-5) continue;
        _t.divideScalar(vt);
        _a.crossVectors(_r, _t); this._wInv(_a); _w.crossVectors(_a, _r);
        const kt = 1 / M + _t.dot(_w), jt = Math.min(vt / kt, 0.55 * jn);
        this._imp(_r, _t, -jt);
      }
    }
    if (lift > 0) c.y += lift;
    // Luft und Liegen dämpfen die Drehung; zur Ruhe kommen
    om.multiplyScalar(1 - Math.min(1, (touch ? 2.2 : 0.15) * dt));
    if (touch) v.multiplyScalar(1 - Math.min(1, 0.6 * dt));
    this.rest = touch && v.length() < 0.25 && om.length() < 0.5 ? this.rest + dt : 0;
    if (this.rest > 0.4) { this.sleep = true; v.set(0, 0, 0); om.set(0, 0, 0); }
  }

  /** beim Start: eingefederte Reifen und Felgen aus dem Boden heben */
  unsink(T) { const m = this.lowest(T); if (m < 0) this.c.y -= m; return this; }

  /** tiefster Punkt über dem Boden (für Tests) */
  lowest(T) {
    let m = 9;
    for (const p0 of this.pts) {
      _r.copy(p0).applyQuaternion(this.q).add(this.c);
      m = Math.min(m, _r.y - T.ground(_r.x, _r.z, _r.y + 1));
    }
    return m;
  }
}
