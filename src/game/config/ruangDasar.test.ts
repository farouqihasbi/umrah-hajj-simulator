import { expect, test } from 'bun:test'
import { GATES, HH, MATAF_POLY, distPoly, inMainHall, hallColumns } from './haram'
import { gateFrame, gatePoint, gateSpec } from './haramGates'
import { DOWN } from './haramStairs'
import { MATAF_Y } from './turunMataf'
import { rect } from './haramStairs'
import { dindingMatafTertutup, RUANG, diLuarBangunan, dibalikBangunan, diMasaa, diRuangAtas, diRuangDasar, luarTertutup, matafTertutup, menaraTertutup } from './ruangDasar'
import { MEZ2_Y, UPPER_H, fromFahd } from './fahd'
import { fromMasaa } from './world'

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
test('lantai atas dan mezaninnya: berlaku di ruang salat, tidak di atap, di teras Mataf, atau di luar; dari batasnya orang di seluruh lantai Mataf tertutup tepi lantai', () => {
  const [x, z] = fromFahd(20, 40); for (const y of [UPPER_H, 15.75]) expect(matafTertutup(x, y, z) && luarTertutup(x, y, z, RUANG.mataf)).toBe(true)
  expect(diRuangAtas(x, 0, z)).toBe(false); expect(diRuangAtas(x, 21, z)).toBe(false); expect(diRuangAtas(0, UPPER_H, 0)).toBe(false); expect(diRuangAtas(-60, UPPER_H, 260)).toBe(false); expect(luarTertutup(x, 0, z)).toBe(true)
  // kamera 2,6 m di atas lantai; kepala orang di lantai Mataf; lebar Mataf paling jauh ±130 m
  const turun = UPPER_H - MATAF_Y - 1.75; expect((turun / 2.6) * RUANG.matafAtas[0]).toBeGreaterThan(130); expect((turun / (MEZ2_Y - UPPER_H + 2.6)) * RUANG.matafAtas[1]).toBeGreaterThan(130)
  // puncak serambi Utsmani: 9,5 m di atas lantai Mataf
  expect(((UPPER_H - MATAF_Y - 9.5) / 2.6) * RUANG.serambi).toBeGreaterThan(130)
})
test("di dalam Mas'a yang menempel ke bangunan utama; di ujung Marwah dan di luar dinding timurnya tidak", () => {
  for (const [a, b, di] of [[0, 15, true], [12, -100, true], [0, -200, false], [26, 15, false], [-30, 0, false]] as const) { const [x, z] = fromMasaa(a, b); expect(diMasaa(x, 0, z)).toBe(di) }
})
test('pelataran: di luar Gerbang Raja Fahd isi lantai atas tertutup dinding dan Mas\'a tertutup bangunan; di dalam, di atap, dan di pelataran yang jauh tidak', () => {
  const luar = fromFahd(28, -12), dalam = fromFahd(28, 20), jauh = fromFahd(0, -90)
  expect(diLuarBangunan(luar[0], 0, luar[1], RUANG.mataf) && dibalikBangunan(luar[0], 0, luar[1])).toBe(true); expect(diLuarBangunan(dalam[0], 0, dalam[1])).toBe(false); expect(diLuarBangunan(luar[0], 21, luar[1])).toBe(false); expect(dibalikBangunan(jauh[0], 0, jauh[1])).toBe(false); expect(diLuarBangunan(0, MATAF_Y, 0)).toBe(false)
  // garis pandang setinggi kamera lewat puncak dinding masih di atas Mas'a (30 m), yang paling dekat 200 m di belakang dinding barat
  expect(2.6 + ((HH.main - 2.6) * (RUANG.pelataran + 200)) / RUANG.pelataran).toBeGreaterThan(HH.masaa)
})
test('menara di seberang Mataf tetap terlihat dari lantai atas dekat Gerbang Raja Abdulaziz dan Umrah, dan tersembunyi dari ujung sayap Raja Fahd', () => {
  for (const [x, z] of [[-33, 140], [-150, -33]]) expect(menaraTertutup(x, 12.7, z)).toBe(false)
  expect(menaraTertutup(-200, 12.7, 125)).toBe(true)
})
test('dinding Mataf hanya disembunyikan dari ujung sayap Raja Fahd, tidak dari ruang salat di sekeliling Mataf', () => {
  for (const [x, z] of [[-33, 140], [-150, -33], [28, -145], [-100, 40]]) expect(dindingMatafTertutup(x, 12.4, z)).toBe(false)
  expect(dindingMatafTertutup(-224, 17.9, 103.9)).toBe(true); expect(dindingMatafTertutup(-200, 1.8, 125)).toBe(false)
})
