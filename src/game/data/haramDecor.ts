import { HH, MAIN_OUTER, MATAF_POLY, RING_OUTER, distPoly, distSeg, inMainHall, inPoly, underRoof, type Pt } from '../config/haram'
import { INCLINES, UPPER_H, rect } from '../config/haramStairs'
import { RIDES } from '../config/mall'
import { MASAA } from '../config/world'
import { INTERIOR } from './interior'

/**
 * Hiasan interior Masjidil Haram (master prompt V3: plafon, lampu, kapital tiang, pola ubin). Semuanya RANCANGAN PERMAINAN bergaya
 * balok mainan, bukan salinan plafon, lampu gantung atau pola lantai yang sebenarnya.
 * Berkas ini hanya berisi letak dan ukuran (data murni), supaya bisa diuji: lampu tidak menembus tiang, tangga, eskalator atau lift.
 */
export const DECOR = {
  /** kisi tiang ruang shalat (config/haram.ts `hallColumns`): tiang berdiri di x = x0 + k·grid, z = z0 + k·grid */
  grid: 9, x0: -243, z0: -180,
  /** jarak antarlampu gantung di kedua lantai (dua petak tiang) */
  lampStep: 18,
  /** lampu lantai dasar: tergantung dari plafon (9 m), badan lentera di sekitar `lampY` */
  lampY: 7.15, lampDrop: HH.ceil - 7.15,
  /** plafon lantai 2 tepat di bawah atap, dan tinggi cincin lampu gantung besar */
  ceil2: HH.main - 0.05, chandelierY: 17.2,
  /** jarak bebas lampu dari tiang, dinding, tangga dan eskalator (meter) */
  clear: 3,
} as const

const ESC = RIDES.filter((r) => r.zone === 'makkah')
const nearRide = (x: number, z: number, r: number) => ESC.some((e) => distSeg(x, z, [e.from[0], e.from[2]], [e.to[0], e.to[2]]) < r)
const nearIncline = (x: number, z: number, pad: number) => INCLINES.some((i) => inPoly(x, z, rect(i, -0.05, 1.05, pad)))
const nearLift = (x: number, z: number, r: number) => Math.hypot(x - INTERIOR.lift[0], z - INTERIOR.lift[1]) < r

function bays(off: number, ok: (x: number, z: number) => boolean): Pt[] {
  const out: Pt[] = []
  for (let x = DECOR.x0 + off; x <= MASAA.x0; x += DECOR.lampStep) for (let z = DECOR.z0 + off; z <= 194; z += DECOR.lampStep) if (ok(x, z)) out.push([x, z])
  return out
}

/** lentera gantung lantai dasar: di tengah petak tiang (4,5 m dari keempat tiangnya), tiap dua petak */
export function hallLamps(): Pt[] {
  return bays(DECOR.grid / 2, (x, z) =>
    underRoof(x, z) && distPoly(x, z, MATAF_POLY) > DECOR.clear && distPoly(x, z, MAIN_OUTER) > DECOR.clear
    && !nearIncline(x, z, 1.5) && !nearRide(x, z, DECOR.clear) && !nearLift(x, z, 4))
}

/** lampu gantung besar lantai 2: di tengah petak tiang lantai 2 (kisi 18 m), menjauh dari deret lengkung, dinding dan lubang ramp */
export function hallChandeliers(): Pt[] {
  return bays(DECOR.grid, (x, z) =>
    inMainHall(x, z) && distPoly(x, z, RING_OUTER) > 4 && distPoly(x, z, MAIN_OUTER) > 4 && x < MASAA.x0 - 3
    && !INCLINES.some((i) => i.slab === 'lantai2' && inPoly(x, z, rect(i, -0.05, 1.05, 2))))
}

/** ukuran kapital tiang: lebar papan atas, tinggi seluruhnya, dan setengah lebar kaki lonceng (sedikit lebih besar dari batang tiang) */
export const CAPITAL = {
  ground: { w: 1.7, h: 1.1, foot: 0.55, y: 8.45 },
  upper: { w: 2, h: DECOR.ceil2 - (UPPER_H + 10.1), foot: 0.6, y: (DECOR.ceil2 + UPPER_H + 10.1) / 2 },
} as const
