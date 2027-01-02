import { expect, test } from 'bun:test'
import { ROOF_Y } from '../config/atap'
import { HARAM_NAV } from './haramNav'
import { distSeg, type Pt } from '../config/haram'
import { karpetAtap } from './atapLama'
import { roofSolids, solidGap } from './haramAtap'
import { atapTampak, jamaahAtap } from './jamaahAtap'

const K = jamaahAtap(96), semua = K.flatMap((k) => k.isi)
test('jumlahnya cukup, susunannya tetap, dan tiap kelompok satu jenis kelamin', () => {
  expect(semua).toHaveLength(96); expect(K).toHaveLength(6); expect(jamaahAtap(0)).toEqual([])
  for (const k of K) expect(new Set(k.isi.map((o) => o.wanita)).size).toBe(1)
  for (const a of semua.filter((o) => o.wanita)) for (const b of semua.filter((o) => !o.wanita)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(6)
})
test("duduk di karpet menghadap Ka'bah, tidak bertumpuk, di luar jalur dan benda padat", () => {
  const karpet = karpetAtap(), N = new Map(HARAM_NAV.nodes.map((n) => [n.id, n])), jalur = HARAM_NAV.edges.map((e) => [N.get(e.a)!, N.get(e.b)!]).filter(([a, b]) => a.floor === 3 && b.floor === 3), S = roofSolids()
  semua.forEach((o, i) => {
    expect(karpet.some((k) => Math.abs(k.r - Math.hypot(o.x, o.z)) < 0.01)).toBe(true); expect(Math.sin(o.ry) * -o.x + Math.cos(o.ry) * -o.z).toBeCloseTo(Math.hypot(o.x, o.z), 6)
    for (const p of semua.slice(i + 1)) expect(Math.hypot(o.x - p.x, o.z - p.z)).toBeGreaterThan(0.95)
    for (const [a, b] of jalur) expect(distSeg(o.x, o.z, a.pos as Pt, b.pos as Pt)).toBeGreaterThan(1.6); expect(Math.min(...S.map((s) => solidGap(s, o.x, o.z)))).toBeGreaterThan(0.6)
  })
})
test('hanya digambar bagi pemain di atap', () => { expect(atapTampak(0, ROOF_Y)).toBe(true); expect(atapTampak(0, 10.5)).toBe(false) })
