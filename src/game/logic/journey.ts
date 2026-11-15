// Perjalanan umrah lengkap: delapan bab yang menyambung misi-misi yang sudah ada menjadi satu alur dari Madinah sampai tahallul di Makkah.
// Tanpa rendering. Bab berikutnya terbuka setelah bab sebelumnya selesai; status ihram dan barang bawaan ikut terbawa antarbab.
// Progres bab adalah catatan belajar, bukan nilai ibadah.
import { KB_BY_ID } from '../data/kb'
import type { IhramState } from './ihram'

export interface Chapter { id: string; mode: string; title: string; summary: string; region: string }
export const CHAPTERS: Chapter[] = [
  { id: 'c1', mode: 'tibaMed', region: 'MADINAH_CITY', title: 'Tiba di Madinah', summary: 'Bandara, imigrasi, bagasi, bus rombongan, lalu check-in dan masuk kamar hotel.' },
  { id: 'c2', mode: 'hari1', region: 'QUBA_REGION', title: 'Hari pertama bersama rombongan', summary: 'Bertemu Tour Leader di lobi, naik bus ke Masjid Quba, mendengar penjelasan mutawwif.' },
  { id: 'c3', mode: 'madinah', region: 'NABAWI_COMPLEX', title: 'Masjid Nabawi dan ziarah Madinah', summary: "Halaman dan payung, Raudhah, salam, Baqi', Quba, Qiblatain, Khandaq, Uhud." },
  { id: 'c4', mode: 'miqat', region: 'BIR_ALI_MIQAT', title: 'Miqat di Bir Ali', summary: 'Berangkat dari hotel, singgah di Dzul Hulaifah, bersiap, lalu langkah niat umrah (simulasi).' },
  { id: 'c5', mode: 'keMakkah', region: 'MADINAH_MAKKAH_HIGHWAY', title: 'Perjalanan bus ke Makkah', summary: 'Duduk di bus rombongan dalam keadaan berihram sampai tiba di depan hotel di Makkah.' },
  { id: 'c6', mode: 'zamzam', region: 'MAKKAH_HOTEL_DISTRICT', title: 'Tiba di Makkah: hotel Tower Zamzam', summary: 'Check-in, kartu kamar, lift, menyimpan koper, lalu mengenal mal di bawah hotel.' },
  { id: 'c7', mode: 'interior', region: 'MASJIDIL_HARAM', title: 'Mengenal Masjidil Haram', summary: 'Masuk lewat gerbang, naik ke lantai atas, melihat Ka\'bah dari balkon, turun ke Mataf.' },
  { id: 'c8', mode: 'umrah', region: 'MATAF', title: "Umrah: tawaf, sa'i, tahallul", summary: "Tawaf tujuh putaran, Maqam Ibrahim, Zamzam, sa'i tujuh lintasan, lalu tahallul." },
]
export type ChapterStatus = 'LOCKED' | 'AVAILABLE' | 'ACTIVE' | 'COMPLETED'
export interface Journey { active: boolean; current: string | null; done: string[] }
export const newJourney = (): Journey => ({ active: false, current: null, done: [] })

export const chapterById = (id: string | null) => CHAPTERS.find((c) => c.id === id) ?? null
/** status satu bab: selesai, sedang dimainkan, terbuka (bab sebelumnya selesai), atau terkunci */
export function chapterStatus(j: Journey, id: string): ChapterStatus {
  const i = CHAPTERS.findIndex((c) => c.id === id)
  if (i < 0) return 'LOCKED'
  if (j.active && j.current === id) return 'ACTIVE'
  if (j.done.includes(id)) return 'COMPLETED'
  return i === 0 || j.done.includes(CHAPTERS[i - 1].id) ? 'AVAILABLE' : 'LOCKED'
}
/** bab pertama yang belum selesai; null bila seluruh perjalanan sudah selesai */
export const nextChapter = (j: Journey): Chapter | null => CHAPTERS.find((c) => !j.done.includes(c.id)) ?? null
/** tandai bab yang sedang dimainkan sebagai selesai (hanya bila mode permainan cocok dengan bab itu) */
export function completeChapter(j: Journey, mode: string): Journey {
  const c = chapterById(j.current)
  if (!j.active || !c || c.mode !== mode || j.done.includes(c.id)) return j
  return { ...j, done: [...j.done, c.id] }
}
export const canStart = (j: Journey, id: string) => chapterStatus(j, id) !== 'LOCKED'
/**
 * status ihram saat sebuah bab dimulai: sebelum dan pada bab miqat belum berihram (niat dilakukan di bab miqat);
 * sesudah miqat sampai sebelum umrah tetap berihram; bab umrah berlangsung dalam ihram. Pindah bab, naik bus, atau masuk hotel tidak mengubahnya.
 */
export function ihramForChapter(id: string): IhramState {
  const i = CHAPTERS.findIndex((c) => c.id === id), miqat = CHAPTERS.findIndex((c) => c.mode === 'miqat'), umrah = CHAPTERS.findIndex((c) => c.mode === 'umrah')
  return i <= miqat ? 'NOT_PREPARED' : i < umrah ? 'IN_IHRAM' : 'UMRAH_IN_PROGRESS'
}
/** barang bawaan (dompet, tas, koper) terbawa ke bab berikutnya begitu perjalanan sudah berjalan */
export const carriesWallet = (j: Journey) => j.done.length > 0

/** ukuran subtitle yang bisa dipilih (pengali ukuran teks) dan panjang maksimum catatan jurnal */
export const SUB_SIZES = [1, 1.25, 1.5]
export const NOTES_MAX = 4000
/**
 * Data belajar dan pengaturan suara yang ditambahkan di skema simpanan versi 2:
 * `learned` = topik knowledge base yang sudah lulus soal pemahaman; `asked` = pertanyaan yang pernah diajukan ke pembimbing;
 * `notes` = catatan perjalanan di jurnal; `subs`/`subSize` = subtitle; `voiceVol` = volume suara pembimbing (0..1).
 * Ini catatan belajar, bukan nilai ibadah, dan tidak memengaruhi status ritual.
 */
export interface Learning { learned: string[]; asked: string[]; notes: string; subs: boolean; subSize: number; voiceVol: number }
export const newLearning = (): Learning => ({ learned: [], asked: [], notes: '', subs: true, subSize: 1, voiceVol: 1 })

/** versi skema simpanan; naikkan bila bentuk data berubah dan tambahkan langkah di `migrateSave` */
export const SAVE_VERSION = 2
const strings = (v: unknown, ok?: (x: string) => boolean): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && (!ok || ok(x))))] : []
/**
 * Migrasi simpanan lama: field yang belum ada diisi nilai aman, progres yang ada tidak dihapus atau diubah.
 * Versi 1 → 2 hanya MENAMBAH field `Learning`; tidak ada field versi 1 yang diganti nama atau dibuang.
 * Fungsi ini aman dijalankan berulang (hasil migrasi yang dimigrasi lagi tidak berubah).
 */
export function migrateSave(state: Record<string, unknown> | null | undefined, _from: number): Record<string, unknown> {
  void _from
  const s = { ...(state ?? {}) }
  const j = s.journey as Partial<Journey> | undefined
  s.journey = { active: !!j?.active, current: typeof j?.current === 'string' ? j.current : null, done: Array.isArray(j?.done) ? j.done.filter((x) => CHAPTERS.some((c) => c.id === x)) : [] }
  if (typeof s.ihram !== 'string') s.ihram = 'NOT_PREPARED'
  if (s.stay === undefined) s.stay = null
  // versi 2: data belajar dan pengaturan suara
  const d = newLearning()
  s.learned = strings(s.learned, (x) => x in KB_BY_ID)
  s.asked = strings(s.asked).slice(0, 300)
  s.notes = typeof s.notes === 'string' ? s.notes.slice(0, NOTES_MAX) : d.notes
  s.subs = typeof s.subs === 'boolean' ? s.subs : d.subs
  s.subSize = SUB_SIZES.includes(s.subSize as number) ? s.subSize : d.subSize
  s.voiceVol = typeof s.voiceVol === 'number' && Number.isFinite(s.voiceVol) ? Math.min(1, Math.max(0, s.voiceVol)) : d.voiceVol
  return s
}
