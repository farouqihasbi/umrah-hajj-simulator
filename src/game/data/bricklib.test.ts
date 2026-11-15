import { describe, expect, test } from 'bun:test'
import lib from './bricklib.json'

describe('pustaka balok', () => {
  test('tiap komponen punya metadata lengkap dan tidak mengaku ukuran asli', () => {
    expect(lib.components.length).toBeGreaterThanOrEqual(2)
    expect(new Set(lib.components.map((c) => c.id)).size).toBe(lib.components.length)
    for (const c of lib.components) {
      for (const k of ['id', 'name', 'category', 'file', 'building', 'level', 'collision', 'interaction', 'confidence', 'units'] as const) expect(String(c[k]).length).toBeGreaterThan(0)
      expect(c.bricks).toBeGreaterThan(0); expect(c.triangles).toBeGreaterThan(0); expect(c.dimensions_m.length).toBe(3); expect(c.materials.length).toBeGreaterThan(0)
      expect(c.confidence).toBe('INTERPRETATIVE')
    }
  })
  test('tiang setinggi titik tumpu lengkung (9,6 m) dan lengkung selebar bentang antar-tiang', () => {
    const col = lib.components.find((c) => c.category === 'column')!, arch = lib.components.find((c) => c.category === 'arch')!
    expect(col.dimensions_m[2]).toBeCloseTo(9.6, 1)
    expect(arch.dimensions_m[0]).toBeGreaterThan(16); expect(arch.dimensions_m[0]).toBeLessThan(18)
  })
})
