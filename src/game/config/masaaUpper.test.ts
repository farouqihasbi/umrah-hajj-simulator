import { MATAF_Y } from './turunMataf'
import { describe, expect, test } from 'bun:test'
import { GATES, HH, MAIN_EAST, distSeg } from './haram'
import { BUKAAN_TIMUR } from './pintuMasaa'
import { HEADROOM, UPPER_H } from './haramStairs'
import { levelOf } from './mall'
import { ANNEX, ANNEXES, ANNEX_DECK, ANNEX_LIFT, FLOOR_Y, MASAA_RIDES, MASAA_UP, MASAA_UP_CEIL, SAI_TURN_UP, UP_BOX, annex, annexEnd, annexLane, annexLift, annexMouth, annexNav, annexRails, annexTop, annexZ, floorAt, holeRails, inAnnex, inUpHole, navFloor, onMasaaUpper, saiAimUpper, upHoles } from './masaaUpper'
import { MASAA, MASAA_MID_X, fromMasaa, toMasaa } from './world'
import { HARAM_ACCESS, HARAM_NAV_OPEN, zoneOfNode } from '../data/haramAccess'
import { HARAM_NAV, NAV_PLACES } from '../data/haramNav'
import { saiGoal, saiSteer } from '../data/saiCrowd'
import { END_EPS, TOTAL_TRIPS, newSai, stepSai } from '../logic/sai'
import { findPath, guide } from '../logic/navgraph'
import { BAY_Z, CEIL_H, WEST_END, Z_NORTH, Z_SOUTH, edgeColumns, shellBoxes, shellRuns, upperCeiling, upperEdgeColumns, upperInnerWalls, upperWallRuns } from '../render/haram/masaaModules'
import { petakMasaa } from '../render/haram/fasadMasaa'
import { SAI_CFG } from '../state/ritual'

const byId = new Map(HARAM_NAV.nodes.map((n) => [n.id, n]))

describe("lantai satu Mas'a", () => {
  test('tinggi: di atas plafon lantai dasar 11,75 m, ruang setinggi 8,5 m, masih di bawah atap; berbeda dari lantai atas masjid', () => {
    expect(MASAA_UP.y).toBeGreaterThan(CEIL_H + 0.36 + MASAA_UP.slab); expect(MASAA_UP.y - CEIL_H).toBeCloseTo(1, 5)
    expect(MASAA_UP.h).toBe(8.5); expect(MASAA_UP_CEIL).toBeLessThan(HH.masaa); expect(MASAA_UP.y).toBeGreaterThan(UPPER_H + 2)
    expect(FLOOR_Y).toEqual([0, UPPER_H, MASAA_UP.y, HH.main, MATAF_Y, UPPER_H / 2, (UPPER_H + HH.main) / 2])
    // lantai navigasi dari ketinggian: pemain berdiri 0,05 m di atas tiap lantai
    expect([0.05, UPPER_H + 0.05, MASAA_UP.y + 0.05].map(navFloor)).toEqual([0, 1, 2]); expect(navFloor(UPPER_H + 0.8)).toBe(1)
    expect(FLOOR_Y.map(navFloor)).toEqual([0, 1, 2, 3, 4, 5, 6]); expect(levelOf(MASAA_UP.y)).toBe(1)
  })
  test('pelat menutup seluruh Mas\'a sampai dindingnya, dengan bukaan bundar di atas Safa (besar) dan Marwah (lebih kecil)', () => {
    expect([UP_BOX.z0, UP_BOX.z1]).toEqual([Z_NORTH - 0.5, Z_SOUTH + 0.5]); expect([UP_BOX.x0, UP_BOX.x1]).toEqual([MASAA.x0 - 0.5, MASAA.x1 + 0.5])
    // sisi barat pelat bertemu dinding lantai atas masjid (yang sudah punya tabrakan) dan dinding luar di utaranya
    expect(MAIN_EAST.map((p) => Math.round(toMasaa(...p)[0]))).toEqual([MASAA.x0, MASAA.x0]); expect(toMasaa(...MAIN_EAST[1])[1]).toBeCloseTo(WEST_END, 0)
    expect(MASAA_UP.safa.r).toBeGreaterThan(MASAA_UP.marwah.r)
    for (const h of [MASAA_UP.safa, MASAA_UP.marwah]) { expect(h.z - h.r).toBeGreaterThan(UP_BOX.z0 + 0.4); expect(h.z + h.r).toBeLessThan(UP_BOX.z1 - 0.4); expect(h.r).toBeLessThan((MASAA.x1 - MASAA.x0) / 2 - 8) }
    // bukit berada di bawah bukaannya: titik tengah bukit (5,5 m di belakang titik ujung) ada di dalam lingkaran
    expect(inUpHole(MASAA_MID_X, MASAA.safaZ + 5.5)).toBe(true); expect(inUpHole(MASAA_MID_X, MASAA.marwahZ - 5.5)).toBe(true)
    expect(upHoles()).toHaveLength(2); expect(holeRails()).toHaveLength(48)
    for (const [a] of holeRails()) expect(inUpHole(a[0], a[1])).toBe(false)
    expect(onMasaaUpper(...fromMasaa(MASAA_MID_X, 0))).toBe(true); expect(onMasaaUpper(...fromMasaa(MASAA_MID_X, MASAA_UP.safa.z))).toBe(false); expect(onMasaaUpper(...fromMasaa(MASAA.x1 + 30, 0))).toBe(false)
  })
  test("sa'i di lantai satu terhitung sama: batas tiba di kedua ujung bisa dicapai tanpa masuk bukaan, dan jalan otomatis tidak diarahkan ke dalam bukaan", () => {
    const L = MASAA.safaZ - MASAA.marwahZ, safaLine = MASAA.safaZ - END_EPS * L, marwahLine = MASAA.marwahZ + END_EPS * L
    // garis "tiba" di ujung Safa berada sebelum tepi bukaan; di ujung Marwah lajur selebar 5 m dari tengah tidak menyentuh bukaan
    expect(MASAA_UP.safa.z - MASAA_UP.safa.r).toBeGreaterThan(safaLine + 3); expect(SAI_TURN_UP).toBeGreaterThan(safaLine + 2); expect(SAI_TURN_UP).toBeLessThan(MASAA_UP.safa.z - MASAA_UP.safa.r - 1)
    expect(MASAA_UP.marwah.z + MASAA_UP.marwah.r).toBeLessThan(marwahLine - 3)
    for (const h of ['marwah', 'safa'] as const) { const [x, z] = saiGoal(h); expect(inUpHole(x, saiAimUpper(z))).toBe(false) }
    // tujuh lintasan dengan jalan otomatis yang ditahan di depan bukaan: hitungan selesai, dan pemain tidak pernah berada di dalam bukaan
    let s = newSai(), x = MASAA_MID_X - 5, z = SAI_TURN_UP, steps = 0, inHole = 0
    while (!s.done && steps++ < 60000) {
      const aim = saiSteer(s.heading, x, z), az = saiAimUpper(aim[1]), dx = aim[0] - x, dz = az - z, d = Math.hypot(dx, dz) || 1, v = 0.12
      x += (dx / d) * Math.min(v, d); z += (dz / d) * Math.min(v, d)
      if (inUpHole(x, z)) inHole++
      s = stepSai(s, x, z, 0.1, SAI_CFG).state
    }
    expect(s.trips).toBe(TOTAL_TRIPS); expect(inHole).toBe(0)
  })
  test('bangunan naik: di luar dinding timur, miring 30°, bordes di lantai satu, pintu di antara dua tiang; letaknya di titik gerbang dari sumber', () => {
    expect(ANNEXES.map((k) => k.kind)).toEqual(['eskalator', 'tangga'])
    for (const k of ANNEXES) {
      const [a, b] = annexZ(k), lo = Math.min(annexTop(k), annexEnd(k)), hi = Math.max(annexTop(k), annexEnd(k))
      expect(Math.atan2(MASAA_UP.y, Math.abs(annexTop(k) - k.foot))).toBeCloseTo(Math.PI / 6, 6)
      expect(ANNEX.x0).toBe(UP_BOX.x1); expect(a).toBeGreaterThan(UP_BOX.z0 - 0.6); expect(b).toBeLessThan(UP_BOX.z1)
      // pintu berada di sepanjang bordes dan tidak tertutup tiang tepi (tiap 8 m)
      expect(k.door - ANNEX.door).toBeGreaterThan(lo + 0.3); expect(k.door + ANNEX.door).toBeLessThan(hi - 0.3)
      for (const c of upperEdgeColumns()) expect(Math.abs(c.p[2] - k.door)).toBeGreaterThan(ANNEX.door + 0.7)
      // kedua lajur muat di dalam bangunan, dan ruang depan di kaki cukup untuk berbalik
      expect(ANNEX.mid - ANNEX_DECK / 2).toBeGreaterThan(ANNEX.x0 + 1); expect(ANNEX.mid + ANNEX_DECK / 2).toBeLessThan(ANNEX.x1 - ANNEX.wallT - 1)
      expect(Math.abs(annexMouth(k) - k.foot)).toBeGreaterThanOrEqual(5); expect(ANNEX.h).toBeGreaterThan(MASAA_UP.y + HEADROOM + 1)
      // lajur naik di kanan arah naik
      expect((annexLane(k, true) - ANNEX.mid) * -k.dir).toBeGreaterThan(0)
      // tidak menutup gerbang timur Mas'a (bukaan ±5 m dan pilarnya 3,5 m)
      for (const g of GATES.filter((q) => q.on === 'masaa')) { const gz = toMasaa(...g.pos)[1]; expect(gz + 8.5 < a || gz - 8.5 > b).toBe(true) }
    }
    // titik gerbang dari sumber: kedua titik Gerbang 16 Al-Arqam (UmrahCore dan OpenStreetMap) kurang dari 3 m dari muka masuk bangunan eskalator; Gerbang 25 Marwah kurang dari 6 m dari muka masuk tangga
    for (const p of [[158.6, 2.4], [160.3, -0.3]] as [number, number][]) { const [x, z] = toMasaa(...p); expect(Math.abs(z - annexMouth(annex('arqam')))).toBeLessThan(3); expect(x > ANNEX.x0 && x < ANNEX.x1 + 0.2).toBe(true) }
    const g25 = toMasaa(122.0, -309.4), mw = annex('marwah'); expect(Math.hypot(g25[0] - ANNEX.mid, g25[1] - annexMouth(mw))).toBeLessThan(6)
  })
  test('dinding timur dibuka hanya selebar pintunya (lantai satu, pintu bernomor, Pintu 15); dinding lain utuh dari tanah sampai atap', () => {
    const boxes = shellBoxes()
    // di luar bukaan yang terdaftar setiap ruas tertutup penuh dari tanah sampai atap
    const holes = [...BUKAAN_TIMUR, ...ANNEXES.map((k) => [k.door - ANNEX.door, k.door + ANNEX.door, MASAA_UP.y, MASAA_UP.y + ANNEX.doorH])]
    for (const [a, b] of shellRuns()) for (let i = 0; i < 400; i++) for (const y of [0.5, 3, 6, 11, 14, 20, 29]) {
      const t = (i + 0.5) / 400, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, hole = x === UP_BOX.x1 && holes.some(([z0, z1, y0, y1]) => z > z0 && z < z1 && y > y0 && y < y1)
      expect({ x, z, y, shut: boxes.some((q) => distSeg(x, z, ...q.run) < 1e-6 && y >= q.y0 && y <= q.y1) }).toEqual({ x, z, y, shut: !hole })
    }
    const closed = (z: number, y: number) => boxes.some((b) => b.run[0][0] === UP_BOX.x1 && b.run[1][0] === UP_BOX.x1 && z >= Math.min(b.run[0][1], b.run[1][1]) && z <= Math.max(b.run[0][1], b.run[1][1]) && y >= b.y0 && y <= b.y1)
    for (const k of ANNEXES) {
      expect(closed(k.door, MASAA_UP.y + 1.7)).toBe(false); expect(closed(k.door, MASAA_UP.y - 1)).toBe(true); expect(closed(k.door, MASAA_UP.y + ANNEX.doorH + 0.5)).toBe(true)
      expect(closed(k.door + ANNEX.door + 0.5, MASAA_UP.y + 1.7)).toBe(true); expect(closed(k.door - ANNEX.door - 0.5, MASAA_UP.y + 1.7)).toBe(true)
      // petak fasad luar dan dinding dalam lantai satu tidak menutup pintu
      // dinding luar di balik bangunan naik tidak dilapisi fasad, jadi pintu lantai satunya tidak tertutup
      const [a, b] = annexZ(k); for (const m of petakMasaa()) if (m.ry === Math.PI / 2 && m.p[0] === MASAA.x1 + 0.5) expect(m.p[2] > a && m.p[2] < b).toBe(false)
      for (const [p, q] of upperWallRuns()) if (p[0] === UP_BOX.x1 && q[0] === UP_BOX.x1) expect(k.door < Math.min(p[1], q[1]) || k.door > Math.max(p[1], q[1])).toBe(true)
    }
    expect(closed(0, MASAA_UP.y + 1.7)).toBe(true)
  })
  test('modul lantai satu: tiang segaris tiang lantai dasar, plafon serapat lantai dasar pada 21,25 m, dinding di keempat sisi', () => {
    const zs = new Set(edgeColumns().map((c) => c.p[2]))
    for (const c of upperEdgeColumns()) { expect(c.p[1]).toBe(MASAA_UP.y); expect((c.p[2] - (Z_NORTH + 6)) % BAY_Z).toBe(0); expect(Math.abs(Math.abs(c.p[0]) - (MASAA.x1 - 0.9))).toBeLessThan(1e-9) }
    expect([...zs].every((z) => upperEdgeColumns().some((c) => c.p[2] === z))).toBe(true)
    // tinggi tiang (11,15 m di lantai dasar) dipendekkan sampai bawah balok plafon lantai satu
    expect(MASAA_UP.y + (CEIL_H - 0.6) * upperEdgeColumns()[0].s![1]).toBeCloseTo(MASAA_UP_CEIL - 0.6, 6)
    for (const m of upperCeiling()) expect(m.p[1] + CEIL_H).toBeCloseTo(MASAA_UP_CEIL, 6)
    for (const m of upperInnerWalls()) { expect(m.p[1]).toBe(MASAA_UP.y); expect(m.s![1] * CEIL_H).toBeCloseTo(MASAA_UP.h, 6) }
  })
  test('eskalator Al-Arqam: satu lajur naik dan satu turun, dari lantai dasar ke lantai satu, tanpa saling mendarat di pijakan', () => {
    expect(MASAA_RIDES.map((r) => [r.annex, r.up, r.level])).toEqual([['arqam', true, 0], ['arqam', false, 1]])
    const k = annex('arqam')
    for (const r of MASAA_RIDES) {
      const lo = r.up ? r.from : r.to, hi = r.up ? r.to : r.from
      expect(lo[1]).toBeCloseTo(0.05, 6); expect(hi[1]).toBeCloseTo(MASAA_UP.y + 0.05, 6); expect(levelOf(r.from[1])).toBe(r.level); expect(navFloor(hi[1])).toBe(2)
      expect(Math.atan2(hi[1] - lo[1], Math.hypot(hi[0] - lo[0], hi[2] - lo[2]))).toBeCloseTo(Math.PI / 6, 6)
      expect(toMasaa(lo[0], lo[2])[1]).toBeCloseTo(k.foot, 6); expect(toMasaa(hi[0], hi[2])[0]).toBeCloseTo(annexLane(k, r.up), 6)
      // pijakan berada di lantai tempat naik dan di dalam bangunan; ujung lintasan berada di luar pijakan mana pun
      const [px, pz] = toMasaa((r.on[0] + r.on[1]) / 2, (r.on[2] + r.on[3]) / 2); expect(inAnnex(px, pz)).toBe(true)
      for (const o of MASAA_RIDES) expect(o.to[0] > r.on[0] && o.to[0] < r.on[1] && o.to[2] > r.on[2] && o.to[2] < r.on[3]).toBe(false)
      // puncak berada di bordes, dan lintasan naik sa'i tidak menyentuh pijakan: seluruh bangunan di luar lintasan
      expect(onMasaaUpper(hi[0], hi[2])).toBe(true); expect(px).toBeGreaterThan(SAI_CFG.x1)
    }
  })
  test('lift Al-Arqam dan Marwah: poros di dalam bangunannya, tidak menyentuh bidang miring, pintu ke bordes, dan jalur lantai dasarnya bebas', () => {
    for (const k of ANNEXES) {
      const l = annexLift(k), [lx, lz] = toMasaa(...l.at), o = ANNEX_LIFT.out, [sx, sz] = toMasaa(...l.stand), [za, zb] = annexZ(k)
      expect(lx - o).toBeGreaterThan(ANNEX.mid + ANNEX_DECK / 2 + 0.4); expect(lx + o).toBeLessThan(ANNEX.x1 - ANNEX.wallT)
      // muka poros tepat di tepi bordes dan titik tunggunya di atas bordes; di lantai dasar titik yang sama berada di bawah bordes
      expect(lz + k.dir * o).toBeCloseTo(annexTop(k), 6); expect(Math.hypot(...l.door)).toBeCloseTo(1, 6); expect(sx).toBeCloseTo(lx, 6); expect(onMasaaUpper(...l.stand)).toBe(true); expect(MASAA_UP.y - MASAA_UP.slab).toBeGreaterThan(HEADROOM)
      expect(ANNEX.h).toBeGreaterThan(MASAA_UP.y + 3.2 + 0.4)
      // pagar bordes terbuka tepat di bidang miring dan di depan pintu lift
      const railed = (x: number) => annexRails().some(([p, q]) => x > p && x < q)
      expect(railed(ANNEX.mid)).toBe(false); expect(railed(lx)).toBe(false); expect(railed(ANNEX.x0 + 1)).toBe(true); expect(railed((ANNEX.mid + ANNEX_DECK / 2 + lx - o) / 2)).toBe(true)
      // jalur lantai dasar: di dalam bangunan, 0,4 m dari poros, dan di bawah bidang miring hanya bila ruang kepalanya cukup
      const n = annexNav(k), way = [n.front, n.side0, n.side1, n.under, n.lift].map((p) => toMasaa(...p))
      for (let i = 1; i < way.length; i++) for (let j = 0; j <= 60; j++) {
        const x = way[i - 1][0] + ((way[i][0] - way[i - 1][0]) * j) / 60, z = way[i - 1][1] + ((way[i][1] - way[i - 1][1]) * j) / 60, up = (z - k.foot) * k.dir, at = `${k.id} ${x.toFixed(1)},${z.toFixed(1)}`
        if (z > za && z < zb) { expect({ at, ok: x < ANNEX.x1 - ANNEX.wallT - 0.4 && x > ANNEX.x0 + 1.2 + 0.4 }).toEqual({ at, ok: true }) }
        expect({ at, shaft: Math.abs(x - lx) < o + 0.4 && Math.abs(z - lz) < o + 0.4 }).toEqual({ at, shaft: false })
        if (up > -0.5 && Math.abs(x - ANNEX.mid) < ANNEX_DECK / 2 + 0.4) expect({ at, head: up * Math.tan(Math.PI / 6) - 0.6 > HEADROOM }).toEqual({ at, head: true })
      }
      expect(sz * k.dir).toBeGreaterThan(annexTop(k) * k.dir)
    }
  })
  test('lantai pemain di dalam kabin yang bergerak: hanya dasar atau lantai satu, tidak pernah "lantai atas" masjid', () => {
    for (const k of ANNEXES) for (let y = 0; y <= MASAA_UP.y; y += 0.25) expect(floorAt(...annexLift(k).at, y)).toBe(y > MASAA_UP.y / 2 ? 2 : 0)
    expect(floorAt(...fromMasaa(MASAA_MID_X, 0), MASAA_UP.y + 0.05)).toBe(2)
    // di luar Mas'a (teras dan ruang salat lantai atas) tetap menurut ketinggian
    expect(floorAt(-90, 22.5, UPPER_H)).toBe(1); expect(floorAt(...fromMasaa(MASAA.x0 - 3, 0), UPPER_H)).toBe(1)
  })
  test('navigasi: lantai satu punya nomor lantai sendiri, tujuannya terjangkau lewat eskalator Al-Arqam atau tangga Marwah, dan zonanya terbuka', () => {
    const up = HARAM_NAV.nodes.filter((n) => n.floor === 2)
    expect(up.length).toBeGreaterThanOrEqual(12)
    for (const n of up) { expect({ id: n.id, on: onMasaaUpper(n.pos[0], n.pos[1]) }).toEqual({ id: n.id, on: true }); expect(zoneOfNode(n)).toBe('masaa1') }
    expect(HARAM_ACCESS.find((z) => z.id === 'masaa1')!.open).toBe(true)
    // kursi roda: naik lewat lift di bangunan terdekat, tanpa eskalator, tangga atau ramp
    const wheelUp = findPath(HARAM_NAV_OPEN, 'safa', 'safa_1', { accessible: true })!, wheelDown = findPath(HARAM_NAV_OPEN, 'marwah_1', 'marwah', { accessible: true })!
    expect(wheelUp).toContain('arqam_lift0'); expect(wheelUp).toContain('arqam_lift1'); expect(wheelDown).toContain('tangga_marwah_lift1'); expect(wheelDown).toContain('tangga_marwah_lift0')
    for (const r of [wheelUp, wheelDown]) expect(r.some((id) => /_naik|_turun|^tangga_[01]$|^ramp_/.test(id))).toBe(false)
    for (const id of ['arqam_lift0', 'tangga_marwah_lift0']) expect(NAV_PLACES.find((q) => q.id === id)!.access).toBe(true)
    const safa = findPath(HARAM_NAV_OPEN, 'safa', 'safa_1')!, marwah = findPath(HARAM_NAV_OPEN, 'marwah_1', 'marwah')!
    expect(safa).toContain('arqam_naik1'); expect(safa).toContain('pm_13'); expect(marwah).toContain('tangga_marwah')
    // eskalator searah: turun dari lantai satu lewat lajur turun, tidak pernah melawan arah
    const down = findPath(HARAM_NAV_OPEN, 'safa_1', 'arqam')!
    expect(down).toContain('arqam_turun1'); expect(down).not.toContain('arqam_naik0')
    // simpul lantai dasar bangunan naik berada di luar dinding Mas'a dan di luar tapak bangunannya (kecuali pijakan di ruang depan)
    for (const k of ANNEXES) { const p = annexNav(k), f = toMasaa(...p.front); expect(f[0]).toBeGreaterThan(ANNEX.x0); expect(inAnnex(f[0], f[1])).toBe(false) }
    // ruas jalan kaki lantai satu tidak melewati bukaan bundar
    for (const e of HARAM_NAV.edges.filter((q) => q.kind === 'walk')) {
      const a = byId.get(e.a)!, b = byId.get(e.b)!
      if (a.floor !== 2) continue
      for (let i = 0; i <= 40; i++) { const [x, z] = toMasaa(a.pos[0] + ((b.pos[0] - a.pos[0]) * i) / 40, a.pos[1] + ((b.pos[1] - a.pos[1]) * i) / 40); expect({ e: `${e.a}-${e.b}`, hole: inUpHole(x, z) }).toEqual({ e: `${e.a}-${e.b}`, hole: false }) }
    }
    // pemain di lantai atas masjid (lantai 1) tidak pernah dipandu dari simpul lantai satu Mas'a (lantai 2), dan sebaliknya
    const [wx, wz] = fromMasaa(MASAA.x0 - 3, 0), g1 = guide(HARAM_NAV_OPEN, wx, wz, 1, 'balkon')
    expect(g1 && !g1.arrived && g1.guidance.path.every((id) => byId.get(id)!.floor !== 2)).toBe(true)
  })
})
