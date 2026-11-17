import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { KB, KB_BY_ID } from '../data/kb'
import { TOPIC_PLAY, TOPIC_QUIZ, newPractice, practiceNext, practiceRows, practiceSummary, topicQuiz, type PracticeEvent, type PracticeState } from './practice'
import { withLearned, type Gender } from './tahallul'

const GENDERS: Gender[] = ['pria', 'wanita']
const texts = (id: string) => { const t = KB_BY_ID[id]; return [t.summary, ...t.points, ...t.qa.map((x) => x.a)] }

describe('isi soal latihan manasik', () => {
  test('setiap topik knowledge base punya soal, dan tidak ada soal untuk topik yang tidak ada', () => {
    expect(Object.keys(TOPIC_QUIZ).sort()).toEqual(KB.map((t) => t.id).sort())
    for (const t of KB) for (const g of GENDERS) expect(topicQuiz(t.id, g).length).toBeGreaterThanOrEqual(2)
  })
  test('penjelasan tiap soal adalah kalimat topiknya sendiri di knowledge base, tanpa materi baru', () => {
    for (const [topic, quiz] of Object.entries(TOPIC_QUIZ)) for (const q of quiz) expect(texts(topic)).toContain(q.explain)
  })
  test('tiap soal punya tepat satu kunci, tiga pilihan atau lebih, tanpa pilihan ganda', () => {
    const ids = new Set<string>()
    for (const quiz of Object.values(TOPIC_QUIZ)) for (const q of quiz) {
      expect(ids.has(q.id)).toBe(false); ids.add(q.id)
      expect(q.options.filter((x) => x.id === q.correct).length).toBe(1)
      expect(new Set(q.options.map((x) => x.id)).size).toBe(q.options.length)
      expect(new Set(q.options.map((x) => x.text)).size).toBe(q.options.length)
      expect(q.options.length).toBeGreaterThanOrEqual(3)
    }
  })
  test('kunci jawaban tidak selalu di posisi yang sama', () => {
    const pos = new Set(Object.values(TOPIC_QUIZ).flat().map((q) => q.options.findIndex((x) => x.id === q.correct)))
    expect(pos.size).toBeGreaterThanOrEqual(3)
  })
  test('tidak ada huruf Arab selain lambang shalawat, dan tidak ada kutipan ayat atau hadis di modul soal', () => {
    const src = readFileSync(join(import.meta.dir, 'practice.ts'), 'utf8')
    expect(src).not.toMatch(/[؀-ۿ]/)
    expect(src).not.toMatch(/\bHR\.|\bQS\./)
  })
  test('tiap topik punya misi praktik yang ada di permainan', () => {
    const modes = ['umrah', 'sai', 'miqat', 'interior', 'nabawi', 'ziarahMd']
    for (const t of KB) expect(modes).toContain(TOPIC_PLAY[t.id].mode)
  })
})

describe('alur latihan satu topik', () => {
  const pass = (topic: string, g: Gender): PracticeEvent[] => [{ type: 'lanjut' }, ...topicQuiz(topic, g).flatMap((q): PracticeEvent[] => [{ type: 'jawab', option: q.correct }, { type: 'lanjut' }])]
  const run = (s: PracticeState, ev: PracticeEvent[], g: Gender) => ev.reduce((a, e) => practiceNext(a, e, g), s)
  test('baca, jawab semua soal dengan tepat, lulus: untuk semua topik dan kedua jenis kelamin', () => {
    for (const t of KB) for (const g of GENDERS) expect(run(newPractice(t.id), pass(t.id, g), g).stage).toBe('lulus')
  })
  test('jawaban yang belum tepat tidak memajukan soal; boleh diulang sampai tepat', () => {
    let s = run(newPractice('tawaf'), [{ type: 'lanjut' }, { type: 'jawab', option: 'tiga' }], 'pria')
    expect(s).toMatchObject({ stage: 'soal', quiz: 0, right: false, picked: 'tiga' })
    expect(practiceNext(s, { type: 'lanjut' }, 'pria')).toBe(s)
    s = practiceNext(s, { type: 'jawab', option: 'tujuh' }, 'pria')
    expect(s.right).toBe(true)
    expect(practiceNext(s, { type: 'lanjut' }, 'pria')).toMatchObject({ quiz: 1, picked: null })
  })
  test('lulus tidak terjangkau tanpa menjawab setiap soal dengan tepat (seluruh keadaan yang terjangkau)', () => {
    for (const t of KB) for (const g of GENDERS) {
      const quiz = topicQuiz(t.id, g)
      const events: PracticeEvent[] = [{ type: 'lanjut' }, ...[...new Set(Object.values(TOPIC_QUIZ).flat().flatMap((q) => q.options.map((x) => x.id)))].map((option): PracticeEvent => ({ type: 'jawab', option }))]
      // tanpa pernah memilih kunci soal terakhir, tahap lulus tidak boleh muncul
      const last = quiz[quiz.length - 1]
      const seen = new Set<string>(), queue = [newPractice(t.id)]
      while (queue.length) {
        const s = queue.pop()!
        for (const e of events) {
          if (e.type === 'jawab' && s.stage === 'soal' && s.quiz === quiz.length - 1 && e.option === last.correct) continue
          const n = practiceNext(s, e, g), k = JSON.stringify(n)
          if (!seen.has(k)) { seen.add(k); queue.push(n) }
        }
      }
      for (const k of seen) expect((JSON.parse(k) as PracticeState).stage).not.toBe('lulus')
    }
  })
  test('ulang mengembalikan ke bacaan; topik tanpa soal tidak bisa masuk tahap soal', () => {
    expect(practiceNext({ ...newPractice('sai'), stage: 'lulus' }, { type: 'ulang' }, 'pria')).toEqual(newPractice('sai'))
    const none = newPractice('tidak-ada')
    expect(practiceNext(none, { type: 'lanjut' }, 'pria')).toBe(none)
  })
})

describe('daftar topik dan catatan belajar', () => {
  test('semua topik urut seperti knowledge base, dengan tanda lulus dari catatan belajar', () => {
    const rows = practiceRows(['sai'], 'wanita')
    expect(rows.map((r) => r.id)).toEqual(KB.map((t) => t.id))
    expect(rows.find((r) => r.id === 'sai')?.learned).toBe(true)
    expect(rows.filter((r) => r.learned).length).toBe(1)
    expect(practiceSummary(['sai', 'bukan-topik'])).toEqual({ done: 1, total: KB.length })
  })
  test('lulus semua topik mengisi catatan belajar sampai penuh, tanpa ganda', () => {
    let learned: string[] = []
    for (const t of KB) { learned = withLearned(learned, t.id); learned = withLearned(learned, t.id) }
    expect(practiceSummary(learned)).toEqual({ done: KB.length, total: KB.length })
  })
  test('modul latihan tidak menyentuh store atau status ritual', () => {
    const src = readFileSync(join(import.meta.dir, 'practice.ts'), 'utf8')
    expect(src).not.toMatch(/useGame|ihramNext|ihramDo|setState|state\/store/)
  })
})
