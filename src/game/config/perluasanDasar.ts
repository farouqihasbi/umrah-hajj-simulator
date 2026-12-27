import { UPPER_H } from './fahd'
import type { Pt } from './haram'

/**
 * Perluasan Raja Abdullah: kerangka kutub, halaman, kubah, eskalator dan lift. Data murni tanpa impor balik ke haram.ts, supaya tangga
 * (config/haramStairs.ts) dan lift (logic/haramLift.ts) bisa memakainya; denah tiang, pintu dan jembatannya di config/perluasan.ts.
 *  - DARI PETA (OpenStreetMap, diambil 2026-12-26): halaman, kubah, eskalator dan poros gedung semuanya berpusat di Ka'bah dan jatuh pada kelipatan
 *    sudut `KA_U`. Aawsat 4793371 menyebut hal yang sama: susunan melingkar dengan Ka'bah sebagai pusat, poros-poros radial, dan satuan yang berulang.
 *    Karena itu denah disusun dalam koordinat kutub; perluasanDasar.test.ts membandingkannya dengan titik-titik peta (selisih paling besar 2 m).
 *  - PERKIRAAN: jarak dan ukuran tiang, lebar lorong kehormatan, tinggi tiap lantai (peta hanya menyebut jembatan mulai 9,5 m, atap 35,5 m dan 42 m).
 */
/** arah poros kehormatan (Gerbang Raja Abdullah → Ka'bah), derajat dari utara ke barat */
export const KA_AXIS = 33.7
/** satuan sudut kisi (derajat) */
export const KA_U = 8.3 / 6
/** titik pada jarak `r` dari Ka'bah, sudut `a` (derajat, + ke barat) dari poros kehormatan, digeser lurus `s` meter tegak lurus jari-jari (+ ke barat) */
export function kutub(r: number, a = 0, s = 0): Pt {
  const t = ((KA_AXIS + a) * Math.PI) / 180, S = Math.sin(t), C = Math.cos(t)
  return [-r * S - s * C, -r * C + s * S]
}
/** putaran benda yang +z lokalnya menghadap Ka'bah pada sudut `a`; +x lokalnya ke timur */
export const kaRy = (a: number) => ((KA_AXIS + a) * Math.PI) / 180
/** letak titik terhadap jari-jari bersudut `a`: jarak sepanjang jari-jari dan geseran ke barat */
export function terhadap(a: number, x: number, z: number): { r: number; s: number } {
  const t = ((KA_AXIS + a) * Math.PI) / 180, S = Math.sin(t), C = Math.cos(t)
  return { r: -x * S - z * C, s: -x * C + z * S }
}

/** tinggi (m): lantai atas = lantai atas masjid lama (jembatannya datar), plafonnya, lantai atap luar dan atap tingkat atas */
export const KA_Y = { upper: UPPER_H, ceil: UPPER_H - 0.6, ceil2: 20.1, step: 35.5, top: 42 } as const

export interface Court { a: number; r: number }
/** dua belas halaman dalam berkubah kaca geser: enam arah, dua cincin (peta; Al-Watan 1123402: 28,5 × 17 m, dua belas buah) */
export const COURTS: Court[] = [-28.92, -20.78, -9.07, 9.07, 20.78, 28.92].flatMap((a) => [283.2, 323].map((r) => ({ a, r })))
/** setengah ukuran atap kacanya (peta) dan setengah bukaan lantainya, sedikit lebih kecil supaya tiang tepinya berdiri di lantai */
export const COURT = { gu: 14, gv: 7.7, u: 12.6, v: 7.2 } as const
export const courtRect = (c: Court, u: number = COURT.u, v: number = COURT.v): Pt[] => [kutub(c.r - v, c.a, -u), kutub(c.r - v, c.a, u), kutub(c.r + v, c.a, u), kutub(c.r + v, c.a, -u)]
/** kubah geser utama di atas lorong kehormatan: pusat, setengah sisi bukaan perseginya, tinggi awal sisi dalamnya (garis tengah luar 36 m, tinggi dalam 25 m: Al-Watan 1123402) */
export const KA_DOME = { r: 307.8, half: 18.5, y: 25.2, R: 19 } as const
/** empat kubah tetap di atas ruang tengah (garis tengah 16,6 m), hanya terlihat dari luar */
export const KA_SMALL: Court[] = [-28.95, -20.7, 20.7, 28.95].map((a) => ({ a, r: 304 }))
/** ruang kosong lorong kehormatan: setengah lebar, dan jarak ujung-ujungnya dari Ka'bah */
export const NAVE = { half: 9, r0: 216, r1: 382, col: 11 } as const

/** delapan kelompok eskalator lantai dasar ⇄ lantai atas. Letak, arah dan panjang mendatar 14,3 m dari peta; di permainan 15 m (`KA_ESC_RUN`) karena lantainya naik ke 10,5 m. Naik dan turunnya ditentukan simulasi (lajur kanan) */
export const KA_ESC: { id: string; name: string; a: number; r: number }[] = [
  ...[-34.9, -14.9, 14.9, 34.9].flatMap((a, i) => [235.4, 315].map((r, j) => ({ id: `${['tt', 't', 'b', 'bb'][i]}${j + 1}`, name: `Eskalator perluasan utara, sisi ${i < 2 ? 'timur' : 'barat'} ${j ? '(luar)' : '(dalam)'}`, a, r }))),
]
export const KA_ESC_RUN = 15
const LANE = { off: 1.3, w: 2.1 } as const
export interface KaLane { id: `ka_${string}`; name: string; foot: Pt; top: Pt; width: number; arah: 'naik' | 'turun' }
export const KA_LANES: KaLane[] = KA_ESC.flatMap((g) => (['naik', 'turun'] as const).map((arah): KaLane => {
  const s = arah === 'naik' ? LANE.off : -LANE.off
  return { id: `ka_${g.id}_${arah}`, name: g.name, foot: kutub(g.r + KA_ESC_RUN, g.a, s), top: kutub(g.r, g.a, s), width: LANE.w, arah }
}))
/** dekat salah satu kelompok eskalator: `pad` ke samping, `ends` di kedua ujungnya */
export const nearKaEsc = (x: number, z: number, pad: number, ends = pad) => KA_ESC.some((g) => { const { r, s } = terhadap(g.a, x, z); return Math.abs(s) < LANE.off + LANE.w / 2 + pad && r > g.r - ends && r < g.r + KA_ESC_RUN + ends })

/** lift lantai dasar ⇄ lantai atas. Al-Watan 1178244 menyebut 28 lift tanpa letaknya, jadi satu lift ini PENEMPATAN SIMULASI, supaya kursi roda sampai ke lantai atas */
const LIFT_A = 6 * KA_U, LIFT_R = 258
export const KA_LIFT = (() => {
  const at = kutub(LIFT_R, LIFT_A), q = kutub(LIFT_R, LIFT_A, -1), door: Pt = [q[0] - at[0], q[1] - at[1]], h = 1.4
  return { at, door, stand: kutub(LIFT_R, LIFT_A, -2.8), shaft: [kutub(LIFT_R - h, LIFT_A, -h), kutub(LIFT_R - h, LIFT_A, h), kutub(LIFT_R + h, LIFT_A, h), kutub(LIFT_R + h, LIFT_A, -h)] as Pt[] }
})()

/**
 * titik belok jalur orang di lantai atas, untuk satu sisi lorong kehormatan (1 barat, -1 timur): dari puncak eskalator dalam ke area karpet, lalu ke balkon di sisi kubah.
 * Semua ruasnya berjalan di tengah antara dua deret tiang (haramNav.test.ts), dan jauh dari lubang eskalator serta poros lift.
 */
export const kaAtas = (side: 1 | -1) => {
  const p = (r: number, k: number) => kutub(r, side * k * KA_U)
  return { jembatan: p(228, 10), depan: p(210, 10), masuk: p(238, 8), saf: p(268, 8), minum: p(268, 4), lift: p(258, 4), halaman: p(288, 4), belok: p(298, 3.5), kubah: p(308, 3.5), pandang: kutub(KA_DOME.r, 0, side * 22) }
}
