import { expect, test } from 'bun:test'
import { GATES, KA_EXT, MAIN_OUTER, distPoly, inPoly } from './haram'
import { BRICK_GATES, GATE_FETCH, GATE_NEAR, gateFrame, gatePoint, gateSpec, outward } from './haramGates'
import { MASAA } from './world'
import { HARAM_ACCESS } from '../data/haramAccess'

test('tiap gerbang berada di dinding bangunannya dan +z lokal menghadap ke luar', () => {
  for (const g of GATES) {
    const f = gateFrame(g), [ox, oz] = outward(f.ry), out = gatePoint(f, 0, 6), inn = gatePoint(f, 0, -6)
    expect(Math.hypot(ox, oz)).toBeCloseTo(1, 6)
    if (g.on === 'masaa') {
      expect(ox).toBeCloseTo(1, 6); expect(out[0]).toBeGreaterThan(MASAA.x1); expect(inn[0]).toBeLessThan(MASAA.x1)
    } else {
      const poly = g.on === 'sign' ? KA_EXT : MAIN_OUTER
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

test('gerbang yang zonanya belum dibuka berpintu tertutup; yang lain bisa dilewati', () => {
  const utara = HARAM_ACCESS.find((z) => z.id === 'utara')!
  for (const g of GATES) expect(gateSpec(g).open).toBe(g.on === 'sign' ? utara.open : true)
})

test('ukuran portal: bukaan setinggi orang bebas, model balok diunduh sebelum dipakai', () => {
  for (const g of GATES) { const s = gateSpec(g); expect(s.spring).toBeGreaterThan(4); expect(s.clear).toBeGreaterThan(s.spring); expect(s.h).toBeGreaterThan(s.clear + 5); expect(!!s.url).toBe(BRICK_GATES.includes(g.id)) }
  expect(GATE_FETCH).toBeGreaterThan(GATE_NEAR + 30)
})

test('Bab As-Salam bisa dijadikan tujuan navigasi dari Mataf; Gerbang Raja Abdullah tidak (zonanya belum dibuka)', async () => {
  const { HARAM_NAV_OPEN } = await import('../data/haramAccess')
  const { NAV_PLACES } = await import('../data/haramNav')
  const { findPath } = await import('../logic/navgraph')
  expect(NAV_PLACES.some((p) => p.id === 'g_salam')).toBe(true)
  const path = findPath(HARAM_NAV_OPEN, 'hajar', 'g_salam', {})
  expect(path?.at(-1)).toBe('g_salam'); expect(path).toContain('masaa_salam')
  for (const id of ['abdulaziz', 'g_fahd']) expect(findPath(HARAM_NAV_OPEN, id, 'hajar', {})?.at(-1)).toBe('hajar')
  expect(HARAM_NAV_OPEN.nodes.some((n) => n.id.includes('abdullah'))).toBe(false)
})
