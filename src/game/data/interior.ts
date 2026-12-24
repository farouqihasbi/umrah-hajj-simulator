import { UPPER_H } from '../config/haramStairs'
import type { Pt, Step } from '../logic/mission'

/**
 * Irisan vertikal interior Masjidil Haram: lantai dasar (ruang shalat di bawah serambi) dan lantai atas
 * (teras di atas serambi Mataf, 9,8 m) di sisi barat, dihubungkan dua eskalator dan satu lift.
 * Letak eskalator dan lift adalah PENEMPATAN SIMULASI di antara tiang, bukan lokasi fasilitas yang sebenarnya.
 */
export const UPPER_Y = UPPER_H
export const INTERIOR = {
  /** eskalator naik dan turun: titik bawah dan atas [x, z] */
  up: { bottom: [-85.5, 10] as Pt, top: [-85.5, -12] as Pt },
  down: { top: [-83, -10] as Pt, bottom: [-83, 10] as Pt },
  /** lift: poros di antara dua tiang, pintu menghadap timur */
  lift: [-90, 22.5] as Pt, liftDoor: [-87.2, 22.5] as Pt,
  /** titik pandang di pagar balkon, menghadap Ka'bah */
  balcony: [-80.6, -15] as Pt,
  board: [-110, -22] as Pt,
  start: [-186, -40] as Pt,
  /** mutawwif menunggu di tepi barat pelataran Mataf, di luar lingkar tawaf terluar (60 m), menghadap pemain yang datang dari serambi */
  mutawwif: [-61.5, 10.5] as Pt,
}
/** catatan yang menyertai penjelasan mutawwif di misi ini */
export const INTERIOR_NOTE = 'Penjelasan ini ringkas dan belum ditinjau pembimbing manasik.'

export const INTERIOR_STEPS: Step[] = [
  { id: 'gerbang', zone: 'makkah', kind: 'reach', level: 0, text: 'Masuk lewat Gerbang Umrah (nomor 40) di sisi barat', route: [[-169, -37], [-128, -28]],
    card: { title: 'Gerbang Umrah', body: 'Salah satu gerbang utama di sisi barat. Lorong di depan Anda lurus menuju Mataf. Nomor gerbang di permainan mengikuti data peta terbuka dan perlu dicocokkan dengan papan gerbang terbaru.', dua: 'masuk' } },
  { id: 'papan', zone: 'makkah', kind: 'interact', level: 0, text: 'Baca papan petunjuk arah di lorong', route: [[INTERIOR.board[0] + 1.5, INTERIOR.board[1] + 2.5]], prompt: 'Baca papan petunjuk',
    card: { title: 'Papan petunjuk', body: 'Lurus: Mataf dan Ka\'bah. Kanan: eskalator dan lift ke lantai atas. Lantai atas di simulasi ini adalah teras di atas serambi Mataf.' } },
  { id: 'naik', zone: 'makkah', kind: 'reach', level: 1, text: 'Naik eskalator ke lantai atas', route: [[-96, -20], [-94.5, -8], [-94.5, 14], [-88, 14.5], [-85.5, 13.5], INTERIOR.up.bottom, [INTERIOR.up.top[0], INTERIOR.up.top[1] - 2]],
    card: { title: 'Lantai atas', body: 'Anda berada di teras di atas serambi. Pagar di sisi timur menghadap Mataf. Lift di sisi selatan juga menghubungkan kedua lantai.' } },
  { id: 'balkon', zone: 'makkah', kind: 'reach', level: 1, text: 'Menuju pagar balkon dan lihat Ka\'bah dari atas', route: [INTERIOR.balcony],
    card: { title: 'Pemandangan Mataf', body: 'Dari sini terlihat Ka\'bah, Hijir Ismail di sisi barat lautnya, dan arus tawaf yang berlawanan arah jarum jam. Tawaf dari lantai atas menempuh lingkaran yang jauh lebih panjang daripada di pelataran.' } },
  { id: 'turun', zone: 'makkah', kind: 'reach', level: 0, text: 'Turun dengan eskalator (atau lift) ke lantai dasar', route: [[INTERIOR.down.top[0], -14.5], INTERIOR.down.top, [INTERIOR.down.bottom[0], INTERIOR.down.bottom[1] + 3]] },
  { id: 'mataf', zone: 'makkah', kind: 'reach', level: 0, text: 'Keluar ke pelataran Mataf lewat lengkung serambi', route: [[-79, 15], [-60, 8]],
    card: { title: 'Mataf', body: 'Anda sudah di pelataran tawaf. Mutawwif menunggu di tepi pelataran, di sebelah kanan Anda.' } },
  { id: 'mutawwif', zone: 'makkah', kind: 'interact', level: 0, text: 'Temui mutawwif di tepi pelataran Mataf', route: [[INTERIOR.mutawwif[0] + 1.6, INTERIOR.mutawwif[1] - 1.2]], prompt: 'Temui mutawwif', radius: 3.5,
    card: { title: 'Mutawwif', body: `Tutorial navigasi selesai: Anda sudah mengenal gerbang, lorong, eskalator, lift, balkon dan jalan ke Mataf. Dari pelataran ini tawaf dimulai sejajar Hajar Aswad, di sudut timur Ka'bah; sa'i dimulai dari Safa di sisi timur masjid. Setelah ini Anda bisa memilih berlatih tawaf atau sa'i. ${INTERIOR_NOTE}` } },
]

/** urutan sepuluh butir alur di master prompt V3 bagian 11 terhadap langkah misi (untuk dokumentasi dan uji); butir 10 adalah pilihan di layar selesai */
export const INTERIOR_FLOW: [string, string][] = [
  ['Pemain masuk melalui gerbang', 'gerbang'], ['Mengikuti waypoint', 'gerbang'], ['Menelusuri koridor', 'papan'], ['Menggunakan eskalator', 'naik'],
  ['Menuju area balkon', 'balkon'], ['Melihat Ka\'bah dari lantai atas', 'balkon'], ['Turun menuju Mataf', 'mataf'], ['Menemui mutawwif', 'mutawwif'],
  ['Menyelesaikan tutorial navigasi', 'mutawwif'], ['Melanjutkan misi tawaf atau sa\'i', 'selesai'],
]
/** pilihan lanjutan setelah eksplorasi (atau setelah melewatinya): mode permainan yang dimulai */
export const INTERIOR_NEXT: { mode: 'umrah' | 'sai'; label: string }[] = [
  { mode: 'umrah', label: 'Lanjut: tawaf (umrah dari awal: tawaf lalu sa\'i)' },
  { mode: 'sai', label: 'Lanjut: latihan sa\'i saja' },
]
