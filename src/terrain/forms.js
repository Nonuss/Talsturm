// Rotfels-Formen (10.12.): Maße für Kollision und Darstellung (render/rockforms.js). Fußradius R und Höhe H bei Größe 1;
// der Kollisionsradius bleibt unter 4,5 m, weil terrain.js Hindernisse in Eimern zu 8 m sucht.
export const FORMS = {
  SpireA: { R: 2.0, H: 9 },     // Felsturm mit Deckstein
  SpireB: { R: 3.2, H: 15 },    // hoher Turm mit Absätzen
  SpireC: { R: 4.0, H: 7.5 },   // Tafelblock, oben flach
  SpireD: { R: 2.4, H: 5 },     // gestapelte Blöcke
};
export const FORM_NAMES = Object.keys(FORMS);
