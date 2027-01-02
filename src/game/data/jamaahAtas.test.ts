import { expect, test } from 'bun:test'
import { UPPER_H } from '../config/fahd'
import { distSeg, floor2Columns } from '../config/haram'
import { blockedAt } from './haramObstacles'
import { ATAS_SAF, atasTampak, jalurAtas, jamaahAtas, perGerbang } from './jamaahAtas'

const semua = jamaahAtas(112)
test('ada tempat untuk jumlah terbanyak, susunannya tetap, pria dan wanita seimbang', () => {
  expect(semua).toHaveLength(112); expect(jamaahAtas(20)).toEqual(semua.slice(0, 20)); expect(jamaahAtas(0)).toEqual([])
  const w = semua.filter((o) => o.wanita).length; expect(w).toBeGreaterThan(35); expect(112 - w).toBeGreaterThan(35)
})
test("menghadap Ka'bah, tidak bertumpuk, tidak di tiang, jalur penunjuk jalan atau benda padat", () => {
  const kol = floor2Columns(), jalur = jalurAtas(); expect(jalur.length).toBeGreaterThan(10)
  semua.forEach((o, i) => {
    expect(Math.sin(o.ry) * -o.x + Math.cos(o.ry) * -o.z).toBeCloseTo(Math.hypot(o.x, o.z), 6)
    for (const p of semua.slice(i + 1)) expect(Math.hypot(o.x - p.x, o.z - p.z)).toBeGreaterThan(1)
    expect(blockedAt(o.x, UPPER_H, o.z)).toBeNull(); expect(kol.every(([x, z]) => Math.hypot(x - o.x, z - o.z) > 1.2)).toBe(true)
    for (const [a, b] of jalur) expect(distSeg(o.x, o.z, a, b)).toBeGreaterThan(1.8)
  })
})
test('pria dan wanita tidak duduk berdekatan', () => { for (const a of semua.filter((o) => o.wanita)) for (const b of semua.filter((o) => !o.wanita)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(8) })
test('hanya digambar bagi pemain di lantai atas, termasuk teras', () => { expect(atasTampak(-33, UPPER_H, 130)).toBe(true); expect(atasTampak(-33, 0, 130)).toBe(false); expect(atasTampak(-60, UPPER_H, 55)).toBe(true); expect(atasTampak(0, 0, 0)).toBe(false) })
test('tiap kelompok utuh di dekat gerbangnya', () => { const k = perGerbang(semua); expect(k).toHaveLength(4); expect(k.reduce((t, g) => t + g.isi.length, 0)).toBe(112); for (const g of k) for (const o of g.isi) expect(Math.hypot(o.x - g.at[0], o.z - g.at[1])).toBeLessThan(ATAS_SAF.tampak / 2) })
