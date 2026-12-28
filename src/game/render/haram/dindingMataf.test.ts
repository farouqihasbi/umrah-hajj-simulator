import { expect, test } from 'bun:test'
import { DASAR_DINDING, DINDING, SISI_MATAF, arcadeColumns, pilarMataf, titikSisi } from '../../config/dindingMataf'
import { HH, MATAF_POLY, PORTICO, distPoly, inPoly, type Pt } from '../../config/haram'
import { HARAM_NAV } from '../../data/haramNav'
import { blockedAt } from '../../data/haramObstacles'
import { KELOMPOK_DINDING, dindingMataf, lengkungLancip } from './dindingMatafGeo'

const badan = KELOMPOK_DINDING.map(dindingMataf)

test('satu lengkung besar per ±15 m, melewati dua lantai: dari lantai Mataf sampai teras', () => {
  const lebar = SISI_MATAF.flatMap((k) => k.batas.slice(1).map((s, i) => s - k.batas[i]))
  expect(lebar.length).toBeGreaterThan(30); expect(lebar.reduce((t, v) => t + v, 0) / lebar.length).toBeGreaterThan(13)
  expect(Math.min(...lebar)).toBeGreaterThan(9.5); expect(Math.max(...lebar)).toBeLessThan(18.5)
  expect(DASAR_DINDING).toBe(-4.9); expect(DINDING.atas).toBe(HH.ring)
  // puncak lengkung di atas atap serambi Utsmani, jadi terlihat dari pelataran
  expect(DINDING.puncak).toBeGreaterThan(DASAR_DINDING + PORTICO.slab + 4)
})
test('arah ke Mataf benar di semua sisi, dan tiap titik sudut mempunyai pilar', () => {
  for (const k of SISI_MATAF) { expect(inPoly(...titikSisi(k, k.L / 2, 1), MATAF_POLY)).toBe(true); expect(inPoly(...titikSisi(k, k.L / 2, -1), MATAF_POLY)).toBe(false) }
  const kolom = arcadeColumns(); for (const p of MATAF_POLY) expect(kolom.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.01)).toBe(true)
})
test('dua sisi yang bertemu di sudut menyambung tanpa celah, kecuali di dua sudut lancip (belok lebih dari 100°) yang saling menembus', () => {
  SISI_MATAF.forEach((k, i) => {
    const l = SISI_MATAF[(i + 1) % SISI_MATAF.length], jarak = Math.hypot(...([0, 1].map((j) => titikSisi(k, k.L - DINDING.talang.luar * k.serong[1], DINDING.talang.luar)[j] - titikSisi(l, DINDING.talang.luar * l.serong[0], DINDING.talang.luar)[j]) as Pt))
    if (k.serong[1] < 1.2) expect(jarak, `sudut ${i + 1}`).toBeLessThan(0.01)
  })
  expect(SISI_MATAF.filter((k) => k.serong[1] >= 1.2).length).toBe(2)
})
test('semua jalan di lantai Mataf lewat di tengah bukaan, sedikitnya 2 m dari muka pilar', () => {
  const at = new Map(HARAM_NAV.nodes.map((n) => [n.id, n])); let lewat = 0
  for (const e of HARAM_NAV.edges) {
    const a = at.get(e.a)!.pos, b = at.get(e.b)!.pos
    for (const [i, k] of SISI_MATAF.entries()) {
      const d = (p: readonly number[]) => (p[0] - k.a[0]) * k.n[0] + (p[1] - k.a[1]) * k.n[1], s = (p: readonly number[]) => (p[0] - k.a[0]) * k.u[0] + (p[1] - k.a[1]) * k.u[1], da = d(a), db = d(b)
      if (da * db >= 0) continue
      const t = s(a) + ((s(b) - s(a)) * da) / (da - db)
      if (t < 0 || t > k.L) continue
      lewat++; for (const q of k.batas) expect(Math.abs(q - t) - DINDING.pilar, `${e.a}-${e.b} sisi ${i}`).toBeGreaterThan(2)
    }
  }
  expect(lewat).toBeGreaterThan(8)
})
test('pilarnya padat di kedua lantai, dan gambarnya tidak keluar dari tapak tabrakannya setinggi badan orang', () => {
  for (const p of pilarMataf()) for (const y of [DASAR_DINDING, 0]) expect(blockedAt(p.x, y, p.z)).not.toBeNull()
  const kotak = pilarMataf(), pos = badan.flatMap((g) => { const a = g.attributes.position; return Array.from({ length: a.count }, (_, i) => [a.getX(i), a.getY(i), a.getZ(i)]) })
  for (const [x, y, z] of pos) {
    if (y > -1.5) continue
    const dekat = kotak.some((p) => { const dx = x - p.x, dz = z - p.z, c = Math.cos(p.ry), s = Math.sin(p.ry); return Math.abs(dx * c - dz * s) < p.hw + 1.1 && Math.abs(dx * s + dz * c) < p.hd + 0.12 })
    expect(dekat, `${x},${y},${z}`).toBe(true)
  }
})
test('bentuknya: tidak lebih tinggi dari teras, menjorok hanya setebal talang, dan ringan', () => {
  let tri = 0
  for (const g of badan) {
    const p = g.attributes.position; tri += p.count / 3
    for (let i = 0; i < p.count; i++) { expect(p.getY(i)).toBeGreaterThanOrEqual(DASAR_DINDING - 0.001); expect(p.getY(i)).toBeLessThanOrEqual(DINDING.atas + 0.03); expect(distPoly(p.getX(i), p.getZ(i), MATAF_POLY)).toBeLessThanOrEqual(DINDING.talang.luar * Math.hypot(1, 1.5)) }
  }
  expect(tri).toBeLessThan(24000)
  const l = lengkungLancip(6, 5.6); expect(l[0][0]).toBeCloseTo(-6); expect(l[0][1]).toBeCloseTo(0); expect(Math.max(...l.map((q) => q[1]))).toBeCloseTo(5.6); expect(l.at(-1)![0]).toBeCloseTo(6)
})
test('muka luar menghadap ke Mataf: bidang tegak di garis muka dinding bernormal ke dalam pelataran', () => {
  const g = dindingMataf([10]), p = g.attributes.position, n = g.attributes.normal, k = SISI_MATAF[10]; let muka = 0
  for (let i = 0; i < p.count; i++) { const d = (p.getX(i) - k.a[0]) * k.n[0] + (p.getZ(i) - k.a[1]) * k.n[1]; if (Math.abs(d - DINDING.tebal) < 0.001 && p.getY(i) > 9.2 && Math.abs(n.getY(i)) < 0.01) { const q = n.getX(i) * k.n[0] + n.getZ(i) * k.n[1]; if (Math.abs(q) > 0.9) { muka++; expect(q).toBeGreaterThan(0.99) } } }
  expect(muka).toBeGreaterThan(50)
})
