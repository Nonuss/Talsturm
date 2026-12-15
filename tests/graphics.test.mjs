// Grafikwahl: Auto passt sich an und merkt sich die Stufe, eine von Hand gewählte Stufe bleibt fest.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guessTier, initialTier, saveChoice, AutoTuner, KEY, AUTO_KEY } from '../src/graphics.js';
import { TIERS, ORDER } from '../src/quality.js';

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };
/** sec Sekunden mit fester Bildrate */
function run(tu, fps, sec) { const out = []; for (let i = 0; i < fps * sec; i++) { const r = tu.frame(1 / fps); if (r) out.push(r); } return out; }

test('Schätzung nach Grafikkarte, nie Ultra', () => {
  assert.equal(guessTier({ gpu: 'ANGLE (Apple, ANGLE Metal Renderer: Apple M4)' }), 'high');
  assert.equal(guessTier({ gpu: 'ANGLE (NVIDIA GeForce RTX 3060)' }), 'high');
  assert.equal(guessTier({ gpu: 'ANGLE (Intel, Intel(R) UHD Graphics 620)' }), 'low');
  assert.equal(guessTier({ gpu: 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics)' }), 'mid');
  assert.equal(guessTier({ gpu: 'Google SwiftShader' }), 'minimal');
  assert.equal(guessTier({ gpu: 'Mali-G78' }), 'low');
  assert.equal(guessTier({ gpu: 'ANGLE (NVIDIA GeForce RTX 3060)', cores: 4 }), 'low');
  assert.equal(guessTier({ gpu: '' }), 'mid');
  for (const g of ['Apple M4', 'RTX 4090', 'Radeon RX 7900']) assert.notEqual(guessTier({ gpu: g }), 'ultra');
});

test('Startstufe: Adresse vor Wahl, Auto mit gemerkter Stufe oder Schätzung', () => {
  const s = mem();
  assert.deepEqual(initialTier(s, null, { gpu: 'Apple M4' }), { choice: 'auto', tier: 'high' });
  s.setItem(AUTO_KEY, 'low');
  assert.equal(initialTier(s, null, { gpu: 'Apple M4' }).tier, 'low');
  saveChoice(s, 'ultra');
  assert.deepEqual(initialTier(s, null, {}), { choice: 'ultra', tier: 'ultra' });
  assert.equal(initialTier(s, 'minimal', {}).tier, 'minimal');
  s.setItem(KEY, 'quatsch');
  assert.equal(initialTier(s, null, { gpu: 'Apple M4' }).choice, 'auto');
  saveChoice(s, 'auto');
  assert.equal(s.getItem(AUTO_KEY), null, 'Auto neu gewählt: wieder schätzen');
  // kaputter Speicher wirft nicht
  const bad = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); }, removeItem() { throw new Error('x'); } };
  assert.equal(initialTier(bad, null, { gpu: 'Apple M4' }).tier, 'high');
  saveChoice(bad, 'low');
});

test('Auto: erst Auflösung herunter, dann Stufe tiefer, gemerkt', () => {
  const s = mem(), tu = new AutoTuner({ choice: 'auto', tier: 'high', store: s });
  const r = run(tu, 30, 40);
  const scales = r.filter((x) => x.scale).map((x) => x.scale);
  assert.ok(scales.length > 0 && scales.every((v) => v >= TIERS.high.minPR - 1e-9), 'nie unter minPR');
  const tiers = r.filter((x) => x.tier).map((x) => x.tier);
  assert.ok(tiers.length >= 1 && tiers[0] === 'mid', `Stufe tiefer: ${tiers}`);
  assert.equal(s.getItem(AUTO_KEY), tiers[tiers.length - 1]);
  // Ruckeln geht nie unter Sparsam
  run(tu, 10, 200);
  assert.equal(tu.tier, 'minimal');
  assert.ok(ORDER.includes(s.getItem(AUTO_KEY)));
});

test('Auto: flüssig bleibt die Stufe, Auflösung steigt wieder', () => {
  const tu = new AutoTuner({ choice: 'auto', tier: 'mid', store: mem() });
  run(tu, 45, 8);
  const low = tu.scale;
  assert.ok(low < TIERS.mid.pr);
  run(tu, 60, 60);
  assert.ok(tu.scale > low && tu.scale <= TIERS.mid.pr + 1e-9);
  assert.equal(tu.tier, 'mid');
});

test('Von Hand gewählt: nie geändert, Ultra gibt einmal einen Hinweis', () => {
  for (const t of ['high', 'low', 'minimal']) {
    const tu = new AutoTuner({ choice: t, tier: t, store: mem() });
    assert.deepEqual(run(tu, 12, 60), []);
    assert.equal(tu.tier, t);
  }
  const tu = new AutoTuner({ choice: 'ultra', tier: 'ultra', store: mem() });
  const r = run(tu, 20, 60);
  assert.equal(r.length, 1);
  assert.ok(r[0].hint && !r[0].hint.includes('–'));
});

test('Ruckler beim Nachladen und Tab im Hintergrund zählen nicht', () => {
  const tu = new AutoTuner({ choice: 'auto', tier: 'high', store: mem() });
  for (let i = 0; i < 400; i++) assert.equal(tu.frame(0.5), null);
  for (let i = 0; i < 400; i++) assert.equal(tu.frame(1 / 20, false), null);
  assert.equal(tu.tier, 'high');
});
