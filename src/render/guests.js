// Gäste, andere Radfahrer und Fahrgäste der Lifte im Bild (v26). Lagen aus trail/park/guests.js und riders.js.
// Gruppen entstehen erst in der Nähe (je Bild höchstens ein Mensch, damit nichts ruckelt), fern grob, nah fein.
import * as THREE from 'three';
import { PeopleBatch, PEOPLE_U, peopleMaterial, personMaterial } from './people.js';
import { BikerFig } from './bikers.js';
import { cabinCount } from './lifts.js';

const SEE = 240, FINE = 26, MOVE = 55;   // Sicht, feine Figuren, Radfahrer mit bewegten Beinen

export class GuestView {
  /** Q: Grafikstufe (lowq: nur grobe Figuren). */
  constructor(parts, guests, riders, lifts, Q, shadow) {
    this.parts = parts; this.guests = guests; this.riders = riders; this.lifts = lifts; this.shadow = shadow; this.low = !!Q.lowq;
    this.see = Q.tier === 'minimal' ? 110 : Q.lowq ? 160 : SEE;
    this.group = new THREE.Group(); this.group.name = 'Gäste';
    const M = peopleMaterial(parts); this.mat = M.m; this.depth = M.depth;
    this.G = guests.groups.map((g) => ({ ...g, far: null, near: null }));
    this.jobs = [];
    this.R = riders.list.map((r) => ({ r, far: null, fig: null }));
    this.t = 0;
    this.lift = lifts.map(() => null);
  }

  _mesh(batch) {
    const m = new THREE.Mesh(batch.geometry(), this.mat);
    m.castShadow = this.shadow; m.receiveShadow = true; m.customDepthMaterial = this.depth;
    this.group.add(m);
    return m;
  }

  /** Auftrag: list Mensch für Mensch zusammenbauen, danach unter key ablegen. */
  _order(o, key, list, low, done) {
    if (o[`job_${key}`]) return;
    o[`job_${key}`] = true;
    this.jobs.push({ batch: new PeopleBatch(this.parts, low), list, i: 0, done: (b) => { o[key] = this._mesh(b); done?.(o[key]); } });
  }

  update(dt, cam, me) {
    this.t += dt; PEOPLE_U.uT.value = this.t;
    const K = PEOPLE_U.uKnock.value;
    for (let i = 0; i < 4; i++) { const k = this.guests.knocked[i]; if (k) K[i].set(k.id, k.down, k.fx, k.fz); else K[i].set(-9, 0, 0, 1); }
    const cx = cam.position.x, cz = cam.position.z;
    // Bau: nahe Gruppen zuerst, je Bild ein Mensch
    if (this.jobs.length) { const j = this.jobs[0]; if (j.i < j.list.length) j.batch.add(j.list[j.i++]); if (j.i >= j.list.length) { this.jobs.shift(); j.done(j.batch); } }
    const lod = (o, d, list) => {
      const vis = d < this.see, fine = !this.low && d < FINE;
      if (vis && !o.far) this._order(o, 'far', list, true);
      if (!this.low && d < FINE + 22 && !o.near) this._order(o, 'near', list, false);
      if (o.near) o.near.visible = vis && fine;
      if (o.far) o.far.visible = vis && !(fine && o.near);
    };
    for (const g of this.G) lod(g, Math.hypot(g.x - cx, g.z - cz), g.list.map((q) => q.gid === undefined ? Object.assign(q, { gid: q.id }) : q));
    // Radfahrer: in der Nähe mit Skelett, tretend, drehende Räder; fern ein festes Netz. Lage je Bild
    this.riders.update(dt, me);
    let made = this.jobs.length > 0;
    for (const o of this.R) {
      const r = o.r, d = Math.hypot(r.x - cx, r.z - cz), vis = d < this.see, move = !this.low && d < MOVE;
      if (vis && !o.far) this._order(o, 'far', [{ x: 0, y: 0, z: 0, rot: 0, kind: 'biker', pose: 'fahren', seed: r.seed, bike: 'fahren' }], true);
      if (!this.low && d < MOVE + 30 && !o.fig && !made) { o.fig = new BikerFig(this.parts, r.seed, this.one ||= personMaterial(this.parts), this.shadow); this.group.add(o.fig.root); made = true; }
      if (o.fig) { o.fig.root.visible = move; if (move) o.fig.update(r); }
      if (o.far) o.far.visible = vis && !(move && o.fig);
      for (const m of [o.fig?.root, o.far]) if (m) { m.rotation.set(-r.pitch, Math.PI - r.heading, r.lean, 'YXZ'); m.position.set(r.x, r.y, r.z); }
    }
    // Fahrgäste: zwei Menschen je zweite Gondel, auf dem Sessellift jede dritte Bank; Lage folgt der Kabine
    this.lifts.forEach((L, li) => {
      if (this.low || !L.inst) return;
      const gondel = L.def.kind === 'gondel', o = this.lift[li] ||= {};
      if (!o.far && !o.job_far) {
        const y = -L.def.hang + (gondel ? -1.02 : -0.44), list = gondel
          ? [{ x: 0.45, y, z: -0.55, rot: 0 }, { x: -0.4, y, z: -0.55, rot: 0 }, { x: 0.1, y, z: 0.55, rot: Math.PI }]
          : [{ x: 0.55, y, z: 0.02, rot: Math.PI }, { x: -0.5, y, z: 0.02, rot: Math.PI }];
        this.jobs.push({ batch: new PeopleBatch(this.parts, true), i: 0, list: list.map((q, i) => ({ ...q, kind: i % 2 ? 'gast' : 'biker', pose: 'gondel', seed: 700 + li * 9 + i })), done: (b) => {
          const n = cabinCount(L); o.step = gondel ? 2 : 3;
          o.far = new THREE.InstancedMesh(b.geometry(), this.mat, Math.floor(n / o.step));
          o.far.frustumCulled = false; this.group.add(o.far);
        } });
        o.job_far = true;
      }
      // Kabine 0 gehört dem Spieler, deshalb Versatz 1
      if (o.far) { for (let i = 0; i < o.far.count; i++) { L.inst.getMatrixAt(i * o.step + 1, this.m ||= new THREE.Matrix4()); o.far.setMatrixAt(i, this.m); } o.far.instanceMatrix.needsUpdate = true; }
    });
  }
}
