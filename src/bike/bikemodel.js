// Radformen für den Shop (v28, Teile neu v29): Rahmen, Gabel, Lenker, Laufräder, Reifen und Kurbel aus raeder.glb
// (tools/blender_raeder.py), Pedale aus rider.glb. Fehlt raeder.glb, bleibt das Rad aus rider.glb.
// Färbt Rahmen, Akzent und Felgen je Rad um (Eckpunktfarben) und zeichnet den Schriftzug aufs Unterrohr.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const FORM_TEILE = ['Frame', 'Swingarm', 'ShockBody', 'ShockShaft', 'ForkUpper', 'ForkLower'];
const REIFEN = { enduro: 'grob', downhill: 'grob', trail: 'fein', dirt: 'fein' };   // Stollen je Form
export const GLEICH = ['Cockpit', 'Crank', 'PedalL', 'PedalR', 'WheelF', 'WheelR', 'TireF', 'TireR'];
const LACK = new THREE.Color('#b5653a'), AKZENT = new THREE.Color('#c6d64a'), SCHWARZ = new THREE.Color('#111312');
const SCHRIFT = { Farnhart: ['800 92px "Big Shoulders Stencil Display", Impact, sans-serif', '2px'], Steinkar: ['italic 600 84px "Instrument Sans", system-ui, sans-serif', '10px'], Klapotetz: ['700 76px "JetBrains Mono", ui-monospace, monospace', '-3px'], Talsturm: ['800 96px "Big Shoulders Stencil Display", Impact, sans-serif', '8px'] };
const HOCH = new THREE.Vector3(0, 1, 0), DIR = new THREE.Vector3();
const nah = (c, i, q) => Math.abs(c.getX(i) - q.r) + Math.abs(c.getY(i) - q.g) + Math.abs(c.getZ(i) - q.b) < 0.05;

export class BikeModels {
  constructor(base = import.meta.env.BASE_URL) { this.base = base; this.geo = {}; this.P = {}; this.wait = null; this.decals = new Map(); this.bunt = new Map(); }

  /** gemeinsame Teile aus dem Fahrermodell übernehmen (vor dem Einbau) */
  setShared(get, mats) {
    for (const n of GLEICH) this.geo[n] = get(n).geometry;
    this.pedal = { PedalL: get('PedalL').position.clone(), PedalR: get('PedalR').position.clone() };
    this.mats = mats;
  }
  load() {
    this.wait ||= new GLTFLoader().loadAsync(`${this.base}models/raeder.glb`).then((g) => {
      g.scene.traverse((o) => {
        if (o.isMesh) this.geo[o.name] = o.geometry;
        else if (o.name.startsWith('P_')) this.P[o.name.slice(2)] = o.position.clone();
      });
      const d = 1.25;   // Radstand: der hintere Reifen ist der vordere, nach hinten geschoben
      for (const q of ['grob', 'fein']) this.geo[`TireR_${q}`] = this.geo[`TireF_${q}`].clone().translate(0, 0, d);
      return this;
    });
    return this.wait;
  }

  /** Stahlfeder (liegt entlang +Y ab dem oberen Teller) zwischen die Augen F und S des Dämpfers spannen; false: Luftdämpfer */
  feder(mesh, model, F, S) {
    const A = this.P[`CoilA_${model}`], B = this.P[`CoilB_${model}`];
    mesh.visible = !!A;
    if (!A) return false;
    const F0 = this.P[`ShockF_${model}`], S0 = this.P[`ShockS_${model}`];
    const oben = A.distanceTo(F0), d = DIR.subVectors(S, F), L = d.length() - oben - B.distanceTo(S0);
    d.normalize();
    mesh.position.copy(F).addScaledVector(d, oben);
    mesh.quaternion.setFromUnitVectors(HOCH, d);
    mesh.scale.set(1, L / A.distanceTo(B), 1);
    return true;
  }

  /** Name des Netzes für ein Teil einer Form: eigene Fassung der Form, sonst die gemeinsame */
  teil(n, model) {
    if (/^Tire/.test(n)) return `${n}_${REIFEN[model]}`;
    return this.geo[`${n}_${model}`] ? `${n}_${model}` : n;
  }
  /** Netz eines Teils in den Farben F des Rads (Reifen ungefärbt) */
  netz(n, model, F) { const k = this.teil(n, model); return /^Tire/.test(n) ? this.geo[k] : this.tinted(k, F); }

  /** Netz mit eigenen Farben; alles andere teilt es mit der Vorlage */
  tinted(name, farben) {
    const key = name + farben.slice(1).join();
    if (this.bunt.has(key)) return this.bunt.get(key);
    const g = this.geo[name], c = g.attributes.color;
    if (!g.userData.maske) {   // 1 Rahmen, 2 Akzent, 3 Felge
      const m = g.userData.maske = new Uint8Array(c.count), p = g.attributes.position, wheel = /^Wheel/.test(name);
      if (wheel) g.computeBoundingBox();
      const mid = wheel ? g.boundingBox.getCenter(new THREE.Vector3()) : null;
      for (let i = 0; i < c.count; i++) m[i] = nah(c, i, LACK) ? 1 : nah(c, i, AKZENT) ? 2 : wheel && nah(c, i, SCHWARZ) && Math.hypot(p.getY(i) - mid.y, p.getZ(i) - mid.z) > 0.285 ? 3 : 0;
    }
    const m = g.userData.maske, out = c.clone(), F = farben.slice(1).map((x) => new THREE.Color(x));
    for (let i = 0; i < c.count; i++) if (m[i]) { const q = F[m[i] - 1]; out.setXYZ(i, q.r, q.g, q.b); }
    const n = new THREE.BufferGeometry();
    for (const k in g.attributes) n.setAttribute(k, k === 'color' ? out : g.attributes[k]);
    n.setIndex(g.index); n.boundingBox = g.boundingBox; n.boundingSphere = g.boundingSphere;
    this.bunt.set(key, n);
    return n;
  }

  /** Schriftzug: Marke groß, Modell klein, in der Akzentfarbe (bei zu wenig Abstand zum Lack hell oder dunkel) */
  decalMaterial(def, farben) {
    const key = def.id + farben[0];
    if (this.decals.has(key)) return this.decals.get(key);
    const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
    const x = c.getContext('2d'), lum = (h) => { const q = new THREE.Color(h); return 0.3 * q.r + 0.59 * q.g + 0.11 * q.b; };
    const L = lum(farben[1]), col = Math.abs(Math.sqrt(lum(farben[2])) - Math.sqrt(L)) > 0.28 ? farben[2] : L > 0.2 ? '#141716' : '#f0ece1';
    const [font, sp] = SCHRIFT[def.marke] || SCHRIFT.Talsturm;
    x.fillStyle = col; x.textBaseline = 'middle'; x.font = font; x.letterSpacing = sp;
    const a = def.marke.toUpperCase(), w = Math.min(690, x.measureText(a).width);
    x.fillText(a, 24, 68, 690);
    x.font = '600 38px "Instrument Sans", system-ui, sans-serif'; x.letterSpacing = '1px';
    x.fillText(def.name, 24 + w + 34, 72, 1000 - w - 58);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false;
    const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.35, metalness: 0.1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    this.decals.set(key, m);
    return m;
  }

  /** ganzes Rad in Ruhelage für den Laden; mats: { rad, reifen: {TireF, TireR} } */
  group(def, f) {
    const G = new THREE.Group(), F = def.farben[f], M = this.mats;
    for (const n of FORM_TEILE) G.add(new THREE.Mesh(this.netz(n, def.model, F), M.rad));
    for (const n of GLEICH) {
      const o = new THREE.Mesh(this.netz(n, def.model, F), M.reifen[n] || M.rad);
      if (this.pedal[n]) o.position.copy(this.pedal[n]);
      G.add(o);
    }
    if (this.geo[`ShockCoil_${def.model}`]) {
      const o = new THREE.Mesh(this.netz('ShockCoil', def.model, F), M.rad);
      this.feder(o, def.model, this.P[`ShockF_${def.model}`], this.P[`ShockS_${def.model}`]);
      G.add(o);
    }
    G.add(new THREE.Mesh(this.geo[`Decal_${def.model}`], this.decalMaterial(def, F)));
    G.traverse((o) => { o.castShadow = o.receiveShadow = !!o.isMesh; });
    return G;
  }
}
