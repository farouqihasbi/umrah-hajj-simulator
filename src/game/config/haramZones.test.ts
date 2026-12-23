import { describe, expect, test } from 'bun:test'
import { FACILITIES } from '../data/haramFacilities'
import { zoneSet } from '../data/haramInterior'
import { HARAM_NAV } from '../data/haramNav'
import { GATES, MAIN_OUTER, distPoly, inPoly } from './haram'
import { HARAM_ZONES, ZONE_KEEP, ZONE_LOAD, ZONE_NEAR, activeZones, nearInterior, sameZones, zoneDist, zoneOf, type ZoneId } from './haramZones'
import { MASAA, MASAA_MID_X, ROUTE_TO_SAFA, fromMasaa } from './world'

const IDS = HARAM_ZONES.map((z) => z.id)
/** titik-titik di sepanjang garis a → b, tiap `step` meter */
function* walk(a: readonly number[], b: readonly number[], step = 1): Generator<[number, number]> {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step))
  for (let i = 0; i <= n; i++) yield [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]
}

describe('zona interior Masjidil Haram', () => {
  test('juring menutup seluruh lingkaran tanpa tumpang tindih, dan tiap titik masuk tepat satu zona', () => {
    const wedges = HARAM_ZONES.filter((z) => z.from !== undefined)
    expect(wedges.reduce((s, z) => s + (z.to! - z.from!), 0)).toBe(360)
    for (let i = 0; i < wedges.length; i++) expect(wedges[(i + 1) % wedges.length].from! % 360).toBe(wedges[i].to! % 360)
    for (let x = -260; x <= 200; x += 7) for (let z = -330; z <= 200; z += 7) {
      const id = zoneOf(x, z)
      expect(IDS).toContain(id)
      expect(zoneDist(id, x, z)).toBe(0)
      // zona lain yang juga berjarak 0 hanya boleh Mas'a yang menumpang di atas juring timur atau utara
      for (const o of IDS) if (o !== id && zoneDist(o, x, z) === 0) expect(id).toBe('masaa')
    }
  })

  test("Mas'a punya zonanya sendiri dari Safa sampai Marwah; gerbang utama jatuh di zona yang namanya menyebut gerbang itu", () => {
    for (const z of [MASAA.safaZ, 0, MASAA.marwahZ]) expect(zoneOf(...fromMasaa(MASAA_MID_X, z))).toBe('masaa')
    const of = (id: string) => zoneOf(...GATES.find((g) => g.id === id)!.pos)
    expect(of('abdulaziz')).toBe('selatan'); expect(of('fahd')).toBe('barat'); expect(of('umrah')).toBe('barat'); expect(of('fath')).toBe('utara')
  })

  test('zona tempat pemain berdiri selalu terpasang selama ia di dalam bangunan, dan tidak ada yang dimuat bila jauh dari masjid', () => {
    for (let x = -240; x <= 180; x += 6) for (let z = -320; z <= 180; z += 6) {
      const a = activeZones(x, z)
      if (inPoly(x, z, MAIN_OUTER) || zoneOf(x, z) === 'masaa') expect(a).toContain(zoneOf(x, z))
      if (!nearInterior(x, z)) expect(a).toEqual([])
    }
    // kamar hotel dan pelataran jauh: interior tidak diunduh
    expect(activeZones(-37, 311)).toEqual([])
    expect(distPoly(-37, 311, MAIN_OUTER)).toBeGreaterThan(ZONE_NEAR)
  })

  test('histeresis: zona masuk pada jarak muat, bertahan sampai jarak lepas, dan tidak berkedip saat pemain mondar-mandir di batas', () => {
    expect(ZONE_KEEP).toBeGreaterThan(ZONE_LOAD)
    // batas selatan–barat di sudut 125°: titik di dalam juring selatan, makin jauh dari batas
    const at = (d: number): [number, number] => { const t = ((125 - 90) * Math.PI) / 180, r = 120; return [Math.cos((125 * Math.PI) / 180) * r + Math.cos(t) * d, Math.sin((125 * Math.PI) / 180) * r + Math.sin(t) * d] }
    const mid = (ZONE_LOAD + ZONE_KEEP) / 2
    expect(zoneDist('barat', ...at(mid))).toBeCloseTo(mid, 6)
    expect(activeZones(...at(mid))).not.toContain('barat')
    expect(activeZones(...at(mid), ['selatan', 'barat'])).toContain('barat')
    expect(activeZones(...at(ZONE_KEEP + 1), ['selatan', 'barat'])).not.toContain('barat')
    let prev: ZoneId[] = [], flips = 0
    for (let i = 0; i < 200; i++) { const next = activeZones(...at(ZONE_LOAD + (i % 2 ? 3 : -3)), prev); if (!sameZones(next, prev)) flips++; prev = next }
    expect(flips).toBeLessThanOrEqual(2)
    expect(sameZones(['selatan', 'barat'], ['selatan', 'barat'])).toBe(true); expect(sameZones(['selatan'], ['barat'])).toBe(false)
  })

  test("sepanjang jalan dari gerbang ke Mataf, lalu ke Safa dan sampai Marwah, zona di depan pemain sudah terpasang", () => {
    const node = (id: string) => HARAM_NAV.nodes.find((n) => n.id === id)!.pos
    const paths: (readonly number[])[][] = [
      [node('abdulaziz'), node('abdulaziz_a'), node('mataf_s')],
      [node('umrah'), node('umrah_a'), node('umrah_b'), node('mataf_nw')],
      [node('g_fahd'), node('g_fahd_in')],
      [node('mataf_e'), ...ROUTE_TO_SAFA.slice(2)],
      [fromMasaa(MASAA_MID_X + 5, MASAA.safaZ - 4), fromMasaa(MASAA_MID_X + 5, MASAA.marwahZ + 2)],
    ]
    for (const path of paths) {
      let prev: ZoneId[] = []
      for (let i = 0; i + 1 < path.length; i++) for (const [x, z] of walk(path[i], path[i + 1])) {
        prev = activeZones(x, z, prev)
        // zona tempat berdiri dan zona 30 m di sekelilingnya (jarak pandang dekat) sudah ada
        if (inPoly(x, z, MAIN_OUTER) || zoneOf(x, z) === 'masaa') for (const id of IDS) if (zoneDist(id, x, z) < 30) expect(prev).toContain(id)
      }
    }
  })

  test('tiap zona punya isi dan sedikitnya satu titik informasi berisi nama tempat, fungsi dan adab', () => {
    const info = FACILITIES.filter((f) => f.kind === 'info')
    for (const id of IDS) {
      const here = info.filter((f) => zoneOf(...f.pos) === id)
      expect(here.length, id).toBeGreaterThanOrEqual(1)
      for (const f of here) { expect(f.name.length).toBeGreaterThan(3); expect(f.info!.fungsi.length).toBeGreaterThan(30); expect(f.info!.adab.length).toBeGreaterThan(30) }
      const s = zoneSet(id)
      if (id === 'masaa') expect(s.signs.length).toBeGreaterThanOrEqual(2)
      else { expect(s.arches.length, id).toBeGreaterThan(40); expect(s.capitals.length, id).toBeGreaterThan(40); expect(s.coffers.length, id).toBeGreaterThan(20) }
    }
  })
})
