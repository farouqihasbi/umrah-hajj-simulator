import { expect, test } from 'bun:test'
import * as THREE from 'three'
import { GATES } from '../../config/haram'
import { GERBANG_TIGA as T, PINTU_DAUN, gateFrame, gatePoint, gateSpec, padatGerbang } from '../../config/haramGates'
import { blockedAt } from '../../data/haramObstacles'
import { FASAD_MODULES } from './fasadModules'
import { PETAK_SG, SERAMBI, serambiGerbang } from './serambiGerbangGeo'

const bentuk = ([0, 1, 2] as const).map((l) => serambiGerbang(l)), tiga = GATES.filter((g) => gateSpec(g).tiga)
const segitiga = (g: THREE.BufferGeometry) => { const p = g.getAttribute('position'), v = (i: number) => new THREE.Vector3().fromBufferAttribute(p, i); return Array.from({ length: p.count / 3 }, (_, i) => [v(3 * i), v(3 * i + 1), v(3 * i + 2)] as const) }

test('ringan, muat di bola pembungkusnya, dan hanya di sisi dalam dinding berpintu', () => {
  const t = bentuk.map((g) => segitiga(g).length); expect(t[0]).toBeLessThan(700); expect(t[1]).toBeLessThan(200); expect(t[2]).toBeLessThanOrEqual(t[1]); expect(t[1]).toBeLessThan(t[0])
  const m = FASAD_MODULES.sg_serambi
  for (const g of bentuk) { g.computeBoundingBox(); const b = g.boundingBox!; expect(b.min.y).toBeGreaterThanOrEqual(0); expect(b.max.y).toBeLessThanOrEqual(SERAMBI.tinggiBelakang + 1e-6); expect(b.max.z).toBeLessThan(-2.5); expect(b.max.x).toBeLessThanOrEqual(12); expect(Math.hypot(b.max.x, m.cy, b.min.z)).toBeLessThanOrEqual(m.r + 1) }
})
test('kulit belakangnya di belakang dinding model gerbang, dan papan nama di depan bidang emasnya', () => {
  expect(T.dindingZ + T.tebal / 2).toBeCloseTo(-1.9, 6); expect(SERAMBI.depan).toBeCloseTo(-1.73, 6); expect(SERAMBI.belakang).toBeLessThan(-2.5)
})
test('ketiga pintu tetap terbuka: tidak ada bidang yang melintang di bukaannya setinggi orang', () => {
  for (const g of bentuk) for (const cx of [-2 * T.tiang, 0, 2 * T.tiang]) for (const x of [cx - 1.5, cx, cx + 1.5]) for (const y of [0.3, 1.7, 4.8]) {
    const sinar = new THREE.Ray(new THREE.Vector3(x, y, 6), new THREE.Vector3(0, 0, -1)), kena = new THREE.Vector3()
    for (const [a, b, c] of segitiga(g)) expect(sinar.intersectTriangle(a, b, c, false, kena)).toBeNull()
  }
})
test('daun pintu yang terbuka padat bagi jamaah, dan jalan di antaranya lapang', () => {
  for (const g of tiga) {
    const f = gateFrame(g), z = T.dindingZ - T.tebal / 2 - PINTU_DAUN.panjang / 2
    expect(padatGerbang(gateSpec(g)).length).toBe(16)
    for (const s of [-1, 1]) expect(blockedAt(gatePoint(f, s * T.tiang, z)[0], 0, gatePoint(f, s * T.tiang, z)[1])).not.toBeNull()
    for (const cx of [-2 * T.tiang, 0, 2 * T.tiang]) for (const dx of [-1, 0, 1]) { const p = gatePoint(f, cx + dx, z); expect(blockedAt(p[0], 0, p[1]), `${g.id} ${cx + dx}`).toBeNull() }
  }
})
test('petak gambarnya tidak bertumpuk dan tidak keluar dari lembar 1024 × 1024', () => {
  const P = Object.values(PETAK_SG); P.forEach(([x, y, w, h], i) => { expect(x + w).toBeLessThanOrEqual(1024); expect(y + h).toBeLessThanOrEqual(1024); for (const [a, b, c, d] of P.slice(i + 1)) expect(x < a + c && a < x + w && y < b + d && b < y + h).toBe(false) })
})
