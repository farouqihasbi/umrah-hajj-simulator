import type { Pt } from './haram'

/**
 * Tangga dan ramp Masjidil Haram (lantai dasar ⇄ lantai atas 9,8 m). Keduanya bidang miring yang benar-benar dipijak:
 * pemain berjalan sendiri naik dan turun, tidak dipindahkan seperti di eskalator.
 * LETAKNYA PENEMPATAN SIMULASI di lajur bebas tiang, bukan lokasi tangga dan ramp yang sebenarnya.
 *  - tangga: di teras barat, di sebelah timur lift; muncul lewat lubang di pelat teras.
 *  - ramp: di ruang shalat barat, dari arah Gerbang Umrah ke dekat teras; muncul lewat lubang di pelat lantai 2.
 *    Kemiringannya 1:7 (8,1°): lebih landai daripada tangga, tetapi lebih curam daripada ramp kursi roda yang lazim (1:12).
 */
/** tinggi lantai atas: 9,80 m menurut Saudipedia (tinggi lantai dasar sayap Raja Fahd); lantai atas dan teras dibuat satu ketinggian */
export const UPPER_H = 9.8
/** tebal pelat lantai atas */
export const SLAB_T = 0.6
/** tinggi bebas yang disisakan di atas kepala: lubang pelat dimulai sejak jarak bidang miring ke bawah pelat kurang dari ini */
export const HEADROOM = 2.6

export interface Incline {
  id: 'tangga' | 'ramp'; name: string
  /** titik tengah tepi bawah (di lantai dasar) dan tepi atas (di lantai atas) */
  bottom: Pt; top: Pt
  width: number
  /** pelat lantai atas yang dilubangi */
  slab: 'teras' | 'lantai2'
}
export const INCLINES: Incline[] = [
  { id: 'tangga', name: 'Tangga teras barat', bottom: [-76.5, 20.5], top: [-76.5, 37.5], width: 3.2, slab: 'teras' },
  { id: 'ramp', name: 'Ramp ruang shalat barat', bottom: [-160, 31.5], top: [-93, 31.5], width: 3.4, slab: 'lantai2' },
]
export const incline = (id: Incline['id']) => INCLINES.find((i) => i.id === id)!

export const runOf = (i: Incline) => Math.hypot(i.top[0] - i.bottom[0], i.top[1] - i.bottom[1])
/** sudut kemiringan (radian) */
export const slopeOf = (i: Incline) => Math.atan2(UPPER_H, runOf(i))
/** letak sebuah titik terhadap bidang miring: t = 0 di tepi bawah sampai 1 di tepi atas, s = jarak ke sumbu tengah */
export function along(i: Incline, x: number, z: number): { t: number; s: number } {
  const run = runOf(i), ux = (i.top[0] - i.bottom[0]) / run, uz = (i.top[1] - i.bottom[1]) / run, dx = x - i.bottom[0], dz = z - i.bottom[1]
  return { t: (dx * ux + dz * uz) / run, s: Math.abs(dx * -uz + dz * ux) }
}
/** tinggi permukaan bidang miring di titik (x, z), atau null bila titik itu di luar tapaknya */
export function inclineHeight(i: Incline, x: number, z: number): number | null {
  const { t, s } = along(i, x, z)
  return t < 0 || t > 1 || s > i.width / 2 ? null : t * UPPER_H
}
/** empat sudut persegi di sepanjang sumbu bidang miring, dari t0 sampai t1, selebar `width + 2*pad` */
export function rect(i: Incline, t0: number, t1: number, pad = 0): Pt[] {
  const run = runOf(i), ux = (i.top[0] - i.bottom[0]) / run, uz = (i.top[1] - i.bottom[1]) / run, h = i.width / 2 + pad
  const at = (t: number, s: number): Pt => [i.bottom[0] + ux * run * t - uz * s, i.bottom[1] + uz * run * t + ux * s]
  return [at(t0, -h), at(t1, -h), at(t1, h), at(t0, h)]
}
/** bagian (0..1) tempat lubang pelat dimulai: sejak tinggi bebas di bawah pelat kurang dari HEADROOM */
export const holeStart = (i: Incline) => Math.max(0, (UPPER_H - SLAB_T - HEADROOM) / UPPER_H - 0.5 / runOf(i))
/** lubang di pelat lantai atas (persegi) tempat bidang miring muncul */
export const holeOf = (i: Incline): Pt[] => rect(i, holeStart(i), 1, 0.15)
export const holesIn = (slab: Incline['slab']): Pt[][] => INCLINES.filter((i) => i.slab === slab).map(holeOf)
/** titik di lantai atas berada di dalam salah satu lubang? */
export function inHole(x: number, z: number): boolean {
  return INCLINES.some((i) => { const { t, s } = along(i, x, z); return t >= holeStart(i) && t <= 1 && s <= i.width / 2 + 0.15 })
}
/** pagar di sekeliling lubang pada lantai atas: dua sisi panjang dan sisi ujung bawah; sisi puncak terbuka (tempat pemain melangkah keluar) */
export function holeRails(i: Incline): [Pt, Pt][] {
  const [a, b, c, d] = rect(i, holeStart(i), 1, 0.3)
  return [[a, b], [d, c], [a, d]]
}
