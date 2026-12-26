import type { Pt } from './haram'
import { ROOF_H, UPPER_H, fromFahd } from './fahd'
import { KA_LANES } from './perluasanDasar'
import { MATAF_Y, TURUN, type Turun } from './turunMataf'

/**
 * Tangga dan ramp Masjidil Haram (lantai dasar ⇄ lantai atas 9,8 m). Keduanya bidang miring yang benar-benar dipijak:
 * pemain berjalan sendiri naik dan turun, tidak dipindahkan seperti di eskalator.
 *  - tangga Raja Fahd: dua ruang tangga berbentuk U di kiri-kanan Gerbang Raja Fahd (nomor 80 di peta untuk yang selatan). LETAK DAN BENTUKNYA DARI PETA
 *    (OpenStreetMap, way 948830361–948830370): ruas pertama naik menjauhi gerbang sampai bordes di setengah tinggi, ruas kedua berbalik ke lantai atas.
 *    Peta menggambar dua ruas lagi tepat di atasnya, dari lantai atas ke atap (tingkat 1 → 1,5 → 2: way 948830318, 948830320, 948830361, 948830363).
 * Tangga teras dan ramp di bawah ini PENEMPATAN SIMULASI di lajur bebas tiang, bukan lokasi yang sebenarnya.
 *  - tangga: di teras barat, di sebelah timur lift; muncul lewat lubang di pelat teras.
 *  - ramp: di ruang shalat barat, dari arah Gerbang Umrah ke dekat teras; muncul lewat lubang di pelat lantai 2.
 *    Kemiringannya 1:7 (8,1°): lebih landai daripada tangga, tetapi lebih curam daripada ramp kursi roda yang lazim (1:12).
 */
export { UPPER_H }
/** tebal pelat lantai atas */
export const SLAB_T = 0.6
/** tinggi bebas yang disisakan di atas kepala: lubang pelat dimulai sejak jarak bidang miring ke bawah pelat kurang dari ini */
export const HEADROOM = 2.6

export interface Incline {
  id: 'tangga' | 'ramp' | `fahd_${'s' | 'u'}${1 | 2 | 3 | 4}` | Turun['id'] | `ka_${string}`; name: string; kind: 'tangga' | 'ramp' | 'eskalator'
  /** eskalator: arah jalannya */ arah?: Turun['arah']
  /** titik tengah tepi bawah dan tepi atas, dan tinggi keduanya (0 = lantai dasar) */
  bottom: Pt; top: Pt
  h0: number; h1: number
  width: number
  /** pelat yang dilubangi tempat ruas ini muncul; null bila ruas ini berhenti di bordes di bawahnya */
  slab: 'teras' | 'lantai2' | 'atap' | 'dasar' | 'perluasan' | null
}
/**
 * Ruang tangga Raja Fahd dalam kerangka sayap: `a0` kaki dan `a1` tepi bordes (jarak dari sumbu gerbang), `b1` dan `b2` sumbu ruas pertama dan kedua.
 * Di peta: a 15,4 sampai 27,1; ruas pertama b 7,1–7,9, ruas kedua b 12,4–13,7. Tinggi satu ruas 4,9 m, jadi kemiringannya 22,7°.
 * `land`: panjang bordes (perkiraan, sampai garis dinding).
 */
export const FAHD_STAIR = { a0: 15.4, a1: 27.1, b1: 8, b2: 12.6, width: 3.2, land: 3.2 } as const
/** kedua tingkat ruang tangga itu: dari lantai dasar ke lantai atas, lalu dari lantai atas ke atap; `mid`: tinggi bordesnya */
export const FAHD_RISES = [{ h0: 0, mid: UPPER_H / 2, h1: UPPER_H }, { h0: UPPER_H, mid: (UPPER_H + ROOF_H) / 2, h1: ROOF_H }] as const
const fahdFlights = (['s', 'u'] as const).flatMap((k) => FAHD_RISES.flatMap(({ h0, mid, h1 }, r): Incline[] => {
  const s = k === 's' ? 1 : -1, F = FAHD_STAIR, name = `Tangga Gerbang Raja Fahd (sisi ${s > 0 ? 'selatan' : 'utara'})`
  return [
    { id: `fahd_${k}${r ? 3 : 1}`, name, kind: 'tangga', bottom: fromFahd(s * F.a0, F.b1), top: fromFahd(s * F.a1, F.b1), h0, h1: mid, width: F.width, slab: null },
    { id: `fahd_${k}${r ? 4 : 2}`, name, kind: 'tangga', bottom: fromFahd(s * F.a1, F.b2), top: fromFahd(s * F.a0, F.b2), h0: mid, h1, width: F.width, slab: r ? 'atap' : 'lantai2' },
  ]
}))
/**
 * Bordes setengah tinggi tiap ruang tangga: segi lima yang memuat ujung kedua ruas dan mengikuti garis fasad di sudut luarnya (dinding sayap
 * miring di sana), dan pagar di celah antara kedua ruas serta di dua sisi yang tidak menempel dinding.
 */
export function fahdLanding(s: 1 | -1): { poly: Pt[]; rails: [Pt, Pt][] } {
  const F = FAHD_STAIR, h = F.width / 2, a2 = F.a1 + F.land, at = (a: number, b: number) => fromFahd(s * a, b), b0 = F.b1 - h, b9 = F.b2 + h
  return {
    poly: [at(F.a1, b0), at(F.a1 + 0.5, b0 + 0.15), at(a2, b0 + 1.55), at(a2, b9), at(F.a1, b9)],
    rails: [[at(F.a1, F.b1 + h + 0.1), at(F.a1, F.b2 - h - 0.1)], [at(a2 - 0.1, b0 + 1.6), at(a2 - 0.1, b9 - 0.1)], [at(a2 - 0.1, b9 - 0.1), at(F.a1, b9 + 0.1)]],
  }
}
export const INCLINES: Incline[] = [
  { id: 'tangga', name: 'Tangga teras barat', kind: 'tangga', h0: 0, h1: UPPER_H, bottom: [-76.5, 20.5], top: [-76.5, 37.5], width: 3.2, slab: 'teras' },
  { id: 'ramp', name: 'Ramp ruang shalat barat', kind: 'ramp', h0: 0, h1: UPPER_H, bottom: [-160, 31.5], top: [-93, 31.5], width: 3.4, slab: 'lantai2' },
  ...fahdFlights,
  // jalan turun ke lantai Mataf (config/turunMataf.ts), muncul lewat lubang di lantai dasar
  ...TURUN.map((q): Incline => ({ id: q.id, name: q.name, kind: q.arah ? 'eskalator' : 'tangga', arah: q.arah, h0: MATAF_Y, h1: 0, bottom: q.foot, top: q.top, width: q.width, slab: 'dasar' })),
  // eskalator Perluasan Raja Abdullah ke lantai atasnya sendiri (config/perluasanDasar.ts)
  ...KA_LANES.map((q): Incline => ({ id: q.id, name: q.name, kind: 'eskalator', arah: q.arah, h0: 0, h1: UPPER_H, bottom: q.foot, top: q.top, width: q.width, slab: 'perluasan' })),
]
/** jalan turun ke lantai Mataf saja */
export const DOWN = INCLINES.filter((i) => i.slab === 'dasar')
/** eskalator di Perluasan Raja Abdullah */
export const KA_INCLINES = INCLINES.filter((i) => i.slab === 'perluasan')
export const incline = (id: Incline['id']) => INCLINES.find((i) => i.id === id)!

export const runOf = (i: Incline) => Math.hypot(i.top[0] - i.bottom[0], i.top[1] - i.bottom[1])
/** sudut kemiringan (radian) */
export const slopeOf = (i: Incline) => Math.atan2(i.h1 - i.h0, runOf(i))
/** letak sebuah titik terhadap bidang miring: t = 0 di tepi bawah sampai 1 di tepi atas, s = jarak ke sumbu tengah */
export function along(i: Incline, x: number, z: number): { t: number; s: number } {
  const run = runOf(i), ux = (i.top[0] - i.bottom[0]) / run, uz = (i.top[1] - i.bottom[1]) / run, dx = x - i.bottom[0], dz = z - i.bottom[1]
  return { t: (dx * ux + dz * uz) / run, s: Math.abs(dx * -uz + dz * ux) }
}
/** tinggi permukaan bidang miring di titik (x, z), atau null bila titik itu di luar tapaknya */
export function inclineHeight(i: Incline, x: number, z: number): number | null {
  const { t, s } = along(i, x, z)
  return t < -1e-6 || t > 1 + 1e-6 || s > i.width / 2 ? null : i.h0 + t * (i.h1 - i.h0)
}
/** empat sudut persegi di sepanjang sumbu bidang miring, dari t0 sampai t1, selebar `width + 2*pad` */
export function rect(i: Incline, t0: number, t1: number, pad = 0): Pt[] {
  const run = runOf(i), ux = (i.top[0] - i.bottom[0]) / run, uz = (i.top[1] - i.bottom[1]) / run, h = i.width / 2 + pad
  const at = (t: number, s: number): Pt => [i.bottom[0] + ux * run * t - uz * s, i.bottom[1] + uz * run * t + ux * s]
  return [at(t0, -h), at(t1, -h), at(t1, h), at(t0, h)]
}
/** tinggi pelat di atas sebuah ruas: lantai dasar untuk jalan turun ke Mataf, lantai atas, atau atap untuk ruas yang berpijak di lantai atas */
export const slabY = (i: Incline) => (i.h1 <= 0 ? 0 : i.h1 > UPPER_H ? ROOF_H : UPPER_H)
/** bagian (0..1) tempat lubang pelat dimulai: sejak tinggi bebas di bawah pelat kurang dari HEADROOM */
export const holeStart = (i: Incline) => Math.max(0, (slabY(i) - SLAB_T - HEADROOM - i.h0) / (i.h1 - i.h0) - 0.5 / runOf(i))
/** lubang di pelat (persegi) tempat bidang miring muncul */
export const holeOf = (i: Incline): Pt[] => rect(i, holeStart(i), 1, 0.15)
export const holesIn = (slab: Incline['slab']): Pt[][] => INCLINES.filter((i) => i.slab === slab).map(holeOf)
/** titik di pelat setinggi `y` (lantai dasar, lantai atas, atau atap) berada di dalam salah satu lubang? */
export function inHole(x: number, z: number, y: number = UPPER_H): boolean {
  return INCLINES.some((i) => { if (!i.slab || slabY(i) !== y) return false; const { t, s } = along(i, x, z); return t >= holeStart(i) && t < 0.999 && s <= i.width / 2 + 0.15 })
}
/** pagar di sekeliling lubang pada lantai atas: dua sisi panjang dan sisi ujung bawah; sisi puncak terbuka (tempat pemain melangkah keluar) */
export function holeRails(i: Incline): [Pt, Pt][] {
  const [a, b, c, d] = rect(i, holeStart(i), 1, 0.3)
  return [[a, b], [d, c], [a, d]]
}
