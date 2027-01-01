import { MAIN_OUTER, MATAF_POLY, distPoly, inPoly } from './haram'

/**
 * Yang tertutup bangunan bagi orang di ruang salat lantai dasar, supaya tidak ikut digambar. Mata pemain ±1,7 m di atas lantai itu, sedangkan lantai Mataf 4,9 m di bawahnya dan plafonnya 9 m:
 * makin jauh dari tepi Mataf, makin sempit yang masih terlihat lewat bukaannya.
 */
export const RUANG = { /** sejauh ini dari tepi Mataf (m): lantai Mataf beserta orangnya tertutup tepi lantai, dan menara di seberang tertutup bangunan */ mataf: 60, /** lorong di bawah lantai dasar */ lorong: 50, /** jarak dari dinding luar: dari sini muka luar bangunan tidak terlihat lewat gerbang */ luar: 12 } as const

/** di ruang salat lantai dasar, lebih dari `mataf` meter dari tepi Mataf dan lebih dari `luar` meter dari dinding luar */
export function diRuangDasar(x: number, y: number, z: number, mataf = 0, luar = 0): boolean {
  if (y < -1 || y > 8 || !inPoly(x, z, MAIN_OUTER) || inPoly(x, z, MATAF_POLY)) return false
  return distPoly(x, z, MATAF_POLY) > mataf && distPoly(x, z, MAIN_OUTER) > luar
}
