import { KB_BY_ID } from '../data/kb'

/**
 * Latihan tahallul (fungsi murni): pelajari → soal pemahaman → pilih cara → lakukan (simulasi).
 *
 * - Semua penjelasan dan kunci jawaban adalah kalimat topik `tahallul` di knowledge base (`data/kb.ts`), tanpa materi baru.
 *   Pilihan jawaban yang salah sengaja dibuat jelas di luar tahallul, supaya soal tidak memutuskan perkara yang
 *   rinciannya diperselisihkan ulama.
 * - Soal bukan penilaian: jawaban yang belum tepat boleh diulang tanpa batas dan tidak dicatat sebagai nilai.
 * - Modul ini tidak menyentuh status ihram. Status hanya berubah saat pengendali permainan menjalankan `doTahallul`,
 *   dan layar latihan hanya memanggilnya setelah `state.done` bernilai true.
 */
export type Gender = 'pria' | 'wanita'
export type TahallulStage = 'belajar' | 'soal' | 'praktik'
export const TAHALLUL_STAGES: TahallulStage[] = ['belajar', 'soal', 'praktik']
export const STAGE_LABEL: Record<TahallulStage, string> = { belajar: 'Pelajari', soal: 'Pahami', praktik: 'Lakukan' }
export const TAHALLUL_TOPIC = 'tahallul'

const T = KB_BY_ID[TAHALLUL_TOPIC]
const qa = (id: string) => T.qa.find((x) => x.id === id)!.a
/** kalimat knowledge base yang dipakai latihan ini; uji memastikan semuanya masih ada di `data/kb.ts` */
export const TAHALLUL_TEXT = { apa: qa('tahallul-apa'), pria: T.points[0], wanita: T.points[1], pakaian: T.points[2], rincian: T.points[3] }

export interface QuizOption { id: string; text: string }
export interface Quiz { id: string; q: string; options: QuizOption[]; correct: string; explain: string; only?: Gender }
export const QUIZ: Quiz[] = [
  { id: 'q-akhir', q: 'Apa yang mengakhiri ihram umrah?', correct: 'rambut', explain: TAHALLUL_TEXT.pakaian,
    options: [{ id: 'pakaian', text: 'Berganti dari kain ihram ke pakaian biasa' }, { id: 'rambut', text: 'Mencukur atau memotong rambut' }, { id: 'keluar', text: 'Keluar dari Masjidil Haram' }] },
  { id: 'q-kapan', q: 'Kapan tahallul dilakukan dalam umrah?', correct: 'sai', explain: TAHALLUL_TEXT.apa,
    options: [{ id: 'sai', text: "Setelah sa'i selesai" }, { id: 'tawaf', text: 'Sebelum memulai tawaf' }, { id: 'miqat', text: 'Di miqat, saat berniat' }] },
  { id: 'q-pria', only: 'pria', q: 'Bagaimana tahallul untuk laki-laki?', correct: 'cukur', explain: TAHALLUL_TEXT.pria,
    options: [{ id: 'ganti', text: 'Cukup berganti pakaian' }, { id: 'tidak', text: 'Tidak ada yang perlu dilakukan' }, { id: 'cukur', text: 'Mencukur habis, atau memendekkan rambut secara merata di seluruh kepala' }] },
  { id: 'q-wanita', only: 'wanita', q: 'Bagaimana tahallul untuk perempuan?', correct: 'ujung', explain: TAHALLUL_TEXT.wanita,
    options: [{ id: 'ganti', text: 'Cukup berganti pakaian' }, { id: 'tidak', text: 'Tidak ada yang perlu dilakukan' }, { id: 'ujung', text: 'Memotong ujung rambut kira-kira sepanjang satu ruas jari' }] },
]
export const quizFor = (g: Gender): Quiz[] => QUIZ.filter((q) => !q.only || q.only === g)

export interface Method { id: string; for: Gender; label: string; detail: string }
export const METHODS: Method[] = [
  { id: 'cukur', for: 'pria', label: 'Mencukur habis', detail: 'Lebih utama.' },
  { id: 'pendek', for: 'pria', label: 'Memendekkan rambut', detail: 'Secara merata di seluruh kepala.' },
  { id: 'ujung', for: 'wanita', label: 'Memotong ujung rambut', detail: 'Kira-kira sepanjang satu ruas jari.' },
]
export const methodsFor = (g: Gender): Method[] => METHODS.filter((m) => m.for === g)

export interface TahallulState {
  stage: TahallulStage
  /** nomor soal yang sedang tampil (indeks di `quizFor`) */
  quiz: number
  /** jawaban terakhir pada soal ini; `right` = sudah tepat dan penjelasannya sedang tampil */
  picked: string | null
  right: boolean
  /** semua soal sudah dijawab tepat di sesi ini */
  passed: boolean
  /** latihan dibuka langsung di tahap praktik karena topiknya sudah pernah dipahami */
  skipped: boolean
  method: string | null
  /** langkah tahallul (simulasi) sudah dilakukan: satu-satunya keadaan yang membolehkan `doTahallul` */
  done: boolean
}
/** keadaan awal; pemain yang sudah pernah lulus soal topik ini boleh langsung ke tahap praktik */
export const newTahallul = (learned = false): TahallulState => ({ stage: learned ? 'praktik' : 'belajar', quiz: 0, picked: null, right: false, passed: false, skipped: learned, method: null, done: false })

export type TahallulEvent =
  | { type: 'lanjut' }
  | { type: 'jawab'; option: string }
  | { type: 'pilih'; method: string }
  | { type: 'lakukan' }
  | { type: 'ulang' }

/** satu langkah latihan; peristiwa yang tidak berlaku di tahap itu dikembalikan tanpa perubahan */
export function tahallulNext(s: TahallulState, e: TahallulEvent, g: Gender): TahallulState {
  if (s.done) return s
  const quiz = quizFor(g)
  if (e.type === 'ulang') return { ...newTahallul(false), skipped: s.skipped, passed: s.passed }
  if (s.stage === 'belajar') return e.type === 'lanjut' ? { ...s, stage: 'soal', quiz: 0, picked: null, right: false } : s
  if (s.stage === 'soal') {
    const q = quiz[s.quiz]
    if (e.type === 'jawab' && !s.right) return q.options.some((o) => o.id === e.option) ? { ...s, picked: e.option, right: e.option === q.correct } : s
    if (e.type === 'lanjut' && s.right) return s.quiz + 1 < quiz.length ? { ...s, quiz: s.quiz + 1, picked: null, right: false } : { ...s, stage: 'praktik', picked: null, right: false, passed: true }
    return s
  }
  if (e.type === 'pilih') return methodsFor(g).some((m) => m.id === e.method) ? { ...s, method: e.method } : s
  if (e.type === 'lakukan') return s.method && methodsFor(g).some((m) => m.id === s.method) && (s.passed || s.skipped) ? { ...s, done: true } : s
  return s
}

/** topik tercatat "dipahami" setelah semua soalnya dijawab tepat; ini catatan belajar, bukan nilai ibadah */
export const withLearned = (learned: string[], topic: string): string[] => (learned.includes(topic) || !(topic in KB_BY_ID) ? learned : [...learned, topic])

/**
 * Uji main otomatis: peristiwa berikutnya untuk menempuh latihan lewat langkah-langkahnya, bukan melompat ke akhir.
 * Tiap soal sengaja dijawab keliru sekali lebih dulu (pilihan pertama yang bukan kunci), lalu dijawab tepat, supaya
 * jalur "belum tepat, ulangi" ikut teruji. null = tidak ada lagi yang perlu dilakukan (latihan selesai).
 */
export function autoTahallul(s: TahallulState, g: Gender): TahallulEvent | null {
  if (s.done) return null
  if (s.stage === 'belajar') return { type: 'lanjut' }
  if (s.stage === 'soal') {
    const q = quizFor(g)[s.quiz]
    if (s.right) return { type: 'lanjut' }
    return { type: 'jawab', option: s.picked === null ? q.options.find((o) => o.id !== q.correct)!.id : q.correct }
  }
  return s.method ? { type: 'lakukan' } : { type: 'pilih', method: methodsFor(g)[0].id }
}
/** jejak latihan yang ditempuh lewat layar; dibaca baris #autotest */
export interface TahallulTrail { stages: TahallulStage[]; events: number; wrong: number; done: boolean }
export const newTrail = (): TahallulTrail => ({ stages: [], events: 0, wrong: 0, done: false })
/** catat satu peristiwa yang benar-benar mengubah keadaan latihan */
export function trailStep(t: TahallulTrail, before: TahallulState, after: TahallulState): TahallulTrail {
  if (after === before) return t
  const stages = t.stages.includes(after.stage) ? t.stages : [...t.stages, after.stage]
  const wrong = after.stage === 'soal' && after.picked !== null && !after.right && after.picked !== before.picked ? t.wrong + 1 : t.wrong
  return { stages: t.stages.length ? stages : [before.stage, ...stages.filter((x) => x !== before.stage)], events: t.events + 1, wrong, done: after.done }
}
export const trailText = (t: TahallulTrail): string => (t.events ? `${t.stages.join(',')}${t.done ? ',selesai' : ''}/${t.events}/${t.wrong}` : '-')
