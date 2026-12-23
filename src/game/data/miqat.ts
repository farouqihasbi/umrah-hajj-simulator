import type { Pt, Step } from '../logic/mission'
import { H1, type Talk } from './hari1'

/**
 * Misi "Persiapan miqat di Bir Ali": lobi hotel Madinah → halte → bus → parkir Bir Ali → papan miqat →
 * area persiapan → briefing mutawwif → langkah niat (simulasi) → kembali ke bus → lanjut ke Makkah.
 * Teks niat dan talbiyah TIDAK ditulis di sini: layar miqat memakai entri buku doa (`DUAS.niat`, `DUAS.talbiyah`).
 * Penjelasan di bawah ringkas, mengikuti yang umum diajarkan, dan BELUM ditinjau pembimbing manasik.
 * Tata letak kawasan Bir Ali adalah rancangan interpretatif, bukan denah masjid yang sebenarnya.
 */
export const MIQAT = {
  tl: H1.tl,
  /** Bir Ali (zona `birali`) */
  park: [0, 104] as Pt, board: [3, -4] as Pt, prep: [-44, 34] as Pt, mutawwif: [-8, -30] as Pt, niat: [-5, -31] as Pt, bus: [10, 116] as Pt, tlPark: [4, 108] as Pt,
}

/**
 * Lintasan rombongan di Bir Ali (V12 fase G): parkir → papan miqat → area persiapan → halaman masjid → kembali ke bus.
 * Mengikuti jalur langkah pemain; gerbang masjid ada di [0, -10]. Penempatan simulasi.
 */
export const MIQAT_PATHS = {
  papan: [[4, 108], [0, 60], [3, 2]] as Pt[],
  persiapan: [[3, 2], [-20, 20], [-40, 36]] as Pt[],
  halaman: [[-40, 36], [0, 8], [0, -14], [1.5, -29]] as Pt[],
  bus: [[1.5, -29], [0, -14], [0, 8], [6, 110]] as Pt[],
}
/** bus rombongan di parkir Bir Ali: pusat badan bus dan titik pintunya */
export const MIQAT_BUS = { at: [17, 119.5] as Pt, door: [13, 117.6] as Pt }
/** lintasan dan sikap Tour Leader untuk tiap langkah misi miqat, menurut zona tempat pemain berada */
export function miqatPlan(stepId: string | null, zone: string): { path: Pt[]; mode: 'start' | 'walk' | 'end' } {
  if (zone !== 'birali') {
    return stepId === 'mqbrief' ? { path: H1.toBus, mode: 'start' } : stepId === 'mqhalte' ? { path: H1.toBus, mode: 'walk' } : { path: H1.toBus, mode: 'end' }
  }
  switch (stepId) {
    case 'mqtiba': return { path: MIQAT_PATHS.papan, mode: 'start' }
    case 'mqpapan': return { path: MIQAT_PATHS.papan, mode: 'walk' }
    case 'mqsiap': return { path: MIQAT_PATHS.persiapan, mode: 'walk' }
    case 'mqmutawwif': return { path: MIQAT_PATHS.halaman, mode: 'walk' }
    case 'mqniat': return { path: MIQAT_PATHS.halaman, mode: 'end' }
    case 'mqbus': return { path: MIQAT_PATHS.bus, mode: 'walk' }
    default: return { path: MIQAT_PATHS.bus, mode: 'end' }
  }
}

export const MIQAT_STEPS: Step[] = [
  { id: 'mqbrief', zone: 'city', kind: 'interact', text: 'Temui Tour Leader di lobi hotel Madinah', route: [[MIQAT.tl[0] + 1.4, MIQAT.tl[1] + 1.6]], prompt: 'Dengarkan pengumuman Tour Leader',
    card: { title: 'Berangkat ke Makkah', body: 'Rombongan singgah di Bir Ali untuk berihram. Kain ihram boleh dikenakan sejak di kamar lewat lemari pakaian, atau nanti di area persiapan Bir Ali. Memakainya belum berarti berihram.' } },
  { id: 'mqhalte', zone: 'city', kind: 'reach', text: 'Menuju titik keberangkatan bus di halte', route: H1.toBus.slice(1),
    card: { title: 'Titik keberangkatan', body: 'Tekan tombol interaksi di halte dan pilih Masjid Dzul Hulaifah (Bir Ali).' } },
  { id: 'mqtiba', zone: 'birali', kind: 'reach', radius: 8, text: 'Naik bus: pilih Masjid Dzul Hulaifah (Bir Ali)', route: [MIQAT.park],
    card: { title: 'Tiba di Bir Ali', body: 'Tour Leader mengumumkan persinggahan. Turun, baca papan miqat di depan gerbang masjid, lalu bersiap di area persiapan.' } },
  { id: 'mqpapan', zone: 'birali', kind: 'interact', text: 'Menuju papan miqat di depan gerbang masjid', route: [[0, 60], [MIQAT.board[0], MIQAT.board[1] + 2.5]], prompt: 'Baca papan miqat',
    card: { title: 'Miqat Dzul Hulaifah', body: 'Dzul Hulaifah, dikenal jamaah Indonesia sebagai Bir Ali, adalah miqat bagi yang berangkat umrah atau haji dari arah Madinah. Di batas inilah jamaah mulai berihram sebelum melanjutkan perjalanan ke Makkah.' } },
  { id: 'mqsiap', zone: 'birali', kind: 'task', text: 'Bersiap di area persiapan ihram (buka panduan persiapan)', route: [MIQAT.prep],
    card: { title: 'Persiapan selesai', body: 'Anda siap berniat, tetapi belum berihram. Temui mutawwif di halaman dalam masjid.' } },
  { id: 'mqmutawwif', zone: 'birali', kind: 'interact', text: 'Masuk lewat gerbang dan temui mutawwif di halaman masjid', route: [[0, 0], [0, -14], [0, -28], [MIQAT.mutawwif[0] + 1.6, MIQAT.mutawwif[1] + 1.6]], prompt: 'Dengarkan briefing mutawwif' },
  { id: 'mqniat', zone: 'birali', kind: 'task', text: 'Buka panduan miqat dan selesaikan langkah niat umrah (simulasi)', route: [MIQAT.niat],
    card: { title: 'Anda sudah berihram (simulasi)', body: 'Status ihram berlaku sampai tahallul dan tidak berubah karena naik bus atau masuk hotel. Talbiyah dibaca selama perjalanan; teksnya ada di buku doa.', dua: 'talbiyah' } },
  { id: 'mqbus', zone: 'birali', kind: 'reach', text: 'Kembali ke bus di area parkir', route: [[0, -28], [0, -14], [0, 0], [MIQAT.bus[0] - 3, MIQAT.bus[1] - 4]],
    card: { title: 'Rombongan berkumpul', body: 'Tour Leader menghitung ulang jamaah sebelum berangkat ke Makkah.' } },
  { id: 'mqlanjut', zone: 'birali', kind: 'interact', text: 'Naik bus untuk melanjutkan perjalanan ke Makkah', route: [MIQAT.bus], prompt: 'Naik bus: lanjut ke Makkah' },
]

export const MIQAT_TALKS: Record<string, Talk> = {
  mqtl: {
    name: 'Tour Leader', role: 'Pemimpin rombongan',
    open: "Assalamu'alaikum. Hari ini kita berangkat ke Makkah dengan Bus 2 (nomor contoh). Kita singgah dulu di Bir Ali untuk berihram.",
    options: [
      { q: 'Apa yang perlu disiapkan?', a: 'Kartu identitas rombongan, air minum, dan pakaian ihram. Koper besar masuk bagasi bus; pakaian ihram dibawa di tas kecil bila belum dikenakan.' },
      { q: 'Kapan saya memakai kain ihram?', a: 'Boleh sejak di hotel, boleh juga nanti di Bir Ali; di sana ada tempat bersuci dan berganti pakaian. Yang penting, niat ihramnya dilakukan di miqat, bukan saat berganti pakaian.' },
      { q: 'Berapa lama perjalanannya?', a: 'Bir Ali hanya beberapa kilometer dari Masjid Nabawi. Dari sana ke Makkah masih beberapa ratus kilometer dan memakan beberapa jam. Angka pastinya bergantung rute dan kondisi jalan.' },
    ],
    close: 'Menuju titik keberangkatan',
  },
  mqmw: {
    name: 'Mutawwif', role: 'Pembimbing ibadah',
    open: 'Kita berada di Dzul Hulaifah, yang dikenal sebagai Bir Ali. Ini miqat bagi yang berangkat umrah atau haji dari arah Madinah.',
    options: [
      { q: 'Apa itu miqat?', a: 'Miqat adalah batas tempat orang yang hendak umrah atau haji mulai berihram. Yang berniat umrah tidak melewatinya menuju Makkah tanpa berihram.' },
      { q: 'Bagaimana cara masuk ihram?', a: 'Ihram dimulai dengan niat di dalam hati untuk masuk ibadah umrah. Lafaz yang masyhur diucapkan bersama niat itu ada di layar panduan miqat. Memakai kain ihram saja belum berarti berihram.' },
      { q: 'Apa itu talbiyah?', a: 'Talbiyah dibaca setelah berihram dan diulang-ulang selama perjalanan. Teks Arab, cara baca, arti dan rujukannya ada di layar panduan miqat dan di buku doa.' },
      { q: 'Apakah harus shalat dulu di masjid ini?', a: 'Shalat di masjid ini bukan syarat sahnya ihram. Amalan sunnah sebelum ihram ikuti arahan pembimbing manasik rombongan Anda.' },
    ],
    close: 'Lanjut ke langkah niat',
  },
}
