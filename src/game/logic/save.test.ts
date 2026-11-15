import { describe, expect, test } from 'bun:test'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { CHAPTERS, NOTES_MAX, SAVE_VERSION, migrateSave, newLearning } from './journey'

/** simpanan versi 1 yang asli: ditulis oleh build sebelum V11, lihat fixtures/saves-v1/README.md */
const DIR = join(import.meta.dir, 'fixtures', 'saves-v1')
export const FIXTURES = readdirSync(DIR).filter((f) => f.endsWith('.json')).sort()
export const load = (f: string): { state: Record<string, unknown>; version?: number } => JSON.parse(readFileSync(join(DIR, f), 'utf8'))
const NEW_KEYS = Object.keys(newLearning())

describe('migrasi simpanan versi 1 → 2', () => {
  test('skema sekarang versi 2 dan ada simpanan asli untuk diuji', () => {
    expect(SAVE_VERSION).toBe(2)
    expect(FIXTURES.length).toBeGreaterThanOrEqual(10)
  })
  test('fixture memang simpanan versi 1: tanpa field versi 2, dan mencakup keadaan di tengah permainan', () => {
    const all = FIXTURES.map(load)
    for (const d of all) { expect(d.version ?? 0).toBeLessThan(2); for (const k of NEW_KEYS) expect(k in d.state).toBe(false) }
    const st = all.map((d) => d.state as { phase: string; ihram: string; journey: { done: string[]; active: boolean }; mission: { index: number; done: boolean } })
    expect(st.some((s) => s.phase === 'tawaf')).toBe(true)
    expect(st.some((s) => s.phase === 'sai')).toBe(true)
    expect(st.some((s) => s.ihram === 'IN_IHRAM' && s.journey.active)).toBe(true)
    expect(st.some((s) => s.journey.done.length === CHAPTERS.length)).toBe(true)
    expect(st.some((s) => s.mission.index > 0 && !s.mission.done)).toBe(true)
  })
  for (const f of FIXTURES) {
    test(`${f}: seluruh progres versi 1 utuh, field versi 2 terisi nilai bawaan`, () => {
      const { state, version } = load(f)
      const before = JSON.parse(JSON.stringify(state))
      const out = migrateSave(state, version ?? 0)
      // masukan tidak diubah di tempat
      expect(state).toEqual(before)
      // tiap field versi 1 sama persis sesudah migrasi (journey dibandingkan terpisah karena disusun ulang)
      for (const k of Object.keys(before)) if (k !== 'journey') expect(out[k]).toEqual(before[k])
      const j = out.journey as { active: boolean; current: string | null; done: string[] }
      expect(j.active).toBe(!!before.journey.active); expect(j.current).toBe(before.journey.current ?? null)
      expect(j.done).toEqual(before.journey.done.filter((x: string) => CHAPTERS.some((c) => c.id === x)))
      // tidak ada field yang hilang; yang bertambah hanya field versi 2
      expect(Object.keys(out).sort()).toEqual([...Object.keys(before), ...NEW_KEYS].sort())
      for (const [k, v] of Object.entries(newLearning())) expect(out[k]).toEqual(v)
      // menjalankan migrasi lagi tidak mengubah apa pun
      expect(migrateSave(out, 1)).toEqual(out); expect(migrateSave(out, 2)).toEqual(out)
    })
  }
  test('data belajar yang sudah ada dipertahankan; nilai rusak diganti nilai aman', () => {
    const kept = migrateSave({ learned: ['tawaf', 'sai'], asked: ['tawaf-cara'], notes: 'Catatan saya', subs: false, subSize: 1.5, voiceVol: 0.4 }, 2)
    expect(kept).toMatchObject({ learned: ['tawaf', 'sai'], asked: ['tawaf-cara'], notes: 'Catatan saya', subs: false, subSize: 1.5, voiceVol: 0.4 })
    const bad = migrateSave({ learned: ['tawaf', 'tawaf', 'bukan-topik', 7, null], asked: 'x', notes: 12, subs: 'ya', subSize: 9, voiceVol: Number.NaN }, 1)
    expect(bad).toMatchObject({ learned: ['tawaf'], asked: [], notes: '', subs: true, subSize: 1, voiceVol: 1 })
    expect(migrateSave({ voiceVol: 5 }, 1).voiceVol).toBe(1); expect(migrateSave({ voiceVol: -2 }, 1).voiceVol).toBe(0)
    expect((migrateSave({ notes: 'a'.repeat(NOTES_MAX + 50) }, 1).notes as string).length).toBe(NOTES_MAX)
    for (const empty of [null, undefined, {}]) expect(migrateSave(empty as never, 0)).toMatchObject({ ...newLearning(), ihram: 'NOT_PREPARED', stay: null, journey: { active: false, current: null, done: [] } })
  })
})
