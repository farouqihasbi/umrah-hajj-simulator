import { findPath } from '../logic/navgraph'
import type { Pt, Step } from '../logic/mission'
import { HARAM_NAV } from './haramNav'

/**
 * Misi "Menjelajahi Masjidil Haram" (master prompt V2, bagian 17): satu perjalanan tanpa putus dari depan hotel,
 * masuk lewat gerbang, menelusuri lorong, tawaf, sa'i, tahallul, lalu kembali ke hotel.
 * Jalan kaki memakai mesin misi umum (`logic/mission.ts`); tawaf, sa'i dan tahallul memakai tahap ibadah yang sudah ada
 * (`Phase` di store) dan di sini hanya berupa langkah `task` yang selesai ketika tahap itu selesai.
 * Rute jalan kaki diambil dari graf navigasi (`data/haramNav.ts`), jadi tidak ada titik yang ditaruh di luar jalur teruji.
 */
export const JELAJAH_ZONE = 'haram'
const at = (id: string): Pt => HARAM_NAV.nodes.find((n) => n.id === id)!.pos
/** titik-titik rute di graf navigasi dari satu simpul ke simpul lain (tanpa simpul awal) */
export const navRoute = (from: string, to: string): Pt[] => (findPath(HARAM_NAV, from, to, { accessible: true }) ?? []).slice(1).map(at)

/** titik mulai: di depan pintu hotel, menghadap pelataran */
export const JELAJAH_START: Pt = [at('hotel')[0] + 2, at('hotel')[1] + 2]

/** langkah ibadah: selesai ketika tahap ibadahnya selesai, bukan ketika pemain tiba di satu titik */
export type RitualStep = 'tawaf' | 'sai' | 'tahallul'
export const isRitualStep = (id: string): id is RitualStep => id === 'tawaf' || id === 'sai' || id === 'tahallul'

export const JELAJAH_STEPS: Step[] = [
  { id: 'hotel', zone: JELAJAH_ZONE, kind: 'reach', text: 'Dari depan hotel, ikuti penanda menuju pelataran selatan Masjidil Haram', route: navRoute('hotel', 'plaza'),
    card: { title: 'Pelataran selatan', body: 'Anda berjalan kaki dari hotel sampai pelataran. Di depan adalah Gerbang Raja Abdulaziz. Jarak dan letak di simulasi ini mengikuti peta terbuka; bentuk bangunan adalah model simulasi, bukan replika resmi.' } },
  { id: 'gerbang', zone: JELAJAH_ZONE, kind: 'reach', text: 'Masuk lewat Gerbang Raja Abdulaziz (nomor 1)', route: [at('abdulaziz')],
    card: { title: 'Gerbang Raja Abdulaziz', body: 'Gerbang utama di sisi selatan. Nomor gerbang di permainan mengikuti data peta terbuka dan perlu dicocokkan dengan papan gerbang terbaru.', dua: 'masuk' } },
  { id: 'koridor', zone: JELAJAH_ZONE, kind: 'reach', text: 'Telusuri lorong di bawah bangunan menuju Mataf', route: [at('abdulaziz_a')],
    card: { title: 'Lorong menuju Mataf', body: 'Lorong ini lurus dari gerbang ke pelataran tawaf. Ingat nomor gerbang tempat Anda masuk supaya mudah kembali ke hotel.' } },
  { id: 'mataf', zone: JELAJAH_ZONE, kind: 'reach', text: 'Keluar ke pelataran Mataf', route: [at('mataf_s')] },
  { id: 'arahan', zone: JELAJAH_ZONE, kind: 'interact', text: 'Dengarkan arahan mutawwif sebelum tawaf', route: [at('mataf_s')], prompt: 'Dengarkan arahan', radius: 6,
    card: { title: 'Arahan mutawwif', body: 'Tawaf dimulai sejajar Hajar Aswad, tujuh putaran berlawanan arah jarum jam, dengan Ka\'bah di sebelah kiri. Setelah itu shalat di belakang Maqam Ibrahim, minum Zamzam, lalu sa\'i dari Safa dan berakhir di Marwah. Penjelasan ini ringkas dan belum ditinjau pembimbing manasik.' } },
  { id: 'tawaf', zone: JELAJAH_ZONE, kind: 'task', text: 'Tawaf tujuh putaran', route: [at('hajar')] },
  { id: 'sai', zone: JELAJAH_ZONE, kind: 'task', text: 'Menuju Safa dan sa\'i tujuh lintasan', route: [at('safa')] },
  { id: 'tahallul', zone: JELAJAH_ZONE, kind: 'task', text: 'Tahallul', route: [at('marwah')] },
  { id: 'keluar', zone: JELAJAH_ZONE, kind: 'reach', text: 'Kembali lewat Mataf ke Gerbang Raja Abdulaziz', route: navRoute('marwah', 'abdulaziz'),
    card: { title: 'Keluar dari masjid', body: 'Anda keluar lewat gerbang yang sama dengan saat masuk. Hotel ada di seberang pelataran selatan.', dua: 'keluar' } },
  { id: 'pulang', zone: JELAJAH_ZONE, kind: 'reach', text: 'Menyeberangi pelataran dan kembali ke hotel', route: navRoute('abdulaziz', 'hotel') },
]

/** urutan 12 butir alur di prompt terhadap langkah misi (untuk dokumentasi dan uji) */
export const JELAJAH_FLOW: [string, string][] = [
  ['Pemain berada di depan hotel', 'hotel'], ['Mengikuti waypoint menuju Masjidil Haram', 'hotel'], ['Memasuki salah satu gerbang', 'gerbang'], ['Menelusuri koridor', 'koridor'],
  ['Menuju area Mataf', 'mataf'], ['Mendengarkan arahan mutawwif', 'arahan'], ['Memulai tawaf', 'tawaf'], ['Menyelesaikan tujuh putaran', 'tawaf'],
  ['Menuju area Safa', 'sai'], ['Menyelesaikan tujuh lintasan sa\'i', 'sai'], ['Melanjutkan simulasi tahallul', 'tahallul'], ['Kembali ke hotel', 'pulang'],
]

/** status ibadah yang dibutuhkan untuk menilai sebuah langkah ibadah */
export interface RitualView { phase: string; tawafDone: boolean; saiDone: boolean }
/** langkah ibadah selesai? tawaf: tujuh putaran selesai dan pemain sudah melanjutkan; sa'i: tujuh lintasan selesai; tahallul: sudah kembali ke tahap jalan kaki */
export function ritualStepDone(id: RitualStep, v: RitualView): boolean {
  if (id === 'tawaf') return v.tawafDone && v.phase !== 'tawaf' && v.phase !== 'toStart' && v.phase !== 'explore'
  if (id === 'sai') return v.tawafDone && v.saiDone
  return v.tawafDone && v.saiDone && v.phase === 'explore'
}
