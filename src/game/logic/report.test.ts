import { describe, expect, test } from 'bun:test'
import { LAPOR_WA } from '../config/lapor'
import { MAX_NOTE, browserFamily, buildReport, cleanNote, type ReportFacts } from './report'

const F: ReportFacts = { version: 'abc1234', place: 'umrah, tahap tawaf', quality: 'Sedang', auto: true, fps: 28, minFps: 22, screen: '360×780', browser: 'Chrome di Android', offline: true }
describe('laporan masalah', () => {
  test('nomor WhatsApp penerima kosong atau berformat wa.me (62…, angka saja)', () => expect(LAPOR_WA).toMatch(/^(62\d{8,13})?$/))
  test('memuat jenis, cerita, bagian, kelancaran, perangkat, dan versi', () => {
    const t = buildReport('macet', 'Putaran ketiga tidak bertambah', F)
    for (const s of ['macet', 'Putaran ketiga tidak bertambah', 'tahap tawaf', '28 FPS (terendah 22)', 'otomatis', '360×780', 'tanpa internet', 'abc1234']) expect(t).toContain(s)
    expect(t.split('\n')).toHaveLength(7)
  })
  test('cerita kosong tidak menambah baris; FPS yang belum diukur ditulis jujur', () => {
    const t = buildReport('lain', '  ', { ...F, fps: null, minFps: null })
    expect(t).not.toContain('Cerita'); expect(t).toContain('belum terukur')
  })
  test('nomor HP, paspor, KTP, surel, dan tautan disamarkan', () => {
    for (const x of ['0812-3456-7890', '+62 812 3456 7890', '(021) 8899 7766', 'C1234567', 'AB 1234567', '3275010101900001', 'ibu.siti@contoh.id', 'https://contoh.id/x?y=1'])
      { const c = cleanNote(`hubungi ${x} ya`); expect(c).not.toContain(x); expect(c).toContain('disembunyikan') }
  })
  test('angka biasa dalam cerita tidak diubah', () => { for (const x of ['putaran 3 dari 7', 'sudah 15 menit, lantai 2', 'QS. Al-Baqarah: 201', 'HR. Muslim no. 1218']) expect(cleanNote(x)).toBe(x) })
  test('emoji di batas potongan tidak terbelah, jadi tautan WhatsApp tetap bisa disusun', () => {
    for (let n = 440; n < 500; n++) expect(() => encodeURIComponent(cleanNote(`081234567890 ${'a'.repeat(n)} 🕋🕋🕋🕋🕋🕋🕋🕋🕋🕋🕋🕋🕋`))).not.toThrow()
  })
  test('cerita dibatasi panjangnya', () => expect(cleanNote('a '.repeat(900)).length).toBeLessThanOrEqual(MAX_NOTE))
  test('peramban hanya disebut jenisnya, tanpa model perangkat', () => {
    const b = browserFamily('Mozilla/5.0 (Linux; Android 14; SM-A546E Build/UP1A) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0 Mobile Safari/537.36')
    expect(b).toBe('Samsung Internet di Android')
    expect(browserFamily('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Version/17.5 Mobile Safari/604.1')).toBe('Safari di iPhone/iPad')
  })
})
