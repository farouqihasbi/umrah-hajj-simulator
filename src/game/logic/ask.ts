import { KB, KB_QA, isOfficial, sourceLine, topicsForStage, type KbQa, type KbTopic, type Stage } from '../data/kb'

/**
 * Mesin tanya-jawab pembimbing (mutawwif dan Tour Leader). Fungsi murni: teks masuk, jawaban keluar.
 *
 * - TIDAK ADA model generatif di sini. Pertanyaan bebas dicocokkan dengan kata kunci ke knowledge base (`data/kb.ts`);
 *   jawaban selalu berupa teks yang sudah tertulis di sana, bukan kalimat yang dikarang saat itu.
 * - Pertanyaan tentang keadaan pribadi, hukum fikih yang rinciannya diperselisihkan, sah atau tidaknya ibadah, dan
 *   permintaan dalil dijawab dengan penjelasan keterbatasan dan diarahkan ke pembimbing manusia (`kind: 'limit'`).
 * - Bila tidak ada materi yang cocok, dipakai jawaban cadangan (`kind: 'fallback'`).
 * - Modul ini tidak mengimpor store dan jawabannya tidak membawa perintah apa pun: percakapan tidak bisa mengubah
 *   status ritual. Status hanya diubah oleh pengendali permainan (`logic/ihram.ts`, `tawaf.ts`, `sai.ts`).
 */
export type Guide = 'mutawwif' | 'tourleader'
export type AnswerKind = 'kb' | 'ops' | 'limit' | 'fallback'
export type LimitReason = 'pribadi' | 'fikih' | 'dalil'
export interface Answer {
  kind: AnswerKind
  guide: Guide
  text: string
  /** asal jawaban, selalu ditampilkan di bawah teks */
  source: string
  topicId?: string
  qaId?: string
  limit?: LimitReason
  /** pertanyaan lebih tepat untuk pembimbing yang lain */
  redirect?: Guide
  /** true hanya bila topiknya sudah ditinjau dan nama peninjau tercatat */
  official: boolean
}

export const GUIDE_NAME: Record<Guide, string> = { mutawwif: 'Mutawwif', tourleader: 'Tour Leader' }
export const LIMIT_TEXT: Record<LimitReason, string> = {
  pribadi: 'Pertanyaan ini menyangkut keadaan pribadi Anda, dan simulator ini tidak dapat memutuskannya. Sampaikan kepada pembimbing manasik atau mutawwif rombongan Anda agar dijawab sesuai keadaan Anda.',
  fikih: 'Pertanyaan ini menyangkut hukum fikih yang rinciannya bisa berbeda menurut pendapat ulama. Simulator ini tidak memberi fatwa dan tidak memutuskan sah atau tidaknya ibadah. Tanyakan kepada pembimbing manasik yang kompeten.',
  dalil: 'Saya tidak mengutip ayat atau hadis di luar yang tercantum di buku doa permainan beserta rujukannya. Untuk dalil selengkapnya, tanyakan kepada pembimbing manasik Anda.',
}
export const FALLBACK_TEXT = 'Saya belum punya materi tentang itu di simulator ini. Pilih salah satu pertanyaan yang tersedia, atau tanyakan kepada pembimbing manasik rombongan Anda.'
const SRC_LIMIT = 'Penjelasan keterbatasan simulator · bukan jawaban atas pertanyaan Anda'
const SRC_FALLBACK = 'Tidak ada materi yang cocok di knowledge base permainan'
const SRC_OPS = 'Informasi operasional permainan (simulasi) · bukan materi manasik'

/** huruf kecil, tanpa tanda baca dan tanpa apostrof ("sa'i" → "sai"), spasi tunggal */
export function normalize(text: string): string {
  return text.toLowerCase().replace(/[’'`]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()
}
const has = (norm: string, phrase: string) => ` ${norm} `.includes(` ${normalize(phrase)} `)

const LIMIT_WORDS: Record<LimitReason, string[]> = {
  pribadi: ['haid', 'haidh', 'menstruasi', 'datang bulan', 'nifas', 'hamil', 'sakit', 'obat', 'lupa', 'terlanjur', 'tidak sengaja', 'batal', 'kentut', 'pingsan', 'mahram', 'badal'],
  fikih: ['sah', 'hukum', 'hukumnya', 'mazhab', 'madzhab', 'khilaf', 'ikhtilaf', 'perbedaan pendapat', 'fatwa', 'dam', 'fidyah', 'denda', 'kafarat', 'kaffarat', 'haram hukumnya', 'makruh', 'wajib atau sunnah', 'berdosa', 'dosa'],
  dalil: ['dalil', 'dalilnya', 'hadis', 'hadits', 'ayat', 'riwayat', 'sahih', 'shahih', 'sanad'],
}
/** alasan sebuah pertanyaan bebas tidak dijawab dari knowledge base; null = boleh dicari jawabannya */
export function limitReason(question: string): LimitReason | null {
  const n = normalize(question)
  for (const r of ['pribadi', 'fikih', 'dalil'] as LimitReason[]) if (LIMIT_WORDS[r].some((w) => has(n, w))) return r
  return null
}

const STOP = new Set('apa itu yang di ke dari dan atau saya aku kami kita kapan bagaimana cara apakah untuk saat harus boleh dulu ini kalau adalah mengapa kenapa berapa dengan pada sudah dilakukan dibaca ya dong tolong jelaskan tentang mau ingin bisa ada tidak juga lagi nya'.split(' '))
const tokens = (text: string): string[] => normalize(text).split(' ').filter((w) => w.length > 1 && !STOP.has(w))

const kbAnswer = (t: KbTopic, qa: KbQa | null): Answer => ({
  kind: 'kb', guide: 'mutawwif', text: qa ? qa.a : t.summary, source: sourceLine(t), topicId: t.id, qaId: qa?.id, official: isOfficial(t),
})
const limitAnswer = (guide: Guide, limit: LimitReason): Answer => ({ kind: 'limit', guide, text: LIMIT_TEXT[limit], source: SRC_LIMIT, limit, official: false })
const fallbackAnswer = (guide: Guide, redirect?: Guide): Answer => ({
  kind: 'fallback', guide, source: SRC_FALLBACK, official: false, redirect,
  text: redirect ? `Itu sebaiknya ditanyakan kepada ${GUIDE_NAME[redirect]}. ${redirect === 'mutawwif' ? 'Saya mengurus jadwal, titik kumpul dan kendaraan; penjelasan manasik dipegang mutawwif.' : 'Saya menjelaskan manasik; jadwal, titik kumpul dan kendaraan dipegang Tour Leader.'}` : FALLBACK_TEXT,
})

/** topik dan tanya-jawab yang paling cocok dengan pertanyaan bebas; null bila tidak ada yang cukup cocok */
export function matchKb(question: string): { topic: KbTopic; qa: KbQa | null } | null {
  const n = normalize(question), words = new Set(tokens(question))
  let best: { topic: KbTopic; qa: KbQa | null; score: number } | null = null
  for (const topic of KB) {
    const kw = topic.keywords.filter((k) => has(n, k)).length
    const scored = topic.qa.map((qa) => ({ qa, overlap: tokens(qa.q).filter((w) => words.has(w)).length })).sort((a, b) => b.overlap - a.overlap)
    const top = scored[0], second = scored[1]?.overlap ?? 0
    if (kw === 0 && top.overlap < 2) continue
    // tanya-jawab tertentu hanya dipakai bila jelas paling cocok; selain itu ringkasan topiknya
    const qa = top.overlap >= 2 || (top.overlap === 1 && second === 0) ? top.qa : null
    const score = kw * 2 + top.overlap
    if (!best || score > best.score) best = { topic, qa, score }
  }
  return best ? { topic: best.topic, qa: best.qa } : null
}

/** keadaan permainan yang boleh dibaca Tour Leader untuk menjawab; semuanya teks yang sudah tampil di HUD */
export interface OpsContext { chapter?: string; objective?: string; next?: string[]; hotel?: string }
export interface OpsQa { id: string; q: string; keywords: string[]; a: (c: OpsContext) => string }
export const TL_QA: OpsQa[] = [
  { id: 'tl-sekarang', q: 'Apa yang harus saya lakukan sekarang?', keywords: ['lakukan sekarang', 'tujuan', 'ke mana', 'kemana', 'harus apa'],
    a: (c) => (c.objective ? `Tujuan Anda sekarang: ${c.objective}.${c.chapter ? ` Kita berada di bab "${c.chapter}".` : ''} Ikuti tiang cahaya hijau.` : 'Saat ini tidak ada tujuan wajib. Anda bebas menjelajah; buka peta untuk memilih tujuan.') },
  { id: 'tl-jadwal', q: 'Apa jadwal berikutnya?', keywords: ['jadwal', 'berikutnya', 'selanjutnya', 'agenda', 'acara'],
    a: (c) => (c.next?.length ? `Berikutnya: ${c.next.slice(0, 3).join('; ')}. Jadwal lengkap ada di layar jeda.` : 'Tidak ada langkah berikutnya di jadwal bab ini. Jadwal lengkap ada di layar jeda.') },
  { id: 'tl-kumpul', q: 'Di mana titik kumpul?', keywords: ['titik kumpul', 'kumpul', 'berkumpul'],
    a: () => 'Titik kumpul kita di lobi hotel, dan di halte bus setiap kali turun dari kendaraan. Kalau terpisah, kembali ke titik kumpul terakhir.' },
  { id: 'tl-tertinggal', q: 'Bagaimana kalau saya tertinggal?', keywords: ['tertinggal', 'terpisah', 'tersesat', 'hilang', 'nyasar'],
    a: () => 'Saya akan berhenti dan menunggu sampai Anda terlihat lagi. Ikuti tiang cahaya hijau untuk menyusul rombongan, atau kembali ke titik kumpul terakhir.' },
  { id: 'tl-hotel', q: 'Di mana hotel kita?', keywords: ['hotel', 'kamar', 'penginapan', 'check in', 'checkin'],
    a: (c) => (c.hotel ? `Hotel rombongan: ${c.hotel}. Nomor kamar ada di kartu kamar Anda setelah check-in.` : 'Hotel rombongan ditunjukkan saat check-in. Nomor kamar ada di kartu kamar Anda.') },
  { id: 'tl-bus', q: 'Bagaimana dengan bus rombongan?', keywords: ['bus', 'kendaraan', 'berangkat', 'keberangkatan', 'naik'],
    a: () => 'Bus menunggu di halte atau area parkir yang ditandai tiang cahaya hijau. Saya menghitung ulang jamaah sebelum berangkat, jadi naiklah bersama rombongan.' },
  { id: 'tl-hadir', q: 'Siapa saja anggota rombongan?', keywords: ['rombongan', 'anggota', 'manifest', 'daftar hadir', 'absen', 'jamaah'],
    a: () => 'Daftar hadir rombongan di permainan berisi nama contoh, bukan data jamaah sungguhan. Saya memeriksanya setiap kali rombongan berpindah tempat.' },
]
const opsAnswer = (qa: OpsQa, c: OpsContext): Answer => ({ kind: 'ops', guide: 'tourleader', text: qa.a(c), source: SRC_OPS, qaId: qa.id, official: false })

/** pertanyaan yang ditawarkan sebagai tombol: mutawwif menurut tahap perjalanan, Tour Leader selalu daftar yang sama */
export function suggestions(guide: Guide, stage: Stage): { id: string; q: string }[] {
  if (guide === 'tourleader') return TL_QA.map(({ id, q }) => ({ id, q }))
  return topicsForStage(stage).flatMap((t) => t.qa.map(({ id, q }) => ({ id, q })))
}

/** jawaban untuk pertanyaan pilihan (tombol); id yang tidak dikenal mendapat jawaban cadangan */
export function askById(guide: Guide, id: string, ctx: OpsContext = {}): Answer {
  if (guide === 'tourleader') { const qa = TL_QA.find((x) => x.id === id); return qa ? opsAnswer(qa, ctx) : fallbackAnswer(guide) }
  const hit = KB_QA.find((x) => x.qa.id === id)
  return hit ? kbAnswer(hit.topic, hit.qa) : fallbackAnswer(guide)
}

/** jawaban untuk pertanyaan yang diketik bebas */
export function askFree(guide: Guide, question: string, ctx: OpsContext = {}): Answer {
  if (!normalize(question)) return fallbackAnswer(guide)
  const limit = limitReason(question)
  if (limit) return limitAnswer(guide, limit)
  const n = normalize(question), kb = matchKb(question)
  const ops = TL_QA.map((qa) => ({ qa, hits: qa.keywords.filter((k) => has(n, k)).length })).sort((a, b) => b.hits - a.hits)[0]
  if (guide === 'mutawwif') return kb ? kbAnswer(kb.topic, kb.qa) : fallbackAnswer(guide, ops.hits ? 'tourleader' : undefined)
  // Tour Leader tidak menjelaskan manasik: pertanyaan yang cocok dengan knowledge base diarahkan ke mutawwif
  if (kb) return fallbackAnswer(guide, 'mutawwif')
  return ops.hits ? opsAnswer(ops.qa, ctx) : fallbackAnswer(guide)
}

/** tahap perjalanan dari mode dan fase permainan, untuk memilih pertanyaan yang ditawarkan */
export function stageOf(mode: string, phase: string): Stage {
  if (mode === 'miqat') return 'miqat'
  if (mode === 'keMakkah' || mode === 'kereta') return 'perjalanan'
  if (mode === 'umrah' || mode === 'sai') {
    if (phase === 'toSafa' || phase === 'sai') return 'sai'
    if (phase === 'tahallul' || phase === 'done') return 'tahallul'
    return 'tawaf'
  }
  if (['zamzam', 'interior', 'jelajah', 'makkahFree', 'free', 'mwHaram', 'tibaJed', 'belanja'].includes(mode)) return 'makkah'
  return 'madinah'
}

/** mode yang tidak punya panel tanya: pemain sendiri yang menjadi pembimbing, atau materinya belum ada di knowledge base (haji) */
const NO_ASK = ['tlQuba', 'mwHaram', 'haji']
export const askAvailable = (mode: string): boolean => !NO_ASK.includes(mode)
/** pembimbing yang dibuka lebih dulu: mutawwif pada tahap manasik, Tour Leader pada tahap perjalanan dan kota */
export const defaultGuide = (stage: Stage): Guide => (stage === 'madinah' || stage === 'makkah' || stage === 'perjalanan' ? 'tourleader' : 'mutawwif')

/** tujuan sekarang dan langkah berikutnya dari daftar langkah misi; teksnya sama dengan yang tampil di HUD dan jadwal */
export function opsFromSteps(steps: { text: string; female?: { text?: string } }[] | null | undefined, index: number, done: boolean, female: boolean): Pick<OpsContext, 'objective' | 'next'> {
  if (!steps || done) return {}
  const text = (st: { text: string; female?: { text?: string } }) => (female && st.female?.text) || st.text
  return { objective: steps[index] ? text(steps[index]) : undefined, next: steps.slice(index + 1).map(text) }
}

/** jumlah maksimum pertanyaan yang dicatat */
export const ASKED_MAX = 300
/**
 * Catatan "pernah ditanyakan" untuk jurnal: hanya id pertanyaan yang sudah tertulis di permainan.
 * Teks yang diketik pemain TIDAK disimpan (bisa memuat keadaan pribadi), begitu juga jawaban keterbatasan dan cadangan.
 */
export function recordAsked(asked: string[], a: Answer): string[] {
  if (!a.qaId || (a.kind !== 'kb' && a.kind !== 'ops') || asked.includes(a.qaId)) return asked
  return [...asked, a.qaId].slice(-ASKED_MAX)
}
/** teks pertanyaan dari id yang tercatat; null bila id tidak dikenal lagi */
export function askedQuestion(id: string): { guide: Guide; q: string } | null {
  const kb = KB_QA.find((x) => x.qa.id === id)
  if (kb) return { guide: 'mutawwif', q: kb.qa.q }
  const tl = TL_QA.find((x) => x.id === id)
  return tl ? { guide: 'tourleader', q: tl.q } : null
}
