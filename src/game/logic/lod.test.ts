import { expect, test } from 'bun:test'
import { KAABA_BAND, KAABA_NEAR, detailOn } from './lod'
import { MATAF } from '../config/world'

test('tingkat detail: dekat memakai model detail, jauh tidak, dan tidak berganti-ganti di batas', () => {
  expect(detailOn(20, false, 110, 12)).toBe(true)
  expect(detailOn(200, true, 110, 12)).toBe(false)
  // di antara batas masuk dan batas keluar, keadaan sebelumnya dipertahankan
  expect(detailOn(115, true, 110, 12)).toBe(true)
  expect(detailOn(115, false, 110, 12)).toBe(false)
  let on = false, flips = 0
  for (let i = 0; i < 200; i++) { const next = detailOn(110 + Math.sin(i) * 5, on, 110, 12); if (next !== on) flips++; on = next }
  expect(flips).toBeLessThanOrEqual(1)
})

test('Ka\'bah balok tampil di seluruh pelataran tawaf (kamera orang ketiga 11 m di belakang pemain)', () => {
  expect(KAABA_NEAR).toBeGreaterThan(MATAF.outer + 11)
  expect(KAABA_BAND).toBeGreaterThan(5)
})
