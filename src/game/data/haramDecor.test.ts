import { describe, expect, test } from 'bun:test'
import { HH, MAIN_OUTER, arcadeColumns, distPoly, floor2Columns, hallColumns, inMainHall, ringPiers, underRoof } from '../config/haram'
import { UPPER_H, inHole } from '../config/haramStairs'
import { CAPITAL, DECOR, hallChandeliers, hallLamps } from './haramDecor'
import { blockedAt, inEscalatorWell, inShaft } from './haramObstacles'

const near = (list: [number, number][], x: number, z: number) => list.reduce((m, [cx, cz]) => Math.min(m, Math.hypot(cx - x, cz - z)), Infinity)

describe('hiasan interior Masjidil Haram (fase E)', () => {
  const lamps = hallLamps(), chand = hallChandeliers()
  const cols = [...hallColumns(), ...arcadeColumns()]

  test('pola ubin dan plafon (ulang tiap 9 m) sejajar dengan kisi tiang: tiap tiang ruang shalat jatuh di sudut petak', () => {
    for (const [x, z] of hallColumns()) {
      expect((x - DECOR.x0) % DECOR.grid).toBe(0)
      expect((z - DECOR.z0) % DECOR.grid).toBe(0)
    }
    // tekstur memakai koordinat dunia tanpa geseran, jadi kisi harus juga kelipatan 9 dari titik asal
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
      // tidak ada benda padat setinggi lantai di bawah lampu selain fasilitas rendah: bukan dinding, tiang, tangga atau badan eskalator
      const why = blockedAt(x, 0, z)
      expect(why === null || why === 'fasilitas').toBe(true)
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

  test('kapital tiang menyentuh plafon: lantai dasar sampai 9 m, lantai 2 sampai plafon lantai 2', () => {
    expect(CAPITAL.ground.y + CAPITAL.ground.h / 2).toBeCloseTo(HH.ceil, 5)
    expect(CAPITAL.upper.y + CAPITAL.upper.h / 2).toBeCloseTo(DECOR.ceil2, 5)
    // kaki kapital bertemu ujung batang tiang (render/haram/Building.tsx dan Floor2.tsx)
    expect(CAPITAL.ground.y - CAPITAL.ground.h / 2).toBeCloseTo(7.9, 5)
    expect(CAPITAL.upper.y - CAPITAL.upper.h / 2).toBeCloseTo(UPPER_H + 10.1, 5)
  })
})
