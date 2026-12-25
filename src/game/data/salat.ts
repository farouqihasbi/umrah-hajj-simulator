import type { PrayStep } from './haramPrayer'

/**
 * Urutan gerakan pada klip `Salat` karakter utama (minifig.glb, dibuat `salat()` di tools/blender/build_human.py):
 * nama gerakan, detik mulai ditahan, detik selesai ditahan. Di antara dua baris badan sedang berpindah.
 * Iramanya dari "MUSLIM PRAYER ISLAM SALAH" karya sameka, CC BY 4.0 (docs/LISENSI-ASET.md).
 * PERAGAAN untuk belajar, bukan tuntunan tata cara shalat; urutan dan sikapnya BELUM DITINJAU pembimbing.
 */
export const SALAT_STEPS: [PrayStep, number, number][] = [
  ['qiyam', 0, 3.3], ['ruku', 4.7, 6], ['itidal', 7.4, 8], ['sujud', 9.4, 10.3], ['duduk', 11.4, 12.3], ['sujud', 13.4, 14.3],
  ['qiyam', 16, 19], ['ruku', 20.4, 21.6], ['itidal', 23, 23.6], ['sujud', 25, 26], ['duduk', 27, 28], ['sujud', 29, 30], ['tasyahud', 31, 37.7],
]
/** lama dua rakaat (detik), sama dengan lama klipnya */
export const SALAT_LEN = 37.7
/** gerakan yang sedang dikerjakan pada detik `t`; saat berpindah, gerakan yang dituju. Lewat dari akhir = tetap duduk */
export const salatStep = (t: number): PrayStep => (SALAT_STEPS.find(([, , end]) => t <= end) ?? SALAT_STEPS[SALAT_STEPS.length - 1])[0]
