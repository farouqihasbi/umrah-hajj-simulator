import { describe, expect, test } from 'bun:test'
import { AUTO_MIN_R, FAST_X, PACE, autoSpeed, autoTawafVelocity, ritualPace } from './auto'
import { newTawaf, relAngle, stepTawaf } from './tawaf'

describe('jalan otomatis dan lari kecil otomatis', () => {
  test('lari kecil hanya untuk laki-laki: tiga putaran pertama tawaf dan area lampu hijau sa\'i', () => {
    const base = { male: true, laps: 0, inGreen: false, autoJog: true }
    expect(ritualPace({ ...base, phase: 'tawaf', laps: 0 })).toBe('jog')
    expect(ritualPace({ ...base, phase: 'tawaf', laps: 2 })).toBe('jog')
    expect(ritualPace({ ...base, phase: 'tawaf', laps: 3 })).toBe('walk')
    expect(ritualPace({ ...base, phase: 'sai', inGreen: true })).toBe('jog')
    expect(ritualPace({ ...base, phase: 'sai', inGreen: false })).toBe('walk')
    for (const phase of ['tawaf', 'sai']) expect(ritualPace({ ...base, phase, male: false, inGreen: true })).toBe('walk')
    expect(ritualPace({ ...base, phase: 'tawaf', autoJog: false })).toBe('walk')
    expect(PACE.jog).toBeGreaterThan(PACE.walk)
  })
  test('jalan otomatis tawaf bergerak berlawanan arah jarum jam dan menjaga jarak dari Ka\'bah', () => {
    const [vx, vz] = autoTawafVelocity(20, 0, PACE.walk)
    expect(Math.hypot(vx, vz)).toBeCloseTo(PACE.walk, 5)
    // sudut tawaf bertambah
    expect(relAngle(20 + vx * 0.1, vz * 0.1, 0)).toBeGreaterThan(relAngle(20, 0, 0))
    // terlalu dekat: didorong keluar
    const [ix, iz] = autoTawafVelocity(12, 0, PACE.walk)
    expect(Math.hypot(12 + ix, iz)).toBeGreaterThan(12)
  })
  test('tujuh putaran selesai dengan jalan otomatis, tanpa pernah mendekat ke Hijir Ismail', () => {
    const cfg = { startAngle: 0, inner: 8.5, outer: 63 }
    let s = newTawaf(), x = 21, z = 0, minR = Infinity, done = false
    for (let i = 0; i < 200000 && !done; i++) {
      const [vx, vz] = autoTawafVelocity(x, z, PACE.walk)
      x += vx * 0.05; z += vz * 0.05
      minR = Math.min(minR, Math.hypot(x, z))
      const r = stepTawaf(s, x, z, 0.05, cfg)
      s = r.state; done = r.event === 'done'
    }
    expect(done).toBe(true); expect(s.laps).toBe(7)
    expect(minR).toBeGreaterThanOrEqual(AUTO_MIN_R - 0.5)
  })
})

describe('jalan otomatis dipercepat', () => {
  test('empat kali jalan biasa; tanpa percepatan kecepatannya tidak berubah', () => {
    expect(autoSpeed(PACE.jog, false)).toBe(PACE.jog)
    expect(autoSpeed(PACE.walk, true)).toBe(PACE.walk * FAST_X)
  })
  test('melambat menjelang tujuan, jadi tidak melewatinya dalam satu frame walau HP lambat', () => {
    for (const dt of [1 / 60, 1 / 20]) for (const d of [1, 0.6]) expect(autoSpeed(PACE.walk, true, d, dt) * dt).toBeLessThanOrEqual(d)
  })
  test('tawaf dipercepat pada 20 FPS: tujuh putaran tetap terhitung semua', () => {
    let s = newTawaf(), x = Math.cos(0) * 22, z = 0, t = 0
    const cfg = { startAngle: 0, inner: 8, outer: 60 }
    while (!s.done && t < 400) { const [vx, vz] = autoTawafVelocity(x, z, autoSpeed(PACE.walk, true), undefined, undefined, 0.05); x += vx * 0.05; z += vz * 0.05; t += 0.05; s = stepTawaf(s, x, z, 0.05, cfg).state }
    expect(s.laps).toBe(7); expect(t).toBeLessThan(90); expect(s.wrongWay).toBe(0)
    // jaraknya dari Ka'bah tidak melebar
    expect(Math.abs(Math.hypot(x, z) - 22)).toBeLessThan(0.5)
  })
})
