import { describe, expect, test } from 'bun:test'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { stepsFor } from '../data/madinahMission'
import { HARI1_STEPS } from '../data/hari1'
import { CHAPTERS, NOTES_MAX, OLD_ORDER, SAVE_VERSION, ZIARAH, chapterStatus, migrateSave, newLearning, nextChapter, type Journey } from './journey'

/** simpanan versi 1 yang asli: ditulis oleh build sebelum V11, lihat fixtures/saves-v1/README.md */
const DIR = join(import.meta.dir, 'fixtures', 'saves-v1')
const FIXTURES = readdirSync(DIR).filter((f) => f.endsWith('.json')).sort()
const load = (f: string): { state: Record<string, unknown>; version?: number } => JSON.parse(readFileSync(join(DIR, f), 'utf8'))
const NEW_KEYS = Object.keys(newLearning())
/** field yang boleh berubah saat urutan Madinah diterjemahkan (versi 3); semua field lain harus sama persis */
const ORDER_KEYS = ['journey', 'mode', 'mission', 'progress']
type Old = { mode: string; mission: { index: number; done: boolean }; journey: Journey; progress: { jamaah: string[] } }

/** hasil yang diharapkan untuk simpanan yang menyentuh bab Madinah; berkas lain tidak boleh berubah sama sekali */
const EXPECT: Record<string, { mode: string; index: number; journey: Journey }> = {
  'lama-quba-selesai-nabawi-belum.json': { mode: 'umrah', index: 0, journey: { active: false, current: null, done: ['c1'], qubaDone: true } },
  'lama-tengah-bab-quba-langkah5.json': { mode: 'madinah', index: 4, journey: { active: true, current: 'c3', done: ['c1'] } },
  'lama-tengah-bab-quba-langkah8.json': { mode: 'madinah', index: 7, journey: { active: true, current: 'c3', done: ['c1'] } },
  'lama-tengah-bab-nabawi-langkah3.json': { mode: 'nabawi', index: 2, journey: { active: true, current: 'c2', done: ['c1'], qubaDone: true } },
  'lama-tengah-bab-nabawi-langkah12.json': { mode: 'nabawi', index: 11, journey: { active: true, current: 'c2', done: ['c1'], qubaDone: true } },
  'perjalanan-bab3-madinah.json': { mode: 'madinah', index: 7, journey: { active: true, current: 'c3', done: ['c1', 'c2'] } },
  'lama-misi-madinah-lepas-langkah7.json': { mode: 'nabawi', index: 6, journey: { active: false, current: null, done: [] } },
  'lama-misi-madinah-lepas-langkah13.json': { mode: 'madinah', index: 7, journey: { active: false, current: null, done: [] } },
  'lama-misi-madinah-lepas-selesai.json': { mode: 'madinah', index: 11, journey: { active: false, current: null, done: [] } },
}

describe('migrasi simpanan versi 1: data belajar (versi 2) dan urutan Madinah (versi 3)', () => {
  test('langkah versi 2 dan 3 tetap berlaku di skema sekarang, dan ada simpanan asli untuk diuji', () => {
    // langkah versi 4 (data rombongan NPC) diuji di partySave.test.ts
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(3)
    expect(FIXTURES.length).toBeGreaterThanOrEqual(19)
    for (const f of Object.keys(EXPECT)) expect(FIXTURES).toContain(f)
  })
  test('angka susunan lama dan baru cocok dengan data misi', () => {
    const nabawi = stepsFor('nabawi')!, ziarah = stepsFor('madinah')!
    // dua belas langkah pertama misi Nabawi = dua belas langkah pertama misi Madinah lama (check-in sampai pintu Baqi')
    expect(nabawi.slice(0, OLD_ORDER.nabawiSteps).map((s) => s.id)).toEqual(['checkin', 'keluar', 'halaman', 'payung', 'salam', 'izin', 'antre', 'raudhah', 'muwajahah', 'baqigate', 'kubah', 'baqi'])
    expect(nabawi.length).toBe(OLD_ORDER.nabawiSteps + 1)
    // tujuh langkah pertama misi Ziarah = tujuh langkah pertama misi hari pertama (bagian Quba)
    expect(ziarah.slice(0, OLD_ORDER.hari1QubaSteps).map((s) => s.id)).toEqual(HARI1_STEPS.slice(0, OLD_ORDER.hari1QubaSteps).map((s) => s.id))
    expect(ziarah.map((s) => s.id).slice(ZIARAH.afterQuba)).toEqual(['qiblatain', 'khandaq', 'uhud', 'pulang'])
    expect(ziarah.length).toBe(ZIARAH.steps)
    expect(CHAPTERS[1]).toMatchObject({ id: 'c2', mode: 'nabawi' }); expect(CHAPTERS[2]).toMatchObject({ id: 'c3', mode: 'madinah' })
  })
  test('fixture memang simpanan versi 1 dan mencakup keadaan di tengah permainan', () => {
    const all = FIXTURES.map(load)
    for (const d of all) { expect(d.version ?? 0).toBeLessThan(2); for (const k of NEW_KEYS) expect(k in d.state).toBe(false) }
    const st = all.map((d) => d.state as unknown as Old & { phase: string; ihram: string })
    expect(st.some((s) => s.phase === 'tawaf')).toBe(true); expect(st.some((s) => s.phase === 'sai')).toBe(true)
    expect(st.some((s) => s.ihram === 'IN_IHRAM' && s.journey.active)).toBe(true)
    expect(st.some((s) => s.journey.done.length === CHAPTERS.length)).toBe(true)
    // keadaan Madinah pada urutan lama
    expect(st.some((s) => s.journey.done.includes('c2') && !s.journey.done.includes('c3') && !s.journey.active)).toBe(true)
    expect(st.some((s) => s.journey.active && s.journey.current === 'c2' && s.mode === 'hari1')).toBe(true)
    expect(st.some((s) => s.journey.active && s.journey.current === 'c3' && s.mission.index < OLD_ORDER.nabawiSteps)).toBe(true)
    expect(st.some((s) => s.journey.active && s.journey.current === 'c3' && s.mission.index >= OLD_ORDER.nabawiSteps)).toBe(true)
  })
  for (const f of FIXTURES) {
    test(`${f}: progres utuh, urutan Madinah diterjemahkan`, () => {
      const { state, version } = load(f)
      const before = JSON.parse(JSON.stringify(state)) as Record<string, unknown> & Old
      const out = migrateSave(state, version ?? 0) as Record<string, unknown> & Old
      expect(state).toEqual(before)
      // semua field di luar urutan Madinah sama persis; tidak ada yang hilang; yang bertambah hanya field versi 2
      for (const k of Object.keys(before)) if (!ORDER_KEYS.includes(k)) expect(out[k]).toEqual(before[k])
      expect(Object.keys(out).sort()).toEqual([...Object.keys(before), ...NEW_KEYS].sort())
      for (const [k, v] of Object.entries(newLearning())) expect(out[k]).toEqual(v)
      const e = EXPECT[f]
      if (e) {
        expect(out.mode).toBe(e.mode); expect(out.mission.index).toBe(e.index); expect(out.journey).toEqual(e.journey)
        expect(out.mission.done).toBe(before.mission.done)
      } else {
        // simpanan yang tidak menyentuh bab Madinah: mode, misi dan bab tidak berubah
        expect(out.mode).toBe(before.mode); expect(out.mission).toEqual(before.mission); expect(out.journey).toEqual(before.journey)
      }
      // pencapaian misi tidak berkurang; misi Madinah lama yang selesai juga tercatat sebagai Masjid Nabawi
      for (const k of before.progress.jamaah) expect(out.progress.jamaah).toContain(k)
      expect(out.progress.jamaah.filter((k) => !before.progress.jamaah.includes(k))).toEqual(before.progress.jamaah.includes('madinah') ? ['nabawi'] : [])
      // nomor langkah selalu menunjuk langkah yang ada di misi barunya
      const steps = stepsFor(out.mode)
      if (steps && !out.mission.done) expect(out.mission.index).toBeLessThan(steps.length)
      // simpanan versi 3 tidak diterjemahkan lagi
      expect(migrateSave(out, 3)).toEqual(out)
    })
  }
  test('Quba selesai tetapi Nabawi belum: tidak ada yang hilang, bab berikutnya Masjid Nabawi, lalu Ziarah mulai sesudah Quba', () => {
    const j = migrateSave(load('lama-quba-selesai-nabawi-belum.json').state, 1).journey as Journey
    expect(j.qubaDone).toBe(true)
    expect(nextChapter(j)?.id).toBe('c2'); expect(chapterStatus(j, 'c2')).toBe('AVAILABLE'); expect(chapterStatus(j, 'c3')).toBe('LOCKED')
    expect(stepsFor('madinah')![ZIARAH.afterQuba].id).toBe('qiblatain')
  })
  test('di tengah bab Quba: lanjut di langkah yang sama, dan sesudah Ziarah selesai bab Nabawi tetap wajib sebelum miqat', () => {
    const out = migrateSave(load('lama-tengah-bab-quba-langkah5.json').state, 1) as unknown as Old
    const old = load('lama-tengah-bab-quba-langkah5.json').state as unknown as Old
    expect(stepsFor('madinah')![out.mission.index].id).toBe(HARI1_STEPS[old.mission.index].id)
    const after: Journey = { active: false, current: null, done: ['c1', 'c3'] }
    expect(nextChapter(after)?.id).toBe('c2'); expect(chapterStatus(after, 'c4')).toBe('LOCKED')
  })
  test('langkah misi Madinah lama dipetakan ke tempat yang setara (langkah 13–17 tidak tertangkap di simpanan asli, diuji dengan nomor langkah)', () => {
    const base = load('perjalanan-bab3-madinah.json').state
    const at = (index: number) => migrateSave({ ...base, mission: { index, wp: 0, waited: 0, zone: 'city', done: false } }, 1) as unknown as Old
    const id = (o: Old) => stepsFor(o.mode)![o.mission.index].id
    for (let i = 0; i < OLD_ORDER.nabawiSteps; i++) { const o = at(i); expect(o.mode).toBe('nabawi'); expect(o.mission.index).toBe(i); expect(o.journey).toEqual({ active: true, current: 'c2', done: ['c1'], qubaDone: true }) }
    expect([12, 13, 14, 15, 16].map((i) => id(at(i)))).toEqual(['qiblatain', 'qiblatain', 'khandaq', 'uhud', 'pulang'])
    for (const i of [12, 13, 14, 15, 16]) expect(at(i).journey).toEqual({ active: true, current: 'c3', done: ['c1', 'c2'] })
  })
  test('mengulang bab yang sudah selesai dan misi lepas tidak mengurangi bab yang selesai', () => {
    const base = load('perjalanan-selesai.json').state
    const replay = migrateSave({ ...base, mode: 'madinah', journey: { active: true, current: 'c3', done: CHAPTERS.map((c) => c.id) }, mission: { index: 4, wp: 0, waited: 0, zone: 'city', done: false } }, 2) as unknown as Old
    expect(replay.journey.done).toEqual(CHAPTERS.map((c) => c.id)); expect(replay.mode).toBe('nabawi'); expect(replay.journey.active).toBe(false)
    const lepas = migrateSave(load('lama-hari1-lepas-langkah8.json').state, 1) as unknown as Old
    expect(lepas.mode).toBe('hari1'); expect(lepas.journey).toEqual({ active: false, current: null, done: [] })
  })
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
