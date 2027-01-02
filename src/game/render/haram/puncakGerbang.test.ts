import { expect, test } from 'bun:test'
import type * as THREE from 'three'
import { HH, MAIN_OUTER, RING_OUTER, distPoly, inPoly } from '../../config/haram'
import { gateFrame, gatePoint } from '../../config/haramGates'
import { MENARA } from '../../config/menaraHaram'
import { BALKON, PUNCAK, TINGGI_PUNCAK, badanPuncak, balkonMenara, gerbangPuncak } from '../../config/puncakGerbang'
import { roofSolids, solidGap } from '../../data/haramAtap'
import { FASAD_MODULES, KONSOL } from './fasadModules'
import { PETAK_PG, balkonHias, pagarCincin, puncakGerbang } from './puncakGerbangGeo'

const titik = (g: THREE.BufferGeometry): [number, number, number][] => { const p = g.attributes.position; return Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]) }
const segitiga = (g: THREE.BufferGeometry) => g.attributes.position.count / 3
test('puncak gerbang: ringan, muat di bola pembungkusnya, dan di antara kedua menaranya', () => {
  const t = [0, 1, 2].map((l) => puncakGerbang(l as 0 | 1 | 2)), n = t.map((b) => segitiga(b.padat) + segitiga(b.pagar)), m = FASAD_MODULES.pg_puncak
  expect(n[0]).toBeLessThan(1200); expect(n[1]).toBeLessThan(n[0]); expect(n[2]).toBeLessThan(110)
  for (const b of t) for (const [x, y, z] of [...titik(b.padat), ...titik(b.pagar)]) { expect(Math.hypot(x, y - m.cy, z)).toBeLessThan(m.r + 1); expect(y).toBeGreaterThanOrEqual(HH.main - 1e-6) }
  for (const g of gerbangPuncak()) { const f = gateFrame(g), dekat = MENARA.filter((q) => Math.hypot(q.x - f.x, q.z - f.z) < 25); expect(dekat).toHaveLength(2); for (const q of dekat) { const lx = (q.x - f.x) * Math.cos(f.ry) - (q.z - f.z) * Math.sin(f.ry); expect(Math.abs(lx) - q.w).toBeGreaterThan(PUNCAK.half - 0.5) } }
})
test('badan gerbang di atap padat bagi pemain, dan berdiri di atas atap', () => {
  const S = roofSolids(); expect(badanPuncak()).toHaveLength(4)
  for (const g of gerbangPuncak()) { const [x, z] = gatePoint(gateFrame(g), 0, -6); expect(inPoly(x, z, MAIN_OUTER)).toBe(true); expect(Math.min(...S.filter((s) => s.h === TINGGI_PUNCAK).map((s) => solidGap(s, x, z)))).toBeLessThan(0) }
})
test('hiasan balkon pas di balkon tiap menara, ringan, dan muat di bola pembungkusnya', () => {
  const t = [0, 1, 2].map((l) => balkonHias(l as 0 | 1 | 2)), m = FASAD_MODULES.mn_balkon; expect(segitiga(t[0])).toBeLessThan(230); expect(segitiga(t[1])).toBeLessThan(segitiga(t[0])); expect(segitiga(t[2])).toBeLessThan(60)
  for (const g of t) for (const [x, y, z] of titik(g)) expect(Math.hypot(x, y - m.cy, z)).toBeLessThan(m.r)
  expect(balkonMenara()).toHaveLength(MENARA.reduce((n, q) => n + (q.h > 100 ? 3 : 2), 0))
  // lantai balkon = puncak konsolnya, dan apotema pagarnya sama
  for (const k of [89, 137] as const) BALKON[k].forEach(([y, , a], i) => { const [y0, h, r] = KONSOL[k][i]; expect(y0 + h).toBeCloseTo(y, 5); expect(a).toBe(r) })
})
test('pagar biru mengikuti tepi atap di atas Mataf, setinggi dada', () => {
  const p = pagarCincin(), t = [...titik(p.padat), ...titik(p.pagar)]; for (const [x, y, z] of t) { expect(distPoly(x, z, RING_OUTER)).toBeLessThan(0.2); expect(y - HH.main).toBeLessThan(1.6) }
  expect(Math.max(...t.map((v) => v[1])) - HH.main).toBeGreaterThan(1.2); expect(segitiga(p.padat) + segitiga(p.pagar)).toBeLessThan(400)
})
test('petak gambar tidak bertumpuk', () => { const P = Object.values(PETAK_PG); P.forEach(([x, y, w, h], i) => { expect(x + w).toBeLessThanOrEqual(1024); expect(y + h).toBeLessThanOrEqual(1024); for (const [a, b, c, d] of P.slice(i + 1)) expect(x < a + c && a < x + w && y < b + d && b < y + h).toBe(false) }) })
