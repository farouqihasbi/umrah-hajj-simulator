import { describe, expect, test } from 'bun:test'
import { FAHD, HH, MAIN_OUTER, arcadeColumns, distPoly, floor2Columns, hallCells, hallColumns, inFahd, inMainHall, ringPiers, toFahd, underRoof } from '../config/haram'
import { UPPER_H, inHole } from '../config/haramStairs'
import { DECOR, hallChandeliers, hallLamps } from './haramDecor'
import { blockedAt, inEscalatorWell, inShaft } from './haramObstacles'

const near = (list: [number, number][], x: number, z: number) => list.reduce((m, [cx, cz]) => Math.min(m, Math.hypot(cx - x, cz - z)), Infinity)

describe('hiasan interior Masjidil Haram (fase E)', () => {
  const lamps = hallLamps(), chand = hallChandeliers()
  const cols = [...hallColumns(), ...arcadeColumns()]

  test('pola ubin dan plafon sejajar dengan kisi tiang: di bangunan lama tiap 9 m searah mata angin, di sayap Raja Fahd tiap 5 m searah sayap', () => {
    for (const c of hallCells()) {
      const [x, z] = c.p
      if (c.g === 0) { expect((x - DECOR.x0) % DECOR.grid).toBe(0); expect((z - DECOR.z0) % DECOR.grid).toBe(0); expect(inFahd(x, z)).toBe(false) }
      else {
        // di kerangka sayap, tiang berdiri di a = (i + ½)·5 dan b = row0 + j·5
        const [a, b] = toFahd(x, z)
        expect(a / FAHD.step - 0.5).toBeCloseTo(c.i, 6); expect((b - FAHD.row0) / FAHD.step).toBeCloseTo(c.j, 6); expect(inFahd(x, z)).toBe(true)
      }
    }
    // tekstur bangunan lama memakai koordinat dunia tanpa geseran, jadi kisinya harus juga kelipatan 9 dari titik asal
    expect(Math.abs(DECOR.x0 % DECOR.grid)).toBe(0)
    expect(Math.abs(DECOR.z0 % DECOR.grid)).toBe(0)
  })

  test('lentera lantai dasar: cukup banyak, di bawah atap, jauh dari tiang, dinding, tangga, eskalator dan lift', () => {
    expect(lamps.length).toBeGreaterThan(120)
    expect(lamps.length).toBeLessThan(320)
    for (const [x, z] of lamps) {
      expect(underRoof(x, z)).toBe(true)
      expect(near(cols, x, z)).toBeGreaterThan(DECOR.clear)
      expect(distPoly(x, z, MAIN_OUTER)).toBeGreaterThan(DECOR.clear)
      expect(inShaft(x, z)).toBe(false)
      // tidak ada benda padat setinggi lantai di bawah lampu selain fasilitas rendah dan sekat kisi (1,65 m): bukan dinding, tiang, tangga atau badan eskalator
      const why = blockedAt(x, 0, z)
      expect(why === null || why === 'fasilitas' || why === 'sekat area salat').toBe(true)
    }
  })

  test('lentera lantai dasar tergantung di bawah plafon dan di atas kepala', () => {
    expect(DECOR.lampY + DECOR.lampDrop).toBeCloseTo(HH.ceil, 5)
    expect(DECOR.lampY - 0.6).toBeGreaterThan(5)
  })

  test('lampu gantung lantai 2: di ruang shalat lantai 2, jauh dari tiang, kaki lengkung, dinding dan lubang ramp', () => {
    expect(chand.length).toBeGreaterThan(60)
    expect(chand.length).toBeLessThan(260)
    const c2 = floor2Columns(), piers = ringPiers()
    for (const [x, z] of chand) {
      expect(inMainHall(x, z)).toBe(true)
      expect(near(c2, x, z)).toBeGreaterThan(8)
      expect(near(piers, x, z)).toBeGreaterThan(4)
      expect(distPoly(x, z, MAIN_OUTER)).toBeGreaterThan(4)
      expect(inHole(x, z)).toBe(false)
      expect(inEscalatorWell(x, z)).toBe(false)
      expect(blockedAt(x, UPPER_H, z)).toBe(null)
    }
    expect(DECOR.chandelierY - UPPER_H).toBeGreaterThan(6)
    expect(DECOR.chandelierY).toBeLessThan(DECOR.ceil2)
  })

  test('tidak ada dua lampu di tempat yang sama', () => {
    for (const list of [lamps, chand]) expect(new Set(list.map(([x, z]) => `${x},${z}`)).size).toBe(list.length)
  })
})
