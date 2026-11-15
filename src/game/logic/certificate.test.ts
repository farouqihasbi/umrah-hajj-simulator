import { describe, expect, test } from 'bun:test'
import { cleanName, earned, longDate, newCertificate } from './certificate'

const full = { tawaf: { laps: 7, done: true }, sai: { trips: 7, done: true } }

describe('sertifikat manasik', () => {
  test('hanya diberikan bila seluruh rangkaian umrah selesai', () => {
    expect(earned('umrah', full.tawaf, full.sai)).toBe(true)
    expect(earned('umrah', { laps: 6, done: false }, full.sai)).toBe(false)
    expect(earned('umrah', full.tawaf, { trips: 5, done: false })).toBe(false)
  })
  test("latihan sa'i saja dan mode jelajah tidak mendapat sertifikat", () => {
    expect(earned('sai', full.tawaf, full.sai)).toBe(false)
    expect(earned('free', full.tawaf, full.sai)).toBe(false)
  })
  test('nomor dan tanggal dibentuk dari waktu selesai', () => {
    const c = newCertificate(new Date(2026, 10, 14), () => 0, 'Ahmad')
    expect(c).toEqual({ name: 'Ahmad', date: '2026-11-14', no: 'MNS-20261114-AAAAA' })
    expect(longDate(c.date)).toBe('14 November 2026')
  })
  test('nama dirapikan dan dibatasi panjangnya', () => {
    expect(cleanName('  Siti   Aminah ')).toBe('Siti Aminah')
    expect(cleanName('x'.repeat(80)).length).toBe(48)
  })
})
