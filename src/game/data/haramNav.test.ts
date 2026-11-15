import { describe, expect, test } from 'bun:test'
import { HH, MAIN_OUTER, MATAF_POLY, RING_ROOF, arcadeColumns, distSeg, hallColumns, inPoly } from '../config/haram'
import { HIJR, KAABA } from '../config/world'
import { findPath, guide, nearestNode } from '../logic/navgraph'
import { HARAM_NAV, HOTEL_NODE, NAV_PLACES } from './haramNav'

const G = HARAM_NAV, byId = new Map(G.nodes.map((n) => [n.id, n]))
const cols = [...arcadeColumns(), ...hallColumns()]

describe('graf navigasi Masjidil Haram', () => {
  test('setiap ruas menghubungkan simpul yang ada; pindah lantai hanya lewat eskalator atau lift', () => {
    expect(HH.ring).toBe(9.5)
    for (const e of G.edges) {
      const a = byId.get(e.a), b = byId.get(e.b)
      expect(a && b).toBeTruthy()
      if (e.kind === 'walk') expect(a!.floor).toBe(b!.floor)
      else expect(a!.floor).not.toBe(b!.floor)
    }
  })
  test('ruas jalan kaki di lantai dasar tidak menabrak tiang, Ka\'bah, atau Hijr Ismail', () => {
    const c = Math.cos(KAABA.yaw), s = Math.sin(KAABA.yaw), bad: string[] = []
    for (const e of G.edges.filter((x) => x.kind === 'walk')) {
      const a = byId.get(e.a)!, b = byId.get(e.b)!
      if (a.floor !== 0) continue
      if (cols.some(([x, z]) => distSeg(x, z, a.pos, b.pos) <= 1.1)) bad.push(`${e.a}-${e.b}`)
      // 24 titik contoh di sepanjang ruas tidak berada di dalam Ka'bah maupun Hijr Ismail
      for (let k = 0; k <= 24; k++) {
        const x = a.pos[0] + ((b.pos[0] - a.pos[0]) * k) / 24, z = a.pos[1] + ((b.pos[1] - a.pos[1]) * k) / 24
        const lx = x * c - z * s, lz = x * s + z * c
        const blocked = Math.abs(lx) < KAABA.sizeX / 2 + 2 && lz < KAABA.sizeZ / 2 + 2 && lz > -(KAABA.sizeZ / 2 + HIJR.depth + HIJR.wallThickness + 2)
        if (blocked) bad.push(`${e.a}-${e.b} (Ka'bah)`)
      }
    }
    expect([...new Set(bad)]).toEqual([])
  })
  test('simpul lantai atas berada di teras; simpul Mataf berada di pelataran', () => {
    for (const nd of G.nodes.filter((x) => x.floor === 1)) expect({ id: nd.id, on: inPoly(nd.pos[0], nd.pos[1], RING_ROOF) }).toEqual({ id: nd.id, on: true })
    for (const id of ['mataf_w', 'mataf_nw', 'mataf_n', 'mataf_e', 'mataf_s', 'hajar']) { const nd = byId.get(id)!; expect({ id, on: inPoly(nd.pos[0], nd.pos[1], MATAF_POLY) }).toEqual({ id, on: true }) }
    expect(inPoly(byId.get('umrah_a')!.pos[0], byId.get('umrah_a')!.pos[1], MAIN_OUTER)).toBe(true)
  })
  test('setiap tujuan bisa dicapai dari balkon lantai atas dan dari pintu hotel', () => {
    for (const p of NAV_PLACES) {
      expect({ to: p.id, ok: !!findPath(G, 'balkon', p.id) }).toEqual({ to: p.id, ok: true })
      expect({ to: p.id, ok: !!findPath(G, HOTEL_NODE, p.id) }).toEqual({ to: p.id, ok: true })
    }
  })
  test('dari lantai atas ke Ka\'bah: turun lewat eskalator; mode aksesibilitas memakai lift', () => {
    const normal = findPath(G, 'balkon', 'hajar')!, access = findPath(G, 'balkon', 'hajar', { accessible: true })!
    expect(normal).toContain('esc_dn_0'); expect(normal).not.toContain('lift_0')
    expect(access).toContain('lift_1'); expect(access).toContain('lift_0'); expect(access).not.toContain('esc_dn_1')
    // eskalator searah: naik tidak bisa lewat eskalator turun
    const up = findPath(G, 'mataf_w', 'balkon')!
    expect(up).toContain('esc_up_1'); expect(up.indexOf('esc_up_0')).toBeLessThan(up.indexOf('esc_up_1'))
  })
  test('pengalihan rute: eskalator turun ditutup, rute beralih ke lift; semua akses ditutup, tidak ada rute', () => {
    const closeDown = { ...G, edges: G.edges.map((e) => (e.a === 'esc_dn_1' && e.kind === 'escalator' ? { ...e, closed: true } : e)) }
    expect(findPath(closeDown, 'balkon', 'hajar')).toContain('lift_0')
    const closeAll = { ...G, edges: G.edges.map((e) => (e.kind !== 'walk' ? { ...e, closed: true } : e)) }
    expect(findPath(closeAll, 'balkon', 'hajar')).toBeNull()
  })
  test('kembali ke hotel dari Mataf lewat Gerbang Raja Abdulaziz; petunjuk berakhir saat tiba', () => {
    const p = findPath(G, 'mataf_w', HOTEL_NODE)!
    expect(p.indexOf('abdulaziz')).toBeGreaterThan(0)
    expect(p[p.length - 1]).toBe(HOTEL_NODE)
    const h = byId.get(HOTEL_NODE)!
    expect(guide(G, h.pos[0], h.pos[1] - 1, 0, HOTEL_NODE)).toEqual({ arrived: true })
    const g1 = guide(G, -62, 12, 0, HOTEL_NODE)
    expect(g1 && !g1.arrived && g1.guidance.remaining).toBeGreaterThan(200)
    expect(nearestNode(G, -80, -15, 1)?.id).toBe('balkon')
  })
})
