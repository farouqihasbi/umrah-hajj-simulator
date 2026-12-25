import { BUS_STOP, QUBA_BUS, QUBA_ENTRY } from '../config/madinah'
import type { Pt, Step } from '../logic/mission'

/**
 * Misi "Hari Pertama di Madinah": bangun di kamar hotel → koridor → lift → lobi → bertemu Tour Leader →
 * mengikuti rombongan ke halte → naik bus ke Masjid Quba → penjelasan mutawwif → kembali ke hotel.
 */
export const H1 = {
  /** Tour Leader menunggu di lobi */
  tl: [-12, 232] as Pt,
  /** mutawwif menunggu di halaman dalam Masjid Quba */
  mutawwif: [634, 3074.5] as Pt,
  /** lobi → pintu hotel → zebra cross → halte bus */
  toBus: [[-12, 232], [-21, 222], [-21, 206], [-21, 160], [232, 158], [237, 161]] as Pt[],
  /** halte Quba → alun-alun → gerbang barat → halaman dalam */
  toQuba: [[552, 3142], [565, 3100], ...QUBA_ENTRY.slice(0, 3), [630, 3072]] as Pt[],
  /** titik turun bus di Quba dan di Masjid Nabawi */
  qubaStop: [548, 3140] as Pt, cityStop: [232, 154] as Pt,
}
const rev = (p: Pt[]): Pt[] => [...p].reverse()
export const H1_TO_HOTEL: Pt[] = rev(H1.toBus)
export const H1_FROM_QUBA: Pt[] = rev(H1.toQuba)

export const HARI1_STEPS: Step[] = [
  { id: 'bangun', zone: 'kamar', kind: 'interact', text: 'Bangun dan bersiap di kamar hotel', route: [[-1.2, 0.2]], prompt: 'Bangun dan bersiap',
    card: { title: 'Jadwal hari ini', body: 'Rombongan berkumpul di lobi bersama Tour Leader, lalu naik bus ke Masjid Quba. Tekan J kapan saja untuk melihat jadwal. Pintu kamar ada di sisi timur.' } },
  { id: 'koridor', zone: 'koridor', kind: 'reach', text: 'Keluar kamar ke koridor', route: [[-4, 0]] },
  { id: 'lift', zone: 'city', kind: 'reach', text: 'Naik lift di ujung koridor, turun ke lobi', route: [[-5, 242]] },
  { id: 'temutl', zone: 'city', kind: 'interact', text: 'Temui Tour Leader di lobi (yang membawa bendera)', route: [[H1.tl[0] + 1.4, H1.tl[1] + 1.6]], prompt: 'Bicara dengan Tour Leader' },
  { id: 'ikut', zone: 'city', kind: 'reach', text: 'Ikuti Tour Leader dan rombongan menuju halte bus', route: H1.toBus.slice(1),
    card: { title: 'Halte bus', body: 'Rombongan sudah lengkap. Tekan tombol interaksi di halte dan pilih Masjid Quba.' } },
  { id: 'naikbus', zone: 'city', kind: 'reach', radius: 8, text: 'Naik bus di halte: pilih Masjid Quba', route: [BUS_STOP, H1.qubaStop],
    card: { title: 'Tiba di Masjid Quba', body: 'Turun dari bus dan ikuti Tour Leader ke halaman dalam. Mutawwif menunggu di sana.' } },
  { id: 'mutawwif', zone: 'city', kind: 'interact', text: 'Ikuti rombongan ke halaman Masjid Quba dan temui mutawwif', route: [...H1.toQuba.slice(1), [H1.mutawwif[0] - 1.6, H1.mutawwif[1] + 1.4]], prompt: 'Dengarkan penjelasan mutawwif' },
  { id: 'pulangbus', zone: 'city', kind: 'reach', radius: 8, text: 'Ikuti rombongan kembali ke bus: pilih Masjid Nabawi', route: [...H1_FROM_QUBA.slice(1), QUBA_BUS, H1.cityStop],
    card: { title: 'Kembali di Madinah', body: 'Bus berhenti di halte dekat Masjid Nabawi. Ikuti Tour Leader kembali ke hotel.' } },
  { id: 'hotel', zone: 'city', kind: 'reach', text: 'Ikuti Tour Leader kembali ke hotel', route: H1_TO_HOTEL.slice(1),
    card: { title: 'Tiba di hotel', body: 'Kegiatan hari pertama selesai.' } },
]

/** lintasan dan sikap Tour Leader untuk tiap langkah misi */
export type LeadPlan = { path: Pt[]; mode: 'start' | 'walk' | 'end' }
export function leadPlan(stepId: string | null, playerZ: number): LeadPlan {
  const quba = playerZ > 1600
  switch (stepId) {
    case 'ikut': return { path: H1.toBus, mode: 'walk' }
    case 'naikbus': return quba ? { path: H1.toQuba, mode: 'start' } : { path: H1.toBus, mode: 'end' }
    case 'mutawwif': return { path: H1.toQuba, mode: 'walk' }
    case 'pulangbus': return quba ? { path: H1_FROM_QUBA, mode: 'walk' } : { path: H1_TO_HOTEL, mode: 'start' }
    case 'hotel': return { path: H1_TO_HOTEL, mode: 'walk' }
    // misi Ziarah Madinah: setelah Quba rombongan kembali ke bus, dan di akhir ziarah berjalan pulang ke hotel
    case 'qiblatain': return quba ? { path: H1_FROM_QUBA, mode: 'walk' } : { path: H1_TO_HOTEL, mode: 'start' }
    case 'pulang': return { path: H1_TO_HOTEL, mode: 'walk' }
    case null: return { path: H1_TO_HOTEL, mode: 'end' }
    default: return { path: H1.toBus, mode: 'start' }
  }
}

/** percakapan dengan NPC: teks pembuka dan pilihan jawaban. Isi sejarah memakai teks yang sudah ada di misi Quba */
export interface Talk { name: string; role: string; open: string; options: { q: string; a: string }[]; close: string }
export const TALKS: Record<string, Talk> = {
  tl: {
    name: 'Tour Leader', role: 'Pemimpin rombongan',
    open: 'Assalamu\'alaikum. Rombongan kita berangkat ke Masjid Quba pagi ini. Tetap dekat dengan bendera rombongan, ya.',
    options: [
      { q: 'Tanya jadwal hari ini', a: 'Berkumpul di lobi, jalan kaki ke halte, naik bus ke Masjid Quba, mendengar penjelasan mutawwif, lalu kembali ke hotel. Jadwal lengkap ada di tombol J.' },
      { q: 'Di mana titik kumpul?', a: 'Titik kumpul kita di lobi hotel ini, dan di halte bus setiap kali turun dari kendaraan. Kalau terpisah, kembali ke titik kumpul terakhir.' },
      { q: 'Bagaimana kalau saya tertinggal?', a: 'Saya akan berhenti dan menunggu sampai Anda terlihat lagi. Ikuti tiang cahaya hijau untuk menyusul rombongan.' },
    ],
    close: 'Ikuti Tour Leader',
  },
  mutawwif: {
    name: 'Mutawwif', role: 'Pembimbing ibadah',
    open: 'Masjid Quba adalah masjid pertama yang dibangun dalam Islam. Rasulullah ﷺ mendirikannya saat singgah di Quba dalam perjalanan hijrah, sebelum masuk ke Madinah.',
    options: [
      { q: 'Di mana ruang shalatnya?', a: 'Ruang shalat utama ada di sisi selatan, arah kiblat. Lepas alas kaki dan simpan di rak dekat gerbang.' },
      { q: 'Di mana saya bisa membaca lebih lanjut?', a: 'Di halaman dalam ada papan informasi tentang sejarah dan keutamaan masjid ini. Misi "Ziarah Masjid Quba" di menu utama membahasnya lebih lengkap.' },
    ],
    close: 'Terima kasih, kembali ke rombongan',
  },
}
