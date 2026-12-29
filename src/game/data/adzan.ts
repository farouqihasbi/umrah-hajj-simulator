import type { Salat } from '../logic/adzan'
import type { Reviewed } from './review'

/**
 * Lafaz adzan. Suaranya selalu rekaman muadzin sungguhan yang lisensinya tercatat di docs/LISENSI-ASET.md; tidak pernah suara buatan mesin.
 * Status peninjauan HANYA diubah berdasarkan jawaban pembimbing manasik.
 */
export interface Lafaz { arab: string; latin: string; arti: string; kali: number; /** jawaban pendengar; kosong = mengulang lafaznya */ jawab?: { arab: string; latin: string; arti: string }; hanya?: Salat }
const HAUQALAH = { arab: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', latin: 'La haula wa la quwwata illa billah', arti: 'Tiada daya dan kekuatan kecuali dengan pertolongan Allah.' }
export const LAFAZ: Lafaz[] = [
  { arab: 'اللَّهُ أَكْبَرُ', latin: 'Allahu akbar', arti: 'Allah Maha Besar.', kali: 4 },
  { arab: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ', latin: 'Asyhadu alla ilaha illallah', arti: 'Aku bersaksi bahwa tiada tuhan yang berhak disembah selain Allah.', kali: 2 },
  { arab: 'أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ', latin: 'Asyhadu anna Muhammadar rasulullah', arti: 'Aku bersaksi bahwa Muhammad utusan Allah.', kali: 2 },
  { arab: 'حَيَّ عَلَى الصَّلَاةِ', latin: "Hayya 'alash-shalah", arti: 'Marilah menuju shalat.', kali: 2, jawab: HAUQALAH },
  { arab: 'حَيَّ عَلَى الْفَلَاحِ', latin: "Hayya 'alal-falah", arti: 'Marilah menuju kemenangan.', kali: 2, jawab: HAUQALAH },
  { arab: 'الصَّلَاةُ خَيْرٌ مِنَ النَّوْمِ', latin: 'Ash-shalatu khairum minan-naum', arti: 'Shalat lebih baik daripada tidur.', kali: 2, hanya: 'subuh' },
  { arab: 'اللَّهُ أَكْبَرُ', latin: 'Allahu akbar', arti: 'Allah Maha Besar.', kali: 2 },
  { arab: 'لَا إِلَهَ إِلَّا اللَّهُ', latin: 'La ilaha illallah', arti: 'Tiada tuhan yang berhak disembah selain Allah.', kali: 1 },
]
export const lafazUntuk = (s: Salat) => LAFAZ.filter((l) => !l.hanya || l.hanya === s)
export const ADZAN: Reviewed & { sumber: string; menjawab: string; sumberJawab: string; pendapat: string; catatan: string } = {
  review: 'BELUM_DITINJAU',
  sumber: 'HR. Abu Dawud no. 499; tambahan pada adzan Subuh: HR. Abu Dawud no. 500',
  menjawab: "Pendengar mengucapkan seperti yang diucapkan muadzin, kecuali pada \"Hayya 'alash-shalah\" dan \"Hayya 'alal-falah\". Setelah adzan selesai, membaca shalawat lalu doa sesudah adzan.",
  sumberJawab: 'HR. Muslim no. 383, 384 dan 385',
  pendapat: 'Ulama berbeda dalam jumlah lafaz adzan. Hadis Abu Dawud no. 499 memuat takbir empat kali tanpa mengulang syahadat; hadis Muslim no. 379 memuat takbir pembuka dua kali dan syahadat yang diulang (tarji\'). Keduanya bersumber dari hadis.',
  catatan: 'Waktunya dihitung dari letak matahari dan bisa berbeda beberapa menit dari jadwal resmi masjid. Untuk ibadah, ikuti adzan dan jadwal masjid setempat.',
}
/** rekaman per shalat; Subuh memuat lafaz tambahannya */
export const SUARA_ADZAN: Record<Salat, string> = { subuh: '/assets/audio/adzan_subuh.mp3', zuhur: '/assets/audio/adzan.mp3', asar: '/assets/audio/adzan.mp3', magrib: '/assets/audio/adzan.mp3', isya: '/assets/audio/adzan.mp3' }
export const VOLUME_ADZAN: [number, string][] = [[0, 'Mati'], [0.35, 'Pelan'], [0.7, 'Sedang'], [1, 'Keras']]
