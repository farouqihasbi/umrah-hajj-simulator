import { expect, test } from 'bun:test'
import { CAM_MARGIN, CAM_MIN, clipDistance } from './camera'

test('kamera: garis bebas memakai jarak yang diinginkan; terhalang berhenti di depan penghalang', () => {
  expect(clipDistance(11, null)).toBe(11)
  expect(clipDistance(11, 20)).toBe(11)
  expect(clipDistance(11, 6)).toBeCloseTo(6 - CAM_MARGIN)
  // selalu di depan penghalang selama penghalangnya tidak menempel pemain
  for (const hit of [2, 3.5, 7, 10.9]) expect(clipDistance(11, hit)).toBeLessThan(hit)
})

test('kamera: tidak pernah lebih jauh dari yang diinginkan dan tidak lebih dekat dari batas bawah', () => {
  expect(clipDistance(11, 0.2)).toBe(CAM_MIN)
  expect(clipDistance(0.8, 0.2)).toBe(0.8)
  for (let w = 1; w < 15; w += 0.7) for (let h = 0; h < 16; h += 0.9) {
    const d = clipDistance(w, h)
    expect(d).toBeLessThanOrEqual(w)
    expect(d).toBeGreaterThanOrEqual(Math.min(w, CAM_MIN))
  }
})
