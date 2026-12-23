// Figuren ohne Nullrichtungen: jede Normale der mitgelieferten Menschen ist nach dem Laden gültig (sonst schwarzes Bild auf Ultra).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fixNormals } from '../src/render/normals.js';

test('fixNormals: Nullrichtung kommt aus dem Dreieck, gültige und der vierte Wert bleiben', () => {
  const p = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 5, 5, 5]), nr = new Int8Array([0, 0, 0, 3, 127, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 4]);
  assert.equal(fixNormals(p, new Uint16Array([0, 1, 2]), nr), 3);
  assert.deepEqual([...nr], [0, 0, 127, 3, 127, 0, 0, 1, 0, 0, 127, 2, 0, 127, 0, 4]);
  assert.equal(fixNormals(p, new Uint16Array([0, 1, 2]), nr), 0);
});

test('alle Menschen haben nach dem Ergänzen nur gültige Richtungen', () => {
  const dir = new URL('../public/models/menschen/', import.meta.url), d = JSON.parse(readFileSync(new URL('figuren.json', dir)));
  const raw = readFileSync(new URL('figuren.bin', dir)), bin = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  let ergaenzt = 0;
  for (const f of d.figs) for (const r of Object.values(f.lod)) {
    let o = f.off + r.off;
    const take = (T, n) => { const a = new T(bin, o, n); o += Math.ceil(a.byteLength / 4) * 4; return a; };
    const p = Float32Array.from(take(Int16Array, r.n * 3)); take(Uint16Array, r.n * 2);
    const nr = take(Int8Array, r.n * 4); take(Uint8Array, r.n * 4); take(Uint8Array, r.n * 4);
    ergaenzt += fixNormals(p, take(Uint16Array, r.i), nr);
    for (let i = 0; i < r.n; i++) assert.ok(nr[i * 4] || nr[i * 4 + 1] || nr[i * 4 + 2], `${f.name} Punkt ${i}`);
  }
  assert.ok(ergaenzt > 1000, 'die Vorlage enthält die Lücken noch');
});
