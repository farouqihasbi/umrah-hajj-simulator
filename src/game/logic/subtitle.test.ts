import { describe, expect, test } from 'bun:test'
import { DUA_LIST } from '../data/duas'
import { KB } from '../data/kb'
import { SUB_MAX, SUB_MAX_MS, SUB_MIN_MS, chunkAt, chunkMs, splitSubtitle, voiceText } from './subtitle'
import { SUB_SIZES, migrateSave, newLearning } from './journey'

const ARABIC = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/

describe('teks suara', () => {
  test('huruf Arab tidak pernah diberikan ke mesin suara', () => {
    for (const d of DUA_LIST) {
      expect(ARABIC.test(voiceText(`${d.title}. ${d.arabic} ${d.meaning}`))).toBe(false)
      expect(voiceText(d.arabic)).toBe('')
    }
  })
  test('lambang shalawat dibaca sebagai kata, bukan dibuang diam-diam', () => {
    expect(voiceText('Mengucap salam kepada Rasulullah ﷺ.')).toBe("Mengucap salam kepada Rasulullah shallallahu 'alaihi wa sallam.")
  })
  test('teks tanpa huruf Arab tidak berubah selain spasi', () => {
    expect(voiceText('  Menuju   garis Hajar Aswad ')).toBe('Menuju garis Hajar Aswad')
  })
})

describe('penggal subtitle', () => {
  const texts = [...KB.flatMap((t) => [t.summary, ...t.points, ...t.qa.map((q) => q.a)]), ...DUA_LIST.map((d) => `${d.title}. ${d.meaning}`)]
  test('tidak ada penggal yang lebih panjang dari batas, dan tidak ada kata yang hilang', () => {
    for (const t of texts) {
      const chunks = splitSubtitle(t)
      expect(chunks.length).toBeGreaterThan(0)
      for (const c of chunks) expect(c.length).toBeLessThanOrEqual(SUB_MAX)
      expect(chunks.join(' ')).toBe(t.replace(/\s+/g, ' ').trim())
    }
  })
  test('kalimat pendek digabung, kalimat panjang dipotong per kata', () => {
    expect(splitSubtitle('Satu. Dua. Tiga.')).toEqual(['Satu. Dua. Tiga.'])
    const long = Array.from({ length: 40 }, (_, i) => `kata${i}`).join(' ')
    const chunks = splitSubtitle(long, 30)
    expect(chunks.length).toBeGreaterThan(3)
    expect(chunks.join(' ')).toBe(long)
  })
  test('teks kosong tidak menghasilkan subtitle', () => {
    expect(splitSubtitle('')).toEqual([])
    expect(splitSubtitle('   ')).toEqual([])
  })
  test('satu kata yang lebih panjang dari batas tetap tampil utuh', () => {
    expect(splitSubtitle('x'.repeat(50), 20)).toEqual(['x'.repeat(50)])
  })
})

describe('waktu tampil', () => {
  test('lama penggal berada di antara batas minimum dan maksimum', () => {
    expect(chunkMs('Ya.')).toBe(SUB_MIN_MS)
    expect(chunkMs('x'.repeat(1000))).toBe(SUB_MAX_MS)
    expect(chunkMs('x'.repeat(60))).toBeGreaterThan(SUB_MIN_MS)
  })
  test('penggal berganti berurutan lalu subtitle hilang', () => {
    const chunks = ['Ya.', 'Baik.']
    expect(chunkAt(chunks, 0)).toBe(0)
    expect(chunkAt(chunks, SUB_MIN_MS - 1)).toBe(0)
    expect(chunkAt(chunks, SUB_MIN_MS)).toBe(1)
    expect(chunkAt(chunks, SUB_MIN_MS * 2)).toBe(-1)
    expect(chunkAt([], 0)).toBe(-1)
  })
})

describe('pengaturan tersimpan', () => {
  test('bawaan: subtitle menyala, ukuran normal, volume penuh', () => {
    expect(newLearning()).toMatchObject({ subs: true, subSize: 1, voiceVol: 1 })
  })
  test('pengaturan yang dipilih pemain bertahan lewat migrasi, nilai yang rusak kembali ke bawaan', () => {
    const kept = migrateSave({ subs: false, subSize: SUB_SIZES[2], voiceVol: 0.3 }, 4)
    expect(kept).toMatchObject({ subs: false, subSize: SUB_SIZES[2], voiceVol: 0.3 })
    const bad = migrateSave({ subs: 'ya', subSize: 9, voiceVol: 7 }, 4)
    expect(bad).toMatchObject({ subs: true, subSize: 1, voiceVol: 1 })
  })
})
