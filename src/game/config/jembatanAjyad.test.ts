import { describe, expect, test } from 'bun:test'
import { inCityBuilding } from './abraj'
import { UPPER_H, fromFahd, tanggaLuar } from './fahd'
import { GATES, HH, MAIN_OUTER, MINARETS, distPoly, inPoly, startHeight } from './haram'
import { dindingBawah, gateFrame, gatePoint, gateSpec } from './haramGates'
import { incline, inclineHeight, slopeOf } from './haramStairs'
import { AJYAD, AJYAD_BUKA, AJYAD_DATAR, ajyadHeight, dariAjyad, diAjyad, tiangAjyad, tinggiAjyad } from './jembatanAjyad'
import { HARAM_NAV } from '../data/haramNav'
import { blockedAt } from '../data/haramObstacles'
import { findPath } from '../logic/navgraph'
import { bentukAjyad } from '../render/haram/JembatanAjyad'

describe('Jembatan Ajyad', () => {
  const g = GATES.find((q) => q.id === 'ajyad3')!, i = incline('ajyad')
  test('88 × 12 m menurut sumber, tegak lurus dinding di Pintu 3 (OSM: 22; 158, lantai satu)', () => {
    const f = gateFrame(g); expect(Math.sin(f.ry - AJYAD.ry)).toBeCloseTo(0, 6); expect(Math.cos(f.ry - AJYAD.ry)).toBeCloseTo(1, 6)
    for (const [x, z] of [[3, 40], [-5, 88]]) { const a = gatePoint(f, x, z), b = diAjyad(x, z); expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(1e-6); expect(dariAjyad(...b)[1]).toBeCloseTo(z, 6) }
    expect(Math.hypot(g.pos[0] - 22, g.pos[1] - 158.4)).toBeLessThan(2)
    expect(AJYAD.panjang).toBe(88); expect(AJYAD.lebar).toBe(12); expect(AJYAD.jalan).toBeCloseTo(2 * gateSpec(g).half, 6)
  })
  test('permukaannya menerus dari pelataran sampai pelat lantai atas, lebih landai daripada 1:7', () => {
    for (let z = AJYAD.datar; z <= AJYAD.panjang; z += 4) expect(inclineHeight(i, diAjyad(0, z)[0], diAjyad(0, z)[1])!).toBeCloseTo(tinggiAjyad(z), 6)
    expect(tinggiAjyad(0)).toBe(UPPER_H); expect(tinggiAjyad(AJYAD.panjang)).toBe(0); expect(Math.tan(slopeOf(i))).toBeLessThan(1 / 7)
    // ujung datarnya masuk ke garis dinding, jadi bertemu pelat lantai atas
    for (const p of AJYAD_DATAR.slice(0, 2)) expect(inPoly(...p, MAIN_OUTER)).toBe(true)
  })
  test('tidak menabrak hotel, menara atau dinding, dan orang bisa lewat di bawah bagian tingginya', () => {
    for (let z = 6; z <= AJYAD.panjang; z += 2) for (const x of [-6, 0, 6]) { const p = diAjyad(x, z); expect(inCityBuilding(...p)).toBe(false); expect(inPoly(...p, MAIN_OUTER)).toBe(false); expect(MINARETS.every((m) => Math.hypot(m.x - p[0], m.z - p[1]) > 6)).toBe(true) }
    expect(tinggiAjyad(AJYAD_BUKA) - AJYAD.tebal - 0.9).toBeGreaterThan(2.4)
    const di = (x: number, z: number) => blockedAt(...(([a, b]) => [a, 0, b] as const)(diAjyad(x, z)))
    expect(di(0, 23)).toBeNull(); expect(di(0, 60)).toBe('tangga atau ramp')
    for (const p of tiangAjyad()) expect(blockedAt(p[0], 0, p[1])).not.toBeNull()
  })
  test('simpanan di tengah ramp atau tangga luar yang pejal dimulai lagi di atas permukaannya, bukan di dalam batunya', () => {
    const p = diAjyad(2, 75); expect(startHeight(0, ...p)).toBeCloseTo(tinggiAjyad(75), 6); expect(startHeight(0, ...diAjyad(0, 23))).toBe(0); expect(startHeight(UPPER_H, ...p)).toBe(UPPER_H)
    for (const s of [1, -1] as const) { const t = tanggaLuar(s); expect(startHeight(0, ...fromFahd(s * t.u, t.b))).toBe(t.h); expect(startHeight(0, ...fromFahd(s * (t.u0 + 2), t.b))).toBeGreaterThan(t.h + 1) }
  })
  test('Pintu 3 hanya di lantai atas: di lantai dasar tertutup dinding', () => {
    expect(gateSpec(g).y).toBe(UPPER_H); expect(gateSpec(g).h + UPPER_H).toBe(HH.main)
    for (const [a, b] of dindingBawah()) { for (const p of [a, b]) expect(distPoly(...p, MAIN_OUTER)).toBeLessThan(0.01); expect(blockedAt((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2)).toBe('dinding luar') }
    for (let z = -2; z < 5; z++) expect(blockedAt(...(([x, q]) => [x, UPPER_H, q] as const)(diAjyad(0, z)))).toBeNull()
    expect(blockedAt(...(([x, q]) => [x, tinggiAjyad(40), q] as const)(diAjyad(5.6, 40)))).toBe('dinding tepi jembatan'); expect(ajyadHeight(...diAjyad(7, 40))).toBeNull()
  })
  test('rute: dari pelataran depan hotel naik ramp ke Pintu 3, lalu ke teras yang memandang Ka\'bah', () => {
    const p = findPath(HARAM_NAV, 'plaza', 'g_ajyad3')!; expect(p).toEqual(['plaza', 'ajyad_sisi', 'ajyad_luar', 'ajyad_kaki', 'ajyad_puncak', 'g_ajyad3'])
    expect(findPath(HARAM_NAV, 'g_ajyad3', 'ajyad_pandang')!.every((id) => HARAM_NAV.nodes.find((q) => q.id === id)!.floor === 1)).toBe(true)
    // gerbang lain tetap terhubung tanpa lewat Pintu 3
    const tanpa = { ...HARAM_NAV, edges: HARAM_NAV.edges.filter((e) => e.a !== 'g_ajyad3' && e.b !== 'g_ajyad3') }
    for (const id of ['g_ajyad5', 'g_ajyad3_b', 'abdulaziz', 'mataf_s']) expect(findPath(tanpa, 'plaza', id)).not.toBeNull()
  })
  test('geometrinya sah dan hemat', () => {
    const b = bentukAjyad(); let n = 0
    for (const q of Object.values(b)) { expect(Array.from(q.attributes.position.array).every(Number.isFinite)).toBe(true); n += q.attributes.position.count / 3 }
    expect(n).toBeLessThan(1200)
  })
})
