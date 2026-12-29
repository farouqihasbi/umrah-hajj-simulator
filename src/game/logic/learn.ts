// Cara belajar umrah (tanpa rendering): Mode Belajar (dipandu) dan Latihan (tanpa petunjuk), catatan kesalahan satu permainan,
// dan "kembali ke titik terakhir". Catatan ini hanya mengukur pemahaman tata cara, bukan nilai atau sahnya ibadah.
import { KESALAHAN_BY_ID } from '../data/kesalahan'
import { TOTAL_TRIPS, type SaiState } from './sai'
import { TOTAL_LAPS, type TawafState } from './tawaf'

/** `latihan` tampil sebagai Mode Manasik (id lama dipertahankan supaya simpanan tetap terbaca); `game` = sama tanpa petunjuk, diberi skor */
export type LearnMode = 'belajar' | 'latihan' | 'game'
export const LEARN_LABEL: Record<LearnMode, string> = { belajar: 'Mode Belajar', latihan: 'Mode Manasik', game: 'Mode Game' }
/** cara bermain tanpa petunjuk: urutan dan hitungan diingat sendiri */
export const mandiri = (l: LearnMode): boolean => l !== 'belajar'

/** satu permainan umrah: cara belajarnya, alur utuh atau satu misi, skenario haid, kesalahan yang terjadi, dan petunjuk yang dibuka */
export interface Run { learn: LearnMode; /** alur utuh miqat → bus → umrah tanpa layar menu di antaranya */ flow: boolean; /** sertakan latihan keadaan haid */ haid: boolean; mistakes: Record<string, number>; hints: number; /** kuis lokasi Mode Game yang sudah dijawab: titik → benar? */ kuis: Record<string, boolean> }
export const newRun = (p: Partial<Run> = {}): Run => ({ learn: 'belajar', flow: false, haid: false, mistakes: {}, hints: 0, kuis: {}, ...p })
/** simpanan yang rusak atau dari versi lama kembali ke nilai aman; id kesalahan yang tidak dikenal dibuang */
export function safeRun(v: unknown): Run {
  const r = (v ?? {}) as Partial<Run>, m = typeof r.mistakes === 'object' && r.mistakes ? r.mistakes : {}
  return newRun({
    learn: r.learn === 'latihan' || r.learn === 'game' ? r.learn : 'belajar', flow: r.flow === true, haid: r.haid === true,
    mistakes: Object.fromEntries(Object.entries(m).filter(([k, n]) => k in KESALAHAN_BY_ID && typeof n === 'number' && n > 0)),
    hints: typeof r.hints === 'number' && r.hints > 0 ? r.hints : 0,
    kuis: Object.fromEntries(Object.entries(typeof r.kuis === 'object' && r.kuis ? r.kuis : {}).filter(([, v]) => typeof v === 'boolean')),
  })
}

/** misi yang seluruhnya tanpa petunjuk di Mode Latihan, dan langkah miqat yang harus diingat sendiri; perjalanan bus dan misi lain selalu dipandu */
export const LEARN_MODES = ['umrah', 'sai']
export const LEARN_STEPS = ['mqsiap', 'mqniat']
/** petunjuk (penanda tujuan, panah, hitungan, doa otomatis, kalimat mutawwif) boleh tampil */
export const guided = (run: Run, mode: string, hint: boolean, step?: string): boolean =>
  !mandiri(run.learn) || hint || !(LEARN_MODES.includes(mode) || (mode === 'miqat' && !!step && LEARN_STEPS.includes(step)))

/** kesalahan yang bisa terjadi berkali-kali dalam hitungan detik: layar penjelasannya hanya dibuka pertama kali, selebihnya cukup spanduk */
const ONCE = ['arah', 'balikSai']
/** catat satu kesalahan; `show` = layar penjelasan perlu dibuka */
export function addMistake(run: Run, id: string): { run: Run; show: boolean } {
  if (!(id in KESALAHAN_BY_ID)) return { run, show: false }
  const n = run.mistakes[id] ?? 0
  return { run: { ...run, mistakes: { ...run.mistakes, [id]: n + 1 } }, show: n === 0 || !ONCE.includes(id) }
}
/** yang perlu diulang di akhir permainan, urut menurut banyaknya */
export const mistakeRows = (run: Run) => Object.entries(run.mistakes).map(([id, n]) => ({ ...KESALAHAN_BY_ID[id], n })).sort((a, b) => b.n - a.n)

/** Latihan: pemain menyatakan tawafnya selesai */
export const claimTawaf = (s: TawafState): 'selesai' | 'kurangTawaf' => (s.laps >= TOTAL_LAPS ? 'selesai' : 'kurangTawaf')
/** Latihan: pemain menyatakan sa'inya selesai */
export const claimSai = (s: SaiState): 'selesai' | 'kurangSai' => (s.trips >= TOTAL_TRIPS ? 'selesai' : 'kurangSai')
/** Latihan: pemain menyatakan mulai tawaf di sudut `rel` (radian) dari garis Hajar Aswad; ±6 derajat dianggap sejajar */
export const claimStart = (rel: number): 'mulai' | 'mulaiTawaf' => (Math.abs(rel) <= 0.11 ? 'mulai' : 'mulaiTawaf')

/** pilihan langkah sesudah tawaf di Mode Latihan */
export const NEXT_AFTER_TAWAF: { id: string; teks: string; salah?: string }[] = [
  { id: 'sai', teks: 'Langsung ke Safa untuk sa\'i', salah: 'lewatMaqam' },
  { id: 'maqam', teks: 'Shalat dua rakaat di belakang Maqam Ibrahim' },
  { id: 'tahallul', teks: 'Memotong rambut (tahallul)', salah: 'urutan' },
]

/** tawaf dikembalikan ke awal putaran berjalan: putaran yang sudah lengkap tidak hilang */
export const rewindTawaf = (s: TawafState): TawafState => ({ ...s, lastAngle: null, lapAngle: 0, checkpoint: 0, wrongWay: 0, hijrAt: null, cutAt: null })
/** sa'i dikembalikan ke awal lintasan berjalan */
export const rewindSai = (s: SaiState): SaiState => ({ ...s, lastT: null, mid: false, wrongWay: 0 })
/** nama titik kembali untuk tiap tahap umrah; `saiAwal` = bukit tempat lintasan berjalan dimulai */
export type CheckpointId = 'gerbang' | 'hajar' | 'maqam' | 'zamzam' | 'safa' | 'marwah'
export function checkpointOf(phase: string, sai: SaiState): CheckpointId | null {
  switch (phase) {
    case 'toStart': return 'gerbang'
    case 'tawaf': case 'maqam': return 'hajar'
    case 'zamzam': return 'maqam'
    case 'toSafa': return 'zamzam'
    case 'sai': return sai.heading === 'marwah' ? 'safa' : 'marwah'
    default: return null
  }
}
