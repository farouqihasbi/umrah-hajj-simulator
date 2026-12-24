import { describe, expect, test } from 'bun:test'
import { FAHD, HH, MAIN_OUTER, distPoly, floor2Columns, fromFahd, inPoly, toFahd, type Pt } from './haram'
import { ESC, ESC_BLOCKS, ESC_DOORS, ESC_RIDES, MAKKAH_RIDES, cutRuns, doorRuns, escBlockAt, escFoot, escFootprint, escNav, escNeck, escTop, onEscUpper } from './haramEscalators'
import { UPPER_H } from './haramStairs'
import { RIDES, levelOf } from './mall'
import { findPath } from '../logic/navgraph'
import { HARAM_NAV } from '../data/haramNav'
import { blockedAt } from '../data/haramObstacles'

const area = (p: Pt[]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0)) / 2

describe('dua bangunan eskalator Perluasan Raja Fahd', () => {
  test('satu blok di ujung selatan dan satu di ujung utara sayap, di luar dinding bangunan utama', () => {
    expect(ESC_BLOCKS.map((k) => k.id)).toEqual(['selatan', 'utara'])
    for (const k of ESC_BLOCKS) {
      const fp = escFootprint(k)
      for (const [x, z] of fp) { expect(inPoly(x, z, MAIN_OUTER)).toBe(false); expect(distPoly(x, z, MAIN_OUTER)).toBeGreaterThan(4.5) }
      // blok selatan di a positif (z dunia lebih besar), blok utara di a negatif
      expect(Math.sign(toFahd(fp[0][0], fp[0][1])[0])).toBe(k.side)
    }
    expect(escFootprint(ESC_BLOCKS[0])[0][1]).toBeGreaterThan(escFootprint(ESC_BLOCKS[1])[0][1])
  })
  test('tapak blok selatan mendekati bagian bangunan "tangga listrik" di peta (307 m², pusat ±(−85, 182)); tinggi 25 m', () => {
    const fp = escFootprint(ESC_BLOCKS[0]), c = [(fp[0][0] + fp[2][0]) / 2, (fp[0][1] + fp[2][1]) / 2]
    // tapak permainan persegi panjang pembungkus; di peta sudut-sudutnya terpotong
    expect(area(fp)).toBeGreaterThan(307); expect(area(fp)).toBeLessThan(307 * 1.1)
    expect(Math.hypot(c[0] + 85.4, c[1] - 181.6)).toBeLessThan(2)
    expect(ESC.h).toBe(25); expect(ESC.h).toBeGreaterThan(HH.main)
  })
  test('leher jembatan dan pintunya berada di sumbu tiga kubah, di antara dua deret tiang lantai atas', () => {
    expect(new Set(FAHD.domes.map((d) => d[1])).size).toBe(1)
    expect(ESC.axis).toBe(FAHD.domes[0][1])
    const cols = floor2Columns()
    ESC_DOORS.forEach((p, i) => {
      const k = ESC_BLOCKS[i], [a, b] = toFahd(p[0], p[1])
      expect(distPoly(p[0], p[1], MAIN_OUTER)).toBeLessThan(0.05)
      expect(Math.abs(b - ESC.axis)).toBeLessThan(0.05); expect(Math.abs(a - k.wall)).toBeLessThan(0.3)
      // jalur dari pintu ke kubah terdekat bebas tiang (tiang terdekat lebih dari setengah lebar pintu + jari-jari tiang)
      const dome = fromFahd(k.side * 20, ESC.axis)
      for (let t = 0; t <= 1; t += 0.02) { const x = p[0] + (dome[0] - p[0]) * t, z = p[1] + (dome[1] - p[1]) * t; expect(Math.min(...cols.map((c) => Math.hypot(c[0] - x, c[1] - z)))).toBeGreaterThan(ESC.door + 0.4) }
      // leher menyambung dinding sayap ke muka dalam blok
      const neck = escNeck(k)
      expect(Math.hypot(neck[1][0] - neck[0][0], neck[1][1] - neck[0][1])).toBeCloseTo((k.a0 - k.wall) * k.side, 5)
      expect((k.a0 - k.wall) * k.side).toBeGreaterThan(5); expect((k.a0 - k.wall) * k.side).toBeLessThan(8)
    })
    // pintu memotong dinding selebar 2 × ESC.door, sisanya tetap berdinding
    const loop = MAIN_OUTER.map((a, i): [Pt, Pt] => [a, MAIN_OUTER[(i + 1) % MAIN_OUTER.length]]), len = (rs: [Pt, Pt][]) => rs.reduce((s, [a, b]) => s + Math.hypot(b[0] - a[0], b[1] - a[1]), 0)
    expect(len(loop) - len(cutRuns(loop, ESC_DOORS, ESC.door))).toBeCloseTo(2 * 2 * ESC.door, 3)
    for (const [a, b] of doorRuns()) expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeCloseTo(2 * ESC.door, 5)
  })
  test('empat lajur eskalator per blok: dua naik, dua turun, miring 30°, dari lantai dasar ke lantai atas, di dalam tapak', () => {
    expect(ESC_RIDES).toHaveLength(8)
    for (const k of ESC_BLOCKS) {
      const rides = ESC_RIDES.filter((r) => r.block === k.id), fp = escFootprint(k)
      expect(rides.filter((r) => r.level === 0)).toHaveLength(2); expect(rides.filter((r) => r.level === 1)).toHaveLength(2)
      expect(escFoot(k)).toBeGreaterThan(k.b0 + 2); expect(escTop(k) + ESC.land + ESC.wallT).toBeCloseTo(k.b1, 5)
      for (const r of rides) {
        const run = Math.hypot(r.to[0] - r.from[0], r.to[2] - r.from[2]), rise = Math.abs(r.to[1] - r.from[1])
        expect(rise).toBeCloseTo(UPPER_H, 5); expect((Math.atan2(rise, run) * 180) / Math.PI).toBeCloseTo(30, 3)
        expect(levelOf(r.from[1])).toBe(r.level); expect(levelOf(r.to[1])).toBe(1 - r.level)
        for (const p of [r.from, r.to]) expect(inPoly(p[0], p[2], fp)).toBe(true)
        // pijakan berada di dalam blok dan memuat titik setengah meter sebelum ujung naik
        const cx = (r.on[0] + r.on[1]) / 2, cz = (r.on[2] + r.on[3]) / 2
        expect(inPoly(cx, cz, fp)).toBe(true); expect(Math.hypot(cx - r.from[0], cz - r.from[2])).toBeCloseTo(0.5, 5)
        // ujung turun lajur lain tidak jatuh di pijakan ini (tidak langsung terbawa lagi)
        for (const o of rides.filter((q) => q !== r)) expect(o.to[0] > r.on[0] && o.to[0] < r.on[1] && o.to[2] > r.on[2] && o.to[2] < r.on[3]).toBe(false)
      }
      // lajur muat di antara inti/galeri dan dinding luar
      expect(ESC.lanes[0] - ESC.lane / 2).toBeGreaterThan(ESC.gallery + 0.2); expect(ESC.lanes[3] + ESC.lane / 2).toBeLessThan(k.width - ESC.wallT + 0.01)
      for (let i = 1; i < ESC.lanes.length; i++) expect(ESC.lanes[i] - ESC.lanes[i - 1]).toBeGreaterThan(ESC.lane + 0.29)
    }
    // eskalator dalam (penempatan simulasi) tetap ada bersama delapan lajur baru
    expect(MAKKAH_RIDES).toHaveLength(RIDES.filter((r) => r.zone === 'makkah').length + 8)
  })
  test('tapak blok dikenali, lantai atasnya hanya bordes, galeri dan jembatan; NPC tidak boleh menempati tapak blok', () => {
    for (const k of ESC_BLOCKS) {
      const p = escNav(k), mid = fromFahd(k.a0 + k.side * k.width / 2, (k.b0 + k.b1) / 2)
      expect(escBlockAt(mid[0], mid[1])).toBe(k); expect(escBlockAt(p.cornerA[0], p.cornerA[1])).toBeNull()
      for (const q of [p.up1, p.dn1, p.land, p.gallery]) expect(onEscUpper(q[0], q[1])).toBe(true)
      // di atas sumur eskalator tidak ada lantai
      const well = fromFahd(k.a0 + k.side * ESC.lanes[1], (escFoot(k) + escTop(k)) / 2)
      expect(onEscUpper(well[0], well[1])).toBe(false)
      expect(blockedAt(mid[0], 0, mid[1])).toBe('bangunan eskalator')
    }
  })
  test('rute dari pelataran naik lewat tiap bangunan eskalator sampai ke bawah kubah tengah, dan turun lagi', () => {
    const kind = (path: string[]) => path.slice(1).map((b, i) => HARAM_NAV.edges.find((e) => (e.a === path[i] && e.b === b) || (!e.oneWay && e.a === b && e.b === path[i]))!.kind)
    for (const [from, id] of [['plaza', 'selatan'], ['umrah_out', 'utara']] as const) {
      const up = findPath(HARAM_NAV, `esk_${id}_depan`, 'lt2_kubah')!, down = findPath(HARAM_NAV, 'lt2_kubah', `esk_${id}_depan`)!
      expect(up).toContain(`esk_${id}_naik_1`); expect(kind(up).filter((x) => x !== 'walk')).toEqual(['escalator'])
      expect(down).toContain(`esk_${id}_turun_0`); expect(kind(down).filter((x) => x !== 'walk')).toEqual(['escalator'])
      // dari gerbang/pelataran terdekat, bangunan eskalator terjangkau dengan berjalan kaki
      expect(kind(findPath(HARAM_NAV, from, `esk_${id}_depan`)!).every((x) => x === 'walk')).toBe(true)
    }
  })
})
