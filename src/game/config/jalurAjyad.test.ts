import { describe, expect, test } from 'bun:test'
import { inCityBuilding } from './abraj'
import { UPPER_H } from './fahd'
import { GATES, MAIN_OUTER, MINARETS, distPoly, inPoly, startHeight } from './haram'
import { gateFrame, gatePoint, gateSpec } from './haramGates'
import { incline, inclineHeight, slopeOf } from './haramStairs'
import { JALUR, JALUR_ATAS, JALUR_KAKI, JALUR_SUMBU, jalurHeight, jembatanHeight, sejajar, tiangJalur } from './jalurAjyad'
import { AJYAD, diAjyad } from './jembatanAjyad'
import { inAnnex } from './masaaUpper'
import { MASAA, WORLD, fromMasaa, toMasaa } from './world'
import { HARAM_NAV } from '../data/haramNav'
import { blockedAt } from '../data/haramObstacles'
import { findPath } from '../logic/navgraph'
import { MULUT } from '../render/haram/JembatanAjyad'
import { bentukJalur } from '../render/haram/JalurAjyad'

/** titik tiap ±2 m di sepanjang jalur pada jarak `d` dari sumbunya */
const titik = (d: number) => { const p = sejajar(d); return p.slice(1).flatMap((b, i) => { const a = p[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); return Array.from({ length: n }, (_, k) => ({ x: a[0] + ((b[0] - a[0]) * (k + 0.5)) / n, z: a[1] + ((b[1] - a[1]) * (k + 0.5)) / n, i })) }) }
describe('Jalur timur Jembatan Ajyad', () => {
  const i = incline('jalur_ajyad'), akhir = JALUR_SUMBU.length - 2
  test('tidak menabrak dinding masjid, Mas\'a, bangunan eskalator, menara, gerbang atau hotel', () => {
    for (const d of [-JALUR.lebar / 2, 0, JALUR.lebar / 2]) for (const { x, z } of titik(d)) {
      expect(inPoly(x, z, MAIN_OUTER)).toBe(false); expect(inCityBuilding(x, z), `${x},${z}`).toBe(false); expect(x).toBeLessThan(WORLD.maxX - 3); expect(MINARETS.every((m) => Math.hypot(m.x - x, m.z - z) > 7)).toBe(true)
      const [a, b] = toMasaa(x, z); expect(a > MASAA.x0 - 2 && a < MASAA.x1 + 2 && b < MASAA.safaZ + 12 && b > MASAA.marwahZ).toBe(false); expect(inAnnex(a, b, 2)).toBe(false)
      if (x > 45) expect(distPoly(x, z, MAIN_OUTER)).toBeGreaterThan(4)
    }
    // di depan Gerbang Ajyad (5) masih ada ruang di antara menara pengapitnya dan jalur
    const g = GATES.find((q) => q.id === 'ajyad5')!, p = gatePoint(gateFrame(g), 0, gateSpec(g).front); expect(Math.min(...titik(-JALUR.lebar / 2).map((q) => Math.hypot(q.x - p[0], q.z - p[1])))).toBeGreaterThan(5)
  })
  test('permukaannya menerus dari ramp sampai pelataran timur, dan turunnya tidak lebih curam dari 1:10', () => {
    for (const { x, z, i: k } of titik(0)) { const h = jalurHeight(x, z)!; expect(h).not.toBeNull(); if (k < akhir) expect(h).toBe(UPPER_H); else expect(h).toBeCloseTo(inclineHeight(i, x, z)!, 6) }
    expect(Math.tan(slopeOf(i))).toBeCloseTo(0.1, 6); expect(jalurHeight(...JALUR_ATAS)).toBeCloseTo(UPPER_H, 6); expect(jalurHeight(...JALUR_KAKI)!).toBeCloseTo(0, 6)
    // mulut cabangnya berada di bagian mendatar ramp
    expect(MULUT[0]).toBeGreaterThan(0); expect(MULUT[1]).toBeLessThan(AJYAD.datar)
  })
  test('orang bisa berjalan dari ramp masuk ke cabang; di luar mulutnya ada dinding tepi', () => {
    for (let x = 0; x < 20; x += 0.5) expect(blockedAt(diAjyad(x, JALUR.cabang)[0], UPPER_H, diAjyad(x, JALUR.cabang)[1])).toBeNull()
    for (const z of [1, 2.5]) expect(blockedAt(diAjyad(5.6, z)[0], UPPER_H, diAjyad(5.6, z)[1])).toBe('dinding tepi jembatan')
    for (const { x, z } of titik(JALUR.jalan / 2 - 0.3)) if (x > 40) { const h = jembatanHeight(x, z)!; if (h > 0.6) expect(blockedAt(x, h, z)).toBe('dinding tepi jembatan') }
  })
  test('pelataran di bawahnya tetap bisa dilalui; tiang dan bagian rendahnya padat', () => {
    const tiang = tiangJalur(); expect(tiang.length).toBeGreaterThan(20)
    for (const { p } of tiang) expect(blockedAt(p[0], 0, p[1])).not.toBeNull()
    // tepat di tengah di antara dua pasang tiang orang bisa menyeberang di bawah jalur layang
    for (const { x, z, i: k } of titik(0)) if (k < akhir && x > 32) expect(blockedAt(x, 0, z), `${x},${z}`).toBeNull()
    const [x, z] = [JALUR_KAKI[0] * 0.85 + JALUR_ATAS[0] * 0.15, JALUR_KAKI[1] * 0.85 + JALUR_ATAS[1] * 0.15]; expect(blockedAt(x, 0, z)).toBe('tangga atau ramp'); expect(startHeight(0, x, z)).toBeCloseTo(UPPER_H * 0.15, 4)
  })
  test('rute: dari pelataran timur lewat jalur ini ke Pintu 3', () => {
    const p = findPath(HARAM_NAV, 'jalur_kaki', 'g_ajyad3')!; expect(p).toContain('jalur_puncak'); expect(p).toContain('jalur_cabang'); expect(findPath(HARAM_NAV, 'nabi_luar', 'jalur_kaki')).toContain('jalur_sisi')
    expect(Math.hypot(JALUR_KAKI[0] - fromMasaa(MASAA.x1, 0)[0], JALUR_KAKI[1])).toBeGreaterThan(20)
  })
  test('geometrinya sah dan hemat', () => {
    let n = 0; for (const q of Object.values(bentukJalur())) { expect(Array.from(q.attributes.position.array).every(Number.isFinite)).toBe(true); n += q.attributes.position.count / 3 }
    expect(n).toBeLessThan(1500)
  })
})
