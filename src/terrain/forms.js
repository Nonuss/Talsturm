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
