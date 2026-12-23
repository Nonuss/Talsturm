// Dämpfer aller Räder: Feder sitzt zwischen den Tellern, staucht sich mit dem Hinterbau und schlägt nie auf Block.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { BikeModels } from '../src/bike/bikemodel.js';
import { BIKES } from '../src/bike/bikes.js';
import { bikeParams } from '../src/bike/physics.js';

const lesen = (n) => { const b = fs.readFileSync(new URL(`../public/models/${n}.glb`, import.meta.url)); return JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)).toString()).nodes; };
const raeder = lesen('raeder'), rider = lesen('rider');
const M = new BikeModels('');
for (const n of raeder) if (n.name.startsWith('P_')) M.P[n.name.slice(2)] = new THREE.Vector3(...n.translation);
const PV = new THREE.Vector3(...rider.find((n) => n.name === 'P_Pivot').translation);

/** hinteres Auge, wenn die Achse um hub steigt (Hinterbau dreht um den Drehpunkt) */
function auge(S, hub) {
  const L = Math.hypot(PV.y, PV.z), a0 = Math.atan2(-PV.z, -PV.y), c = Math.acos((hub - PV.y) / L);
  const th = Math.abs(c - a0) < Math.abs(-c - a0) ? c - a0 : -c - a0;
  return S.clone().sub(PV).applyAxisAngle(new THREE.Vector3(1, 0, 0), th).add(PV);
}

for (const b of BIKES) test(`Dämpfer passt: ${b.name}`, () => {
  const F = M.P[`ShockF_${b.model}`], S = M.P[`ShockS_${b.model}`], hub = bikeParams(b.st).travel[1];
  const L0 = F.distanceTo(S), stahl = raeder.some((n) => n.name === `ShockCoil_${b.model}`), o = new THREE.Mesh();
  assert.equal(stahl, b.model === 'enduro' || b.model === 'downhill');
  let vor = 1.001;
  for (let i = 0; i <= 10; i++) {
    const s = auge(S, hub * i / 10), L = F.distanceTo(s);
    assert.ok(L > 0.13 && L <= L0 + 1e-6, `Länge ${L}`);
    assert.equal(M.feder(o, b.model, F, s), stahl);
    if (!stahl) continue;
    // Ende der Feder liegt genau am unteren Teller vor dem hinteren Auge
    const Lc = M.P[`CoilA_${b.model}`].distanceTo(M.P[`CoilB_${b.model}`]);
    const ende = new THREE.Vector3(0, Lc, 0).multiply(o.scale).applyQuaternion(o.quaternion).add(o.position);
    assert.ok(Math.abs(ende.distanceTo(s) - 0.0215) < 1e-4, `Abstand ${ende.distanceTo(s)}`);
    assert.ok(o.scale.y < vor, 'Feder wird kürzer'); vor = o.scale.y;
    assert.ok(Lc * o.scale.y > 0.055, 'Feder nicht auf Block');
  }
});
