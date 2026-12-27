import { expect, test } from 'bun:test'
import { GATES } from '../../config/haram'
import { gateSpec } from '../../config/haramGates'
import { gateGeometry } from './gateGeo'

const specs = [...new Map(GATES.filter((g) => !g.atas && !gateSpec(g).tiga).map((g) => [JSON.stringify(gateSpec(g)), gateSpec(g)])).values()]

test('gerbang: ringan untuk HP (di bawah 9 ribu segitiga dan paling banyak enam bahan)', () => {
  for (const s of specs) {
    const parts = Object.values(gateGeometry(s))
    expect(parts.length).toBeLessThanOrEqual(6)
    expect(parts.reduce((n, g) => n + g.getAttribute('position').count / 3, 0)).toBeLessThan(9000)
  }
})

test('gerbang: bukaan setinggi orang bebas; tidak ada bagian batu di dalam lebar bukaan di bawah awal lengkung', () => {
  for (const s of specs) for (const g of Object.values(gateGeometry(s))) {
    const p = g.getAttribute('position')
    for (let i = 0; i < p.count; i += 3) {
      const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3
      if (Math.abs(x) < s.half - 0.35) expect(y).toBeGreaterThan(s.spring - 0.7)
    }
  }
})

test('gerbang: lebar dan tinggi portal sesuai GateSpec (tabrakan pilar berimpit dengan gambarnya)', () => {
  for (const s of specs) {
    const m = gateGeometry(s).marble!; m.computeBoundingBox()
    const b = m.boundingBox!, W = s.half + s.pier
    expect(b.max.x).toBeGreaterThanOrEqual(W); expect(b.max.x).toBeLessThan(W + 0.3)
    expect(b.min.y).toBeCloseTo(0, 5); expect(b.max.y).toBeCloseTo(s.h, 5)
    expect(b.max.z).toBeLessThan(s.front + 1.2)
  }
})
