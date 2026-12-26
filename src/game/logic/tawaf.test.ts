import { describe, expect, test } from 'bun:test'
import { newTawaf, stepTawaf, tawafProgress, type TawafState } from './tawaf'

const cfg = { startAngle: 0, inner: 8.5, outer: 46 }
/** jalan sepanjang busur dari sudut a0 ke a1 (radian, + = berlawanan jarum jam) pada radius r */
function walk(s: TawafState, a0: number, a1: number, r = 20, step = 0.02): TawafState {
  const n = Math.ceil(Math.abs(a1 - a0) / step)
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n
    s = stepTawaf(s, Math.cos(a) * r, -Math.sin(a) * r, 0.016, cfg).state
  }
  return s
}
const TAU = Math.PI * 2

describe('tawaf', () => {
  test('tujuh putaran berlawanan arah jarum jam selesai tepat di putaran ke-7', () => {
    let s = newTawaf()
    s = walk(s, 0, TAU * 6.9)
    expect(s.laps).toBe(6)
    expect(s.done).toBe(false)
    s = walk(s, TAU * 6.9, TAU * 7.01)
    expect(s.laps).toBe(7)
    expect(s.done).toBe(true)
    expect(tawafProgress(s)).toBe(1)
  })

  test('bolak-balik di garis awal tidak menambah hitungan', () => {
    let s = newTawaf()
    for (let i = 0; i < 200; i++) {
      s = walk(s, -0.3, 0.3)
      s = walk(s, 0.3, -0.3)
    }
    expect(s.laps).toBe(0)
    expect(s.lapAngle).toBeLessThan(0.7)
  })

  test('searah jarum jam tidak dihitung dan terdeteksi salah arah', () => {
    let s = newTawaf()
    s = walk(s, 0, -TAU * 3)
    expect(s.laps).toBe(0)
    expect(s.wrongWay).toBeGreaterThan(1.2)
  })

  test('mundur lalu maju tidak memberi kemajuan gratis', () => {
    let s = newTawaf()
    s = walk(s, 0, -TAU * 4) // mundur 4 putaran, utang dibatasi 1 putaran
    s = walk(s, -TAU * 4, -TAU * 4 + TAU) // maju 1 putaran: baru melunasi utang
    expect(s.laps).toBe(0)
    s = walk(s, -TAU * 3, -TAU * 2) // 1 putaran penuh lagi
    expect(s.laps).toBe(1)
  })

  test('setengah putaran maju, mundur, lalu maju lagi hanya dihitung satu', () => {
    let s = newTawaf()
    s = walk(s, 0, Math.PI)
    s = walk(s, Math.PI, 0.2)
    s = walk(s, 0.2, TAU + 0.05)
    expect(s.laps).toBe(1)
  })

  test('teleport melewati checkpoint tidak dihitung', () => {
    let s = newTawaf()
    s = stepTawaf(s, 20, 0, 0.016, cfg).state
    for (let k = 0; k < 40; k++) {
      const a = k * 1.5 // lompat 1,5 radian per langkah
      s = stepTawaf(s, Math.cos(a) * 20, -Math.sin(a) * 20, 0.016, cfg).state
    }
    expect(s.laps).toBe(0)
  })

  test('keluar dari pelataran menjeda hitungan tanpa menghapus kemajuan', () => {
    let s = newTawaf()
    s = walk(s, 0, TAU * 2.5)
    const out = stepTawaf(s, 80, 0, 0.016, cfg)
    expect(out.event).toBe('outside')
    expect(out.state.laps).toBe(2)
    s = walk(out.state, TAU * 2.5, TAU * 3.1)
    expect(s.laps).toBe(3)
  })

  test('sesudah dilanjutkan atau masuk pelataran lagi, putaran tetap selesai di garis Hajar Aswad', () => {
    // posisi tersimpan bisa tertinggal dari hitungan (0,3 rad), dan pemain bisa masuk lagi lebih maju atau mundur dari tempat ia keluar
    for (const back of [1 - 0.3, 1, 2, 0.2]) {
      let s = walk(newTawaf(), 0, 1), a = back
      s = { ...s, lastAngle: null }
      for (; s.laps < 1 && a < TAU * 1.5; a += 0.01) s = stepTawaf(s, Math.cos(a) * 20, -Math.sin(a) * 20, 0.016, cfg).state
      expect(s.laps).toBe(1); expect(Math.abs(a - TAU)).toBeLessThan(0.03)
    }
  })
})
