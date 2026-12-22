// Bodenmaterial für Trail-Streifen und Gelände: vier Texturen aus tools/blender_textures.py (Erde, Waldboden, Gras, Fels),
// nach Welt-xz gekachelt und nach dem Eckpunkt-Attribut gmix gemischt. Die Grundfarbe bleibt die Eckpunktfarbe (passt so
// zu den Flanken); die Textur liefert nur Detail, geteilt durch ihren Mittelwert (kleinste Mip-Stufe), und verblasst mit
// dem Abstand. Zweite Kachelgröße mal 3,7 gegen sichtbare Wiederholung. Sparsam: ohne Texturen.
import * as THREE from 'three';
import { GRASS_TONE } from './meadow.js';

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
#ifdef GROUND_NRM
  vec2 dn = vec2(0.0);
  if (w.x > 0.01) dn += 1.5 * w.x * (mix(texture2D(nErde, gp / uTile.x).xy, texture2D(nLose, gp / 2.1).xy, lk) * 2.0 - 1.0);
  if (w.y > 0.01) dn += w.y * (texture2D(nWald, gp / uTile.y).xy * 2.0 - 1.0);
  if (w.z > 0.01) dn += w.z * (texture2D(nGras, gp / uTile.z).xy * 2.0 - 1.0);
  if (w.w > 0.01) dn += w.w * (texture2D(nFels, gf / uTile.w).xy * 2.0 - 1.0);
  gDn = dn * gFade;
#endif
}
`;
// Bildzeile v läuft mit Welt-z, also wirkt die Normalenkarte in x und z
const FRAG_NORMAL = '#ifdef GROUND_NRM\nnormal = normalize(normal + (viewMatrix * vec4(gDn.x, 0.0, gDn.y, 0.0)).xyz);\n#endif\n';

/** Bodenmaterial. textures: Ergebnis von loadGroundTextures, {} für Platzhalter oder null für einfarbig. */
export function makeGroundMaterial(textures, q, opts = {}) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, ...opts });
  if (!textures || q.tier === 'minimal' || q.plants === 0) return mat;
  const uniforms = { uTile: { value: new THREE.Vector4(...GROUND_TILES) }, uAmt: { value: 0.85 } };
  NAMES.forEach((n) => { uniforms['t' + CAP(n)] = { value: GREY }; uniforms['n' + CAP(n)] = { value: UP }; });
  mat.defines = mat.defines || {};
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
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec2 gDn = vec2(0.0);\n' + FRAG_COLOR)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + FRAG_NORMAL);
  };
  mat.customProgramCacheKey = () => 'ground' + (q.lowq ? 'L' : 'H');
  return mat;
}

/** Holzbretter der Stege: Maserung entlang der Brettlänge (Würfel-UV). */
export function makePlankMaterial(textures) {
  const t = textures && textures.holz;
  return new THREE.MeshStandardMaterial({ color: t ? 0xe6d6c0 : 0x8c6239, map: t ? t.col : null, normalMap: t ? t.nrm : null, roughness: 0.9, metalness: 0 });
}
