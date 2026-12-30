import { MATAF_POLY, type Pt } from './haram'
import { MATAF_Y } from './turunMataf'

/**
 * Dinding di sekeliling pelataran Mataf: satu lengkung besar per ±15 m, dari lantai Mataf sampai teras, melewati dua lantai sekaligus.
 * Letak dan jaraknya dari foto udara 2019 (F3). Isi lengkungnya dari gambar berwarna kiriman pemilik (F12): sepasang lengkung di lantai dasar,
 * empat jendela bertingkat (rendah, tinggi, tinggi, rendah) di atasnya, kerawang batu, atap menjorok berkotak kerawang, dan tiang lampu. docs/RISET-FASAD.md.
 * Semua ukuran selain jarak ±15 m PERKIRAAN dari perbandingan di gambar. Di foto 2019 sisi timur masih berbukaan persegi; di sini disamakan dengan F11.
 */
export const DINDING = {
  /** jarak pilar yang dituju */ petak: 15.1,
  /** setengah lebar dan setengah tebal pilar */ pilar: 1.5, tebal: 0.75,
  /** awal lengkung, puncaknya, dan sisi atas dinding (= teras) */ awal: 5.05, puncak: 9.2, atas: 10.5,
  /** balok di lantai dasar, dan pagar kerawang di atasnya (pembatas tepi) */ balok: { y0: -0.9, y1: 0.02, tebal: 0.3, pagar: 1.1 },
  /** dinding isi lengkung: letak muka belakang dan depannya */ isi: { d0: -0.25, d1: 0.15 },
  /** sepasang lengkung lantai dasar: pusat dan setengah lebar (bagian dari setengah bentang), awal lengkung dan puncak */ pasang: { x: 0.47, hw: 0.385, awal: 2, puncak: 4.15 },
  /** empat jendela di atasnya: [pusat, awal lengkung, puncak], setengah lebar, dan sisi bawah */ jendela: { at: [[-0.5, 6.55, 7.5], [-0.166, 7.15, 8.15], [0.166, 7.15, 8.15], [0.5, 6.55, 7.5]], hw: 0.128, y0: 5.4 },
  /** atap yang menjorok ke arah Mataf: tinggi langit-langitnya di dinding dan di tepi, tinggi bibirnya, dan panjang jorokannya */ talang: { y0: 9.35, y1: 9.55, y2: 9.95, dalam: 2.95, luar: 3.6 },
  /** pagar tipis di tepi atap itu, dan tiang lampunya (satu per pilar) */ tepi: { d: 3.45, h: 1.15 }, lampu: { d: 2.7, h: 5.4 },
  /** medali bundar di antara lengkung; dibiarkan kosong karena di aslinya berisi kaligrafi */ medali: { r: 0.62, y: 8.05 },
} as const

/** letak pilar (m dari ujung awal sisi) pada sisi yang pembagian ratanya jatuh di jalur jalan kaki; digeser supaya jalur tetap di dalam bukaan */
const BATAS_KHUSUS: Record<number, (L: number) => number[]> = {
  1: (L) => [0, L / 2, L],
  5: (L) => [0, 18.3, 31.5, 44.7, (44.7 + L) / 2, L],
  6: (L) => [0, 17.4, 34.8, L],
  7: (L) => [0, L / 4, L / 2, (3 * L) / 4, L],
  8: (L) => [0, L / 2, L],
}
/** satu sisi dinding: ujungnya, arah memanjang `u`, arah ke Mataf `n`, letak pilar, dan serong di kedua ujungnya (geser memanjang per meter ke arah Mataf) */
export interface SisiMataf { a: Pt; L: number; u: Pt; n: Pt; batas: number[]; serong: [number, number] }
const N = MATAF_POLY.length
const ARAH = MATAF_POLY.map((a, i) => { const b = MATAF_POLY[(i + 1) % N], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { L, u: [(b[0] - a[0]) / L, (b[1] - a[1]) / L] as Pt } })
/** serong di titik sudut ke-i: tangen setengah sudut belok, positif di sudut cembung; dibatasi di sudut yang sangat lancip */
const serong = (i: number) => {
  const p = ARAH[(i + N - 1) % N].u, q = ARAH[i % N].u, belok = Math.atan2(q[0] * p[1] - q[1] * p[0], p[0] * q[0] + p[1] * q[1])
  return Math.max(-1.5, Math.min(1.2, Math.tan(belok / 2)))
}
/** urutan MATAF_POLY berlawanan jarum jam dilihat dari atas, jadi arah ke Mataf selalu di kiri arah jalan */
export const SISI_MATAF: SisiMataf[] = MATAF_POLY.map((a, i) => {
  const { L, u } = ARAH[i], n = Math.max(1, Math.round(L / DINDING.petak))
  return { a, L, u, n: [u[1], -u[0]], batas: BATAS_KHUSUS[i]?.(L) ?? Array.from({ length: n + 1 }, (_, k) => (k * L) / n), serong: [serong(i), serong(i + 1)] }
})
export const titikSisi = ({ a, u, n }: SisiMataf, s: number, d = 0): Pt => [a[0] + u[0] * s + n[0] * d, a[1] + u[1] * s + n[1] * d]

/** tapak satu pilar untuk tabrakan: pusat, arah, setengah lebar dan setengah tebal */
export interface PilarMataf { x: number; z: number; ry: number; hw: number; hd: number }
/** pilar di tengah sisi, dan setengah pilar di kedua ujungnya (dua sisi yang bertemu saling melengkapi) */
export const pilarMataf = (): PilarMataf[] => SISI_MATAF.flatMap((k) => k.batas.map((s): PilarMataf => {
  const w = DINDING.pilar, ujung = s === 0 ? w / 2 : s === k.L ? -w / 2 : 0, [x, z] = titikSisi(k, s + ujung)
  return { x, z, ry: -Math.atan2(k.u[1], k.u[0]), hw: ujung ? w / 2 : w, hd: DINDING.tebal }
}))
/** titik tengah semua pilar; satu di tiap sudut Mataf */
export const arcadeColumns = (): Pt[] => SISI_MATAF.flatMap((k) => k.batas.slice(0, -1).map((s) => titikSisi(k, s)))
export const DASAR_DINDING = MATAF_Y

/** sisi yang di belakangnya teras lantai atas; di sisi lain tepi Mataf dibatasi pagar ruang salat lantai atas */
export const SISI_TERAS = [2, 3, 4, 5, 6, 7, 8] as const
/** bagian teras yang menjorok di atas Mataf: empat sudut lantainya, dari dinding ke tepi */
export const tepiTeras = (): { a: Pt; b: Pt; A: Pt; B: Pt }[] => SISI_TERAS.map((i) => { const k = SISI_MATAF[i], d = DINDING.tepi.d; return { a: k.a, b: MATAF_POLY[(i + 1) % N], A: titikSisi(k, d * k.serong[0], d), B: titikSisi(k, k.L - d * k.serong[1], d) } })
