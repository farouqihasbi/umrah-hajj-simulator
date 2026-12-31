import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { QUBA_PIER } from '../../config/madinah'
import { QD } from './qubaDalamGeo'

const akar = join(import.meta.dir, '../../../..'), baca = (n: string) => JSON.parse(readFileSync(join(akar, `tools/rhino/out/ukir_${n}.json`), 'utf8'))
type Petak = { n: string; us: number[]; vs: number[]; p: number[] }
const segitiga = (l: Petak[]) => l.reduce((s, q) => s + (q.us.length - 1) * (q.vs.length - 1) * 2, 0)

test('ukiran NURBS memakai ukuran yang sama dengan dinding kiblat, tiang, dan mimbar di permainan', () => {
  const r = baca('relung').ukuran, k = baca('kapital').ukuran, m = baca('mimbar').ukuran, P = JSON.parse(readFileSync(join(akar, 'tools/rhino/interior.json'), 'utf8')).modul.qb_tiang
  expect([r.r, r.awal, r.puncak]).toEqual([QD.relung, QD.awal, QD.puncak]); expect([k.kaki, k.awal, k.sayap]).toEqual([QUBA_PIER, P.awal, P.sayap])
  expect(m.half).toBeCloseTo(QD.mimbar.half - 0.03, 6); expect(m.depan).toBeCloseTo(QD.mimbar.panjang - 0.04, 6); expect(m.belakang).toBeCloseTo(QD.mimbar.panjang - 0.55, 6)
})

test('tingkat muqarnas naik dan maju tanpa keluar dari lengkung mulut relung, dan tangkainya di atas kepala orang', () => {
  const { r, awal, puncak, tingkat: Y, jari: R, atap } = baca('relung').ukuran, h = puncak - awal, c = (h * h - r * r) / (2 * r)
  for (let i = 1; i < Y.length; i++) { expect(Y[i]).toBeGreaterThan(Y[i - 1]); expect(R[i]).toBeLessThan(R[i - 1]); expect(R[i]).toBeLessThan(Math.sqrt((r + c) ** 2 - Math.max(0, Y[i] - awal) ** 2) - c) }
  expect(atap).toBeLessThan(puncak)
  const y = (baca('relung').lod[0] as Petak[]).filter((q) => q.n === 'kuncup').flatMap((q) => q.p.filter((_, i) => i % 3 === 1)); expect(Math.min(...y) / 1e4).toBeGreaterThan(2.5)
})

test('tiap ukiran makin ringan di kejauhan, dan modul lama yang sudah diganti tidak ikut diunduh', () => {
  for (const n of ['relung', 'kapital', 'mimbar']) { const t = (baca(n).lod as Petak[][]).map(segitiga); expect(t[1], n).toBeLessThan(t[0]); expect(t[2], n).toBeLessThan(t[1]); expect(t[3], n).toBeGreaterThan(t[0]); expect(t[0], n).toBeLessThan(4000) }
  const b = readFileSync(join(akar, 'public/assets/buildings/quba.glb')), isi = b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')
  for (const n of ['qb_mihrab', 'qb_mimbar', 'qb_lampu', 'qb_tenda', 'qb_papan', 'qb_medali']) expect(isi.includes(`"${n}_lod0"`), n).toBe(false)
})
