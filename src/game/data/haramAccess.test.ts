import { expect, test } from 'bun:test'
import { findPath } from '../logic/navgraph'
import { HARAM_ACCESS, openGraph, zoneOfNode } from './haramAccess'
import { HARAM_NAV, NAV_PLACES } from './haramNav'

const node = (id: string) => HARAM_NAV.nodes.find((n) => n.id === id)!

test('zona simpul: lantai dasar, teras, dan ruang shalat lantai 2 dibedakan dari letaknya', () => {
  expect(zoneOfNode(node('mataf_w'))).toBe('mataf'); expect(zoneOfNode(node('abdulaziz_a'))).toBe('dasar')
  expect(zoneOfNode(node('balkon'))).toBe('teras')
  expect(zoneOfNode(node('teras_sudut'))).toBe('teras')
  expect(zoneOfNode(node('lt2_lengkung'))).toBe('lantai2')
  expect(zoneOfNode(node('lt2_barat'))).toBe('lantai2')
  for (const id of ['ka_kubah', 'ka_gerbang_dalam', 'ka_pandang', 'ka_lift1']) expect(zoneOfNode(node(id))).toBe('utara')
})

test('zona yang sekarang dibuka: semua tujuan di peta terjangkau; zona tertutup tidak punya simpul', () => {
  const g = openGraph(HARAM_NAV)
  expect(g).toBe(HARAM_NAV)
  for (const p of NAV_PLACES) expect({ to: p.id, ok: !!findPath(g, 'hotel', p.id) }).toEqual({ to: p.id, ok: true })
  const closed = HARAM_ACCESS.filter((z) => !z.open).map((z) => z.id)
  expect(closed).toEqual(['lantai3'])
  for (const n of HARAM_NAV.nodes) expect(closed).not.toContain(zoneOfNode(n))
})

test('menutup satu zona: tujuannya tidak lagi terjangkau, zona lain tetap; rute tidak melewati zona tertutup', () => {
  const g = openGraph(HARAM_NAV, HARAM_ACCESS.map((z) => (z.id === 'lantai2' ? { ...z, open: false } : z)))
  expect(findPath(g, 'hotel', 'lt2_barat')).toBeNull()
  const p = findPath(g, 'hotel', 'balkon')!
  expect(p).toBeTruthy()
  for (const id of p) expect(zoneOfNode(node(id))).not.toBe('lantai2')
  // teras ditutup: ruang shalat lantai 2 masih bisa dicapai tanpa melewati teras
  const g2 = openGraph(HARAM_NAV, HARAM_ACCESS.map((z) => (z.id === 'teras' ? { ...z, open: false } : z)))
  expect(findPath(g2, 'hotel', 'balkon')).toBeNull()
  const p2 = findPath(g2, 'hotel', 'lt2_barat')!
  expect(p2).toBeTruthy(); for (const id of p2) expect(zoneOfNode(node(id))).not.toBe('teras')
})
