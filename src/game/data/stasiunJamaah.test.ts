import { expect, test } from 'bun:test'
import { ST_SOLIDS, segmentHit, TRAIN } from '../config/rail'
import { diJejak, jejak } from '../logic/bandara'
import { jarakJalan, jumlahDiam, LEGA, pejalan } from './bandaraJamaah'
import { stationExit, RAIL_STEPS } from './rail'
import { batasStasiun, diBendaStasiun, JALAN_STASIUN, JALUR_STASIUN, penumpangKereta, penumpangStasiun } from './stasiunJamaah'

const semua = penumpangStasiun()

test('stasiun ramai di semua bagian, juga dengan jumlah orang untuk HP', () => {
  expect(semua.length).toBeGreaterThan(80)
  for (const n of [jumlahDiam(27), jumlahDiam(48), semua.length]) expect(new Set(penumpangStasiun(n).map((p) => p.kelompok)).size).toBe(7)
})
test('jalan pemain mencakup semua tujuan misi, bebas dari benda, dan tidak dihalangi orang atau koper', () => {
  for (const s of RAIL_STEPS) if (s.zone !== 'kereta') for (const [x, z] of s.route) expect(jarakJalan(x, z, JALAN_STASIUN)).toBeLessThan(0.01)
  expect(jarakJalan(...stationExit.pos, JALAN_STASIUN)).toBeLessThan(0.01)
  for (const j of JALAN_STASIUN) for (let i = 1; i < j.length; i++) expect(segmentHit(j[i - 1], j[i], ST_SOLIDS)).toBeNull()
  for (const p of semua) {
    expect(jarakJalan(p.x, p.z, JALAN_STASIUN)).toBeGreaterThanOrEqual(LEGA)
    if (p.koper) expect(jarakJalan(p.koper.x, p.koper.z, JALAN_STASIUN)).toBeGreaterThanOrEqual(0.9)
  }
})
test('tidak ada yang di dalam benda, di luar stasiun, atau bertumpuk', () => {
  semua.forEach((p, i) => {
    if (!p.duduk) expect(diBendaStasiun(p.x, p.z)).toBe(false)
    expect(batasStasiun(p.x, p.z)).toBe(true)
    for (const q of semua.slice(i + 1)) expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeGreaterThanOrEqual(0.6)
  })
})
test('jalur orang berjalan tidak menembus benda atau orang diam, dan pemberhentiannya tidak bertumpuk', () => {
  const at = { x: 0, z: 0, ry: 0 }, henti: [number, number][] = [], salah: string[] = []
  JALUR_STASIUN.forEach((jl, k) => {
    const j = jejak(jl.titik)
    for (let s = 0; s <= j.panjang; s += 0.25) {
      diJejak(j, s, at)
      if (diBendaStasiun(at.x, at.z, 0.15)) salah.push(`jalur ${k} menembus benda di ${at.x.toFixed(1)},${at.z.toFixed(1)}`)
      for (const p of semua) if (Math.hypot(p.x - at.x, p.z - at.z) < 0.4) salah.push(`jalur ${k} menembus ${p.kelompok} di ${at.x.toFixed(1)},${at.z.toFixed(1)}`)
    }
  })
  expect(salah).toEqual([])
  for (const p of pejalan(27, JALUR_STASIUN)) { const j = jejak(JALUR_STASIUN[p.jalur].titik); diJejak(j, j.panjang - p.sisa, at); henti.push([at.x, at.z]) }
  henti.forEach(([x, z], i) => { expect(jarakJalan(x, z, JALAN_STASIUN)).toBeGreaterThan(0.7); for (const [a, b] of henti.slice(i + 1)) expect(Math.hypot(a - x, b - z)).toBeGreaterThan(0.6) })
})
test('gerbong terisi; bangku pemain kosong dan sebangku selalu sesama jenis kelamin', () => {
  const o = penumpangKereta()
  expect(o.length).toBeGreaterThanOrEqual(35)
  for (const p of o) {
    expect(Math.abs(p.x)).toBeLessThan(TRAIN.hx - 0.15); expect(Math.abs(p.x)).toBeGreaterThan(0.5)
    expect(p.z === TRAIN.seat[1] && p.x > 0).toBe(false)
    for (const q of o) if (q.z === p.z && Math.sign(q.x) === Math.sign(p.x)) expect(q.wanita).toBe(p.wanita)
  }
})
