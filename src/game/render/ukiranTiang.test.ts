import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { INTERIOR_MODULES } from './haram/interiorModules'

const akar = join(import.meta.dir, '../../..'), baca = (n: string) => JSON.parse(readFileSync(join(akar, n), 'utf8'))
type Petak = { n: string; uv: string; us: number[]; vs: number[]; p: number[] }
const JENIS = { tiang_c: 'kepala', tiang_f: 'kepala5', tiang_a: 'kapital' } as const
const titik = (l: Petak[]) => l.flatMap((q) => Array.from({ length: q.p.length / 3 }, (_, i) => [q.p[3 * i] / 1e4, q.p[3 * i + 1] / 1e4, q.p[3 * i + 2] / 1e4]))
const segitiga = (l: Petak[]) => l.reduce((s, q) => s + (q.us.length - 1) * (q.vs.length - 1) * 2, 0)

for (const [ukir, modul] of Object.entries(JENIS)) {
  const { ukuran: u, lod } = baca(`tools/rhino/out/ukir_${ukir}.json`), P = baca('tools/rhino/interior.json').modul[modul], lama = baca(`tools/rhino/out/interior_${modul}.json`).lod as Petak[][]

  test(`${ukir}: ukirannya bertemu bagian lama ih_${modul} (papan atas dan badan), dan tidak menonjol melewatinya`, () => {
    // papan atas dari interior.py dimulai tepat di ujung deretan lengkung kecil
    const papan = titik(lama[0].filter((q) => q.n === 'papan')).map((p) => p[1]).filter((y) => y > 4.0 && y > u.relung - 0.05)
    expect(Math.min(...papan)).toBeCloseTo(u.relung, 1); expect(Math.max(...papan)).toBeCloseTo(u.ceruk[0], 1)
    const T = titik(lod[0]); expect(Math.max(...T.map((p) => Math.max(p[0], p[2])))).toBeLessThanOrEqual(P.sayap + 0.01)
    // batang bulat di bawahnya tertutup: pangkal kepala tiang sedikit lebih lebar dari batangnya
    expect(u.kaki).toBeGreaterThanOrEqual(P.kaki); expect(u.kaki).toBeLessThan(P.kaki + 0.03)
    for (const [x, y, z] of T) { expect(y).toBeGreaterThanOrEqual(u.bawah - 0.03); expect(y).toBeLessThanOrEqual(u.atas + 1e-3); expect(Math.min(x, z)).toBeGreaterThanOrEqual(-0.001) }
  })

  test(`${ukir}: lima lengkung kecil tiap muka dan ceruk tiga tingkat yang menyempit`, () => {
    // seperempat modul: dua muka, masing-masing setengahnya; leher 2 x 2, lengkung 5, ceruk 3 x 3 setengah sel
    expect((lod[0] as Petak[]).filter((q) => q.n === 'atap sel')).toHaveLength(2 * (4 + 5 + 9))
    for (let i = 1; i < u.jari.length; i++) expect(u.jari[i]).toBeLessThan(u.jari[i - 1])
    for (let i = 1; i < u.ceruk.length; i++) expect(u.ceruk[i]).toBeGreaterThan(u.ceruk[i - 1])
    expect(u.jari[0]).toBeLessThan(u.badan)
  })

  test(`${ukir}: hanya tampil penuh di dekat pemain`, () => {
    const t = (lod as Petak[][]).map(segitiga); expect(t[1] * 20).toBeLessThan(t[0]); expect(t[3]).toBeGreaterThan(t[0])
    expect(INTERIOR_MODULES[`ih_${modul}` as 'ih_kepala'].lod[0]).toBeLessThanOrEqual(5)
  })
}
