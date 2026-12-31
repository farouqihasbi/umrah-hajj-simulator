import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { MENARA as MENARA_HARAM } from '../config/menaraHaram'
import { qz } from '../config/quba'
import { GERBANG_SISI, GERBANG_UTARA, LUAR, MENARA } from '../config/qubaLuar'
import { ATAS } from '../data/haramInterior'
import { KONSOL, konsolMods } from './haram/fasadModules'
import { lengkungTiga } from './madinah/qubaLuarGeo'
import { qubaMods } from './madinah/qubaModules'

const akar = join(import.meta.dir, '../../..'), baca = (n: string) => JSON.parse(readFileSync(join(akar, `tools/rhino/out/ukir_${n}.json`), 'utf8'))
type Petak = { n: string; us: number[]; vs: number[]; p: number[] }
const qzBalik = (z: number) => qz(0) - z
const segitiga = (l: Petak[]) => l.reduce((s, q) => s + (q.us.length - 1) * (q.vs.length - 1) * 2, 0)
const titik = (l: Petak[]) => l.flatMap((q) => Array.from({ length: q.p.length / 3 }, (_, i) => [q.p[3 * i] / 1e4, q.p[3 * i + 1] / 1e4, q.p[3 * i + 2] / 1e4]))

test('relung gerbang Quba memakai lengkung tiga yang sama dengan bingkainya, dan muat di tebal dinding luar', () => {
  const u = baca('gerbang').ukuran, G = LUAR.gerbang, L = lengkungTiga()
  expect([u.half, u.awal]).toEqual([G.half, LUAR.batu]); expect(Math.max(...L.map((p) => p[1]))).toBeCloseTo(u.c2 + u.r2, 1); expect(u.muka).toBeLessThan(G.tampil)
  const T = titik(baca('gerbang').lod[0]); expect(Math.min(...T.map((p) => p[2]))).toBeGreaterThan(-G.dalam - 0.03); expect(Math.max(...T.map((p) => p[2]))).toBeLessThan(G.tampil)
  // tidak ada titik di luar bingkai batunya
  for (const [x, y] of T) { expect(y).toBeGreaterThanOrEqual(LUAR.batu - 1e-3); expect(x).toBeLessThanOrEqual(G.half + 0.02); if (y > 7.45) expect(Math.hypot(x, y - u.c2)).toBeLessThan(u.r2 + 0.02) }
  for (let i = 1; i < u.tingkat.length; i++) { expect(u.tingkat[i]).toBeGreaterThan(u.tingkat[i - 1]); expect(u.lebar[i]).toBeLessThan(u.lebar[i - 1]); expect(u.alas[i]).toBeLessThan(u.alas[i - 1]) }
})

test('tiap gerbang lengkung tiga dan tiap balkon menara Quba mendapat ukirannya', () => {
  const m = qubaMods(); expect(m.qb_gerbang).toHaveLength(2 * GERBANG_SISI.length + GERBANG_UTARA.length); expect(m.qb_balkon).toHaveLength(MENARA.length * LUAR.menara.balkon.length)
  // relungnya menghadap ke luar bangunan
  for (const g of m.qb_gerbang) { const r = g.ry ?? 0; expect((g.p[0] - 640) * Math.sin(r) + (3088 - g.p[2]) * -Math.cos(r)).toBeGreaterThan(20) }
})

test('kepala tiang di samping gerbang tidak masuk ke relung pintunya', () => {
  const lebar = JSON.parse(readFileSync(join(akar, 'tools/rhino/out/ukir_kapital.json'), 'utf8')).ukuran.sayap, G = LUAR.gerbang.half
  for (const t of qubaMods().qb_tiang) {
    const [sx, , sz] = (t.s ?? [1, 1, 1]) as number[], x = t.p[0] - 640, d = qzBalik(t.p[2])
    if (Math.abs(x) + lebar * sx > LUAR.x - LUAR.gerbang.dalam) for (const g of GERBANG_SISI) expect(Math.abs(d - g.d) - lebar * sz).toBeGreaterThan(G)
    if (d + lebar * sz > LUAR.utara - LUAR.gerbang.dalam) for (const g of GERBANG_UTARA) expect(Math.abs(x - g) - lebar * sx).toBeGreaterThan(G)
  }
})

test('konsol menara Masjidil Haram memakai angka balkon yang sama dengan skrip modelnya', () => {
  const py = readFileSync(join(akar, 'tools/blender/build_fasad_haram.py'), 'utf8'); expect(konsolMods()).toHaveLength(MENARA_HARAM.reduce((n, m) => n + (m.h > 100 ? 3 : 2), 0))
  for (const l of Object.values(KONSOL)) for (const [y, h, a] of l) expect(py).toContain(`(${y.toFixed(1)}, ${a}, ${h}, `)
})

test('pendentif kubah sayap Raja Fahd: dari sudut persegi menuju tambur, bertambah satu sel tiap tingkat, dan tidak keluar dari bukaannya', () => {
  const { ukuran: u, lod } = baca('pendentif'), P = JSON.parse(readFileSync(join(akar, 'tools/rhino/interior.json'), 'utf8')).modul.kubah
  expect(2 * u.w).toBe(P.bentang); expect(u.r).toBeCloseTo(P.bentang / 2 - P.sayap, 6); expect(u.tinggi).toBeCloseTo(P.dalam + u.naik, 6); expect(P.puncak + u.naik).toBeCloseTo(ATAS.domeTop, 6)
  expect((lod[0] as Petak[]).filter((q) => q.n === 'atap sel')).toHaveLength(u.tingkat * (u.tingkat + 1))
  for (const [x, y, z] of titik(lod[0])) { expect(Math.max(x, z)).toBeLessThanOrEqual(u.w + 0.02); expect(Math.hypot(x, z)).toBeGreaterThan(u.r - 0.01); expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(u.tinggi + 1e-3) }
})

test('ukiran makin ringan di kejauhan', () => {
  for (const n of ['gerbang', 'balkon', 'pendentif']) { const t = (baca(n).lod as Petak[][]).map(segitiga); expect(t[1], n).toBeLessThan(t[0]); expect(t[2], n).toBeLessThan(t[1]); expect(t[3], n).toBeGreaterThan(t[0]); expect(t[0], n).toBeLessThan(3000) }
})
