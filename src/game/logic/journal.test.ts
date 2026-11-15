import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { KB } from '../data/kb'
import { stepsFor } from '../data/madinahMission'
import { CHAPTERS, NOTES_MAX, migrateSave, type Journey } from './journey'
import { clampNotes, hudChapter, journalAsked, journalRows, journalSummary, journalTopics } from './journal'
import { STORY, type StoryInput } from './story'

const input = (journey: Partial<Journey>, more: Partial<StoryInput> = {}): StoryInput =>
  ({ journey: { active: false, current: null, done: [], ...journey }, mode: 'umrah', missionIndex: 0, missionDone: false, phase: 'done', ihram: 'NOT_PREPARED', ...more })
const playing = (c: string, more: Partial<StoryInput> = {}) => {
  const i = CHAPTERS.findIndex((x) => x.id === c)
  return input({ active: true, current: c, done: CHAPTERS.slice(0, i).map((x) => x.id) }, { mode: CHAPTERS[i].mode, ...more })
}
const ALL = CHAPTERS.map((c) => c.id)

describe('daftar bab di jurnal', () => {
  test('tiga belas bab urut; perjalanan baru: bab pertama terbuka, sisanya terkunci', () => {
    const rows = journalRows(input({}))
    expect(rows.map((r) => r.no)).toEqual(Array.from({ length: 13 }, (_, i) => i + 1))
    expect(rows.map((r) => r.id)).toEqual(STORY.map((s) => s.id))
    expect(rows[0].status).toBe('AVAILABLE')
    expect(rows.slice(1).every((r) => r.status === 'LOCKED')).toBe(true)
    for (const r of rows) { expect(r.objectives.length).toBeGreaterThan(0); expect(r.completion).not.toBe('') }
  })
  test('perjalanan selesai: semua bab selesai', () => {
    expect(journalRows(input({ done: ALL })).every((r) => r.status === 'COMPLETED')).toBe(true)
    expect(journalSummary(input({ done: ALL }), [], [])).toMatchObject({ done: 13, total: 13 })
  })
  test('di tengah bab umrah: tawaf selesai dan sa\'i sedang dijalani', () => {
    const rows = journalRows(playing('c8', { phase: 'sai', ihram: 'UMRAH_IN_PROGRESS' }))
    const st = (id: string) => rows.find((r) => r.id === id)!.status
    expect(st('CH09')).toBe('COMPLETED'); expect(st('CH10')).toBe('COMPLETED'); expect(st('CH11')).toBe('ACTIVE'); expect(st('CH12')).toBe('LOCKED'); expect(st('CH13')).toBe('LOCKED')
  })
})

describe('penanda bab di HUD', () => {
  test('di luar perjalanan berbab tidak ada penanda', () => {
    expect(hudChapter(input({}))).toBeNull()
    expect(hudChapter(input({ done: ['c1', 'c2'] }, { mode: 'umrah', phase: 'tawaf' }))).toBeNull()
  })
  test('penanda mengikuti bab cerita yang sedang dijalani, termasuk pergantian di dalam satu bab perjalanan', () => {
    expect(hudChapter(playing('c1'))).toEqual({ id: 'CH01', no: 1, total: 13, title: 'Tiba di Madinah' })
    const after = (stepsFor('tibaMed') ?? []).findIndex((s) => s.id === 'perjalanan') + 1
    expect(after).toBeGreaterThan(0)
    expect(hudChapter(playing('c1', { missionIndex: after }))?.id).toBe('CH02')
    expect(hudChapter(playing('c2'))?.id).toBe('CH03')
    expect(hudChapter(playing('c8', { phase: 'toStart', ihram: 'UMRAH_IN_PROGRESS' }))?.id).toBe('CH10')
    expect(hudChapter(playing('c8', { phase: 'tawaf', ihram: 'UMRAH_IN_PROGRESS' }))?.id).toBe('CH10')
    expect(hudChapter(playing('c8', { phase: 'toSafa', ihram: 'UMRAH_IN_PROGRESS' }))?.id).toBe('CH11')
    expect(hudChapter(playing('c8', { phase: 'tahallul', ihram: 'UMRAH_IN_PROGRESS' }))?.id).toBe('CH12')
  })
  test('setiap bab perjalanan yang sedang dimainkan punya penanda', () => {
    for (const c of CHAPTERS) expect(hudChapter(playing(c.id, { phase: c.mode === 'umrah' ? 'toStart' : 'done' }))).not.toBeNull()
  })
})

describe('materi dan pertanyaan', () => {
  test('hanya topik dari bab yang sudah dicapai yang tampil; tanda dipahami mengikuti catatan belajar', () => {
    expect(journalTopics(input({}), [])).toEqual([])
    const t = journalTopics(playing('c4'), ['ihram'])
    expect(t.map((x) => x.id)).toContain('adabNabawi')
    expect(t.find((x) => x.id === 'ihram')?.learned).toBe(true)
    expect(t.find((x) => x.id === 'adabNabawi')?.learned).toBe(false)
    expect(t.map((x) => x.id)).not.toContain('tawaf')
    const all = journalTopics(input({ done: ALL }), [])
    expect(all.map((x) => x.id).sort()).toEqual(KB.map((k) => k.id).sort())
  })
  test('selama topik belum ditinjau, jurnal tidak menyebutnya resmi', () => {
    for (const t of journalTopics(input({ done: ALL }), [])) { expect(t.official).toBe(false); expect(t.review).toBe('belum ditinjau pembimbing manasik') }
  })
  test('pertanyaan yang pernah diajukan tampil terbaru di atas; id yang tidak dikenal dilewati', () => {
    expect(journalAsked(['tahallul-apa', 'sudah-dihapus', 'tl-kumpul'])).toEqual([
      { id: 'tl-kumpul', guide: 'Tour Leader', q: 'Di mana titik kumpul?' },
      { id: 'tahallul-apa', guide: 'Mutawwif', q: 'Apa itu tahallul?' },
    ])
    expect(journalSummary(input({}), ['tahallul', 'bukan-topik'], ['tahallul-apa', 'x'])).toMatchObject({ learned: 1, topics: KB.length, asked: 1 })
  })
})

describe('catatan pribadi', () => {
  test('catatan dipotong pada batas yang sama dengan migrasi simpanan', () => {
    const long = 'a'.repeat(NOTES_MAX + 50)
    expect(clampNotes(long).length).toBe(NOTES_MAX)
    expect(clampNotes('catatan saya')).toBe('catatan saya')
    expect(migrateSave({ notes: clampNotes(long) }, 4).notes).toBe(clampNotes(long))
  })
  test('jurnal tidak menyentuh store atau status ritual', () => {
    const src = readFileSync(join(import.meta.dir, 'journal.ts'), 'utf8')
    expect(src).not.toMatch(/useGame|ihramNext|ihramDo|setState|state\/store/)
  })
})
