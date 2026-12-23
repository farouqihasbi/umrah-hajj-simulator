import { beforeEach, describe, expect, test } from 'bun:test'
import { START_ANGLE } from '../config/world'
import { useGame } from './store'

const g = () => useGame.getState()
const nanti = () => new Promise((r) => setTimeout(r, 5))
/** selesaikan misi berlangkah yang sedang berjalan, seperti yang dilakukan pemain di langkah terakhir */
async function selesai() { g().set({ mission: { ...g().mission, done: true } }); g().missionDone(); await nanti() }

describe('umrah utuh bersambung', () => {
  beforeEach(() => useGame.setState({ gender: 'pria' }))
  test('miqat → bus → umrah tanpa layar menu, dengan ihram dan catatan kesalahan terbawa', async () => {
    g().startUmrah('latihan')
    expect([g().mode, g().screen, g().run.learn, g().run.flow]).toEqual(['miqat', 'playing', 'latihan', true])
    g().err('miqat'); g().set({ mistake: null })
    g().ihramDo('startPrep'); g().ihramDo('ready'); g().ihramDo('niat')
    await selesai()
    expect([g().mode, g().screen, g().ihram, g().mission.done]).toEqual(['keMakkah', 'playing', 'IN_IHRAM', false])
    await selesai()
    expect([g().mode, g().screen, g().phase, g().ihram]).toEqual(['umrah', 'playing', 'toStart', 'UMRAH_IN_PROGRESS'])
    expect(g().run.mistakes).toEqual({ miqat: 1 })
  })
  test('latihan haid hanya untuk karakter wanita yang memilihnya, di antara bus dan umrah', async () => {
    g().startUmrah('belajar', true); expect(g().run.haid).toBe(false)
    useGame.setState({ gender: 'wanita' })
    g().startUmrah('belajar', true); await selesai(); await selesai()
    expect([g().mode, g().screen]).toEqual(['keMakkah', 'haid'])
    g().flowNext(); expect([g().mode, g().screen]).toEqual(['umrah', 'playing'])
  })
  test('misi tunggal tidak ikut bersambung', async () => {
    g().newGame('miqat'); await selesai(); expect([g().mode, g().screen]).toEqual(['miqat', 'complete'])
  })
  test('alur yang tertutup di antara dua bagian dilanjutkan ke bagian berikutnya', () => {
    g().startUmrah('belajar'); g().set({ mission: { ...g().mission, done: true }, screen: 'menu' })
    g().resume(); expect(g().mode).toBe('keMakkah')
  })
})

describe('menyatakan mulai dan selesai sendiri', () => {
  const di = (rel: number, r = 20) => g().set({ mm: [Math.cos(START_ANGLE + rel) * r, -Math.sin(START_ANGLE + rel) * r, 0] })
  test('tawaf hanya mulai sejajar Hajar Aswad dan hanya selesai setelah tujuh putaran', () => {
    g().newGame('umrah'); g().setLearn('latihan')
    di(1.5); g().startHere(); expect([g().phase, g().mistake]).toEqual(['toStart', 'mulaiTawaf'])
    g().set({ mistake: null }); di(0); g().startHere(); expect(g().phase).toBe('tawaf')
    g().set({ tawaf: { ...g().tawaf, laps: 6 } }); g().finishHere(); expect([g().screen, g().mistake]).toEqual(['playing', 'kurangTawaf'])
    g().set({ mistake: null, tawaf: { ...g().tawaf, laps: 7, done: true } }); g().finishHere(); expect(g().screen).toBe('tawafDone')
  })
  test('kembali ke titik terakhir menyimpan putaran yang sudah lengkap', () => {
    g().newGame('umrah'); g().set({ phase: 'tawaf', tawaf: { ...g().tawaf, laps: 3, lapAngle: 2 } })
    const id = g().runId; g().backToCheckpoint()
    expect([g().tawaf.laps, g().tawaf.lapAngle, g().runId]).toEqual([3, 0, id + 1])
  })
})
