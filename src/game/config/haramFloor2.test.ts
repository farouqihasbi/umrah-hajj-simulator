import { describe, expect, test } from 'bun:test'
import { DOME_BAY, FAHD, FAHD_HALL, HH, MAIN_OUTER, RING_OUTER, RING_ROOF, distPoly, domeBays, floor2Columns, floor2OldColumns, hallCells, inDomeBay, inFahd, inMainHall, inPoly, ringPiers, ringRuns, toFahd, upperWingCells } from './haram'
import { UPPER_H } from './haramStairs'

describe('lantai 2 Masjidil Haram', () => {
  test('tiang lantai 2 berada di ruang shalat, jauh dari dinding dan dari deret lengkung', () => {
    const cols = floor2OldColumns()
    expect(cols.length).toBeGreaterThan(40)
    for (const [x, z] of cols) { expect(inMainHall(x, z)).toBe(true); expect(distPoly(x, z, RING_OUTER)).toBeGreaterThan(5); expect(distPoly(x, z, MAIN_OUTER)).toBeGreaterThan(5) }
    // tiang bangunan lama berhenti sebelum sayap Raja Fahd, yang memakai kisinya sendiri
    for (const [x, z] of cols) { expect(inFahd(x, z)).toBe(false); expect(distPoly(x, z, FAHD_HALL)).toBeGreaterThan(3) }
    expect(floor2Columns().length).toBe(cols.length + upperWingCells().length)
  })
  test('tinggi lantai atas 10,5 m (tinggi lantai dasar bangunan lama: Dunia al-Watan 133780), teras serambi di ketinggian yang sama', () => {
    expect(UPPER_H).toBe(10.5); expect(HH.ring).toBe(UPPER_H)
    // plafon lantai dasar = lantai atas dikurangi pelat 0,6 m
    expect(HH.ceil).toBeCloseTo(UPPER_H - 0.6, 6)
  })
  test('lantai atas sayap Raja Fahd: tiang menerus dari kisi 5 m lantai dasar, kecuali empat tiang di dalam tiap petak kubah', () => {
    const up = upperWingCells(), ground = hallCells().filter((c) => c.g === 1), key = (c: { i: number; j: number }) => `${c.i}:${c.j}`, has = new Set(up.map(key))
    expect(up.length).toBeGreaterThan(650); expect(up.length).toBeLessThan(ground.length)
    // tiap tiang lantai atas berdiri tepat di atas tiang lantai dasar
    const below = new Set(ground.map(key))
    for (const c of up) { expect(below.has(key(c))).toBe(true); expect(inMainHall(c.p[0], c.p[1])).toBe(true); expect(distPoly(c.p[0], c.p[1], RING_OUTER)).toBeGreaterThan(5) }
    // yang hilang hanyalah tiang di dalam petak kubah (dan yang terlalu dekat dengan deret lengkung teras)
    const gone = ground.filter((c) => !has.has(key(c)))
    for (const c of gone) { const [a, b] = toFahd(c.p[0], c.p[1]); expect(inDomeBay(a, b) || distPoly(c.p[0], c.p[1], RING_OUTER) <= 5).toBe(true) }
    expect(gone.filter((c) => inDomeBay(...toFahd(c.p[0], c.p[1]))).length).toBe(8)
  })
  test('petak kubah: tiga modul kali tiga modul (15 m), bebas tiang di dalam, bertiang di tepinya', () => {
    expect(DOME_BAY * 2).toBe(3 * FAHD.step)
    const bays = domeBays(), up = upperWingCells().map((c) => toFahd(c.p[0], c.p[1]))
    expect(bays.length).toBe(3)
    FAHD.domes.forEach(([da, db], k) => {
      // sisi petak 15 m, seluruhnya di dalam ruang salat sayap
      const q = bays[k]; expect(q.length).toBe(4)
      q.forEach((p, i) => { const n = q[(i + 1) % 4]; expect(Math.hypot(n[0] - p[0], n[1] - p[1])).toBeCloseTo(15, 6); expect(inFahd(p[0], p[1])).toBe(true) })
      // tidak ada tiang di dalam petak; tiang di tepi petak tetap ada untuk menumpu kubah
      expect(up.some(([a, b]) => Math.abs(a - da) < DOME_BAY - 0.1 && Math.abs(b - db) < DOME_BAY - 0.1)).toBe(false)
      const edge = up.filter(([a, b]) => Math.max(Math.abs(a - da), Math.abs(b - db)) > DOME_BAY - 0.1 && Math.max(Math.abs(a - da), Math.abs(b - db)) < DOME_BAY + 0.1)
      // kubah samping 12 tiang di tepinya; kubah tengah di atas lorong gerbang, jadi dua tiang di tiap sisi lorongnya tidak ada
      expect(edge.length).toBe(da === 0 ? 8 : 12)
    })
  })
  test('sisi yang berbatasan dengan teras menjadi jalan masuk; sisi timur menjadi balkon', () => {
    const { doors, balcony } = ringRuns()
    expect(doors.length + balcony.length).toBe(RING_OUTER.length)
    expect(balcony.length).toBe(3)
    // tiap ruas jalan masuk memang tepi teras
    for (const [a, b] of doors) for (const p of [a, b]) expect(RING_ROOF.some((q) => q[0] === p[0] && q[1] === p[1])).toBe(true)
  })
  test('kaki lengkung berada di garis cincin, dan teras serta Mataf bukan bagian ruang lantai 2', () => {
    // satu kaki lengkung per modul fasad ±15 m: 38 modul di sekeliling cincin (haramRing.test.ts)
    expect(ringPiers().length).toBe(38)
    for (const [x, z] of ringPiers()) expect(distPoly(x, z, RING_OUTER)).toBeLessThan(0.01)
    expect(inMainHall(0, 30)).toBe(false)      // pelataran Mataf
    expect(inMainHall(-90, 0)).toBe(false)     // teras di atas serambi
    expect(inMainHall(-150, 40)).toBe(true)    // ruang shalat sisi barat
    expect(inPoly(-150, 40, MAIN_OUTER)).toBe(true)
  })
})
