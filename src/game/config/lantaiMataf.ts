import { offsetRing } from './atap'
import { MAIN_OUTER, MATAF_POLY, arcadeColumns, distPoly, hallColumns, inPoly, type Pt } from './haram'
import { DOWN, SLAB_T, TURUN_BASEMEN, along, holesIn, inclineHeight, runOf } from './haramStairs'
import { LIFT_TIMUR, MATAF_Y } from './turunMataf'
import { WORLD } from './world'

/**
 * Lantai Mataf (−1): pelataran dan lorong beratap di sekelilingnya, sama tinggi. Tingkat dan hubungannya dari sumber, tingginya PERKIRAAN (config/turunMataf.ts).
 * Lorongnya berada tepat di bawah ruang salat lantai dasar, dari tepi Mataf sampai `DEPTH` meter di luar garis serambi: cukup untuk kaki semua tangga di peta
 * beserta ruang bebas kepalanya. BATAS LUARNYA PERKIRAAN; basemen aslinya menerus lebih jauh dan belum dibuat.
 */
export const DEPTH = 18
export const BASEMENT: Pt[] = offsetRing(DEPTH)
/** sisi bawah pelat lantai dasar: langit-langit lorong */
export const BASEMENT_CEIL = -SLAB_T
export const BASEMENT_H = BASEMENT_CEIL - MATAF_Y
/** poros lift yang menembus lantai dasar: sisi dalam dindingnya */
const LIFT_AT: Pt[] = [[-90, 22.5], LIFT_TIMUR.at], SHAFT = 1.4
const shaft = ([x, z]: Pt): Pt[] => [[x - SHAFT, z - SHAFT], [x + SHAFT, z - SHAFT], [x + SHAFT, z + SHAFT], [x - SHAFT, z + SHAFT]]
/** lubang kecil di pelat lantai dasar: jalan turun dan poros lift */
export const groundWells = (): Pt[][] => [...holesIn('dasar'), ...holesIn('basemen'), ...LIFT_AT.map(shaft)]
/** semua bukaan di pelat lantai dasar */
export const groundHoles = (): Pt[][] => [MATAF_POLY, ...groundWells()]
/** bukaan yang berada di dalam bangunan utama: untuk lantai aula dan plafon lorong (lubang tangga basemen sayap ada di pelataran) */
export const hallHoles = (): Pt[][] => groundHoles().filter((h) => inPoly(h[0][0], h[0][1], MAIN_OUTER))
export const WORLD_RECT: Pt[] = [[WORLD.minX, WORLD.minZ], [WORLD.maxX, WORLD.minZ], [WORLD.maxX, WORLD.maxZ], [WORLD.minX, WORLD.maxZ]]

const loop = (p: Pt[]) => p.map((a, i): [Pt, Pt] => [a, p[(i + 1) % p.length]])
/** dinding penahan di batas luar lorong, terbuka di tempat jalan turun menembusnya */
export function basementWalls(): [Pt, Pt][] {
  const out: [Pt, Pt][] = []
  for (const [a, b] of loop(BASEMENT)) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len, at = (s: number): Pt => [a[0] + ux * s, a[1] + uz * s]
    const cuts = DOWN.flatMap((i): [number, number][] => {
      // titik potong sumbu jalan turun dengan garis dinding
      const dx = i.top[0] - i.bottom[0], dz = i.top[1] - i.bottom[1], den = dx * uz - dz * ux
      if (Math.abs(den) < 1e-6) return []
      const t = ((a[0] - i.bottom[0]) * uz - (a[1] - i.bottom[1]) * ux) / den, s = (i.bottom[0] + dx * t - a[0]) * ux + (i.bottom[1] + dz * t - a[1]) * uz
      const h = ((i.width / 2 + 0.35) * runOf(i)) / Math.abs(den)
      return t > 0 && t < 1 && s > -h && s < len + h ? [[s - h, s + h]] : []
    }).sort((p, q) => p[0] - q[0])
    let s = 0
    for (const [p, q] of cuts) { if (p > s + 0.05) out.push([at(s), at(p)]); s = Math.max(s, q) }
    if (len > s + 0.05) out.push([at(s), b])
  }
  return out
}
/** di lantai Mataf: pelataran terbuka atau lorong beratapnya */
export const inBasement = (x: number, z: number) => inPoly(x, z, BASEMENT)
export const inCorridor = (x: number, z: number) => inBasement(x, z) && !inPoly(x, z, MATAF_POLY)

/** tiang lorong: menerus dari tiang ruang salat di atasnya, dikurangi yang berdiri di jalur masuk tangga */
let COLS: Pt[] | null = null
export const basementColumns = (): Pt[] => (COLS ??= hallColumns().filter(([x, z]) => inCorridor(x, z) && distPoly(x, z, BASEMENT) > 1
  && !DOWN.some((i) => { const { t, s } = along(i, x, z), m = t * runOf(i); return m > -4 && m < runOf(i) + 1 && s < i.width / 2 + 1.1 })))
/** pilar di tepi Mataf, segaris dengan pilar serambi di atasnya */
export const basementPiers = (): Pt[] => arcadeColumns()

/** tinggi permukaan jalan turun di titik ini, atau null */
export function downHeight(x: number, z: number): number | null {
  for (const i of [...DOWN, ...TURUN_BASEMEN]) { const h = inclineHeight(i, x, z); if (h !== null) return h }
  return null
}
