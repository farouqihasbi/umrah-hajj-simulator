import { HILL, MK_STOP } from '../config/makkahSites'
import type { Pt, Step } from '../logic/mission'
import { introStep } from './ziarahIntro'
import { REVIEW_LABEL } from './kb'

/**
 * Modul Makkah Historical Exploration (Expansion Pack modul 3, versi awal): ziarah sejarah ke Jabal Nur (Gua Hira) dan
 * Jabal Tsur (Gua Tsur) dengan bus dari depan hotel.
 *
 * Isi sejarah ringkas dan mengikuti yang umum diajarkan; BELUM ditinjau pembimbing. Mengunjungi tempat-tempat ini adalah
 * ziarah sejarah, bukan bagian dari rangkaian ibadah umrah atau haji. Jarak dan lama pendakian adalah perkiraan; bukit dan
 * gua di permainan berskala kecil dan bukan bentuk sebenarnya.
 */
export interface MkSite { zone: 'jabalnur' | 'jabaltsur'; name: string; cave: string; sign: [string, string]; caveSign: [string, string]; trip: string; board: string; atCave: string; color: string }
export const MK_SITES: MkSite[] = [
  {
    zone: 'jabalnur', name: 'Jabal Nur', cave: 'Gua Hira', sign: ['JABAL NUR', 'جبل النور'], caveSign: ['GUA HIRA', 'غار حراء'], color: '#9a6f52',
    trip: 'beberapa kilometer di timur laut Masjidil Haram (perkiraan)',
    board: 'Jabal Nur berarti "bukit cahaya". Di dekat puncaknya ada Gua Hira, tempat Nabi Muhammad ﷺ menyendiri sebelum diangkat menjadi rasul. Di gua inilah wahyu pertama turun lewat Malaikat Jibril: lima ayat pertama surah Al-‘Alaq. Di dunia nyata pendakiannya curam dan memakan kira-kira satu jam atau lebih; di permainan ini jalurnya dipersingkat.',
    atCave: 'Gua Hira sempit, hanya cukup untuk beberapa orang, dan menghadap ke arah Masjidil Haram. Mengunjunginya adalah ziarah sejarah, bukan bagian dari rangkaian ibadah umrah atau haji; tidak ada ibadah khusus yang dituntunkan di sini.',
  },
  {
    zone: 'jabaltsur', name: 'Jabal Tsur', cave: 'Gua Tsur', sign: ['JABAL TSUR', 'جبل ثور'], caveSign: ['GUA TSUR', 'غار ثور'], color: '#8d7358',
    trip: 'beberapa kilometer di selatan Masjidil Haram (perkiraan)',
    board: 'Di Gua Tsur, Nabi Muhammad ﷺ dan Abu Bakar Ash-Shiddiq berlindung selama tiga malam di awal perjalanan hijrah ke Madinah, ketika kaum Quraisy mencari mereka. Peristiwa ini disebut dalam Al-Qur’an, surah At-Taubah ayat 40. Di dunia nyata pendakiannya lebih panjang dan lebih berat daripada Jabal Nur; di permainan ini jalurnya dipersingkat.',
    atCave: 'Dari Gua Tsur, Nabi ﷺ dan Abu Bakar melanjutkan perjalanan ke Madinah lewat jalur yang tidak biasa. Mengunjunginya adalah ziarah sejarah, bukan bagian dari rangkaian ibadah umrah atau haji; tidak ada ibadah khusus yang dituntunkan di sini.',
  },
]
export const MK_SITE_ZONES: string[] = MK_SITES.map((s) => s.zone)
export const isMakkahSite = (z: string): boolean => MK_SITE_ZONES.includes(z)
/** tujuan bus ziarah Makkah (dari halte depan hotel dan dari tiap lokasi) */
export const MAKKAH_DESTINATIONS = ['makkah', ...MK_SITE_ZONES]

/** tanda status peninjauan di tiap kartu sejarah */
export const NOTE = `(${REVIEW_LABEL.BELUM_DITINJAU})`
const up: Pt[] = [[0, 60], HILL.foot as Pt, HILL.top as Pt, [HILL.cave[0], HILL.cave[1] + 3]]
const down: Pt[] = [HILL.top as Pt, HILL.foot as Pt, [0, 60]]
const visit = (s: MkSite, tag: string): Step[] => [
  { id: `${tag}papan`, zone: s.zone, kind: 'interact', text: `Baca papan sejarah di kaki ${s.name}`, route: [[0, 60], [HILL.board[0] - 2.2, HILL.board[1] + 1.5]], prompt: 'Baca papan sejarah',
    card: { title: s.name, body: `${s.board} ${NOTE}` } },
  { id: `${tag}gua`, zone: s.zone, kind: 'reach', text: `Daki jalur batu ke ${s.cave}`, route: up,
    card: { title: s.cave, body: `${s.atCave} ${NOTE}` } },
  { id: `${tag}turun`, zone: s.zone, kind: 'reach', text: 'Turun kembali ke kaki bukit', route: down },
]
/** tempat mutawwif berdiri di pelataran depan hotel, di awal misi */
export const MK_GUIDE: Pt = [-144.5, 295]
export const ZIARAH_MK_STEPS: Step[] = [
  introStep('makkah', [MK_GUIDE[0] + 1.6, MK_GUIDE[1] + 1.2]),
  { id: 'mkhalte', zone: 'makkah', kind: 'reach', text: 'Menuju halte bus ziarah di pelataran depan hotel', route: [[MK_STOP.at[0] + 3, MK_STOP.at[1]]],
    card: { title: 'Ziarah sejarah Makkah', body: 'Rombongan mengunjungi Jabal Nur dan Jabal Tsur dengan bus. Ini ziarah sejarah di luar rangkaian ibadah umrah. Tekan tombol interaksi di halte dan pilih Jabal Nur.' } },
  ...visit(MK_SITES[0], 'nur'),
  ...visit(MK_SITES[1], 'tsur'),
  { id: 'mkpulang', zone: 'makkah', kind: 'reach', radius: 8, text: 'Kembali ke hotel dengan bus: pilih Masjidil Haram', route: [MK_STOP.arrive],
    card: { title: 'Kembali di Makkah', body: 'Ziarah sejarah selesai. Bus berhenti di pelataran depan hotel Tower Zamzam.' } },
]
