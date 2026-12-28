import { describe, expect, test } from 'bun:test'
import { inCityBuilding } from './abraj'
import { MEZ_Y, UPPER_H, toFahd } from './fahd'
import { GATES, KA_EXT, MAIN_OUTER, distPoly, inPoly, startHeight } from './haram'
import { gateFrame, gatePoint } from './haramGates'
import { ESC, ESC_BLOCKS, SYUB_DOOR, escBlockAt } from './haramEscalators'
import { incline, slopeOf } from './haramStairs'
import { sejajar } from './jalurAjyad'
import { SYUB, SYUB_SUMBU, SYUB_Y, syubaikahHeight, tiangSyub } from './rampSyubaikah'
import { HARAM_NAV } from '../data/haramNav'
import { blockedAt } from '../data/haramObstacles'
import { findPath } from '../logic/navgraph'
import { bentukSyub } from '../render/haram/RampSyubaikah'

/** titik tiap ±1 m di sepanjang ramp pada jarak `d` dari sumbunya */
const titik = (d: number) => { const p = sejajar(d, SYUB_SUMBU); return p.slice(1).flatMap((b, i) => { const a = p[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); return Array.from({ length: n }, (_, k) => ({ x: a[0] + ((b[0] - a[0]) * (k + 0.5)) / n, z: a[1] + ((b[1] - a[1]) * (k + 0.5)) / n, i })) }) }
describe('Ramp Syubaikah', () => {
  test('mengitari bangunan eskalator utara tanpa menyentuhnya, dan bebas dari hotel, masjid dan Perluasan Raja Abdullah', () => {
    for (const d of [-SYUB.lebar / 2, 0, SYUB.lebar / 2]) for (const { x, z } of titik(d)) {
      expect(inPoly(x, z, MAIN_OUTER)).toBe(false); expect(inCityBuilding(x, z), `${x},${z}`).toBe(false); expect(escBlockAt(x, z, 2)).toBeNull(); expect(distPoly(x, z, KA_EXT)).toBeGreaterThan(20)
    }
    const k = ESC_BLOCKS.find((q) => q.id === 'utara')!; expect(SYUB.luar).toBeLessThan(k.a0 - k.width - SYUB.lebar / 2); expect(SYUB.b - SYUB.lebar / 2).toBeGreaterThan(k.b1)
  })
  test('panjangnya sesuai satelit, permukaannya menerus, dan kemiringannya 1:12', () => {
    const L = SYUB_SUMBU.slice(1).reduce((n, b, i) => n + Math.hypot(b[0] - SYUB_SUMBU[i][0], b[1] - SYUB_SUMBU[i][1]), 0); expect(L).toBeGreaterThan(155); expect(L).toBeLessThan(180)
    for (const id of ['syubaikah_1', 'syubaikah_2'] as const) expect(Math.tan(slopeOf(incline(id)))).toBeCloseTo(1 / 12, 6)
    SYUB_SUMBU.forEach((p, i) => expect(syubaikahHeight(...p)!).toBeCloseTo(SYUB_Y[i], 5)); expect(SYUB_Y[4]).toBe(MEZ_Y)
    let h = UPPER_H; for (const { x, z } of titik(0)) { const q = syubaikahHeight(x, z)!; expect(q).not.toBeNull(); expect(h - q).toBeLessThan(0.15); expect(q).toBeLessThanOrEqual(h + 1e-6); h = q }
  })
  test('orang bisa berjalan di sepanjang ramp sampai ke dalam ruang salat lantai atas; tepinya berdinding', () => {
    for (const { x, z } of titik(0)) expect(blockedAt(x, syubaikahHeight(x, z)!, z), `${x},${z}`).toBeNull()
    for (const s of [-1, 1]) for (const { x, z } of titik(s * (SYUB.jalan / 2 - 0.2))) { const h = syubaikahHeight(x, z); if (h !== null && h > 0.6) expect(blockedAt(x, h, z)).toBe('dinding tepi jembatan') }
    // pintunya di garis dinding, di sela dua baris tiang
    expect(distPoly(...SYUB_DOOR, MAIN_OUTER)).toBeLessThan(0.05); expect(Math.abs(toFahd(...SYUB_DOOR)[1] - SYUB.b)).toBeLessThan(0.1); expect(ESC.door * 2).toBeLessThan(SYUB.jalan)
  })
  test('pelataran di bawahnya tetap terbuka: depan Gerbang Umrah lapang, tiangnya padat, bagian rendahnya tertutup', () => {
    const g = gateFrame(GATES.find((q) => q.id === 'umrah')!); for (const x of [-6, 0, 6]) for (let z = 4; z < 16; z += 1) expect(blockedAt(gatePoint(g, x, z)[0], 0, gatePoint(g, x, z)[1])).toBeNull()
    for (const { p } of tiangSyub()) expect(blockedAt(p[0], 0, p[1])).not.toBeNull()
    const bawah = titik(0).filter(({ x, z }) => syubaikahHeight(x, z)! > 3.4); expect(bawah.filter(({ x, z }) => blockedAt(x, 0, z) === null).length / bawah.length).toBeGreaterThan(0.85)
    const [a, b] = [SYUB_SUMBU[5], SYUB_SUMBU[6]], t = 0.8, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; expect(blockedAt(x, 0, z)).toBe('tangga atau ramp'); expect(startHeight(0, x, z)).toBeCloseTo(MEZ_Y * 0.2, 4)
  })
  test('rute: dari pelataran barat ke lantai atas lewat ramp ini, dan kakinya terhubung ke Gerbang Umrah', () => {
    const p = findPath(HARAM_NAV, 'syub_luar', 'syub_lajur')!; expect(p).toContain('syub_belok'); expect(p).toContain('syub_pintu'); expect(findPath(HARAM_NAV, 'umrah_out', 'syub_kaki')).toEqual(['umrah_out', 'syub_kolong', 'syub_utara', 'syub_sisi', 'syub_luar', 'syub_kaki'])
  })
  test('geometrinya sah dan hemat', () => {
    let n = 0; for (const q of Object.values(bentukSyub())) { expect(Array.from(q.attributes.position.array).every(Number.isFinite)).toBe(true); n += q.attributes.position.count / 3 }
    expect(n).toBeLessThan(1200)
  })
})
