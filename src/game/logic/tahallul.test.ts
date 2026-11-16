import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { KB_BY_ID } from '../data/kb'
import { ihramNext } from './ihram'
import { METHODS, QUIZ, TAHALLUL_TEXT, autoTahallul, methodsFor, newTahallul, newTrail, quizFor, tahallulNext, trailStep, trailText, withLearned, type Gender, type TahallulEvent, type TahallulState } from './tahallul'

const GENDERS: Gender[] = ['pria', 'wanita']
const run = (g: Gender, events: TahallulEvent[], from = newTahallul()) => events.reduce((s, e) => tahallulNext(s, e, g), from)
/** urutan yang benar sampai tahap praktik */
const toPractice = (g: Gender): TahallulEvent[] => [{ type: 'lanjut' }, ...quizFor(g).flatMap((q): TahallulEvent[] => [{ type: 'jawab', option: q.correct }, { type: 'lanjut' }])]

describe('isi latihan tahallul', () => {
  const T = KB_BY_ID.tahallul
  const kbTexts = [T.summary, ...T.points, ...T.qa.map((x) => x.a)]
  test('semua penjelasan adalah kalimat knowledge base, tanpa materi baru', () => {
    for (const t of Object.values(TAHALLUL_TEXT)) expect(kbTexts).toContain(t)
    for (const q of QUIZ) expect(kbTexts).toContain(q.explain)
  })
  test('tiap soal punya tepat satu kunci, kuncinya ada di pilihan, dan pilihannya tidak ganda', () => {
    for (const q of QUIZ) {
      expect(q.options.filter((o) => o.id === q.correct).length).toBe(1)
      expect(new Set(q.options.map((o) => o.id)).size).toBe(q.options.length)
      expect(q.options.length).toBeGreaterThanOrEqual(3)
    }
  })
  test('soal dan cara mengikuti jenis kelamin karakter', () => {
    expect(quizFor('pria').map((q) => q.id)).toEqual(['q-akhir', 'q-kapan', 'q-pria'])
    expect(quizFor('wanita').map((q) => q.id)).toEqual(['q-akhir', 'q-kapan', 'q-wanita'])
    expect(methodsFor('pria').map((m) => m.id)).toEqual(['cukur', 'pendek'])
    expect(methodsFor('wanita').map((m) => m.id)).toEqual(['ujung'])
  })
  test('tidak ada huruf Arab, ayat atau hadis di modul ini', () => {
    const src = readFileSync(join(import.meta.dir, 'tahallul.ts'), 'utf8')
    expect(src).not.toMatch(/[؀-ۿ]/)
    expect(src).not.toMatch(/\bHR\.|\bQS\./)
  })
})

describe('alur latihan', () => {
  test('urutan yang benar: pelajari, jawab semua soal, pilih cara, lakukan', () => {
    for (const g of GENDERS) {
      let s = run(g, toPractice(g))
      expect(s).toMatchObject({ stage: 'praktik', passed: true, done: false, method: null })
      for (const m of methodsFor(g)) {
        const end = run(g, [{ type: 'pilih', method: m.id }, { type: 'lakukan' }], s)
        expect(end).toMatchObject({ done: true, method: m.id })
      }
      s = tahallulNext(s, { type: 'lakukan' }, g)
      expect(s.done).toBe(false)
    }
  })
  test('jawaban yang belum tepat tidak memajukan soal dan boleh diulang', () => {
    let s = run('pria', [{ type: 'lanjut' }, { type: 'jawab', option: 'pakaian' }])
    expect(s).toMatchObject({ stage: 'soal', quiz: 0, picked: 'pakaian', right: false })
    expect(tahallulNext(s, { type: 'lanjut' }, 'pria')).toBe(s)
    s = tahallulNext(s, { type: 'jawab', option: 'rambut' }, 'pria')
    expect(s).toMatchObject({ quiz: 0, right: true })
    expect(tahallulNext(s, { type: 'jawab', option: 'pakaian' }, 'pria')).toBe(s)
    expect(tahallulNext(s, { type: 'lanjut' }, 'pria')).toMatchObject({ quiz: 1, picked: null, right: false })
  })
  test('pilihan yang tidak ada dan cara milik jenis kelamin lain ditolak', () => {
    const soal = run('wanita', [{ type: 'lanjut' }])
    expect(tahallulNext(soal, { type: 'jawab', option: 'tidak-ada' }, 'wanita')).toBe(soal)
    const p = run('wanita', toPractice('wanita'))
    expect(tahallulNext(p, { type: 'pilih', method: 'cukur' }, 'wanita')).toBe(p)
    expect(tahallulNext({ ...p, method: 'cukur' }, { type: 'lakukan' }, 'wanita').done).toBe(false)
  })
  test('yang sudah pernah memahami topik boleh langsung ke tahap praktik, dan bisa mengulang penjelasan', () => {
    const s = newTahallul(true)
    expect(s).toMatchObject({ stage: 'praktik', skipped: true })
    expect(run('pria', [{ type: 'pilih', method: 'pendek' }, { type: 'lakukan' }], s).done).toBe(true)
    expect(tahallulNext(s, { type: 'ulang' }, 'pria')).toMatchObject({ stage: 'belajar', skipped: true, method: null })
  })
  test('setelah selesai tidak ada peristiwa yang mengubah keadaan', () => {
    const end = run('pria', [...toPractice('pria'), { type: 'pilih', method: 'cukur' }, { type: 'lakukan' }])
    for (const e of [{ type: 'ulang' }, { type: 'lanjut' }, { type: 'pilih', method: 'pendek' }] as TahallulEvent[]) expect(tahallulNext(end, e, 'pria')).toBe(end)
  })
})

describe('tahallul tidak bisa selesai lewat jalan pintas', () => {
  /** semua peristiwa yang mungkin, termasuk yang tidak berlaku */
  const events = (): TahallulEvent[] => [
    { type: 'lanjut' }, { type: 'lakukan' }, { type: 'ulang' },
    ...[...new Set(QUIZ.flatMap((q) => q.options.map((o) => o.id)))].map((option): TahallulEvent => ({ type: 'jawab', option })),
    ...METHODS.map((m): TahallulEvent => ({ type: 'pilih', method: m.id })),
  ]
  test('seluruh keadaan yang terjangkau: selesai hanya bila soal lulus dan cara yang sah sudah dipilih', () => {
    for (const g of GENDERS) {
      const seen = new Map<string, TahallulState>(), queue: TahallulState[] = [newTahallul()]
      seen.set(JSON.stringify(queue[0]), queue[0])
      while (queue.length) {
        const s = queue.pop()!
        for (const e of events()) {
          const n = tahallulNext(s, e, g), k = JSON.stringify(n)
          if (!seen.has(k)) { seen.set(k, n); queue.push(n) }
        }
      }
      const done = [...seen.values()].filter((s) => s.done)
      expect(done.length).toBeGreaterThan(0)
      for (const s of done) {
        expect(s.passed).toBe(true)
        expect(methodsFor(g).map((m) => m.id)).toContain(s.method!)
      }
      // tanpa menjawab soal dengan tepat, tahap praktik tidak terjangkau
      for (const s of seen.values()) if (s.stage === 'praktik') expect(s.passed).toBe(true)
    }
  })
  test('modul latihan tidak menyentuh store atau status ihram', () => {
    const src = readFileSync(join(import.meta.dir, 'tahallul.ts'), 'utf8')
    expect([...src.matchAll(/from '([^']+)'/g)].map((m) => m[1])).toEqual(['../data/kb'])
    expect(src).not.toMatch(/useGame|ihramNext|setState/)
  })
  test('status ihram hanya menjadi TAHALLUL_COMPLETE lewat peristiwa tahallul saat umrah berlangsung', () => {
    expect(ihramNext('UMRAH_IN_PROGRESS', 'tahallul')).toBe('TAHALLUL_COMPLETE')
    expect(ihramNext('NOT_PREPARED', 'tahallul')).toBe('NOT_PREPARED')
  })
})

describe('catatan belajar', () => {
  test('topik dicatat sekali, dan hanya topik yang ada di knowledge base', () => {
    expect(withLearned([], 'tahallul')).toEqual(['tahallul'])
    const l = ['tahallul']
    expect(withLearned(l, 'tahallul')).toBe(l)
    expect(withLearned(l, 'bukan-topik')).toBe(l)
  })
})

describe('uji main otomatis menempuh latihan lewat langkah-langkahnya', () => {
  const play = (g: Gender, from = newTahallul()) => {
    let s = from, trail = newTrail(), n = 0
    const seen: string[] = []
    for (let e = autoTahallul(s, g); e && n < 100; e = autoTahallul(s, g), n++) {
      const next = tahallulNext(s, e, g)
      expect(next).not.toBe(s) // setiap peristiwa otomatis berlaku di tahap itu
      trail = trailStep(trail, s, next); seen.push(e.type); s = next
    }
    return { s, trail, seen }
  }
  test('melewati ketiga tahap, tiap soal dijawab keliru sekali lalu tepat, memilih cara, baru melakukan', () => {
    for (const g of GENDERS) {
      const { s, trail, seen } = play(g)
      const n = quizFor(g).length
      expect(s).toMatchObject({ done: true, passed: true, skipped: false })
      expect(trail).toEqual({ stages: ['belajar', 'soal', 'praktik'], events: 1 + n * 3 + 2, wrong: n, done: true })
      expect(seen.filter((x) => x === 'lakukan').length).toBe(1)
      expect(seen[seen.length - 1]).toBe('lakukan')
      expect(seen.indexOf('pilih')).toBeGreaterThan(seen.lastIndexOf('jawab'))
      expect(trailText(trail)).toBe(`belajar,soal,praktik,selesai/${1 + n * 3 + 2}/${n}`)
    }
  })
  test('tidak ada peristiwa otomatis yang langsung menyelesaikan latihan dari awal', () => {
    for (const g of GENDERS) {
      const first = autoTahallul(newTahallul(), g)!
      expect(first.type).toBe('lanjut')
      expect(tahallulNext(newTahallul(), { type: 'lakukan' }, g).done).toBe(false)
    }
  })
  test('yang sudah pernah lulus menempuh jalur pendek: pilih cara lalu lakukan', () => {
    const { s, trail } = play('pria', newTahallul(true))
    expect(s.done).toBe(true)
    expect(trailText(trail)).toBe('praktik,selesai/2/0')
  })
  test('jejak kosong ditulis sebagai tanda hubung; peristiwa yang ditolak tidak dicatat', () => {
    expect(trailText(newTrail())).toBe('-')
    const s = newTahallul()
    expect(trailStep(newTrail(), s, tahallulNext(s, { type: 'lakukan' }, 'pria'))).toEqual(newTrail())
  })
})
