// Stimmungen (Noah, 24.12.): Nachmittag wie bisher, Morgen, Abendrot, Nacht, Regen und Winter. Reine Werte, ohne THREE, in Node prüfbar.
// Die Stimmung steht beim Laden fest: Sonne, Himmel, Dunst und Lichtstärken werden vor dem Weltaufbau gesetzt.
// sun: Richtung zur Sonne (nachts zum Mond). haze, peak: Faktoren auf Dunst und Fernberge der Welt. fog: Faktor auf die Sichtweite.
// glut: Farbe der Gipfel im letzten oder ersten Licht (unten bleibt peak), peakHaze: Dunst vor den Fernbergen.
// licht: Tönung für alles, was selbst leuchtet statt beleuchtet zu werden (Staub, Schaum, Fahnen, Gegenlicht in Halmen).
const TAG = {
  name: 'Nachmittag', sun: [-0.5, 0.4, -0.77], sunCol: null, sunK: 1, hemiCol: null, hemiK: 1, env: 1, exp: 1,
  zen: [0.09, 0.27, 0.62], mid: [0.3, 0.52, 0.84], hor: [0.7, 0.76, 0.82], halo: null, cloud: [1, 1, 1], cloudK: 1,
  haze: [1, 1, 1], peak: [1, 1, 1], glut: null, peakHaze: 0, fog: 1, skyHaze: 0, mist: 0, licht: [1, 1, 1], strahl: [1, 0.9, 0.76], strahlK: 1,
  nacht: 0, regen: 0, schnee: 0, gewicht: 4,
};
export const MOODS = {
  tag: TAG,
  morgen: { ...TAG, name: 'Morgen', sun: [-0.62, 0.23, -0.75], sunCol: [1, 0.8, 0.58], sunK: 0.86, hemiCol: [0.62, 0.68, 0.86], hemiK: 1.05,
    zen: [0.15, 0.33, 0.64], mid: [0.46, 0.6, 0.8], hor: [0.95, 0.8, 0.64], halo: [1, 0.72, 0.42], cloud: [1.05, 0.95, 0.86],
    haze: [1.32, 1.06, 0.86], peak: [0.8, 0.86, 1], glut: [1.5, 1.16, 0.86], peakHaze: 0.12, fog: 0.62, skyHaze: 0.12, mist: 0.55, licht: [1, 0.93, 0.84], strahl: [1, 0.82, 0.56], strahlK: 1.5, gewicht: 2 },
  abend: { ...TAG, name: 'Abendrot', sun: [-0.4, 0.19, -0.9], sunCol: [1, 0.54, 0.25], sunK: 1.6, hemiCol: [0.74, 0.58, 0.74], hemiK: 1.05, env: 0.7,
    zen: [0.07, 0.13, 0.36], mid: [0.42, 0.36, 0.56], hor: [1.05, 0.52, 0.26], halo: [1.1, 0.5, 0.2], cloud: [1.12, 0.66, 0.56],
    haze: [1.45, 0.78, 0.52], peak: [0.62, 0.5, 0.72], glut: [2.1, 0.92, 0.55], peakHaze: 0.06, skyHaze: 0.1, fog: 0.8, licht: [1, 0.74, 0.58], strahl: [1, 0.6, 0.32], strahlK: 1.7, gewicht: 2 },
  nacht: { ...TAG, name: 'Nacht', sun: [-0.4, 0.36, -0.84], sunCol: [0.5, 0.66, 1], sunK: 0.2, hemiCol: [0.3, 0.42, 0.8], hemiK: 0.5, env: 0.16, exp: 1.2,
    zen: [0.004, 0.009, 0.028], mid: [0.01, 0.02, 0.052], hor: [0.032, 0.05, 0.095], halo: [0.06, 0.08, 0.13], cloud: [0.05, 0.065, 0.11], cloudK: 0.55,
    haze: [0.045, 0.066, 0.115], peak: [0.05, 0.075, 0.14], licht: [0.12, 0.15, 0.24], strahl: [0.4, 0.55, 0.9], strahlK: 0.25, nacht: 1, gewicht: 1.2 },
  regen: { ...TAG, name: 'Regen', sun: [-0.45, 0.62, -0.64], sunCol: [0.82, 0.9, 1], sunK: 0.3, hemiCol: [0.62, 0.7, 0.82], hemiK: 1.35, env: 0.85,
    zen: [0.26, 0.3, 0.35], mid: [0.36, 0.4, 0.45], hor: [0.5, 0.54, 0.58], halo: [0.1, 0.1, 0.1], cloud: [0.6, 0.64, 0.7],
    haze: [0.72, 0.7, 0.68], peak: [0.62, 0.68, 0.74], fog: 0.3, peakHaze: 0.66, skyHaze: 0.72, mist: 0.6, licht: [0.72, 0.76, 0.82], strahlK: 0, regen: 1, gewicht: 1 },
  schnee: { ...TAG, name: 'Winter', sun: [-0.52, 0.34, -0.78], sunCol: [1, 0.87, 0.72], sunK: 1, hemiCol: [0.68, 0.77, 0.95], hemiK: 0.85, env: 0.7, exp: 0.96,
    zen: [0.13, 0.27, 0.5], mid: [0.42, 0.56, 0.74], hor: [0.84, 0.82, 0.82], halo: [0.95, 0.78, 0.6], cloud: [0.98, 0.96, 0.98],
    haze: [1.12, 1.08, 1.06], peak: [0.94, 0.97, 1.04], glut: [1.12, 1.02, 0.94], fog: 0.62, peakHaze: 0.14, skyHaze: 0.16, mist: 0.3, licht: [0.95, 0.96, 1], strahlK: 0.7, schnee: 1, gewicht: 2 },
};
/** Gewählte Stimmung; main.js setzt sie einmal vor dem Weltaufbau, Himmel, Staub, Wasser und Wiese lesen sie beim Bauen. */
export const M = { ...TAG, id: 'tag' };
export const useMood = (id) => Object.assign(M, MOODS[id] || TAG, { id: MOODS[id] ? id : 'tag' });
export const MOOD_IDS = Object.keys(MOODS);
export const MOOD_KEY = 'talsturm_stimmung';

/** Stimmung für diesen Start: Adresse vor Einstellung vor Wechsel. hell: nur helle (Titelbild und Rennen gegen die Uhr). */
export function pickMood(url, wahl, hell = false, rnd = Math.random) {
  if (MOODS[url]) return url;
  if (MOODS[wahl]) return wahl;
  const ids = MOOD_IDS.filter((k) => !hell || !(MOODS[k].nacht || MOODS[k].regen || MOODS[k].schnee));
  let r = rnd() * ids.reduce((a, k) => a + MOODS[k].gewicht, 0);
  for (const k of ids) if ((r -= MOODS[k].gewicht) < 0) return k;
  return ids[0];
}
export function loadMood(store) { try { const v = store?.getItem(MOOD_KEY); return MOODS[v] ? v : 'wechsel'; } catch { return 'wechsel'; } }
export function saveMood(store, v) { try { store?.setItem(MOOD_KEY, v); } catch { /* ohne Speicher */ } }

/** Himmelsfarben für das direkte Bild (ohne Nachbearbeitung wird der Himmel nicht umgerechnet): dunkle Werte anheben. */
export const heben = (c, direkt) => (direkt ? c.map((v) => 0.86 * Math.sqrt(Math.max(0, v))) : c);
