import { stepsFor } from '../data/madinahMission'
import type { IhramState } from './ihram'
import { CHAPTERS, canStart, chapterById, type Journey } from './journey'

/**
 * Peta cerita 13 bab (V11) di atas 8 bab yang bisa dimainkan (`CHAPTERS` c1..c8 di `journey.ts`).
 *
 * Peta ini TIDAK menambah mode permainan dan TIDAK mengubah simpanan: status tiap bab cerita diturunkan dari
 * progres yang sudah ada (bab perjalanan yang selesai, langkah misi, fase umrah, status ihram). Simpanan lama
 * langsung terbaca.
 *
 * Satu bab cerita terdiri atas satu atau beberapa `parts`. Tiap bagian menunjuk satu bab perjalanan, seluruhnya
 * atau hanya sampai langkah misi / fase umrah tertentu. Beberapa bab cerita bisa berbagi satu bab perjalanan
 * (mis. tawaf, sa'i, tahallul dan penutup semuanya berada di c8).
 *
 * Urutan Madinah: Masjid Nabawi (c2, CH03) lalu Ziarah Madinah bersama rombongan (c3, CH04; Quba termasuk di dalamnya).
 * Satu pengecualian: simpanan lama yang berhenti di tengah bab Quba pada urutan lama melanjutkan bab Ziarah lebih dulu,
 * sehingga CH04 bisa selesai sebelum CH03. Peta ini melaporkan keadaan itu apa adanya.
 */
export type Npc = 'TOUR_LEADER' | 'MUTAWWIF' | 'RESEPSIONIS' | 'PENGEMUDI' | 'PETUGAS'
export const NPC_LABEL: Record<Npc, string> = { TOUR_LEADER: 'Tour Leader', MUTAWWIF: 'Mutawwif', RESEPSIONIS: 'Resepsionis hotel', PENGEMUDI: 'Pengemudi bus', PETUGAS: 'Petugas' }

/** fase bab umrah, urut; sama dengan `Phase` di store (ditulis ulang di sini supaya logika ini tidak bergantung pada store) */
export const UMRAH_PHASES = ['toStart', 'tawaf', 'maqam', 'zamzam', 'toSafa', 'sai', 'tahallul', 'done'] as const

export interface StoryPart {
  /** bab perjalanan yang dimainkan (c1..c8) */
  c: string
  /** bagian ini selesai begitu langkah misi dengan id ini selesai; kosong = seluruh bab perjalanan */
  untilStep?: string
  /** bagian ini selesai begitu fase umrah ini dilewati; kosong = seluruh bab perjalanan */
  untilPhase?: (typeof UMRAH_PHASES)[number]
}
export interface StoryChapter {
  id: string
  missionId: string
  title: string
  location: string
  npc: Npc[]
  objectives: string[]
  /** bab cerita yang harus selesai lebih dulu */
  prerequisites: string[]
  /** topik knowledge base (`data/kb.ts`) yang dipelajari di bab ini */
  topics: string[]
  parts: StoryPart[]
  /** syarat selesai, dalam kalimat */
  completion: string
}

export const STORY: StoryChapter[] = [
  { id: 'CH01', missionId: 'M01_ARRIVAL_MADINAH', title: 'Tiba di Madinah', location: 'Bandara Madinah', npc: ['PETUGAS', 'TOUR_LEADER', 'PENGEMUDI'], prerequisites: [], topics: [],
    objectives: ['Melewati imigrasi dan mengambil koper', 'Menemui pembimbing di titik kumpul', 'Naik bus rombongan sampai tiba di hotel'],
    parts: [{ c: 'c1', untilStep: 'perjalanan' }], completion: 'Bus rombongan tiba di hotel Madinah.' },
  { id: 'CH02', missionId: 'M02_MADINAH_HOTEL', title: 'Hotel di Madinah', location: 'Hotel Madinah', npc: ['RESEPSIONIS'], prerequisites: ['CH01'], topics: [],
    objectives: ['Check-in di resepsionis', 'Naik lift ke lantai kamar', 'Menyimpan koper di kamar'],
    parts: [{ c: 'c1' }], completion: 'Koper sudah disimpan di kamar.' },
  { id: 'CH03', missionId: 'M03_MASJID_NABAWI', title: 'Masjid Nabawi', location: 'Masjid Nabawi', npc: ['PETUGAS', 'RESEPSIONIS'], prerequisites: ['CH02'], topics: ['adabNabawi'],
    objectives: ['Masuk halaman dan berjalan di bawah payung', 'Menuju Bab As-Salam', 'Mengunjungi Raudhah (simulasi izin)', 'Mengucap salam di depan makam Rasulullah ﷺ', 'Melihat Kubah Hijau dan menuju Baqi\'', 'Kembali ke hotel'],
    parts: [{ c: 'c2' }], completion: 'Kembali ke hotel setelah dari pintu Baqi\'.' },
  { id: 'CH04', missionId: 'M04_MADINAH_ZIARAH', title: 'Ziarah Madinah', location: 'Quba, Qiblatain, Khandaq, Uhud', npc: ['TOUR_LEADER', 'MUTAWWIF', 'PENGEMUDI'], prerequisites: ['CH03'], topics: ['adabNabawi', 'ziarahSejarah'],
    objectives: ['Mengikuti Tour Leader dan rombongan naik bus ke Masjid Quba', 'Mendengar penjelasan mutawwif', 'Berziarah ke Qiblatain, Khandaq dan Uhud', 'Kembali ke hotel'],
    parts: [{ c: 'c3' }], completion: 'Seluruh tempat ziarah dikunjungi dan rombongan kembali ke hotel.' },
  { id: 'CH05', missionId: 'M05_DEPARTURE_PREP', title: 'Persiapan berangkat', location: 'Hotel Madinah', npc: ['TOUR_LEADER'], prerequisites: ['CH04'], topics: ['ihram'],
    objectives: ['Mendengar pengumuman Tour Leader di lobi', 'Menuju titik keberangkatan bus'],
    parts: [{ c: 'c4', untilStep: 'mqhalte' }], completion: 'Tiba di titik keberangkatan bus.' },
  { id: 'CH06', missionId: 'M06_BIR_ALI_MIQAT', title: 'Miqat di Bir Ali', location: 'Masjid Dzul Hulaifah (Bir Ali)', npc: ['TOUR_LEADER', 'MUTAWWIF', 'PENGEMUDI'], prerequisites: ['CH05'], topics: ['miqat', 'ihram', 'talbiyah', 'larangan'],
    objectives: ['Turun dari bus dan membaca papan miqat', 'Bersiap di area persiapan', 'Mendengar penjelasan mutawwif', 'Menyelesaikan langkah niat umrah (simulasi)', 'Kembali ke bus'],
    parts: [{ c: 'c4' }], completion: 'Status ihram IN_IHRAM lewat langkah niat, lalu naik bus kembali.' },
  { id: 'CH07', missionId: 'M07_ROAD_TRIP_MAKKAH', title: 'Perjalanan ke Makkah', location: 'Bus rombongan', npc: ['PENGEMUDI', 'TOUR_LEADER'], prerequisites: ['CH06'], topics: ['talbiyah', 'larangan'],
    objectives: ['Duduk di kursi bus', 'Menempuh perjalanan dalam keadaan berihram', 'Turun di depan hotel di Makkah'],
    parts: [{ c: 'c5' }], completion: 'Turun dari bus di depan hotel di Makkah.' },
  { id: 'CH08', missionId: 'M08_MAKKAH_HOTEL', title: 'Hotel di Makkah', location: 'Tower Zamzam', npc: ['RESEPSIONIS', 'TOUR_LEADER'], prerequisites: ['CH07'], topics: ['ihram', 'larangan'],
    objectives: ['Check-in dan menerima kartu kamar', 'Naik lift dan menyimpan koper', 'Mengenal mal di bawah hotel'],
    parts: [{ c: 'c6' }], completion: 'Check-in selesai dan koper tersimpan; status ihram tidak berubah.' },
  { id: 'CH09', missionId: 'M09_MASJIDIL_HARAM', title: 'Masjidil Haram', location: 'Masjidil Haram', npc: ['MUTAWWIF'], prerequisites: ['CH08'], topics: ['adabHaram'],
    objectives: ['Masuk lewat gerbang', 'Naik ke lantai atas dan melihat Ka\'bah dari balkon', 'Turun ke pelataran Mataf'],
    parts: [{ c: 'c7' }], completion: 'Tiba di pelataran Mataf.' },
  { id: 'CH10', missionId: 'M10_TAWAF', title: 'Tawaf', location: 'Mataf', npc: ['MUTAWWIF'], prerequisites: ['CH09'], topics: ['tawaf', 'adabHaram'],
    objectives: ['Menuju garis sejajar Hajar Aswad', 'Tawaf tujuh putaran dengan Ka\'bah di sebelah kiri, di luar Hijir Ismail', 'Shalat dua rakaat di belakang Maqam Ibrahim', 'Minum air Zamzam'],
    parts: [{ c: 'c8', untilPhase: 'zamzam' }], completion: 'Tujuh putaran tervalidasi, lalu Maqam Ibrahim dan Zamzam.' },
  { id: 'CH11', missionId: 'M11_SAI', title: 'Sa\'i', location: 'Mas\'a (Safa–Marwah)', npc: ['MUTAWWIF'], prerequisites: ['CH10'], topics: ['sai'],
    objectives: ['Menuju Bukit Safa', 'Sa\'i tujuh lintasan, dimulai di Safa dan berakhir di Marwah'],
    parts: [{ c: 'c8', untilPhase: 'sai' }], completion: 'Tujuh lintasan tervalidasi dan lintasan ketujuh berakhir di Marwah.' },
  { id: 'CH12', missionId: 'M12_TAHALLUL', title: 'Tahallul', location: 'Marwah', npc: ['MUTAWWIF'], prerequisites: ['CH11'], topics: ['tahallul'],
    objectives: ['Mempelajari tahallul', 'Melakukan langkah tahallul (simulasi)'],
    parts: [{ c: 'c8', untilPhase: 'tahallul' }], completion: 'Status ihram TAHALLUL_COMPLETE lewat langkah tahallul.' },
  { id: 'CH13', missionId: 'M13_UMRAH_COMPLETION', title: 'Umrah selesai', location: 'Masjidil Haram', npc: ['TOUR_LEADER', 'MUTAWWIF'], prerequisites: ['CH12'], topics: [],
    objectives: ['Melihat ringkasan perjalanan dan sertifikat latihan'],
    parts: [{ c: 'c8' }], completion: 'Bab umrah tercatat selesai di perjalanan.' },
]
export const storyById = (id: string): StoryChapter | null => STORY.find((s) => s.id === id) ?? null

/** keadaan permainan yang dibaca peta cerita; semuanya sudah tersimpan di store */
export interface StoryInput {
  journey: Journey
  /** mode yang sedang dimainkan dan progres misinya */
  mode: string
  missionIndex: number
  missionDone: boolean
  phase: string
  ihram: IhramState
}
export type StoryStatus = 'LOCKED' | 'AVAILABLE' | 'ACTIVE' | 'COMPLETED'

/** sedang memainkan bab perjalanan `c` di dalam perjalanan berbab */
const playing = (c: string, s: StoryInput) => s.journey.active && s.journey.current === c && chapterById(c)?.mode === s.mode

export function partDone(p: StoryPart, s: StoryInput): boolean {
  if (s.journey.done.includes(p.c)) return true
  if (!playing(p.c, s)) return false
  if (p.untilStep) {
    const i = stepsFor(s.mode)?.findIndex((st) => st.id === p.untilStep) ?? -1
    return i >= 0 && (s.missionDone || s.missionIndex > i)
  }
  if (p.untilPhase) {
    // tahallul hanya dianggap selesai bila status ritualnya memang sudah TAHALLUL_COMPLETE
    if (p.untilPhase === 'tahallul') return s.ihram === 'TAHALLUL_COMPLETE'
    const at = UMRAH_PHASES.indexOf(s.phase as (typeof UMRAH_PHASES)[number])
    return at > UMRAH_PHASES.indexOf(p.untilPhase)
  }
  return false
}
export const storyDone = (ch: StoryChapter, s: StoryInput): boolean => ch.parts.every((p) => partDone(p, s))

/** bagian pertama yang belum selesai dari sebuah bab cerita; null bila semuanya selesai */
export const nextPart = (ch: StoryChapter, s: StoryInput): StoryPart | null => ch.parts.find((p) => !partDone(p, s)) ?? null

export function storyStatus(ch: StoryChapter, s: StoryInput): StoryStatus {
  if (storyDone(ch, s)) return 'COMPLETED'
  const part = nextPart(ch, s)!
  if (playing(part.c, s)) {
    // beberapa bab cerita berbagi satu bab perjalanan: yang aktif adalah yang pertama belum selesai
    const first = STORY.find((x) => !storyDone(x, s) && nextPart(x, s)?.c === part.c)
    return first === ch ? 'ACTIVE' : 'LOCKED'
  }
  // terbuka bila bab perjalanannya bisa dimulai dan bab cerita sebelumnya di bab perjalanan yang sama sudah selesai
  const earlier = STORY.slice(0, STORY.indexOf(ch)).filter((x) => x.parts.some((p) => p.c === part.c))
  return canStart(s.journey, part.c) && earlier.every((x) => storyDone(x, s)) ? 'AVAILABLE' : 'LOCKED'
}

/** bab perjalanan (c1..c8) yang dimulai untuk melanjutkan bab cerita ini; null bila sudah selesai atau masih terkunci */
export function storyPlay(ch: StoryChapter, s: StoryInput): string | null {
  const st = storyStatus(ch, s)
  return st === 'AVAILABLE' || st === 'ACTIVE' ? nextPart(ch, s)!.c : null
}
/** bab cerita yang sedang dijalani; null bila pemain tidak berada di perjalanan berbab */
export const currentStory = (s: StoryInput): StoryChapter | null => STORY.find((ch) => storyStatus(ch, s) === 'ACTIVE') ?? null
/** ringkasan untuk jurnal: catatan belajar, bukan nilai ibadah */
export const storyProgress = (s: StoryInput): { done: number; total: number } => ({ done: STORY.filter((ch) => storyDone(ch, s)).length, total: STORY.length })
/** topik knowledge base dari bab cerita yang sudah selesai atau sedang dijalani, tanpa ganda, urut seperti bab */
export function topicsReached(s: StoryInput): string[] {
  const out: string[] = []
  for (const ch of STORY) { const st = storyStatus(ch, s); if (st === 'COMPLETED' || st === 'ACTIVE') for (const t of ch.topics) if (!out.includes(t)) out.push(t) }
  return out
}
/** bab perjalanan yang dipakai peta cerita; dipakai uji untuk memastikan kedelapan bab tercakup */
export const playedChapters = (): string[] => [...new Set(STORY.flatMap((ch) => ch.parts.map((p) => p.c)))].sort()
export const allJourneyChapters = (): string[] => CHAPTERS.map((c) => c.id)
