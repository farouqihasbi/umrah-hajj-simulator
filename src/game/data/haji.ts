import type { Pt, Step } from '../logic/mission'

/**
 * Latihan manasik haji: Mina (Tarwiyah) → Arafah (wukuf) → Muzdalifah (mabit) → Jamarat (10 Dzulhijjah) → Mina (hari Tasyriq) → Jamarat.
 * Teks kartu hanya memuat urutan yang umum diajarkan dalam manasik dan TIDAK memuat lafaz doa atau dalil; rincian hukum
 * (jenis haji, dam, waktu melempar, nafar) berbeda antar-mazhab dan pengaturan penyelenggara.
 * PERLU DITINJAU pembimbing manasik sebelum dipakai mengajar.
 */
export type HajiZone = 'mina' | 'arafah' | 'muzdalifah' | 'jamarat'
export const HAJI_ZONES: HajiZone[] = ['mina', 'arafah', 'muzdalifah', 'jamarat']
export const isHajiZone = (z: string): z is HajiZone => (HAJI_ZONES as string[]).includes(z)

/** letak benda di tiap kawasan (meter, kawasan 300 m x 300 m; halte di selatan) */
export const HAJI = {
  /** tenda rombongan di Mina dan Arafah */
  tent: [-24, 2] as Pt,
  namirah: [70, 6] as Pt,
  wukuf: [-24, 2] as Pt,
  rahmah: [-78, -28] as Pt,
  mabit: [0, 20] as Pt,
  /** tiga jumrah berjajar dari timur (arah Mina) ke barat (arah Makkah) */
  ula: [80, -6] as Pt, wustha: [0, -6] as Pt, aqabah: [-80, -6] as Pt,
  /** pusat tiap tugu jumrah */
  pillars: [[80, -26, 'JUMRAH ULA', 'الجمرة الصغرى'], [0, -26, 'JUMRAH WUSTHA', 'الجمرة الوسطى'], [-80, -26, 'JUMRAH AQABAH', 'جمرة العقبة']] as [number, number, string, string][],
}

const NOTE = ' Rincian hukumnya berbeda antar-mazhab; ikuti arahan pembimbing dan petugas haji.'
const from = (goal: Pt): Pt[] => [[0, 60], goal]

export const HAJI_STEPS: Step[] = [
  { id: 'mina', zone: 'mina', kind: 'reach', text: 'Hari Tarwiyah (8 Dzulhijjah): menuju tenda rombongan di Mina', route: from(HAJI.tent),
    card: { title: 'Mina, 8 Dzulhijjah', body: 'Jamaah yang sudah berihram haji berangkat ke Mina dan menempati tenda sesuai maktab. Sebagian rombongan langsung menuju Arafah sesuai pengaturan penyelenggara.' + NOTE, dua: 'talbiyah' } },
  { id: 'mabit8', zone: 'mina', kind: 'interact', text: 'Bermalam di tenda Mina', route: [HAJI.tent], prompt: 'Bermalam di tenda (simulasi)',
    card: { title: 'Berangkat ke Arafah', body: 'Pagi 9 Dzulhijjah rombongan naik bus ke Arafah. Halte ada di sisi selatan kawasan; pilih Arafah.' } },
  { id: 'arafah', zone: 'arafah', kind: 'reach', text: 'Hari Arafah (9 Dzulhijjah): menuju tenda rombongan di Arafah', route: from(HAJI.wukuf),
    card: { title: 'Arafah', body: 'Wukuf di Arafah adalah rukun haji dan dilakukan pada 9 Dzulhijjah. Pastikan Anda berada di dalam batas Arafah yang ditandai papan-papan besar.' + NOTE } },
  { id: 'namirah', zone: 'arafah', kind: 'reach', text: 'Lihat Masjid Namirah, tempat khutbah Arafah', route: [HAJI.namirah],
    card: { title: 'Masjid Namirah', body: 'Di masjid ini khutbah Arafah disampaikan, lalu shalat Zuhur dan Asar. Kebanyakan jamaah mengikutinya dari tenda masing-masing.' } },
  { id: 'wukuf', zone: 'arafah', kind: 'interact', text: 'Kembali ke tenda untuk wukuf', route: [HAJI.wukuf], prompt: 'Mulai wukuf (simulasi)',
    card: { title: 'Wukuf', body: 'Waktu wukuf diisi dengan doa, zikir dan istighfar. Simulasi ini hanya menunjukkan tempat dan urutannya, bukan pengganti ibadah.' } },
  { id: 'wukufwait', zone: 'arafah', kind: 'wait', text: 'Wukuf: berdoa dan berzikir sampai matahari terbenam (simulasi)', route: [HAJI.wukuf], waitSec: 6 },
  { id: 'rahmah', zone: 'arafah', kind: 'reach', text: 'Lihat Jabal Rahmah dari kakinya', route: [[-44, 6], HAJI.rahmah],
    card: { title: 'Jabal Rahmah', body: 'Bukit kecil di tengah Arafah dengan tugu putih di puncaknya. Wukuf sah di mana saja dalam batas Arafah; tidak harus naik ke bukit ini. Setelah matahari terbenam rombongan berangkat ke Muzdalifah.' } },
  { id: 'muzdalifah', zone: 'muzdalifah', kind: 'reach', text: 'Malam 10 Dzulhijjah: menuju tempat bermalam di Muzdalifah', route: from(HAJI.mabit),
    card: { title: 'Muzdalifah', body: 'Tanah lapang terbuka di antara Arafah dan Mina. Jamaah bermalam (mabit) di sini di bawah langit, tanpa tenda.' + NOTE } },
  { id: 'kerikil', zone: 'muzdalifah', kind: 'interact', text: 'Kumpulkan kerikil untuk melempar jumrah', route: [HAJI.mabit], prompt: 'Kumpulkan kerikil (simulasi)',
    card: { title: 'Kerikil', body: 'Kerikil kecil seukuran biji kacang disiapkan untuk melempar jumrah: tujuh butir untuk tiap jumrah. Banyak jamaah mengumpulkannya di Muzdalifah, tetapi boleh juga dari tempat lain.' } },
  { id: 'aqabah', zone: 'jamarat', kind: 'reach', text: 'Hari Nahar (10 Dzulhijjah): menuju Jumrah Aqabah di ujung barat', route: [[0, 60], [-80, 30], HAJI.aqabah],
    card: { title: 'Jumrah Aqabah', body: 'Pada 10 Dzulhijjah hanya Jumrah Aqabah yang dilempar, dengan tujuh kerikil satu per satu. Ikuti arah arus jamaah dan jangan berhenti di depan tugu.' } },
  { id: 'lempar10', zone: 'jamarat', kind: 'interact', text: 'Lempar Jumrah Aqabah dengan tujuh kerikil', route: [HAJI.aqabah], prompt: 'Lempar tujuh kerikil (simulasi)',
    card: { title: 'Setelah melempar', body: 'Amalan 10 Dzulhijjah berikutnya: menyembelih hadyu bagi yang wajib, mencukur atau memendekkan rambut (tahallul), lalu tawaf ifadhah dan sa\'i di Masjidil Haram. Tawaf dan sa\'i bisa dilatih di menu "Mulai umrah".' + NOTE } },
  { id: 'tasyriq', zone: 'mina', kind: 'reach', text: 'Hari Tasyriq (11–13 Dzulhijjah): kembali bermalam di tenda Mina', route: from(HAJI.tent),
    card: { title: 'Hari Tasyriq di Mina', body: 'Jamaah bermalam di Mina dan setiap hari melempar tiga jumrah berurutan: Ula, Wustha, lalu Aqabah, masing-masing tujuh kerikil.' + NOTE } },
  { id: 'ula', zone: 'jamarat', kind: 'interact', text: 'Lempar Jumrah Ula (yang pertama, di sisi timur)', route: [[0, 60], [80, 30], HAJI.ula], prompt: 'Lempar tujuh kerikil (simulasi)' },
  { id: 'wustha', zone: 'jamarat', kind: 'interact', text: 'Lanjut ke Jumrah Wustha (yang tengah)', route: [[40, 22], [0, 22], HAJI.wustha], prompt: 'Lempar tujuh kerikil (simulasi)' },
  { id: 'aqabah2', zone: 'jamarat', kind: 'interact', text: 'Terakhir, Jumrah Aqabah di sisi barat', route: [[-40, 22], [-80, 22], HAJI.aqabah], prompt: 'Lempar tujuh kerikil (simulasi)',
    card: { title: 'Selesai melempar', body: 'Jamaah boleh meninggalkan Mina pada 12 Dzulhijjah (nafar awal) atau 13 Dzulhijjah (nafar tsani). Sebelum meninggalkan Makkah, jamaah melakukan tawaf wada\'.' + NOTE } },
]
