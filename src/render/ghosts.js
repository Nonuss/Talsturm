// Gegner und eigener Geist im Bild (v40). Gegner sehen aus wie echte Radfahrer mit Namensschild, dein Geist ist halb
// durchsichtig in Farnlicht. Niemand ist ein Hindernis; dicht an der Kamera verschwinden sie, damit sie nie die Sicht nehmen.
import * as THREE from 'three';
import { personMaterial } from './people.js';
import { BikerFig } from './bikers.js';

export const SEEDS = { gold: 913, silber: 904, bronze: 926, du: 1 };

export function schild(name, farbe) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 72;
  const x = c.getContext('2d');
  x.font = '800 46px "Big Shoulders Stencil Display", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const w = Math.min(248, x.measureText(name.toUpperCase()).width + 44);
  x.fillStyle = '#17211b'; x.fillRect(128 - w / 2, 4, w, 58); x.fillStyle = farbe; x.fillRect(128 - w / 2, 62, w, 6);
  x.fillStyle = '#eee9dd'; x.fillText(name.toUpperCase(), 128, 35);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  s.renderOrder = 8;
  return s;
}

export class GhostView {
  constructor(scene, parts, shadow) { this.scene = scene; this.parts = parts; this.shadow = shadow; this.figs = {}; this.on = []; }

  _fig(g) {
    if (this.figs[g.id]) return this.figs[g.id];
    const du = g.id === 'du', mat = personMaterial(this.parts);
    if (du) { mat.transparent = true; mat.opacity = 0.42; mat.emissive = new THREE.Color('#c6d64a'); mat.emissiveIntensity = 0.45; mat.depthWrite = true; }
    const f = new BikerFig(this.parts, SEEDS[g.id], mat, this.shadow && !du), s = schild(g.name, g.farbe);
    this.scene.add(f.root, s);
    return this.figs[g.id] = { f, s, r: { roll: 0, crank: 0, push: 0, squat: 0, look: 0 }, y: 0 };
  }

  /** L: [{ id, name, farbe, seite, ghost }], leer nimmt alle aus dem Bild. */
  set(L) {
    this.on = L;
    for (const [id, o] of Object.entries(this.figs)) if (!L.some((g) => g.id === id)) o.f.root.visible = o.s.visible = false;
    for (const g of L) this._fig(g);
  }

  /** t: Rennzeit; ich: Lage des Spielers; zeigen: false in Karte und Menü. */
  update(dt, t, cam, ich, zeigen = true) {
    const frei = Math.max(1.7, cam.position.distanceTo(ich) * 0.9);   // zwischen Kamera und Spieler steht niemand
    for (const g of this.on) {
      const o = this._fig(g), G = g.ghost.at(t), { f, s, r } = o, c = Math.cos(G.heading), sn = Math.sin(G.heading), w = Math.min(1, t / 4), u = (g.start || 0) + ((g.seite || 0) - (g.start || 0)) * w * w * (3 - 2 * w);   // am Start nebeneinander
      const x = G.x + c * u, z = G.z + sn * u, d = Math.hypot(x - cam.position.x, G.y + 1 - cam.position.y, z - cam.position.z);
      const da = zeigen && G.da && d < 420 && !(g.id === 'du' && Math.hypot(x - ich.x, z - ich.z) < 1.6);
      f.root.visible = da && d > frei; s.visible = da && d > 5;
      if (!da) continue;
      const luft = Math.abs(G.pitch) > 0.9;
      r.roll += (G.v / 0.37) * dt; r.push += ((G.v < 9 && G.v > 0.5 ? 1 : 0.12) - r.push) * Math.min(1, dt * 4);
      r.crank += (r.push > 0.4 ? Math.min(9, 2.4 + G.v * 0.55) : 0) * dt;
      const ruck = Math.abs(G.y - o.y - (o.vy || 0) * dt); o.vy = dt > 0 ? (G.y - o.y) / dt : 0; o.y = G.y;
      r.squat += ((luft ? 0.9 : Math.min(1, 0.25 + ruck * 14)) - r.squat) * Math.min(1, dt * 7);
      if (d < 90) f.update(r);
      f.root.rotation.set(-G.pitch, Math.PI - G.heading, G.lean, 'YXZ'); f.root.position.set(x, G.y, z);
      const k = Math.max(0.9, d * 0.075); s.scale.set(k, k * 0.28, 1); s.position.set(x, G.y + 2.15 + k * 0.1, z);
    }
  }
}
