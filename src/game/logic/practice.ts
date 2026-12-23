import { KB, KB_BY_ID, type KbTopic } from '../data/kb'
import { QUIZ as TAHALLUL_QUIZ, type Gender, type Quiz } from './tahallul'

/**
 * Mode latihan manasik (fungsi murni): untuk tiap topik knowledge base, baca materinya → jawab soal pemahaman → lulus.
 *
 * - Kunci jawaban dan penjelasan tiap soal adalah kalimat topik itu di `data/kb.ts` (diambil lewat penunjuk, bukan
 *   diketik ulang), jadi tidak ada materi manasik baru di sini. Uji `practice.test.ts` memeriksanya.
 * - Pilihan yang salah sengaja dibuat jelas keliru dan di luar perkara yang rinciannya diperselisihkan ulama.
 * - Soal bukan ujian: boleh diulang tanpa batas, tidak ada nilai. Lulus hanya mencatat topik di `learned`
 *   (catatan belajar). Modul ini tidak menyentuh status ritual.
 */
const T = (id: string): KbTopic => KB_BY_ID[id]
const qa = (topic: string, id: string): string => T(topic).qa.find((x) => x.id === id)!.a
const o = (id: string, text: string) => ({ id, text })

export const TOPIC_QUIZ: Record<string, Quiz[]> = {
  miqat: [
    { id: 'miqat-1', q: 'Apa itu miqat?', correct: 'batas', explain: T('miqat').summary,
      options: [o('pintu', 'Nama salah satu pintu Masjidil Haram'), o('batas', 'Batas tempat orang yang hendak umrah atau haji mulai berihram'), o('zamzam', 'Tempat minum air Zamzam')] },
    { id: 'miqat-2', q: 'Dzul Hulaifah (Bir Ali) adalah miqat bagi yang berangkat dari arah mana?', correct: 'madinah', explain: T('miqat').points[0],
      options: [o('madinah', 'Dari arah Madinah'), o('mataf', 'Dari pelataran Mataf'), o('marwah', 'Dari Bukit Marwah')] },
  ],
  ihram: [
    { id: 'ihram-1', q: 'Dengan apa ihram dimulai?', correct: 'niat', explain: T('ihram').summary,
      options: [o('kain', 'Cukup dengan memakai kain ihram'), o('bus', 'Dengan naik bus menuju Makkah'), o('niat', 'Dengan niat di dalam hati untuk masuk ibadah umrah')] },
    { id: 'ihram-2', q: 'Apakah status ihram berubah karena naik bus, masuk hotel, atau berganti pakaian?', correct: 'tidak', explain: T('ihram').points[2],
      options: [o('tidak', 'Tidak; status ihram berlaku sampai tahallul'), o('hotel', 'Ya, berakhir saat masuk hotel'), o('naik', 'Ya, berakhir saat naik bus')] },
  ],
  talbiyah: [
    { id: 'talbiyah-1', q: 'Kapan talbiyah dibaca?', correct: 'ihram', explain: T('talbiyah').summary,
      options: [o('tahallul', 'Hanya setelah tahallul'), o('ihram', 'Setelah berihram, diulang-ulang selama perjalanan'), o('hotel', 'Hanya saat check-in di hotel')] },
    { id: 'talbiyah-2', q: 'Di mana teks Arab, cara baca dan arti talbiyah bisa dibaca di permainan?', correct: 'buku', explain: T('talbiyah').points[0],
      options: [o('peta', 'Di peta Masjidil Haram'), o('dompet', 'Di dompet dan tas belanja'), o('buku', 'Di buku doa')] },
  ],
  larangan: [
    { id: 'larangan-1', q: 'Mana yang termasuk larangan selama berihram?', correct: 'wangi', explain: qa('larangan', 'larangan-apa'),
      options: [o('wangi', 'Memakai wewangian'), o('minum', 'Minum air'), o('jalan', 'Berjalan bersama rombongan')] },
    { id: 'larangan-2', q: 'Kapan larangan ihram berakhir?', correct: 'tahallul', explain: qa('larangan', 'larangan-akhir'),
      options: [o('hotel', 'Saat tiba di hotel'), o('tahallul', 'Setelah tahallul'), o('bus', 'Saat turun dari bus')] },
  ],
  tawaf: [
    { id: 'tawaf-1', q: 'Bagaimana tawaf dilakukan?', correct: 'tujuh', explain: T('tawaf').summary,
      options: [o('tiga', 'Tiga putaran searah jarum jam'), o('satu', 'Satu putaran, arahnya bebas'), o('tujuh', "Tujuh putaran berlawanan arah jarum jam, dengan Ka'bah di sebelah kiri")] },
    { id: 'tawaf-2', q: 'Mengapa tawaf tidak memotong lewat bagian dalam Hijir Ismail?', correct: 'bagian', explain: T('tawaf').points[1],
      options: [o('bagian', "Karena Hijir Ismail termasuk bagian Ka'bah"), o('licin', 'Karena lantainya licin'), o('petugas', 'Karena tempat itu khusus petugas')] },
  ],
  sai: [
    { id: 'sai-1', q: "Sa'i dimulai dan berakhir di mana?", correct: 'safa', explain: T('sai').summary,
      options: [o('marwah', 'Dimulai di Marwah dan berakhir di Safa'), o('safa', 'Dimulai di Safa dan berakhir di Marwah'), o('aswad', 'Dimulai dan berakhir di garis Hajar Aswad')] },
    { id: 'sai-2', q: "Bagaimana lintasan sa'i dihitung?", correct: 'satu', explain: T('sai').points[0],
      options: [o('satu', 'Safa ke Marwah satu lintasan; Marwah ke Safa lintasan berikutnya'), o('pp', 'Pergi dan pulang baru dihitung satu lintasan'), o('bebas', 'Tidak perlu dihitung')] },
  ],
  tahallul: TAHALLUL_QUIZ,
  adabHaram: [
    { id: 'adabharam-1', q: 'Bagaimana bila di dekat Hajar Aswad padat?', correct: 'isyarat', explain: T('adabHaram').points[0],
      options: [o('dorong', 'Mendorong jamaah lain supaya bisa mendekat'), o('isyarat', 'Cukup memberi isyarat dari jauh, tanpa berdesakan'), o('henti', 'Berhenti lama di tengah arus tawaf')] },
    { id: 'adabharam-2', q: 'Dengan kaki mana masuk dan keluar masjid?', correct: 'kanan', explain: T('adabHaram').points[2],
      options: [o('kanan', 'Masuk dengan kaki kanan, keluar dengan kaki kiri'), o('kiri', 'Masuk dengan kaki kiri, keluar dengan kaki kanan'), o('bebas', 'Tidak ada tuntunannya')] },
  ],
  adabNabawi: [
    { id: 'adabnabawi-1', q: 'Bagaimana mengucap salam di depan makam Rasulullah ﷺ?', correct: 'lirih', explain: T('adabNabawi').summary,
      options: [o('keras', 'Dengan suara keras'), o('desak', 'Sambil berdesakan ke depan dan berhenti lama'), o('lirih', 'Dengan suara lirih dan penuh adab, tanpa berhenti lama')] },
    { id: 'adabnabawi-2', q: 'Apakah kunjungan ke Raudhah di permainan merupakan izin Raudhah yang sebenarnya?', correct: 'bukan', explain: T('adabNabawi').points[3],
      options: [o('ya', 'Ya'), o('bukan', 'Bukan'), o('misi', 'Ya, bila misinya selesai')] },
  ],
  ziarahSejarah: [
    { id: 'ziarahsejarah-1', q: 'Apakah ziarah ke tempat bersejarah bagian dari ibadah umrah?', correct: 'bukan', explain: T('ziarahSejarah').summary,
      options: [o('wajib', 'Ya, wajib dilakukan supaya umrah sah'), o('bukan', 'Bukan; ini wisata sejarah untuk mengenal tempat-tempat bersejarah'), o('ganti', "Ya, sebagai pengganti sa'i")] },
    { id: 'ziarahsejarah-2', q: 'Apa saja rangkaian umrah?', correct: 'empat', explain: T('ziarahSejarah').points[0],
      options: [o('empat', "Ihram, tawaf, sa'i dan tahallul"), o('gua', 'Mendaki Jabal Nur dan Jabal Tsur'), o('belanja', 'Check-in hotel dan berbelanja')] },
  ],
}
/** soal sebuah topik untuk karakter pemain (soal khusus jenis kelamin lain dilewati) */
export const topicQuiz = (topic: string, g: Gender): Quiz[] => (TOPIC_QUIZ[topic] ?? []).filter((q) => !q.only || q.only === g)

/** misi yang bisa dimainkan untuk mempraktikkan sebuah topik di dunia 3D */
export const TOPIC_PLAY: Record<string, { mode: string; label: string }> = {
  miqat: { mode: 'miqat', label: 'Misi miqat di Bir Ali' },
  ihram: { mode: 'miqat', label: 'Misi miqat di Bir Ali' },
  talbiyah: { mode: 'miqat', label: 'Misi miqat di Bir Ali' },
  larangan: { mode: 'miqat', label: 'Misi miqat di Bir Ali' },
  tawaf: { mode: 'umrah', label: 'Umrah: mulai dari tawaf' },
  sai: { mode: 'sai', label: "Latihan sa'i" },
  tahallul: { mode: 'sai', label: "Latihan sa'i sampai tahallul" },
  adabHaram: { mode: 'interior', label: 'Mengenal Masjidil Haram' },
  adabNabawi: { mode: 'nabawi', label: 'Kunjungan Masjid Nabawi' },
  ziarahSejarah: { mode: 'ziarahMd', label: 'Ziarah sejarah Madinah terpandu' },
}

export type PracticeStage = 'baca' | 'soal' | 'lulus'
export interface PracticeState {
  topic: string
  stage: PracticeStage
  quiz: number
  picked: string | null
  right: boolean
}
export const newPractice = (topic: string): PracticeState => ({ topic, stage: 'baca', quiz: 0, picked: null, right: false })
export type PracticeEvent = { type: 'lanjut' } | { type: 'jawab'; option: string } | { type: 'ulang' }

/** satu langkah latihan sebuah topik; peristiwa yang tidak berlaku dikembalikan tanpa perubahan */
export function practiceNext(s: PracticeState, e: PracticeEvent, g: Gender): PracticeState {
  const quiz = topicQuiz(s.topic, g)
  if (e.type === 'ulang') return newPractice(s.topic)
  if (s.stage === 'baca') return e.type === 'lanjut' && quiz.length > 0 ? { ...s, stage: 'soal', quiz: 0, picked: null, right: false } : s
  if (s.stage === 'soal') {
    const q = quiz[s.quiz]
    if (e.type === 'jawab' && !s.right) return q.options.some((x) => x.id === e.option) ? { ...s, picked: e.option, right: e.option === q.correct } : s
    if (e.type === 'lanjut' && s.right) return s.quiz + 1 < quiz.length ? { ...s, quiz: s.quiz + 1, picked: null, right: false } : { ...s, stage: 'lulus', picked: null, right: false }
  }
  return s
}

export interface PracticeRow { id: string; topic: string; context: string; learned: boolean; questions: number }
/** daftar topik untuk layar latihan, urut seperti knowledge base */
export const practiceRows = (learned: string[], g: Gender): PracticeRow[] =>
  KB.map((t) => ({ id: t.id, topic: t.topic, context: t.context, learned: learned.includes(t.id), questions: topicQuiz(t.id, g).length }))
export const practiceSummary = (learned: string[]): { done: number; total: number } => ({ done: KB.filter((t) => learned.includes(t.id)).length, total: KB.length })
