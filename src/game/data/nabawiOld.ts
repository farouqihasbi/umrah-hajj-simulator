import { CHAMBER, MQ, OT_BAY, RAWDAH, type Pt } from '../config/madinah'

/**
 * Penanda di bagian Utsmani Masjid Nabawi: mihrab dan tiang-tiang bernama di Raudhah. Nama dan urutannya dari sumber
 * (docs/ARSITEKTUR-NABAWI.md, N6 dan N7); LETAK tepatnya di kisi tiang adalah pendekatan menurut uraian sumber itu.
 * Hanya nama tempat yang ditulis; kisahnya disampaikan lewat kartu misi dan narasi, tanpa gambar tokoh.
 */
export interface OldMark { id: string; name: string; arab: string; p: Pt; note: string }

/** mihrab: Nabawi di Raudhah di sebelah timur mimbar; Sulaimani di barat mimbar; Utsmani di dinding kiblat, yang dipakai imam sekarang */
export const MIHRABS: OldMark[] = [
  { id: 'nabawi', name: 'Mihrab Nabawi', arab: 'المحراب النبوي', p: [RAWDAH.x0 + 1.5 * OT_BAY.x, RAWDAH.z1], note: 'Di Raudhah, di sebelah kiri mimbar bila menghadap kiblat.' },
  { id: 'sulaimani', name: 'Mihrab Sulaimani', arab: 'المحراب السليماني', p: [RAWDAH.x0 - 1.5 * OT_BAY.x, RAWDAH.z1], note: 'Disebut juga Mihrab Hanafi; di sebelah barat mimbar.' },
  { id: 'utsmani', name: 'Mihrab Utsmani', arab: 'المحراب العثماني', p: [RAWDAH.x0 + 1.5 * OT_BAY.x, MQ.zQibla - 1], note: 'Di dinding kiblat; tempat imam Masjid Nabawi memimpin shalat sekarang.' },
]

const col = (ix: number, iz: number): Pt => [RAWDAH.x0 + ix * OT_BAY.x, RAWDAH.z1 - iz * OT_BAY.z]
/** enam tiang bernama yang terlihat di Raudhah; dua lainnya (Marba'at al-Qabr dan Tahajjud) berada di balik pagar kamar makam */
export const PILLARS: OldMark[] = [
  { id: 'mukhallaqah', name: 'Tiang Mukhallaqah', arab: 'الأسطوانة المخلقة', p: col(2, 0), note: 'Di samping Mihrab Nabawi.' },
  { id: 'aisyah', name: 'Tiang Aisyah', arab: 'أسطوانة عائشة', p: col(2, 1), note: 'Tiang ketiga dari arah mimbar dan dari arah kamar makam.' },
  { id: 'taubah', name: 'Tiang Taubah', arab: 'أسطوانة التوبة', p: col(3, 1), note: 'Disebut juga Tiang Abu Lubabah; keempat dari mimbar, kedua dari kamar makam.' },
  { id: 'sarir', name: 'Tiang Sarir', arab: 'أسطوانة السرير', p: col(4, 1), note: 'Di timur Tiang Taubah, menempel pagar kamar makam.' },
  { id: 'mahras', name: 'Tiang Mahras', arab: 'أسطوانة المحرس', p: col(4, 2), note: 'Disebut juga Tiang Ali bin Abi Thalib.' },
  { id: 'wufud', name: 'Tiang Wufud', arab: 'أسطوانة الوفود', p: col(4, 3), note: 'Di utara Tiang Mahras.' },
]
/** titik tengah sisi selatan pagar kamar makam, tempat jamaah mengucap salam dari lorong Muwajahah */
export const MUWAJAHAH: Pt = [(CHAMBER.x0 + CHAMBER.x1) / 2, CHAMBER.z1]
