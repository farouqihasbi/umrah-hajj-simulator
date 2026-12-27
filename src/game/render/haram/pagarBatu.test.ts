import { describe, expect, test } from 'bun:test'
import { MEZ_Y, bordesBelok, bordesLuar, fromFahd, tanggaLuar } from '../../config/fahd'
import { blockedAt } from '../../data/haramObstacles'
import { rails, tembokLuar } from '../../data/haramVertikal'
import { TEMBOK, tembokBatu, tiangTembok } from './pagarBatu'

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
