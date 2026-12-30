import { expect, test } from 'bun:test'
import { perluSegar, SEGAR_TIAP } from './tabrakan'

test('peta sinar tabrakan disusun ulang hanya bila perlu', () => {
  expect(perluSegar(8000, 8000, 0.016)).toBe(false)
  expect(perluSegar(8001, 8000, 0.016)).toBe(true)
  expect(perluSegar(7999, 8000, 0)).toBe(true)
  expect(perluSegar(8000, 8000, SEGAR_TIAP)).toBe(true)
  // benda bergerak paling lama tertinggal seperempat detik
  expect(SEGAR_TIAP).toBeLessThanOrEqual(0.25)
})
