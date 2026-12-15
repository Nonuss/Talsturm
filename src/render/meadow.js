// Wiese um den Fahrer (Hoch, Mittel, Ultra): dichte Grashalme und Blumen in Flecken, die im Wind wogen.
// Ein Höhenfeld um die Kamera (Float-Textur, ringförmig adressiert) hält je Zelle Höhe, Abstand zum Fahrbereich,
// Grasdichte und Blumendichte; es wird nur am Rand nachgefüllt, wenn die Kamera weiterfährt. Die Halmbüschel liegen
// fest in einem Quadrat um die Kamera und wandern beim Überschreiten des Rands auf die andere Seite (kein Nachbauen).
// Licht wie der Boden (Lambert mit Schatten), dazu Durchscheinen im Gegenlicht.
import * as THREE from 'three';
import { mulberry32, smoothstep, vnoise } from '../mathutil.js';

const N = 128;   // Zellen je Seite des Höhenfelds
const RADIUS = { ultra: 44, high: 32, mid: 21 };
const FOREST = new Set(['wald', 'kehren', 'holz']);
const ALM = { alm: 1, ziel: 1, grat: 0.8, flow: 0.8, sprung: 0.75, schneise: 0.7, forstweg: 0.6, drop: 0.55, platten: 0.45, mega: 0.6 };
const BLADES = 5;

/** Dichte von Gras und Blumen aus Zone, Welt und Abstand (reine Funktion, auch für Tests). */
export function meadowDensity(kind, pal, d, wet, x, z) {
  if (wet || d < 0.15) return [0, 0];
  const wald = FOREST.has(kind) ? 1 - smoothstep(26, 46, d) : 0;
  const sand = pal ? pal.sand : 0, meadow = pal ? pal.meadow : 1;
  const k = (ALM[kind] ?? 0.5) * (0.55 + 0.45 * Math.min(1, meadow / 0.6));
  // Lichtungen und dichtere Inseln, damit die Wiese nicht wie ein Teppich wirkt
  const patch = 0.55 + 0.6 * vnoise(x * 0.045 + 3, z * 0.045 - 7);
  const g = Math.min(1, k * patch * (1 - 0.8 * wald) * (1 - 0.75 * sand));
  // Blumen in Flecken: auf Almen viel, am Trailrand und im Wald wenig, in Rotfels fast keine
  const fl = smoothstep(0.34, 0.62, vnoise(x * 0.06 - 11, z * 0.06 + 4)) * (kind === 'alm' || kind === 'ziel' ? 1 : 0.55);
  return [g, Math.min(1, g * fl * (1 - wald) * (1 - sand) * 1.4)];
}

// Ein Büschel: BLADES Halme aus je drei Dreiecken (Fuß, Mitte, Spitze), y von 0 bis 1, x quer, z = Durchbiegung
function clumpGeometry() {
  const P = [], C = [], H = [], I = [], rnd = mulberry32(7);
  for (let b = 0; b < BLADES; b++) {
    const a = rnd() * Math.PI * 2, r = 0.06 + rnd() * 0.14, ox = Math.cos(a) * r, oz = Math.sin(a) * r;
    const yaw = rnd() * Math.PI, w = 0.022 + rnd() * 0.014, h = 0.7 + rnd() * 0.45, lean = 0.15 + rnd() * 0.3;
    const cx = Math.cos(yaw), cz = Math.sin(yaw), lx = Math.cos(a), lz = Math.sin(a), base = P.length / 3;
    const pt = (t, side) => {
      const ww = w * (1 - t * 0.85) * side, k = lean * t * t * h;
      P.push(ox + cx * ww + lx * k, t * h, oz + cz * ww + lz * k);
      H.push(t);
      const g = 0.45 + 0.55 * t; C.push(g, g, g);
    };
    pt(0, -1); pt(0, 1); pt(0.5, -1); pt(0.5, 1); pt(1, 0);
    I.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(P.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('aH', new THREE.Float32BufferAttribute(H, 1));
  g.setIndex(I);
  return g;
}

// Eine Blume: Stiel aus zwei gekreuzten Streifen, Blütenstern aus sechs Blättern, Mitte. aH: 0 Stiel, 1 Blatt, 2 Mitte
function flowerGeometry() {
  const P = [], C = [], H = [], I = [];
  const quad = (a, b, c, d, part) => { const o = P.length / 3; P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) { H.push(part); C.push(1, 1, 1); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  // drei Köpfe je Büschel, verschieden hoch, Blüten als flache Schale (von der Seite sichtbar)
  for (const [ox, oz, sh, pr] of [[0, 0, 0.36, 0.085], [0.09, 0.05, 0.27, 0.07], [-0.06, 0.08, 0.31, 0.075]]) {
    const sw = 0.011;
    quad([ox - sw, 0, oz], [ox + sw, 0, oz], [ox + sw, sh, oz], [ox - sw, sh, oz], 0);
    quad([ox, 0, oz - sw], [ox, 0, oz + sw], [ox, sh, oz + sw], [ox, sh, oz - sw], 0);
    const o = P.length / 3;
    P.push(ox, sh + 0.012, oz); H.push(2); C.push(1, 1, 1);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, r = i % 2 ? pr : pr * 0.5;
      P.push(ox + Math.cos(a) * r, sh + (i % 2 ? 0.04 : 0.01), oz + Math.sin(a) * r); H.push(1); C.push(1, 1, 1);
    }
    for (let i = 0; i < 10; i++) I.push(o, o + 1 + ((i + 1) % 10), o + 1 + i);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(P.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('aH', new THREE.Float32BufferAttribute(H, 1));
  g.setIndex(I);
  return g;
}

// Feld lesen (bilinear, ringförmig) und Lage des Büschels; WAHL wählt Gras- (b) oder Blumendichte (a)
const VERT_HEAD = /* glsl */ `
uniform sampler2D uField; uniform vec3 uCam; uniform float uCell; uniform float uR; uniform float uTime; uniform vec3 uTint;
attribute vec4 aOff; attribute float aH;
varying float vH;
vec4 fld(ivec2 i) { return texelFetch(uField, ivec2(i.x & ${N - 1}, i.y & ${N - 1}), 0); }
`;
const VERT_BODY = (pick, scale, hb) => /* glsl */ `
  vec2 c = uCam.xz, pw = c + mod(aOff.xy - c + uR, 2.0 * uR) - uR;
  vec2 u = pw / uCell - 0.5, f = fract(u); ivec2 i0 = ivec2(floor(u));
  vec4 a = fld(i0), b = fld(i0 + ivec2(1, 0)), cc = fld(i0 + ivec2(0, 1)), d = fld(i0 + ivec2(1, 1));
  vec4 F = mix(mix(a, b, f.x), mix(cc, d, f.x), f.y);
  float gx = (mix(b.x, d.x, f.y) - mix(a.x, cc.x, f.y)) / uCell, gz = (mix(cc.x, d.x, f.x) - mix(a.x, b.x, f.x)) / uCell;
  float ny = inversesqrt(1.0 + gx * gx + gz * gz);
  float dist = length(pw - c);
  float fade = 1.0 - smoothstep(uR * 0.4, uR * 0.97, dist);
  float keep = ${pick} * smoothstep(0.15, 0.9, F.y) * smoothstep(0.7, 0.82, ny) * fade;
  float sz = (${scale}) * (0.25 + 0.75 * fade) * (0.45 + 0.55 * smoothstep(0.2, 2.2, F.y)) * step(aOff.z, keep);
  // Wind: Böen laufen als Wellen über die Wiese, dazu leichtes Zittern je Büschel
  float wv = sin(dot(pw, vec2(0.21, 0.13)) - uTime * 1.9) * 0.6 + sin(dot(pw, vec2(-0.07, 0.31)) - uTime * 1.3 + aOff.w * 6.0) * 0.4;
  float hb = ${hb};
  float bend = (0.16 + 0.12 * wv) * hb * hb;
  float rot = aOff.w * 6.2832, cr = cos(rot), sr = sin(rot);
  vec3 p = vec3(position.x * cr - position.z * sr, position.y, position.x * sr + position.z * cr) * sz;
  p.xz += vec2(0.8, 0.45) * bend * sz;
  vec3 wpos = vec3(pw.x, F.x - 0.04, pw.y) + p;
  vH = aH;
`;
// Gegenlicht: Halme leuchten, wenn man in die Sonne schaut
const FRAG = (part) => ({
  head: '#include <common>\nuniform vec3 uSunV; uniform vec3 uSunCol;\nvarying float vH;',
  emis: `#include <emissivemap_fragment>
  float back = pow(max(dot(normalize(-vViewPosition), uSunV), 0.0), 5.0);
  totalEmissiveRadiance += uSunCol * diffuseColor.rgb * back * ${part};`,
});

function makeMat(uni, kind) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    const grass = kind === 'gras';
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + VERT_HEAD)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = vec3(0.0, 1.0, 0.0);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = wpos;')
      .replace('#include <color_vertex>', VERT_BODY(grass ? 'F.z' : 'F.w', grass ? '(0.3 + 0.32 * aOff.w) * (0.7 + 0.5 * F.z)' : '0.75 + 0.5 * aOff.w', grass ? 'aH' : 'position.y * 2.8') + (grass
        ? `#include <color_vertex>
  // Halm: Fuß dunkel, Spitze hell; trockene Flecken gelblich, Tönung der Welt
  float dry = smoothstep(0.55, 0.85, fract(sin(dot(floor(pw * 0.08), vec2(12.9898, 78.233))) * 43758.5453) * 0.6 + aOff.w * 0.4);
  vColor.rgb = mix(vec3(0.09, 0.15, 0.045), vec3(0.34, 0.44, 0.15), aH) * mix(vec3(1.0), vec3(1.12, 1.1, 1.0), 1.0 - fade) * uTint * mix(vec3(1.0), vec3(1.35, 1.12, 0.6), dry * 0.55 * aH);`
        : `#include <color_vertex>
  // Farbe je Fleck: Margerite weiß, Arnika gelb, Glockenblume violett, Klee rosa, selten Mohn rot
  float hue = fract(sin(dot(floor(pw * 0.11), vec2(41.3, 17.7))) * 9123.17);
  float pick = fract(hue + aOff.w * 0.22);
  vec3 pet = pick < 0.34 ? vec3(0.92, 0.92, 0.86) : pick < 0.6 ? vec3(0.95, 0.72, 0.08) : pick < 0.8 ? vec3(0.42, 0.3, 0.8) : pick < 0.95 ? vec3(0.86, 0.45, 0.66) : vec3(0.85, 0.12, 0.07);
  vColor.rgb = aH < 0.5 ? vec3(0.1, 0.2, 0.05) * uTint : aH < 1.5 ? pet : vec3(0.95, 0.75, 0.1);`))
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', FRAG(0).head)
      .replace('#include <emissivemap_fragment>', FRAG(grass ? '0.9 * vH' : '0.5').emis);
  };
  m.customProgramCacheKey = () => 'wiese-' + kind;
  return m;
}

export class Meadow {
  /** q: Grafikstufe (grass = Zahl der Büschel); terrain mit sample, zoneKindAt, palAt. */
  constructor(scene, terrain, q, sunDir) {
    this.terrain = terrain; this.on = q.grass > 0 && !!RADIUS[q.tier];
    if (!this.on) return;
    const R = RADIUS[q.tier];
    this.R = R; this.cell = (2 * (R + 6)) / N;
    this.data = new Float32Array(N * N * 4);
    this.tex = new THREE.DataTexture(this.data, N, N, THREE.RGBAFormat, THREE.FloatType);
    this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter;
    this.tex.needsUpdate = true;
    this.ox = null; this.oz = null;   // untere linke Zelle des Fensters
    this.sunDir = sunDir; this.sunV = new THREE.Vector3();
    const uni = {
      uField: { value: this.tex }, uCam: { value: new THREE.Vector3() }, uCell: { value: this.cell }, uR: { value: R },
      uTime: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uSunV: { value: this.sunV }, uSunCol: { value: new THREE.Color(1.0, 0.85, 0.55) },
    };
    this.uni = uni;
    const mk = (geo, count, kind, seed) => {
      const off = new Float32Array(count * 4), rnd = mulberry32(seed);
      // geschichtet verteilt (gleichmäßiger als reiner Zufall), w: Zufall für Drehung, Größe und Farbe
      const side = Math.ceil(Math.sqrt(count)), st = (2 * R) / side;
      for (let i = 0; i < count; i++) {
        off[i * 4] = ((i % side) + rnd()) * st; off[i * 4 + 1] = (Math.floor(i / side) + rnd()) * st;
        off[i * 4 + 2] = rnd(); off[i * 4 + 3] = rnd();
      }
      geo.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4));
      geo.instanceCount = count;
      const mesh = new THREE.Mesh(geo, makeMat(uni, kind));
      mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.castShadow = false;
      scene.add(mesh);
      return mesh;
    };
    this.grass = mk(clumpGeometry(), q.grass, 'gras', 11);
    this.flowers = mk(flowerGeometry(), Math.round(q.grass * 0.3), 'blume', 23);
    this.rowZ = new Map();
  }

  _fill(ix, iz) {
    const x = (ix + 0.5) * this.cell, z = (iz + 0.5) * this.cell, T = this.terrain;
    let row = this.rowZ.get(iz);
    if (!row) { row = { kind: T.zoneKindAt(z), pal: T.palAt(z) }; this.rowZ.set(iz, row); }
    const S = T.sample(x, z), [g, f] = meadowDensity(row.kind, row.pal, S.d, S.wet, x, z);
    const o = (((iz & (N - 1)) * N) + (ix & (N - 1))) * 4, D = this.data;
    D[o] = S.h; D[o + 1] = S.d; D[o + 2] = g; D[o + 3] = f;
  }

  /** Je Bild: Fenster um die Kamera nachfüllen (Zeilen in z zuerst, die Abfrage merkt sich z), Wind, Gegenlicht. */
  update(cam, camera, time, tint) {
    if (!this.on) return;
    const cx = Math.floor(cam.x / this.cell) - N / 2, cz = Math.floor(cam.z / this.cell) - N / 2;
    if (this.ox === null || Math.abs(cx - this.ox) >= N / 2 || Math.abs(cz - this.oz) >= N / 2) {
      for (let iz = cz; iz < cz + N; iz++) for (let ix = cx; ix < cx + N; ix++) this._fill(ix, iz);
    } else if (cx !== this.ox || cz !== this.oz) {
      // neue Zeilen (z) und neue Spalten (x) am Rand des Fensters
      const zs = cz > this.oz ? [this.oz + N, cz + N] : [cz, this.oz];
      for (let iz = zs[0]; iz < zs[1]; iz++) for (let ix = cx; ix < cx + N; ix++) this._fill(ix, iz);
      const xs = cx > this.ox ? [this.ox + N, cx + N] : [cx, this.ox];
      for (let iz = cz; iz < cz + N; iz++) for (let ix = xs[0]; ix < xs[1]; ix++) this._fill(ix, iz);
    } else { this._tick(cam, camera, time, tint); return; }
    this.ox = cx; this.oz = cz;
    this.tex.needsUpdate = true;
    if (this.rowZ.size > N * 4) for (const k of this.rowZ.keys()) if (k < cz - N || k > cz + 2 * N) this.rowZ.delete(k);
    this._tick(cam, camera, time, tint);
  }

  _tick(cam, camera, time, tint) {
    const u = this.uni;
    u.uCam.value.copy(cam); u.uTime.value = time % 1000;
    if (tint) u.uTint.value.setRGB(tint[0], tint[1], tint[2]);
    this.sunV.copy(this.sunDir).transformDirection(camera.matrixWorldInverse);
  }

  dispose() {
    if (!this.on) return;
    for (const m of [this.grass, this.flowers]) { m.parent?.remove(m); m.geometry.dispose(); m.material.dispose(); }
    this.tex.dispose();
  }
}
