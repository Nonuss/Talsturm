// Nachladen: höchstens ein Teil je Bild, beim Fahrer alles sofort, alte Stücke werden vergessen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ChunkQueue } from '../src/render/chunkqueue.js';

const opts = { chunk: 64, back: 150, ahead: 700 };
const run = (q, d) => { const p = q.plan(d); for (const b of p.build) q.done(b.k, b.part); return p; };

test('höchstens ein Teil je Bild außerhalb der Fahrernähe', () => {
  const q = new ChunkQueue(opts);
  run(q, 0);
  for (let i = 0; i < 60; i++) {
    const p = run(q, 0);
    assert.ok(p.build.length <= 1, `${p.build.length} Teile`);
  }
});

test('Fahrerstück und Nachbarn sofort vollständig', () => {
  const q = new ChunkQueue(opts);
  const p = q.plan(0);
  for (const k of [0, 1]) for (const part of ['strip', 'land', 'forest']) assert.ok(p.build.some((b) => b.k === k && b.part === part), `${k} ${part}`);
});

test('Reihenfolge strip vor land vor forest', () => {
  const q = new ChunkQueue(opts);
  run(q, 0);
  const seen = [];
  for (let i = 0; i < 40; i++) for (const b of run(q, 0).build) seen.push(b);
  const order = { strip: 0, land: 1, forest: 2 };
  for (let i = 1; i < seen.length; i++) if (seen[i].k === seen[i - 1].k) assert.ok(order[seen[i].part] > order[seen[i - 1].part]);
  assert.equal(seen[0].k, 2);
});

test('Stücke hinter dem Fahrer werden vergessen', () => {
  const q = new ChunkQueue(opts);
  for (let d = 0; d <= 5000; d += 10) run(q, d);
  for (let i = 0; i < 100; i++) run(q, 5000);
  assert.ok(q.size <= (150 + 700) / 64 + 2, `size ${q.size}`);
  const p = q.plan(5000 + 400);
  assert.ok(p.drop.length > 0);
});

test('ausstehende Teile werden nicht doppelt angefordert, höchstens zwei zugleich', () => {
  const q = new ChunkQueue(opts);
  run(q, 0);
  const asked = [];
  for (let i = 0; i < 10; i++) {
    const p = q.plan(0);
    for (const b of p.build) { q.pending(b.k, b.part); asked.push(`${b.k}${b.part}`); }
  }
  assert.equal(new Set(asked).size, asked.length);
  assert.equal(asked.length, 2);
});

test('fertig gemeldete ausstehende Teile geben Platz frei', () => {
  const q = new ChunkQueue(opts);
  run(q, 0);
  const a = q.plan(0).build[0]; q.pending(a.k, a.part);
  const b = q.plan(0).build[0]; q.pending(b.k, b.part);
  assert.equal(q.plan(0).build.length, 0);
  q.done(b.k, b.part);
  assert.equal(q.plan(0).build.length, 1);
});
