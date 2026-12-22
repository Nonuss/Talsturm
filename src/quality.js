// Grafikstufen: im Menü unter Grafik gewählt (bleibt dann fest) oder bei „Auto“ nach dem Rechner (graphics.js).
// pr = höchste Auflösung (Pixel pro CSS-Pixel), minPR = Untergrenze der dynamischen Auflösung (nie unter 1, nie verpixelt).
// plants = Sichtweite der Pflanzen (m), meadow = Dichte von Gras und Blumen, trees = Anteil der Bäume weiter weg.
// land = Gitter des Geländes [nah am Trail, weiter draußen] in m, strip = Schrittweite des Trail-Streifens, ahead = Sicht voraus.
// post: 'voll' (Ultra: Umgebungsverdeckung, Lichtstrahlen, Leuchten, Farblook), 'leuchten' (Leuchten und Farblook) oder null.
// grass = Wiese aus Halmen um den Fahrer (Ringe je Stufe in render/meadow.js), mist = Nebelschwaden, sky = Feinheit der Fernberge.
const BASE = { ultra: false, fx: 1, shadowArea: 95, lowq: false, post: null, grass: false, mist: true, sky: 1 };
export const TIERS = {
  ultra: { plants: 95, meadow: 1.6, flankStep: 6, pr: 2.0, minPR: 1.25, shadow: 4096, msaa: 4, bloom: true, view: 1300, trees: 1, dust: true, land: [1, 1], strip: 0.25, ahead: 820, ultra: true, fx: 1.6, shadowArea: 150, post: 'voll', grass: true },
  high: { plants: 60, meadow: 1.15, flankStep: 8, pr: 2.0, minPR: 1.0, shadow: 4096, msaa: 4, bloom: true, view: 1000, trees: 1, dust: true, land: [1, 2], strip: 0.25, ahead: 700, grass: true },
  mid: { plants: 40, meadow: 0.85, flankStep: 10, pr: 1.6, minPR: 1.0, shadow: 2048, msaa: 2, bloom: false, view: 800, trees: 0.75, dust: true, land: [1, 3], strip: 0.25, ahead: 640, grass: true },
  low: { plants: 24, meadow: 0.5, flankStep: 16, pr: 1.25, minPR: 1.0, shadow: 0, msaa: 0, bloom: false, view: 650, trees: 0.45, dust: false, land: [1.25, 4], strip: 0.35, ahead: 540, lowq: true, sky: 0.7, grass: true },
  // Sparsam: nur für sehr schwache Rechner. Gespart wird an Gitter, Sicht voraus, Bäumen, Pflanzen, Nebelschwaden und Fernbergen,
  // nie an der Auflösung unter der echten Bildschirmauflösung: das Bild bleibt scharf, nur schlichter.
  minimal: { plants: 0, meadow: 0, flankStep: 24, pr: 1.0, minPR: 1.0, shadow: 0, msaa: 0, bloom: false, view: 450, trees: 0.22, dust: false, land: [1.5, 6], strip: 0.5, ahead: 400, lowq: true, fx: 0.6, mist: false, sky: 0.5 },
};
export const ORDER = ['high', 'mid', 'low', 'minimal'];   // Reihenfolge der Automatik (ohne Ultra)
export const NAMES = { auto: 'Auto', ultra: 'Ultra', high: 'Hoch', mid: 'Mittel', low: 'Niedrig', minimal: 'Sparsam' };
export const Q = { tier: 'high', ...BASE, ...TIERS.high };
export function setTier(name) {
  if (!TIERS[name]) name = 'high';
  Object.assign(Q, BASE, TIERS[name], { tier: name });
}
