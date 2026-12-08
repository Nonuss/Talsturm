import test from 'node:test';
import assert from 'node:assert/strict';
import { makeGroundMaterial, GROUND_TILES } from '../src/render/groundmat.js';
import { TIERS } from '../src/quality.js';

test('Bodenmaterial ohne Texturen bleibt einfarbig nach Eckpunktfarbe', () => {
  const m = makeGroundMaterial(null, TIERS.minimal);
  assert.equal(m.vertexColors, true);
  assert.equal(m.userData.ground, undefined);
});

test('Bodenmaterial mit Platzhaltern hat vier Böden und Kachelgrößen aus dem Plan', () => {
  const m = makeGroundMaterial({}, TIERS.high);
  assert.deepEqual(GROUND_TILES, [2.5, 3, 2, 4]);
  const u = m.userData.ground.uniforms;
  for (const k of ['tErde', 'tWald', 'tGras', 'tFels', 'nErde', 'nWald', 'nGras', 'nFels']) assert.ok(u[k].value, k);
  const sh = { vertexShader: '#include <common>\n#include <begin_vertex>\n', fragmentShader: '#include <common>\n#include <color_fragment>\n#include <normal_fragment_maps>\n', uniforms: {} };
  m.onBeforeCompile(sh);
  assert.match(sh.vertexShader, /attribute vec4 gmix/);
  assert.match(sh.fragmentShader, /GROUND_NRM/);
  assert.ok(sh.uniforms.tErde);
});

test('Niedrig: eine Kachelgröße, keine Normalen', () => {
  const m = makeGroundMaterial({}, TIERS.low);
  const sh = { vertexShader: '#include <common>\n#include <begin_vertex>\n', fragmentShader: '#include <common>\n#include <color_fragment>\n#include <normal_fragment_maps>\n', uniforms: {} };
  m.onBeforeCompile(sh);
  assert.ok(!m.defines.GROUND_NRM && !m.defines.GROUND_TWO);
});
