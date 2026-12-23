// Stoffe für Fahrer, Arbeiter und Gäste (v27): Jersey und Jeansstoff von Poly Haven (CC0), dreiseitig nach der Lage im
// Modell aufgelegt (kein UV nötig). Je Stoff ein Bild: Normale in Rot und Grün, Helligkeit in Blau. Die Farbe bleibt die
// des Kleidungsstücks, das Bild liefert Gewebe und kleine Unregelmäßigkeiten. Nur nah sichtbar.
import * as THREE from 'three';

const flat = () => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); t.needsUpdate = true; return t; };
const U = { uJersey: { value: flat() }, uJeans: { value: flat() } };
export const FABRIC = { keiner: 1, jersey: 0.66, jeans: 0.33 };   // Kennzahl je Eckpunkt (Deckkraft der Eckpunktfarbe)
/** Stoff je Kleidungsstück der Menschen (people.js) */
export const fabricOf = (part) => (/^(Hemd|Aermel|Weste|Schuerze|Kappe)/.test(part) ? FABRIC.jersey : /^(Hose|Rucksack)/.test(part) ? FABRIC.jeans : FABRIC.keiner);

let wait = null;
/** Bilder einmal laden; bis dahin (und auf Niedrig) glatter Stoff */
export function loadFabric(base = import.meta.env.BASE_URL) {
  wait ||= Promise.all([['uJersey', 'jersey'], ['uJeans', 'jeans']].map(async ([u, n]) => {
    const t = await new THREE.TextureLoader().loadAsync(`${base}textures/stoff_${n}.jpg`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8;
    U[u].value = t;
  })).catch((e) => console.warn('Stoffe nicht geladen:', e.message || e));
  return wait;
}

/** Shader eines MeshStandardMaterial erweitern. kind: GLSL-Ausdruck für die Kennzahl im Vertex-Shader (siehe FABRIC). */
export function fabricPatch(sh, kind) {
  Object.assign(sh.uniforms, U);
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vFP; varying vec3 vFN; varying float vFK;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>\nvFP = position; vFN = normal; vFK = ${kind};`);
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>
varying vec3 vFP; varying vec3 vFN; varying float vFK;
uniform sampler2D uJersey, uJeans;
vec3 fabTri(sampler2D T, vec3 p) {
  vec3 w = pow(abs(vFN) / max(length(vFN), 1e-4), vec3(4.0)) + 1e-5; w /= w.x + w.y + w.z;
  return texture2D(T, p.zy).rgb * w.x + texture2D(T, p.xz).rgb * w.y + texture2D(T, p.xy).rgb * w.z;
}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
vec3 fab = vec3(0.5); float fabM = 0.5, fabF = 1.0 - smoothstep(5.0, 16.0, length(vViewPosition));
if (vFK < 0.9 && fabF > 0.0) {
  if (vFK > 0.5) { fab = fabTri(uJersey, vFP * 3.0); fabM = textureLod(uJersey, vec2(0.5), 12.0).b; }
  else { fab = fabTri(uJeans, vFP * 3.4); fabM = textureLod(uJeans, vec2(0.5), 12.0).b; }
  diffuseColor.rgb *= mix(1.0, clamp(pow(fab.b / max(fabM, 0.05), 2.2), 0.4, 1.9), fabF);
}`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (dot(vNormal, vNormal) < 1e-8) normal = vec3(0.0, 0.0, 1.0);   // Normieren von null ergibt eine ungültige Zahl
if (vFK < 0.9 && fabF > 0.0) {
  vec2 fg = (fab.rg - 0.5) * 5.0 * fabF;
  vec3 fx = dFdx(vViewPosition), fy = dFdy(vViewPosition);
  normal = normalize(normal + fg.x * fx / max(length(fx), 1e-6) + fg.y * fy / max(length(fy), 1e-6));
}`);
}
