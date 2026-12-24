// Streuen je Trailstück [s0, s1]: Bäume (Positionen aus terrain.js, die auch die Kollision nutzt), Steine und Pflanzen.
// Reine Funktion, gleich bei gleichem Startwert. Item = { m (Modellname), v (Variante), x, z, y, rot, scale }.
import { mulberry32 } from '../mathutil.js';
import { branchSpan } from '../render/terrainmesh.js';

const FIRS = ['TreeA', 'TreeB', 'TreeC'], FIR_H = [11.6, 8.6, 14.6], FIR_R = [3.09, 2.75, 3.57];
const BEECHES = ['BeechA', 'BeechB'], BEECH_H = [17, 14], BEECH_R = [7.94, 6.99];   // R: Kronenradius bei Größe 1
const BEECH_SHARE = { flow: 0.4, sprung: 0.4, alm: 0.45, schneise: 0.3, forstweg: 0.4, ziel: 0.5 };
// je 64 m: Steine (nur noch Zahl in terrain.js maßgeblich), Grasbüschel, Farne, Stümpfe
const MIX = {
  wald: [4, 20, 26, 3], kehren: [6, 18, 16, 2], drop: [8, 24, 8, 1], platten: [14, 18, 4, 1],
  holz: [3, 22, 16, 3], flow: [2, 44, 4, 1], sprung: [2, 40, 2, 1], alm: [3, 70, 0, 0],
  grat: [12, 40, 0, 0], schneise: [2, 40, 4, 2], forstweg: [3, 30, 10, 2], ziel: [2, 70, 0, 0],
};
// je 64 m zusätzlich: Wiese in einem breiten Band (Gras, ein Drittel mit Blüten) und Farn im Unterholz
const MEADOW = { alm: [560, 0], flow: [380, 10], sprung: [340, 6], schneise: [240, 6], forstweg: [200, 20], ziel: [300, 0],
  wald: [60, 40], kehren: [80, 30], holz: [80, 34], drop: [160, 14], platten: [120, 6], grat: [200, 0] };
const hash = (x, z) => ((Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1 + 1) % 1;

export function scatter(terrain, line, s0, s1, q) {
  line.ensure(s1 + 20);
  const zTop = line.at(s0).z, zBot = line.at(s1).z;
  terrain.treesNear((zTop + zBot) / 2);
  terrain.treesNear(zBot);
  // Bäume: Grafikstufe dünnt fest je Baum aus (gleicher Wald bei jedem Laden)
  const trees = [];
  for (const t of terrain.trees) {
    if (!(t.z <= zTop && t.z > zBot)) continue;
    // Grafikstufe dünnt nur fern vom Trail aus: jeder Stamm, an dem man hängen bleiben kann, bleibt sichtbar
    const d = terrain.trailDist(t.x, t.z);
    if (d > 6 && hash(t.x, t.z) >= q.trees + 1e-9) continue;
    const kind = line.zoneAt(line.sAtZ(t.z)).kind, h2 = hash(t.z, t.x);
    const pal = terrain.palAt ? terrain.palAt(t.z) : null;
    const beech = h2 < (BEECH_SHARE[kind] || 0) * (pal ? pal.beech : 1);
    const v = Math.floor(hash(t.x * 1.7, t.z * 0.3) * (beech ? 2 : 3));
    const m = beech ? BEECHES[v] : FIRS[v], H = beech ? BEECH_H[v] : FIR_H[v];
    // Größe aus der Baumhöhe, nah am Trail begrenzt: Fichten ragen höchstens 0,3 m in den Fahrbereich (die Kamera fährt
    // sonst durch die unteren Äste), Buchenkronen hoch oben höchstens 2 m. Ganz nahe Bäume bleiben klein (0,3).
    const R = beech ? BEECH_R[v] : FIR_R[v];
    const scale = Math.min(beech ? 0.7 + 0.4 * (t.h - 14) / 16 : t.h / H / 1.6, (d + (beech ? 2 : 0.3)) / R);
    trees.push({ m, v, x: t.x, z: t.z, y: terrain.height(t.x, t.z), rot: h2 * Math.PI * 2, scale: Math.max(0.3, scale), tint: pal && pal.crown, h: H * Math.max(0.3, scale), r: beech ? 0 : R * Math.max(0.3, scale) });
  }
  trees.sort((a, b) => b.z - a.z || a.x - b.x);

  // Steine aus dem Gelände (sind Hindernisse), alle sichtbar; Pflanzen am Rand des Fahrbereichs, je Abschnittsart
  const rocks = [], plants = [];
  for (const r of terrain.rocks) if (r.m && r.z <= zTop && r.z > zBot) rocks.push({ m: r.m, v: r.v, x: r.x, z: r.z, y: r.y, rot: r.rot, scale: r.scale, r: r.R, tint: terrain.palAt && !/^(Spire|Alm|Dorf)/.test(r.m) ? terrain.palAt(r.z).rock : null });
  rocks.sort((a, b) => b.z - a.z || a.x - b.x);
  const rnd = mulberry32(line.seed * 7919 + Math.round(s0) * 31 + 5);
  // Pflanzen entlang des Wegs P von a bis b (Bikepark: jeder Trail auf dieser Höhe, sonst die Linie)
  let P = line, a = s0, b = s1;
  const put = (list, m, v, u0, spread, min, sc) => {
    const s = a + rnd() * (b - a), p = P.at(s), side = rnd() < 0.5 ? -1 : 1;
    const u = side * (p.width / 2 + u0 + Math.pow(rnd(), 1.5) * spread);
    const x = p.x + Math.cos(p.heading) * u, z = p.z + Math.sin(p.heading) * u;
    const rot = rnd() * Math.PI * 2, scale = sc[0] + rnd() * (sc[1] - sc[0]);
    if (!terrain.placeOk(x, z, min)) return;
    list.push({ m, v, x, z, y: terrain.height(x, z), rot, scale, tint: pp && pp.plant });
  };
  const pp = terrain.palAtS ? terrain.palAtS((s0 + s1) / 2) : null;
  const paths = line.park ? line.trails.map((t) => [t, ...branchSpan(t, s0, s1)]).filter(([, A, B]) => B - A > 1) : [[line, s0, s1]];
  for ([P, a, b] of paths) {
  const kind = P.zoneAt((a + b) / 2).kind, [, nG, nF, nS] = MIX[kind] || MIX.flow, k = (b - a) / 64 * (pp ? pp.plants : 1);
  if (q.plants > 0) {
    const halme = q.grass && (pp ? pp.sand : 0) < 0.4;   // Wiese aus Halmen (meadow.js): dort keine groben Grasbüschel
    if (!halme) for (let i = 0; i < Math.round(nG * k); i++) { const v = rnd() < 0.5 ? 0 : 1; put(plants, v ? 'GrassTuftF' : 'GrassTuft', v, 0.35, 3, 0.3, [0.8, 1.6]); }
    const sand = pp ? pp.sand : 0;   // Rotfels: statt Farnen Wüstenbüsche
    for (let i = 0; i < Math.round(nF * k * (1 - sand)); i++) put(plants, 'Fern', 0, 0.6, 6, 0.3, [0.7, 1.4]);
    for (let i = 0; i < Math.round(16 * sand * (b - a) / 64); i++) put(plants, 'Shrub', 0, 2, 16, 2, [0.6, 1.5]);
    for (let i = 0; i < Math.round(nS * k); i++) put(plants, 'Stump', 0, 1.5, 10, 0.3, [0.8, 1.3]);
    const [nM, nU] = MEADOW[kind] || MEADOW.flow, km = (b - a) / 64 * (pp ? pp.meadow : 1) * Math.min(1.3, q.plants / 45), moss = pp ? pp.moss : 0;
    if (!halme) for (let i = 0; i < Math.round(nM * km); i++) { const v = rnd() < 0.34 ? 1 : 0; put(plants, v ? 'GrassTuftF' : 'GrassTuft', v, 0.8, 14, 2, [0.9, 1.9]); }
    for (let i = 0; i < Math.round(nU * km * (1 + moss) * (1 - sand)); i++) put(plants, 'Fern', 0, 2, 18, 2, [0.8, 1.7]);
  }
  }
  // Flüsse: grüner Saum aus Gras und Büschen am Ufer, Steine im Wasser (nur Bild, keine Kollision)
  if (terrain.rivers) for (const rb of terrain.rivers.ribbons(s0, s1)) {
    const rr = mulberry32(line.seed * 5501 + Math.round(rb.R.sC * 10) + 1), green = null;
    for (const r of rb.rows) {
      const w = r.hw - 0.7;
      if (q.plants > 0) for (let j = 0; j < 2; j++) {
        if (rr() > 0.8) continue;
        const side = rr() < 0.5 ? -1 : 1, off = w + 0.6 + Math.pow(rr(), 1.6) * 4, x = r.x + r.cx * side * off, z = r.z + r.cz * side * off;
        if (terrain.trailDist(x, z) < 2.2) continue;
        const bush = rr() < 0.35, v = rr() < 0.5 ? 0 : 1;
        plants.push({ m: bush ? 'Shrub' : v ? 'GrassTuftF' : 'GrassTuft', v: bush ? 0 : v, x, z, y: terrain.height(x, z), rot: rr() * 6.283, scale: bush ? 0.7 + rr() * 0.8 : 1.1 + rr() * 0.9, tint: green });
      }
      if (rr() < 0.09 && w > 1.5) {
        const off = (rr() * 2 - 1) * w * 0.75, x = r.x + r.cx * off, z = r.z + r.cz * off;
        if (terrain.trailDist(x, z) < 2.2) continue;
        const v = Math.floor(rr() * 6);
        rocks.push({ m: 'Rock' + 'ABCDEF'[v], v, x, z, y: terrain.height(x, z) - 0.15, rot: rr() * 6.283, scale: 0.25 + rr() * 0.35, r: 0.5, tint: terrain.palAt ? terrain.palAt(z).rock : null });
      }
    }
  }
  return { trees, rocks, plants };
}
