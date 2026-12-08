// Hintergrund-Thread für den Netzbau: eigene Trail-Linie und eigenes Gelände aus demselben Startwert (deterministisch).
import { TrailLine } from '../trail/line.js';
import { makeTerrain } from '../terrain/terrain.js';
import { buildPartArrays } from './meshjobs.js';

let line = null, terrain = null;
self.onmessage = ({ data }) => {
  if (data.seed !== undefined) { line = new TrailLine(data.seed); terrain = makeTerrain(line); return; }
  const { k, part } = data, m = buildPartArrays(terrain, line, k, part);
  self.postMessage({ k, part, m }, [m.positions.buffer, m.colors.buffer, m.normals.buffer, m.index.buffer, m.mix.buffer]);
};
