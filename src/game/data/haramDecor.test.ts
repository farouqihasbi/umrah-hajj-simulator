import { arcadeColumns } from '../config/dindingMataf'
import { describe, expect, test } from 'bun:test'
import { FAHD, HH, MAIN_OUTER, RING, distPoly, floor2Columns, hallCells, hallColumns, inFahd, inMainHall, ringPiers, toFahd, underRoof } from '../config/haram'
import { UPPER_H, inHole } from '../config/haramStairs'
import { DECOR, hallChandeliers, hallLamps } from './haramDecor'
import { LAMPU } from './haramPerlengkapan'
import { blockedAt, inEscalatorWell, inShaft } from './haramObstacles'

const near = (list: [number, number][], x: number, z: number) => list.reduce((m, [cx, cz]) => Math.min(m, Math.hypot(cx - x, cz - z)), Infinity)

describe('hiasan interior Masjidil Haram (fase E)', () => {
  const lamps = hallLamps(), chand = hallChandeliers()
  const cols = [...hallColumns(), ...arcadeColumns()]

  test('tiang sayap Raja Fahd tiap 5 m searah sayap; tiang bangunan lama di luar sayap; modul lengkung dan plafon lama berbentang asal 5,03 m', () => {
    for (const c of hallCells()) {
      const [x, z] = c.p
      if (c.g === 0) expect(inFahd(x, z)).toBe(false)
      else {
        // di kerangka sayap, tiang berdiri di a = (i + ½)·5 dan b = row0 + j·5
        const [a, b] = toFahd(x, z)
        expect(a / FAHD.step - 0.5).toBeCloseTo(c.i, 6); expect((b - FAHD.row0) / FAHD.step).toBeCloseTo(c.j, 6); expect(inFahd(x, z)).toBe(true)
      }
    }
    // modul `ih_riwaq` dan `ih_plafon` dibuat berbentang 5,03 m (tools/rhino/interior.json) dan diskalakan ke jarak tiang bangunan lama
    expect(Math.abs(DECOR.grid - RING.row)).toBeLessThan(0.01); expect(DECOR.lampStep).toBe(RING.module)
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
    // dasar lampunya jauh di atas kepala, dan lentera terluarnya tidak menyentuh tiang
    expect(DECOR.ceil2 - LAMPU.h * DECOR.chandelierS - UPPER_H).toBeGreaterThan(6)
    expect(LAMPU.r * DECOR.chandelierS).toBeLessThan(4)
  })

  test('tidak ada dua lampu di tempat yang sama', () => {
    for (const list of [lamps, chand]) expect(new Set(list.map(([x, z]) => `${x},${z}`)).size).toBe(list.length)
  })
})
