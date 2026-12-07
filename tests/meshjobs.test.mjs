// Netzbau für den Hintergrund-Thread: fertige Felder (Lage, lineare Farben, Normalen, Dreiecke) je Teil eines Stücks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { TrailLine } from '../src/trail/line.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { buildPartArrays } from '../src/render/meshjobs.js';
import { buildTrailStrip } from '../src/render/terrainmesh.js';

const L = new TrailLine(5); L.ensure(600);
const T = makeTerrain(L);

test('Normalen wie bei Three.js', () => {
  for (const part of ['strip', 'land']) {
    const a = buildPartArrays(T, L, 3, part);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(a.positions, 3));
    g.setIndex(new THREE.BufferAttribute(a.index, 1));
    g.computeVertexNormals();
    const n = g.attributes.normal.array;
    for (let i = 0; i < n.length; i++) assert.ok(Math.abs(n[i] - a.normals[i]) < 1e-4, `${part} ${i}`);
  }
});

test('Farben sind linear gerechnet', () => {
  const a = buildPartArrays(T, L, 3, 'strip'), raw = buildTrailStrip(T, L, 192, 256);
  for (let i = 0; i < 300; i++) assert.ok(Math.abs(a.colors[i] - raw.colors[i] ** 2.2) < 1e-6);
});

test('gleiches Ergebnis bei gleichem Startwert in einer neuen Welt (wie im Hintergrund-Thread)', () => {
  const L2 = new TrailLine(5), T2 = makeTerrain(L2);
  const a = buildPartArrays(T, L, 4, 'land'), b = buildPartArrays(T2, L2, 4, 'land');
  assert.deepEqual(a.positions, b.positions);
});
