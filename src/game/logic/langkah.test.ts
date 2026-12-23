import { beforeEach, describe, expect, test } from 'bun:test'
import { DUAS } from '../data/duas'
import { KESALAHAN_BY_ID } from '../data/kesalahan'
import { LANGKAH } from '../data/langkah'
import { KEDUDUKAN_UMRAH, PANDUAN } from '../data/panduan'
import { useGame } from '../state/store'
import { LANGKAH_IDS, awalTahap, belumLengkap, bisaPindah, langkahKini } from './langkah'
import { newSai } from './sai'
import { newTawaf } from './tawaf'

const g = () => useGame.getState()
const tawafPenuh = { ...newTawaf(), laps: 7, done: true }, saiPenuh = { ...newSai(), trips: 7, done: true }

describe('langkah umrah', () => {
  test('urutan dan rujukan materi: semua merujuk materi yang sudah ada', () => {
    expect(LANGKAH.map((l) => l.id)).toEqual(LANGKAH_IDS)
    for (const l of LANGKAH) {
      expect(KEDUDUKAN_UMRAH[l.kedudukan.jenis]).toContain(l.kedudukan.butir)
      for (const d of l.duas) expect(DUAS[d]).toBeDefined()
      for (const p of l.panduan) expect(PANDUAN.some((x) => x.id === p)).toBe(true)
      for (const k of l.alasan) expect(KESALAHAN_BY_ID[k]).toBeDefined()
    }
  })
  test('langkah kini mengikuti mode dan tahap', () => {
    expect([['miqat', 'done'], ['keMakkah', 'done'], ['umrah', 'toStart'], ['umrah', 'tawaf'], ['umrah', 'maqam'], ['umrah', 'zamzam'], ['umrah', 'toSafa'], ['sai', 'sai'], ['umrah', 'tahallul'], ['umrah', 'done'], ['free', 'tawaf']].map(([m, p]) => langkahKini(m, p)))
      .toEqual(['ihram', 'ihram', 'tawaf', 'tawaf', 'maqam', 'zamzam', 'sai', 'sai', 'tahallul', null, null])
  })
  test('pindah hanya di Mode Belajar umrah, dan ihram tidak bisa dituju', () => {
    expect(bisaPindah('umrah', 'belajar', 'sai')).toBe(true)
    expect(bisaPindah('umrah', 'latihan', 'sai')).toBe(false)
    expect(bisaPindah('sai', 'belajar', 'tawaf')).toBe(false)
    expect(bisaPindah('umrah', 'belajar', 'ihram')).toBe(false)
  })
  test('tawaf setengah jalan yang dilompati dihitung belum dikerjakan; yang penuh tetap', () => {
    expect(awalTahap('sai', { ...newTawaf(), laps: 4 }, newSai()).tawaf.laps).toBe(0)
    expect(awalTahap('sai', tawafPenuh, newSai()).tawaf.laps).toBe(7)
    expect(awalTahap('tawaf', tawafPenuh, saiPenuh)).toMatchObject({ tawaf: { laps: 0 }, sai: { trips: 0 } })
    expect(belumLengkap(newTawaf(), saiPenuh)).toEqual(['tawaf'])
  })
})

describe('pindah tahap di permainan', () => {
  beforeEach(() => { g().newGame('umrah'); g().set({ cert: null }) })
  test('melompat ke tahallul: selesai tanpa sertifikat dan tanpa tanda selesai', () => {
    const awal = JSON.stringify(g().progress)
    g().pindahTahap('tahallul')
    expect([g().screen, g().phase]).toEqual(['tahallul', 'tahallul'])
    g().doTahallul()
    expect(g().screen).toBe('complete')
    expect(g().cert).toBeNull()
    expect(JSON.stringify(g().progress)).toBe(awal)
  })
  test('tawaf dan sa\'i lengkap: tetap tercatat dan bersertifikat', () => {
    g().set({ tawaf: tawafPenuh, sai: saiPenuh, phase: 'tahallul', screen: 'tahallul' })
    g().doTahallul()
    expect(g().cert).not.toBeNull()
  })
  test('pindah memasang ulang pemain, mematikan percepatan, dan menutup panel', () => {
    const run = g().runId
    g().set({ stepsOpen: true, fast: true, autoWalk: true, screen: 'paused' })
    g().pindahTahap('sai')
    expect(g()).toMatchObject({ screen: 'playing', phase: 'toSafa', stepsOpen: false, fast: false, autoWalk: false, runId: run + 1 })
  })
  test('Mode Latihan tidak bisa melompat', () => {
    g().setLearn('latihan'); g().pindahTahap('tahallul')
    expect(g().phase).toBe('toStart')
  })
})
