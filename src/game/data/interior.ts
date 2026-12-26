import { FAHD_NAVE_END, GATES, fromFahd } from '../config/haram'
import { INNER_FOOT, innerAt, innerEsc, innerLane, innerNav, pijak } from '../config/haramEscalators'
import { UPPER_H, incline } from '../config/haramStairs'
import type { Pt, Step } from '../logic/mission'

/**
 * Irisan vertikal interior Masjidil Haram: lantai dasar dan lantai atas (ruang salat lantai atas dan teras di atas serambi Mataf, 9,8 m).
 * Eskalator dalam berdiri di kedua sisi Gerbang Raja Fahd (config/haramEscalators.ts; letaknya bersumber, ukurannya perkiraan).
 * Letak lift dan tangga teras adalah PENEMPATAN SIMULASI di antara tiang, bukan lokasi fasilitas yang sebenarnya.
 */
export const UPPER_Y = UPPER_H
const FAHD_GATE = GATES.find((g) => g.id === 'fahd')!.pos
/** ujung lorong Gerbang Raja Fahd di tepi serambi (30% jarak gerbang ke Ka'bah), sama dengan config/haram.ts `AISLES` */
const FAHD_AISLE_END: Pt = [FAHD_GATE[0] * 0.3, FAHD_GATE[1] * 0.3]
/** arah pagar teras barat daya (tepi pelataran Mataf dari (-80,6; 3,2) ke (-40; 66,4)) */
const RAIL_U: Pt = [40.6 / Math.hypot(40.6, 63.2), 63.2 / Math.hypot(40.6, 63.2)]
export const INTERIOR = {
  /** lift: poros di antara dua tiang, pintu menghadap timur */
  lift: [-90, 22.5] as Pt, liftDoor: [-87.2, 22.5] as Pt,
  /** titik pandang di pagar balkon teras barat, menghadap Ka'bah (tempat NPC berdiri memandang Mataf) */
  balcony: [-80.6, -15] as Pt,
  /**
   * titik pandang misi: di teras, di ujung lorong Gerbang Raja Fahd (garis lorong lantai dasar diteruskan di lantai atas), sekitar 2 m
   * sebelum pagar yang menghadap Mataf, digeser 2,5 m sejajar pagar supaya pandangan ke Ka'bah tidak tertutup tiang pagar
   */
  view: [FAHD_NAVE_END[0] + (FAHD_AISLE_END[0] - FAHD_NAVE_END[0]) * 1.13 - 2.5 * RAIL_U[0], FAHD_NAVE_END[1] + (FAHD_AISLE_END[1] - FAHD_NAVE_END[1]) * 1.13 - 2.5 * RAIL_U[1]] as Pt,
  /** papan arah di dalam Gerbang Raja Fahd (langkah "papan"), dan tempat pembacanya berdiri */
  board: fromFahd(-4.7, 10.6), boardStand: fromFahd(-3.9, 8.2),
  /** papan arah di lorong Gerbang Umrah */
  boardUmrah: [-110, -22] as Pt,
  /** titik mulai misi: pelataran barat, di depan Gerbang Raja Fahd */
  start: fromFahd(0, -24),
  /** mutawwif menunggu di tepi barat pelataran Mataf, di luar lingkar tawaf terluar (60 m), menghadap pemain yang datang dari serambi */
  mutawwif: [-61.5, 10.5] as Pt,
}
/** catatan yang menyertai penjelasan mutawwif di misi ini */
export const INTERIOR_NOTE = 'Penjelasan ini ringkas dan belum ditinjau pembimbing manasik.'

/** misi memakai kelompok eskalator sisi utara (yang terdekat dari papan arah) dan turun lewat tangga teras */
const ESC_N = innerEsc('utara'), ESC_N2 = innerEsc('utara2'), NAV_N = innerNav(-1), TANGGA = incline('tangga'), TURUN = incline('turun_fahd')
/** titik antara di lajur lantai atas: titik jalan dianggap tercapai beberapa meter sebelumnya, jadi tanpa ini pemain memotong ke deret tiang */
const LAJUR = [0.2, 0.4, 0.6, 0.8].map((u): [number, number] => [NAV_N.lane[0] + (NAV_N.nave[0] - NAV_N.lane[0]) * u, NAV_N.lane[1] + (NAV_N.nave[1] - NAV_N.lane[1]) * u])
export const INTERIOR_STEPS: Step[] = [
  { id: 'gerbang', zone: 'makkah', kind: 'reach', level: 0, text: 'Masuk lewat Gerbang Raja Fahd (nomor 79) di sisi barat', route: [FAHD_GATE, fromFahd(0, 2)],
    card: { title: 'Gerbang Raja Fahd', body: 'Pintu utama Perluasan Raja Fahd di sisi barat. Lorong tengah di depan Anda lurus menuju Mataf, dan di kiri-kanannya ada eskalator ke lantai atas. Nomor gerbang di permainan mengikuti data peta terbuka dan perlu dicocokkan dengan papan gerbang terbaru.', dua: 'masuk' } },
  { id: 'papan', zone: 'makkah', kind: 'interact', level: 0, text: 'Baca papan petunjuk arah di dekat gerbang', route: [INTERIOR.boardStand], prompt: 'Baca papan petunjuk',
    card: { title: 'Papan petunjuk', body: 'Lurus: Mataf dan Ka\'bah. Kiri dan kanan: eskalator ke lantai atas. Lantai atas di simulasi ini meliputi ruang salat lantai atas dan teras di atas serambi Mataf.' } },
  { id: 'naik', zone: 'makkah', kind: 'reach', level: 1, text: 'Naik eskalator ke lantai atas lewat mezanin', 
    // titik jalan dianggap tercapai 3 m sebelumnya, jadi titik beloknya diletakkan sedikit melewati beloknya: pemain tidak memotong ke rak mushaf atau tiang, dan sudah segaris dengan lajur naiknya
    route: [fromFahd(0, 12), fromFahd(0, 27.7), fromFahd(-46.2, 26.2), innerAt(ESC_N, INNER_FOOT + 1.9, innerLane(ESC_N, true) - 2.7), pijak(ESC_N).up0, innerAt(ESC_N, 32, innerLane(ESC_N, true)), innerAt(ESC_N2, 31, innerLane(ESC_N2, true) - 2.5), pijak(ESC_N2).up0, innerAt(ESC_N2, INNER_FOOT + 2, innerLane(ESC_N2, true))],
    card: { title: 'Lantai atas', body: 'Anda berada di ruang salat lantai atas Perluasan Raja Fahd. Lorong tengahnya lurus menuju teras di atas serambi, yang memandang Mataf.' } },
  { id: 'balkon', zone: 'makkah', kind: 'reach', level: 1, text: 'Ikuti lorong tengah sampai pagar teras dan lihat Ka\'bah dari atas', 
    // keluar dulu dari puncak eskalator, melewati kaki eskalator ke atap di sebelahnya, baru berbelok ke lorong
    route: [fromFahd(-49, 12.4), fromFahd(-45.8, 17), NAV_N.lane, ...LAJUR, NAV_N.nave, FAHD_NAVE_END, INTERIOR.view],
    card: { title: 'Pemandangan Mataf', body: 'Dari sini terlihat Ka\'bah, Hijir Ismail di sisi barat lautnya, dan arus tawaf yang berlawanan arah jarum jam. Tawaf dari lantai atas menempuh lingkaran yang jauh lebih panjang daripada di pelataran.' } },
  { id: 'turun', zone: 'makkah', kind: 'reach', level: 0, text: 'Turun ke lantai dasar lewat tangga teras', 
    // tiga titik pertama di garis sumbu tangga, supaya tangga dimasuki lurus dari depan dan tidak menyerempet ujung dinding tepinya
    route: [[TANGGA.top[0], TANGGA.top[1] + 9], [TANGGA.top[0], TANGGA.top[1] + 5.5], [TANGGA.top[0], TANGGA.top[1] + 3], TANGGA.top, TANGGA.bottom, [TANGGA.bottom[0], TANGGA.bottom[1] - 1.5]] },
  { id: 'mataf', zone: 'makkah', kind: 'reach', level: -1, text: 'Turun ke pelataran Mataf lewat tangga di ujung lorong Gerbang Raja Fahd',
    // titik-titiknya berjauhan (lebih dari WAYPOINT_R): yang rapat terlewat sekaligus, lalu pemain berbelok naik lagi ke tangga yang baru dituruninya
    route: [[TANGGA.bottom[0], 16.5], [-80.5, 17], [-79, 24], [-82, 35], [-84, 42], [-80, 48.1], TURUN.top, TURUN.bottom, [-52, 28], [-60, 8]],
    card: { title: 'Mataf', body: 'Anda sudah di pelataran tawaf. Mutawwif menunggu di tepi pelataran, tidak jauh dari Anda.' } },
  { id: 'mutawwif', zone: 'makkah', kind: 'interact', level: -1, text: 'Temui mutawwif di tepi pelataran Mataf', route: [[INTERIOR.mutawwif[0] + 1.6, INTERIOR.mutawwif[1] - 1.2]], prompt: 'Temui mutawwif', radius: 3.5,
    card: { title: 'Mutawwif', body: `Tutorial navigasi selesai: Anda sudah mengenal gerbang, lorong, eskalator, balkon, tangga dan jalan ke Mataf. Dari pelataran ini tawaf dimulai sejajar Hajar Aswad, di sudut timur Ka'bah; sa'i dimulai dari Safa di sisi timur masjid. Setelah ini Anda bisa memilih berlatih tawaf atau sa'i. ${INTERIOR_NOTE}` } },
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
