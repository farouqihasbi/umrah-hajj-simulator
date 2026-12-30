import { expect, test } from 'bun:test'
import { AP, AP_GUIDE, BUS } from '../config/airport'
import { diJejak, jejak, putar, takTerlihat, JAUH } from '../logic/bandara'
import { ARRIVAL_STEPS } from './arrival'
import { diBenda, jarakJalan, JALAN_PEMAIN, JALUR, jumlahDiam, jumlahJalan, LEGA, pejalan, penumpangBus, penumpangDiam } from './bandaraJamaah'

const semua = penumpangDiam()

test('aula kedatangan ramai di semua bagian, juga saat jumlahnya sedikit', () => {
  expect(semua.length).toBeGreaterThan(90)
  for (const n of [24, 45, semua.length]) expect(new Set(penumpangDiam(n).map((p) => p.kelompok)).size).toBe(7)
})
test('jalan pemain mencakup semua tujuan misi di bandara, dan tidak ada orang diam yang menghalanginya', () => {
  for (const kota of ['jed', 'med'] as const) for (const s of ARRIVAL_STEPS[kota]) if (s.zone === kota) for (const [x, z] of s.route) expect(jarakJalan(x, z)).toBeLessThan(0.01)
  for (const p of semua) expect(jarakJalan(p.x, p.z)).toBeGreaterThanOrEqual(LEGA)
  for (const p of semua) if (p.koper) expect(jarakJalan(p.koper.x, p.koper.z)).toBeGreaterThanOrEqual(0.9)
  expect(JALAN_PEMAIN.length).toBeGreaterThan(0)
})
test('tidak ada yang berdiri di dalam benda atau bertumpuk, dan titik bicara dengan pembimbing lega', () => {
  semua.forEach((p, i) => {
    expect(diBenda(p.x, p.z)).toBe(false)
    expect(Math.hypot(p.x - AP_GUIDE[0], p.z - AP_GUIDE[1])).toBeGreaterThan(1.5)
    for (const q of semua.slice(i + 1)) expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeGreaterThanOrEqual(0.6)
  })
})
test('jalur orang berjalan tidak menembus benda atau orang diam, dan pemberhentiannya tidak bertumpuk', () => {
  const at = { x: 0, z: 0, ry: 0 }, henti: [number, number][] = []
  JALUR.forEach((jl, k) => {
    const j = jejak(jl.titik)
    for (let s = 0; s <= j.panjang; s += 0.25) {
      diJejak(j, s, at)
      expect(`${k} ${diBenda(at.x, at.z, 0.15)}`).toBe(`${k} false`)
      for (const p of semua) if (Math.hypot(p.x - at.x, p.z - at.z) < 0.4) throw new Error(`jalur ${k} menembus ${p.kelompok} di ${at.x.toFixed(1)},${at.z.toFixed(1)}`)
    }
  })
  for (const p of pejalan(27)) { const j = jejak(JALUR[p.jalur].titik); diJejak(j, j.panjang - p.sisa, at); henti.push([at.x, at.z]) }
  henti.forEach(([x, z], i) => { for (const [a, b] of henti.slice(i + 1)) expect(Math.hypot(a - x, b - z)).toBeGreaterThan(0.6); if (Math.abs(x) < AP.hx - 5) expect(jarakJalan(x, z)).toBeGreaterThan(0.7) })
})
test('orang berjalan hanya kembali ke awal jalur saat tidak terlihat', () => {
  expect(takTerlihat(0, 10, 0, 0, 0, 1)).toBe(false)
  expect(takTerlihat(9, 7, 0, 0, 0, 1)).toBe(false)
  expect(takTerlihat(0, -10, 0, 0, 0, 1)).toBe(true)
  expect(takTerlihat(0, -1, 0, 0, 0, 1)).toBe(false)
  expect(takTerlihat(0, JAUH + 1, 0, 0, 0, 1)).toBe(true)
  expect(takTerlihat(0, -10, 0, 0, 0, 0.1)).toBe(false)
  expect(putar(3, -3, 1)).toBeCloseTo(3 + (2 * Math.PI - 6))
})
test('bus hampir penuh; kursi pemain kosong dan sebangku selalu sesama jenis kelamin', () => {
  const o = penumpangBus()
  expect(o.length).toBeGreaterThanOrEqual(22)
  for (const p of o) {
    expect(Math.abs(p.x)).toBeLessThan(BUS.hx); expect(Math.abs(p.x)).toBeGreaterThan(0.45)
    expect(p.z === BUS.seat[1] && p.x > 0).toBe(false)
    for (const q of o) if (q.z === p.z && Math.sign(q.x) === Math.sign(p.x)) expect(q.wanita).toBe(p.wanita)
  }
})
test('di HP pun aulanya ramai, dan kerumunan nol berarti kosong', () => {
  expect(jumlahDiam(48) + jumlahJalan(48)).toBeGreaterThan(80)
  expect(jumlahDiam(0) + jumlahJalan(0)).toBe(0)
  expect(jumlahJalan(1000)).toBe(27)
})
