import { expect, test } from 'bun:test'
import { SAF, SAF_STAND, safStand } from './saf'
import { HIJR, KAABA, KAABA_CORNERS, kaabaToWorld } from './world'

const dari = ([x, z]: [number, number]) => Math.hypot(x - SAF.centre[0], z - SAF.centre[1])

test('pita saf terdalam berada di luar Ka\'bah, dan pusatnya di sumbu Ka\'bah ke arah Hijr', () => {
  for (const [x, z] of KAABA_CORNERS) expect(dari(kaabaToWorld(x, z))).toBeLessThan(SAF.first)
  expect(dari(kaabaToWorld(0, 0))).toBeLessThan(dari(kaabaToWorld(0, 3)))
  // ujung Hijr memotong beberapa saf terdalam, seperti pada foto udara
  expect(dari(kaabaToWorld(0, -KAABA.sizeZ / 2 - HIJR.depth - HIJR.wallThickness))).toBeGreaterThan(SAF.first + SAF.pitch)
})

test('titik berdiri selalu tepat di depan sebuah pita, pada arah yang sama dari pusat saf', () => {
  for (let a = 0; a < 6.28; a += 0.37) for (const r of [2, 9.5, 20.1, 40, 57.9]) {
    const p: [number, number] = [SAF.centre[0] + Math.cos(a) * r, SAF.centre[1] + Math.sin(a) * r], q = safStand(...p), d = dari(q)
    expect(((d + SAF_STAND - SAF.first) / SAF.pitch) % 1).toSatisfy((v: number) => v < 1e-6 || v > 1 - 1e-6)
    expect(d).toBeGreaterThan(SAF.first)
    if (r > SAF.first) expect(Math.abs(d - r)).toBeLessThan(SAF.pitch)
    expect(Math.atan2(q[1] - SAF.centre[1], q[0] - SAF.centre[0])).toBeCloseTo(Math.atan2(p[1] - SAF.centre[1], p[0] - SAF.centre[0]), 6)
  }
})
