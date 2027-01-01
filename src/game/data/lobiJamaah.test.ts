import { describe, expect, test } from 'bun:test'
import { diJejak, jejak } from '../logic/bandara'
import { partyForChapter } from '../logic/group'
import { pathLength } from '../logic/follow'
import { chairPair, marchChair, marchSlot, SPOTS, STAND, standing, walkersOf } from '../logic/npcWorld'
import { ROSTER } from '../logic/group'
import { jarakJalan, LEGA, pejalan } from './bandaraJamaah'
import { H1, HARI1_STEPS } from './hari1'
import { BARIS_MK, diBendaLobi, dekatLobi, jumlahJalanMd, jumlahJalanMk, jumlahTamuMd, jumlahTamuMk, kursiMeja, LOBI_MD, LOBI_MK, MEJA_PEMAIN, PEMIMPIN_MD, PEMIMPIN_MK, tamuMadinah, tamuMakkah, type Lobi } from './lobiJamaah'
import { ZAMZAM_STEPS } from './zamzam'
import { stepsFor } from './madinahMission'

const TIAP: [string, Lobi, ReturnType<typeof tamuMakkah>][] = [['Makkah', LOBI_MK, tamuMakkah()], ['Makkah tanpa rombongan', LOBI_MK, tamuMakkah(Infinity, false)], ['Madinah', LOBI_MD, tamuMadinah()]]
const didalam = (l: Lobi, x: number, z: number) => x > l.batas.x0 && x < l.batas.x1 && z > l.batas.z0 && z < l.batas.z1

test('kedua lobi ramai di semua bagian, juga dengan jumlah orang untuk HP', () => {
  expect(tamuMakkah().length).toBeGreaterThan(42)
  expect(tamuMadinah().length).toBeGreaterThan(70)
  for (const c of [27, 48, 260]) {
    expect(new Set(tamuMakkah(jumlahTamuMk(c)).map((p) => p.kelompok)).size).toBe(7)
    expect(new Set(tamuMadinah(jumlahTamuMd(c)).map((p) => p.kelompok)).size).toBe(6)
  }
  expect(jumlahJalanMk(260)).toBe(12); expect(jumlahTamuMk(0)).toBe(0); expect(jumlahTamuMd(260)).toBe(70)
})
test('jalan pemain mencakup semua tujuan misi di lobi', () => {
  for (const s of ZAMZAM_STEPS) if (s.zone === 'zlobby') for (const [x, z] of s.route) expect(jarakJalan(x, z, LOBI_MK.jalan)).toBeLessThan(0.05)
  for (const s of [...HARI1_STEPS, ...stepsFor('tibaMed')!, ...stepsFor('madinah')!]) if (s.zone === 'city') for (const [x, z] of s.route) if (didalam(LOBI_MD, x, z)) expect(jarakJalan(x, z, LOBI_MD.jalan)).toBeLessThan(0.6)
})
for (const [nama, l, semua] of TIAP) describe(`lobi ${nama}`, () => {
  test('jalan pemain bebas dari benda, orang, dan koper', () => {
    for (const j of l.jalan) { const k = jejak(j), at = { x: 0, z: 0, ry: 0 }; for (let s = 0; s <= k.panjang; s += 0.2) { diJejak(k, s, at); if (Math.hypot(at.x - MEJA_PEMAIN[0], at.z - MEJA_PEMAIN[1]) > 1.6) expect([at.x.toFixed(1), at.z.toFixed(1), diBendaLobi(l, at.x, at.z, 0.28)]).toEqual([at.x.toFixed(1), at.z.toFixed(1), false]) } }
    for (const p of semua) {
      expect(jarakJalan(p.x, p.z, l.jalan)).toBeGreaterThanOrEqual(LEGA)
      if (p.koper) expect(jarakJalan(p.koper.x, p.koper.z, l.jalan)).toBeGreaterThanOrEqual(0.9)
    }
  })
  test('tidak ada yang di dalam perabot, di luar ruang, atau bertumpuk', () => {
    semua.forEach((p, i) => {
      if (!p.duduk) expect(diBendaLobi(l, p.x, p.z, 0.2)).toBe(false)
      expect(didalam(l, p.x, p.z)).toBe(true)
      for (const q of semua.slice(i + 1)) expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeGreaterThanOrEqual(0.6)
    })
  })
  test('yang berjalan tidak menembus perabot atau orang diam, dan pemberhentiannya tidak bertumpuk', () => {
    const at = { x: 0, z: 0, ry: 0 }, salah: string[] = [], henti: [number, number][] = []
    l.jalur.forEach((jl, k) => {
      const j = jejak(jl.titik)
      for (let s = 0; s <= j.panjang; s += 0.2) {
        diJejak(j, s, at)
        if (diBendaLobi(l, at.x, at.z, 0.12)) salah.push(`jalur ${k} menembus benda di ${at.x.toFixed(1)},${at.z.toFixed(1)}`)
        for (const p of semua) if (Math.hypot(p.x - at.x, p.z - at.z) < 0.4) salah.push(`jalur ${k} menembus ${p.kelompok} di ${at.x.toFixed(1)},${at.z.toFixed(1)}`)
      }
    })
    expect(salah).toEqual([])
    const n = l === LOBI_MK ? jumlahJalanMk(260) : jumlahJalanMd(260)
    for (const p of pejalan(n, l.jalur)) { const j = jejak(l.jalur[p.jalur].titik); expect(j.panjang - p.sisa).toBeGreaterThan(2); diJejak(j, j.panjang - p.sisa, at); henti.push([at.x, at.z]) }
    henti.forEach(([x, z], i) => { expect([x.toFixed(1), z.toFixed(1), jarakJalan(x, z, l.jalan) > 0.7]).toEqual([x.toFixed(1), z.toFixed(1), true]); for (const [a, b] of henti.slice(i + 1)) expect(Math.hypot(a - x, b - z)).toBeGreaterThan(0.6) })
  })
  test('sesofa selalu sesama pria atau sesama wanita', () => {
    for (const p of semua) for (const q of semua) if (p.kelompok === 'sofa' && q.kelompok === 'sofa' && Math.hypot(p.x - q.x, p.z - q.z) < 1) expect(q.wanita).toBe(p.wanita)
  })
})
test('tempat rombongan beridentitas tetap kosong: berbaris di kedua lobi, dan berjalan dari lobi Madinah ke pintu', () => {
  const md = tamuMadinah(), W = walkersOf(ROSTER).length
  for (const c of ['c2', 'c3', 'c4']) for (const n of standing(partyForChapter(c), 'city')) for (const p of md) expect(Math.hypot(p.x - n.x, p.z - n.z)).toBeGreaterThan(0.9)
  for (let s = 0; s <= pathLength(H1.toBus.slice(0, 3)); s += 0.25) for (const q of [...Array.from({ length: W }, (_, k) => marchSlot(H1.toBus, s, k)), marchChair(H1.toBus, s, W)]) for (const p of md) expect([p.kelompok, p.x.toFixed(1), p.z.toFixed(1), Math.hypot(p.x - q.x, p.z - q.z) > 0.5]).toEqual([p.kelompok, p.x.toFixed(1), p.z.toFixed(1), true])
  // Makkah: seluruh barisan di sekitar SPOTS.zlobi berada di petak yang dikosongkan
  const [x, z] = SPOTS.zlobi.at, back = STAND.first + Math.ceil(W / STAND.perRow) * STAND.row + (chairPair(ROSTER) ? STAND.pusher : 0)
  expect(x - back).toBeGreaterThan(BARIS_MK.x0); expect(x).toBeLessThan(BARIS_MK.x1); expect(z - 1.9).toBeGreaterThan(BARIS_MK.z0); expect(z + 1.9).toBeLessThan(BARIS_MK.z1)
  for (const p of tamuMakkah(Infinity, false)) expect(p.x > BARIS_MK.x0 && p.x < BARIS_MK.x1 && p.z > BARIS_MK.z0 && p.z < BARIS_MK.z1).toBe(false)
})
test('pemimpin tidak tertindih, meja pemain kosong, dan tamu Madinah hanya digambar di sekitar hotel', () => {
  for (const p of tamuMakkah()) { expect(Math.hypot(p.x - PEMIMPIN_MK[0], p.z - PEMIMPIN_MK[1])).toBeGreaterThan(0.9); for (const [x, z] of kursiMeja(MEJA_PEMAIN)) expect(Math.hypot(p.x - x, p.z - z)).toBeGreaterThan(0.5) }
  for (const p of tamuMadinah()) expect(Math.hypot(p.x - PEMIMPIN_MD[0], p.z - PEMIMPIN_MD[1])).toBeGreaterThan(0.9)
  expect(dekatLobi(-21, 222)).toBe(true); expect(dekatLobi(-21, 206)).toBe(true); expect(dekatLobi(-21, 160)).toBe(false); expect(dekatLobi(240, 116)).toBe(false)
})
