// Abschnitte des endlosen Trails (Entwurf 5.2): Art, Schwierigkeit, Länge und Name.
// Regeln: nie zweimal dieselbe Art, nie zwei schwarze hintereinander, nach höchstens drei anspruchsvollen eine Ruhezone.
import { mulberry32 } from '../mathutil.js';
import { BIOME_IDS, KIND_WEIGHT, NAMES as BNAMES } from './biome.js';

export const KINDS = ['flow', 'sprung', 'wald', 'drop', 'holz', 'kehren', 'platten', 'alm', 'mega'];
export const DIFFS = {
  flow: ['blau', 'rot'], sprung: ['rot', 'schwarz'], wald: ['rot', 'schwarz'], drop: ['rot', 'schwarz'],
  holz: ['blau', 'rot', 'schwarz'], kehren: ['rot', 'schwarz'], platten: ['rot', 'schwarz'], alm: ['blau'], mega: ['schwarz'],
};
// Gewicht beim Ziehen (Ruhezonen kommen zusätzlich über die Regel)
const WEIGHT = { flow: 1.2, sprung: 1.3, wald: 1.2, drop: 1, holz: 0.9, kehren: 0.9, platten: 0.9, alm: 0.6, mega: 0.8 };
const NAMES = {
  flow: ['Wellenweg', 'Kurvenfluss', 'Anliegerhang', 'Schwungpfad'],
  sprung: ['Sprunglinie', 'Hügelreihe', 'Luftweg', 'Sprunggarten'],
  wald: ['Wurzelwald', 'Fichtenpfad', 'Dunkler Steig', 'Nadelweg'],
  drop: ['Kantenweg', 'Felsstufen', 'Absatzhang', 'Stufenrinne'],
  holz: ['Holzsteg', 'Bretterweg', 'Stegpfad', 'Brückenweg'],
  kehren: ['Kehrenhang', 'Serpentinen', 'Zickzackweg', 'Steile Kehren'],
  platten: ['Felsplatten', 'Steinrücken', 'Plattenhang', 'Schieferweg'],
  alm: ['Almwiese', 'Weidegrund', 'Sonnenalm', 'Heuwiese'],
  mega: ['Mega-Linie', 'Weitsprunghang', 'Große Linie', 'Gap-Hang'],
};

export const isRest = (z) => z.kind === 'alm' || (z.kind === 'flow' && z.diff === 'blau');

/** Erste `count` Abschnitte für einen Startwert; mehr Abschnitte ändern die ersten nicht. */
export function zoneSequence(seed, count) {
  const rnd = mulberry32(seed * 7919 + 13);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  // Welten: eigener Zufall, damit die Abfolge der Arten innerhalb einer Welt ruhig bleibt
  const br = mulberry32(seed * 97 + 5);
  let biome = BIOME_IDS[Math.floor(br() * BIOME_IDS.length)], runLeft = 4 + Math.floor(br() * 4);
  const drawKind = () => {
    const W = KIND_WEIGHT[biome], total = KINDS.reduce((a, k) => a + (W[k] || 0), 0);
    let r = rnd() * total;
    for (const k of KINDS) { r -= W[k] || 0; if (r < 0) return k; }
    return 'flow';
  };
  const out = [];
  let s = 0, run = 0;
  for (let i = 0; i < count; i++) {
    const prev = out[i - 1];
    let kind, diff;
    if (i > 0 && --runLeft <= 0) {
      const others = BIOME_IDS.filter((b) => b !== biome);
      biome = others[Math.floor(br() * others.length)]; runLeft = 4 + Math.floor(br() * 4);
    }
    if (i === 0) { kind = mulberry32(seed * 31 + 7)() < 0.6 ? 'flow' : 'alm'; diff = 'blau'; }   // ruhiger Start, nicht immer gleich
    else for (;;) {
      kind = drawKind();
      diff = pick(DIFFS[kind]);
      if (kind === prev.kind) continue;
      if (diff === 'schwarz' && prev.diff === 'schwarz') continue;
      if (run >= 3 && !isRest({ kind, diff })) continue;
      break;
    }
    let len = 150 + Math.floor(rnd() * 251);
    if (kind === 'mega') len = Math.max(len, 260);   // Platz für mindestens zwei große Sprünge mit Auslauf
    const nm = pick(NAMES[kind]), bn = BNAMES[biome] && BNAMES[biome][kind];
    const z = { i, kind, diff, len, s0: s, s1: s + len, name: bn ? bn[Math.floor(rnd() * bn.length)] : nm, biome };
    out.push(z);
    s = z.s1;
    run = isRest(z) ? 0 : run + 1;
  }
  return out;
}
