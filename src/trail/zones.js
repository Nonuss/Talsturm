// Abschnitte des endlosen Trails (Entwurf 5.2): Art, Schwierigkeit, Länge und Name.
// Regeln: nie zweimal dieselbe Art, nie zwei schwarze hintereinander, nach höchstens drei anspruchsvollen eine Ruhezone.
import { mulberry32 } from '../mathutil.js';

export const KINDS = ['flow', 'sprung', 'wald', 'drop', 'holz', 'kehren', 'platten', 'alm'];
export const DIFFS = {
  flow: ['blau', 'rot'], sprung: ['rot', 'schwarz'], wald: ['rot', 'schwarz'], drop: ['rot', 'schwarz'],
  holz: ['blau', 'rot', 'schwarz'], kehren: ['rot', 'schwarz'], platten: ['rot', 'schwarz'], alm: ['blau'],
};
// Gewicht beim Ziehen (Ruhezonen kommen zusätzlich über die Regel)
const WEIGHT = { flow: 1.2, sprung: 1.3, wald: 1.2, drop: 1, holz: 0.9, kehren: 0.9, platten: 0.9, alm: 0.6 };
const NAMES = {
  flow: ['Wellenweg', 'Kurvenfluss', 'Anliegerhang', 'Schwungpfad'],
  sprung: ['Sprunglinie', 'Hügelreihe', 'Luftweg', 'Sprunggarten'],
  wald: ['Wurzelwald', 'Fichtenpfad', 'Dunkler Steig', 'Nadelweg'],
  drop: ['Kantenweg', 'Felsstufen', 'Absatzhang', 'Stufenrinne'],
  holz: ['Holzsteg', 'Bretterweg', 'Stegpfad', 'Brückenweg'],
  kehren: ['Kehrenhang', 'Serpentinen', 'Zickzackweg', 'Steile Kehren'],
  platten: ['Felsplatten', 'Steinrücken', 'Plattenhang', 'Schieferweg'],
  alm: ['Almwiese', 'Weidegrund', 'Sonnenalm', 'Heuwiese'],
};

export const isRest = (z) => z.kind === 'alm' || (z.kind === 'flow' && z.diff === 'blau');

/** Erste `count` Abschnitte für einen Startwert; mehr Abschnitte ändern die ersten nicht. */
export function zoneSequence(seed, count) {
  const rnd = mulberry32(seed * 7919 + 13);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const total = KINDS.reduce((a, k) => a + WEIGHT[k], 0);
  const drawKind = () => {
    let r = rnd() * total;
    for (const k of KINDS) { r -= WEIGHT[k]; if (r < 0) return k; }
    return KINDS[KINDS.length - 1];
  };
  const out = [];
  let s = 0, run = 0;
  for (let i = 0; i < count; i++) {
    const prev = out[i - 1];
    let kind, diff;
    if (i === 0) { kind = mulberry32(seed * 31 + 7)() < 0.6 ? 'flow' : 'alm'; diff = 'blau'; }   // ruhiger Start, nicht immer gleich
    else for (;;) {
      kind = drawKind();
      diff = pick(DIFFS[kind]);
      if (kind === prev.kind) continue;
      if (diff === 'schwarz' && prev.diff === 'schwarz') continue;
      if (run >= 3 && !isRest({ kind, diff })) continue;
      break;
    }
    const len = 150 + Math.floor(rnd() * 251);
    const z = { i, kind, diff, len, s0: s, s1: s + len, name: pick(NAMES[kind]) };
    out.push(z);
    s = z.s1;
    run = isRest(z) ? 0 : run + 1;
  }
  return out;
}
