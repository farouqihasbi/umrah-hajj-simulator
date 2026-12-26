import { describe, expect, test } from 'bun:test'
import peta from '../../../docs/peta/gerbang-osm.json'
import { FAHD_HALL, GATES, MAIN_OUTER, distPoly, inPoly } from '../config/haram'
import { ESC_BLOCKS } from '../config/haramEscalators'
import { PINTU_BAWAH } from '../config/basemenFahd'
import { FLOOR_Y } from '../config/masaaUpper'
import { PINTU, PINTU_DINDING, PINTU_SAYAP, depanPintu, lebarKanopi } from '../config/pintuFahd'
import { findPath } from '../logic/navgraph'
import ukuran from '../../../tools/rhino/interior.json'
import { FASAD_W, kanopiMods, mainFacade, pintuMods } from '../render/haram/modules'
import { HARAM_NAV, NAV_PLACES } from './haramNav'
import { blockedAt } from './haramObstacles'

const NODE = new Map(HARAM_NAV.nodes.map((q) => [q.id, q]))

describe('Pintu bernomor sayap Raja Fahd', () => {
  test('nomor 64 sampai 94 lengkap: 22 pintu di sini, 79 gerbang utama, 78 dan 80 di mezanin, enam pintu di basemen', () => {
    expect(PINTU_SAYAP).toHaveLength(22); expect(GATES.some((g) => g.no === '79')).toBe(true)
    expect([...PINTU_SAYAP.map((p) => +p.no), 78, 79, 80, ...PINTU_BAWAH.map((p) => +p.no)].sort((a, b) => a - b)).toEqual(Array.from({ length: 31 }, (_, i) => 64 + i))
    // hanya pintu basemen yang bertanda lantai −1 di peta
    for (const q of peta.pintu) if (+q.no >= 64 && +q.no <= 94) expect([q.no, q.tingkat === '-1']).toEqual([q.no, PINTU_BAWAH.some((p) => p.no === q.no)])
    expect(PINTU_SAYAP.filter((p) => p.landai).map((p) => p.no)).toEqual(['68', '74', '84', '89', '90', '93', '94'])
  })
  test('letaknya mengikuti peta dan menghadap ke luar', () => {
    for (const p of PINTU_SAYAP) {
      const d = Math.min(...peta.pintu.filter((q) => q.no === p.no).map((q) => Math.hypot(q.titik[0] - p.at[0], q.titik[1] - p.at[1])))
      expect([p.no, d < (p.jenis === 'dinding' ? 1.7 : 5.5)]).toEqual([p.no, true])
      if (p.jenis !== 'dinding') continue
      expect(distPoly(p.at[0], p.at[1], MAIN_OUTER)).toBeLessThan(0.01); expect(inPoly(...depanPintu(p, 2), MAIN_OUTER)).toBe(false); expect(inPoly(...depanPintu(p, -2), FAHD_HALL)).toBe(true)
    }
  })
  test('tiap pintu dinding bisa dilewati selebar bukaannya, dan dinding di sampingnya tetap padat', () => {
    for (const p of PINTU_DINDING) {
      for (let d = -1.4; d <= 4; d += 0.2) expect([p.no, d.toFixed(1), blockedAt(depanPintu(p, d)[0], 0, depanPintu(p, d)[1])]).toEqual([p.no, d.toFixed(1), null])
      for (const s of [-1, 1]) expect([p.no, blockedAt(p.at[0] + Math.cos(p.ry) * s * (PINTU.half + 0.2), 0, p.at[1] - Math.sin(p.ry) * s * (PINTU.half + 0.2))]).toEqual([p.no, 'dinding luar'])
    }
  })
  test('ruas jalan ke tiap pintu tidak menabrak benda padat', () => {
    const ruas = HARAM_NAV.edges.filter((e) => e.kind === 'walk' && [e.a, e.b].some((q) => q.startsWith('pt_'))); expect(ruas.length).toBeGreaterThan(100)
    for (const e of ruas) {
      const a = NODE.get(e.a)!.pos, b = NODE.get(e.b)!.pos, y = FLOOR_Y[NODE.get(e.a)!.floor], k = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.25)
      for (let i = 0; i <= k; i++) { const x = a[0] + ((b[0] - a[0]) * i) / k, z = a[1] + ((b[1] - a[1]) * i) / k, why = blockedAt(x, y, z); if (why !== 'bangunan eskalator') expect([e.a, e.b, why]).toEqual([e.a, e.b, null]) }
    }
  })
  test('tiap pintu ada di daftar tujuan dan terhubung ke Mataf dan ke pelataran; pintu landai juga untuk kursi roda', () => {
    for (const p of PINTU_SAYAP) {
      const t = NAV_PLACES.find((q) => q.id === `pt_${p.no}`)!; expect(t.cat).toBe('Gerbang'); expect(!!t.access).toBe(p.landai)
      expect(findPath(HARAM_NAV, 'fahd_out', t.id)).not.toBeNull(); expect(findPath(HARAM_NAV, t.id, 'mataf_w')).not.toBeNull()
    }
  })
  test('ukuran di interior.json sama dengan lubang dinding dan petak fasad', () => {
    expect(ukuran.modul.pintu5).toMatchObject({ bentang: FASAD_W, garis: PINTU.half * 2, awal: PINTU.h }); expect(ukuran.modul.kanopi5.bentang).toBe(PINTU.kanopi)
  })
  test('modul pintu menggantikan satu petak jendela; pintu berdekatan berbagi satu kanopi', () => {
    const lantai = mainFacade([[MAIN_OUTER[10], MAIN_OUTER[11]]].map(([a, b]) => [a, b])).filter((m) => m.p[1] === 0)
    for (const p of PINTU_DINDING) for (const m of lantai) expect(Math.hypot(m.p[0] - p.at[0], m.p[2] - p.at[1])).toBeGreaterThan(2.4)
    expect(pintuMods()).toHaveLength(PINTU_DINDING.length + ESC_BLOCKS.length); expect(kanopiMods()).toHaveLength(PINTU_DINDING.length)
    const pasangan = PINTU_DINDING.filter((p) => lebarKanopi(p) !== PINTU.kanopi).map((p) => p.no); expect(pasangan).toEqual(['70', '71', '72', '73', '85', '86', '87', '88'])
  })
})
