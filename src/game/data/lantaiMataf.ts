import { MATAF_POLY, type Pt } from '../config/haram'
import { DOWN, holeStart, runOf } from '../config/haramStairs'
import { basementColumns, basementWalls } from '../config/lantaiMataf'
import { MATAF_Y } from '../config/turunMataf'
import { BAY, along, type Mod } from '../render/haram/modules'

/** Penataan modul lantai Mataf (render/haram/LantaiMataf.tsx) dalam koordinat dunia; bentuk ruangnya di config/lantaiMataf.ts */
const loop = (p: Pt[]) => p.map((a, i): [Pt, Pt] => [a, p[(i + 1) % p.length]])
/** lebar satu petak dinding lorong */
export const WALL_BAY = 4.9

export const lorongColumns = (): Mod[] => basementColumns().map(([x, z]) => ({ p: [x, MATAF_Y, z] }))
/** deret lengkung di bawah tepi lantai dasar, segaris dengan deret lengkung besar di atasnya */
export const edgeArches = () => along(loop(MATAF_POLY), BAY, MATAF_Y)
/** pagar lantai dasar di sepanjang tepi Mataf */
export const edgeRail = () => along(loop(MATAF_POLY), BAY, 0)
/** petak dinding lorong; mukanya (+z) menghadap ke dalam lorong */
export const wallBays = () => along(basementWalls().filter(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]) > 2), WALL_BAY, MATAF_Y).map((m): Mod => {
  const ry = m.ry ?? 0, inward = Math.sin(ry) * -m.p[0] + Math.cos(ry) * -m.p[2] > 0
  return inward ? m : { ...m, ry: ry + Math.PI }
})

/** satu bidang tegak: dua ujungnya di lantai, tinggi bawahnya, dan tinggi atasnya di kedua ujung */
export interface Side { a: Pt; b: Pt; y0: number; ya: number; yb: number }
/**
 * Dinding di kedua sisi tiap jalan turun dan di ujung puncaknya. Sampai tempat pelat berakhir tingginya mengikuti tangga (menutup kolongnya),
 * sesudah itu penuh sampai pelat, karena di sana tangga berada di dalam lubangnya sendiri.
 */
export const wellSides = (): Side[] => DOWN.flatMap((i): Side[] => {
  const run = runOf(i), ux = (i.top[0] - i.bottom[0]) / run, uz = (i.top[1] - i.bottom[1]) / run, h = i.width / 2 + 0.15, ts = holeStart(i)
  const at = (t: number, s: number): Pt => [i.bottom[0] + ux * run * t - uz * s, i.bottom[1] + uz * run * t + ux * s]
  return [
    ...[-h, h].flatMap((s): Side[] => [{ a: at(0, s), b: at(ts, s), y0: MATAF_Y, ya: i.h0, yb: i.h0 + ts * (i.h1 - i.h0) }, { a: at(ts, s), b: at(1, s), y0: MATAF_Y, ya: 0, yb: 0 }]),
    { a: at(1, -h), b: at(1, h), y0: MATAF_Y, ya: -0.05, yb: -0.05 },
  ]
})
