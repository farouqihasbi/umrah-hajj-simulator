import { describe, expect, test } from 'bun:test'
import { GATES, MAIN_OUTER, MATAF_POLY, distPoly, inPoly, startHeight } from './haram'
import { gateFrame, gatePoint, gateSpec } from './haramGates'
import { INCLINES, bertembok, slopeOf, rect } from './haramStairs'
import { navFloor } from './masaaUpper'
import { BORDES_G1, G1, PINTU_G1, RUAS_G1, diG1, g1 } from './tanggaGerbang1'
import { HARAM_NAV } from '../data/haramNav'
import { blockedAt } from '../data/haramObstacles'
import { rails, tembokG1 } from '../data/haramVertikal'
import { tembokBatu } from '../render/haram/pagarBatu'

describe('tangga kiri Gerbang Raja Abdulaziz', () => {
  const ruas = INCLINES.filter((i) => i.id.startsWith('g1'))
  test('tiga ruas menyambung sampai bordes atas sekitar 3 m, semiring tangga umum', () => {
    expect(ruas.map((i) => [i.h0, i.h1])).toEqual([[0, G1.h1], [G1.h1, G1.h2], [G1.h2, G1.h3]]); expect(ruas.every(bertembok)).toBe(true)
    for (const i of ruas) expect((slopeOf(i) * 180) / Math.PI).toBeCloseTo(30, 5)
    expect(G1.h3).toBeGreaterThan(2.7); expect(G1.h3).toBeLessThan(3.3)
    // tiap ujung ruas bertemu bordesnya
    const di = (p: [number, number], k: number, geser: [number, number]) => inPoly(p[0] + geser[0] * 0.1, p[1] + geser[1] * 0.1, BORDES_G1[k].poly)
    const arah = (r: (typeof RUAS_G1)[number]): [number, number] => { const l = Math.hypot(r.top[0] - r.bottom[0], r.top[1] - r.bottom[1]); return [(r.top[0] - r.bottom[0]) / l, (r.top[1] - r.bottom[1]) / l] }
    RUAS_G1.forEach((r, k) => { const v = arah(r); expect(di(r.top, k, v)).toBe(true); if (k) expect(di(r.bottom, k - 1, [-v[0], -v[1]])).toBe(true) })
    // tetap dihitung lantai dasar, juga saat kaki pemain sedikit terangkat
    expect(navFloor(G1.h3 + 0.08)).toBe(0)
  })
  test('di sudut kiri gerbang, seluruhnya di pelataran, tidak menutup portal maupun Pintu 94', () => {
    const g = GATES.find((q) => q.id === 'abdulaziz')!, f = gateFrame(g), tepi = gateSpec(g).half + gateSpec(g).pier
    // `gatePoint` x negatif = kiri orang yang menghadap gerbang dari luar
    const kiri = gatePoint(f, -tepi, 0), jarak = Math.hypot(kiri[0] - G1.sudut[0], kiri[1] - G1.sudut[1]); expect(jarak - g1.s4).toBeGreaterThan(2)
    expect(MAIN_OUTER.some((p) => p[0] === G1.sudut[0] && p[1] === G1.sudut[1])).toBe(true); expect(MAIN_OUTER.some((p) => p[0] === G1.ujung[0] && p[1] === G1.ujung[1])).toBe(true)
    for (const p of ruas.flatMap((i) => rect(i, 0, 1))) { expect(inPoly(...p, MAIN_OUTER)).toBe(false); expect(inPoly(...p, MATAF_POLY)).toBe(false); expect(distPoly(...p, MAIN_OUTER)).toBeGreaterThan(0.6) }
    const byId = new Map(HARAM_NAV.nodes.map((n) => [n.id, n]))
    for (const e of HARAM_NAV.edges) { const a = byId.get(e.a)!, b = byId.get(e.b)!; if (a.floor || b.floor) continue; for (let k = 0; k <= 60; k++) { const x = a.pos[0] + ((b.pos[0] - a.pos[0]) * k) / 60, z = a.pos[1] + ((b.pos[1] - a.pos[1]) * k) / 60; for (const q of [...BORDES_G1.map((w) => w.poly), ...ruas.map((i) => rect(i, 0, 1, 0.3))]) expect(inPoly(x, z, q)).toBe(false) } }
    expect(inPoly(...PINTU_G1.at, BORDES_G1[2].poly)).toBe(true)
  })
  test('badannya padat bagi orang di pelataran, dan simpanan di atasnya dimulai lagi di permukaannya', () => {
    for (const k of BORDES_G1) { const c = k.poly.reduce((t, p) => [t[0] + p[0] / 4, t[1] + p[1] / 4], [0, 0]); expect(blockedAt(c[0], 0, c[1])).not.toBeNull(); expect(startHeight(0, c[0], c[1])).toBe(k.h) }
    const r = RUAS_G1[2]; expect(startHeight(0, (r.bottom[0] + r.top[0]) / 2, (r.bottom[1] + r.top[1]) / 2)).toBeCloseTo((r.h0 + r.h1) / 2, 6)
    expect(startHeight(0, ...diG1(g1.s4 + 1.5, 5))).toBe(0)
  })
  test('bertembok batu di semua sisi terbuka, tanpa pagar kuningan, dan hemat', () => {
    const t = tembokG1(); expect(t).toHaveLength(6 + 6)
    for (const r of t) expect(rails().some((q) => Math.hypot(q.a[0] - r.a[0], q.a[1] - r.a[1]) < 0.05)).toBe(false)
    const g = tembokBatu(t); expect((g.putih.attributes.position.count + g.cekung.attributes.position.count) / 3).toBeLessThan(4500)
  })
})
