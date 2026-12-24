// Talflanken links und rechts: grobe Netze je 256 m z, vom Rand des Gelände-Stücks (160 m neben dem Trail) bis an den
// oberen Talrand. Höhe exakt wie das Gelände weit weg vom Trail (terrain.js hillRelief), am inneren Rand 0,5 m tiefer,
// damit das feine Gelände-Stück dort sicher oben liegt (Gipfelsturm: Zusatzfläche knapp darunter).
// Fernmodus: jenseits der Gelände-Stücke reicht die Flanke bis an den Trail und deckt den Talboden mit ab.
import * as THREE from 'three';
import { clamp, smoothstep, vnoise, fbm } from '../mathutil.js';
import { hillRelief } from '../terrain/terrain.js';
import { VALLEY } from '../terrain/valley.js';
import { computeNormals } from './meshjobs.js';
import { HAZE, SUN_DIR } from './sky.js';
import { beschneien } from './schnee.js';
import { M } from '../game/mood.js';
import { GRASS_TONE } from './meadow.js';
import { paletteAt } from '../trail/biome.js';

export const STRIP = 256;
const INNER0 = 160, TOP_STEP = 40;   // innerer Rand (Bikepark: line.inner)
const BACK = 300, AHEAD = 2000;

// Farben linear wie die Fernberge in sky.js: Wald unten, Almen auf flachen Stellen, Fels mit Schichtung, Geröll oben
const H = [HAZE.r, HAZE.g, HAZE.b];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// P: Farben der Welt (biome.js); karge Welten haben kaum Waldgürtel und mehr Fels
function flankColor(x, z, rise, ny, lit, d, P) {
  const y = clamp(rise / 1000, 0, 1), wood = Math.min(1, P.trees), bare = 1 - wood;
  const nz = vnoise(x / 60, z / 60), n2 = fbm(x / 140, z / 140 + y * 5), n3 = vnoise(x / 22 + 7, z / 22);
  let c;
  if (y < 0.25 + nz * 0.12 && ny > 0.45) c = mix(P.flankDry, P.flankWood, wood * (0.85 + 0.3 * n3));   // karg: kaum Wald
  else if (ny < 0.72 + nz * 0.1 + bare * 0.12) {
    const strata = 0.5 + 0.5 * Math.sin(y * (85 + bare * 60) + n2 * 9 + n3 * 2);
    const k = (0.62 + 0.34 * strata) * (0.85 + 0.3 * n3) * (0.7 + 0.5 * lit) * (1 + 0.4 * n2);
    c = P.flankRock.map((v) => v * k);
    const ledge = clamp((ny - 0.5 + (n2 - 0.5) * 0.5) * 3, 0, 1) * (y < 0.75 ? 1 : 0.3);
    c = mix(c, P.flankMeadow, ledge * 0.7);
  } else {
    c = mix(P.flankMeadow, P.flankDry, clamp(n2 * 1.4 - 0.2, 0, 1));
    if (y > 0.8 + nz * 0.08) c = mix(c, P.flankScree, 0.5);
    else if (y < 0.4) c = mix(c, P.flankWood, clamp((0.4 - y) * 4 * (n3 - 0.3), 0, 0.6) * wood);   // Waldinseln auf den Almen
  }
  const hz = P.haze.map((v) => v * v);   // Dunst linear
  return mix(c, mix(H, hz, bare + (1 - P.fog)), 0.3 * smoothstep(400, 2200, d));
}

/** Flanke einer Seite zwischen z0 und z1 (Reihenfolge egal). far: bis an den Trail, dort 3 m unter dem Hang. */
export function buildFlankStrip(line, z0, z1, side, q, far = false) {
  const INNER = line.inner || INNER0, SETTLE = INNER + 30;
  const zA = Math.max(z0, z1), zB = Math.min(z0, z1);
  const a = q.flankStep, L = VALLEY.top - INNER, b = (TOP_STEP - a) / L;
  // Spaltenabstand wächst linear von a (am Fuß) bis TOP_STEP (oben): d(i) = a/b (e^(b i) - 1)
  const cols = Math.ceil(Math.log(1 + b * L / a) / b) + 1 + (far ? Math.ceil(INNER / a) : 0);
  const rows = Math.ceil((zA - zB) / a) + 1;
  const P = new Float32Array(rows * cols * 3), rise = new Float32Array(rows * cols), dist = new Float32Array(rows * cols);
  const near = far ? Math.ceil(INNER / a) : 0;   // Spalten zwischen Trail und innerem Rand im Fernmodus
  const nMain = cols - near, iMax = Math.log(1 + b * L / a) / b;
  for (let r = 0; r < rows; r++) {
    const z = r === rows - 1 ? zB : zA - r * a;
    const p = line.at(line.sAtZ(z)), x0 = side * p.x + INNER, span = VALLEY.top - x0;
    for (let c = 0; c < cols; c++) {
      let u;   // Abstand vom Trail quer, in Richtung side
      if (c < near) u = INNER * c / near;
      else {
        const i = (c - near) / (nMain - 1) * iMax;
        u = x0 - side * p.x + (a / b) * (Math.exp(b * i) - 1) / L * Math.max(span, 1);
      }
      const x = p.x + side * u;
      let y = p.y + hillRelief(line, p, x, z);
      y -= (far ? 3 : 0.5) * (1 - smoothstep(INNER, SETTLE, u));
      const o = r * cols + c;
      P[o * 3] = x; P[o * 3 + 1] = y; P[o * 3 + 2] = z;
      rise[o] = Math.max(0, y - p.y); dist[o] = u;
    }
  }
  // Dreiecke mit der Vorderseite nach oben: Zeilen laufen zu kleinerem z, Spalten nach außen (side)
  const index = new Uint32Array((rows - 1) * (cols - 1) * 6);
  let k = 0;
  const flip = side > 0;
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
    const i0 = r * cols + c, i1 = i0 + 1, i2 = i0 + cols, i3 = i2 + 1;
    if (flip) { index.set([i0, i1, i2, i1, i3, i2], k); } else { index.set([i0, i2, i1, i1, i2, i3], k); }
    k += 6;
  }
  const N = computeNormals(P, index);
  const colors = new Float32Array(P.length), gras = new Float32Array(rows * cols);
  for (let o = 0; o < rows * cols; o++) {
    const nx = N[o * 3], ny = N[o * 3 + 1], nz = N[o * 3 + 2];
    const lit = Math.max(0, nx * SUN_DIR.x + ny * SUN_DIR.y + nz * SUN_DIR.z);
    const x = P[o * 3], z = P[o * 3 + 2];
    const pal = paletteAt(line, line.sAtZ(z));
    let c = flankColor(x, z, rise[o], ny, lit, dist[o], pal);
    // am Fuß in das Gras der Gelände-Stücke überblenden (gleiche Farbe und Fleckung wie terrainmesh.js, linear)
    const t = smoothstep(INNER, INNER + 160, dist[o]);
    gras[o] = 1 - t;
    if (t < 1) {
      const n = 0.85 + 0.25 * vnoise(x * 0.11, z * 0.11) + 0.08 * vnoise(x * 0.7, z * 0.7);
      c = mix(pal.grass.map((v) => Math.min(1, v * n) ** 2.2), c, t);
    }
    colors[o * 3] = c[0]; colors[o * 3 + 1] = c[1]; colors[o * 3 + 2] = c[2];
  }
  return { positions: P, colors, normals: N, index, gras };
}

// Fels-Detail (15.12.): Felstextur dreiseitig nach Welt-Lage auf steilen Flächen, auf Hoch und Ultra auch als Relief.
// Bis die Bilder da sind, bleibt alles neutral (Mittelwert 1, keine Normale).
const ROCK_FRAG = () => /* glsl */ `
uniform sampler2D uRock; uniform sampler2D uRockN; uniform float uRockOn; uniform float uRockMean;
varying vec3 vFW; varying vec3 vFN;
vec3 triW(vec3 n) { vec3 w = pow(abs(n), vec3(4.0)); return w / (w.x + w.y + w.z); }
float rockL(vec3 p, vec3 w, float s) {
  vec3 k = vec3(0.3, 0.55, 0.15);
  return dot(texture2D(uRock, p.zy * s).rgb, k) * w.x + dot(texture2D(uRock, p.xz * s).rgb, k) * w.y + dot(texture2D(uRock, p.xy * s).rgb, k) * w.z;
}
vec3 rockN(vec3 p, vec3 w, float s) {
  vec3 a = texture2D(uRockN, p.zy * s).xyz * 2.0 - 1.0, b = texture2D(uRockN, p.xz * s).xyz * 2.0 - 1.0, c = texture2D(uRockN, p.xy * s).xyz * 2.0 - 1.0;
  return vec3(0.0, a.y, a.x) * w.x + vec3(b.x, 0.0, b.y) * w.y + vec3(c.x, c.y, 0.0) * w.z;
}
`;
function rockDetail(mat, relief) {
  const u = mat.userData.rock = { uRock: { value: null }, uRockN: { value: null }, uRockOn: { value: 0 }, uRockMean: { value: 1 } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'varying vec3 vFW; varying vec3 vFN;\n' + sh.vertexShader.replace('#include <worldpos_vertex>',
      '#include <worldpos_vertex>\nvFW = (modelMatrix * vec4(transformed, 1.0)).xyz; vFN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = ROCK_FRAG() + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 rN = normalize(vFN), rW = triW(rN);
        float rD = length(vFW - cameraPosition);
        float rK = uRockOn * (1.0 - smoothstep(0.62, 0.86, rN.y)) * (1.0 - smoothstep(250.0, 1600.0, rD));
        float rA = rockL(vFW, rW, 1.0 / 13.0) / uRockMean, rB = rockL(vFW, rW, 1.0 / 61.0) / uRockMean;
        diffuseColor.rgb *= mix(1.0, clamp(rA * 0.55 + rB * 0.45, 0.35, 1.6), rK);`)
      .replace('#include <normal_fragment_maps>', relief ? `#include <normal_fragment_maps>
        if (rK > 0.01) {
          vec3 rP = rockN(vFW, rW, 1.0 / 13.0) * 0.7 + rockN(vFW, rW, 1.0 / 61.0) * 0.9;
          normal = normalize(mix(normal, normalize((viewMatrix * vec4(normalize(rN + rP * 1.1), 0.0)).xyz), rK));
        }` : '#include <normal_fragment_maps>');
  };
  mat.customProgramCacheKey = () => 'flankrock' + (relief ? 1 : 0);
}

/** Wiese am Fuß der Flanke mit demselben Fleckenton wie der Boden (groundmat.js), sonst endet er am Rand in einer geraden Linie. */
function wiesenTon(mat) {
  const vor = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, r) => {
    vor?.call(mat, sh, r);
    sh.vertexShader = 'attribute float gras; varying float vGras; varying vec2 vTon;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGras = gras; vTon = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vGras; varying vec2 vTon;\n${GRASS_TONE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nif (vGras > 0.0) diffuseColor.rgb *= mix(vec3(1.0), grassTone(vTon)${M.regen ? ' * vec3(0.62, 0.6, 0.58)' : ''}, vGras);`);
  };
  mat.customProgramCacheKey = () => key + 'ton' + (M.regen ? 'N' : '');
}

/** Hält die Flanken von 300 m hinter bis 2.000 m vor dem Fahrer, baut höchstens einen Streifen je Bild. */
export class Flanks {
  constructor(scene, line, q, landAhead = 700) {
    this.line = line; this.q = q; this.landAhead = landAhead;
    this.mat = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 });
    beschneien(this.mat, 0.97, 0.34, 0.09);
    if (!q.lowq) rockDetail(this.mat, q.ultra || q.post);
    if (q.tier !== 'minimal' && q.plants !== 0) wiesenTon(this.mat);
    this.root = new THREE.Group();
    scene.add(this.root);
    this.strips = new Map();   // j -> { far, meshes }
  }

  /** Fehlende oder veraltete Seite des nächsten Streifens bauen (eine Seite je Bild, rund 1 bis 2 ms). */
  update(riderZ, riderS) {
    const jA = Math.floor((riderZ + BACK) / STRIP), jB = Math.floor((riderZ - AHEAD) / STRIP);
    for (const [j, st] of this.strips) if (j > jA || j < jB) { this._drop(st); this.strips.delete(j); }
    const job = this._next(riderZ, riderS);
    if (!job) return;
    const { j, far } = job;
    let st = this.strips.get(j);
    if (st && st.far !== far) { this._drop(st); st = null; }
    if (!st) { st = { far, meshes: [null, null] }; this.strips.set(j, st); }
    const i = st.meshes[0] ? 1 : 0;
    const m = buildFlankStrip(this.line, (j + 1) * STRIP, j * STRIP, i ? 1 : -1, this.q, far);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(m.positions, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(m.normals, 3));
    g.setAttribute('color', new THREE.BufferAttribute(m.colors, 3));
    g.setAttribute('gras', new THREE.BufferAttribute(m.gras, 1));
    g.setIndex(new THREE.BufferAttribute(m.index, 1));
    g.computeBoundingSphere();
    st.meshes[i] = new THREE.Mesh(g, this.mat);
    this.root.add(st.meshes[i]);
  }

  /** Nächster Streifen mit Arbeit, vom Fahrer aus talwärts; null, wenn alles steht. */
  _next(riderZ, riderS) {
    const jA = Math.floor((riderZ + BACK) / STRIP), jB = Math.floor((riderZ - AHEAD) / STRIP);
    // Gelände-Stücke reichen bis landAhead vor den Fahrer; Streifen, die darüber hinausragen, decken den Talboden mit ab
    const zLand = this.line.at(Math.max(0, riderS) + this.landAhead).z;
    const order = [];
    for (let j = jA; j >= jB; j--) order.push(j);
    order.sort((u, v) => Math.abs((u + 0.5) * STRIP - riderZ) - Math.abs((v + 0.5) * STRIP - riderZ));
    for (const j of order) {
      const far = j * STRIP < zLand + 20, st = this.strips.get(j);
      if (!st || st.far !== far || !st.meshes[0] || !st.meshes[1]) return { j, far };
    }
    return null;
  }

  /** Felstextur nachreichen (aus loadGroundTextures: { col, nrm } von fels). */
  setRock(t) {
    const u = this.mat.userData.rock;
    if (!u || !t) return;
    u.uRock.value = t.col; u.uRockN.value = t.nrm; u.uRockOn.value = 1;
    try {   // Mittelwert der Helligkeit, damit die Textur nur Detail gibt und nicht abdunkelt
      const c = document.createElement('canvas'); c.width = c.height = 1;
      const x = c.getContext('2d'); x.drawImage(t.col.image, 0, 0, 1, 1);
      const d = x.getImageData(0, 0, 1, 1).data, L = (v) => (v / 255) ** 2.2;
      u.uRockMean.value = Math.max(0.05, 0.3 * L(d[0]) + 0.55 * L(d[1]) + 0.15 * L(d[2]));
    } catch { u.uRockMean.value = 0.25; }
  }

  rockMean() { return this.mat.userData.rock ? this.mat.userData.rock.uRockMean.value : 0.25; }

  pending(riderZ, riderS) { return !!this._next(riderZ, riderS); }

  _drop(st) { for (const m of st.meshes) if (m) { this.root.remove(m); m.geometry.dispose(); } }

  dispose() {
    for (const st of this.strips.values()) this._drop(st);
    this.strips.clear();
    this.root.parent?.remove(this.root);
    this.mat.dispose();
  }
}
