import { describe, expect, test } from 'bun:test'
import { MAIN_OUTER, RING_OUTER, RING_ROOF, distPoly, floor2Columns, inMainHall, inPoly, ringPiers, ringRuns } from './haram'

describe('lantai 2 Masjidil Haram', () => {
  test('tiang lantai 2 berada di ruang shalat, jauh dari dinding dan dari deret lengkung', () => {
    const cols = floor2Columns()
    expect(cols.length).toBeGreaterThan(60)
    for (const [x, z] of cols) { expect(inMainHall(x, z)).toBe(true); expect(distPoly(x, z, RING_OUTER)).toBeGreaterThan(5); expect(distPoly(x, z, MAIN_OUTER)).toBeGreaterThan(5) }
  })
  test('sisi yang berbatasan dengan teras menjadi jalan masuk; sisi timur menjadi balkon', () => {
    const { doors, balcony } = ringRuns()
    expect(doors.length + balcony.length).toBe(RING_OUTER.length)
    expect(balcony.length).toBe(3)
    // tiap ruas jalan masuk memang tepi teras
    for (const [a, b] of doors) for (const p of [a, b]) expect(RING_ROOF.some((q) => q[0] === p[0] && q[1] === p[1])).toBe(true)
  })
  test('kaki lengkung berada di garis cincin, dan teras serta Mataf bukan bagian ruang lantai 2', () => {
    expect(ringPiers().length).toBeGreaterThan(40)
    for (const [x, z] of ringPiers()) expect(distPoly(x, z, RING_OUTER)).toBeLessThan(0.01)
    expect(inMainHall(0, 30)).toBe(false)      // pelataran Mataf
    expect(inMainHall(-90, 0)).toBe(false)     // teras di atas serambi
    expect(inMainHall(-150, 40)).toBe(true)    // ruang shalat sisi barat
    expect(inPoly(-150, 40, MAIN_OUTER)).toBe(true)
  })
})
