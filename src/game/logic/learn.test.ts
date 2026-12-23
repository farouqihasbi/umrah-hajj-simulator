import { describe, expect, test } from 'bun:test'
import { DUAS, DUA_DITINJAU, DUA_LIST } from '../data/duas'
import { KEDUDUKAN_LABEL, KESALAHAN, KESALAHAN_BY_ID } from '../data/kesalahan'
import { HAID, HAID_CASE, KEDUDUKAN_UMRAH, PANDUAN } from '../data/panduan'
import { REVIEW_LABEL, reviewText, reviewed } from '../data/review'
import { NEXT_AFTER_TAWAF, addMistake, checkpointOf, claimSai, claimStart, claimTawaf, guided, mistakeRows, newRun, rewindSai, rewindTawaf, safeRun } from './learn'
import { newSai } from './sai'
import { newTawaf } from './tawaf'

const ARAB = /[\u0600-\u06FF]/

describe('materi hukum', () => {
  test('tiap kesalahan menjelaskan yang keliru, kedudukannya, dan perbaikannya, lengkap dengan dalil', () => {
    expect(new Set(KESALAHAN.map((k) => k.id)).size).toBe(KESALAHAN.length)
    for (const k of KESALAHAN) {
      for (const t of [k.judul, k.keliru, k.akibat, k.perbaikan, k.rujukan, k.dalil.latin, k.dalil.arti, k.dalil.sumber]) expect(t.length).toBeGreaterThan(5)
      expect(KEDUDUKAN_LABEL[k.kedudukan]).toBeTruthy()
      expect(ARAB.test(k.dalil.arab)).toBe(true); expect(ARAB.test(k.dalil.latin)).toBe(false)
      expect(k.dalil.sumber).toMatch(/^(QS\.|HR\.) /)
    }
  })
  test('kesalahan wajib menurut spesifikasi tersedia', () => {
    for (const id of ['arah', 'hijir', 'mulaiTawaf', 'kurangTawaf', 'mulaiMarwah', 'kurangSai', 'miqat', 'haid']) expect(id in KESALAHAN_BY_ID).toBe(true)
  })
  test('materi yang belum ditinjau selalu berlabel; DITINJAU tanpa nama peninjau tidak diakui', () => {
    for (const r of [...KESALAHAN, ...PANDUAN, HAID, KEDUDUKAN_UMRAH, ...DUA_LIST]) if (!reviewed(r)) expect(reviewText(r)).toBe(REVIEW_LABEL.BELUM_DITINJAU)
    expect(reviewed({ review: 'DITINJAU' })).toBe(false)
    expect(reviewText({ review: 'DITINJAU', reviewer: 'Ustadz Contoh' })).toContain('Ustadz Contoh')
    for (const id of Object.keys(DUA_DITINJAU)) expect(id in DUAS).toBe(true)
  })
  test('tiap doa menyimpan Arab, latin, arti, sumber dan status', () => {
    for (const d of DUA_LIST) { expect(ARAB.test(d.arabic)).toBe(true); for (const t of [d.latin, d.meaning, d.source, d.review]) expect(t).toBeTruthy() }
  })
  test('panduan pria dan wanita memuat ihram dan tahallul; bagian haid melarang tawaf dan tetap berihram di miqat', () => {
    for (const p of PANDUAN) { expect(p.pria).toBeTruthy(); expect(p.wanita).toBeTruthy(); expect(p.pria).not.toBe(p.wanita); expect(p.sumber).toMatch(/HR\. /) }
    expect(PANDUAN.map((p) => p.id)).toEqual(expect.arrayContaining(['pakaian', 'ramal', 'hijau', 'tahallul']))
    expect(HAID.tidak[0]).toContain('Tawaf'); expect(HAID.alur[0].lakukan).toContain('berniat ihram di miqat')
    expect(HAID_CASE.pilihan.filter((p) => p.benar).map((p) => p.id)).toEqual(['tunggu'])
  })
})

describe('mode belajar dan latihan', () => {
  test('petunjuk hilang hanya di Mode Latihan pada misi yang mengenalnya, dan muncul sementara saat diminta', () => {
    const b = newRun(), l = newRun({ learn: 'latihan' })
    expect(guided(b, 'umrah', false)).toBe(true); expect(guided(l, 'umrah', false)).toBe(false)
    expect(guided(l, 'umrah', true)).toBe(true); expect(guided(l, 'free', false)).toBe(true)
    // di miqat hanya langkah bersiap dan berniat yang tanpa petunjuk; jalan ke bus tetap ditunjukkan
    expect(guided(l, 'miqat', false, 'mqniat')).toBe(false); expect(guided(l, 'miqat', false, 'mqhalte')).toBe(true); expect(guided(b, 'miqat', false, 'mqniat')).toBe(true)
  })
  test('kesalahan dicatat; layar penjelasan arah hanya dibuka sekali, sedangkan putaran kurang selalu', () => {
    let r = addMistake(newRun(), 'arah'); expect(r.show).toBe(true)
    r = addMistake(r.run, 'arah'); expect(r.show).toBe(false); expect(r.run.mistakes.arah).toBe(2)
    r = addMistake(r.run, 'kurangTawaf'); r = addMistake(r.run, 'kurangTawaf'); expect(r.show).toBe(true)
    r = addMistake(r.run, 'kurangTawaf')
    expect(addMistake(r.run, 'tidakAda')).toEqual({ run: r.run, show: false })
    expect(mistakeRows(r.run).map((m) => [m.id, m.n])).toEqual([['kurangTawaf', 3], ['arah', 2]])
  })
  test('pernyataan selesai di Latihan hanya diterima bila hitungannya lengkap', () => {
    expect(claimTawaf({ ...newTawaf(), laps: 6 })).toBe('kurangTawaf'); expect(claimTawaf({ ...newTawaf(), laps: 7 })).toBe('selesai')
    expect(claimSai({ ...newSai(), trips: 6 })).toBe('kurangSai'); expect(claimSai({ ...newSai(), trips: 7 })).toBe('selesai')
    expect(claimStart(0.05)).toBe('mulai'); expect(claimStart(-0.05)).toBe('mulai'); expect(claimStart(1)).toBe('mulaiTawaf')
  })
  test('sesudah tawaf hanya satu jawaban yang tepat, dan tiap jawaban keliru punya penjelasan', () => {
    expect(NEXT_AFTER_TAWAF.filter((n) => !n.salah).map((n) => n.id)).toEqual(['maqam'])
    for (const n of NEXT_AFTER_TAWAF) if (n.salah) expect(n.salah in KESALAHAN_BY_ID).toBe(true)
  })
  test('catatan permainan yang rusak kembali ke nilai aman', () => {
    expect(safeRun(undefined)).toEqual(newRun())
    expect(safeRun({ learn: 'x', mistakes: { arah: 2, palsu: 3, hijir: 'a' }, hints: -1, flow: true })).toEqual(newRun({ flow: true, mistakes: { arah: 2 } }))
  })
})

describe('kembali ke titik terakhir', () => {
  test('putaran dan lintasan yang sudah lengkap tidak hilang', () => {
    const t = rewindTawaf({ ...newTawaf(), laps: 4, lapAngle: 3, checkpoint: 1, cutAt: 1, wrongWay: 2 })
    expect(t).toMatchObject({ laps: 4, lapAngle: 0, checkpoint: 0, cutAt: null, wrongWay: 0, lastAngle: null })
    const s = rewindSai({ ...newSai(), trips: 3, heading: 'safa', mid: true, lastT: 0.4 })
    expect(s).toMatchObject({ trips: 3, heading: 'safa', mid: false, lastT: null })
    expect(checkpointOf('sai', s)).toBe('marwah'); expect(checkpointOf('sai', newSai())).toBe('safa')
  })
  test('tiap tahap umrah punya titik kembali', () => {
    for (const p of ['toStart', 'tawaf', 'maqam', 'zamzam', 'toSafa', 'sai']) expect(checkpointOf(p, newSai())).toBeTruthy()
    expect(checkpointOf('done', newSai())).toBeNull()
  })
})
