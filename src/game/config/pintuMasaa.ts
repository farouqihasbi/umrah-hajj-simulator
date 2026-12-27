import { MEZ_Y } from './fahd'
import type { Pt } from './haram'
import { MASAA, MASAA_ANGLE, fromMasaa, toMasaa } from './world'

/**
 * Pintu bernomor di dinding timur Mas'a selain Gerbang An-Nabi (14), Bab As-Salam (config/haram.ts) dan Gerbang 16 (config/masaaUpper.ts), dan mezanin di belakang Pintu 15.
 *  - Nomor dan letak: OpenStreetMap (docs/peta/gerbang-osm.json, © kontributor OpenStreetMap, ODbL), diproyeksikan ke dinding permainan. Selisih sepanjang dinding paling besar 1 m
 *    (Pintu 22, digeser dari tiang), kecuali Pintu 15 yang digeser 3 m supaya jatuh di antara dua tiang. Di peta Pintu 20 dan 23 menjorok 7 sampai 8 m di luar dinding permainan.
 *  - Tingkat: peta menulis Pintu 17 di −1, seperti Pintu 14 dan Bab As-Salam; pelataran permainan rata, jadi ketiganya setinggi pelataran. Tingkat 13, 20, 21, 22, 23 tidak ditulis di peta.
 *  - Pintu 15: `level=0.5` di peta, dengan tangga luar (way 945831623). Tingginya disamakan dengan pintu lain di tingkat 0,5 (78 dan 80), yang PERKIRAAN.
 * PERKIRAAN: ukuran dan bentuk semua pintu, serta ukuran, bentuk dan susunan mezaninnya. Peta tidak memuat lantai di balik Pintu 15 dan ke mana ia bersambung, jadi mezanin
 * hanya dicapai lewat tangga luarnya.
 */
/** garis dinding timur (x lokal Mas'a) */
const X1 = MASAA.x1 + 0.5
export const PINTU_MASAA = { half: 1.4, h: 4.2, /** setengah lebar petak fasad yang diganti modul pintu */ petak: 2.25 } as const
export interface PintuMasaa { no: string; ar?: string; nama?: string; /** letak sepanjang z lokal */ z: number; /** titik di peta (dunia) */ peta: Pt; at: Pt; ry: number }
const pintu = (no: string, z: number, peta: Pt, nama?: string, ar?: string): PintuMasaa => ({ no, z, peta, nama, ar, at: fromMasaa(X1, z), ry: Math.PI / 2 + MASAA_ANGLE })
export const PINTU_TIMUR: PintuMasaa[] = [
  pintu('13', 64.6, [151.8, 62.1]),
  pintu('17', -48.25, [143.6, -50.6], 'Bab Ali', 'باب علي'),
  pintu('20', -172.3, [134.4, -174.4]),
  pintu('21', -216.8, [123.7, -217.9], 'Jembatan Bani Syaibah', 'باب جسر بني شيبة'),
  pintu('22', -241, [120.6, -242.9], 'Bab Bani Syaibah', 'باب بني شيبة'),
  pintu('23', -255.6, [125.7, -257.2]),
]
/** titik `keluar` meter di luar garis dinding (negatif: ke dalam) */
export const depanMasaa = (z: number, keluar: number): Pt => fromMasaa(X1 + keluar, z)

/** Pintu 15, tangga luarnya, dan mezanin di baliknya; semua x dan z dalam kerangka lokal Mas'a */
export const MEZ15 = {
  no: '15', y: MEZ_Y, slab: 0.4, z: 16, half: 1.4, h: 3.6, peta: [152.1, 16.2] as Pt,
  /** pelat mezanin: dari dinding timur ke arah lintasan sa'i, di antara tiang 4 dan 20 */ x0: 15.6, z0: 5, z1: 23,
  /** tangga luar tegak lurus dinding: bordes 2 m lalu ruas 10,5 m (26,6°), seperti tangga luar Pintu 78 dan 80; kakinya 1,4 m dari kaki tangga di peta */ bordes: 2, run: 10.5, lebar: 2.6,
} as const
const M = MEZ15, XB = X1 + M.bordes, E = M.lebar / 2
export const KAKI_15 = XB + M.run
/** ruas tangga (dunia) dari pelataran ke bordes */
export const TANGGA_15 = { bottom: fromMasaa(KAKI_15, M.z), top: fromMasaa(XB, M.z), h0: 0, h1: M.y, width: M.lebar, steps: true }
/** pelat datar [x0, x1, z0, z1]: mezanin di dalam, dan bordes di luar pintu */
export const PELAT_15: [number, number, number, number][] = [[M.x0, X1, M.z0, M.z1], [X1, XB, M.z - E - 0.2, M.z + E + 0.2]]
/** pagar: tiga sisi mezanin, dan kedua sisi bordes */
export const PAGAR_15: [Pt, Pt][] = [
  [[M.x0 + 0.1, M.z0 + 0.1], [M.x0 + 0.1, M.z1 - 0.1]], [[M.x0 + 0.1, M.z0 + 0.1], [X1 - 0.5, M.z0 + 0.1]], [[M.x0 + 0.1, M.z1 - 0.1], [X1 - 0.5, M.z1 - 0.1]],
  [[X1 + 0.5, M.z - E - 0.1], [XB, M.z - E - 0.1]], [[X1 + 0.5, M.z + E + 0.1], [XB, M.z + E + 0.1]],
]
/** penyangga bordes di pelataran; mezanin di dalam menumpang di dinding dan tiang tepi */
export const TIANG_15: Pt[] = [[XB - 0.3, M.z - E], [XB - 0.3, M.z + E]]
/** titik DUNIA berada di atas mezanin, bordes, atau tangga Pintu 15 */
export function diMezanin15(wx: number, wz: number, pad = 0): boolean {
  const [x, z] = toMasaa(wx, wz)
  return PELAT_15.some(([a, b, c, d]) => x > a - pad && x < b + pad && z > c - pad && z < d + pad) || (x >= XB && x < KAKI_15 && Math.abs(z - M.z) < E + 0.2 + pad)
}
/** bukaan di dinding timur: [z0, z1, y0, y1] */
export const BUKAAN_TIMUR: [number, number, number, number][] = [
  ...PINTU_TIMUR.map((p): [number, number, number, number] => [p.z - PINTU_MASAA.half, p.z + PINTU_MASAA.half, 0, PINTU_MASAA.h]), [M.z - M.half, M.z + M.half, M.y, M.y + M.h],
]
