import { beforeAll, describe, expect, test } from 'bun:test'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { newLearning } from '../logic/journey'

/**
 * Migrasi diuji lewat store yang sebenarnya: simpanan versi 1 yang asli ditaruh di localStorage tiruan,
 * store membacanya (zustand persist menjalankan `migrateSave`), lalu menulis ulang sebagai versi 2.
 */
const KEY = 'umrah-hajj-sim-v4'
const DIR = join(import.meta.dir, '..', 'logic', 'fixtures', 'saves-v1')
const FIXTURES = readdirSync(DIR).filter((f) => f.endsWith('.json')).sort()
const raw = (f: string) => readFileSync(join(DIR, f), 'utf8')

const mem = new Map<string, string>()
const fake = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }
let useGame: typeof import('./store').useGame

beforeAll(async () => {
  ;(globalThis as { localStorage?: unknown }).localStorage = fake
  useGame = (await import('./store')).useGame
})
const hydrate = async (f: string) => { mem.set(KEY, raw(f)); await useGame.persist.rehydrate(); return JSON.parse(raw(f)).state as Record<string, unknown> }

describe('store membaca simpanan versi 1 yang asli', () => {
  for (const f of FIXTURES) {
    test(`${f}: progres sama setelah dimuat, lalu tersimpan ulang sebagai versi 2`, async () => {
      const old = await hydrate(f)
      const s = useGame.getState() as unknown as Record<string, unknown>
      for (const k of Object.keys(old)) expect(s[k]).toEqual(old[k])
      for (const [k, v] of Object.entries(newLearning())) expect(s[k]).toEqual(v)
      // perubahan apa pun memicu penulisan ulang: versinya 2 dan field versi 1 tetap sama
      useGame.getState().set({ notes: 'catatan uji' })
      const saved = JSON.parse(mem.get(KEY)!)
      expect(saved.version).toBe(2)
      for (const k of Object.keys(old)) expect(saved.state[k]).toEqual(old[k])
      expect(saved.state.notes).toBe('catatan uji'); expect(saved.state.learned).toEqual([])
    })
  }
  test('simpanan di tengah tawaf bisa dilanjutkan: hitungan putaran dan status ihram tidak berubah', async () => {
    await hydrate('umrah-tengah-tawaf.json')
    const before = useGame.getState()
    expect(before.hasSave()).toBe(true); expect(before.tawaf.laps).toBeGreaterThan(0); expect(before.tawaf.laps).toBeLessThan(7)
    before.resume()
    const s = useGame.getState()
    expect(s.screen).toBe('playing'); expect(s.phase).toBe('tawaf'); expect(s.tawaf.laps).toBe(before.tawaf.laps); expect(s.ihram).toBe('UMRAH_IN_PROGRESS')
  })
  test('simpanan di tengah perjalanan berbab (bab 6, berihram) tetap berihram dan babnya tidak mundur', async () => {
    await hydrate('perjalanan-bab6-hotel-makkah-berihram.json')
    const s = useGame.getState()
    expect(s.journey).toEqual({ active: true, current: 'c6', done: ['c1', 'c2', 'c3', 'c4', 'c5'] })
    expect(s.ihram).toBe('IN_IHRAM'); expect(s.mode).toBe('zamzam'); expect(s.mission.index).toBeGreaterThan(0); expect(s.hasSave()).toBe(true)
    s.resume()
    expect(useGame.getState().ihram).toBe('IN_IHRAM'); expect(useGame.getState().mission.index).toBe(s.mission.index)
  })
  test('simpanan versi 2 dimuat apa adanya (data belajar tidak direset)', async () => {
    const v1 = JSON.parse(raw('umrah-selesai.json'))
    mem.set(KEY, JSON.stringify({ version: 2, state: { ...v1.state, learned: ['tawaf'], asked: ['tawaf-cara'], notes: 'sudah ada', subs: false, subSize: 1.25, voiceVol: 0.5 } }))
    await useGame.persist.rehydrate()
    expect(useGame.getState()).toMatchObject({ learned: ['tawaf'], asked: ['tawaf-cara'], notes: 'sudah ada', subs: false, subSize: 1.25, voiceVol: 0.5, ihram: 'TAHALLUL_COMPLETE' })
  })
})
