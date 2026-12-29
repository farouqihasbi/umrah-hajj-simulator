import type { Mode } from '../state/store'
import { MADINAH, MAKKAH, jamSaudi, waktuMatahari } from './matahari'
import { ikutJamSaudi } from './suasana'

/**
 * Saat adzan berkumandang. Waktunya DIHITUNG dari letak matahari dengan ketentuan Umm al-Qura (Subuh 18,5°, Isya 90 menit setelah
 * Magrib dan 120 menit di bulan Ramadan), bukan disalin dari jadwal resmi; bisa berbeda beberapa menit dari jadwal masjid.
 */
export const SALAT = ['subuh', 'zuhur', 'asar', 'magrib', 'isya'] as const
export type Salat = (typeof SALAT)[number]
export const NAMA_SALAT: Record<Salat, string> = { subuh: 'Subuh', zuhur: 'Zuhur', asar: 'Asar', magrib: 'Magrib', isya: 'Isya' }
export type Kota = 'makkah' | 'madinah'
export const NAMA_KOTA: Record<Kota, string> = { makkah: 'Makkah', madinah: 'Madinah' }
/** `contoh` = diputar dari pengaturan, bukan karena waktunya masuk */
export interface Azan { salat: Salat; kota: Kota; contoh?: boolean; selesai?: boolean; /** peramban menolak memutar sebelum layar disentuh */ tahan?: boolean; /** berkas suara tidak bisa dimuat */ gagal?: boolean }

const HIJRI = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { month: 'numeric', timeZone: 'Asia/Riyadh' })
/** bulan hijriah (1..12) menurut kalender Umm al-Qura di perangkat; perangkat tanpa kalender itu dianggap di luar Ramadan */
export function bulanHijriah(d: Date): number {
  if (!HIJRI.resolvedOptions().calendar.startsWith('islamic')) return 0
  return Number(HIJRI.formatToParts(d).find((p) => p.type === 'month')?.value) || 0
}
/** jam Saudi (pecahan) kelima adzan pada hari itu, dibulatkan ke atas ke menit penuh */
export function waktuAdzan(d: Date, kota: Kota): Record<Salat, number> {
  // dihitung dari tengah hari Saudi, supaya hasilnya tetap sepanjang hari itu
  const w = waktuMatahari(new Date(d.getTime() + (12 - jamSaudi(d)) * 3600000), kota === 'makkah' ? MAKKAH : MADINAH), m = (j: number) => Math.ceil(j * 60) / 60
  return { subuh: m(w.fajar), zuhur: m(w.zawal), asar: m(w.asar), magrib: m(w.terbenam), isya: m(w.terbenam) + (bulanHijriah(d) === 9 ? 2 : 1.5) }
}
/** pemain yang datang selambatnya sekian menit setelah waktunya masuk masih mendengar adzan */
export const TELAT = 3
/** adzan yang waktunya masuk dalam `TELAT` menit terakhir; null = tidak ada */
export function adzanSaat(d: Date, kota: Kota): Salat | null {
  const j = jamSaudi(d), w = waktuAdzan(d, kota)
  return SALAT.find((s) => j >= w[s] - 1e-6 && j < w[s] + TELAT / 60) ?? null
}
/** adzan berikutnya dan jam Saudinya */
export function adzanBerikut(d: Date, kota: Kota): { salat: Salat; jam: number } {
  const j = jamSaudi(d), w = waktuAdzan(d, kota), s = SALAT.find((x) => w[x] > j)
  return s ? { salat: s, jam: w[s] } : { salat: 'subuh', jam: waktuAdzan(new Date(d.getTime() + 86400000), kota).subuh }
}
/** tanda satu adzan pada satu hari, supaya tidak diulang setelah jeda atau berpindah tempat */
export const kunciAdzan = (d: Date, kota: Kota, s: Salat) => `${new Date(d.getTime() + 3 * 3600000).toISOString().slice(0, 10)}-${kota}-${s}`
/** kota tempat adzan terdengar: kawasan Masjidil Haram dan kota Madinah; null = di dalam gedung, kendaraan, bandara atau stasiun, dan mode yang waktunya mengikuti cerita */
export function kotaAdzan(mode: Mode, zone: string, madinah: boolean): Kota | null {
  if (!ikutJamSaudi(mode)) return null
  if (!madinah || zone === 'makkah') return 'makkah'
  return zone === 'city' ? 'madinah' : null
}
