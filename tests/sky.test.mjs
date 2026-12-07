// Himmel, Sonne, Dunst und Fernberge: laufen ohne Browser, Nebel steigt wie der Dunst der Fernberge.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Sky, fogFor, SUN_DIR } from '../src/render/sky.js';
import { Q, setTier } from '../src/quality.js';

test('Nebel steigt wie der Dunst der Fernberge', () => {
  assert.equal(fogFor(1000).far, 3500);
  assert.equal(fogFor(600).far, 3000);
  assert.equal(fogFor(1000).near, 220);
});

test('Sky läuft ohne Browser', () => {
  for (const t of ['ultra', 'minimal']) {
    setTier(t);
    const scene = new THREE.Scene(), sky = new Sky(scene, Q);
    assert.ok(sky.sun.isDirectionalLight && sky.hemi.isHemisphereLight);
    assert.ok(sky.peaks.children.length >= 16);
    sky.update(new THREE.Vector3(0, 2, -500), new THREE.Vector3(0, 1, -500));
    assert.equal(sky.peaks.position.z, -500 + 1200);
    assert.ok(Math.abs(SUN_DIR.length() - 1) < 1e-9);
    assert.equal(sky.sun.castShadow, t === 'ultra');
    sky.dispose();
  }
  setTier('high');
});
