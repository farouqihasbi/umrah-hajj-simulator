// Perjalanan umrah lengkap: delapan bab yang menyambung misi-misi yang sudah ada menjadi satu alur dari Madinah sampai tahallul di Makkah.
// Tanpa rendering. Bab berikutnya terbuka setelah bab sebelumnya selesai; status ihram dan barang bawaan ikut terbawa antarbab.
// Progres bab adalah catatan belajar, bukan nilai ibadah.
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

/** versi skema simpanan; naikkan bila bentuk data berubah dan tambahkan langkah di `migrateSave` */
export const SAVE_VERSION = 1
/** migrasi simpanan lama: field yang belum ada diisi nilai aman, progres yang ada tidak dihapus */
export function migrateSave(state: Record<string, unknown> | null | undefined, _from: number): Record<string, unknown> {
  void _from
  const s = { ...(state ?? {}) }
  const j = s.journey as Partial<Journey> | undefined
  s.journey = { active: !!j?.active, current: typeof j?.current === 'string' ? j.current : null, done: Array.isArray(j?.done) ? j.done.filter((x) => CHAPTERS.some((c) => c.id === x)) : [] }
  if (typeof s.ihram !== 'string') s.ihram = 'NOT_PREPARED'
  if (s.stay === undefined) s.stay = null
  return s
}
