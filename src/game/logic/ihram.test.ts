import { describe, expect, test } from 'bun:test'
import { MIQAT_STEPS } from '../data/miqat'
import { DUAS } from '../data/duas'
import { IHRAM_ORDER, canPassMiqat, clothedForIhram, ihramNext, inIhram, type IhramEvent, type IhramState } from './ihram'
import { outfitRule, ritualOf, visualState } from './outfit'

const run = (events: IhramEvent[], from: IhramState = 'NOT_PREPARED') => events.reduce(ihramNext, from)

describe('status ritual ihram', () => {
  test('urutan lengkap: persiapan → siap → niat → umrah → tahallul', () => {
    expect(run(['startPrep'])).toBe('PREPARING')
    expect(run(['startPrep', 'ready'])).toBe('READY_FOR_IHRAM')
    expect(run(['startPrep', 'ready', 'niat'])).toBe('IN_IHRAM')
    expect(run(['startPrep', 'ready', 'niat', 'startUmrah', 'tahallul'])).toBe('TAHALLUL_COMPLETE')
  })
  test('tidak bisa melompat: niat tanpa persiapan, tahallul tanpa umrah, atau mundur', () => {
    expect(run(['niat'])).toBe('NOT_PREPARED')
    expect(run(['startPrep', 'niat'])).toBe('PREPARING')
    expect(run(['tahallul'], 'IN_IHRAM')).toBe('IN_IHRAM')
    expect(run(['startPrep', 'ready'], 'IN_IHRAM')).toBe('IN_IHRAM')
    expect(run(['niat'], 'TAHALLUL_COMPLETE')).toBe('TAHALLUL_COMPLETE')
    for (const s of IHRAM_ORDER) for (const e of ['startPrep', 'ready', 'niat', 'startUmrah', 'tahallul'] as IhramEvent[]) {
      const n = ihramNext(s, e)
      expect(IHRAM_ORDER.indexOf(n) - IHRAM_ORDER.indexOf(s) === 0 || IHRAM_ORDER.indexOf(n) - IHRAM_ORDER.indexOf(s) === 1).toBe(true)
    }
  })
  test('berihram hanya sejak niat sampai tahallul; melewati miqat (mode terpandu) hanya bila sudah berihram', () => {
    expect(IHRAM_ORDER.filter(inIhram)).toEqual(['IN_IHRAM', 'UMRAH_IN_PROGRESS'])
    expect(canPassMiqat('READY_FOR_IHRAM')).toBe(false)
    expect(canPassMiqat('IN_IHRAM')).toBe(true)
  })
  test('memakai kain ihram bukan niat: busana tidak mengubah status ritual', () => {
    // pria sudah memakai kain ihram sejak hotel, tetapi belum berniat
    expect(ritualOf('miqat', 'done', 'READY_FOR_IHRAM')).toBe('NONE')
    expect(visualState(false, ritualOf('miqat', 'done', 'READY_FOR_IHRAM'), true, 'MADINAH')).toBe('IHRAM')
    expect(outfitRule(false, ritualOf('miqat', 'done', 'READY_FOR_IHRAM')).lockIhram).toBe(false)
    // setelah niat: berihram dan kain terkunci sampai tahallul
    expect(ritualOf('miqat', 'done', 'IN_IHRAM')).toBe('IHRAM')
    expect(outfitRule(false, ritualOf('miqat', 'done', 'IN_IHRAM')).lockIhram).toBe(true)
    expect(clothedForIhram(false, false)).toBe(false)
    expect(clothedForIhram(false, true)).toBe(true)
    expect(clothedForIhram(true, false)).toBe(true)
  })
  test('status ihram tidak hilang karena masuk hotel Makkah (misi check-in)', () => {
    expect(ritualOf('zamzam', 'done', 'IN_IHRAM')).toBe('IHRAM')
    expect(ritualOf('zamzam', 'done', 'NOT_PREPARED')).toBe('NONE')
    // mode lain tetap mengikuti tahap manasiknya sendiri
    expect(ritualOf('umrah', 'tawaf', 'NOT_PREPARED')).toBe('IHRAM')
    expect(ritualOf('belanja', 'done', 'IN_IHRAM')).toBe('NONE')
  })
  test('misi miqat: persiapan sebelum briefing, niat sebelum kembali ke bus; teks niat dan talbiyah memakai entri buku doa yang sudah ada', () => {
    const ids = MIQAT_STEPS.map((s) => s.id), at = (id: string) => ids.indexOf(id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(at('mqsiap')).toBeLessThan(at('mqmutawwif'))
    expect(at('mqmutawwif')).toBeLessThan(at('mqniat'))
    expect(at('mqniat')).toBeLessThan(at('mqbus'))
    expect(at('mqbus')).toBeLessThan(at('mqlanjut'))
    expect(!!DUAS.niat && !!DUAS.talbiyah).toBe(true)
    for (const s of MIQAT_STEPS) if (s.kind === 'interact') expect(!!s.prompt).toBe(true)
  })
})
