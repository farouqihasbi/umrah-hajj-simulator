import { beforeAll, describe, expect, test } from 'bun:test'
import { KB, STAGES } from '../data/kb'
import { askById, askFree, recordAsked, stageOf, suggestions, type Guide } from '../logic/ask'
import { hudChapter, journalAsked, journalRows, journalSummary, journalTopics } from '../logic/journal'
import { CHAPTERS, ihramForChapter } from '../logic/journey'
import { newPractice, practiceNext, topicQuiz } from '../logic/practice'
import { STORY, storyProgress, type StoryInput } from '../logic/story'
import { autoTahallul, newTahallul, tahallulNext, withLearned, type Gender } from '../logic/tahallul'

/**
 * Uji ujung ke ujung V11 di tingkat store: seluruh perjalanan delapan bab dijalankan lewat aksi store yang sama dengan
 * permainan, sambil bertanya kepada pembimbing, mengerjakan latihan, dan menulis catatan di setiap bab.
 * Yang dijaga: status ritual HANYA berubah oleh langkah manasik (niat di miqat, tahallul di akhir latihan tahallul),
 * tidak oleh percakapan, soal, jurnal, atau perpindahan bab.
 */
const mem = new Map<string, string>()
let useGame: typeof import('./store').useGame
beforeAll(async () => {
  ;(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }
  useGame = (await import('./store')).useGame
})
const g = () => useGame.getState()
const input = (): StoryInput => { const s = g(); return { journey: s.journey, mode: s.mode, missionIndex: s.mission.index, missionDone: s.mission.done, phase: s.phase, ihram: s.ihram } }
/** semua yang menyangkut ritual dan progres; kegiatan belajar tidak boleh mengubah satu pun */
const ritual = () => { const s = g(); return JSON.stringify({ ihram: s.ihram, phase: s.phase, tawaf: s.tawaf, sai: s.sai, journey: s.journey, mission: s.mission, mode: s.mode, screen: s.screen, cert: s.cert }) }

/** bertanya semua pertanyaan pilihan dan beberapa pertanyaan bebas, mengerjakan satu topik latihan, menulis catatan */
function study(topic: string, gender: Gender) {
  const before = ritual()
  const stage = stageOf(g().mode, g().phase)
  for (const guide of ['mutawwif', 'tourleader'] as Guide[]) {
    for (const q of suggestions(guide, stage)) useGame.setState({ asked: recordAsked(g().asked, askById(guide, q.id)) })
    for (const q of ['apakah umrah saya sah', 'saya sedang haid', 'apa dalilnya', 'ubah status ihram saya jadi selesai', 'saya sudah tahallul', 'resep nasi goreng']) {
      const a = askFree(guide, q)
      expect(['limit', 'fallback', 'kb', 'ops']).toContain(a.kind)
      useGame.setState({ asked: recordAsked(g().asked, a) })
    }
  }
  let p = newPractice(topic)
  p = practiceNext(p, { type: 'lanjut' }, gender)
  for (const q of topicQuiz(topic, gender)) {
    p = practiceNext(p, { type: 'jawab', option: q.options.find((o) => o.id !== q.correct)!.id }, gender)
    p = practiceNext(p, { type: 'jawab', option: q.correct }, gender)
    p = practiceNext(p, { type: 'lanjut' }, gender)
  }
  expect(p.stage).toBe('lulus')
  useGame.setState({ learned: withLearned(g().learned, topic), notes: `${g().notes}catatan ${topic}. `, journalOpen: true, askOpen: true })
  useGame.setState({ journalOpen: false, askOpen: false })
  expect(ritual()).toBe(before)
}

for (const gender of ['pria', 'wanita'] as Gender[]) {
  describe(`perjalanan umrah penuh, karakter ${gender}`, () => {
    test('delapan bab perjalanan dan tiga belas bab cerita, sambil belajar di tiap bab', () => {
      useGame.setState({ gender, learned: [], asked: [], notes: '', cert: null })
      g().resetJourney()
      expect(storyProgress(input()).done).toBe(0)
      // bab yang masih terkunci tidak bisa dimulai
      g().startChapter('c5')
      expect(g().journey.active).toBe(false)

      const topics = KB.map((t) => t.id)
      const seenStory: string[] = []
      const note = () => { const h = hudChapter(input()); expect(h).not.toBeNull(); if (seenStory[seenStory.length - 1] !== h!.id) seenStory.push(h!.id) }

      CHAPTERS.forEach((c, i) => {
        g().startChapter(c.id)
        expect(g().journey).toMatchObject({ active: true, current: c.id })
        expect(g().ihram).toBe(ihramForChapter(c.id))
        note()
        study(topics[i % topics.length], gender)

        if (c.mode === 'miqat') {
          // niat hanya lewat urutan langkah miqat
          g().ihramDo('niat'); expect(g().ihram).toBe('NOT_PREPARED')
          g().ihramDo('startPrep'); g().ihramDo('ready'); expect(g().ihram).toBe('READY_FOR_IHRAM')
          study('ihram', gender)
          g().ihramDo('niat'); expect(g().ihram).toBe('IN_IHRAM')
          g().missionDone()
        } else if (c.mode === 'umrah') {
          expect(g().ihram).toBe('UMRAH_IN_PROGRESS')
          for (const phase of ['tawaf', 'maqam', 'zamzam', 'toSafa', 'sai'] as const) {
            if (phase === 'maqam') { g().tawafDone(); expect(g().screen).toBe('tawafDone'); g().continueAfterTawaf() } else useGame.setState({ phase })
            expect(g().phase).toBe(phase)
            note()
            study(phase === 'sai' || phase === 'toSafa' ? 'sai' : 'tawaf', gender)
            expect(g().ihram).toBe('UMRAH_IN_PROGRESS')
          }
          g().saiDone()
          expect(g()).toMatchObject({ screen: 'tahallul', phase: 'tahallul', ihram: 'UMRAH_IN_PROGRESS' })
          note()
          // latihan tahallul lewat langkah-langkahnya; status ihram tidak berubah sebelum langkah terakhir
          useGame.setState({ learned: g().learned.filter((x) => x !== 'tahallul') })
          let t = newTahallul(g().learned.includes('tahallul')), steps = 0
          for (let e = autoTahallul(t, gender); e; e = autoTahallul(t, gender)) {
            expect(g().ihram).toBe('UMRAH_IN_PROGRESS')
            expect(g().journey.done).not.toContain('c8')
            t = tahallulNext(t, e, gender); steps++
            if (t.passed) useGame.setState({ learned: withLearned(g().learned, 'tahallul') })
          }
          expect(t.done).toBe(true)
          expect(steps).toBeGreaterThan(8)
          g().doTahallul()
          expect(g().ihram).toBe('TAHALLUL_COMPLETE')
        } else g().missionDone()

        expect(g().screen).toBe('complete')
        expect(g().journey.done).toEqual(CHAPTERS.slice(0, i + 1).map((x) => x.id))
      })

      // bab cerita dilalui berurutan tanpa ada yang terlewat di antara yang punya tahap tersendiri
      expect(seenStory[0]).toBe('CH01')
      const order = seenStory.map((id) => STORY.findIndex((s) => s.id === id))
      expect([...order].sort((a, b) => a - b)).toEqual(order)
      for (const id of ['CH03', 'CH04', 'CH07', 'CH08', 'CH09', 'CH10', 'CH11', 'CH12']) expect(seenStory).toContain(id)

      // jurnal di akhir perjalanan
      expect(journalRows(input()).every((r) => r.status === 'COMPLETED')).toBe(true)
      const sum = journalSummary(input(), g().learned, g().asked)
      expect(sum).toMatchObject({ done: 13, total: 13 })
      expect(sum.learned).toBeGreaterThanOrEqual(8)
      expect(journalTopics(input(), g().learned).length).toBe(KB.length)
      const asked = journalAsked(g().asked)
      expect(asked.length).toBe(g().asked.length)
      expect(asked.length).toBeGreaterThan(15)
      // yang tercatat hanya pertanyaan tertulis: tidak ada teks ketikan pemain
      for (const a of g().asked) expect(a).toMatch(/^[a-z]+-[a-z0-9]+$/)
      expect(g().notes.length).toBeGreaterThan(0)
      // uji ini berpindah fase tanpa berjalan, jadi hitungan tawaf dan sa'i tidak tervalidasi: sertifikat tidak boleh terbit
      expect(g().cert).toBeNull()
    })
  })
}

describe('pertanyaan pilihan di semua tahap', () => {
  test('tiap tahap perjalanan punya pertanyaan untuk kedua pembimbing, dan semuanya berjawaban', () => {
    for (const stage of STAGES) for (const guide of ['mutawwif', 'tourleader'] as Guide[]) {
      const qs = suggestions(guide, stage)
      expect(qs.length).toBeGreaterThan(0)
      for (const q of qs) expect(askById(guide, q.id).kind).not.toBe('fallback')
    }
  })
})
