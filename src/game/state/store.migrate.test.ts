import { beforeAll, describe, expect, test } from 'bun:test'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { ZONES, stepsFor } from '../data/madinahMission'
import { ihramSummary, partyForChapter, partyForJourney, ritual } from '../logic/group'
import { migrateSave, newLearning, nextChapter, type Journey } from '../logic/journey'

/**
 * Migrasi diuji lewat store yang sebenarnya: simpanan versi 1 yang asli ditaruh di localStorage tiruan,
 * store membacanya (zustand persist menjalankan `migrateSave`), lalu menulis ulang sebagai versi 2.
 */
const KEY = 'umrah-hajj-sim-v4'
const ROOT = join(import.meta.dir, '..', 'logic', 'fixtures')
const DIR = join(ROOT, 'saves-v1')
const FIXTURES = readdirSync(DIR).filter((f) => f.endsWith('.json')).sort()
const raw = (f: string) => readFileSync(f.includes('/') ? join(ROOT, f) : join(DIR, f), 'utf8')
/** simpanan asli versi 2 dan 3 (folder/berkas) */
const NEWER = ['saves-v2', 'saves-v3'].flatMap((d) => readdirSync(join(ROOT, d)).filter((f) => f.endsWith('.json')).sort().map((f) => `${d}/${f}`))

let useGame: typeof import('./store').useGame, MODES: typeof import('./store').MODES

beforeAll(async () => {
  ({ useGame, MODES } = await import('./store'))
})
const hydrate = async (f: string) => { localStorage.setItem(KEY, raw(f)); await useGame.persist.rehydrate(); return JSON.parse(raw(f)).state as Record<string, unknown> }

/** field yang boleh berubah karena urutan Madinah diterjemahkan (rinciannya diuji di logic/save.test.ts) */
const ORDER_KEYS = ['journey', 'mode', 'mission', 'progress']

describe('store membaca simpanan versi 1 yang asli', () => {
  for (const f of FIXTURES) {
    test(`${f}: progres sama setelah dimuat, lalu tersimpan ulang sebagai versi 4`, async () => {
      const old = await hydrate(f)
      const expected = migrateSave(old, 1)
      const s = useGame.getState() as unknown as Record<string, unknown>
      for (const k of Object.keys(old)) expect(s[k]).toEqual(ORDER_KEYS.includes(k) ? expected[k] : old[k])
      for (const [k, v] of Object.entries(newLearning())) expect(s[k]).toEqual(v)
      // rombongan NPC diisi sesuai progres perjalanan simpanan itu
      expect(useGame.getState().party).toEqual(partyForJourney(expected.journey as Journey))
      // perubahan apa pun memicu penulisan ulang: versinya 4, dan memuat ulang simpanan itu tidak menerjemahkannya lagi
      useGame.getState().set({ notes: 'catatan uji' })
      const saved = JSON.parse(localStorage.getItem(KEY)!)
      expect(saved.version).toBe(4); expect(saved.state.party).toEqual(partyForJourney(expected.journey as Journey))
      for (const k of Object.keys(old)) expect(saved.state[k]).toEqual(ORDER_KEYS.includes(k) ? expected[k] : old[k])
      expect(saved.state.notes).toBe('catatan uji'); expect(saved.state.learned).toEqual([])
      await useGame.persist.rehydrate()
      expect(useGame.getState().journey).toEqual(expected.journey as never); expect(useGame.getState().mode).toBe(expected.mode as never)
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
  test('Quba selesai tetapi Nabawi belum: bab Nabawi dimainkan dulu, lalu bab Ziarah mulai dari Qiblatain tanpa mengulang Quba', async () => {
    await hydrate('lama-quba-selesai-nabawi-belum.json')
    let s = useGame.getState()
    expect(s.journey).toEqual({ active: false, current: null, done: ['c1'], qubaDone: true })
    // bab Ziarah masih terkunci sampai bab Nabawi selesai
    s.startChapter('c3'); expect(useGame.getState().journey.active).toBe(false)
    s.startChapter('c2')
    s = useGame.getState()
    expect(s.mode).toBe('nabawi'); expect(s.mission.index).toBe(0); expect(s.journey).toMatchObject({ active: true, current: 'c2', qubaDone: true })
    s.missionDone()
    expect(useGame.getState().journey).toEqual({ active: true, current: 'c2', done: ['c1', 'c2'], qubaDone: true })
    useGame.getState().startChapter('c3')
    s = useGame.getState()
    expect(s.mode).toBe('madinah'); expect(s.zone).toBe('city'); expect(s.screen).toBe('playing')
    expect(stepsFor('madinah')![s.mission.index].id).toBe('qiblatain')
    s.missionDone()
    // tanda Quba hilang begitu bab Ziarah selesai; mengulang bab itu sesudahnya mulai dari awal
    expect(useGame.getState().journey).toEqual({ active: true, current: 'c3', done: ['c1', 'c2', 'c3'] })
    useGame.getState().startChapter('c3')
    expect(useGame.getState().mission.index).toBe(0); expect(useGame.getState().zone).toBe('kamar')
  })
  test('di tengah bab Quba: bisa dilanjutkan di langkah yang sama; sesudah Ziarah selesai bab berikutnya Masjid Nabawi', async () => {
    const old = await hydrate('lama-tengah-bab-quba-langkah5.json')
    let s = useGame.getState()
    expect(s.hasSave()).toBe(true); expect(s.mode).toBe('madinah'); expect(s.mission.index).toBe((old.mission as { index: number }).index)
    expect(s.savedPos).toEqual(old.savedPos as never); expect(s.zone).toBe(old.zone as never)
    s.resume(); expect(useGame.getState().screen).toBe('playing')
    useGame.getState().missionDone()
    s = useGame.getState()
    expect(s.journey).toEqual({ active: true, current: 'c3', done: ['c1', 'c3'] })
    expect(nextChapter(s.journey)?.id).toBe('c2')
    s.startChapter('c4'); expect(useGame.getState().journey.current).toBe('c3')
    s.startChapter('c2'); expect(useGame.getState().mode).toBe('nabawi')
  })
  test('di tengah bab Nabawi lama: lanjut di langkah yang sama pada misi Nabawi', async () => {
    const old = await hydrate('lama-tengah-bab-nabawi-langkah12.json')
    const s = useGame.getState()
    expect(s.mode).toBe('nabawi'); expect(s.mission.index).toBe((old.mission as { index: number }).index); expect(s.hasSave()).toBe(true)
    expect(stepsFor('nabawi')![s.mission.index].id).toBe('baqi')
    expect(s.journey).toEqual({ active: true, current: 'c2', done: ['c1'], qubaDone: true })
  })
  test('simpanan versi 2 juga diterjemahkan, dan data belajarnya tidak direset', async () => {
    const v1 = JSON.parse(raw('lama-tengah-bab-nabawi-langkah3.json'))
    localStorage.setItem(KEY, JSON.stringify({ version: 2, state: { ...v1.state, learned: ['tawaf'], asked: ['tawaf-cara'], notes: 'sudah ada', subs: false, subSize: 1.25, voiceVol: 0.5 } }))
    await useGame.persist.rehydrate()
    expect(useGame.getState()).toMatchObject({ learned: ['tawaf'], asked: ['tawaf-cara'], notes: 'sudah ada', subs: false, subSize: 1.25, voiceVol: 0.5, mode: 'nabawi' })
    expect(useGame.getState().journey).toEqual({ active: true, current: 'c2', done: ['c1'], qubaDone: true })
  })
  for (const f of NEWER) {
    test(`${f}: dimuat, rombongan sesuai progres, tersimpan ulang sebagai versi 4 tanpa mengubah field lain`, async () => {
      const file = JSON.parse(raw(f)), expected = migrateSave(file.state, file.version)
      localStorage.setItem(KEY, raw(f)); await useGame.persist.rehydrate()
      const s = useGame.getState() as unknown as Record<string, unknown>
      for (const k of Object.keys(expected)) expect(s[k]).toEqual(expected[k])
      expect(useGame.getState().party).toEqual(partyForJourney(expected.journey as Journey))
      useGame.getState().set({ sens: 1 })
      const saved = JSON.parse(localStorage.getItem(KEY)!)
      expect(saved.version).toBe(4)
      for (const k of Object.keys(expected)) expect(saved.state[k]).toEqual(expected[k])
    })
  }
  test('rombongan mengikuti bab: memulai bab memasang keadaan awal bab itu, menyelesaikannya memasang keadaan awal bab berikutnya', async () => {
    await hydrate('menu-baru.json')
    useGame.getState().resetJourney()
    useGame.getState().startChapter('c1')
    expect(useGame.getState().party).toEqual(partyForChapter('c1'))
    useGame.getState().missionDone()
    expect(useGame.getState().journey.done).toEqual(['c1']); expect(useGame.getState().party).toEqual(partyForChapter('c2'))
    // misi lepas di luar perjalanan berbab tidak mengubah rombongan
    useGame.getState().newGame('miqat'); useGame.getState().missionDone()
    expect(useGame.getState().party).toEqual(partyForChapter('c2'))
  })
  test('status ihram tiap NPC tersimpan sendiri-sendiri dan bertahan setelah dimuat ulang', async () => {
    await hydrate('menu-baru.json')
    let party = useGame.getState().party
    for (const e of ['startPrep', 'ready', 'niat'] as const) party = ritual(party, 'J02', e)
    useGame.getState().set({ party })
    await useGame.persist.rehydrate()
    const p = useGame.getState().party
    expect(p.npcs.J02.ihram).toBe('IN_IHRAM'); expect(ihramSummary(p)).toEqual({ IN_IHRAM: 1, NOT_PREPARED: 9 })
    // status ihram pemain terpisah dari NPC
    expect(useGame.getState().ihram).toBe('NOT_PREPARED')
  })
  test('simpanan versi 3 dimuat apa adanya', async () => {
    const v1 = JSON.parse(raw('umrah-selesai.json'))
    localStorage.setItem(KEY, JSON.stringify({ version: 3, state: { ...v1.state, ...newLearning(), mode: 'madinah', mission: { index: 3, wp: 0, waited: 0, zone: 'city', done: false }, journey: { active: true, current: 'c3', done: ['c1', 'c2'] } } }))
    await useGame.persist.rehydrate()
    const s = useGame.getState()
    expect(s.mode).toBe('madinah'); expect(s.mission.index).toBe(3); expect(s.journey).toEqual({ active: true, current: 'c3', done: ['c1', 'c2'] })
  })
  test('simpanan rusak tidak mengunci permainan: tempat, mode, dompet dan hitungan yang tidak sah kembali ke nilai bawaan', async () => {
    await hydrate('menu-baru.json')
    const file = JSON.parse(localStorage.getItem(KEY)!)
    localStorage.setItem(KEY, JSON.stringify({ version: 4, state: { ...file.state, zone: 'xyz', mode: 'ngawur', wallet: null, tawaf: null, avatar: 7, notes: 'tetap ada' } }))
    await useGame.persist.rehydrate()
    const s = useGame.getState()
    expect(Object.keys(ZONES)).toContain(s.zone); expect(MODES).toContain(s.mode)
    expect(typeof s.wallet.balance).toBe('number'); expect(typeof s.tawaf.laps).toBe('number'); expect(typeof s.avatar).toBe('object')
    expect(s.notes).toBe('tetap ada')
  })
  test('tombol interaksi tidak menembus buku doa atau percakapan yang sedang terbuka', () => {
    for (const p of [{ bookOpen: true }, { talk: 'npc:J07' }]) {
      useGame.getState().newGame('umrah'); useGame.setState({ screen: 'playing', phase: 'maqam', near: true, ...p })
      useGame.getState().interact(); expect(useGame.getState().phase).toBe('maqam')
    }
    useGame.setState({ bookOpen: false, talk: null }); useGame.getState().interact(); expect(useGame.getState().phase).toBe('zamzam')
  })
  test('lewati eksplorasi interior: layar pilihan lanjutan terbuka, progres misi TIDAK dicatat selesai, dan misi baru menghapus tanda lewati', async () => {
    localStorage.clear(); await useGame.persist.rehydrate()
    useGame.getState().newGame('interior')
    let s = useGame.getState()
    expect(s.mode).toBe('interior'); expect(s.skipped).toBe(false)
    const before = JSON.stringify(s.progress)
    s.skipMission()
    s = useGame.getState()
    expect(s.screen).toBe('complete'); expect(s.skipped).toBe(true)
    expect(JSON.stringify(s.progress)).toBe(before)
    // menyelesaikan misi dengan benar mencatat progres
    s.newGame('interior'); expect(useGame.getState().skipped).toBe(false)
    useGame.getState().missionDone()
    expect(JSON.stringify(useGame.getState().progress)).not.toBe(before); expect(useGame.getState().skipped).toBe(false)
    // pilihan lanjutan memulai mode latihan dan tanda lewati hilang
    useGame.getState().newGame('interior'); useGame.getState().skipMission(); useGame.getState().newGame('sai')
    expect(useGame.getState().mode).toBe('sai'); expect(useGame.getState().skipped).toBe(false); expect(useGame.getState().screen).toBe('playing')
  })
})
