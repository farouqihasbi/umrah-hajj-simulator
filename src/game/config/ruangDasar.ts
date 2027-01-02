import { ROOF_H, UPPER_H } from './fahd'
import { HH, MAIN_OUTER, MATAF_POLY, distPoly, inPoly } from './haram'
import { MASAA, toMasaa } from './world'

/**
 * Yang tertutup bangunan bagi orang di ruang salat lantai dasar, supaya tidak ikut digambar. Mata pemain ±1,7 m di atas lantai itu, sedangkan lantai Mataf 4,9 m di bawahnya dan plafonnya 9 m:
 * makin jauh dari tepi Mataf, makin sempit yang masih terlihat lewat bukaannya.
 */
export const RUANG = { /** lantai atas: sejauh ini dari tepi Mataf, dinding Mataf (puncaknya setinggi lantai atas) tertutup tepi lantai */ dindingMataf: 100, /** lantai atas: menara di seberang masih terlihat lewat lengkung tepi Mataf sampai sejauh ini */ menaraAtas: 110, /** sejauh ini dari tepi Mataf (m): lantai Mataf beserta orangnya tertutup tepi lantai, dan menara di seberang tertutup bangunan */ mataf: 60, /** lorong di bawah lantai dasar */ lorong: 50, /** jarak dari dinding luar: dari sini muka luar bangunan tidak terlihat lewat gerbang */ luar: 12, /** lantai atas: sejauh ini dari tepi Mataf, orang di lantai Mataf tertutup tepi lantainya; dari mezanin atas pandangannya lebih curam */ matafAtas: [30, 80], /** lantai atas: serambi Utsmani (puncaknya 4,6 m) tertutup tepi lantai */ serambi: 60, /** lantai atas tidak bergerbang, jadi muka luar tertutup sampai sedekat ini dari dinding */ luarAtas: 3, /** pelataran barat sedekat ini dari dinding */ pelataran: 60, /** lantai atas: orang di lantai dasar sejauh ini dari pemain tertutup lantai */ bawah: 25 } as const

/** di ruang salat lantai dasar, lebih dari `mataf` meter dari tepi Mataf dan lebih dari `luar` meter dari dinding luar */
export function diRuangDasar(x: number, y: number, z: number, mataf = 0, luar = 0): boolean {
  if (y < -1 || y > 8 || !inPoly(x, z, MAIN_OUTER) || inPoly(x, z, MATAF_POLY)) return false
  return distPoly(x, z, MATAF_POLY) > mataf && distPoly(x, z, MAIN_OUTER) > luar
}
/** di ruang salat lantai atas (termasuk mezanin di atasnya), dengan batas jarak yang sama artinya */
export function diRuangAtas(x: number, y: number, z: number, mataf = 0, luar = 0): boolean {
  if (y < UPPER_H - 1.5 || y > ROOF_H - 2 || !inPoly(x, z, MAIN_OUTER) || inPoly(x, z, MATAF_POLY)) return false
  return distPoly(x, z, MATAF_POLY) > mataf && distPoly(x, z, MAIN_OUTER) > luar
}
/** dari lantai atas atau mezanin atas, tepi lantai atas menutup orang di seluruh lantai Mataf */
export const matafTertutup = (x: number, y: number, z: number) => diRuangAtas(x, y, z, RUANG.matafAtas[y > UPPER_H + 3 ? 1 : 0])
/** muka luar bangunan tertutup dindingnya sendiri bagi orang di ruang salat lantai mana pun */
export const luarTertutup = (x: number, y: number, z: number, mataf = 0) => diRuangDasar(x, y, z, mataf, RUANG.luar) || diRuangAtas(x, y, z, mataf, RUANG.luarAtas)
/** di dalam Mas'a, di bagian yang sisi baratnya menempel ke bangunan utama: gedung di utara dan barat tertutup */
export function diMasaa(x: number, y: number, z: number): boolean { const [a, b] = toMasaa(x, z); return y < HH.masaa - 4 && a > MASAA.x0 && a < MASAA.x1 && b > -145 && b < MASAA.safaZ }
/** di pelataran di luar dinding bangunan utama, lebih dari `mataf` meter dari tepi Mataf: dinding 21 m menutup seluruh isi lantai atas, dan tepi lantai dasar menutup orang di lantai Mataf */
export const diLuarBangunan = (x: number, y: number, z: number, mataf = 0) => y > -1 && y < 8 && !inPoly(x, z, MAIN_OUTER) && distPoly(x, z, MATAF_POLY) > mataf
/** di pelataran barat, sedekat ini dari dinding: bangunan utama (21 m) menutup Mas'a (30 m) yang 250 m di belakangnya */
export const dibalikBangunan = (x: number, y: number, z: number) => diLuarBangunan(x, y, z) && x < -120 && distPoly(x, z, MAIN_OUTER) < RUANG.pelataran
/** menara di seberang Mataf tertutup bangunannya: dari lantai atas perlu lebih jauh, karena langit masih terlihat lewat lengkungnya */
export const menaraTertutup = (x: number, y: number, z: number) => diRuangDasar(x, y, z, RUANG.mataf, RUANG.luar) || diRuangAtas(x, y, z, RUANG.menaraAtas, RUANG.luarAtas)
/** dari ujung ruang salat lantai atas, dinding sekeliling Mataf tertutup lantai dan deret relung */
export const dindingMatafTertutup = (x: number, y: number, z: number) => diRuangAtas(x, y, z, RUANG.dindingMataf)
