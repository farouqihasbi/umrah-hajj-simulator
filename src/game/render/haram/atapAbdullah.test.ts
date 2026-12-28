import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { distPoly, inPoly, type Pt } from '../../config/haram'
import { MENARA } from '../../config/menaraHaram'
import { KA_TOP } from '../../config/perluasan'
import { COURT, COURTS, KA_DOME } from '../../config/perluasanDasar'
import { AA, ATAP_ABDULLAH_MODULES, atapAbdullah, tapakAtap, type AtapAbdullahModName } from './atapAbdullah'

const dir = join(import.meta.dir, '../../../..'), buf = readFileSync(join(dir, 'public/assets/buildings/atap_abdullah.glb')), gltf = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'))
type Prim = { indices: number; attributes: Record<string, number> }
const prims = (n: string): Prim[] => gltf.meshes[gltf.nodes.find((q: { name: string }) => q.name === n).mesh].primitives
const tris = (n: string) => prims(n).reduce((s, p) => s + gltf.accessors[p.indices].count / 3, 0)
const box = (n: string) => { const a = prims(n).map((p) => gltf.accessors[p.attributes.POSITION]); return { min: [0, 1, 2].map((i) => Math.min(...a.map((x) => x.min[i]))), max: [0, 1, 2].map((i) => Math.max(...a.map((x) => x.max[i]))) } }
const NAMA = Object.keys(ATAP_ABDULLAH_MODULES) as AtapAbdullahModName[]
/** dua segi empat cembung bertumpuk? (sumbu pemisah) */
const bertumpuk = (p: Pt[], q: Pt[]) => ![p, q].some((h) => h.some((a, i) => { const b = h[(i + 1) % h.length], n: Pt = [b[1] - a[1], a[0] - b[0]], pr = (s: Pt[]) => s.map(([x, z]) => x * n[0] + z * n[1]), u = pr(p), v = pr(q); return Math.max(...u) <= Math.min(...v) || Math.max(...v) <= Math.min(...u) }))

test('model atap Raja Abdullah: tiga tingkat detail yang ringan, muat di bola pembungkusnya, berdiri di permukaan atap, satu bahan, di bawah 300 KB', () => {
  for (const n of NAMA) {
    const t = [0, 1, 2].map((l) => tris(`${n}_lod${l}`)), m = ATAP_ABDULLAH_MODULES[n], b = box(`${n}_lod0`)
    expect(t[0], n).toBeLessThanOrEqual(1900); expect(t[1], n).toBeLessThanOrEqual(Math.min(t[0], 850)); expect(t[2], n).toBeLessThanOrEqual(Math.min(t[1], 100)); expect(b.min[1], n).toBeCloseTo(0, 2)
    expect(Math.hypot(Math.max(-b.min[0], b.max[0]), Math.max(b.max[1] - m.cy, m.cy), Math.max(-b.min[2], b.max[2])), n).toBeLessThanOrEqual(m.r + 1)
  }
  expect(gltf.materials).toHaveLength(1); expect(buf.length).toBeLessThan(300 * 1024)
  // ukuran di penataan sama dengan modelnya
  for (const [n, x, z] of [['aa_bingkai', AA.bingkai.u, AA.bingkai.v], ['aa_lorong', 0, AA.lorong.len / 2], ['aa_serambi', AA.serambi.x, AA.serambi.z2], ['aa_kubah', KA_DOME.R, KA_DOME.R]] as const) { const b = box(`${n}_lod1`); if (x) expect(b.max[0], n).toBeCloseTo(x, 1); expect(b.max[2], n).toBeCloseTo(z, 1) }
  expect(AA.kaca.u).toBeGreaterThan(COURT.gu); expect(AA.kaca.v).toBeGreaterThan(COURT.gv)
})
test('semua bangunan berdiri di dalam garis atap 42 m, tidak bertumpuk, dan tidak menabrak menara', () => {
  const t = tapakAtap()
  for (const [n, p] of t) for (const q of p) { expect(inPoly(...q, KA_TOP), n).toBe(true); expect(distPoly(...q, KA_TOP), n).toBeGreaterThan(0.6) }
  t.forEach(([n, p], i) => t.slice(i + 1).forEach(([m, q]) => { if (n.split(' ')[1] !== m.split(' ')[1] || !m.startsWith('ujung')) expect(bertumpuk(p, q), `${n} dan ${m}`).toBe(false) }))
  for (const m of MENARA.filter((k) => k.h > 100)) for (const [n, p] of t) { expect(inPoly(m.x, m.z, p), n).toBe(false); expect(distPoly(m.x, m.z, p), n).toBeGreaterThan(m.w) }
})
test('jumlahnya sesuai sumber: dua belas atap kaca berangka geser, satu kubah utama, empat kubah kecil, empat bangunan panjang yang menerus', () => {
  const g = atapAbdullah(); expect(g.aa_kaca).toHaveLength(COURTS.length); expect(g.aa_bingkai).toHaveLength(COURTS.length); expect(g.aa_kubah).toHaveLength(1); expect(g.aa_kubah_kecil).toHaveLength(4); expect(g.aa_ujung).toHaveLength(4)
  for (const m of g.aa_lorong) expect(Math.abs(m.s![2] - 1)).toBeLessThan(0.06)
})
