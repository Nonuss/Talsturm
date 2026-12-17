// Rotfels-Formen (10.12.): Maße für Kollision und Darstellung (render/rockforms.js). Fußradius R und Höhe H bei Größe 1;
// der Kollisionsradius bleibt unter 4,5 m, weil terrain.js Hindernisse in Eimern zu 8 m sucht.
export const FORMS = {
  SpireA: { R: 2.0, H: 9 },     // Felsturm mit Deckstein
  SpireB: { R: 3.2, H: 15 },    // hoher Turm mit Absätzen
  SpireC: { R: 4.0, H: 7.5 },   // Tafelblock, oben flach
  SpireD: { R: 2.4, H: 5 },     // gestapelte Blöcke
};
export const FORM_NAMES = Object.keys(FORMS);

// Almen (15.12.): Heustadel, Almhütte, Heumandl (render/almforms.js); R = Platzbedarf, cr = Kollision, H = Höhe
export const ALM = {
  AlmStadel: { R: 3.4, cr: 3.0, H: 5 },
  AlmHuette: { R: 4.6, cr: 4.2, H: 5.8 },
  AlmHeu: { R: 0.8, cr: 0.7, H: 1.9 },
};
// Wie oft je Abschnittsart (alm voll, sonst seltener); Rennstrecke ohne
export const ALM_K = { alm: 1, flow: 0.35, sprung: 0.3, forstweg: 0.4, mega: 0.15, drop: 0.2, platten: 0.15 };

// Dorf (16.12., tools/blender_dorf.py): Umriss im Modellraum (Spiel: Vorderseite +z) mit Dach und Anbauten,
// body = Kern für die Kollision, H = Höhe, bld = Gebäude (ebene Fläche darunter), drop = größter Höhenunterschied am Hang
export const DORF = {
  DorfHof: { hx: 6.1, z0: -9.9, z1: 10.7, body: { hx: 5, z0: -9, z1: 9.6 }, H: 10, bld: true, drop: 3.2 },
  DorfHausA: { hx: 5.4, z0: -6, z1: 6.5, body: { hx: 4.2, z0: -5, z1: 5.6 }, H: 9, bld: true, drop: 2.6 },
  DorfHausB: { hx: 5.2, z0: -5.4, z1: 5.6, body: { hx: 4.4, z0: -4.6, z1: 4.6 }, H: 9.7, bld: true, drop: 2.6 },
  DorfGasthof: { hx: 7, z0: -8, z1: 11.2, body: { hx: 6, z0: -7, z1: 7.5 }, H: 13.4, bld: true, drop: 3 },
  DorfKirche: { hx: 9.2, z0: -14.1, z1: 13.4, body: { hx: 9, z0: -14, z1: 13.4 }, H: 31, bld: true, drop: 5 },
  DorfKapelle: { hx: 2.6, z0: -3.6, z1: 4.9, body: { hx: 2.1, z0: -3.2, z1: 3.9 }, H: 7.5, bld: true, drop: 1.8 },
  DorfStadel: { hx: 3.6, z0: -4.3, z1: 4.3, body: { hx: 3.25, z0: -3.6, z1: 3.6 }, H: 6.8, bld: true, drop: 2.2 },
  DorfBrunnen: { hx: 2, z0: -1, z1: 1, body: { hx: 1.4, z0: -0.5, z1: 0.5 }, H: 1.5 },
  DorfHolz: { hx: 1.8, z0: -0.7, z1: 0.7, body: { hx: 1.7, z0: -0.5, z1: 0.5 }, H: 2 },
  DorfMaibaum: { hx: 1.3, z0: -0.4, z1: 0.4, body: { hx: 0.3, z0: -0.3, z1: 0.3 }, H: 26 },
  DorfBank: { hx: 0.85, z0: -0.25, z1: 0.25, H: 1 },
  DorfKreuz: { hx: 0.8, z0: -0.4, z1: 0.4, body: { hx: 0.2, z0: -0.2, z1: 0.2 }, H: 3.2 },
};
