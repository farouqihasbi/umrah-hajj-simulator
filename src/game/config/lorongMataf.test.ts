import { expect, test } from 'bun:test'
import { HARAM_NAV } from '../data/haramNav'
import { blockedAt } from '../data/haramObstacles'
import { pagarLorong, rails } from '../data/haramVertikal'
import { KELOMPOK_LORONG, lorongDatar, lorongKelompok } from '../render/haram/lorongMatafGeo'
import { DINDING } from './dindingMataf'
import { HH, MATAF_POLY, RING_ROOF, distPoly, distSeg, hallCells, inPoly, ringPiers } from './haram'
import { DOWN, holeOf, incline, rect } from './haramStairs'
import { LORONG_MATAF as L, diPetak, garisHitam, lantaiLorong, petakLangit, pilarDalam, pilarLorong } from './lorongMataf'

const PILAR = [...pilarLorong(), ...pilarDalam()], sudut = (p: { x: number; z: number; ry: number; hw: number; hd: number }) => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => diPetak(p, a * p.hw, b * p.hd))
const luas = (p: readonly (readonly [number, number])[]) => Math.abs(p.reduce((t, a, i) => { const b = p[(i + 1) % p.length]; return t + a[0] * b[1] - b[0] * a[1] }, 0)) / 2

test('lorong di bawah teras bebas dari tiang kecil, dan pilar lebarnya berdiri di bawah kaki lengkung lantai atas', () => {
  expect(hallCells().filter((c) => inPoly(...c.p, RING_ROOF))).toHaveLength(0)
  expect(pilarLorong().length).toBeGreaterThan(20)
  for (const p of pilarLorong()) expect(Math.min(...ringPiers().map(([x, z]) => Math.hypot(x - p.x, z - p.z)))).toBeLessThan(1e-6)
  for (const p of PILAR) { expect(blockedAt(p.x, 0, p.z)).not.toBeNull(); for (const i of DOWN) for (const q of sudut(p)) expect(inPoly(...q, holeOf(i))).toBe(false); for (const [x, z] of sudut(p)) expect(inPoly(x, z, rect(incline('tangga'), 0, 1))).toBe(false) }
  // pilar dinding menempel di belakang dinding, tidak menembus ke Mataf
  for (const p of pilarDalam()) for (const [x, z] of sudut(p)) expect(inPoly(x, z, MATAF_POLY) && distPoly(x, z, MATAF_POLY) > DINDING.tebal).toBe(false)
})
test('rute jalan kaki lantai dasar lewat di celah antarpilar', () => {
  const N = new Map(HARAM_NAV.nodes.map((n) => [n.id, n]))
  for (const e of HARAM_NAV.edges) { const a = N.get(e.a)!, b = N.get(e.b)!; if (a.floor || b.floor) continue; for (const p of PILAR) expect(distSeg(p.x, p.z, a.pos, b.pos), `${e.a} → ${e.b}`).toBeGreaterThan(p.hw + 0.7) }
})
test('petak langit-langit: di dalam lorong, tidak saling menutup, tidak memotong tangga teras, dan tetap di bawah pelat', () => {
  const P = petakLangit(), tangga = rect(incline('tangga'), 0.6, 1)
  expect(P.length).toBeGreaterThan(22)
  for (const p of P) {
    for (const [x, z] of sudut(p)) { expect(inPoly(x, z, RING_ROOF)).toBe(true); expect(distPoly(x, z, MATAF_POLY)).toBeGreaterThan(1.2); expect(inPoly(x, z, tangga)).toBe(false) }
    for (const q of P) if (q !== p) for (const [x, z] of sudut(q)) { const dx = x - p.x, dz = z - p.z, u = dx * Math.cos(p.ry) - dz * Math.sin(p.ry), v = dx * Math.sin(p.ry) + dz * Math.cos(p.ry); expect(Math.abs(u) < p.hw && Math.abs(v) < p.hd).toBe(false) }
    for (const [x, z] of tangga) { const dx = x - p.x, dz = z - p.z; expect(Math.abs(dx * Math.cos(p.ry) - dz * Math.sin(p.ry)) < p.hw && Math.abs(dx * Math.sin(p.ry) + dz * Math.cos(p.ry)) < p.hd).toBe(false) }
  }
  // jendela dinding Mataf tidak tertutup langit-langit
  expect(L.bawah).toBeGreaterThan(Math.max(...DINDING.jendela.at.map((j) => j[2])))
})
test('lantai marmer dan garis hitamnya tidak menutup lubang tangga', () => {
  const l = lantaiLorong(), wells = DOWN.map(holeOf).filter((h) => h.some((p) => inPoly(...p, RING_ROOF)))
  expect(wells).toHaveLength(5)
  for (const h of wells) expect(inPoly((h[0][0] + h[1][0] + h[2][0] + h[3][0]) / 4, (h[0][1] + h[1][1] + h[2][1] + h[3][1]) / 4, l)).toBe(false)
  expect(luas(l)).toBeGreaterThan(0.9 * luas(RING_ROOF)); expect(luas(l)).toBeLessThan(luas(RING_ROOF))
  for (const d of L.garis.d) for (const g of garisHitam(d)) for (const [x, z] of g) { expect(inPoly(x, z, RING_ROOF)).toBe(true); expect(wells.some((h) => inPoly(x, z, h))).toBe(false); expect(distPoly(x, z, MATAF_POLY)).toBeGreaterThan(1) }
})
test('bentuknya ringan, tidak menembus pelat, dan pagarnya menggantikan pagar kuningan', () => {
  let n = 0
  const cek = (g: { getAttribute: (k: string) => { count: number; getY: (i: number) => number }; index: { count: number } | null }) => { const p = g.getAttribute('position'); n += (g.index?.count ?? p.count) / 3; for (let i = 0; i < p.count; i++) { expect(Number.isFinite(p.getY(i))).toBe(true); expect(p.getY(i)).toBeLessThanOrEqual(HH.ceil + 1e-6) } }
  for (const k of KELOMPOK_LORONG) for (const g of Object.values(lorongKelompok(k))) cek(g as never)
  for (const g of Object.values(lorongDatar())) cek(g as never)
  expect(n).toBeLessThan(25000)
  expect(pagarLorong()).toHaveLength(15)
  for (const [a, b] of pagarLorong()) expect(rails().some((r) => r.a[0] === a[0] && r.a[1] === a[1] && r.b[0] === b[0] && r.b[1] === b[1])).toBe(false)
})
