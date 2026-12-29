// Perjalanan umrah lengkap: delapan bab yang menyambung misi-misi yang sudah ada menjadi satu alur dari Madinah sampai tahallul di Makkah.
// Tanpa rendering. Bab berikutnya terbuka setelah bab sebelumnya selesai; status ihram dan barang bawaan ikut terbawa antarbab.
// Progres bab adalah catatan belajar, bukan nilai ibadah.
import { KB_BY_ID } from '../data/kb'
import type { IhramState } from './ihram'

export interface Chapter { id: string; mode: string; title: string; summary: string; region: string }
export const CHAPTERS: Chapter[] = [
  { id: 'c1', mode: 'tibaMed', region: 'MADINAH_CITY', title: 'Tiba di Madinah', summary: 'Bandara, imigrasi, bagasi, bus rombongan, lalu check-in dan masuk kamar hotel.' },
  // urutan sejak skema simpanan versi 3: Masjid Nabawi dulu, baru ziarah (Quba termasuk di dalamnya); lihat `migrateOrder`
  { id: 'c2', mode: 'nabawi', region: 'NABAWI_COMPLEX', title: 'Masjid Nabawi', summary: "Halaman dan payung, Bab As-Salam, Raudhah, salam kepada Rasulullah ﷺ, Kubah Hijau, pintu Baqi'." },
  { id: 'c3', mode: 'madinah', region: 'MADINAH_ZIARAH', title: 'Ziarah Madinah bersama rombongan', summary: 'Tour Leader di lobi, bus ke Masjid Quba, penjelasan mutawwif, lalu Qiblatain, Khandaq dan Uhud.' },
  { id: 'c4', mode: 'miqat', region: 'BIR_ALI_MIQAT', title: 'Miqat di Bir Ali', summary: 'Berangkat dari hotel, singgah di Dzul Hulaifah, bersiap, lalu langkah niat umrah (simulasi).' },
  { id: 'c5', mode: 'keMakkah', region: 'MADINAH_MAKKAH_HIGHWAY', title: 'Perjalanan bus ke Makkah', summary: 'Duduk di bus rombongan dalam keadaan berihram sampai tiba di depan hotel di Makkah.' },
  { id: 'c6', mode: 'zamzam', region: 'MAKKAH_HOTEL_DISTRICT', title: 'Tiba di Makkah: hotel Tower Zamzam', summary: 'Check-in, kartu kamar, lift, menyimpan koper, lalu mengenal mal di bawah hotel.' },
  { id: 'c7', mode: 'interior', region: 'MASJIDIL_HARAM', title: 'Mengenal Masjidil Haram', summary: 'Masuk lewat gerbang, naik ke lantai atas, melihat Ka\'bah dari balkon, turun ke Mataf.' },
  { id: 'c8', mode: 'umrah', region: 'MATAF', title: "Umrah: tawaf, sa'i, tahallul", summary: "Tawaf tujuh putaran, Maqam Ibrahim, Zamzam, sa'i tujuh lintasan, lalu tahallul." },
]
/** bab Ziarah Madinah (memuat Quba) */
export const ZIARAH_CHAPTER = 'c3'
export type ChapterStatus = 'LOCKED' | 'AVAILABLE' | 'ACTIVE' | 'COMPLETED'
/**
 * `qubaDone` hanya ada pada simpanan lama yang sudah menyelesaikan bab Quba (urutan lama) tetapi belum bab Ziarah yang baru:
 * bab Ziarah lalu dimulai dari langkah sesudah Quba, supaya Quba tidak diulang. Tanda ini hilang begitu bab Ziarah selesai.
 */
export interface Journey { active: boolean; current: string | null; done: string[]; qubaDone?: boolean }
export const newJourney = (): Journey => ({ active: false, current: null, done: [] })

export const chapterById = (id: string | null) => CHAPTERS.find((c) => c.id === id) ?? null
/** status satu bab: selesai, sedang dimainkan, terbuka (bab sebelumnya selesai), atau terkunci */
export function chapterStatus(j: Journey, id: string): ChapterStatus {
  const i = CHAPTERS.findIndex((c) => c.id === id)
  if (i < 0) return 'LOCKED'
  if (j.active && j.current === id) return 'ACTIVE'
  if (j.done.includes(id)) return 'COMPLETED'
  // terbuka hanya bila SEMUA bab sebelumnya selesai (simpanan lama bisa menyelesaikan bab 3 lebih dulu daripada bab 2)
  return CHAPTERS.slice(0, i).every((c) => j.done.includes(c.id)) ? 'AVAILABLE' : 'LOCKED'
}
/** bab pertama yang belum selesai; null bila seluruh perjalanan sudah selesai */
export const nextChapter = (j: Journey): Chapter | null => CHAPTERS.find((c) => !j.done.includes(c.id)) ?? null
/** tandai bab yang sedang dimainkan sebagai selesai (hanya bila mode permainan cocok dengan bab itu) */
export function completeChapter(j: Journey, mode: string): Journey {
  const c = chapterById(j.current)
  if (!j.active || !c || c.mode !== mode || j.done.includes(c.id)) return j
  const { qubaDone, ...rest } = j
  // bab Ziarah selesai: tanda "Quba sudah dikunjungi" tidak diperlukan lagi
  return { ...rest, ...(qubaDone && c.id !== ZIARAH_CHAPTER ? { qubaDone } : {}), done: [...j.done, c.id] }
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

/** susunan misi lama (skema versi 1–2) yang dipakai untuk menerjemahkan simpanan; angka ini sejarah, jangan diubah */
export const OLD_ORDER = { nabawiSteps: 12, madinahSteps: 17, hari1QubaSteps: 7 } as const
/** langkah pertama sesudah bagian Quba di misi Ziarah yang baru (Masjid Qiblatain), dan jumlah langkah misi itu */
export const ZIARAH = { afterQuba: 7, steps: 11 } as const
/**
 * Skema versi 3: urutan Madinah menjadi Masjid Nabawi (c2, mode `nabawi`) lalu Ziarah Madinah (c3, mode `madinah`, memuat Quba).
 * Sebelumnya c2 = hari pertama ke Quba (mode `hari1`) dan c3 = Masjid Nabawi + ziarah (mode `madinah`, 17 langkah).
 * Id `c2` dan `c3` berganti arti, jadi simpanan lama diterjemahkan di sini. Tidak ada progres yang dibuang:
 * - c2 dan c3 lama selesai            → c2 dan c3 baru selesai.
 * - c2 lama selesai, c3 belum         → c2 baru (Nabawi) BELUM selesai; `qubaDone` dipasang supaya bab Ziarah mulai sesudah Quba.
 * - sedang di tengah c2 lama (Quba)   → lanjut di langkah yang sama pada bab Ziarah baru (tujuh langkah awalnya identik);
 *                                       sesudah itu permainan menawarkan bab Nabawi (bab pertama yang belum selesai).
 * - sedang di tengah c3 lama, langkah 1–12 (Nabawi)  → lanjut di langkah yang sama pada bab Nabawi baru; `qubaDone` dipasang.
 * - sedang di tengah c3 lama, langkah 13–17 (ziarah) → bab Nabawi tercatat selesai; lanjut di bab Ziarah pada tempat yang setara.
 * - misi `madinah` lepas (di luar perjalanan) di tengah jalan → mode dan nomor langkah dipetakan dengan aturan yang sama.
 */
export function migrateOrder(s: Record<string, unknown>): void {
  const j = s.journey as Journey
  const had2 = j.done.includes('c2'), had3 = j.done.includes('c3')
  const order = (ids: string[]) => CHAPTERS.map((c) => c.id).filter((id) => ids.includes(id))
  let done = order(had3 ? [...j.done, 'c2'] : j.done.filter((x) => x !== 'c2'))
  let qubaDone = had2 && !had3, active = j.active, current = j.current
  const m = s.mission as { index?: number; done?: boolean } | undefined
  const i = typeof m?.index === 'number' ? m.index : 0
  const setMission = (index: number) => { s.mission = { ...(m ?? {}), index, wp: 0, waited: 0, zone: '' } }
  const playing = (c: string) => active && current === c && !had3
  if (s.mode === 'madinah') {
    if (m?.done) setMission(ZIARAH.steps)
    else if (i < OLD_ORDER.nabawiSteps) { s.mode = 'nabawi'; if (playing('c3')) current = 'c2' }
    else {
      // langkah lama 13 (menuju Quba) dan 14 (Qiblatain) → Qiblatain; 15 → Khandaq; 16 → Uhud; 17 → pulang
      setMission(ZIARAH.afterQuba + Math.max(0, i - (OLD_ORDER.nabawiSteps + 1)))
      if (playing('c3')) { current = 'c3'; done = order([...done, 'c2']); qubaDone = false }
    }
  } else if (s.mode === 'hari1' && playing('c2') && !had2 && !m?.done) {
    s.mode = 'madinah'; current = 'c3'
    if (i >= OLD_ORDER.hari1QubaSteps) setMission(ZIARAH.afterQuba)
  }
  // penunjuk bab lama yang tidak sedang dimainkan dilepas; daftar bab menentukan bab berikutnya dari `done`
  const mode = s.mode, valid = active && ((current === 'c2' && mode === 'nabawi') || (current === 'c3' && mode === 'madinah') || (current !== 'c2' && current !== 'c3'))
  if ((current === 'c2' || current === 'c3') && !valid) { active = false; current = null }
  s.journey = { active, current, done, ...(qubaDone ? { qubaDone: true } : {}) }
  // misi lepas "Masjid Nabawi" adalah bagian dari misi Madinah lama: yang sudah menyelesaikannya dianggap menyelesaikan keduanya
  const p = s.progress as { jamaah?: unknown } | undefined
  if (p && Array.isArray(p.jamaah) && p.jamaah.includes('madinah') && !p.jamaah.includes('nabawi')) s.progress = { ...p, jamaah: [...p.jamaah, 'nabawi'] }
}

/** ukuran subtitle yang bisa dipilih (pengali ukuran teks) dan panjang maksimum catatan jurnal */
export const SUB_SIZES = [1, 1.25, 1.5]
export const NOTES_MAX = 4000
/**
 * Data belajar dan pengaturan suara yang ditambahkan di skema simpanan versi 2:
 * `learned` = topik knowledge base yang sudah lulus soal pemahaman; `asked` = pertanyaan yang pernah diajukan ke pembimbing;
 * `notes` = catatan perjalanan di jurnal; `subs`/`subSize` = subtitle; `voiceVol` = volume suara pembimbing (0..1); `azanVol` = volume suara adzan (0 = mati).
 * Ini catatan belajar, bukan nilai ibadah, dan tidak memengaruhi status ritual.
 */
export interface Learning { learned: string[]; asked: string[]; notes: string; subs: boolean; subSize: number; voiceVol: number; azanVol: number }
export const newLearning = (): Learning => ({ learned: [], asked: [], notes: '', subs: true, subSize: 1, voiceVol: 1, azanVol: 0.7 })

/** versi skema simpanan; naikkan bila bentuk data berubah dan tambahkan langkah di `migrateSave` */
export const SAVE_VERSION = 4
const strings = (v: unknown, ok?: (x: string) => boolean): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && (!ok || ok(x))))] : []
/**
 * Migrasi simpanan lama: field yang belum ada diisi nilai aman, progres yang ada tidak dihapus atau diubah.
 * Versi 1 → 2 hanya MENAMBAH field `Learning`; tidak ada field versi 1 yang diganti nama atau dibuang.
 * Fungsi ini aman dijalankan berulang (hasil migrasi yang dimigrasi lagi tidak berubah).
 */
export function migrateSave(state: Record<string, unknown> | null | undefined, from: number): Record<string, unknown> {
  const s = { ...(state ?? {}) }
  const j = s.journey as Partial<Journey> | undefined
  s.journey = { active: !!j?.active, current: typeof j?.current === 'string' ? j.current : null, done: Array.isArray(j?.done) ? j.done.filter((x) => CHAPTERS.some((c) => c.id === x)) : [], ...(j?.qubaDone === true ? { qubaDone: true } : {}) }
  // versi 3: urutan Madinah berubah; hanya untuk simpanan di bawah versi 3 supaya bab tidak tertukar dua kali
  if (!(from >= 3)) migrateOrder(s)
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
  s.azanVol = typeof s.azanVol === 'number' && Number.isFinite(s.azanVol) ? Math.min(1, Math.max(0, s.azanVol)) : d.azanVol
  return s
}
