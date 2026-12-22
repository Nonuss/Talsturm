// Welten im Endlos-Berg (Noah, 9.12.): Sommerwald, Rotfels (orange Sandsteinberge, karg, Grate) und Nebelwald
// (steil, dunkel, dicht). Jede Welt hält vier bis sieben Abschnitte; an der Grenze gehen Farben, Wald und Dunst
// über rund 300 m weich ineinander über. Reine Rechnung, gleich in Node, im Spiel und im Hintergrund-Thread.

export const BIOME_IDS = ['sommer', 'rotfels', 'nebel'];
export const BLEND = 300;   // Länge des Übergangs (m), halb vor, halb nach der Grenze

// mist: Nebelschwaden, moss: Moos auf dem Waldboden, meadow: Dichte der Wiese, sun: Stärke der Sonne
// Farben: trail/grass/wald/fels sRGB wie terrainmesh.js; flank* linear wie flanks.js; erde = Tönung des Trailbodens
export const BIOMES = {
  sommer: {
    name: 'Sommerwald',
    grass: [0.37, 0.44, 0.23], wald: [0.33, 0.29, 0.21], fels: [0.43, 0.42, 0.39], erde: [1, 1, 1],
    flankWood: [0.045, 0.09, 0.05], flankMeadow: [0.2, 0.28, 0.08], flankDry: [0.34, 0.33, 0.14], flankScree: [0.4, 0.37, 0.3],
    flankRock: [0.3, 0.27, 0.23],
    rock: [1, 1, 1], crown: [1, 1, 1], plant: [1, 1, 1],
    trees: 1, treeH: 1, rocks: 1, plants: 1, beech: 1, sand: 0, flankH: 1,
    haze: [0.6, 0.69, 0.79], fog: 1, peak: [1, 1, 1], peakHaze: 0, skyHaze: 0,
    mist: 0, moss: 0.6, meadow: 1, sun: 1,
  },
  rotfels: {
    name: 'Rotfels',
    grass: [0.66, 0.44, 0.28], wald: [0.56, 0.32, 0.2], fels: [0.74, 0.42, 0.27], erde: [1.28, 0.96, 0.74],
    flankWood: [0.06, 0.07, 0.035], flankMeadow: [0.5, 0.25, 0.1], flankDry: [0.62, 0.36, 0.17], flankScree: [0.7, 0.45, 0.28],
    flankRock: [0.58, 0.26, 0.12],
    rock: [1.35, 0.82, 0.6], crown: [1.05, 1.1, 0.75], plant: [1.5, 1.05, 0.55],
    trees: 0.14, treeH: 0.55, rocks: 2.2, plants: 0.75, beech: 0, sand: 0.85, flankH: 1.8,
    haze: [0.86, 0.72, 0.6], fog: 1.5, peak: [1.55, 0.9, 0.6], peakHaze: 0.1, skyHaze: 0.2,
    mist: 0, moss: 0, meadow: 0.15, sun: 1.05,
  },
  nebel: {
    name: 'Nebelwald',
    grass: [0.22, 0.32, 0.2], wald: [0.2, 0.17, 0.13], fels: [0.44, 0.45, 0.44], erde: [0.86, 0.8, 0.76],
    flankWood: [0.02, 0.05, 0.03], flankMeadow: [0.08, 0.15, 0.06], flankDry: [0.14, 0.18, 0.09], flankScree: [0.2, 0.2, 0.19],
    flankRock: [0.17, 0.17, 0.16],
    rock: [0.82, 0.88, 0.85], crown: [0.82, 0.92, 0.86], plant: [0.85, 1, 0.85],
    trees: 1.6, treeH: 1.12, rocks: 1, plants: 1.3, beech: 0.3, sand: 0, flankH: 1,
    haze: [0.56, 0.61, 0.63], fog: 0.16, peak: [0.5, 0.58, 0.58], peakHaze: 0.82, skyHaze: 0.92,
    mist: 1, moss: 1, meadow: 0.6, sun: 0.6,
  },
};

// Abschnittsarten je Welt (Gewicht beim Ziehen); fehlt eine Art, kommt sie dort nicht vor
export const KIND_WEIGHT = {
  sommer: { flow: 1.2, sprung: 1.3, wald: 1.2, drop: 1, holz: 0.9, kehren: 0.9, platten: 0.9, alm: 0.6, mega: 1.3 },
  rotfels: { flow: 0.9, sprung: 1.6, drop: 1.6, platten: 1.5, kehren: 0.7, alm: 0.5, mega: 1.6 },
  nebel: { flow: 0.6, sprung: 1.3, wald: 1.8, drop: 1.4, holz: 1.3, kehren: 1.0, platten: 0.4, alm: 0.3, mega: 1.0 },
};
// Gefälle je Welt (Nebelwald steiler)
export const GRADE_K = { sommer: 1, rotfels: 1.05, nebel: 1.15 };

export const NAMES = {
  rotfels: {
    flow: ['Staubrinne', 'Roter Bogen', 'Sandweg'], sprung: ['Gratlinie', 'Rote Sprünge', 'Canyonsprünge'],
    drop: ['Roter Absatz', 'Sandsteinstufen', 'Kantengrat'], platten: ['Sandsteinrücken', 'Rote Platten', 'Felsband'],
    kehren: ['Rote Kehren', 'Schluchtkehren'], alm: ['Sandebene', 'Dürrgras'],
  },
  nebel: {
    flow: ['Moosweg', 'Nebelbogen'], sprung: ['Nebelsprünge', 'Gaplinie', 'Steilsprünge'], wald: ['Nebelwald', 'Wurzelsturz', 'Dunkler Hang'],
    drop: ['Nasse Stufen', 'Steilabsatz', 'Felssturz'], holz: ['Nebelsteg', 'Holzgaps'], kehren: ['Steilkehren', 'Nebelkehren'],
    platten: ['Nasse Platten'], alm: ['Lichtung'],
  },
};

const ONE = { sommer: 1, rotfels: 0, nebel: 0 };

/** Gewichte der Welten an Strecke s: { sommer, rotfels, nebel }, Summe 1. Ohne Welten (Rennstrecke): Sommerwald. */
export function biomeWeights(line, s) {
  const Z = line.zones;
  if (!Z || !Z.length || !Z[0].biome) return ONE;
  const i = line._zoneIdx(Math.max(0, s)), z = Z[i];
  const w = { sommer: 0, rotfels: 0, nebel: 0 };
  let a = z.biome, b = z.biome, t = 0;
  const h = BLEND / 2;
  const prev = Z[i - 1], next = Z[i + 1];
  if (prev && prev.biome !== z.biome && s - z.s0 < h) { a = prev.biome; t = smooth((s - z.s0 + h) / BLEND); }
  else if (next && next.biome !== z.biome && z.s1 - s < h) { b = next.biome; t = smooth((s - (z.s1 - h)) / BLEND); }
  else t = 1;
  w[a] += 1 - t; w[b] += t;
  return w;
}
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

const KEYS = Object.keys(BIOMES.sommer).filter((k) => k !== 'name');
/** Gemischte Werte der Welten an Strecke s (auf 4 m gerundet zwischengespeichert). */
export function paletteAt(line, s) {
  const key = Math.round(Math.max(0, s) / 4);
  const cache = line._pal || (line._pal = new Map());
  let P = cache.get(key);
  if (P) return P;
  const w = biomeWeights(line, key * 4);
  P = {};
  for (const k of KEYS) {
    const v0 = BIOMES.sommer[k];
    if (Array.isArray(v0)) {
      P[k] = [0, 0, 0];
      for (const id of BIOME_IDS) if (w[id]) for (let j = 0; j < 3; j++) P[k][j] += BIOMES[id][k][j] * w[id];
    } else { P[k] = 0; for (const id of BIOME_IDS) if (w[id]) P[k] += BIOMES[id][k] * w[id]; }
  }
  if (cache.size > 4000) cache.clear();
  cache.set(key, P);
  return P;
}

/** Welt der Strecke s (die mit dem größten Gewicht). */
export function biomeAt(line, s) {
  const w = biomeWeights(line, s);
  return BIOME_IDS.reduce((a, b) => (w[b] > w[a] ? b : a), 'sommer');
}
