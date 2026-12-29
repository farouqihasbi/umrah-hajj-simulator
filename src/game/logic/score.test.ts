import { describe, expect, test } from 'bun:test'
import { newRun, safeRun, guided } from './learn'
import { hasilGame } from './score'

describe('skor Mode Game', () => {
  test('tanpa keliru dan tanpa petunjuk: penuh, tiga bintang, dua lencana', () => {
    expect(hasilGame(newRun({ learn: 'game' }))).toEqual({ skor: 1000, bintang: 3, lencana: ['Tertib tanpa keliru', 'Mandiri tanpa petunjuk'] })
  })
  test('kesalahan dan petunjuk memotong skor', () => {
    const h = hasilGame(newRun({ learn: 'game', mistakes: { arah: 2 }, hints: 1 }))
    expect(h).toEqual({ skor: 750, bintang: 2, lencana: [] })
  })
  test('skor tidak di bawah nol', () => expect(hasilGame(newRun({ mistakes: { arah: 30 } })).skor).toBe(0))
  test('Mode Game tanpa petunjuk dan bertahan di simpanan', () => {
    expect(safeRun({ learn: 'game' }).learn).toBe('game')
    expect(guided(newRun({ learn: 'game' }), 'umrah', false)).toBe(false)
  })
})
