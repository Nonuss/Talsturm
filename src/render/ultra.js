// Ultra: Fotomaterialien (CC0, ambientCG und Poly Haven) und Himmelslicht aus einem HDRI (CC0, Poly Haven), nur auf Ultra geladen.
// Quellen in public/textures/ultra/QUELLEN.md. Je Material zwei Bilder: Farbe (sRGB) und Normale mit Rauheit im Blaukanal
// (beim Laden aus Normale und Rauheit zusammengesetzt, spart Textureinheiten).
// Wald, Felsen und Häuser bekommen eine Klasse je Eckpunkt (Attribut mcls, aus Modellname und Eckpunktfarbe):
// 1 Bretter, 2 Putz, 3 Fels und Stein, 4 Schindeln, 5 Rinde, 6 Laub und Nadeln. Der Shader legt die Fotos dreiseitig
// (nach Welt-Lage, ohne UV) auf die Eckpunktfarbe: die Farben der Welt bleiben, das Foto liefert Struktur, Relief und Rauheit.
import { M } from '../game/mood.js';
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { floraTextures, floraModels } from './ultraflora.js';

const GROUND = ['erde', 'wald', 'gras', 'fels', 'lose'];
const MATS = ['brett', 'putz', 'fels', 'schindel', 'rinde'];   // Klassen 1 bis 5
const SCALE = [2.4, 2.2, 3.2, 1.7, 1.4];   // Kachelgröße in m

const img = (url) => new Promise((ok, bad) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => bad(new Error(url)); i.src = url; });

/** Normale (RG) und Rauheit (B) in ein Bild */
function packNR(nImg, rImg, aniso) {
  const w = nImg.width, h = nImg.height, cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(nImg, 0, 0);
  const n = cx.getImageData(0, 0, w, h);
  cx.drawImage(rImg, 0, 0, w, h);
  const r = cx.getImageData(0, 0, w, h).data, d = n.data;
  for (let i = 0; i < d.length; i += 4) d[i + 2] = r[i];
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso;
  t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true;
  return t;
}

/** Alles laden: { ground: { erde: { col, nrm }, ... }, mats: [{ col, nrm }], env } oder null */
export async function loadUltra(renderer, base = import.meta.env.BASE_URL) {
  try {
    const dir = `${base}textures/ultra/`, aniso = Math.min(16, renderer.capabilities.getMaxAnisotropy());
    const tl = new THREE.TextureLoader();
    const one = async (name) => {
      const [col, n, r] = await Promise.all([tl.loadAsync(`${dir}${name}_col.jpg`), img(`${dir}${name}_nrm.jpg`), img(`${dir}${name}_rgh.jpg`)]);
      col.wrapS = col.wrapT = THREE.RepeatWrapping; col.colorSpace = THREE.SRGBColorSpace; col.anisotropy = aniso;
      return { col, nrm: packNR(n, r, aniso) };
    };
    const names = [...new Set([...GROUND, ...MATS])], got = {};
    await Promise.all(names.map(async (n) => { got[n] = await one(n); }));
    const [nadelCol, nadelAlpha, laubCol, laubAlpha] = await Promise.all(['nadel_col', 'nadel_alpha', 'laub_col', 'laub_alpha'].map((n) => img(`${dir}${n}.jpg`)));
    const flora = { tex: floraTextures({ nadelCol, nadelAlpha, laubCol, laubAlpha }, aniso), models: floraModels() };
    const hdr = await new HDRLoader().loadAsync(`${dir}himmel.hdr`);
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    const pm = new THREE.PMREMGenerator(renderer), env = pm.fromEquirectangular(hdr).texture;
    hdr.dispose(); pm.dispose();
    return { ground: Object.fromEntries(GROUND.map((n) => [n, got[n]])), mats: MATS.map((n) => got[n]), env, flora };
  } catch (e) {
    console.warn('Ultra-Texturen nicht geladen:', e.message || e);
    return null;
  }
}

// ---------- Klassen je Eckpunkt ----------
const C = (h) => new THREE.Color(h);   // sRGB-Hex in lineare Farbe wie die Eckpunktfarben aus Blender
const PAL = [
  [1, ['#6E4B2D', '#5E3F25', '#7B5535', '#664427', '#5B4330', '#4D3828', '#66503A', '#574131', '#7A6A58', '#6C5D4D', '#857462', '#5A3A22', '#46301C'].map(C)],
  [2, ['#E8E2D2', '#D6CDB8', '#D9B979'].map(C)],
  [3, ['#8F8B81', '#7A766C', '#9C978B', '#6E6A62', '#B9B2A3'].map(C)],
  [4, ['#5C5149', '#51473F', '#655A50', '#4A413A', '#8A4532', '#7C3C2B', '#95503A', '#733727'].map(C)],
];

function dorfClass(r, g, b) {
  for (const [k, list] of PAL) for (const p of list) {
    const pp = p.r * p.r + p.g * p.g + p.b * p.b, s = (r * p.r + g * p.g + b * p.b) / pp;
    if (s < 0.86 || s > 1.14) continue;
    const dr = r - s * p.r, dg = g - s * p.g, db = b - s * p.b;
    if (dr * dr + dg * dg + db * db < 2.5e-4) return k;
  }
  return 0;
}

/** Klasse je Eckpunkt an ein Modell hängen (einmal je Geometrie) */
export function classify(name, g) {
  if (!g || !g.attributes || g.attributes.mcls) return;
  const col = g.attributes.color, n = g.attributes.position.count, a = new Float32Array(n);
  const tree = /^(Tree|Beech|DeadTree|Bush)/.test(name), wood = /^(Stump|DeadTree)/.test(name), rock = /^Rock/.test(name), dorf = /^Dorf/.test(name);
  if (!tree && !wood && !rock && !dorf) return;
  for (let i = 0; i < n; i++) {
    if (rock) { a[i] = 3; continue; }
    if (wood) { a[i] = 5; continue; }
    const r = col ? col.getX(i) : 0.5, gg = col ? col.getY(i) : 0.5, b = col ? col.getZ(i) : 0.5;
    if (tree) a[i] = r > gg * 1.02 && r > b ? 5 : 6;   // braun = Stamm, sonst Krone
    else a[i] = dorfClass(r, gg, b);
  }
  g.setAttribute('mcls', new THREE.BufferAttribute(a, 1));
}

// ---------- Shader für Wald, Felsen und Häuser ----------
const VERT_HEAD = 'attribute float mcls;\nvarying float vCls;\nvarying vec3 vUW;\nvarying vec3 vUN;\n';
const VERT_BODY = `vCls = mcls;
{
  vec4 uwp = vec4(transformed, 1.0);
  vec3 un = objectNormal;
#ifdef USE_INSTANCING
  uwp = instanceMatrix * uwp; un = mat3(instanceMatrix) * un;
#endif
  vUW = (modelMatrix * uwp).xyz; vUN = normalize(mat3(modelMatrix) * un);
}
`;
const FRAG_HEAD = `varying float vCls;
varying vec3 vUW;
varying vec3 vUN;
uniform sampler2D uC1, uN1, uC2, uN2, uC3, uN3, uC4, uN4, uC5, uN5;
uniform float uS[5];
uniform vec3 uSunDir;
uniform vec3 uSunCol;
vec3 uTriW() { vec3 w = pow(abs(vUN), vec3(4.0)); return w / (w.x + w.y + w.z); }
void uTri(sampler2D Cm, sampler2D Nm, float s, inout vec3 col, inout vec3 nrm, inout float rgh) {
  vec3 w = uTriW(), p = vUW / s;
  vec2 ux = p.zy, uy = p.xz, uz = p.xy;
  vec3 m = max(textureLod(Cm, vec2(0.5), 12.0).rgb, vec3(0.01));
  col = (texture2D(Cm, ux).rgb * w.x + texture2D(Cm, uy).rgb * w.y + texture2D(Cm, uz).rgb * w.z) / m;
  vec4 nx = texture2D(Nm, ux), ny = texture2D(Nm, uy), nz = texture2D(Nm, uz);
  vec2 tx = nx.xy * 2.0 - 1.0, ty = ny.xy * 2.0 - 1.0, tz = nz.xy * 2.0 - 1.0;
  nrm = normalize(vUN + vec3(0.0, tx.y, tx.x) * w.x * sign(vUN.x) + vec3(ty.x, 0.0, ty.y) * w.y + vec3(tz.x, tz.y, 0.0) * w.z);
  col = mix(vec3(dot(col, vec3(0.3, 0.59, 0.11))), col, 0.45);   // Farbstich einzelner Flecken dämpfen (lila Fels)
  rgh = nx.b * w.x + ny.b * w.y + nz.b * w.z;
}
`;
const FRAG_COLOR = `
float uK = 0.0; vec3 uCol = vec3(1.0), uNrm = vUN; float uRgh = 0.8;
int uc = int(vCls + 0.5);
float uDist = length(vUW - cameraPosition);
if (uc > 0 && uc < 6 && uDist < 260.0) {
  uK = 1.0 - smoothstep(140.0, 260.0, uDist);
  if (uc == 1) uTri(uC1, uN1, uS[0], uCol, uNrm, uRgh);
  else if (uc == 2) uTri(uC2, uN2, uS[1], uCol, uNrm, uRgh);
  else if (uc == 3) { uTri(uC3, uN3, uS[2], uCol, uNrm, uRgh); uCol = mix(vec3(dot(uCol, vec3(0.33))), uCol, 0.4) * vec3(1.1, 1.0, 0.84); }   // Fels: warmes Grau gegen den blauen Himmel
  else if (uc == 4) uTri(uC4, uN4, uS[3], uCol, uNrm, uRgh);
  else uTri(uC5, uN5, uS[4], uCol, uNrm, uRgh);
  diffuseColor.rgb *= mix(vec3(1.0), clamp(uCol, 0.25, 2.2), uK);
}
`;
const FRAG_NORMAL = 'if (uK > 0.0) normal = normalize(mix(normal, (viewMatrix * vec4(uNrm, 0.0)).xyz, uK));\n';
const FRAG_ROUGH = 'if (uK > 0.0) roughnessFactor = mix(roughnessFactor, clamp(0.35 + 0.65 * uRgh, 0.3, 1.0), uK);\n';
// Laub und Nadeln im Gegenlicht: Licht scheint durch die Krone
const FRAG_EMIS = `if (uc == 6) {
  vec3 vd = normalize(vUW - cameraPosition);
  float tr = pow(max(0.0, dot(vd, uSunDir)), 5.0);
  totalEmissiveRadiance += diffuseColor.rgb * uSunCol * (0.28 * tr);
}
`;

/** Material des Walds (MeshStandardMaterial mit Eckpunktfarben) auf Ultra umrüsten */
export function ultraForest(mat, u, sunDir, sunCol = new THREE.Color(1.0, 0.86, 0.66)) {
  const uni = { uS: { value: SCALE }, uSunDir: { value: sunDir.clone().normalize() }, uSunCol: { value: sunCol.clone().multiply(new THREE.Color().setRGB(...M.licht)) } };
  u.mats.forEach((t, i) => { uni['uC' + (i + 1)] = { value: t.col }; uni['uN' + (i + 1)] = { value: t.nrm }; });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_HEAD)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_BODY);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_HEAD)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG_COLOR)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + FRAG_ROUGH)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + FRAG_NORMAL)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + FRAG_EMIS);
  };
  mat.customProgramCacheKey = () => 'ultraForest';
  mat.needsUpdate = true;
}
