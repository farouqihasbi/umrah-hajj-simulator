import { expect, test } from 'bun:test'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { ADZAN, LAFAZ, SUARA_ADZAN, lafazUntuk } from '../data/adzan'
import { DUAS } from '../data/duas'
import { SALAT, adzanBerikut, adzanSaat, bulanHijriah, kotaAdzan, kunciAdzan, waktuAdzan } from './adzan'
import { migrateSave } from './journey'

const saudi = (th: number, bl: number, tg: number, j: number, m = 0, d = 0) => new Date(Date.UTC(th, bl - 1, tg, j - 3, m, d))
const KOTA = ['makkah', 'madinah'] as const

test('lima adzan berurutan sepanjang tahun, di Makkah dan Madinah', () => {
  for (const k of KOTA) for (let h = 0; h < 366; h++) { const w = waktuAdzan(saudi(2026, 1, 1 + h, 12), k), l = SALAT.map((s) => w[s]); for (let i = 1; i < 5; i++) expect(l[i]).toBeGreaterThan(l[i - 1] + 1); expect(l[0]).toBeGreaterThan(3.5); expect(l[4]).toBeLessThan(22) }
})
test('letak kota berpengaruh: Zuhur di Madinah sekitar satu menit lebih lambat, siang musim panasnya lebih panjang', () => {
  const m = waktuAdzan(saudi(2026, 6, 21, 12), 'makkah'), d = waktuAdzan(saudi(2026, 6, 21, 12), 'madinah')
  expect((d.zuhur - m.zuhur) * 60).toBeGreaterThanOrEqual(0); expect((d.zuhur - m.zuhur) * 60).toBeLessThan(2.1); expect(d.magrib).toBeGreaterThan(m.magrib); expect(d.subuh).toBeLessThan(m.subuh)
})
test('Isya 90 menit setelah Magrib, dan 120 menit di bulan Ramadan (1 Ramadan 1447 = 18 Februari 2026)', () => {
  expect([bulanHijriah(saudi(2026, 2, 17, 12)), bulanHijriah(saudi(2026, 2, 18, 12)), bulanHijriah(saudi(2026, 3, 25, 12))]).toEqual([8, 9, 10])
  const beda = (d: Date) => { const w = waktuAdzan(d, 'makkah'); return Math.round((w.isya - w.magrib) * 60) }
  expect(beda(saudi(2026, 3, 1, 12))).toBe(120); expect(beda(saudi(2026, 6, 1, 12))).toBe(90)
})
test('adzan dimulai tepat saat waktunya masuk dan tidak dimulai lagi setelah tiga menit', () => {
  for (const k of KOTA) for (const s of SALAT) {
    const w = waktuAdzan(saudi(2026, 12, 29, 12), k)[s], di = (menit: number) => new Date(saudi(2026, 12, 29, 0).getTime() + (Math.round(w * 60) + menit) * 60000)
    expect(adzanSaat(di(-0.2), k)).toBeNull(); expect(adzanSaat(di(0), k), `${k} ${s}`).toBe(s); expect(adzanSaat(di(2.9), k)).toBe(s); expect(adzanSaat(di(3.1), k)).toBeNull()
  }
})
test('adzan berikutnya melewati tengah malam, dan satu adzan hanya bertanda satu kali sehari menurut tanggal Saudi', () => {
  expect(adzanBerikut(saudi(2026, 12, 29, 23), 'makkah').salat).toBe('subuh'); expect(adzanBerikut(saudi(2026, 12, 29, 13), 'makkah').salat).toBe('asar'); expect(adzanBerikut(saudi(2026, 12, 29, 1), 'makkah').salat).toBe('subuh')
  expect(kunciAdzan(saudi(2026, 12, 29, 1), 'makkah', 'subuh')).toBe('2026-12-29-makkah-subuh'); expect(kunciAdzan(saudi(2026, 12, 30, 1), 'makkah', 'subuh')).not.toBe(kunciAdzan(saudi(2026, 12, 29, 23), 'makkah', 'subuh'))
})
test('terdengar di Masjidil Haram dan kota Madinah; tidak di dalam gedung, dan tidak di latihan yang memakai waktu cerita', () => {
  expect(kotaAdzan('umrah', 'city', false)).toBe('makkah'); expect(kotaAdzan('interior', 'makkah', true)).toBe('makkah'); expect(kotaAdzan('nabawi', 'city', true)).toBe('madinah')
  expect(kotaAdzan('nabawi', 'kamar', true)).toBeNull(); expect(kotaAdzan('haji', 'makkah', true)).toBeNull(); expect(kotaAdzan('hari1', 'city', true)).toBeNull()
})
test('lafaz lengkap: 15 kalimat, Subuh 17; semuanya bersumber dan berstatus belum ditinjau sampai pembimbing menjawab', () => {
  const n = (s: (typeof SALAT)[number]) => lafazUntuk(s).reduce((a, l) => a + l.kali, 0)
  expect(n('zuhur')).toBe(15); expect(n('subuh')).toBe(17); expect(lafazUntuk('subuh')[5].hanya).toBe('subuh')
  for (const l of LAFAZ) { expect(l.arab).toMatch(/[\u0600-\u06ff]/); expect(l.latin && l.arti).toBeTruthy() }
  expect(ADZAN.sumber).toContain('Abu Dawud'); expect(DUAS['sesudah-azan'].source).toContain('Bukhari')
  if (ADZAN.review === 'DITINJAU') expect(ADZAN.reviewer).toBeTruthy()
})
test('rekaman ada, kecil, lisensinya tercatat, dan tidak ikut muatan awal', () => {
  const lisensi = readFileSync(join(import.meta.dir, '../../../docs/LISENSI-ASET.md'), 'utf8')
  for (const f of new Set(Object.values(SUARA_ADZAN))) { const p = join(import.meta.dir, '../../../public', f); expect(existsSync(p), f).toBe(true); expect(statSync(p).size).toBeLessThan(2.5e6); expect(lisensi).toContain(f.split('/').at(-1)!) }
  expect(SUARA_ADZAN.subuh).not.toBe(SUARA_ADZAN.zuhur); expect(readFileSync(join(import.meta.dir, '../../../tools/pwa/build-sw.mjs'), 'utf8')).not.toContain('mp3')
})
test('volume adzan di simpanan lama diisi nilai aman', () => {
  expect(migrateSave({}, 4).azanVol).toBe(0.7); expect(migrateSave({ azanVol: 0 }, 4).azanVol).toBe(0); expect(migrateSave({ azanVol: 9 }, 4).azanVol).toBe(1); expect(migrateSave({ azanVol: 'x' }, 4).azanVol).toBe(0.7)
})
