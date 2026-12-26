import { describe, expect, test } from 'bun:test'
import { MAIN_OUTER, MATAF_POLY, distPoly, inPoly, type Pt } from '../config/haram'
import { roofWells } from '../config/haramEscalators'
import { BILIK, KURSI, PANEL, TITIK_KERETA, bilik, bukaan, depanBilik, depanKereta, diBilik } from '../config/layananHaram'
import { LANE, laneNear } from '../config/atap'
import { PINTU_SAYAP } from '../config/pintuFahd'
import { FLOOR_Y } from '../config/masaaUpper'
import { findPath } from '../logic/navgraph'
import { HARAM_NAV_OPEN } from './haramAccess'
import { roofSolids, solidGap } from './haramAtap'
import { facilityAction, facilityById, facilityLevel, facilityNear } from './haramFacilities'
import { LAYANAN_SOLIDS, benda, karpetBilik, kursiBilik, rakBilik, sekatBilik, tiangBilik, type KotakLayanan } from './haramLayanan'
import { NAV_PLACES } from './haramNav'
import { blockedAt } from './haramObstacles'

const gap = (b: KotakLayanan, x: number, z: number) => solidGap(b, x, z)
const ruang = BILIK.filter((k) => k.lantai < 2), wudu = BILIK.filter((k) => k.lantai === 2)
const node = new Map(HARAM_NAV_OPEN.nodes.map((n) => [n.id, n]))

describe('ruang salat wanita, tempat wudu di atap, dan titik kereta listrik', () => {
  test('ruang salat wanita ada di Pintu 88 (lantai dasar) dan Pintu 65 (lantai atas), di dekat pintunya, dan hanya untuk wanita', () => {
    for (const [id, no, lantai] of [['rw88', '88', 0], ['rw65', '65', 1]] as const) {
      const k = bilik(id), p = PINTU_SAYAP.find((q) => q.no === no)!.at, d = depanBilik(k)
      expect(k.untuk).toBe('wanita'); expect(k.lantai).toBe(lantai); expect(Math.hypot(d[0] - p[0], d[1] - p[1]), id).toBeLessThan(22)
    }
    expect(wudu.map((k) => k.untuk).sort()).toEqual(['pria', 'wanita'])
  })
  test('sekatnya tertutup rapat kecuali satu bukaan, dan bukaan itu bisa dimasuki sampai ke dalam', () => {
    for (const k of BILIK) {
      expect(sekatBilik(k)).toHaveLength(2 * (k.na + k.nb))
      const S = benda(k), w = (k.na * PANEL) / 2, d = k.nb * PANEL, bebas = (u: number, v: number) => S.every((b) => gap(b, ...diBilik(k, u, v)) > 0.3) && tiangBilik(k).every(([a, c]) => Math.max(Math.abs(u - a), Math.abs(v - c)) > 1.05)
      // isian banjir pada kisi 0,25 m dari depan bukaan, dibatasi 1,5 m di luar sekat
      const seen = new Set<string>(), q: [number, number][] = [[Math.round(bukaan(k) * 4), -6]]; let dalam = 0, tembus = 0
      while (q.length) {
        const [i, j] = q.pop()!, u = i / 4, v = j / 4, key = `${i},${j}`
        if (seen.has(key) || Math.abs(u) > w + 1.5 || v < -1.5 || v > d + 1.5 || !bebas(u, v)) continue
        seen.add(key); if (Math.abs(u) < w && v > 0 && v < d) dalam++
        q.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1])
      }
      expect(dalam / 16, k.id).toBeGreaterThan(w * 2 * d * 0.25)
      // tanpa bukaan, bagian dalam tidak bisa dicapai: setiap titik di garis sekat tertutup
      for (let u = -w; u <= w; u += 0.1) for (const v of [0, d]) if (!(v === 0 && Math.abs(u - bukaan(k)) < PANEL / 2) && S.every((b) => gap(b, ...diBilik(k, u, v)) > 0.3)) tembus++
      expect(tembus, k.id).toBe(0)
    }
  })
  test("karpetnya menghadap Ka'bah, di dalam ruang, tidak tertindih kursi, wadah Zamzam atau tiang; kursi menghadap Ka'bah juga", () => {
    for (const k of ruang) {
      const K = karpetBilik(k); expect(K.length, k.id).toBeGreaterThanOrEqual(6)
      const S = benda(k)
      for (const c of K) {
        const t = c.ry! - Math.PI / 2, [x, , z] = c.p
        expect(Math.abs((x * Math.sin(t) + z * Math.cos(t)) / Math.hypot(x, z))).toBeLessThan(1e-6)
        for (let e = -1.4; e <= 1.4; e += 0.35) for (const f of [-0.55, 0, 0.55]) { const px = x - Math.sin(t) * e + Math.cos(t) * f, pz = z - Math.cos(t) * e - Math.sin(t) * f; expect(Math.min(...S.map((b) => gap(b, px, pz)))).toBeGreaterThan(0) }
      }
      for (const { p, ry = 0 } of kursiBilik(k)) expect(Math.sin(ry) * -p[0] + Math.cos(ry) * -p[2]).toBeCloseTo(Math.hypot(p[0], p[2]), 6)
      expect(kursiBilik(k)).toHaveLength(KURSI.n); expect(rakBilik(k)).toHaveLength(3)
    }
  })
  test('tiang gedung tidak menembus sekat, dan bilik berada di dalam gedung', () => {
    for (const k of BILIK) {
      const w = (k.na * PANEL) / 2, d = k.nb * PANEL
      if (k.lantai < 2) for (const [u, v] of tiangBilik(k)) expect(Math.min(w - Math.abs(u), v, d - v)).toBeGreaterThan(1.05)
      for (const u of [-w, 0, w]) for (const v of [0, d]) { const [x, z] = diBilik(k, u, v); expect(inPoly(x, z, MAIN_OUTER) && distPoly(x, z, MAIN_OUTER) > 0.9, `${k.id} ${u} ${v}`).toBe(true) }
    }
  })
  test('tempat wudu: di pelat atap, tidak di bukaan, jauh dari lajur kereta golf dan dari benda atap lain', () => {
    const S = roofSolids()
    for (const k of wudu) for (const b of benda(k)) {
      expect(roofWells().some((w) => inPoly(b.x, b.z, w) || distPoly(b.x, b.z, w) < 2)).toBe(false)
      expect(laneNear(b.x, b.z).d).toBeGreaterThan(LANE.half + 4)
      expect(Math.min(...S.map((s) => solidGap(s, b.x, b.z) - Math.max(b.hw, b.hd)))).toBeGreaterThan(1)
    }
  })
  test('lima titik kereta listrik: Pintu 5 (dua), 16, 25 dan 66, di luar gedung, tidak menutup jalan', () => {
    expect(TITIK_KERETA.map((t) => t.name.match(/Pintu (\d+)/)![1]).sort()).toEqual(['16', '25', '5', '5', '66'])
    for (const t of TITIK_KERETA) { expect(inPoly(t.pos[0], t.pos[1], MAIN_OUTER), t.id).toBe(false); expect(inPoly(t.pos[0], t.pos[1], MATAF_POLY)).toBe(false) }
  })
  test('tidak ada jalur jalan kaki di lantai mana pun yang menabrak bendanya', () => {
    const bad = new Set<string>()
    for (const e of HARAM_NAV_OPEN.edges) {
      const a = node.get(e.a)!, b = node.get(e.b)!
      if (e.kind !== 'walk' || a.floor !== b.floor) continue
      const S = LAYANAN_SOLIDS.filter((s) => s.y === FLOOR_Y[a.floor ?? 0]), n = Math.ceil(Math.hypot(b.pos[0] - a.pos[0], b.pos[1] - a.pos[1]) / 0.4) || 1
      for (let i = 0; i <= n; i++) { const x = a.pos[0] + ((b.pos[0] - a.pos[0]) * i) / n, z = a.pos[1] + ((b.pos[1] - a.pos[1]) * i) / n; if (S.some((s) => gap(s, x, z) < 0.5)) bad.add(`${e.a}-${e.b}`) }
    }
    expect([...bad]).toEqual([])
  })
  test('ruas baru ke depan ruang bebas dari tiang dan dinding', () => {
    for (const [a, b, y] of [['f_rw88', 'pt_88_lajur', 0], ['f_rw65', 'rw65_lajur', 10.5], ...TITIK_KERETA.map((t) => [t.simpul, `f_${t.id}`, 0] as const)] as [string, string, number][]) {
      const p = node.get(a)!.pos, q = node.get(b)!.pos
      for (let i = 0; i <= 30; i++) expect([a, b, blockedAt(p[0] + ((q[0] - p[0]) * i) / 30, y, p[1] + ((q[1] - p[1]) * i) / 30)]).toEqual([a, b, null])
    }
  })
  test('semuanya tujuan di peta, terjangkau dari hotel juga dengan kursi roda, dan kartunya terbuka di lantainya', () => {
    for (const [id, at] of [...BILIK.map((k) => [k.id, depanBilik(k)] as [string, Pt]), ...TITIK_KERETA.map((t) => [t.id, depanKereta(t)] as [string, Pt])]) {
      const f = facilityById(id)!
      expect(NAV_PLACES.some((p) => p.id === `f_${id}`), id).toBe(true)
      expect(findPath(HARAM_NAV_OPEN, 'hotel', `f_${id}`), id).toBeTruthy(); expect(findPath(HARAM_NAV_OPEN, 'hotel', `f_${id}`, { accessible: true }), id).toBeTruthy()
      expect(facilityNear(at[0], at[1], facilityLevel(f))?.id).toBe(id)
      expect(facilityAction(f, null).card.body).toContain('simulasi')
    }
  })
})
