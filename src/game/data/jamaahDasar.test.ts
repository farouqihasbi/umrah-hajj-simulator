import { expect, test } from 'bun:test'
import { AISLES, distSeg, hallColumns } from '../config/haram'
import { PRAYER_SECTORS, inSector } from '../config/haramPrayer'
import { blockedAt } from './haramObstacles'
import { dasarTampak, jamaahDasar } from './jamaahDasar'

const semua = jamaahDasar(112)
test('ada tempat untuk jumlah terbanyak, dan susunannya tetap', () => {
  expect(semua).toHaveLength(112); expect(jamaahDasar(20)).toEqual(semua.slice(0, 20)); expect(jamaahDasar(0)).toEqual([])
  expect(semua.filter((o) => o.wanita).length).toBeGreaterThan(35); expect(semua.filter((o) => !o.wanita).length).toBeGreaterThan(35)
})
test("menghadap Ka'bah, tidak bertumpuk, tidak di tiang, lorong gerbang, benda padat atau zona salat berkarpet", () => {
  const kol = hallColumns()
  semua.forEach((o, i) => {
    expect(Math.sin(o.ry) * -o.x + Math.cos(o.ry) * -o.z).toBeCloseTo(Math.hypot(o.x, o.z), 6)
    for (const p of semua.slice(i + 1)) expect(Math.hypot(o.x - p.x, o.z - p.z)).toBeGreaterThan(1)
    expect(blockedAt(o.x, 0, o.z)).toBeNull(); expect(kol.every(([x, z]) => Math.hypot(x - o.x, z - o.z) > 1.1)).toBe(true)
    for (const [a, b] of AISLES) expect(distSeg(o.x, o.z, a, b)).toBeGreaterThan(5)
    expect(PRAYER_SECTORS.some((s) => inSector(s, o.x, o.z, 1))).toBe(false)
  })
})
test('pria dan wanita tidak duduk berdekatan', () => {
  for (const a of semua.filter((o) => o.wanita)) for (const b of semua.filter((o) => !o.wanita)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(8)
})
test('hanya digambar untuk pemain di lantai dasar di dalam atau di dekat bangunan', () => {
  expect(dasarTampak(-30, 0, 130)).toBe(true); expect(dasarTampak(-30, -4.9, 60)).toBe(false); expect(dasarTampak(-30, 10.5, 130)).toBe(false); expect(dasarTampak(-60, 0, 260)).toBe(false)
})
