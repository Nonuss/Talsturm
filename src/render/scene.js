// Trail-Welt: Himmel und Licht (sky.js), Talflanken (flanks.js), Trail-Streifen und Gelände in Stücken von 64 m,
// Wald, Steine und Pflanzen aus Modellen (forest.js, Ersatzformen bis die Modelle geladen sind), Schilder an Abschnittsanfängen und Gabelungen, Holzstege als Bretter.
import * as THREE from 'three';
import { Q } from '../quality.js';
import { buildPartArrays, CHUNK, HALF_W } from './meshjobs.js';
import { ChunkQueue } from './chunkqueue.js';
import { Sky, SUN_DIR } from './sky.js';
import { paletteAt } from '../trail/biome.js';
import { makeGroundMaterial, makePlankMaterial } from './groundmat.js';
import { buildSkyDeck } from './skydeck.js';
import { Flanks } from './flanks.js';
import { Forest } from './forest.js';
import { rockForms } from './rockforms.js';
import { almForms } from './almforms.js';
import { scatter } from '../terrain/scatter.js';
import { branchSpan } from './terrainmesh.js';
import { makeWaterMaterial, waterRibbon } from './water.js';
import { Mist } from './mist.js';
import { Meadow } from './meadow.js';
import { M } from '../game/mood.js';
import { Laternen } from './moodfx.js';
import { beschneien } from './schnee.js';

export { SUN_DIR };

const BACK = 150;
const GRASS0 = [0.37, 0.44, 0.23];   // Gras im Sommerwald (biome.js), Bezug für die Tönung der Halme
const DIFF_COL = { gruen: 0x2e8b46, blau: 0x2f6fd6, rot: 0xd33a2c, schwarz: 0x1a1a1a };
const HARDER = { gruen: 'blau', blau: 'rot', rot: 'schwarz', schwarz: 'schwarz' };
const PAPIER = '#eee9dd', SIGN_FONT = '800 82px "Big Shoulders Stencil Display", Impact, sans-serif';

/** Was der Netzbau im Hintergrund von der Grafikstufe braucht (Q selbst lässt sich nicht verschicken). */
const meshQ = () => ({ land: Q.land, strip: Q.strip });

function geo({ positions, colors, normals, index, mix, lod, lane }) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  if (mix) g.setAttribute('gmix', new THREE.BufferAttribute(mix, 4));   // mix ist in GLSL schon vergeben
  if (lane) g.setAttribute('lane', new THREE.BufferAttribute(lane, 1));   // 0 festgefahren, 1 lose (nur Trail-Streifen)
  // ein Dreiecksfeld für beide Feinheiten: zuerst das feine, dahinter das grobe für die Ferne (_lod wählt den Bereich)
  const all = new Uint32Array(index.length + (lod ? lod.length : 0));
  all.set(index); if (lod) all.set(lod, index.length);
  g.setIndex(new THREE.BufferAttribute(all, 1));
  g.userData.lod = [index.length, lod ? lod.length : 0];
  g.setDrawRange(0, index.length);
  g.computeBoundingSphere();
  return g;
}

export class GreyWorld {
  constructor(scene, line, terrain) {
    this.scene = scene; this.line = line; this.terrain = terrain;
    this.chunks = new Map();   // k -> Gruppe mit den fertigen Teilen
    this.queue = new ChunkQueue({ chunk: CHUNK, back: BACK, ahead: Q.ahead });
    // Trail-Streifen und Gelände entstehen im Hintergrund-Thread; beim Fahrer (Start, Neustart) direkt
    this.worker = null;
    if (typeof Worker !== 'undefined') {
      try {
        this.worker = new Worker(new URL('./meshworker.js', import.meta.url), { type: 'module' });
        this.worker.postMessage({ line: line.desc, q: meshQ() });
        this.worker.onmessage = ({ data }) => this._arrived(data);
        this.worker.onerror = (e) => { console.warn('Netzbau im Hintergrund aus:', e.message); this.worker = null; this.queue.wait.clear(); };
      } catch (e) { this.worker = null; }
    }
    this.root = new THREE.Group();
    scene.add(this.root);

    // Himmel, Sonne, Dunst und Fernberge
    this.skyBox = new Sky(scene, Q, line.worldSeed || 0);
    this.mist = new Mist(scene, Q, SUN_DIR);
    this.meadow = new Meadow(scene, terrain, Q, SUN_DIR);   // Halme und Blumen um den Fahrer
    this.sun = this.skyBox.sun;
    // Talflanken links und rechts, bis 2.000 m voraus
    this.flanks = new Flanks(scene, line, Q, Q.ahead);

    // gemeinsame Materialien und Formen
    this.mStrip = makeGroundMaterial({}, Q, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    this.mLand = makeGroundMaterial({}, Q);
    this.mPost = beschneien(new THREE.MeshLambertMaterial({ color: 0x8a6b4a }), 0.95, 0.5);
    this.mPlank = makePlankMaterial(null);
    this.mSign = Object.fromEntries(Object.entries(DIFF_COL).map(([k, c]) => [k, new THREE.MeshLambertMaterial({ color: c })]));
    this.forest = new Forest(null, Q, scene);
    this.lastPrune = 0;
    this.gBox = new THREE.BoxGeometry(1, 1, 1);
    this.lichtBaeume = [];
  }

  /** up: Blick den Berg hinauf (Lift), dann wird das Fenster der Stücke und Flanken nach oben verschoben. */
  update(camPos, d, riderPos = camPos, camera = null, up = false) {
    const dq = up ? d - this.queue.ahead + BACK : d;
    const { drop, build } = this.queue.plan(dq), kR = Math.floor(Math.max(0, dq) / CHUNK);
    for (const k of drop) { const c = this.chunks.get(k); if (c) { this._drop(c); this.chunks.delete(k); } }
    for (const { k, part } of build) {
      if (this.worker && part !== 'forest' && Math.abs(k - kR) > 1) { this.queue.pending(k, part); this.worker.postMessage({ k, part }); continue; }
      this._part(k, part); this.queue.done(k, part);
    }
    this.flanks.update(up ? riderPos.z + 1700 : riderPos.z, up ? d - 1700 : d);
    this.forest.update(camPos, camera);
    this._lod(camPos.z);
    // Bäume weit hinter dem Fahrer aus dem Speicher (Kollision braucht sie nicht mehr)
    if (up) this.lastPrune = Math.min(this.lastPrune, d);
    else if (d - this.lastPrune > 100) { this.lastPrune = d; this.terrain.prune(this.line.at(Math.max(0, d - BACK - CHUNK)).z); }
    this.skyBox.update(camPos, riderPos, performance.now() / 1000);
    if (this.mWater) this.mWater.uniforms.uTime.value = (performance.now() / 1000) % 1000;
    this.skyBox.biome(paletteAt(this.line, Math.max(0, d)));
    this.mist.update(d, this.line, this.terrain, (s) => Math.max(paletteAt(this.line, s).mist, M.mist), this.scene.fog.color, performance.now() / 1000);
    if (camera) { const P = paletteAt(this.line, Math.max(0, d)), G0 = GRASS0; this.meadow.update(camPos, camera, performance.now() / 1000, P.grass.map((v, i) => (v / G0[i]) ** 2.2)); }
  }

  /** Ergebnis aus dem Hintergrund: nur einsetzen, wenn noch erwartet (Stück nicht verworfen, nicht schon direkt gebaut). */
  _arrived({ k, part, m }) {
    if (!this.queue.isPending(k, part) || this.queue.has(k, part)) return;
    this._mesh(k, part, m);
    this.queue.done(k, part);
  }

  /** Ferne Stücke mit grobem Netz zeichnen (Trail-Streifen ab 130 m, Gelände ab 230 m). */
  _lod(z) {
    if (this.lodZ !== null && Math.abs(z - this.lodZ) < 8) return;
    this.lodZ = z;
    for (const g of this.chunks.values()) for (const m of g.children) {
      const L = m.userData.ground && m.geometry.userData.lod;
      if (!L || !L[1]) continue;
      const b = m.geometry.boundingBox || (m.geometry.computeBoundingBox(), m.geometry.boundingBox);
      const d = Math.max(b.min.z - z, z - b.max.z), far = d > (m.userData.ground === 'strip' ? 130 : 230);
      m.geometry.setDrawRange(far ? L[0] : 0, far ? L[1] : L[0]);
    }
  }

  _group(k) {
    let g = this.chunks.get(k);
    if (!g) { g = new THREE.Group(); this.chunks.set(k, g); this.root.add(g); }
    return g;
  }

  _mesh(k, part, m) {
    const mesh = new THREE.Mesh(geo(m), part === 'strip' ? this.mStrip : this.mLand);
    mesh.receiveShadow = true;
    mesh.userData.ground = part;
    this._group(k).add(mesh);
    this.lodZ = null;
  }

  /** Ein Teil eines Stücks direkt bauen: Trail-Streifen, Gelände oder Wald mit Schildern und Stegen. */
  _part(k, part) {
    if (part !== 'forest') { this._mesh(k, part, buildPartArrays(this.terrain, this.line, k, part, Q)); return; }
    const s0 = k * CHUNK, s1 = s0 + CHUNK, g = this._group(k);
    this.line.ensure(s1 + 20);
    const fg = new THREE.Group();
    fg.userData.part = 'forest';
    g.add(fg);
    const sc = scatter(this.terrain, this.line, s0, s1, Q);
    if (M.schnee) for (const t of sc.trees) if (t.h > 4.5 && t.r && this.terrain.trailDist(t.x, t.z) < 8) this.lichtBaeume.push(t);   // für die Lichterketten
    fg.add(this.forest.build(sc));
    // Nacht: Laternen am Weg (im Bikepark an jedem Trail auf dieser Höhe)
    if (M.nacht) {
      this.laternen ??= new Laternen(this.terrain);
      if (this.line.park) for (const t of this.line.trails) { const [a, b] = branchSpan(t, s0, s1); if (b - a > 0.01) fg.add(this.laternen.build(t, a, b)); }
      else fg.add(this.laternen.build(this.line, s0, s1));
    }
    if (this.line.park) this._parkSigns(fg, s0, s1);
    else this._signs(fg, s0, s1);
    // Stege und Brücken: im Bikepark je Trail auf dieser Höhe
    if (this.line.park) for (const t of this.line.trails) { const [a, b] = branchSpan(t, s0, s1); if (b - a > 0.01) this._decks(fg, a, b, t); }
    else this._decks(fg, s0, s1);
  }

  /** Grafikstufe wurde zur Fahrt gesenkt (graphics.js): neue Stücke bauen mit dem neuen Gitter, Sicht voraus kürzer. */
  qualityChanged() {
    this.queue.ahead = Q.ahead;
    this.worker?.postMessage({ q: meshQ() });
  }

  /** Modelle sind geladen: Wald, Steine, Pflanzen (und mit ihnen Schilder und Stege) neu bauen. */
  /** Bodentexturen nachreichen (aus loadGroundTextures). */
  setGroundTextures(t) {
    this.groundTex = t;
    if (this.ultra) t = { ...(t || {}), ...this.ultra.ground };   // Ultra: Fotos für Erde, Waldboden, Gras und Fels
    if (!t) return;
    for (const m of [this.mStrip, this.mLand]) if (m.userData.ground) m.userData.ground.setTextures(t);
    if (t) { this.flanks.setRock(t.fels); this.skyBox.setRock(t.fels.col, this.flanks.rockMean()); }
    const old = this.mPlank;
    this.mPlank = makePlankMaterial(t);
    this.root.traverse((o) => { if (o.material === old) o.material = this.mPlank; });
    old.dispose();
  }

  /** Ultra-Materialien und Himmelslicht (ultra.js) */
  setUltra(u) {
    if (!u) return;
    this.ultra = u;
    this.forest.setUltra(u, SUN_DIR);
    this.setGroundTextures(this.groundTex || null);
    if (this.forest.models) this._rebuildForest();   // Kartenbäume auch in schon gebauten Stücken
  }

  _rebuildForest() {
    this.forest.reset();
    for (const [k, g] of this.chunks) {
      const fg = g.children.find((o) => o.userData.part === 'forest');
      if (fg) { g.remove(fg); this._dispose(fg); }
      this.queue.map.get(k)?.delete('forest');
    }
  }

  setModels(models) {
    this.forest.models = models && { ...models, ...(this.forms || (this.forms = { ...rockForms(), ...almForms() })) };   // Rotfels-Formen aus Code
    this._rebuildForest();
  }

  // Pfosten mit Brett; u = Abstand von der Trailmitte, Brett zeigt zum Fahrer
  _sign(g, s, u, diff, h = 1.6, size = 0.55) {
    const p = this.line.at(s), x = p.x + Math.cos(p.heading) * u, z = p.z + Math.sin(p.heading) * u;
    const y = this.terrain.height(x, z);
    const post = new THREE.Mesh(this.gBox, this.mPost);
    post.scale.set(0.1, h, 0.1); post.position.set(x, y + h / 2, z);
    const board = new THREE.Mesh(this.gBox, this.mSign[diff]);
    board.scale.set(size, size * 0.7, 0.04); board.position.set(x, y + h - size * 0.35, z);
    board.rotation.y = -p.heading;
    post.castShadow = board.castShadow = true;
    g.add(post, board);
  }

  _signs(g, s0, s1) {
    const { line } = this;
    for (const z of line.zones) {
      if (z.s0 >= s0 && z.s0 < s1) { const w = line.at(z.s0 + 2).width; this._sign(g, z.s0 + 2, w / 2 + 0.9, z.diff); }
      if (z.s0 > s1) break;
    }
    // Gabelung: hartes Schild an der Hauptlinie, leichtes an der Umfahrung
    for (const f of line.features) {
      if (!f.bypass) continue;
      const s = f.bypass.s0 - 8;
      if (s < s0 || s >= s1) continue;
      const diff = line.zoneAt(f.s0).diff, w = line.at(s).width, sd = f.bypass.side;
      this._sign(g, s, -sd * (w / 2 + 0.6), HARDER[diff], 1.2, 0.4);
      this._sign(g, s, sd * (w / 2 + 0.6), 'blau', 1.2, 0.4);
    }
    for (const b of line.branches || []) if (b.sFork >= s0 && b.sFork < s1) this._forkSign(g, b);
  }

  /** Bikepark: am Anfang jedes Trails ein Wegweiser mit Name und Farbe, an Umfahrungen die kleinen Schilder wie im Endlos. */
  _parkSigns(g, s0, s1) {
    for (const t of this.line.trails) {
      const [a, b] = branchSpan(t, s0, s1);
      if (b - a < 0.01) continue;
      const s = t.stripA + 4;
      if (s >= a && s < b) {
        const p = t.at(s), side = p.heading > 0 ? -1 : 1, u = side * (p.width / 2 + 1.2);
        const x = p.x + Math.cos(p.heading) * u, z = p.z + Math.sin(p.heading) * u, y = this.terrain.height(x, z);
        const post = new THREE.Mesh(this.gBox, this.mPost);
        post.scale.set(0.12, 2.1, 0.12); post.position.set(x, y + 1.05, z); post.castShadow = true;
        const board = new THREE.Mesh(this.gBox, [this.mPost, this.mPost, this.mPost, this.mPost, this._signFace(t.name.toUpperCase(), -side, t.diff), this.mPost]);
        board.scale.set(1.5, 0.34, 0.05); board.position.set(x - Math.cos(p.heading) * side * 0.4, y + 1.85, z - Math.sin(p.heading) * side * 0.4);
        board.rotation.y = -p.heading; board.castShadow = true;
        g.add(post, board);
      }
      for (const f of t.features) {
        if (!f.bypass) continue;
        const q = f.bypass.s0 - 8;
        if (q < a || q >= b) continue;
        const p = t.at(q), sd = f.bypass.side, diff = t.zoneAt(f.s0).diff;
        for (const [u, d] of [[-sd * (p.width / 2 + 0.6), HARDER[diff]], [sd * (p.width / 2 + 0.6), 'blau']]) {
          const x = p.x + Math.cos(p.heading) * u, z = p.z + Math.sin(p.heading) * u, y = this.terrain.height(x, z);
          const post = new THREE.Mesh(this.gBox, this.mPost), board = new THREE.Mesh(this.gBox, this.mSign[d]);
          post.scale.set(0.1, 1.2, 0.1); post.position.set(x, y + 0.6, z);
          board.scale.set(0.4, 0.28, 0.04); board.position.set(x, y + 1.06, z); board.rotation.y = -p.heading;
          post.castShadow = board.castShadow = true;
          g.add(post, board);
        }
      }
    }
  }

  /** Wegweiser an einer Gabel: oben die Sprunglinie mit Pfeil zu ihrer Seite, darunter die Hauptlinie mit ihrem Namen. */
  _forkSign(g, b) {
    const { line } = this;
    // Stelle zwischen den Wegen, wo sie sich gerade trennen (Abstand der Mitten breiter als beide Wege plus 1,5 m)
    const wm = line.widthAt(b.sFork + 10);
    let t = 6;
    while (t < b.end / 3 && Math.abs(line.nearest(b.X[t], b.Z[t]).u) < (wm + b.width) / 2 + 1.5) t++;
    const pb = b.at(t), n = line.nearest(pb.x, pb.z), pm = line.at(n.s);
    const x = (pb.x + pm.x) / 2, z = (pb.z + pm.z) / 2, y = this.terrain.height(x, z), h = line.at(b.sFork).heading;
    const post = new THREE.Mesh(this.gBox, this.mPost);
    post.scale.set(0.12, 2.1, 0.12); post.position.set(x, y + 1.05, z);
    post.castShadow = true;
    g.add(post);
    const zone = line.zoneAt(b.sFork + 30);
    const boards = [[b.zone.name.toUpperCase(), b.side, b.zone.diff], [zone.name.toUpperCase(), -b.side, zone.diff]];
    boards.forEach(([text, dir, diff], i) => {
      const board = new THREE.Mesh(this.gBox, [this.mPost, this.mPost, this.mPost, this.mPost, this._signFace(text, dir, diff), this.mPost]);
      board.scale.set(1.5, 0.34, 0.05);
      // Brett steht zur Seite seines Wegs hinaus, wie ein Pfeil
      board.position.set(x + Math.cos(h) * dir * 0.45, y + 1.85 - i * 0.42, z + Math.sin(h) * dir * 0.45);
      board.rotation.y = -h;
      board.castShadow = true;
      g.add(board);
    });
  }

  /** Vorderseite eines Wegweisers: Farbe der Schwierigkeit, Name in Schablonenschrift, Pfeil zur Seite (dir rechts positiv). */
  _signFace(text, dir, diff) {
    const key = `${text}|${dir}|${diff}`;
    this.signFaces ??= new Map();
    if (this.signFaces.has(key)) return this.signFaces.get(key);
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 232;
    const x = c.getContext('2d'), col = '#' + DIFF_COL[diff].toString(16).padStart(6, '0');
    x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = PAPIER;
    x.fillRect(12, 12, c.width - 24, 8); x.fillRect(12, c.height - 20, c.width - 24, 8);
    // Pfeil an der Seite des Wegs
    const ax = dir > 0 ? c.width - 70 : 70, s = dir > 0 ? 1 : -1;
    x.beginPath(); x.moveTo(ax + s * 44, 116); x.lineTo(ax - s * 30, 50); x.lineTo(ax - s * 30, 182); x.closePath(); x.fill();
    x.font = SIGN_FONT; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, c.width / 2 - s * 40, 122, c.width - 240);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const m = new THREE.MeshLambertMaterial({ map: tex });
    // erst merken, wenn die Schablonenschrift geladen war (sonst beim nächsten Bau neu zeichnen)
    if (document.fonts?.check(SIGN_FONT)) this.signFaces.set(key, m);
    return m;
  }

  _decks(g, s0, s1, line = this.line) {
    const planks = [];
    for (const f of line.features) if (f.type === 'sky' && f.s1 >= s0 && f.s0 < s1) buildSkyDeck(g, line, this.terrain, f, s0, s1, this.gBox, this.mPlank, this.mPost);
    for (const f of line.features) {
      if (f.type !== 'deck' || f.s1 < s0 || f.s0 >= s1) continue;
      const L0 = f.sLip ?? f.s0;
      for (let x = 0; x < f.p.L; x += 0.5) {
        const s = L0 + x + 0.25;
        if (s < s0 || s >= s1) continue;
        const h = f.height * Math.min(1, (x + 0.25) / f.p.Lu, (f.p.L - x - 0.25) / f.p.Lu);
        if (h <= 0.02) continue;
        const sl = f.height * (x + 0.25 < f.p.Lu ? 1 / f.p.Lu : f.p.L - x - 0.25 < f.p.Lu ? -1 / f.p.Lu : 0);
        planks.push({ p: line.at(s), h, sl, s });
      }
    }
    // Brücken über Schlucht und Fluss (Umfahrung einer Lücke) und Wasser in der Sohle
    for (const f of line.features) {
      if (!f.gap || f.sLip < s0 || f.sLip >= s1) continue;
      const b = f.bypass, T = f.p.T;
      for (let x = -0.4, i = 0; x < T + 0.4; x += 0.5, i++) {
        const p = line.at(f.sLip + x), u = b.side * (f.gap.b0 + f.gap.b1) / 2;
        planks.push({ p, h: p.xs * Math.max(-p.width / 2, Math.min(p.width / 2, u)), sl: 0, s: f.sLip + x, u, wd: f.gap.b1 - f.gap.b0, leg: i % 4 === 0 });
      }
      this._water(g, f);
    }
    if (!planks.length) return;
    const top = new THREE.InstancedMesh(this.gBox, this.mPlank, planks.length), legs = new THREE.InstancedMesh(this.gBox, this.mPost, planks.length * 2);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3(), sc = new THREE.Vector3();
    const Z = new THREE.Matrix4().makeScale(0, 0, 0);
    planks.forEach(({ p, h, sl, u = 0, wd = p.width, leg = true }, i) => {
      const dy = -(p.y - line.at(p.s + 0.1).y) / 0.1;   // Gefälle der Trailgrundlinie
      e.set(Math.atan(dy + sl), -p.heading, 0);
      q.setFromEuler(e);
      const cx = p.x + Math.cos(p.heading) * u, cz = p.z + Math.sin(p.heading) * u;
      m.compose(v.set(cx, p.y + h - 0.04, cz), q, sc.set(wd, 0.08, 0.48)); top.setMatrixAt(i, m);
      for (const side of [-1, 1]) {
        const j = i * 2 + (side > 0 ? 1 : 0);
        if (!leg) { legs.setMatrixAt(j, Z); continue; }
        const x = cx + Math.cos(p.heading) * side * (wd / 2 - 0.1), z = cz + Math.sin(p.heading) * side * (wd / 2 - 0.1);
        const yb = this.terrain.height(x, z), len = Math.max(0.05, p.y + h - 0.08 - yb);
        m.compose(v.set(x, yb + len / 2, z), q.identity(), sc.set(u ? 0.18 : 0.1, len, u ? 0.18 : 0.1)); legs.setMatrixAt(j, m);
      }
    });
    top.castShadow = legs.castShadow = true; top.receiveShadow = true;
    top.computeBoundingSphere(); legs.computeBoundingSphere();
    g.add(top, legs);
  }

  /** Wasser unter einer Lücke: in der Schlucht ein flacher Bach quer zum Trail, beim Fluss das ganze Flussband (river.js). */
  _water(g, f) {
    if (!this.mWater) { this.mWater = makeWaterMaterial(this.scene, SUN_DIR); if (this.scene.fog) this.mWater.uniforms.uHz.value = this.scene.fog.color; }
    const G = f.gap, T = f.p.T;
    if (!G.chasm) { if (this.terrain.rivers) for (const rb of this.terrain.rivers.ribbons(f.sLip - 0.01, f.sLip + 0.01)) g.add(waterRibbon(rb.rows, rb.flow, this.mWater)); return; }
    const p = this.line.at(f.sLip + T / 2), q = this.line.at(f.sLip + T / 2 + 1), cs = Math.cos(p.heading), sn = Math.sin(p.heading);
    if (G.fy === undefined) this.terrain.height(p.x, p.z);   // legt die Sohle fest
    const fl = Math.hypot(q.x - p.x, q.z - p.z), fx = (q.x - p.x) / fl, fz = (q.z - p.z) / fl, L = G.half + G.fade * 0.1, rows = [];
    for (let a = -L; a <= L; a += 1) rows.push({ a, x: p.x + cs * a, z: p.z + sn * a, y: G.fy + 0.25, cx: fx, cz: fz, hw: (T - 1.8) / 2, slope: 0.02 });
    g.add(waterRibbon(rows, 1, this.mWater));
  }

  _drop(g) {
    this.root.remove(g);
    this._dispose(g);
  }

  _dispose(g) {
    g.traverse((o) => { if (o.userData.trees) this.forest.drop(o.userData.trees); });
    g.traverse((o) => { if ((o.isMesh || o.isPoints) && !o.isInstancedMesh && o.geometry !== this.gBox) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); });
  }

  dispose() {
    if (this.worker) this.worker.terminate();
    for (const c of this.chunks.values()) this._drop(c);
    this.chunks.clear();
    this.scene.remove(this.root);
    this.skyBox.dispose();
    this.flanks.dispose();
    for (const x of [this.mStrip, this.mLand, this.mPost, this.mPlank, ...Object.values(this.mSign), this.gBox]) x.dispose();
    if (this.mWater) this.mWater.dispose();
    this.mist.dispose();
    this.meadow.dispose();
    this.forest.dispose();
  }
}
