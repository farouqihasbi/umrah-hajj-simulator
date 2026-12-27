import { describe, expect, test } from 'bun:test'
import { sisiTangga } from '../../config/basemenFahd'
import { BASEMEN, MATAF_Y, fromFahd, tanggaLuar, toFahd } from '../../config/fahd'
import { distSeg, inPoly, type Pt } from '../../config/haram'
import { TEMBOK_BASEMEN, TURUN_BASEMEN, holeOf, inHole, runOf } from '../../config/haramStairs'
import { blockedAt } from '../../data/haramObstacles'
import { RELING, rails, relingBasemen, tembokBasemen } from '../../data/haramVertikal'
import { TEMBOK, reling, tembokBatu, tiangTembok } from './pagarBatu'

const sisi = [1, -1] as const
const naik = (s: 1 | -1) => { const i = TURUN_BASEMEN[s > 0 ? 0 : 1], run = runOf(i); return { i, u: [(i.top[0] - i.bottom[0]) / run, (i.top[1] - i.bottom[1]) / run] as Pt } }
const tegak = (g: ReturnType<typeof reling>) => { g.computeBoundingBox(); return g.boundingBox! }

describe('tembok lubang tangga basemen Pintu 75–77 dan 81–83', () => {
  test('sisi selatan dan utara tidak tertukar, dan tidak ada lagi pagar kuningan di tangga itu', () => {
    for (const s of sisi) {
      for (const r of tembokBasemen(s)) for (const p of [r.a, r.b]) expect(Math.abs(toFahd(...p)[0] - s * BASEMEN.u)).toBeLessThan(BASEMEN.width / 2 + 0.31)
      for (const r of rails()) { const [a, b] = toFahd(...r.a); expect([s, Math.abs(a - s * BASEMEN.u) < 4 && b < 8.6 && r.ya <= 0]).toEqual([s, false]) }
    }
  })
  test('mengelilingi tiga sisi lubang dan seluruh badannya berdiri di atas pelat, bukan di atas lubang', () => {
    for (const s of sisi) {
      const { i, u } = naik(s), list = tembokBasemen(s), lubang = holeOf(i); expect(list).toHaveLength(3)
      for (const r of list) for (let k = 0; k <= 20; k++) {
        const p: Pt = [r.a[0] + ((r.b[0] - r.a[0]) * k) / 20, r.a[1] + ((r.b[1] - r.a[1]) * k) / 20], L = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), n: Pt = [-(r.b[1] - r.a[1]) / L, (r.b[0] - r.a[0]) / L]
        for (const d of [-1, 1]) expect(inPoly(p[0] + (n[0] * d * TEMBOK.tebal) / 2, p[1] + (n[1] * d * TEMBOK.tebal) / 2, lubang)).toBe(false)
      }
      // sisi puncak terbuka selebar tangganya
      for (let k = -1; k <= 1; k += 0.1) { const q: Pt = [i.top[0] + u[0] * 0.3 - u[1] * k * 2.7, i.top[1] + u[1] * 0.3 + u[0] * k * 2.7]; expect([s, k.toFixed(1), blockedAt(q[0], 0, q[1])]).toEqual([s, k.toFixed(1), null]) }
    }
  })
  test('dari pelataran, lubangnya hanya bisa dimasuki lewat puncak tangga', () => {
    for (const s of sisi) {
      const { i } = naik(s), b1 = toFahd(...i.top)[1]
      // jalan lurus ke tengah lubang dari kedua samping dan dari arah masjid: tertahan tembok sebelum sampai ke tepinya
      const t = toFahd(...tembokBasemen(s)[2].a)[1], ke = [(t + b1) / 2, s * BASEMEN.u]
      for (const [a, b] of [[ke[1] + 4.6, ke[0]], [ke[1] - 4.6, ke[0]], [ke[1], t + 1.2]]) {
        const alasan: string[] = []; for (let k = 0; k <= 60; k++) { const [x, z] = fromFahd(a + ((ke[1] - a) * k) / 60, b + ((ke[0] - b) * k) / 60); if (inHole(x, z, 0)) break; alasan.push(blockedAt(x, 0, z) ?? '') }
        expect(alasan.at(-1)).toBe('tembok tangga basemen')
      }
    }
  })
  test('masih ada celah dari bordes tangga luar di sebelahnya', () => {
    for (const s of sisi) expect(Math.min(...tembokBasemen(s).flatMap((r) => [r.a, r.b]).map((p) => Math.abs(toFahd(...p)[0]))) - TEMBOK_BASEMEN.half - tanggaLuar(s).ujung).toBeGreaterThan(0.5)
  })
  test('geometrinya sah, setinggi 1,2 m di atas pelataran, tiangnya tidak bertumpuk, dan hemat', () => {
    for (const s of sisi) {
      const list = tembokBasemen(s), g = tembokBatu(list, TEMBOK_BASEMEN.h), kotak = tegak(g.putih)
      for (const q of [g.putih, g.cekung]) expect(Array.from(q.attributes.position.array).every(Number.isFinite)).toBe(true)
      expect(tegak(g.cekung).max.y).toBeCloseTo(TEMBOK_BASEMEN.h - 0.13, 5); expect(kotak.max.y).toBeLessThan(TEMBOK_BASEMEN.h + 0.5); expect(kotak.min.y).toBeCloseTo(-TEMBOK.bawah, 5)
      const t = tiangTembok(list); t.forEach((p, k) => t.slice(k + 1).forEach((q) => expect(Math.hypot(p.p[0] - q.p[0], p.p[1] - q.p[1])).toBeGreaterThan(1)))
      expect((g.putih.attributes.position.count + g.cekung.attributes.position.count) / 3).toBeLessThan(3500)
    }
  })
  test('pegangan tangan mengikuti tangga dan braketnya sampai ke dinding, tidak menembusnya', () => {
    const dinding = sisiTangga()
    for (const s of sisi) {
      const list = relingBasemen(s), g = reling(list, RELING.h, RELING.masuk), p = g.attributes.position, y = tegak(g); expect(list).toHaveLength(2)
      expect(y.min.y).toBeGreaterThan(MATAF_Y + 0.8); expect(y.max.y).toBeLessThan(RELING.h + 0.05); expect(p.count / 3).toBeLessThan(400)
      let dekat = 9
      for (let k = 0; k < p.count; k++) { const d = Math.min(...dinding.map(([a, b]) => distSeg(p.getX(k), p.getZ(k), a, b))); dekat = Math.min(dekat, d); expect(Math.abs(toFahd(p.getX(k), p.getZ(k))[0] - s * BASEMEN.u)).toBeLessThan(BASEMEN.width / 2 + 0.16) }
      expect(dekat).toBeLessThan(0.02)
    }
  })
})
