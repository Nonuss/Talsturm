// Hintergrund-Thread für den Netzbau: eigene Trail-Linie und eigenes Gelände aus derselben Beschreibung (deterministisch).
import { makeLine } from '../trail/make.js';
import { makeTerrain } from '../terrain/terrain.js';
import { buildPartArrays } from './meshjobs.js';

let line = null, terrain = null, q = null;
self.onmessage = ({ data }) => {
  if (data.q) q = data.q;   // Grafikstufe: Gitter von Gelände und Trail-Streifen
  if (data.line) { line = makeLine(data.line); terrain = makeTerrain(line); }
  if (data.k === undefined) return;
  const { k, part } = data, m = buildPartArrays(terrain, line, k, part, q);
  self.postMessage({ k, part, m }, [m.positions.buffer, m.colors.buffer, m.normals.buffer, m.index.buffer, m.mix.buffer, m.lod.buffer, ...(m.lane ? [m.lane.buffer] : [])]);
};
