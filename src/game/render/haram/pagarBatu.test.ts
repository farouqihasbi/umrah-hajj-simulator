import { describe, expect, test } from 'bun:test'
import { sisiTangga } from '../../config/basemenFahd'
import { distSeg } from '../../config/haram'
import { BASEMEN, MATAF_Y, MEZ_Y, bordesBelok, bordesLuar, fromFahd, tanggaLuar, toFahd } from '../../config/fahd'
import { blockedAt } from '../../data/haramObstacles'
import { TURUN_BASEMEN, holeStart, inHole, rect } from '../../config/haramStairs'
import { RELING, rails, relingBasemen, tembokBasemen, tembokLuar } from '../../data/haramVertikal'
import { TEMBOK, reling, tembokBatu, tiangTembok } from './pagarBatu'

describe('tembok batu tangga luar Pintu 78 dan 80', () => {
  const list = tembokLuar(), g = tembokBatu(list)
  test('menggantikan pagar kuningan di seluruh sisi terbuka tangga luar', () => {
    expect(list).toHaveLength(2 * (4 + 2 + 4))
    const sama = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05
    for (const r of list) expect(rails().some((q) => sama(q.a, r.a) && sama(q.b, r.b) && Math.abs(q.ya - r.ya) < 0.1)).toBe(false)
    for (const s of [1, -1] as const) for (const [a] of [...bordesLuar(s).rails, ...bordesBelok(s).rails]) expect(list.some((r) => sama(r.a, a))).toBe(true)
  })
  test('geometrinya sah, setinggi pinggang di atas lantainya, dan hemat', () => {
    for (const q of [g.putih, g.cekung]) { q.computeBoundingBox(); expect(Array.from(q.attributes.position.array).every(Number.isFinite)).toBe(true) }
    expect(g.putih.boundingBox!.max.y).toBeLessThan(MEZ_Y + TEMBOK.h + 0.5); expect(g.putih.boundingBox!.max.y).toBeGreaterThan(MEZ_Y + TEMBOK.h)
    expect((g.putih.attributes.position.count + g.cekung.attributes.position.count) / 3).toBeLessThan(12000)
  })
  test('tiang tidak bertumpuk dan bordes pejal tidak bisa ditembus dari pelataran', () => {
    const t = tiangTembok(list); t.forEach((p, i) => t.slice(i + 1).forEach((q) => expect(Math.hypot(p.p[0] - q.p[0], p.p[1] - q.p[1], p.y - q.y)).toBeGreaterThan(0.4)))
    for (const s of [1, -1] as const) { const k = tanggaLuar(s); expect(blockedAt(...(([x, z]) => [x, 0, z] as const)(fromFahd(s * (k.ujung - 1), k.b)))).toBe('tangga atau ramp') }
  })
})

describe('tembok batu lubang tangga basemen', () => {
  const list = tembokBasemen()
  test('mengelilingi tiga sisi kedua lubang, puncak tangganya terbuka, dan pagar kuningan di tepi lubang hilang', () => {
    expect(list).toHaveLength(6)
    TURUN_BASEMEN.forEach((i, k) => {
      const milik = list.slice(k * 3, k * 3 + 3), dekat = (p: [number, number]) => Math.min(...milik.map((r) => { const L2 = (r.b[0] - r.a[0]) ** 2 + (r.b[1] - r.a[1]) ** 2, t = Math.max(0, Math.min(1, ((p[0] - r.a[0]) * (r.b[0] - r.a[0]) + (p[1] - r.a[1]) * (r.b[1] - r.a[1])) / L2)); return Math.hypot(r.a[0] + (r.b[0] - r.a[0]) * t - p[0], r.a[1] + (r.b[1] - r.a[1]) * t - p[1]) }))
      const [a, b, c, d] = rect(i, holeStart(i), 1); for (const p of [a, d]) expect(dekat(p)).toBeLessThan(0.35)
      expect(dekat([(b[0] + c[0]) / 2, (b[1] + c[1]) / 2])).toBeGreaterThan(3)
      expect(inHole((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, 0)).toBe(true)
    })
    for (const r of list) expect(rails().some((q) => q.ya === 0 && q.yb === 0 && Math.hypot(q.a[0] - r.a[0], q.a[1] - r.a[1]) < 0.05)).toBe(false)
  })
  test('tidak ada lagi pagar kuningan di dalam lubang', () => {
    for (const s of [1, -1]) for (const r of rails()) { const [a, b] = toFahd(...r.a); expect([s, Math.abs(a - s * BASEMEN.u) < 4 && b < 8.6 && r.ya <= 0]).toEqual([s, false]) }
  })
  test('pegangan tangan mengikuti tangga dan braketnya sampai ke dinding, tidak menembusnya', () => {
    const dinding = sisiTangga()
    for (const s of [1, -1] as const) {
      const list = relingBasemen(s), g = reling(list, RELING.h, RELING.masuk), p = g.attributes.position; expect(list).toHaveLength(2)
      g.computeBoundingBox(); expect(g.boundingBox!.min.y).toBeGreaterThan(MATAF_Y + 0.8); expect(g.boundingBox!.max.y).toBeLessThan(RELING.h + 0.05); expect(p.count / 3).toBeLessThan(400)
      let dekat = 9
      for (let k = 0; k < p.count; k++) { dekat = Math.min(dekat, ...dinding.map(([a, b]) => distSeg(p.getX(k), p.getZ(k), a, b))); expect(Math.abs(toFahd(p.getX(k), p.getZ(k))[0] - s * BASEMEN.u)).toBeLessThan(BASEMEN.width / 2 + 0.16) }
      expect(dekat).toBeLessThan(0.02)
    }
  })
  test('tidak menyentuh bordes Pintu 78 dan 80 di sebelahnya', () => {
    const luar = Math.max(...([1, -1] as const).map((s) => tanggaLuar(s).ujung)); for (const r of list) for (const p of [r.a, r.b]) expect(Math.abs(toFahd(...p)[0]) - luar).toBeGreaterThan(0.7)
  })
})
