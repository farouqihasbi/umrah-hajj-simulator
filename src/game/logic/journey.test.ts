import { describe, expect, test } from 'bun:test'
import { stepsFor } from '../data/madinahMission'
import { CHAPTERS, canStart, carriesWallet, chapterStatus, completeChapter, ihramForChapter, migrateSave, newJourney, nextChapter, type Journey } from './journey'
import { inIhram } from './ihram'
import { canPlay } from './roles'

const play = (j: Journey, id: string): Journey => ({ ...j, active: true, current: id })

describe('perjalanan umrah berbab', () => {
  test('tiap bab memakai mode permainan yang ada dan boleh dimainkan role Jamaah', () => {
    expect(new Set(CHAPTERS.map((c) => c.id)).size).toBe(CHAPTERS.length)
    for (const c of CHAPTERS) { expect(canPlay('jamaah', c.mode)).toBe(true); if (c.mode !== 'umrah') expect(stepsFor(c.mode)?.length ?? 0).toBeGreaterThan(0) }
    // urutan: Madinah → miqat → perjalanan → Makkah → umrah
    const at = (m: string) => CHAPTERS.findIndex((c) => c.mode === m)
    expect(at('madinah')).toBeLessThan(at('miqat')); expect(at('miqat')).toBeLessThan(at('keMakkah')); expect(at('keMakkah')).toBeLessThan(at('zamzam')); expect(at('zamzam')).toBeLessThan(at('umrah'))
  })
  test('bab terbuka berurutan; menyelesaikan bab membuka bab berikutnya', () => {
    let j = newJourney()
    expect(CHAPTERS.map((c) => chapterStatus(j, c.id) as string)).toEqual(['AVAILABLE', ...CHAPTERS.slice(1).map(() => 'LOCKED')])
    expect(canStart(j, 'c3')).toBe(false)
    for (const c of CHAPTERS) {
      expect(nextChapter(j)?.id).toBe(c.id)
      j = play(j, c.id); expect(chapterStatus(j, c.id)).toBe('ACTIVE')
      j = completeChapter(j, c.mode); expect(j.done.includes(c.id)).toBe(true)
    }
    expect(nextChapter(j)).toBeNull()
    expect(CHAPTERS.every((c) => canStart(j, c.id))).toBe(true)
  })
  test('bab terbuka hanya bila semua bab sebelumnya selesai, juga bila bab 3 selesai lebih dulu daripada bab 2', () => {
    const j: Journey = { active: false, current: null, done: ['c1', 'c3'] }
    expect(chapterStatus(j, 'c2')).toBe('AVAILABLE'); expect(chapterStatus(j, 'c3')).toBe('COMPLETED'); expect(chapterStatus(j, 'c4')).toBe('LOCKED')
    expect(nextChapter(j)?.id).toBe('c2'); expect(canStart(j, 'c4')).toBe(false)
    expect(chapterStatus({ ...j, done: ['c1', 'c3', 'c2'] }, 'c4')).toBe('AVAILABLE')
  })
  test('tanda Quba dari simpanan lama bertahan sampai bab Ziarah selesai', () => {
    const j: Journey = { active: true, current: 'c2', done: ['c1'], qubaDone: true }
    const nabawi = completeChapter(j, 'nabawi')
    expect(nabawi).toEqual({ active: true, current: 'c2', done: ['c1', 'c2'], qubaDone: true })
    expect(completeChapter({ ...nabawi, current: 'c3' }, 'madinah')).toEqual({ active: true, current: 'c3', done: ['c1', 'c2', 'c3'] })
  })
  test('bab hanya selesai bila mode yang selesai adalah mode bab itu, dan tidak tercatat ganda', () => {
    const j = play(newJourney(), 'c1')
    expect(completeChapter(j, 'umrah')).toBe(j)
    const d = completeChapter(j, 'tibaMed')
    expect(d.done).toEqual(['c1']); expect(completeChapter(d, 'tibaMed')).toBe(d)
    // misi yang dimainkan di luar perjalanan tidak mengubah progres bab
    expect(completeChapter({ ...d, active: false }, 'hari1').done).toEqual(['c1'])
  })
  test('status ihram terbawa antarbab: belum berihram sampai miqat, berihram sejak sesudahnya sampai umrah', () => {
    const st = CHAPTERS.map((c) => ihramForChapter(c.id))
    expect(st.slice(0, 4)).toEqual(['NOT_PREPARED', 'NOT_PREPARED', 'NOT_PREPARED', 'NOT_PREPARED'])
    // bus ke Makkah, hotel, dan pengenalan Masjidil Haram: tetap berihram
    expect(st.slice(4, 7).every((s) => s === 'IN_IHRAM')).toBe(true)
    expect(st[7]).toBe('UMRAH_IN_PROGRESS')
    expect(st.slice(4).every(inIhram)).toBe(true)
  })
  test('barang bawaan terbawa setelah bab pertama selesai', () => {
    expect(carriesWallet(newJourney())).toBe(false)
    expect(carriesWallet({ active: true, current: 'c2', done: ['c1'] })).toBe(true)
  })
  test('migrasi simpanan lama: field baru diisi aman, progres lama tetap, bab tak dikenal dibuang', () => {
    const old = migrateSave({ mode: 'umrah', tawaf: { laps: 3 } }, 0)
    expect(old.mode).toBe('umrah'); expect(old.tawaf).toEqual({ laps: 3 })
    expect(old.journey).toEqual({ active: false, current: null, done: [] }); expect(old.ihram).toBe('NOT_PREPARED'); expect(old.stay).toBeNull()
    const kept = migrateSave({ journey: { active: true, current: 'c5', done: ['c1', 'zz'] }, ihram: 'IN_IHRAM' }, 0)
    expect(kept.journey).toEqual({ active: true, current: 'c5', done: ['c1'] }); expect(kept.ihram).toBe('IN_IHRAM')
    expect(migrateSave(null, 0).journey).toEqual({ active: false, current: null, done: [] })
  })
})
