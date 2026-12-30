import { CHAPTERS } from '../logic/journey'
import type { Ukuran } from './beranda'

/**
 * Film pendek pembuka tiap bab perjalanan: dua adegan tanpa suara dan tanpa teks, dirender dari model simulator ini sendiri lalu dirangkai
 * Remotion (tools/bab/README.md). Ganti nama foldernya bila isinya diganti, karena disimpan lama oleh peramban.
 */
export const FOLDER_BAB = '/assets/bab/v1'
export const filmBabUrl = (id: string, u: Ukuran) => `${FOLDER_BAB}/${id}-${u}.mp4`
export const sampulBabUrl = (id: string, u: Ukuran) => `${FOLDER_BAB}/${id}-${u}.webp`
/** isi kedua adegan, dibacakan pembaca layar */
export const FILM_BAB: Record<string, string> = {
  c1: 'Ruang bagasi bandara Madinah, lalu pelataran berpayung Masjid Nabawi dari ketinggian',
  c2: 'Berjalan di bawah payung pelataran Masjid Nabawi, lalu mendekati Mihrab Nabawi di Raudhah',
  c3: 'Masjid Quba dari jalan, lalu halaman dalamnya',
  c4: 'Masjid Dzul Hulaifah di Bir Ali dengan jamaah berihram di halamannya',
  c5: 'Lorong bus rombongan, lalu Masjidil Haram dan menara jam dari ketinggian',
  c6: 'Menara Abraj Al-Bait dari pelataran, lalu lobi hotel',
  c7: "Gerbang Raja Abdulaziz, lalu Ka'bah dilihat dari lantai atas",
  c8: "Jamaah tawaf mengelilingi Ka'bah, lalu lorong sa'i",
}
/** nomor bab untuk judul, mulai dari 1 */
export const nomorBab = (id: string) => CHAPTERS.findIndex((c) => c.id === id) + 1
