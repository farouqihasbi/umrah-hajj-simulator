import { describe, expect, test } from 'bun:test'
import { newSai, saiProgress, stepSai, type SaiState } from './sai'

const cfg = { x0: 100, x1: 120, safaZ: 70, marwahZ: -170, greenZ0: 24, greenZ1: -10 }
/** jalan lurus sepanjang lintasan dari z0 ke z1 */
function walk(s: SaiState, z0: number, z1: number, x = 110, step = 1.5): SaiState {
  const n = Math.ceil(Math.abs(z1 - z0) / step)
  for (let i = 0; i <= n; i++) s = stepSai(s, x, z0 + ((z1 - z0) * i) / n, 0.016, cfg).state
  return s
}
const SAFA = 68, MARWAH = -168

describe("sa'i", () => {
  test('lintasan yang sebagian ditempuh di luar Mas\'a tidak dihitung', () => {
    const z = (t: number) => cfg.safaZ - t * (cfg.safaZ - cfg.marwahZ)
    let s = walk(newSai(), SAFA, z(0.52))
    s = stepSai(s, 200, z(0.7), 0.016, cfg).state
    s = walk(s, z(0.9), MARWAH)
    expect(s.trips).toBe(0)
    // kembali melewati titik tengah lalu berjalan lagi ke Marwah: dihitung
    s = walk(walk(s, MARWAH, z(0.45)), z(0.45), MARWAH)
    expect(s.trips).toBe(1)
  })
  test('tujuh lintasan berakhir di Marwah', () => {
    let s = newSai()
    for (let i = 0; i < 7; i++) {
      expect(s.done).toBe(false)
      s = i % 2 === 0 ? walk(s, SAFA, MARWAH) : walk(s, MARWAH, SAFA)
      expect(s.trips).toBe(i + 1)
    }
    expect(s.done).toBe(true)
    expect(s.heading).toBe('marwah') // lintasan terakhir menuju Marwah
    expect(saiProgress(s)).toBe(1)
  })

  test('bolak-balik di ujung yang sama tidak menambah hitungan', () => {
    let s = walk(newSai(), SAFA, MARWAH)
    expect(s.trips).toBe(1)
    for (let i = 0; i < 50; i++) { s = walk(s, MARWAH, MARWAH + 30); s = walk(s, MARWAH + 30, MARWAH) }
    expect(s.trips).toBe(1)
  })

  test('berbalik sebelum titik tengah lalu kembali ke Safa tidak dihitung', () => {
    let s = walk(newSai(), SAFA, -20)
    s = walk(s, -20, SAFA)
    expect(s.trips).toBe(0)
    expect(s.wrongWay).toBeGreaterThan(0.5)
  })

  test('melewati tengah, mundur melewati tengah, lalu maju lagi tetap dihitung satu', () => {
    let s = walk(newSai(), SAFA, -80)
    s = walk(s, -80, 0)
    expect(s.mid).toBe(false)
    s = walk(s, 0, MARWAH)
    expect(s.trips).toBe(1)
  })

  test('teleport dari Safa ke Marwah tidak dihitung', () => {
    let s = stepSai(newSai(), 110, SAFA, 0.016, cfg).state
    s = stepSai(s, 110, MARWAH, 0.016, cfg).state
    s = stepSai(s, 110, MARWAH - 1, 0.016, cfg).state
    expect(s.trips).toBe(0)
  })

  test('berjalan di luar lintasan tidak dihitung', () => {
    let s = stepSai(newSai(), 110, SAFA, 0.016, cfg).state
    s = walk(s, SAFA, MARWAH, 130) // di timur dinding Mas'a
    expect(s.trips).toBe(0)
    const out = stepSai(s, 130, 0, 0.016, cfg)
    expect(out.event).toBe('outside')
  })

  test('keluar di tengah jalan lalu masuk lagi menjaga jumlah lintasan', () => {
    let s = walk(newSai(), SAFA, MARWAH)
    s = walk(s, MARWAH, -60)
    s = stepSai(s, 90, -60, 0.016, cfg).state
    expect(s.trips).toBe(1)
    s = walk(s, -60, SAFA)
    expect(s.trips).toBe(2)
  })

  test('berjalan sampai ujung bukit setelah lintasan sah tidak dianggap berbalik arah; berbalik di tengah tetap dianggap', () => {
    let s = walk(newSai(), SAFA, cfg.marwahZ + 5, 110, 0.1)
    expect(s.trips).toBe(1)
    s = walk(s, cfg.marwahZ + 5, cfg.marwahZ, 110, 0.02); expect(s.wrongWay).toBe(0)
    s = walk(s, cfg.marwahZ, -100, 110, 0.1); expect(s.wrongWay).toBe(0)
    s = walk(s, -100, -120, 110, 0.1); expect(s.wrongWay).toBeGreaterThan(1.5)
  })
})
