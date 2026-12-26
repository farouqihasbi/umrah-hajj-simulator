import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { KANOPI, canopies, parkedCarts, roofSolids, solidGap, ticketBooth } from '../data/haramAtap'
import { HARAM_NAV_OPEN } from '../data/haramAccess'
import { NAV_PLACES } from '../data/haramNav'
import { findPath } from '../logic/navgraph'
import { ATAP_MODULES, type AtapModName } from '../render/haram/atapModules'
import { BAY, GOLF, LANE, LANE_LEN, LOKET, ROOF_Y, START_LINE, laneAt, laneNear } from './atap'
import { roofWells } from './haramEscalators'
import { HH, MAIN_OUTER, MINARETS, RING_OUTER, distPoly, inPoly } from './haram'
import { FLOOR_Y, navFloor } from './masaaUpper'
import { KURSI, LISTRIK, WUDU } from './layananHaram'
import { BLACK_STONE } from './world'

const onSlab = (x: number, z: number) => inPoly(x, z, MAIN_OUTER) && !inPoly(x, z, RING_OUTER) && !roofWells().some((w) => inPoly(x, z, w))
const node = new Map(HARAM_NAV_OPEN.nodes.map((n) => [n.id, n]))

describe('lantai atap Masjidil Haram', () => {
  test('tingginya sama dengan atap bangunan yang digambar, dan dikenali sebagai lantai navigasi sendiri', () => {
    expect(ROOF_Y).toBe(HH.main); expect(FLOOR_Y[3]).toBe(ROOF_Y); expect(navFloor(ROOF_Y + 0.05)).toBe(3)
  })

  test("lajur kereta golf: seluruh lebarnya di atas pelat, dan arah majunya selalu membuat Ka'bah berada di sebelah kiri (arah tawaf)", () => {
    let turn = 0
    for (let s = 0; s < LANE_LEN; s += 2) {
      const { p, ry } = laneAt(s), q = laneAt(s + 2).p
      for (const side of [-LANE.half, 0, LANE.half]) { const [x, z] = laneAt(s, side).p; expect({ s, side, on: onSlab(x, z) }).toEqual({ s, side, on: true }) }
      // sisi kiri arah maju (sin, cos) pada sumbu +X timur, +Z selatan ialah (cos, -sin); Ka'bah di (0, 0)
      expect(-p[0] * Math.cos(ry) + p[1] * Math.sin(ry)).toBeGreaterThan(20)
      turn += Math.atan2(p[0] * q[1] - p[1] * q[0], p[0] * q[0] + p[1] * q[1])
    }
    // tepat satu putaran, berlawanan arah jarum jam dilihat dari atas
    expect(turn).toBeLessThan(-6); expect(turn).toBeGreaterThan(-6.6)
  })

  test('garis awal putaran searah Hajar Aswad dan melintasi lajur kereta', () => {
    const dir = Math.atan2(BLACK_STONE[1], BLACK_STONE[0])
    for (const [x, z] of START_LINE) expect(Math.atan2(z, x)).toBeCloseTo(dir, 6)
    const [a, b] = START_LINE.map(([x, z]) => Math.hypot(x, z)); expect(b - a).toBeGreaterThan(LANE.off + LANE.half - 1)
  })

  test('benda padat berdiri di pelat, tidak di bukaan, tidak di lajur kereta, tidak menembus menara, dan tidak saling menembus', () => {
    const S = roofSolids()
    for (const s of S) {
      expect({ x: s.x, z: s.z, on: onSlab(s.x, s.z) }).toEqual({ x: s.x, z: s.z, on: true })
      expect(laneNear(s.x, s.z).d - Math.min(s.hw, s.hd)).toBeGreaterThan(LANE.half)
      for (const m of MINARETS) expect(solidGap(s, m.x, m.z)).toBeGreaterThan(2)
    }
    for (const [i, a] of S.entries()) for (const b of S.slice(i + 1)) if (Math.hypot(a.x - b.x, a.z - b.z) < 14) expect(solidGap(a, b.x, b.z)).toBeGreaterThan(Math.min(b.hw, b.hd) * 0.9)
  })

  test('kereta yang diparkir dan loket: di luar lajur, tidak saling bersentuhan, dan masih di atap', () => {
    const c = parkedCarts(); expect(c).toHaveLength(GOLF.parked)
    for (let i = 1; i < c.length; i++) expect(Math.hypot(c[i].p[0] - c[i - 1].p[0], c[i].p[2] - c[i - 1].p[2])).toBeGreaterThan(GOLF.w + 0.6)
    const k = ticketBooth(); expect(Math.min(...c.map((q) => Math.hypot(q.p[0] - k.p[0], q.p[2] - k.p[2])))).toBeGreaterThan(GOLF.w / 2 + LOKET.w / 2)
    expect(laneNear(...laneAt(BAY).p).d).toBeLessThan(0.01)
  })

  test('penaungan: satu di atas tiap bukaan tangga dan eskalator, tiangnya di luar bukaan', () => {
    const list = canopies(), wells = roofWells(); expect(list).toHaveLength(4)
    for (const { p, ry = 0 } of list) {
      expect(wells.some((w) => inPoly(p[0], p[2], w))).toBe(true)
      for (const i of [-1, 1]) for (const j of [-1, 1]) expect(onSlab(p[0] + Math.cos(ry) * KANOPI.px * i + Math.sin(ry) * KANOPI.pz * j, p[2] - Math.sin(ry) * KANOPI.px * i + Math.cos(ry) * KANOPI.pz * j)).toBe(true)
    }
  })

  test('jalur jalan kaki di atap: di atas pelat, bebas benda padat dan menara, dan hanya jalan ke tepi dalam yang menyeberangi lajur kereta', () => {
    const S = roofSolids(), bad = new Set<string>()
    for (const e of HARAM_NAV_OPEN.edges.filter((q) => q.kind === 'walk')) {
      const a = node.get(e.a)!, b = node.get(e.b)!
      if (a.floor !== 3 && b.floor !== 3) continue
      expect([e.a, a.floor, b.floor]).toEqual([e.a, 3, 3])
      const n = Math.ceil(Math.hypot(b.pos[0] - a.pos[0], b.pos[1] - a.pos[1]) / 0.5)
      for (let k = 0; k <= n; k++) {
        const x = a.pos[0] + ((b.pos[0] - a.pos[0]) * k) / n, z = a.pos[1] + ((b.pos[1] - a.pos[1]) * k) / n, id = `${e.a}-${e.b}`
        if (!onSlab(x, z)) bad.add(`${id} (di luar pelat)`)
        if (roofWells().some((w) => distPoly(x, z, w) < 0.45 && !/tgf|esd|lift/.test(id))) bad.add(`${id} (bukaan)`)
        if (S.some((s) => solidGap(s, x, z) < 0.5)) bad.add(`${id} (benda padat)`)
        if (MINARETS.some((m) => Math.hypot(m.x - x, m.z - z) < 5.6)) bad.add(`${id} (menara)`)
        if (laneNear(x, z).d < LANE.half && e.b !== 'atap_pandang') bad.add(`${id} (lajur kereta)`)
      }
    }
    expect([...bad]).toEqual([])
  })

  test('semua tujuan di atap terjangkau dari hotel; rute kursi roda memakai lift, tidak memakai tangga atau eskalator', () => {
    const roof = NAV_PLACES.filter((p) => node.get(p.id)!.floor === 3); expect(roof.length).toBeGreaterThanOrEqual(4)
    for (const p of roof) {
      expect(findPath(HARAM_NAV_OPEN, 'hotel', p.id), p.id).toBeTruthy()
      const w = findPath(HARAM_NAV_OPEN, 'hotel', p.id, { accessible: true })!
      expect(w, p.id).toContain('lift_fahd_2'); expect(w.some((id) => /^tgf_|^esd_.*_(naik|turun)_/.test(id))).toBe(false)
    }
  })

  test('modul atap: tiga tingkat detail yang makin ringan, muat di bola pembungkusnya, ukurannya sama dengan angka penataan', () => {
    const buf = readFileSync(join(import.meta.dir, '../../../public/assets/buildings/atap_haram.glb')), g = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'))
    const prims = (n: string): { indices: number; attributes: Record<string, number> }[] => g.meshes[g.nodes.find((q: { name: string }) => q.name === n).mesh].primitives
    const box = (n: string) => { const a = prims(n).map((p) => g.accessors[p.attributes.POSITION]); return [0, 1, 2].map((i) => [Math.min(...a.map((x) => x.min[i])), Math.max(...a.map((x) => x.max[i]))]) }
    const want: Record<AtapModName, [number, number, number]> = { at_kanopi: [KANOPI.w, KANOPI.h, KANOPI.d], at_kereta: [GOLF.w, GOLF.h, GOLF.d], at_loket: [LOKET.w, LOKET.h, LOKET.d],
      at_wudu: [WUDU.w, WUDU.h, WUDU.d], at_listrik: [LISTRIK.w, LISTRIK.h, LISTRIK.d], at_kursi: [KURSI.w, KURSI.h, KURSI.d] }
    expect(buf.length).toBeLessThan(230 * 1024)
    for (const n of Object.keys(ATAP_MODULES) as AtapModName[]) {
      const t = [0, 1, 2].map((l) => prims(`${n}_lod${l}`).reduce((s, p) => s + g.accessors[p.indices].count / 3, 0)), b = box(`${n}_lod0`), m = ATAP_MODULES[n]
      expect(t[0], n).toBeLessThan(2500); expect(t[1], n).toBeLessThan(t[0]); expect(t[2], n).toBeLessThan(t[1])
      b.forEach(([lo, hi], i) => expect(Math.abs(hi - lo - want[n][i]), `${n} sumbu ${i}`).toBeLessThan(0.1))
      expect(Math.hypot(b[0][1], Math.max(b[1][1] - m.cy, m.cy - b[1][0]), b[2][1]), n).toBeLessThanOrEqual(m.r + 1)
    }
  })
})
