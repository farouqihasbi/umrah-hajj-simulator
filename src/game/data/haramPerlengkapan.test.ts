import { describe, expect, test } from 'bun:test'
import { AISLES, MATAF_POLY, distPoly, distSeg, hallCells, inFahd, underRoof } from '../config/haram'
import { PRAYER_SECTORS, inSector } from '../config/haramPrayer'
import { HARAM_ZONES } from '../config/haramZones'
import { hallChandeliers, hallLamps } from './haramDecor'
import { FACILITIES } from './haramFacilities'
import { SIGN, aisleArches, aisleLamps, hangSigns } from './haramInterior'
import { CLEAR, blockedAt } from './haramObstacles'
import { KERETA, KIPAS, LAMPU, PAGAR, RAK, brassFences, ceilingFans, columnRacks, equipSet, upperLamps, zamzamCarts } from './haramPerlengkapan'
import { praySlots, PRAY_CAPACITY } from './haramPrayer'

const COLS = hallCells().map((c) => c.p)
const colGap = (x: number, z: number) => Math.min(...COLS.map(([a, b]) => Math.hypot(a - x, b - z)))

test('kipas: di ruang salat, tidak menyentuh tiang atau lampu, dan ada di bangunan lama maupun sayap Raja Fahd', () => {
  const fans = ceilingFans(), lamps = [...hallLamps(), ...aisleLamps().map(({ p }) => [p[0], p[2]] as const)]
  expect(fans.length).toBeGreaterThan(200); expect(fans.some(({ p }) => inFahd(p[0], p[2]))).toBe(true); expect(fans.some(({ p }) => !inFahd(p[0], p[2]))).toBe(true)
  for (const { p: [x, y, z] } of fans) {
    expect(underRoof(x, z)).toBe(true); expect(colGap(x, z)).toBeGreaterThan(KIPAS.r + 1.2)
    for (const l of lamps) expect(Math.hypot(l[0] - x, l[1] - z)).toBeGreaterThan(KIPAS.r + 1.2)
    // bilahnya jauh di atas kepala
    expect(y - KIPAS.drop).toBeGreaterThan(6.5)
  }
})

test('lampu gantung cincin: bebas dari tiang, lengkung lorong, kipas dan papan arah; dasarnya jauh di atas kepala', () => {
  const lamps = aisleLamps(), piers = aisleArches().flatMap((a) => a.piers)
  for (const { p: [x, y, z] } of lamps) {
    expect(colGap(x, z)).toBeGreaterThan(LAMPU.r + 0.75); for (const [a, b] of piers) expect(Math.hypot(a - x, b - z)).toBeGreaterThan(LAMPU.r + 0.8)
    for (const { p } of ceilingFans()) expect(Math.hypot(p[0] - x, p[2] - z)).toBeGreaterThan(LAMPU.r + KIPAS.r)
    const bottom = y - LAMPU.h; expect(bottom).toBeGreaterThan(6)
    for (const s of hangSigns()) if (Math.hypot(s.p[0] - x, s.p[2] - z) < LAMPU.r + SIGN.w / 2) expect(s.p[1] + SIGN.h).toBeLessThan(bottom)
  }
  expect(upperLamps().length).toBe(hallChandeliers().length)
})

test('rak mushaf: menempel di tiang, menghadap menjauhi Ka\'bah, tidak keluar dari jarak bebas tiang, dan tidak dobel dengan rak yang bisa dipakai', () => {
  const racks = columnRacks()
  expect(racks.length).toBeGreaterThan(100); expect(Math.hypot(RAK.d, RAK.half)).toBeLessThan(CLEAR.col)
  for (const { p: [x, , z], ry = 0 } of racks) {
    expect(colGap(x, z)).toBeLessThan(1e-9); expect(Math.sin(ry) * x + Math.cos(ry) * z).toBeGreaterThan(0)
    for (const f of FACILITIES.filter((q) => q.kind === 'quran')) expect(Math.hypot(f.pos[0] - x, f.pos[1] - z)).toBeGreaterThan(1.6)
  }
})

describe('kereta wadah Zamzam', () => {
  const carts = zamzamCarts()
  test('ada di sekitar tiap zona salat, di luar saf, lorong, dan pelataran Mataf; tidak menyentuh tiang', () => {
    expect(carts.length).toBeGreaterThanOrEqual(PRAYER_SECTORS.length * 2); expect(carts.length).toBeLessThanOrEqual(KERETA.max)
    for (const s of PRAYER_SECTORS) expect(carts.some(({ p }) => Math.hypot(p[0] - s.centre[0], p[2] - s.centre[1]) < 40), s.id).toBe(true)
    for (const { p: [x, , z], ry = 0 } of carts) {
      const c = Math.cos(ry), n = Math.sin(ry)
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) {
        const lx = (u * KERETA.w) / 2, lz = (v * KERETA.d) / 2, px = x + lx * c + lz * n, pz = z - lx * n + lz * c
        expect(colGap(px, pz)).toBeGreaterThan(0.95); expect(distPoly(px, pz, MATAF_POLY)).toBeGreaterThan(5)
        expect(PRAYER_SECTORS.some((s) => inSector(s, px, pz))).toBe(false); for (const [a, b] of AISLES) expect(distSeg(px, pz, a, b)).toBeGreaterThan(5)
      }
    }
  })
  test('benda padat: tidak bisa ditembus, dan tidak ada tempat salat jamaah yang menimpanya', () => {
    for (const { p } of carts) expect(blockedAt(p[0], 0, p[2])).toBe('kereta wadah Zamzam')
    for (const q of praySlots(PRAY_CAPACITY)) for (const { p } of carts) expect(Math.hypot(q.pos[0] - p[0], q.pos[1] - p[2])).toBeGreaterThan(1.5)
  })
})

test('pagar kuningan: deret utuh di antara dua tiang, di luar saf dan lorong, benda padat, dan bisa dilewati dari petak sebelahnya', () => {
  const f = brassFences()
  expect(f.length).toBeGreaterThan(0); expect(f.length % PAGAR.n).toBe(0)
  for (const { p: [x, , z], ry = 0 } of f) {
    expect(blockedAt(x, 0, z)).toBe('pagar kuningan')
    for (const t of [-1, 0, 1]) {
      const px = x + Math.cos(ry) * t * PAGAR.w / 2, pz = z - Math.sin(ry) * t * PAGAR.w / 2
      expect(colGap(px, pz)).toBeGreaterThan(0.59); /* kaki tiang selebar 0,5 m dari sumbunya */ expect(PRAYER_SECTORS.some((s) => inSector(s, px, pz))).toBe(false)
      for (const [a, b] of AISLES) expect(distSeg(px, pz, a, b)).toBeGreaterThan(5)
    }
    // dua meter di depan dan di belakang pagar bebas untuk berjalan
    for (const s of [-2, 2]) expect(blockedAt(x + Math.sin(ry) * s, 0, z + Math.cos(ry) * s)).toBeNull()
  }
})

test('pembagian zona: tiap benda masuk tepat satu zona', () => {
  const sum = (k: 'lamps' | 'fans' | 'racks' | 'carts' | 'fences') => HARAM_ZONES.reduce((n, z) => n + equipSet(z.id)[k].length, 0)
  expect(sum('lamps')).toBe(aisleLamps().length); expect(sum('fans')).toBe(ceilingFans().length); expect(sum('racks')).toBe(columnRacks().length); expect(sum('carts')).toBe(zamzamCarts().length); expect(sum('fences')).toBe(brassFences().length)
})
