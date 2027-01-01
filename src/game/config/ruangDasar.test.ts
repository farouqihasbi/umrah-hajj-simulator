import { expect, test } from 'bun:test'
import { GATES, MATAF_POLY, distPoly, inMainHall, hallColumns } from './haram'
import { gateFrame, gatePoint, gateSpec } from './haramGates'
import { DOWN } from './haramStairs'
import { MATAF_Y } from './turunMataf'
import { rect } from './haramStairs'
import { RUANG, diRuangDasar } from './ruangDasar'

test('hanya berlaku di ruang salat lantai dasar', () => {
  expect(diRuangDasar(0, 0, 0)).toBe(false); expect(diRuangDasar(0, MATAF_Y, 90)).toBe(false); expect(diRuangDasar(-30, 10.5, 130)).toBe(false); expect(diRuangDasar(-60, 0, 260)).toBe(false)
  expect(diRuangDasar(-30, 0, 130)).toBe(true); expect(hallColumns().filter(([x, z]) => inMainHall(x, z)).every(([x, z]) => diRuangDasar(x, 0, z))).toBe(true)
})
test('tangga turun ke lantai Mataf selalu lebih dekat daripada batas lorong, jadi dari bibir lubangnya lorong di bawah tetap terlihat', () => {
  for (const i of DOWN) for (const [x, z] of rect(i, 0, 1, 2)) expect(distPoly(x, z, MATAF_POLY)).toBeLessThan(RUANG.lorong)
})
test('dari batas `mataf`, garis pandang setinggi kamera lewat tepi lantai dasar tidak lagi mengenai orang di separuh Mataf yang dekat', () => {
  const kamera = 2.6, kepala = MATAF_Y + 1.75, turun = (kamera / RUANG.mataf) * 50; expect(-turun).toBeGreaterThan(kepala)
})
test('tepat di dalam gerbang besar muka luar bangunan masih digambar, sesudah beberapa langkah tidak', () => {
  for (const g of GATES.filter((q) => gateSpec(q).tiga)) { const f = gateFrame(g), a = gatePoint(f, 0, -6), b = gatePoint(f, 0, -20); expect(diRuangDasar(a[0], 0, a[1], 0, RUANG.luar)).toBe(false); expect(diRuangDasar(b[0], 0, b[1], 0, RUANG.luar)).toBe(true) }
})
