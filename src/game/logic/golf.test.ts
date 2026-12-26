import { expect, test } from 'bun:test'
import { CART, cartStep } from './golf'

const LEN = 100, run = (s: number[], sec: number, person: number | null) => { for (let t = 0; t < sec; t += 0.05) s = cartStep(s, 0.05, LEN, person); return s }

test('kereta golf maju dengan kecepatan tetap dan kembali ke awal setelah satu putaran', () => {
  expect(run([0], 10, null)[0]).toBeCloseTo(CART.v * 10, 0); expect(run([0], LEN / CART.v, null)[0] % LEN).toBeLessThan(0.3)
})
test('berhenti sebelum orang di lajur, juga melewati titik awal lajur; jalan lagi setelah orangnya pergi', () => {
  const s = run([90], 60, 5)[0]; expect(s).toBeGreaterThan(96.8); expect(s).toBeLessThanOrEqual(97.2)
  expect(run([s], 5, null)[0]).toBeCloseTo((s + CART.v * 5) % LEN, 0)
  // orang di belakang kereta tidak menahannya
  expect(run([20], 5, 18)[0]).toBeCloseTo(20 + CART.v * 5, 0)
})
test('antre di belakang kereta yang berhenti, tanpa bertabrakan', () => {
  const [a, b] = run([20, 60], 60, 70); expect(b).toBeLessThanOrEqual(70 - CART.headway + 0.2); expect(b - a).toBeGreaterThanOrEqual(CART.headway - 0.2)
})
