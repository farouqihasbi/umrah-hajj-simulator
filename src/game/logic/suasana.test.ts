import { expect, test } from 'bun:test'
import { TIMES } from '../config/timeOfDay'
import { useGame } from '../state/store'
import { ikutJamPemain, suasanaPada, suasanaSetempat } from './suasana'

test('suasana mengikuti jam setempat sepanjang hari, termasuk lewat tengah malam', () => {
  for (const [jam, t] of [[0, 'malam'], [3.99, 'malam'], [4, 'subuh'], [6, 'pagi'], [12, 'siang'], [15, 'sore'], [17.5, 'magrib'], [19, 'isya'], [22, 'malam'], [23.99, 'malam']] as const) expect(suasanaPada(jam), `${jam}`).toBe(t)
  expect(new Set(Array.from({ length: 96 }, (_, i) => suasanaPada(i / 4)))).toEqual(new Set(TIMES))
  expect(suasanaSetempat(new Date(2026, 11, 26, 17, 45))).toBe('magrib')
})
test('latihan haji dan cerita hari pertama tetap pada waktunya sendiri', () => {
  expect(ikutJamPemain('haji')).toBe(false); expect(ikutJamPemain('hari1')).toBe(false)
  for (const m of ['umrah', 'nabawi', 'quba', 'jelajah'] as const) expect(ikutJamPemain(m), m).toBe(true)
})
test('istirahat memilih waktu sendiri; permainan baru kembali mengikuti jam pemain', () => {
  const g = useGame.getState
  g().newGame('nabawi'); expect(g().todAuto).toBe(true)
  const t = g().tod; g().rest(); expect(g().todAuto).toBe(false); expect(g().tod).toBe(TIMES[(TIMES.indexOf(t) + 1) % TIMES.length])
  g().newGame('nabawi'); expect(g().todAuto).toBe(true)
})
