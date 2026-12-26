import { expect, test } from 'bun:test'
import { antara, campur, langitHaram, langitMadinah } from '../config/langit'
import { TIMES, TIME_INFO, haramAtmos } from '../config/timeOfDay'
import { useGame } from '../state/store'
import { jamSaudi, matahari, teksJam, waktuMatahari } from './matahari'
import { ikutJamSaudi, jamUji, suasanaSaudi } from './suasana'

/** saat pada jam Saudi (UTC+3), tidak bergantung pada zona waktu komputer yang menguji */
const saudi = (th: number, bl: number, tg: number, j: number, m = 0) => new Date(Date.UTC(th, bl - 1, tg, j - 3, m))

test("matahari tepat di atas Ka'bah pada 28 Mei 12.18 dan 16 Juli 12.27 (rashdul kiblat)", () => {
  expect(matahari(saudi(2026, 5, 28, 12, 18)).tinggi).toBeGreaterThan(89.6); expect(matahari(saudi(2026, 7, 16, 12, 27)).tinggi).toBeGreaterThan(89.6)
  expect(waktuMatahari(saudi(2026, 5, 28, 9)).zawal).toBeCloseTo(12.3, 1)
})
test('matahari terbit di timur, condong ke selatan di musim dingin, terbenam di barat; malam di bawah ufuk', () => {
  const w = waktuMatahari(saudi(2026, 12, 26, 12)), di = (j: number) => matahari(new Date(saudi(2026, 12, 26, 0).getTime() + j * 3600000))
  expect(Math.abs(di(w.terbit).tinggi + 0.83)).toBeLessThan(0.1); expect(di(w.terbit).arah[0]).toBeGreaterThan(0.85); expect(di(w.terbenam).arah[0]).toBeLessThan(-0.85)
  expect(di(w.zawal).tinggi).toBeCloseTo(45.2, 0); expect(di(w.zawal).arah[2]).toBeGreaterThan(0.6); expect(di(0).tinggi).toBeLessThan(-60)
  // siang bulan Desember di Makkah sekitar 10 jam 50 menit
  expect(w.terbenam - w.terbit).toBeGreaterThan(10.6); expect(w.terbenam - w.terbit).toBeLessThan(11)
  expect(w.fajar).toBeLessThan(w.terbit); expect(w.asar).toBeGreaterThan(w.zawal + 2.5); expect(w.asar).toBeLessThan(w.terbenam - 1.5)
})
test('suasana mengikuti jam Arab Saudi, bukan jam perangkat: 10.00 WIB masih pukul 06.00 di sana', () => {
  expect(teksJam(new Date('2026-12-26T10:00:00+07:00'))).toBe('06.00'); expect(suasanaSaudi(new Date('2026-12-26T10:00:00+07:00'))).toBe('subuh')
  for (const [j, m, t] of [[0, 30, 'malam'], [4, 0, 'malam'], [6, 0, 'subuh'], [8, 0, 'pagi'], [13, 0, 'siang'], [16, 0, 'sore'], [18, 0, 'magrib'], [20, 0, 'isya'], [23, 0, 'malam']] as const) expect(suasanaSaudi(saudi(2026, 12, 26, j, m)), `${j}`).toBe(t)
  // batasnya bergeser menurut musim: pukul 18.30 sudah magrib di Desember, masih terang di Juni
  expect(suasanaSaudi(saudi(2026, 12, 26, 18, 30))).toBe('magrib'); expect(suasanaSaudi(saudi(2026, 6, 21, 18, 30))).toBe('sore')
  for (const bl of [1, 4, 7, 10]) expect(new Set(Array.from({ length: 96 }, (_, i) => suasanaSaudi(saudi(2026, bl, 15, 0, i * 15))))).toEqual(new Set(TIMES))
})
test('siang dan malam berganti perlahan: tidak ada lompatan terang di antara dua pembaruan, sepanjang hari dan sepanjang tahun', () => {
  for (const bl of [1, 6, 9]) {
    for (let m = 0; m < 1440; m += 2) {
      const a = langitHaram(saudi(2026, bl, 10, 0, m)), b = langitHaram(saudi(2026, bl, 10, 0, m + 2)), f = antara(saudi(2026, bl, 10, 0, m))[2]
      expect(f).toBeGreaterThanOrEqual(0); expect(f).toBeLessThanOrEqual(1); expect(a.bg).toMatch(/^#[0-9a-f]{6}$/)
      expect(Math.abs(a.sun.power - b.sun.power), `${bl} menit ${m}`).toBeLessThan(0.12); expect(Math.abs(a.hemi[2] - b.hemi[2])).toBeLessThan(0.08)
    }
  }
  const siang = langitHaram(saudi(2026, 12, 26, 12)), malam = langitHaram(saudi(2026, 12, 26, 1))
  expect(siang.sun.shadow).toBe(true); expect(siang.sky![1]).toBeGreaterThan(0); expect(malam.sky).toBeNull(); expect(malam.sun.shadow).toBe(false); expect(malam.sun.power).toBeCloseTo(TIME_INFO.malam.power, 6)
  expect(langitMadinah(saudi(2026, 12, 26, 1)).sky).toBe(false); expect(langitMadinah(saudi(2026, 12, 26, 10)).dir[0]).toBeGreaterThan(0)
  expect(campur(haramAtmos('pagi'), haramAtmos('sore'), 0).bg).toBe(TIME_INFO.pagi.bg); expect(campur('#000000', '#ffffff', 0.5)).toBe('#808080')
})
test('alat uji ?jam=17.45 memakai hari ini pada jam Saudi itu; teks lain diabaikan', () => {
  const kini = new Date(); expect(teksJam(jamUji('17.45', kini)!)).toBe('17.45'); expect(jamSaudi(jamUji('05:30', kini)!)).toBeCloseTo(5.5, 5)
  expect(jamUji(null, kini)).toBeNull(); expect(jamUji('siang', kini)).toBeNull()
})
test('latihan haji dan cerita hari pertama tetap pada waktunya sendiri', () => {
  expect(ikutJamSaudi('haji')).toBe(false); expect(ikutJamSaudi('hari1')).toBe(false)
  for (const m of ['umrah', 'nabawi', 'quba', 'jelajah'] as const) expect(ikutJamSaudi(m), m).toBe(true)
})
test('istirahat memilih waktu sendiri; permainan baru kembali mengikuti jam Arab Saudi', () => {
  const g = useGame.getState
  g().newGame('nabawi'); expect(g().todAuto).toBe(true)
  const t = g().tod; g().rest(); expect(g().todAuto).toBe(false); expect(g().tod).toBe(TIMES[(TIMES.indexOf(t) + 1) % TIMES.length])
  g().newGame('nabawi'); expect(g().todAuto).toBe(true)
})
