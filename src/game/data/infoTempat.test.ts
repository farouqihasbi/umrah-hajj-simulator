import { expect, test } from 'bun:test'
import { FENCE_GATES, GATE_SIGNS, SERVICES, type Pt } from '../config/madinah'
import { inService, plazaUmbrellas } from '../render/madinah/nabawiModules'
import { NAV_PLACES } from './haramNav'
import { JENIS, JENIS_HARAM, TEMPAT_MD, bulat, daftarMd, dekatHaram, dekatMd, jenisHaram, sisi, tempatDi, urutHaram, type JenisHaram, type JenisTempat } from './infoTempat'

test('semua toilet, gerbang masjid, gerbang halaman, perpustakaan, Raudhah dan hotel ada di daftar, dengan nama yang tidak kembar', () => {
  const n = (j: JenisTempat) => TEMPAT_MD.filter((t) => t.jenis === j).length
  expect(n('toilet')).toBe(SERVICES.length); expect(n('gerbang')).toBe(GATE_SIGNS.length); expect(n('pagar')).toBe(FENCE_GATES.length); expect(n('pustaka')).toBe(1); expect(n('hotel')).toBeGreaterThan(20); expect(n('makan')).toBe(4)
  for (const j of Object.keys(JENIS) as JenisTempat[]) expect(n(j)).toBeGreaterThan(0)
  expect(new Set(TEMPAT_MD.map((t) => t.id)).size).toBe(TEMPAT_MD.length); expect(new Set(TEMPAT_MD.map((t) => t.nama)).size).toBe(TEMPAT_MD.length)
  for (const t of TEMPAT_MD) { expect(t.isi.length).toBeGreaterThan(30); expect(t.catatan.length).toBeGreaterThan(10); expect(`${t.nama} ${t.isi}`).not.toMatch(/undefined|NaN| {2}/) }
})
test('titik tujuan bisa diinjak: di luar bangunan layanan dan tiang payung', () => {
  const U = plazaUmbrellas()
  for (const t of TEMPAT_MD) { const [x, z] = t.pos; expect({ id: t.id, kena: inService(x, z, 0.5) || U.some(({ p }) => Math.hypot(p[0] - x, p[2] - z) < 1.5) }).toEqual({ id: t.id, kena: false }) }
})
test('tempat yang disebut di dekat pemain sesuai dengan tempat berdirinya', () => {
  for (const v of SERVICES) expect(dekatMd(v.x, v.z + v.d / 2 + 2)?.id).toBe(`toilet-${v.n}`)
  for (const id of ['raudhah', 'perpustakaan', 'halte', 'baqi']) { const t = TEMPAT_MD.find((q) => q.id === id)!; expect(dekatMd(...t.letak)?.id).toBe(id) }
  expect(dekatMd(-60, 60)).toBeNull()
  const g = TEMPAT_MD.find((t) => t.nama.includes('Raja Fahd'))!; expect(dekatMd(...g.pos)?.id).toBe(g.id); expect(tempatDi(g.pos)?.jenis).toBe('gerbang'); expect(tempatDi(null)).toBeNull()
})
test('daftar: terdekat dulu; tanpa pilihan hanya satu dari tiap jenis; pencarian mendahulukan nama', () => {
  const A: Pt = [-4, 104], s = daftarMd(...A, null); expect(s).toHaveLength(Object.keys(JENIS).length); expect(new Set(s.map((q) => q.t.jenis)).size).toBe(s.length)
  const t = daftarMd(...A, 'toilet'); expect(t).toHaveLength(SERVICES.length); for (let i = 1; i < t.length; i++) expect(t[i].d).toBeGreaterThanOrEqual(t[i - 1].d)
  expect(daftarMd(...A, null, 'perpus')[0].t.id).toBe('perpustakaan'); expect(daftarMd(...A, null, 'hilton')[0].t.nama).toBe('Madinah Hilton'); expect(daftarMd(...A, null, '213')[0].t.id).toBe('toilet-213'); expect(daftarMd(...A, null, 'zzz')).toEqual([])
})
test('sisi masjid dan pembulatan jarak', () => {
  expect(sisi([0, 100])).toBe('selatan'); expect(sisi([0, -350])).toBe('utara'); expect(sisi([-260, -150])).toBe('barat'); expect(sisi([260, -150])).toBe('timur'); expect(sisi([-260, 100])).toBe('barat daya'); expect(sisi([260, -400])).toBe('timur laut')
  expect(bulat(3)).toBe(5); expect(bulat(47)).toBe(45); expect(bulat(123)).toBe(120)
})
test('Masjidil Haram: tiap kelompok berisi, terurut dari yang terdekat, lantai lain belakangan', () => {
  for (const j of Object.keys(JENIS_HARAM) as JenisHaram[]) expect({ j, ada: NAV_PLACES.some((p) => jenisHaram(p) === j) }).toEqual({ j, ada: true })
  const L = urutHaram(NAV_PLACES.filter((p) => jenisHaram(p) === 'toilet'), 0, 190, 0); expect(L[0].p.name).toMatch(/selatan/); for (let i = 1; i < L.length; i++) expect(L[i].d).toBeGreaterThanOrEqual(L[i - 1].d)
  expect(dekatHaram(-37, 161, 0)?.name).toMatch(/Abdulaziz/); expect(dekatHaram(900, 900, 0)).toBeNull()
})
