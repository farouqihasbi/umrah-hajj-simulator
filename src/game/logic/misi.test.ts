import { describe, expect, test } from 'bun:test'
import { titikKuis } from './kuisLokasi'
import { newRun, safeRun } from './learn'
import { catatSkor, PAPAN_MAKS, tambahMisi } from './misi'
import { BONUS_KUIS, hasilGame, SKOR_PENUH } from './score'

const s = (p = {}) => ({ screen: 'playing', mode: 'umrah', phase: 'toStart', run: newRun({ learn: 'game' }), mission: { done: false }, ...p })

describe('kuis lokasi', () => {
  test('muncul hanya di Mode Game dan hanya sekali per titik', () => {
    expect(titikKuis(s())).toBe('tawaf')
    expect(titikKuis(s({ run: newRun({ learn: 'latihan' }) }))).toBeNull()
    expect(titikKuis(s({ run: newRun({ learn: 'game', kuis: { tawaf: false } }) }))).toBeNull()
    expect(titikKuis(s({ mode: 'miqat' }))).toBe('miqat')
    expect(titikKuis(s({ mode: 'jelajah' }))).toBeNull()
  })
  test('jawaban benar menambah skor tanpa mengubah bintang', () => {
    const r = newRun({ learn: 'game', hints: 3, kuis: { tawaf: true, sai: false } })
    expect(hasilGame(r).skor).toBe(SKOR_PENUH - 150 + BONUS_KUIS)
    expect(hasilGame(r).bintang).toBe(2)
    expect(safeRun({ ...r, kuis: { tawaf: true, x: 'ya' } }).kuis).toEqual({ tawaf: true })
  })
})
describe('misi dan papan skor', () => {
  test('misi tidak tercatat ganda', () => {
    const a = tambahMisi([], newRun({ learn: 'game' }))
    expect(a).toContain('selesai')
    expect(tambahMisi(a, newRun({ learn: 'game' }))).toEqual(a)
  })
  test('satu baris per nama, urut, dan dibatasi', () => {
    let p = catatSkor([], ' Ani ', { skor: 800, bintang: 2 })
    p = catatSkor(p, 'Ani', { skor: 700, bintang: 2 })
    p = catatSkor(p, '', { skor: 900, bintang: 3 })
    expect(p.map((x) => [x.nama, x.skor])).toEqual([['Jamaah', 900], ['Ani', 800]])
    for (let i = 0; i < 20; i++) p = catatSkor(p, `p${i}`, { skor: i, bintang: 1 })
    expect(p.length).toBe(PAPAN_MAKS)
  })
})
