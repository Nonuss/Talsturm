// Modelle laden: models.glb (Fichten, Felsen aus Gipfelsturm, im Sommer umgefärbt), trail.glb (Gras, Farn, Stumpf),
// trees.glb (Buchen aus tools/blender_trees.py). Bei einem Fehler null: die Welt baut dann Ersatzformen.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export async function loadModels(base = import.meta.env.BASE_URL) {
  try {
    const loader = new GLTFLoader();
    const files = ['models/models.glb', 'models/trail.glb', 'models/trees.glb'];
    const [main, trail, trees] = await Promise.all(files.map((f) => loader.loadAsync(base + f)));
    const m = {};
    const take = (gltf) => gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      const name = o.name.replace(/\.\d+$/, '');
      o.geometry.userData.shared = true;
      m[name] = o.geometry;
    });
    take(main);
    summerize(m);
    take(trail);
    take(trees);
    // Dorf (tools/blender_dorf.py): eigene Datei, fehlt sie, gibt es eben keine Dörfer
    try { take(await loader.loadAsync(base + 'models/dorf.glb')); } catch (e) { console.warn('Dorf nicht geladen:', e.message || e); }
    // Halme und Wedel wie den Boden darunter beleuchten (Normalen fast nach oben), sonst sind sie von hinten schwarz
    for (const name of ['GrassTuft', 'GrassTuftF', 'Fern']) {
      const g = m[name];
      if (!g) continue;
      const nr = g.attributes.normal, v = new THREE.Vector3();
      for (let i = 0; i < nr.count; i++) { v.set(nr.getX(i) * 0.25, Math.abs(nr.getY(i)) * 0.25 + 0.75, nr.getZ(i) * 0.25).normalize(); nr.setXYZ(i, v.x, v.y, v.z); }
    }
    return m;
  } catch (e) {
    console.warn('Modelle nicht geladen, Ersatzformen:', e.message || e);
    return null;
  }
}

/** Die Modelle stammen aus dem Winter. Schneeweiße Eckpunktfarben werden je Modell ersetzt: Bäume bekommen grüne
 *  Nadelspitzen, Felsen Kalkgrau mit Moos, Holz dunkles Holz (aus Talsturm v2). */
export function summerize(m) {
  const rule = (name) => /^Tree|DeadTree|Bush/.test(name) ? 'tree' : /^Rock/.test(name) ? 'rock' : 'wood';
  for (const [name, g] of Object.entries(m)) {
    const col = g.attributes && g.attributes.color;
    if (!col || /^Sk_|^Snow|Ice|Heli|Gate|Banner|Finish|StartHut|PisteMarker|SignArrow|Park|Rail/.test(name)) continue;
    const kind = rule(name), n = col.count;
    // Nadeln der Vorlage sind türkis: gedecktes Waldgrün (v27)
    if (kind === 'tree') for (let i = 0; i < n; i++) { const r = col.getX(i), gg = col.getY(i), b = col.getZ(i); if (gg > r * 1.3 && gg >= b) col.setXYZ(i, r * 1.9, gg * 1.0, b * 0.8); }
    for (let i = 0; i < n; i++) {
      const r = col.getX(i), gg = col.getY(i), b = col.getZ(i);
      const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
      if (mx < 0.35 || mx - mn > 0.35 || b < r) continue;   // nur weißlich-kühle Töne = Schnee
      const k = Math.min(1, (mx - 0.35) / 0.4);
      const h = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      let t;
      if (kind === 'tree') t = [0.05 + 0.03 * h, 0.105 + 0.04 * h, 0.042];
      else if (kind === 'rock') t = h < 0.3 ? [0.09, 0.12, 0.04] : [0.36 + 0.08 * h, 0.345 + 0.07 * h, 0.31 + 0.05 * h];
      else t = [0.16 + 0.05 * h, 0.11 + 0.03 * h, 0.07];
      col.setXYZ(i, r + (t[0] - r) * k, gg + (t[1] - gg) * k, b + (t[2] - b) * k);
    }
    col.needsUpdate = true;
  }
}
