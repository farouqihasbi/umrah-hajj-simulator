import { expect, test } from 'bun:test'
import * as THREE from 'three'
import { ST_TRAIN } from '../../config/rail'
import { badanKereta } from './keretaGeo'

test('badan kereta menghadap ke luar dan tetap di dalam kotak tabrakannya', () => {
  const [tx, , tw, td] = ST_TRAIN, g = badanKereta(tx - tw / 2, tx + tw / 2), p = g.getAttribute('position'), idx = g.getIndex()!
  g.computeBoundingBox()
  const b = g.boundingBox!
  expect(b.min.x).toBeCloseTo(tx - tw / 2); expect(b.max.x).toBeCloseTo(tx + tw / 2)
  expect(b.max.z).toBeLessThanOrEqual(td / 2 + 1e-6); expect(b.min.z).toBeGreaterThanOrEqual(-td / 2 - 1e-6)
  // sisi peron (z negatif) dan atap di bagian badan yang lurus
  const v = [0, 1, 2].map(() => new THREE.Vector3()), t = new THREE.Triangle(), n = new THREE.Vector3(), m = new THREE.Vector3()
  for (let i = 0; i < idx.count; i += 3) {
    v.forEach((q, k) => q.fromBufferAttribute(p, idx.getX(i + k))); t.set(v[0], v[1], v[2]); if (t.getArea() < 1e-6) continue
    t.getNormal(n); t.getMidpoint(m)
    if (v.every((q) => q.x > tx + tw / 2 - 1e-3)) { expect(n.x).toBeCloseTo(1); continue }
    if (v.every((q) => q.x < tx - tw / 2 + 1e-3)) { expect(n.x).toBeCloseTo(-1); continue }
    if (v.some((q) => q.x < tx - tw / 2 + 4.6 - 1e-3) || Math.abs(n.x) > 0.9) continue
    expect(n.z * m.z + n.y * (m.y - 1.6)).toBeGreaterThan(0)
  }
})
