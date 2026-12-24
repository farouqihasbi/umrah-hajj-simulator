import { FAHD, FAHD_HALL, HH, MAIN_EAST, MAIN_OUTER, MATAF_POLY, OLD_GRID, RING_OUTER, distPoly, distSeg, fromFahd, inFahd, inMainHall, inPoly, underRoof, type Pt } from '../config/haram'
import { INCLINES, rect } from '../config/haramStairs'
import { RIDES } from '../config/mall'
import { MASAA, toMasaa } from '../config/world'
import { INTERIOR } from './interior'

/**
 * Hiasan interior Masjidil Haram (master prompt V3: plafon, lampu, kapital tiang, pola ubin). Semuanya RANCANGAN PERMAINAN bergaya
 * balok mainan, bukan salinan plafon, lampu gantung atau pola lantai yang sebenarnya.
 * Berkas ini hanya berisi letak dan ukuran (data murni), supaya bisa diuji: lampu tidak menembus tiang, tangga, eskalator atau lift.
 */
export const DECOR = {
  /** kisi tiang bangunan lama (config/haram.ts `OLD_GRID`): tiang berdiri di x = x0 + k·grid, z = z0 + k·grid */
  grid: OLD_GRID.step, x0: OLD_GRID.x0, z0: OLD_GRID.z0,
  /** jarak antarlampu gantung di kedua lantai (dua petak tiang) */
  lampStep: 18,
  /** jarak antarlentera di sayap Raja Fahd (tiga petak kisi 5 m) */
  wingStep: 15,
  /** lampu lantai dasar: tergantung dari plafon (9,2 m), badan lentera di sekitar `lampY` */
  lampY: 7.15, lampDrop: HH.ceil - 7.15,
  /** plafon lantai 2 tepat di bawah atap, dan tinggi cincin lampu gantung besar */
  ceil2: HH.main - 0.05, chandelierY: 17.2,
  /** jarak bebas lampu dari tiang, dinding, tangga dan eskalator (meter) */
  clear: 3,
} as const

const ESC = RIDES.filter((r) => r.zone === 'makkah')
export const nearRide = (x: number, z: number, r: number) => ESC.some((e) => distSeg(x, z, [e.from[0], e.from[2]], [e.to[0], e.to[2]]) < r)
export const nearIncline = (x: number, z: number, pad: number) => INCLINES.some((i) => inPoly(x, z, rect(i, -0.05, 1.05, pad)))
export const nearLift = (x: number, z: number, r: number) => Math.hypot(x - INTERIOR.lift[0], z - INTERIOR.lift[1]) < r

function bays(off: number, ok: (x: number, z: number) => boolean): Pt[] {
  const out: Pt[] = []
  for (let x = DECOR.x0 + off; x <= MAIN_EAST[0][0]; x += DECOR.lampStep) for (let z = DECOR.z0 + off; z <= 194; z += DECOR.lampStep) if (ok(x, z)) out.push([x, z])
  return out
}

/**
 * lentera gantung lantai dasar, selalu di tengah petak tiang. Bangunan lama: tiap dua petak (18 m). Sayap Raja Fahd: tiap tiga petak (15 m),
 * tidak di lorong tengah.
 */
export function hallLamps(): Pt[] {
  const free = (x: number, z: number) => distPoly(x, z, MATAF_POLY) > DECOR.clear && distPoly(x, z, MAIN_OUTER) > DECOR.clear
    && !nearIncline(x, z, 1.5) && !nearRide(x, z, DECOR.clear) && !nearLift(x, z, 4)
  const out = bays(DECOR.grid / 2, (x, z) => underRoof(x, z) && !inFahd(x, z) && distPoly(x, z, FAHD_HALL) > DECOR.clear && free(x, z))
  const W = DECOR.wingStep
  for (let k = -9; k <= 9; k++) for (let m = -7; m <= 3; m++) {
    const a = k * W, [x, z] = fromFahd(a, FAHD.row0 + 1.5 * FAHD.step + m * W)
    if (Math.abs(a) > FAHD.nave && inFahd(x, z) && distPoly(x, z, FAHD_HALL) > DECOR.clear && free(x, z)) out.push([x, z])
  }
  return out
}

/** lampu gantung besar lantai 2 bangunan lama: di tengah petak tiang (kisi 18 m), menjauh dari deret lengkung, dinding, lubang ramp dan sayap Raja Fahd */
export function hallChandeliers(): Pt[] {
  return bays(DECOR.grid, (x, z) =>
    inMainHall(x, z) && distPoly(x, z, RING_OUTER) > 4 && distPoly(x, z, MAIN_OUTER) > 4 && toMasaa(x, z)[0] < MASAA.x0 - 3
    && !inFahd(x, z) && distPoly(x, z, FAHD_HALL) > 3
    && !INCLINES.some((i) => i.slab === 'lantai2' && inPoly(x, z, rect(i, -0.05, 1.05, 2))))
}
