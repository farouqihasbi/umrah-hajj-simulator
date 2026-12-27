import { describe, expect, test } from 'bun:test'
import { MATAF_POLY } from './haram'
import { KA_DOORS, dalamPerluasan, dibalikPerluasan, inKa, lewatPintu } from './perluasan'
import { COURTS, KA_ESC, KA_Y, kutub } from './perluasanDasar'

const k3 = (r: number, a: number, y: number): [number, number, number] => { const [x, z] = kutub(r, a); return [x, y, z] }
describe('yang tertutup Perluasan Raja Abdullah (jamaah bangunan utama dan isi Mas\'a tidak digambar dari sini)', () => {
  test('dari Mataf, bangunan lama, Mas\'a dan pelataran selatan tidak ada yang disembunyikan', () => {
    for (const [x, z] of [...MATAF_POLY, [0, 0], [-150, 90], [100, 0], [0, 200], [-250, 100]] as [number, number][]) for (const y of [-4.9, 0, KA_Y.upper]) expect(dibalikPerluasan(x, y, z)).toBe(false)
  })
  test('tepat di dalam pintu sisi Ka\'bah masih terbuka, lebih dalam sudah tertutup', () => {
    for (const d of KA_DOORS.filter((k) => k.id[0] === 's')) { expect(dalamPerluasan(...k3(d.r + 3, d.a, 0))).toBe(false); expect(dalamPerluasan(...k3(d.r + 45, d.a, 0))).toBe(inKa(...kutub(d.r + 45, d.a))) }
  })
  test('halaman, eskalator dan pelataran di balik gedung termasuk yang tertutup, di kedua lantai', () => {
    for (const y of [0, KA_Y.upper]) for (const c of [...COURTS, ...KA_ESC]) expect(dibalikPerluasan(...k3(c.r, c.a, y))).toBe(true)
    for (const a of [-12, 0, 12]) expect(dibalikPerluasan(...k3(420, a, 0))).toBe(true)
  })
  test('dari udara (kamera foto) tidak ada yang disembunyikan', () => { for (const r of [240, 300, 420]) expect(dibalikPerluasan(...k3(r, 10, 60))).toBe(false) })
  test('sepanjang lorong kehormatan orang di Mataf yang segaris dengan pintu tengah tetap terlihat, yang di sampingnya tidak', () => {
    for (let r = 230; r <= 420; r += 10) { const cam = kutub(r); expect(lewatPintu(...cam, kutub(60))).toBe(true); expect(lewatPintu(...cam, kutub(60, 100))).toBe(false) }
  })
})
