import { describe, expect, test } from 'bun:test'
import { KB_BY_ID } from '../data/kb'
import { stepsFor } from '../data/madinahMission'
import { CHAPTERS, chapterById, completeChapter, migrateSave, newJourney, type Journey } from './journey'
import { NPC_LABEL, STORY, UMRAH_PHASES, allJourneyChapters, currentStory, playedChapters, storyById, storyDone, storyPlay, storyProgress, storyStatus, topicsReached, type StoryInput } from './story'

const input = (p: Partial<StoryInput> = {}): StoryInput => ({ journey: newJourney(), mode: 'umrah', missionIndex: 0, missionDone: false, phase: 'done', ihram: 'NOT_PREPARED', ...p })
/** sedang memainkan bab perjalanan `c` setelah bab-bab sebelumnya selesai */
const at = (c: string, p: Partial<StoryInput> = {}): StoryInput => {
  const i = CHAPTERS.findIndex((x) => x.id === c)
  return input({ journey: { active: true, current: c, done: CHAPTERS.slice(0, i).map((x) => x.id) }, mode: CHAPTERS[i].mode, ...p })
}
const stepIndex = (mode: string, id: string) => stepsFor(mode)!.findIndex((s) => s.id === id)
const statuses = (s: StoryInput) => Object.fromEntries(STORY.map((ch) => [ch.id, storyStatus(ch, s)]))

describe('peta cerita 13 bab', () => {
  test('tiga belas bab CH01..CH13 dengan id misi unik dan isi lengkap', () => {
    expect(STORY.map((s) => s.id)).toEqual(Array.from({ length: 13 }, (_, i) => `CH${String(i + 1).padStart(2, '0')}`))
    expect(new Set(STORY.map((s) => s.missionId)).size).toBe(13)
    for (const ch of STORY) {
      expect(ch.title.length).toBeGreaterThan(3); expect(ch.location.length).toBeGreaterThan(3); expect(ch.completion.length).toBeGreaterThan(10)
      expect(ch.objectives.length).toBeGreaterThan(0); expect(ch.npc.length).toBeGreaterThan(0); expect(ch.parts.length).toBeGreaterThan(0)
      for (const n of ch.npc) expect(NPC_LABEL[n]).toBeDefined()
      for (const t of ch.topics) expect(KB_BY_ID[t]).toBeDefined()
      // prasyarat hanya menunjuk bab cerita yang lebih awal
      for (const p of ch.prerequisites) expect(STORY.findIndex((x) => x.id === p)).toBeLessThan(STORY.indexOf(ch))
    }
    expect(storyById('CH10')?.title).toBe('Tawaf'); expect(storyById('CH99')).toBeNull()
  })
  test('tiap bagian menunjuk bab perjalanan, langkah misi dan fase yang benar-benar ada; kedelapan bab perjalanan tercakup', () => {
    for (const ch of STORY) for (const p of ch.parts) {
      const c = chapterById(p.c)
      expect(c).not.toBeNull()
      if (p.untilStep) expect(stepIndex(c!.mode, p.untilStep)).toBeGreaterThanOrEqual(0)
      if (p.untilPhase) { expect(c!.mode).toBe('umrah'); expect(UMRAH_PHASES).toContain(p.untilPhase) }
    }
    expect(playedChapters()).toEqual(allJourneyChapters().sort())
  })
  test('setiap topik knowledge base dipelajari di paling sedikit satu bab cerita', () => {
    const used = new Set(STORY.flatMap((ch) => ch.topics))
    for (const id of Object.keys(KB_BY_ID)) expect(used.has(id)).toBe(true)
  })
  test('perjalanan baru: hanya CH01 yang terbuka; tanpa perjalanan berbab tidak ada bab yang aktif', () => {
    const s = input()
    expect(storyStatus(STORY[0], s)).toBe('AVAILABLE')
    for (const ch of STORY.slice(1)) expect(storyStatus(ch, s)).toBe('LOCKED')
    expect(currentStory(s)).toBeNull(); expect(storyProgress(s)).toEqual({ done: 0, total: 13 })
    expect(storyPlay(STORY[0], s)).toBe('c1'); expect(storyPlay(STORY[5], s)).toBeNull()
  })
  test('bab perjalanan c1 terbagi dua: tiba (sampai bus tiba) lalu hotel', () => {
    const bus = stepIndex('tibaMed', 'perjalanan')
    let s = at('c1', { missionIndex: 2 })
    expect(currentStory(s)?.id).toBe('CH01'); expect(storyStatus(STORY[1], s)).toBe('LOCKED')
    s = at('c1', { missionIndex: bus })
    expect(currentStory(s)?.id).toBe('CH01')
    s = at('c1', { missionIndex: bus + 1 })
    expect(storyStatus(STORY[0], s)).toBe('COMPLETED'); expect(currentStory(s)?.id).toBe('CH02')
    // misi yang sama di luar perjalanan berbab tidak menggerakkan peta cerita
    expect(storyStatus(STORY[0], input({ mode: 'tibaMed', missionIndex: bus + 1 }))).toBe('AVAILABLE')
  })
  test('Madinah: Masjid Nabawi (c2) lebih dulu, lalu Ziarah Madinah (c3) yang memuat Quba', () => {
    expect(chapterById('c2')?.mode).toBe('nabawi'); expect(chapterById('c3')?.mode).toBe('madinah')
    expect(stepIndex('madinah', 'mutawwif')).toBeLessThan(stepIndex('madinah', 'qiblatain'))
    let s = at('c2', { missionIndex: 3 })
    expect(currentStory(s)?.id).toBe('CH03'); expect(storyStatus(storyById('CH04')!, s)).toBe('LOCKED')
    s = at('c3', { missionIndex: 1 })
    expect(storyStatus(storyById('CH03')!, s)).toBe('COMPLETED'); expect(currentStory(s)?.id).toBe('CH04')
    expect(storyPlay(storyById('CH04')!, s)).toBe('c3')
  })
  test('simpanan lama di tengah bab Quba: bab Ziarah aktif lebih dulu, bab Nabawi tetap ditawarkan sesudahnya', () => {
    const s = input({ journey: { active: true, current: 'c3', done: ['c1'] }, mode: 'madinah', missionIndex: 3 })
    expect(currentStory(s)?.id).toBe('CH04'); expect(storyStatus(storyById('CH03')!, s)).toBe('AVAILABLE')
    const after = input({ journey: { active: false, current: null, done: ['c1', 'c3'] } })
    expect(storyStatus(storyById('CH04')!, after)).toBe('COMPLETED'); expect(storyStatus(storyById('CH03')!, after)).toBe('AVAILABLE')
    expect(storyStatus(storyById('CH05')!, after)).toBe('LOCKED'); expect(storyPlay(storyById('CH03')!, after)).toBe('c2')
  })
  test('miqat: persiapan berangkat selesai di halte, bab Bir Ali selesai bersama bab perjalanannya', () => {
    let s = at('c4', { missionIndex: 0 })
    expect(currentStory(s)?.id).toBe('CH05')
    s = at('c4', { missionIndex: stepIndex('miqat', 'mqhalte') + 1, ihram: 'NOT_PREPARED' })
    expect(currentStory(s)?.id).toBe('CH06'); expect(topicsReached(s)).toEqual(expect.arrayContaining(['miqat', 'ihram', 'talbiyah', 'larangan']))
    s = at('c5', { ihram: 'IN_IHRAM' })
    expect(storyStatus(storyById('CH06')!, s)).toBe('COMPLETED'); expect(currentStory(s)?.id).toBe('CH07')
  })
  test('umrah (c8): tawaf → sa\'i → tahallul → selesai mengikuti fase, dan tahallul menuntut status ritualnya', () => {
    const cur = (phase: string, ihram: StoryInput['ihram'] = 'UMRAH_IN_PROGRESS') => currentStory(at('c8', { phase, ihram }))?.id
    expect(cur('toStart')).toBe('CH10'); expect(cur('tawaf')).toBe('CH10'); expect(cur('maqam')).toBe('CH10'); expect(cur('zamzam')).toBe('CH10')
    expect(cur('toSafa')).toBe('CH11'); expect(cur('sai')).toBe('CH11')
    expect(cur('tahallul')).toBe('CH12')
    // fase sudah lewat tetapi status ihram belum TAHALLUL_COMPLETE: bab tahallul belum selesai
    expect(cur('done', 'UMRAH_IN_PROGRESS')).toBe('CH12')
    expect(cur('done', 'TAHALLUL_COMPLETE')).toBe('CH13')
    const tawaf = at('c8', { phase: 'tawaf', ihram: 'UMRAH_IN_PROGRESS' })
    expect(storyStatus(storyById('CH11')!, tawaf)).toBe('LOCKED'); expect(storyStatus(storyById('CH13')!, tawaf)).toBe('LOCKED')
    expect(storyDone(storyById('CH09')!, tawaf)).toBe(true)
  })
  test('menyelesaikan kedelapan bab perjalanan menyelesaikan ketiga belas bab cerita', () => {
    let j: Journey = newJourney()
    let before = 0
    for (const c of CHAPTERS) {
      j = completeChapter({ ...j, active: true, current: c.id }, c.mode)
      const done = storyProgress(input({ journey: { ...j, active: false } })).done
      expect(done).toBeGreaterThanOrEqual(before); before = done
    }
    const s = input({ journey: { ...j, active: false }, ihram: 'TAHALLUL_COMPLETE' })
    expect(storyProgress(s)).toEqual({ done: 13, total: 13 })
    expect(Object.values(statuses(s)).every((x) => x === 'COMPLETED')).toBe(true)
    expect(topicsReached(s).sort()).toEqual(Object.keys(KB_BY_ID).sort())
  })
  test('simpanan lama (skema versi 1) terbaca tanpa perubahan: tiga bab perjalanan selesai', () => {
    const old = migrateSave({ journey: { active: false, current: 'c3', done: ['c1', 'c2', 'c3'] }, ihram: 'NOT_PREPARED' }, 1)
    expect(old.journey).toEqual({ active: false, current: null, done: ['c1', 'c2', 'c3'] })
    const s = input({ journey: old.journey as Journey })
    expect(statuses(s)).toMatchObject({ CH01: 'COMPLETED', CH02: 'COMPLETED', CH03: 'COMPLETED', CH04: 'COMPLETED', CH05: 'AVAILABLE', CH06: 'LOCKED', CH13: 'LOCKED' })
    expect(storyPlay(storyById('CH05')!, s)).toBe('c4')
  })
})
