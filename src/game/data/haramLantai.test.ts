import { describe, expect, test } from 'bun:test'
import { FAHD_HALL, MAIN_OUTER, MATAF_POLY, RING_OUTER, distPoly, floor2OldColumns, hallCells, inMainHall, inPoly, ringSide, type Pt } from '../config/haram'
import { innerWells } from '../config/haramEscalators'
import { holesIn } from '../config/haramStairs'
import { WORLD } from '../config/world'
import { outerGroundGeo, sideCapGeo } from '../render/haram/geo'
import { DECOR } from './haramDecor'
import { hallCoffers, upperOldCoffers } from './haramInterior'
import { BAY_UV, FLOOR_MAP, clipToSide, floorMap, sampleFloorMap, sideUv } from './haramLantai'

const area = (p: Pt[]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0)) / 2
describe('pola lantai mengikuti deret tiang', () => {
  test('potongan antarsisi menutup seluruh lantai tanpa tumpang tindih, dan menghadap ke atas', () => {
    const g = sideCapGeo(MAIN_OUTER, [MATAF_POLY], 0.015), p = g.getAttribute('position'), id = g.index!
    let sum = 0
    for (let t = 0; t < id.count; t += 3) {
      const [a, b, c] = [0, 1, 2].map((q): Pt => [p.getX(id.getX(t + q)), p.getZ(id.getX(t + q))]), s = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1])
      expect(s).toBeGreaterThan(-1e-3); sum += s / 2
    }
    expect(sum).toBeCloseTo(area(MAIN_OUTER) - area(MATAF_POLY), -1)
  })
  test('tiang bangunan lama selalu di sudut gambar lantai', () => {
    for (const c of hallCells()) {
      if (c.g || c.m) continue
      const [u, v] = sideUv(c.k!, c.p).map((q) => q / BAY_UV)
      expect(Math.abs(u - Math.round(u))).toBeLessThan(0.02); expect(Math.abs(v - Math.round(v))).toBeLessThan(0.02)
    }
  })
  test('potongan segitiga hanya berisi titik milik sisinya', () => {
    const tri: Pt[] = [[-120, -20], [-60, -110], [-150, -100]]
    let n = 0
    for (let k = 0; k < 14; k++) { const q = clipToSide(k, tri); if (q.length < 3) continue; n += area(q); expect(ringSide(q.reduce((s, p) => s + p[0], 0) / q.length, q.reduce((s, p) => s + p[1], 0) / q.length)).toBe(k) }
    expect(n).toBeCloseTo(area(tri), 3)
  })
})
describe('peta pantulan lantai', () => {
  const n = 1024, m = floorMap(n)
  test('tiang ada di tempatnya, dan lajur lampu plafon lebih terang daripada balok', () => {
    for (const c of hallCells()) expect(sampleFloorMap(m, n, c.p[0], c.p[1])[1], `${c.p}`).toBeGreaterThan(150)
    let ring = 0, beam = 0
    for (const c of hallCoffers()) {
      const w = (c.g ? 5 : DECOR.grid * c.s![0]) / 2, co = Math.cos(c.ry!), si = Math.sin(c.ry!)
      ring += sampleFloorMap(m, n, c.p[0] + co * w * 0.59, c.p[2] - si * w * 0.59)[0]; beam += sampleFloorMap(m, n, c.p[0] + co * w * 0.92, c.p[2] - si * w * 0.92)[0]
      expect(sampleFloorMap(m, n, c.p[0], c.p[2])[1]).toBe(0)
    }
    expect(ring).toBeGreaterThan(beam * 3)
  })
  test('petanya mencakup seluruh bangunan utama', () => { for (const [x, z] of MAIN_OUTER) { expect(x - FLOOR_MAP.x).toBeGreaterThan(0); expect(z - FLOOR_MAP.z).toBeGreaterThan(0); expect(x - FLOOR_MAP.x).toBeLessThan(FLOOR_MAP.size); expect(z - FLOOR_MAP.z).toBeLessThan(FLOOR_MAP.size) } })
})
test('plafon berceruk lantai atas bangunan lama: di dalam ruang, tidak menutup lubang ramp dan eskalator, tidak masuk sayap Raja Fahd, tiangnya di sudut petak', () => {
  const list = upperOldCoffers(), cols = floor2OldColumns()
  expect(list.length).toBeGreaterThan(120)
  for (const { p: [x, , z] } of list) {
    expect(inMainHall(x, z)).toBe(true); expect(distPoly(x, z, RING_OUTER)).toBeGreaterThan(6); expect(inPoly(x, z, FAHD_HALL)).toBe(false)
    for (const h of [...holesIn('lantai2'), ...innerWells()]) expect(inPoly(x, z, h)).toBe(false)
    expect(Math.min(...cols.map((c) => Math.hypot(c[0] - x, c[1] - z)))).toBeGreaterThan(4.5)
  }
})
test('tanah luas di luar kawasan tidak lewat di bawah lantai masjid, dan bertemu tepi lantai dunia tanpa celah', () => {
  const g = outerGroundGeo(-0.12), p = g.getAttribute('position'), id = g.index!
  const inside = (x: number, z: number) => {
    for (let t = 0; t < id.count; t += 3) {
      const q = [0, 1, 2].map((k): Pt => [p.getX(id.getX(t + k)), p.getZ(id.getX(t + k))]), e = q.map((a, i) => { const b = q[(i + 1) % 3]; return (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]) })
      if (e.every((v) => v > 0) || e.every((v) => v < 0)) return true
    }
    return false
  }
  for (const [x, z] of [...MAIN_OUTER, [0, 0], [-28, 130]] as Pt[]) expect(inside(x, z)).toBe(false)
  for (const [x, z] of [[WORLD.minX - 1, 3], [WORLD.maxX + 1, 5], [7, WORLD.minZ - 1], [9, WORLD.maxZ + 1]]) expect(inside(x, z)).toBe(true)
  expect(g.getAttribute('normal').getY(0)).toBeCloseTo(1, 5)
})
