import { expect, test } from 'bun:test'
import { ROOF_Y } from '../../config/atap'
import { HAMPARAN, KARPET, LUBANG, SALURAN, SOROT, blokMesin, lubangSayap, lubangUtara } from '../../config/atapLama'
import { MAIN_OUTER, RING_OUTER, distPoly, distSeg, fromFahd, inPoly, toFahd, type Pt } from '../../config/haram'
import { karpetAtap, lubangAtap, semuaBlok } from '../../data/atapLama'
import { roofSolids, solidGap } from '../../data/haramAtap'
import { LAYANAN_SOLIDS } from '../../data/haramLayanan'
import { HARAM_NAV } from '../../data/haramNav'
import { bendaAtap, karpetGeo } from './atapLamaGeo'

const simpul = new Map(HARAM_NAV.nodes.map((n) => [n.id, n])), jalur = HARAM_NAV.edges.map((e) => [simpul.get(e.a)!, simpul.get(e.b)!]).filter(([a, b]) => a.floor === 3 && b.floor === 3)
const sudut = (k: { x: number; z: number; ry: number; hw: number; hd: number }): Pt[] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [k.x + Math.cos(k.ry) * k.hw * i + Math.sin(k.ry) * k.hd * j, k.z - Math.sin(k.ry) * k.hw * i + Math.cos(k.ry) * k.hd * j])

test('lima lubang cahaya, tiga di utara dan dua blok mesin berada di atas atap, jauh dari tepinya', () => {
  expect(lubangSayap()).toHaveLength(5); expect(lubangUtara()).toHaveLength(3); expect(blokMesin()).toHaveLength(2)
  for (const k of [...lubangSayap(), ...lubangUtara(), ...blokMesin()]) for (const [x, z] of sudut(k)) { expect(inPoly(x, z, MAIN_OUTER) && !inPoly(x, z, RING_OUTER)).toBe(true); expect(distPoly(x, z, MAIN_OUTER)).toBeGreaterThan(2) }
  for (const s of [...SALURAN.flat(), ...SOROT]) expect(inPoly(...fromFahd(...s), MAIN_OUTER)).toBe(true)
})
test('saluran air tidak lewat di bawah benda padat atau bilik wudu', () => {
  const S = [...roofSolids(), ...LAYANAN_SOLIDS.filter((b) => b.y === ROOF_Y)]
  for (const s of SALURAN) for (let i = 1; i < s.length; i++) for (let t = 0; t <= 1; t += 0.05) { const [x, z] = fromFahd(s[i - 1][0] + (s[i][0] - s[i - 1][0]) * t, s[i - 1][1] + (s[i][1] - s[i - 1][1]) * t); for (const b of S) expect(solidGap(b, x, z), `saluran ${s[i]}`).toBeGreaterThan(0.3) }
})
test('benda padat atap memuat lubang dan blok, dan jalur jalan kaki tidak menembusnya', () => {
  const S = roofSolids(), benda = [...lubangAtap(), ...semuaBlok()]
  for (const k of benda) expect(S.some((s) => s.x === k.x && s.z === k.z)).toBe(true)
  for (const [a, b] of jalur) for (let t = 0; t <= 1; t += 0.02) for (const k of benda) expect(solidGap({ ...k, h: 1 }, a.pos[0] + (b.pos[0] - a.pos[0]) * t, a.pos[1] + (b.pos[1] - a.pos[1]) * t), `${a.id}-${b.id}`).toBeGreaterThan(1)
})
test('karpet saf melingkari Ka\'bah, di dalam hamparannya, dan menyisakan jalur serta benda', () => {
  const K = karpetAtap(), S = roofSolids()
  expect(K.length).toBeGreaterThan(200); expect(K.reduce((s, k) => s + (k.t1 - k.t0) * k.r, 0)).toBeGreaterThan(5000)
  for (const { r, t0, t1 } of K) for (const t of [t0, (t0 + t1) / 2, t1]) {
    const x = Math.cos(t) * r, z = Math.sin(t) * r, [a, b] = toFahd(x, z)
    expect(inPoly(x, z, MAIN_OUTER) && !inPoly(x, z, RING_OUTER)).toBe(true)
    if (b < 134 && Math.abs(a) < 100) expect(HAMPARAN.some(([a0, a1, b0, b1]) => a >= a0 && a <= a1 && b >= b0 && b <= b1)).toBe(true)
    for (const s of S) expect(solidGap(s, x, z)).toBeGreaterThan(0.5)
    for (const [p, q] of jalur) expect(distSeg(x, z, p.pos as Pt, q.pos as Pt)).toBeGreaterThan(KARPET.jalur - 0.5)
  }
  const jari = [...new Set(K.map((k) => k.r))].sort((p, q) => p - q); for (let i = 1; i < jari.length; i++) expect(jari[i] - jari[i - 1]).toBeGreaterThanOrEqual(KARPET.saf - 1e-6)
})
test('ringan, berdiri di lantai atap, dan karpet menghadap ke atas', () => {
  const b = bendaAtap(lubangAtap(), semuaBlok()), k = karpetGeo(karpetAtap())
  expect((b.attributes.position.count + k.attributes.position.count) / 3).toBeLessThan(6500)
  b.computeBoundingBox(); expect(b.boundingBox!.min.y).toBeGreaterThanOrEqual(ROOF_Y - 1e-3); expect(LUBANG.h).toBeGreaterThan(1)
  for (let i = 0; i < k.attributes.normal.count; i++) if (k.attributes.normal.getY(i) < 0.99) throw new Error('karpet terbalik')
})
