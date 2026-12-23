import { describe, expect, test } from 'bun:test'
import { HIJR, KAABA } from '../config/world'
import { DUAS } from './duas'
import { HARAM_SPOTS, SPOT_R, spotNear } from './haramInfo'

describe('titik informasi di sekitar Ka\'bah', () => {
  test('setiap titik berada di luar Ka\'bah dan Hijir Ismail, tetapi masih dekat', () => {
    const c = Math.cos(KAABA.yaw), s = Math.sin(KAABA.yaw)
    for (const p of HARAM_SPOTS) {
      // ke koordinat lokal Ka'bah (kebalikan kaabaToWorld)
      const lx = p.pos[0] * c - p.pos[1] * s, lz = p.pos[0] * s + p.pos[1] * c
      const inKaaba = Math.abs(lx) < KAABA.sizeX / 2 + 0.8 && Math.abs(lz) < KAABA.sizeZ / 2 + 0.8
      const inHijr = Math.abs(lx) < HIJR.halfWidth + HIJR.wallThickness && lz < -KAABA.sizeZ / 2 && lz > -(KAABA.sizeZ / 2 + HIJR.depth + HIJR.wallThickness + 0.8)
      expect(inKaaba || inHijr).toBe(false)
      expect(Math.hypot(p.pos[0], p.pos[1])).toBeLessThan(26)
    }
  })
  test('titik tidak saling tumpang tindih dan doa yang dirujuk ada di buku doa', () => {
    for (const a of HARAM_SPOTS) {
      for (const b of HARAM_SPOTS) if (a !== b) expect(Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1])).toBeGreaterThan(SPOT_R)
      if (a.dua) expect(DUAS[a.dua]).toBeDefined()
      expect(spotNear(a.pos[0], a.pos[1])?.id).toBe(a.id)
    }
    expect(spotNear(60, 60)).toBeNull()
  })
})
