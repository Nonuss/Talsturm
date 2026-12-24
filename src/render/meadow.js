// Wiese um den Fahrer (v27): sehr viele Halme in drei Ringen. Nah feine Büschel, dahinter breitere, bis weit hinaus große
// Schöpfe, die nur noch als Struktur der Wiese wirken. Jeder Ring besteht aus Kacheln: eine Kachel ist ein fertiges Netz mit
// Hunderten Büscheln, gezeichnet werden nur Kacheln im Blickfeld (je Ring ein Zeichenaufruf).
// Höhe, Abstand zum Fahrbereich, Gras- und Blumendichte stehen in Höhenfeldern um die Kamera (Float-Textur, ringförmig
// adressiert), die nur am Rand nachgefüllt werden. Farbe aus derselben Formel wie der Boden (GRASS_TONE), so geht die
// Wiese ohne Kante in den fernen Boden über. Licht wie der Boden, dazu schwaches Durchscheinen im Gegenlicht.
import { M } from '../game/mood.js';
import * as THREE from 'three';
import { mulberry32, smoothstep, vnoise } from '../mathutil.js';

const N = 128;   // Zellen je Seite eines Höhenfelds
const FOREST = new Set(['wald', 'kehren', 'holz']);
const ALM = { alm: 1, ziel: 1, grat: 0.85, flow: 0.95, sprung: 0.92, schneise: 0.9, forstweg: 0.85, drop: 0.75, platten: 0.6, mega: 0.85 };

// Ringe je Stufe: r0 und r1 in m (Einblenden, Ausblenden), T Kachel in m, dens Büschel je m², b Halme je Büschel,
// w halbe Halmbreite in m, h Höhe, seg 2 geknickter Halm (3 Dreiecke), 1 einfacher (1 Dreieck), feld 0 nah, 1 fern, 2 fein (nur Ultra)
export const RINGS = {
  ultra: [
    { r0: 0, r1: 13, T: 4, dens: 58, b: 7, w: 0.011, h: 1, seg: 2, feld: 2 },
    { r0: 7, r1: 52, T: 8, dens: 14, b: 5, w: 0.02, h: 1.05, seg: 2, feld: 0 },
    { r0: 36, r1: 165, T: 24, dens: 1.9, b: 6, w: 0.06, h: 1.15, seg: 1, feld: 1 },
  ],
  high: [
    { r0: 0, r1: 13, T: 4, dens: 36, b: 6, w: 0.013, h: 1, seg: 2, feld: 0 },
    { r0: 7, r1: 42, T: 8, dens: 9, b: 5, w: 0.02, h: 1.05, seg: 2, feld: 0 },
    { r0: 28, r1: 120, T: 24, dens: 1.4, b: 6, w: 0.07, h: 1.15, seg: 1, feld: 1 },
  ],
  mid: [
    { r0: 0, r1: 10, T: 4, dens: 24, b: 4, w: 0.016, h: 1, seg: 2, feld: 0 },
    { r0: 5, r1: 34, T: 8, dens: 6, b: 5, w: 0.025, h: 1.05, seg: 1, feld: 0 },
    { r0: 24, r1: 85, T: 24, dens: 1.1, b: 5, w: 0.08, h: 1.15, seg: 1, feld: 1 },
  ],
  low: [
    { r0: 0, r1: 26, T: 8, dens: 7, b: 5, w: 0.022, h: 1, seg: 1, feld: 0 },
  ],
};
// Steinchen auf der Strecke (nur Bild): 1 bis 5 cm, in Nestern
const STONES = { ultra: { r0: 0, r1: 13, T: 4, dens: 26, feld: 2 } };
const FLOWERS = { ultra: { r0: 0, r1: 34, T: 8, dens: 2.6 }, high: { r0: 0, r1: 28, T: 8, dens: 2 }, mid: { r0: 0, r1: 20, T: 8, dens: 1.4 } };

/** Farbton der Wiese nach dem Ort: saftige und trockene Flecken, für Halme und Boden gleich (GLSL). */
export const GRASS_TONE = /* glsl */ `
float gtH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float gtN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gtH(i), gtH(i + vec2(1, 0)), f.x), mix(gtH(i + vec2(0, 1)), gtH(i + vec2(1, 1)), f.x), f.y); }
vec3 grassTone(vec2 p) {
  float a = gtN(p * 0.035) * 0.65 + gtN(p * 0.13 + 9.0) * 0.35, b = gtN(p * 0.55 - 4.0);
  vec3 c = mix(vec3(0.8, 0.94, 0.74), vec3(1.32, 1.12, 0.86), smoothstep(0.3, 0.72, a));
  return c * (0.86 + 0.28 * b);
}
`;

/** Dichte von Gras und Blumen aus Zone, Welt und Abstand (reine Funktion, auch für Tests). */
export function meadowDensity(kind, pal, d, wet, x, z) {
  if (wet || d < 0.04) return [0, 0];
  const wald = FOREST.has(kind) ? 1 - smoothstep(26, 46, d) : 0;
  const sand = pal ? pal.sand : 0, meadow = pal ? pal.meadow : 1;
  const k = (ALM[kind] ?? 0.8) * (0.55 + 0.45 * Math.min(1, meadow / 0.6));
  // Lichtungen und dichtere Inseln, damit die Wiese nicht wie ein Teppich wirkt
  const patch = 0.78 + 0.45 * vnoise(x * 0.045 + 3, z * 0.045 - 7);
  const g = Math.min(1, k * patch * (1 - 0.62 * wald) * (1 - 0.8 * sand));
  // Blumen in Flecken: auf Almen viel, am Trailrand und im Wald wenig, in Rotfels fast keine
  const fl = smoothstep(0.34, 0.62, vnoise(x * 0.06 - 11, z * 0.06 + 4)) * (kind === 'alm' || kind === 'ziel' ? 1 : 0.6);
  return [g, Math.min(1, g * fl * smoothstep(0.5, 1.4, d) * (1 - wald) * (1 - sand) * 1.3)];
}

/** Ein Büschel als Teile { P, H, I }: b Halme, y von 0 bis 1, H = Höhe am Halm. */
function clumpParts(R, rnd) {
  const P = [], H = [], I = [], wide = R.w / 0.0075;
  for (let i = 0; i < R.b; i++) {
    const a = rnd() * Math.PI * 2, r = (0.03 + rnd() * 0.12) * Math.min(5, 0.6 + 0.4 * wide), ox = Math.cos(a) * r, oz = Math.sin(a) * r;
    const yaw = rnd() * Math.PI, w = R.w * (0.75 + rnd() * 0.5), h = (0.35 + rnd() * 0.8) * R.h, lean = 0.12 + rnd() * 0.42;
    const cx = Math.cos(yaw), cz = Math.sin(yaw), la = a + (rnd() - 0.5) * 1.6, lx = Math.cos(la), lz = Math.sin(la), base = H.length;
    const pt = (t, side) => { const ww = w * (1 - t * t * 0.9) * side, k = lean * t * t * h; P.push([ox, oz], [cx * ww + lx * k, t * h, cz * ww + lz * k]); H.push(t); };
    pt(0, -1); pt(0, 1);
    if (R.seg === 2) { pt(0.55, -1); pt(0.55, 1); pt(1, 0); I.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4); }
    else { pt(1, 0); I.push(base, base + 1, base + 2); }
  }
  return { P, H, I };
}

// Eine Blume: Stiel aus zwei gekreuzten Streifen, Blütenstern aus sechs Blättern, Mitte. aH: 0 Stiel, 1 Blatt, 2 Mitte
function flowerParts() {
  const P = [], H = [], I = [];
  const quad = (a, b, c, d, part) => { const o = P.length / 3; P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) { H.push(part); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  // drei Köpfe je Büschel, verschieden hoch, Blüten als flache Schale (von der Seite sichtbar)
  for (const [ox, oz, sh, pr] of [[0, 0, 0.36, 0.085], [0.09, 0.05, 0.27, 0.07], [-0.06, 0.08, 0.31, 0.075]]) {
    const sw = 0.011;
    quad([ox - sw, 0, oz], [ox + sw, 0, oz], [ox + sw, sh, oz], [ox - sw, sh, oz], 0);
    quad([ox, 0, oz - sw], [ox, 0, oz + sw], [ox, sh, oz + sw], [ox, sh, oz - sw], 0);
    const o = P.length / 3;
    P.push(ox, sh + 0.012, oz); H.push(2);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, r = i % 2 ? pr : pr * 0.5;
      P.push(ox + Math.cos(a) * r, sh + (i % 2 ? 0.04 : 0.01), oz + Math.sin(a) * r); H.push(1);
    }
    for (let i = 0; i < 10; i++) I.push(o, o + 1 + ((i + 1) % 10), o + 1 + i);
  }
  return { P, H, I };
}

/** Ein Steinchen: verformter Achtflächner mit flachen Seiten */
function stoneParts(rnd) {
  const V = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]].map((v) => v.map((c, i) => c * (0.65 + rnd() * 0.7) * (i === 1 ? 0.6 : 1) + (rnd() - 0.5) * 0.35));
  const pts = [], H = [], I = [];
  for (const [a, b, c] of [[4, 2, 0], [4, 1, 2], [4, 3, 1], [4, 0, 3], [5, 0, 2], [5, 2, 1], [5, 1, 3], [5, 3, 0]]) { for (const k of [a, b, c]) { I.push(H.length); pts.push(V[k]); H.push(0.5); } }
  return { pts, foot: pts.map(() => [0, 0]), H, I };
}

/** Eine Kachel mit allen Büscheln: position = Punkt am Halm (wird mit der Größe skaliert), aFoot = Fuß im Büschel (m, nicht
 *  skaliert), aOff = Lage in der Kachel und zwei Zufallszahlen. */
function tileGeometry(R, seed, art) {
  const flowers = art === 'blume';
  const rnd = mulberry32(seed), n = Math.round(R.dens * R.T * R.T), side = Math.ceil(Math.sqrt(n)), st = R.T / side;
  const kinds = flowers ? [flowerParts()] : art === 'stein' ? Array.from({ length: 10 }, () => stoneParts(rnd)) : Array.from({ length: 12 }, () => { const c = clumpParts(R, rnd); return { foot: c.P.filter((_, i) => i % 2 === 0), pts: c.P.filter((_, i) => i % 2), H: c.H, I: c.I }; });
  if (flowers) { const f = kinds[0]; f.pts = f.H.map((_, i) => f.P.slice(i * 3, i * 3 + 3)); f.foot = f.H.map(() => [0, 0]); }
  let nv = 0, ni = 0;
  const pick = Array.from({ length: n }, () => { const k = kinds[Math.floor(rnd() * kinds.length)]; nv += k.H.length; ni += k.I.length; return k; });
  const pos = new Float32Array(nv * 3), foot = new Float32Array(nv * 2), off = new Float32Array(nv * 4), aH = new Float32Array(nv), idx = new Uint32Array(ni);
  let v = 0, q = 0;
  pick.forEach((k, i) => {
    const px = ((i % side) + rnd()) * st, pz = (Math.floor(i / side) + rnd()) * st, r1 = rnd(), r2 = rnd(), base = v;
    for (let j = 0; j < k.H.length; j++, v++) { pos.set(k.pts[j], v * 3); foot.set(k.foot[j], v * 2); off.set([px, pz, r1, r2], v * 4); aH[v] = k.H[j]; }
    for (const o of k.I) idx[q++] = base + o;
  });
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  if (art === 'stein') g.computeVertexNormals();
  g.setAttribute('aFoot', new THREE.BufferAttribute(foot, 2));
  g.setAttribute('aOff', new THREE.BufferAttribute(off, 4));
  g.setAttribute('aH', new THREE.BufferAttribute(aH, 1));
  return g;
}

// Feld lesen (bilinear, ringförmig), Lage, Größe und Wind; pick wählt Gras- (F.z) oder Blumendichte (F.w)
const VERT_HEAD = /* glsl */ `
uniform sampler2D uField; uniform vec3 uCam; uniform float uCell; uniform vec4 uRing; uniform float uTime; uniform vec3 uTint;
attribute vec4 aOff; attribute vec2 aFoot; attribute float aH; attribute vec3 aTile;
varying float vH; varying vec3 vTone;
vec4 fld(ivec2 i) { return texelFetch(uField, ivec2(i.x & ${N - 1}, i.y & ${N - 1}), 0); }
${GRASS_TONE}`;
const VERT_BODY = (grass, stein) => /* glsl */ `
  vec2 c = uCam.xz, pw = aTile.xy + aOff.xy;
  float r1 = fract(aOff.z + aTile.z), r2 = fract(aOff.w + aTile.z * 7.31);
  vec2 u = pw / uCell - 0.5, f = fract(u); ivec2 i0 = ivec2(floor(u));
  vec4 a = fld(i0), b = fld(i0 + ivec2(1, 0)), cc = fld(i0 + ivec2(0, 1)), d = fld(i0 + ivec2(1, 1));
  vec4 F = mix(mix(a, b, f.x), mix(cc, d, f.x), f.y);
  float gx = (mix(b.x, d.x, f.y) - mix(a.x, cc.x, f.y)) / uCell, gz = (mix(cc.x, d.x, f.x) - mix(a.x, b.x, f.x)) / uCell;
  float ny = inversesqrt(1.0 + gx * gx + gz * gz);
  float dist = length(pw - c);
  float fade = (1.0 - smoothstep(uRing.y * 0.62, uRing.y, dist)) * smoothstep(uRing.x * 0.6, uRing.x + 0.01, dist);
  float keep = ${stein ? 'max(0.0, -F.z) * fade' : (grass ? 'max(0.0, F.z) * 1.25' : 'F.w') + ' * smoothstep(0.05, 0.55, F.y) * smoothstep(0.66, 0.78, ny) * fade'};
  ${grass && M.schnee ? 'keep *= 0.03 + 0.26 * smoothstep(0.45, 0.75, gtN(pw * 0.21 + 5.0));   // Winter: nur einzelne Halme schauen aus dem Schnee' : ''}
  float stalk = ${grass ? 'step(0.9, r2) * uRing.w' : '0.0'};   // einzelne hohe Fruchtstände
  float sz = ${stein ? '(0.006 + 0.03 * r2 * r2 * r2 * r2) * step(r1, keep);' : ''} ${stein ? '//' : ''}(${grass ? '(0.27 + 0.33 * r2) * (0.5 + 0.7 * max(0.0, F.z)) * (0.72 + 0.6 * gtN(pw * 0.3 + 3.0)) * (1.0 + 0.45 * stalk)' : '0.7 + 0.45 * r2'}) * (0.4 + 0.6 * fade) * (0.4 + 0.6 * smoothstep(0.1, 1.8, F.y)) * step(r1, keep);
  // Wind: Böen laufen als Wellen über die Wiese, dazu leichtes Zittern je Büschel
  float wv = sin(dot(pw, vec2(0.21, 0.13)) - uTime * 1.9) * 0.6 + sin(dot(pw, vec2(-0.07, 0.31)) - uTime * 1.3 + r2 * 6.0) * 0.4;
  float hb = ${stein ? '0.0' : grass ? 'aH' : 'position.y * 2.8'};
  float bend = (0.14 + 0.11 * wv) * hb * hb;
  float rot = r2 * 6.2832 + aTile.z * 3.0, cr = cos(rot), sr = sin(rot);
  vec2 ft = vec2(aFoot.x * cr - aFoot.y * sr, aFoot.x * sr + aFoot.y * cr) * step(r1, keep);
  vec3 p = vec3(position.x * cr - position.z * sr, position.y, position.x * sr + position.z * cr) * sz;
  p.xz += vec2(0.8, 0.45) * bend * sz + ft;
  p.y += ft.x * gx + ft.y * gz;
  vec3 wpos = vec3(pw.x, F.x ${stein ? '' : '- 0.03'} - uRing.z * dist, pw.y) + p;
  vH = aH;
`;
const FRAG = (part) => ({
  head: '#include <common>\nuniform vec3 uSunV; uniform vec3 uSunCol;\nvarying float vH; varying vec3 vTone;',
  emis: `#include <emissivemap_fragment>
  float back = pow(max(dot(normalize(-vViewPosition), uSunV), 0.0), 5.0);
  totalEmissiveRadiance += uSunCol * diffuseColor.rgb * back * ${part};`,
});

function makeMat(uni, art) {
  const grass = art === 'gras', stein = art === 'stein';
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + VERT_HEAD)
      .replace('#include <color_vertex>', '#include <color_vertex>\n' + VERT_BODY(grass, stein) + (stein ? '  vTone = mix(vec3(0.12, 0.088, 0.062), vec3(0.31, 0.245, 0.18), fract(r2 * 13.7)) * (0.7 + 0.5 * fract(r1 * 31.0));' : grass
        ? `  // Halm: Fuß dunkel (Selbstschatten), Spitze hell; Fruchtstände strohfarben
  vec3 gr = mix(vec3(0.036, 0.06, 0.014), vec3(0.235, 0.3, 0.075), aH * (0.55 + 0.45 * aH)) * mix(1.0, 1.12, smoothstep(30.0, 120.0, dist));
  gr = mix(gr, vec3(0.34, 0.29, 0.15) * (0.4 + 0.6 * aH), stalk * 0.75);
  vTone = gr * grassTone(pw) * uTint * (0.84 + 0.32 * r2);${M.schnee ? ' vTone = mix(vec3(0.3, 0.22, 0.12) * (0.5 + 0.6 * r2), vec3(0.72, 0.76, 0.84), 0.35 + 0.6 * smoothstep(0.35, 1.0, aH));' : ''}`
        : `  // Farbe je Fleck: Margerite weiß, Arnika gelb, Glockenblume violett, Klee rosa, selten Mohn rot
  float hue = fract(sin(dot(floor(pw * 0.11), vec2(41.3, 17.7))) * 9123.17);
  float pick = fract(hue + r2 * 0.22);
  vec3 pet = pick < 0.34 ? vec3(0.85, 0.85, 0.8) : pick < 0.6 ? vec3(0.85, 0.62, 0.06) : pick < 0.8 ? vec3(0.34, 0.25, 0.62) : pick < 0.95 ? vec3(0.7, 0.36, 0.52) : vec3(0.7, 0.1, 0.06);
  vTone = aH < 0.5 ? vec3(0.09, 0.15, 0.04) * uTint : aH < 1.5 ? pet : vec3(0.8, 0.6, 0.08);`))
      .replace('#include <beginnormal_vertex>', stein ? 'vec3 objectNormal = normalize(vec3(normal.x * cr - normal.z * sr, normal.y, normal.x * sr + normal.z * cr));' : `vec3 objectNormal = normalize(vec3(-gx, 1.0, -gz) + ${grass ? '0.6 * vec3(sin(rot * 3.0), 0.0, cos(rot * 3.0))' : 'vec3(0.0)'});`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = wpos;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', FRAG(0).head)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vTone;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')   // beide Seiten gleich hell
      .replace('#include <emissivemap_fragment>', FRAG(stein ? '0.0' : grass ? '0.4 * vH' : '0.3').emis);
  };
  m.customProgramCacheKey = () => 'wiese27-' + art + (M.schnee ? 'W' : '');
  return m;
}

/** Höhenfeld um die Kamera: Höhe, Abstand zum Fahrbereich, Gras, Blumen; ringförmig nachgefüllt. */
class Field {
  constructor(terrain, R) {
    this.terrain = terrain; this.cell = (2 * R) / (N - 3);
    this.data = new Float32Array(N * N * 4);
    this.tex = new THREE.DataTexture(this.data, N, N, THREE.RGBAFormat, THREE.FloatType);
    this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter;
    this.tex.needsUpdate = true;
    this.ox = null; this.oz = null;   // untere linke Zelle des Fensters
    this.rowZ = new Map();
  }
  _fill(ix, iz) {
    const x = (ix + 0.5) * this.cell, z = (iz + 0.5) * this.cell, T = this.terrain;
    let row = this.rowZ.get(iz);
    if (!row) { row = { kind: T.zoneKindAt(z), pal: T.palAt(z) }; this.rowZ.set(iz, row); }
    const S = T.sample(x, z), M = meadowDensity(row.kind, row.pal, S.d, S.wet || S.plaza, x, z), f = M[1];
    // auf der Strecke steht statt der Grasdichte (negativ) die Dichte der Steinchen, nur auf Erde
    const g = this.fine && S.d < 0.04 && !S.wet && !S.plaza && /^Erde/.test(S.surf.name) ? -(0.12 + 0.75 * smoothstep(0.45, 0.8, vnoise(x * 0.8, z * 0.8))) : M[0];
    const o = (((iz & (N - 1)) * N) + (ix & (N - 1))) * 4, D = this.data;
    D[o] = S.h; D[o + 1] = S.d; D[o + 2] = g; D[o + 3] = f;
  }
  height(x, z) { return this.data[(((Math.floor(z / this.cell) & (N - 1)) * N) + (Math.floor(x / this.cell) & (N - 1))) * 4]; }
  /** Fenster um die Kamera nachfüllen (Zeilen in z zuerst, die Abfrage merkt sich z) */
  update(cam) {
    const cx = Math.floor(cam.x / this.cell) - N / 2, cz = Math.floor(cam.z / this.cell) - N / 2;
    if (cx === this.ox && cz === this.oz) return;
    if (this.ox === null || Math.abs(cx - this.ox) >= N / 2 || Math.abs(cz - this.oz) >= N / 2) {
      for (let iz = cz; iz < cz + N; iz++) for (let ix = cx; ix < cx + N; ix++) this._fill(ix, iz);
    } else {
      const zs = cz > this.oz ? [this.oz + N, cz + N] : [cz, this.oz];
      for (let iz = zs[0]; iz < zs[1]; iz++) for (let ix = cx; ix < cx + N; ix++) this._fill(ix, iz);
      const xs = cx > this.ox ? [this.ox + N, cx + N] : [cx, this.ox];
      for (let iz = cz; iz < cz + N; iz++) for (let ix = xs[0]; ix < xs[1]; ix++) this._fill(ix, iz);
    }
    this.ox = cx; this.oz = cz;
    this.tex.needsUpdate = true;
    if (this.rowZ.size > N * 4) for (const k of this.rowZ.keys()) if (k < cz - N || k > cz + 2 * N) this.rowZ.delete(k);
  }
}

export class Meadow {
  /** q: Grafikstufe (grass an oder aus); terrain mit sample, zoneKindAt, palAt. */
  constructor(scene, terrain, q, sunDir) {
    const rings = RINGS[q.tier];
    this.on = !!q.grass && !!rings;
    if (!this.on) return;
    const far = Math.max(...rings.map((r) => r.r1)), near = Math.max(...rings.filter((r) => !r.feld).map((r) => r.r1));
    this.fields = [new Field(terrain, near + 9)];
    if (rings.some((r) => r.feld)) this.fields.push(new Field(terrain, far + 25));
    if (rings.some((r) => r.feld === 2)) { const F = new Field(terrain, 15); F.fine = true; this.fields.push(F); }
    this.sunDir = sunDir; this.sunV = new THREE.Vector3();
    this.shared = { uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uSunV: { value: this.sunV }, uSunCol: { value: new THREE.Color(1.0, 0.88, 0.62).multiply(new THREE.Color().setRGB(...M.licht)) } };
    const list = rings.map((R, i) => [R, 11 + i * 7, 'gras']);
    if (FLOWERS[q.tier] && !M.schnee) list.push([{ ...FLOWERS[q.tier], feld: 0 }, 23, 'blume']);
    if (STONES[q.tier] && !M.schnee) list.push([STONES[q.tier], 41, 'stein']);
    this.rings = list.map(([R, seed, art]) => {
      const F = this.fields[R.feld || 0], cap = Math.ceil((2 * (R.r1 + R.T)) / R.T + 1) ** 2;
      const geo = tileGeometry(R, seed, art), tiles = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
      tiles.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('aTile', tiles);
      // uRing: Einblenden, Ausblenden, Absenken je m Abstand (fernes Gelände ist gröber), Fruchtstände nur nah
      const uni = { ...this.shared, uField: { value: F.tex }, uCell: { value: F.cell }, uRing: { value: new THREE.Vector4(R.r0, R.r1, R.feld === 1 ? 0.0008 : 0, R.feld === 1 ? 0 : 1) } };
      const mesh = new THREE.Mesh(geo, makeMat(uni, art));
      mesh.frustumCulled = false; mesh.receiveShadow = !q.lowq; mesh.castShadow = false;
      scene.add(mesh);
      return { R, F, mesh, tiles, list: [] };
    });
    this._f = new THREE.Frustum(); this._m = new THREE.Matrix4();
  }

  /** Je Bild: Felder nachfüllen, Kacheln im Blickfeld wählen (nahe zuerst), Wind, Gegenlicht. */
  update(cam, camera, time, tint) {
    if (!this.on) return;
    for (const F of this.fields) F.update(cam);
    camera.updateMatrixWorld();
    this._f.setFromProjectionMatrix(this._m.multiplyMatrices(camera.projectionMatrix, this._m.copy(camera.matrixWorld).invert()));
    const pl = this._f.planes;
    for (const g of this.rings) {
      const { R, F, list } = g, T = R.T, rad = T * 0.72 + 1.5, a = g.tiles.array;
      list.length = 0;
      const x0 = Math.floor((cam.x - R.r1) / T), x1 = Math.floor((cam.x + R.r1) / T), z0 = Math.floor((cam.z - R.r1) / T), z1 = Math.floor((cam.z + R.r1) / T);
      for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) {
        const x = (ix + 0.5) * T, z = (iz + 0.5) * T, d = Math.hypot(x - cam.x, z - cam.z);
        if (d > R.r1 + T * 0.71 || d < R.r0 * 0.6 - T * 0.71) continue;
        const y = F.height(x, z), rr = rad + T * 0.5;   // Reserve für Gefälle in der Kachel
        let vis = true;
        for (let j = 0; j < 4 && vis; j++) { const n = pl[j].normal; if (n.x * x + n.y * y + n.z * z + pl[j].constant < -rr) vis = false; }
        if (vis) list.push([d, ix * T, iz * T, ((ix * 73 + iz * 151) & 63) / 64]);
      }
      list.sort((p, q) => p[0] - q[0]);
      list.forEach((t, i) => { a[i * 3] = t[1]; a[i * 3 + 1] = t[2]; a[i * 3 + 2] = t[3]; });
      g.mesh.geometry.instanceCount = list.length;
      g.mesh.visible = list.length > 0;
      g.tiles.clearUpdateRanges(); g.tiles.addUpdateRange(0, list.length * 3); g.tiles.needsUpdate = true;
    }
    const u = this.shared;
    u.uCam.value.copy(cam); u.uTime.value = time % 1000;
    if (tint) u.uTint.value.setRGB(tint[0], tint[1], tint[2]);
    this.sunV.copy(this.sunDir).transformDirection(camera.matrixWorldInverse);
  }

  dispose() {
    if (!this.on) return;
    for (const { mesh } of this.rings) { mesh.parent?.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); }
    for (const F of this.fields) F.tex.dispose();
  }
}
