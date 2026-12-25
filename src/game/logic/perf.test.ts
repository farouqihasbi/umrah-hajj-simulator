import { describe, expect, test } from 'bun:test'
import { SLOW_WINDOWS, WARMUP, WINDOW, lowerQuality, newMeter, tick, type Meter } from './perf'

/** jalankan `sec` detik pada `fps`; mengembalikan berapa kali diminta turun */
const run = (m: Meter, fps: number, sec: number) => { let n = 0; for (let i = 0; i < Math.round(fps * sec); i++) if (tick(m, 1 / fps)) n++; return n }
describe('kualitas turun otomatis', () => {
  test('60 dan 31 FPS tidak menurunkan kualitas', () => { expect(run(newMeter(), 60, 60)).toBe(0); expect(run(newMeter(), 31, 60)).toBe(0) })
  test('20 FPS menurunkan setelah dua pengukuran lambat berturut-turut, tidak lebih cepat', () => {
    const m = newMeter()
    expect(run(m, 20, WARMUP + WINDOW * SLOW_WINDOWS - 1)).toBe(0)
    expect(run(m, 20, 2)).toBe(1)
    expect(m.fps).toBe(20)
  })
  test('tersendat saat pemuatan dan sekali saja tidak dihitung', () => {
    const m = newMeter()
    run(m, 5, WARMUP - 1); run(m, 60, 2)
    expect(run(m, 20, WINDOW) + run(m, 60, 30)).toBe(0)
  })
  test('layar yang dikunci tidak dianggap lambat', () => {
    const m = newMeter(); run(m, 60, WARMUP + 1)
    for (let i = 0; i < 20; i++) { expect(tick(m, 40)).toBe(false); run(m, 60, 1) }
  })
  test('dibatasi 30 FPS: 29 bukan lambat, 24 lambat', () => {
    const go = (fps: number) => { const m = newMeter(); let n = 0; for (let i = 0; i < fps * 60; i++) if (tick(m, 1 / fps, true)) n++; return n }
    expect(go(29)).toBe(0); expect(go(24)).toBeGreaterThan(0)
  })
  test('turun setingkat demi setingkat dan berhenti di sangat ringan', () => { expect(lowerQuality('high')).toBe('medium'); expect(lowerQuality('medium')).toBe('low'); expect(lowerQuality('low')).toBe('lite'); expect(lowerQuality('lite')).toBeNull() })
})
