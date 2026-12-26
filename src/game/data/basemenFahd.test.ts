import { describe, expect, test } from 'bun:test'
import gerbang from '../../../docs/peta/gerbang-osm.json'
import tangga from '../../../docs/peta/lift-tangga-osm.json'
import ukuran from '../../../tools/rhino/interior.json'
import { BASEMEN_POLY, DERET_HALF, LUAS_BASEMEN, PINTU_BAWAH, basemenTampak, diBasemen, halaqah, inBasemenFahd, inRuangBasemen, tiangBasemen } from '../config/basemenFahd'
import { BASEMEN, MATAF_Y, bordesLuar, fromFahd } from '../config/fahd'
import { MAIN_OUTER, distPoly, inPoly, type Pt } from '../config/haram'
import { TURUN_BASEMEN, holeOf, inHole, rect, runOf, slopeOf } from '../config/haramStairs'
import { BASEMENT, BASEMENT_H, downHeight, groundWells, hallHoles, inBasement } from '../config/lantaiMataf'
import { FLOOR_Y } from '../config/masaaUpper'
import { depanPintu } from '../config/pintuFahd'
import { findPath } from '../logic/navgraph'
import { basemenDinding, basemenRehal, basemenSaluran } from './basemenFahd'
import { HARAM_NAV, NAV_PLACES } from './haramNav'
import { blockedAt } from './haramObstacles'

const NODE = new Map(HARAM_NAV.nodes.map((q) => [q.id, q]))
const luas = (p: Pt[]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0) / 2)

describe('Basemen sayap Raja Fahd', () => {
  test('luas 18.000 m² dan tinggi 4,30 m menurut sumber, seluruhnya di bawah sayap', () => {
    expect(Math.abs(luas(BASEMEN_POLY) - LUAS_BASEMEN)).toBeLessThan(50); expect(BASEMENT_H).toBeCloseTo(4.3, 6)
    for (const [x, z] of BASEMEN_POLY) expect(inPoly(x, z, MAIN_OUTER) || distPoly(x, z, MAIN_OUTER) < 0.05).toBe(true)
  })
  test('tidak tersambung ke lorong Mataf: terpisah lebih dari 20 m, dan rute di antaranya selalu lewat tangga luar', () => {
    for (const [x, z] of BASEMEN_POLY) { expect(inBasement(x, z)).toBe(false); expect(distPoly(x, z, BASEMENT)).toBeGreaterThan(20) }
    for (const [x, z] of BASEMENT) { expect(inBasemenFahd(x, z)).toBe(false); expect(distPoly(x, z, BASEMEN_POLY)).toBeGreaterThan(20) }
    const r = findPath(HARAM_NAV, 'bf_s_halaqah', 'mataf_w')!; expect(r).toContain('bf_s_1'); expect(r).toContain('fahd_out')
  })
  test('pintu dan tangganya di tempat yang ditunjukkan peta', () => {
    expect(PINTU_BAWAH.map((p) => p.no)).toEqual(['75', '76', '77', '81', '82', '83'])
    for (const p of PINTU_BAWAH) { const q = gerbang.pintu.find((g) => g.no === p.no)!; expect([p.no, Math.hypot(q.titik[0] - p.at[0], q.titik[1] - p.at[1]) < 1.1]).toEqual([p.no, true]); expect(distPoly(p.at[0], p.at[1], BASEMEN_POLY)).toBeLessThan(0.05); expect(inRuangBasemen(...depanPintu(p, -1))).toBe(true); expect(inRuangBasemen(...depanPintu(p, 1))).toBe(false) }
    const teks = JSON.stringify(tangga); for (const id of ['948830313', '948830311']) expect(teks).toContain(id)
    for (const i of TURUN_BASEMEN) { const deg = (slopeOf(i) * 180) / Math.PI; expect(deg).toBeGreaterThan(24); expect(deg).toBeLessThan(28) }
  })
  test('lubang di pelataran: di luar bangunan, tidak menyentuh lubang lain, dan penyangga bordes tangga luar berdiri di sampingnya', () => {
    expect(hallHoles()).toHaveLength(groundWells().length + 1 - TURUN_BASEMEN.length)
    for (const i of TURUN_BASEMEN) {
      for (const [x, z] of holeOf(i)) expect(inPoly(x, z, MAIN_OUTER)).toBe(false)
      for (const s of [1, -1] as const) for (const [x, z] of bordesLuar(s).posts) expect(inPoly(x, z, rect(i, 0, 1, 0.5))).toBe(false)
      expect(blockedAt((i.top[0] + i.bottom[0]) / 2, 0, (i.top[1] + i.bottom[1]) / 2)).toBe('lubang jalan turun')
    }
  })
  test('tangga bisa dipijak dari pelataran sampai ke tiap pintu, dan dinding di sekelilingnya padat', () => {
    for (const i of TURUN_BASEMEN) {
      const run = runOf(i), at = (t: number): Pt => [i.bottom[0] + (i.top[0] - i.bottom[0]) * t, i.bottom[1] + (i.top[1] - i.bottom[1]) * t]
      for (let t = 0.1; t < 0.95; t += 0.05) expect(blockedAt(at(t)[0], MATAF_Y * (1 - t), at(t)[1])).toBeNull()
      expect(inHole(...at(1 + 0.6 / run), 0)).toBe(false); expect(blockedAt(at(1 + 1.2 / run)[0], 0, at(1 + 1.2 / run)[1])).toBeNull()
    }
    for (const p of PINTU_BAWAH) for (let d = -3; d <= 1; d += 0.2) expect([p.no, d.toFixed(1), blockedAt(depanPintu(p, d)[0], MATAF_Y, depanPintu(p, d)[1])]).toEqual([p.no, d.toFixed(1), null])
    for (const s of [1, -1]) { expect(blockedAt(...((q) => [q[0], MATAF_Y, q[1]] as const)(fromFahd(s * BASEMEN.u + BASEMEN.jarak / 2, s > 0 ? 8.75 : 10.5)))).toBe('pilar pintu basemen'); expect(blockedAt(...((q) => [q[0], MATAF_Y, q[1]] as const)(fromFahd(s * 48, s > 0 ? 8.7 : 10.5)))).toBe('dinding basemen') }
  })
  test('semua ruas jalan basemen bebas, di pelataran maupun di bawah', () => {
    const ruas = HARAM_NAV.edges.filter((e) => e.kind === 'walk' && [e.a, e.b].some((q) => q.startsWith('bf_'))); expect(ruas.length).toBeGreaterThan(18)
    for (const e of [...ruas, ...HARAM_NAV.edges.filter((q) => q.kind === 'walk' && [q.a, q.b].some((v) => v === 'fahd_out' || v.startsWith('luar_')) && NODE.get(q.a)!.floor === 0)]) {
      const a = NODE.get(e.a)!, b = NODE.get(e.b)!, k = Math.ceil(Math.hypot(b.pos[0] - a.pos[0], b.pos[1] - a.pos[1]) / 0.25); expect(a.floor).toBe(b.floor)
      for (let i = 0; i <= k; i++) expect([e.a, e.b, i, blockedAt(a.pos[0] + ((b.pos[0] - a.pos[0]) * i) / k, FLOOR_Y[a.floor], a.pos[1] + ((b.pos[1] - a.pos[1]) * i) / k)]).toEqual([e.a, e.b, i, null])
    }
    for (const id of [...PINTU_BAWAH.map((p) => `pt_${p.no}`), 'bf_u_halaqah', 'bf_s_halaqah', 'bf_air']) { expect(NAV_PLACES.some((p) => p.id === id && !p.access)).toBe(true); expect(findPath(HARAM_NAV, 'fahd_out', id)).not.toBeNull(); expect(findPath(HARAM_NAV, id, 'fahd_out')).not.toBeNull() }
  })
  test('tiang berdiri di dalam ruang dan tidak di tangga; lingkaran tahfiz di antara tiang', () => {
    const T = tiangBasemen(); expect(T.length).toBeGreaterThan(400)
    for (const [x, z] of T) { expect(inRuangBasemen(x, z)).toBe(true); expect(downHeight(x, z)).toBeNull() }
    for (const h of halaqah()) expect(Math.min(...T.map((q) => Math.hypot(q[0] - h[0], q[1] - h[1])))).toBeGreaterThan(3)
    expect(basemenRehal()).toHaveLength(halaqah().length * 8)
  })
  test('modul: dinding menghadap ke dalam, saluran udara di dalam ruang, dan lebar deret pintu sama dengan bukaannya', () => {
    for (const { p, ry = 0 } of basemenDinding()) expect(inRuangBasemen(p[0] + Math.sin(ry), p[2] + Math.cos(ry))).toBe(true)
    const S = basemenSaluran(); expect(S.length).toBeGreaterThan(200); expect(new Set(S.map((m) => m.p.map((v) => v.toFixed(1)).join())).size).toBe(S.length)
    expect(ukuran.modul.bf_pintu).toMatchObject({ bentang: DERET_HALF * 2, garis: BASEMEN.half * 2, awal: BASEMEN.h, sayap: BASEMEN.jarak, tinggi: 4.3 })
  })
  test('digambar hanya bila perlu', () => {
    const [x, z] = fromFahd(40, 40); expect(diBasemen(x, MATAF_Y, z)).toBe(true); expect(diBasemen(x, 0, z)).toBe(false); expect(basemenTampak(x, MATAF_Y, z)).toBe(true); expect(basemenTampak(x, 0, z)).toBe(false)
    expect(basemenTampak(...((q) => [q[0], 0, q[1]] as const)(fromFahd(40, -5)))).toBe(true); expect(basemenTampak(0, MATAF_Y, 40)).toBe(false)
  })
})
