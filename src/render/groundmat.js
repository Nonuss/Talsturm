// Bodenmaterial für Trail-Streifen und Gelände: vier Texturen aus tools/blender_textures.py (Erde, Waldboden, Gras, Fels),
// nach Welt-xz gekachelt und nach dem Eckpunkt-Attribut gmix gemischt. Die Grundfarbe bleibt die Eckpunktfarbe (passt so
// zu den Flanken); die Textur liefert nur Detail, geteilt durch ihren Mittelwert (kleinste Mip-Stufe), und verblasst mit
// dem Abstand. Zweite Kachelgröße mal 3,7 gegen sichtbare Wiederholung. Sparsam: ohne Texturen.
import * as THREE from 'three';
import { GRASS_TONE } from './meadow.js';
import { beschneien } from './schnee.js';
import { M } from '../game/mood.js';

export const GROUND_TILES = [2.5, 3, 2, 4];
const NAMES = ['erde', 'wald', 'gras', 'fels', 'lose'];   // lose: steinige Erde am Rand der Fahrlinie
const CAP = (s) => s[0].toUpperCase() + s.slice(1);

// Platzhalter, bis die Bilder geladen sind: Detail 1, Normale gerade nach oben
function flat(r, g, b) {
  const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
}
const GREY = flat(128, 128, 128), UP = flat(128, 128, 255);

/** Texturen laden: { erde: { col, nrm }, ..., holz: { col, nrm } } oder null bei Fehler. */
export async function loadGroundTextures(base = import.meta.env.BASE_URL, renderer = null) {
  try {
    const loader = new THREE.TextureLoader(), aniso = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
    const one = async (name, kind) => {
      const t = await loader.loadAsync(`${base}textures/${name}_${kind}.jpg`);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.colorSpace = kind === 'col' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.anisotropy = aniso;
      return t;
    };
    const out = {};
    await Promise.all([...NAMES, 'holz'].map(async (n) => { out[n] = { col: await one(n, 'col'), nrm: await one(n, 'nrm') }; }));
    return out;
  } catch (e) {
    console.warn('Bodentexturen nicht geladen:', e.message || e);
    return null;
  }
}

const VERT_HEAD = 'attribute vec4 gmix;\nattribute float lane;\nvarying float vLane;\nvarying vec4 vGMix;\nvarying vec3 vGPos;\n';
const VERT_BODY = 'vGMix = gmix;\nvLane = lane;\nvGPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\n';
const FRAG_HEAD = `varying vec4 vGMix;
varying vec3 vGPos;
varying float vLane;
uniform sampler2D tErde, tWald, tGras, tFels, tLose, nErde, nWald, nGras, nFels, nLose;
uniform vec4 uTile;
uniform float uAmt;
#ifdef NASS
uniform float uZeit; uniform vec3 uHimmel;
#endif
${GRASS_TONE}vec3 gLayer(sampler2D T, vec2 uv) {
  vec3 m = max(textureLod(T, vec2(0.5), 12.0).rgb, vec3(0.002));
  vec3 a = texture2D(T, uv).rgb / m;
#ifdef GROUND_TWO
  vec3 b = texture2D(T, uv / 3.7 + 0.37).rgb / m;
  a *= 0.5 + 0.5 * b;
#endif
  return mix(vec3(dot(a, vec3(0.3, 0.59, 0.11))), a, 0.45);   // Farbstich einzelner Flecken dämpfen
}
`;
const FRAG_COLOR = `{
  vec2 gp = vGPos.xz;
  vec2 gf = gp + vGPos.y * vec2(0.83, 0.61);   // Fels auch an senkrechten Stirnen ohne Streifen
  float gFade = uAmt * (1.0 - smoothstep(45.0, 140.0, length(vGPos - cameraPosition)));
  vec4 w = vGMix / max(1e-3, vGMix.x + vGMix.y + vGMix.z + vGMix.w);
  vec3 det = vec3(0.0);
  // Erde: festgefahrene Linie und loser Rand; die Steinchen der losen Erde liegen auf der festen (Übergang nach Helligkeit)
  float lk = 0.0;
  if (w.x > 0.01) {
    vec3 ef = gLayer(tErde, gp / uTile.x), el = gLayer(tLose, gp / 2.1);
    lk = smoothstep(0.32, 0.68, vLane + (el.g - ef.g) * 0.3 + (gtN(gp * 1.9) - 0.5) * 0.6);
    det += w.x * mix(ef, el, lk);
  }
  if (w.y > 0.01) det += w.y * gLayer(tWald, gp / uTile.y);
  if (w.z > 0.01) det += w.z * gLayer(tGras, gp / uTile.z);
  if (w.w > 0.01) det += w.w * gLayer(tFels, gf / uTile.w);
  det += (1.0 - (w.x > 0.01 ? w.x : 0.0) - (w.y > 0.01 ? w.y : 0.0) - (w.z > 0.01 ? w.z : 0.0) - (w.w > 0.01 ? w.w : 0.0)) * vec3(1.0);
  diffuseColor.rgb *= mix(vec3(1.0), det, gFade) * mix(vec3(1.0), grassTone(gp), w.z);
#ifdef NASS
  // Regen: Boden dunkler und glatter, in Mulden der Erde stehen Pfützen
  float pf = gtN(gp * 0.55) * 0.65 + gtN(gp * 1.7 + 4.0) * 0.35;
  gPf = smoothstep(0.6, 0.68, pf) * smoothstep(0.35, 0.8, w.x) * (1.0 - smoothstep(60.0, 120.0, length(vGPos - cameraPosition)));
  gNass = 0.35 * w.x + 0.2 * w.y + 0.12 * w.z + 0.5 * w.w;
  diffuseColor.rgb *= mix(vec3(0.62, 0.6, 0.58), vec3(0.3, 0.29, 0.28), gPf);
#endif
#ifdef WINTER
  // Schneedecke: Wiese und Wald ganz weiß, auf der Fahrlinie festgefahren mit durchscheinender Erde, steiler Fels bleibt frei
  { float sf = gtN(gp * 0.7) * 0.55 + gtN(gp * 3.1 + 7.0) * 0.3 + gtN(gp * 11.0) * 0.15, su = dot(normalize(vNormal), viewMatrix[1].xyz);
    float weg = w.x * (1.0 - smoothstep(0.25, 0.8, vLane));
    float dk = mix(1.0, 0.62 + 1.5 * (sf - 0.47), weg) * mix(1.0, 0.86 + 0.3 * sf, w.x);
    dk = clamp(dk, 0.0, 1.0) * mix(smoothstep(0.3, 0.6, su + (sf - 0.5) * 0.3), smoothstep(0.62, 0.84, su + (sf - 0.5) * 0.35), w.w);
    vec3 sc = mix(vec3(0.74, 0.79, 0.87), vec3(0.64, 0.63, 0.65), weg * 0.9) * (0.93 + 0.14 * gtN(gp * 0.23));
    diffuseColor.rgb = mix(diffuseColor.rgb * vec3(1.1, 0.98, 0.88), sc, dk); gSn = dk * (1.0 - 0.7 * weg); }
#endif
#ifdef GROUND_NRM
  vec2 dn = vec2(0.0);
  if (w.x > 0.01) dn += 1.5 * w.x * (mix(texture2D(nErde, gp / uTile.x).xy, texture2D(nLose, gp / 2.1).xy, lk) * 2.0 - 1.0);
  if (w.y > 0.01) dn += w.y * (texture2D(nWald, gp / uTile.y).xy * 2.0 - 1.0);
  if (w.z > 0.01) dn += w.z * (texture2D(nGras, gp / uTile.z).xy * 2.0 - 1.0);
  if (w.w > 0.01) dn += w.w * (texture2D(nFels, gf / uTile.w).xy * 2.0 - 1.0);
  gDn = dn * gFade;
#ifdef NASS
  gDn *= 1.0 - 0.95 * gPf;
#endif
#ifdef WINTER
  gDn *= 1.0 - 0.72 * gSn;
#endif
#endif
}
`;
// Bildzeile v läuft mit Welt-z, also wirkt die Normalenkarte in x und z
const FRAG_NORMAL = '#ifdef GROUND_NRM\nnormal = normalize(normal + (viewMatrix * vec4(gDn.x, 0.0, gDn.y, 0.0)).xyz);\n#endif\n';

// Spiegelung des grauen Himmels in Pfützen und auf nasser Erde (am flachen Blick stärker), mit Ringen der Tropfen
const NASS_GLANZ = `#ifdef NASS
{ vec3 vd = normalize(vViewPosition); float fr = pow(1.0 - clamp(dot(normal, vd), 0.0, 1.0), 4.0);
  float ring = 0.0; vec2 rp = vGPos.xz * 2.6; vec2 ri = floor(rp); float rh = fract(sin(dot(ri, vec2(127.1, 311.7))) * 43758.5);
  float rt = fract(uZeit * (0.7 + rh * 0.6) + rh * 9.0), rr = length(fract(rp) - 0.5) - rt * 0.45; ring = smoothstep(0.05, 0.0, abs(rr)) * (1.0 - rt);
  outgoingLight += uHimmel * (gPf * (0.22 + 0.75 * fr + 0.35 * ring) + gNass * fr * 0.55); }
#endif
`;
// Glitzern im Schnee: einzelne Kristalle blitzen je nach Blickrichtung auf
const GLITZER = `#if defined(WINTER) && defined(GROUND_NRM)
{ float gd = length(vGPos - cameraPosition);
  if (gd < 16.0 && gSn > 0.5) { vec2 gc = floor(vGPos.xz * 38.0); float gh = gtH(gc), gv = fract(gh * 57.0 + dot(normalize(vGPos - cameraPosition), vec3(7.0, 11.0, 5.0)));
    outgoingLight += vec3(1.0, 0.97, 0.92) * step(0.985, gh) * smoothstep(0.9, 1.0, gv) * (1.0 - smoothstep(7.0, 16.0, gd)) * 0.9; } }
#endif
`;
export const nassZeit = { value: 0 };   // je Bild von main.js

/** Bodenmaterial. textures: Ergebnis von loadGroundTextures, {} für Platzhalter oder null für einfarbig. */
export function makeGroundMaterial(textures, q, opts = {}) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, ...opts });
  if (!textures || q.tier === 'minimal' || q.plants === 0) return beschneien(mat, 1, 0.35, 0.8, 'BRAUN');
  const uniforms = { uTile: { value: new THREE.Vector4(...GROUND_TILES) }, uAmt: { value: 0.85 } };
  NAMES.forEach((n) => { uniforms['t' + CAP(n)] = { value: GREY }; uniforms['n' + CAP(n)] = { value: UP }; });
  mat.defines = mat.defines || {};
  if (M.regen) { mat.defines.NASS = ''; uniforms.uZeit = nassZeit; uniforms.uHimmel = { value: new THREE.Color().setRGB(0.42, 0.46, 0.5) }; }
  if (M.schnee) mat.defines.WINTER = '';
  if (!q.lowq) { mat.defines.GROUND_TWO = ''; mat.defines.GROUND_NRM = ''; }
  mat.userData.ground = {
    uniforms,
    setTextures(t) {
      if (!t) return;
      NAMES.forEach((n) => { if (t[n]) { uniforms['t' + CAP(n)].value = t[n].col; uniforms['n' + CAP(n)].value = t[n].nrm; } });
    },
  };
  mat.userData.ground.setTextures(textures);
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_HEAD)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_BODY);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_HEAD)
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec2 gDn = vec2(0.0); float gPf = 0.0; float gNass = 0.0; float gSn = 0.0;\n' + FRAG_COLOR)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + FRAG_NORMAL)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n#ifdef NASS\nroughnessFactor = mix(roughnessFactor - gNass, 0.06, gPf);\n#endif')
      .replace('#include <opaque_fragment>', NASS_GLANZ + GLITZER + '#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => 'ground' + (q.lowq ? 'L' : 'H') + (M.regen ? 'N' : '') + (M.schnee ? 'W' : '');
  return mat;
}

/** Holzbretter der Stege: Maserung entlang der Brettlänge (Würfel-UV). */
export function makePlankMaterial(textures) {
  const t = textures && textures.holz;
  return beschneien(new THREE.MeshStandardMaterial({ color: t ? 0xe6d6c0 : 0x8c6239, map: t ? t.col : null, normalMap: t ? t.nrm : null, roughness: 0.9, metalness: 0 }), 0.6, 0.62, 5);
}
