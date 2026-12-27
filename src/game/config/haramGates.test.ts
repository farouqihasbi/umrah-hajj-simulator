import { expect, test } from 'bun:test'
import { GATES, KA_EXT, MAIN_OUTER, distPoly, inPoly } from './haram'
import { MAIN_GATES, gateFrame, gatePoint, gateSpec, outward } from './haramGates'
import { MASAA, toMasaa } from './world'
import { HARAM_ACCESS } from '../data/haramAccess'

test('tiap gerbang berada di dinding bangunannya dan +z lokal menghadap ke luar', () => {
  for (const g of GATES) {
    const f = gateFrame(g), [ox, oz] = outward(f.ry), out = gatePoint(f, 0, 6), inn = gatePoint(f, 0, -6)
    expect(Math.hypot(ox, oz)).toBeCloseTo(1, 6)
    if (g.on === 'masaa') {
      expect(ox).toBeGreaterThan(0.99); expect(toMasaa(...out)[0]).toBeGreaterThan(MASAA.x1); expect(toMasaa(...inn)[0]).toBeLessThan(MASAA.x1)
    } else {
      const poly = g.on === 'utara' ? KA_EXT : MAIN_OUTER
      expect(distPoly(f.x, f.z, poly)).toBeLessThan(2.5) // gerbang tidak ditaruh sembarangan: menempel di garis dinding dari OSM
      expect(inPoly(out[0], out[1], poly)).toBe(false); expect(inPoly(inn[0], inn[1], poly)).toBe(true)
    }
  }
})

test('gatePoint: sumbu x lokal sejajar dinding (tegak lurus arah keluar)', () => {
  for (const g of GATES) {
    const f = gateFrame(g), a = gatePoint(f, 5, 0), [ox, oz] = outward(f.ry)
    expect((a[0] - f.x) * ox + (a[1] - f.z) * oz).toBeCloseTo(0, 6)
    expect(Math.hypot(a[0] - f.x, a[1] - f.z)).toBeCloseTo(5, 6)
  }
})

test('semua gerbang bisa dilewati, termasuk Gerbang Raja Abdullah sejak zonanya dibuka', () => {
  expect(HARAM_ACCESS.find((z) => z.id === 'utara')!.open).toBe(true)
  for (const g of GATES) expect({ id: g.id, open: gateSpec(g).open }).toEqual({ id: g.id, open: true })
})

test('ukuran portal: bukaan setinggi orang bebas, dan empat gerbang utama ada', () => {
  for (const g of GATES.filter((q) => !q.atas)) { const s = gateSpec(g); expect(s.spring).toBeGreaterThan(4); expect(s.clear).toBeGreaterThan(s.spring); expect(s.h).toBeGreaterThan(s.clear + 5) }
  expect([...MAIN_GATES].sort()).toEqual(['abdulaziz', 'abdullah', 'fahd', 'salam'])
})

test('Bab As-Salam bisa dijadikan tujuan navigasi dari Mataf, begitu juga Gerbang Raja Abdullah', async () => {
  const { HARAM_NAV_OPEN } = await import('../data/haramAccess')
  const { NAV_PLACES } = await import('../data/haramNav')
  const { findPath } = await import('../logic/navgraph')
  expect(NAV_PLACES.some((p) => p.id === 'g_salam')).toBe(true)
  const path = findPath(HARAM_NAV_OPEN, 'hajar', 'g_salam', {})
  expect(path?.at(-1)).toBe('g_salam'); expect(path).toContain('masaa_salam')
  for (const id of ['abdulaziz', 'g_fahd']) expect(findPath(HARAM_NAV_OPEN, id, 'hajar', {})?.at(-1)).toBe('hajar')
  const utara = findPath(HARAM_NAV_OPEN, 'hajar', 'g_abdullah', {}); expect(utara?.at(-1)).toBe('g_abdullah'); expect(utara).toContain('g_quds')
})
