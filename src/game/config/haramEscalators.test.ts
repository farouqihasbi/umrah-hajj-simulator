import { MASAA_RIDES } from './masaaUpper'
import { describe, expect, test } from 'bun:test'
import { FAHD, FAHD_ESC, FAHD_HALL, TIANG_ESC, GATES, HH, MAIN_OUTER, RING_OUTER, distPoly, floor2Columns, fromFahd, hallColumns, inPoly, nearFahdEsc, toFahd, type Pt } from './haram'
import { DOWN_RIDES, KA_RIDES, ESC, ESC_BLOCKS, ESC_DOORS, ESC_RIDES, ALL_ESC, INNER_ESC, MID_ESC, MEZ_DOORS, INNER_FOOT, INNER_RIDES, ROOF_RIDES, INNER_WELL, MAKKAH_RIDES, innerAt, innerFoot, innerTop, luarNav, pijak, cutRuns, inInnerWell, innerEscHeight, innerLane, innerNav, innerRails, innerWell, doorRuns, escBlockAt, escFoot, escFootprint, escNav, escNeck, escTop, onEscUpper } from './haramEscalators'
import { HEADROOM, INCLINES, SLAB_T, TURUN_BASEMEN, UPPER_H, holeRails, rect, slopeOf } from './haramStairs'
import { MEZ, MEZ2_Y, MEZ_Y, bordesBelok, bordesLuar, climbFloor, inBordesLuar, inMezanin, mezanin, tanggaLuar } from './fahd'
import { RIDES, levelOf } from './mall'
import { findPath } from '../logic/navgraph'
import { HARAM_NAV } from '../data/haramNav'
import { blockedAt } from '../data/haramObstacles'
import { FACILITIES, FACILITY_SIZE } from '../data/haramFacilities'

const distSegPt = (p: Pt, a: Pt, b: Pt) => { const vx = b[0] - a[0], vz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vz) / (vx * vx + vz * vz))); return Math.hypot(p[0] - a[0] - t * vx, p[1] - a[1] - t * vz) }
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
    ESC_DOORS.slice(0, ESC_BLOCKS.length).forEach((p, i) => {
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
    expect(len(loop) - len(cutRuns(loop, ESC_DOORS, ESC.door))).toBeCloseTo(ESC_DOORS.length * 2 * ESC.door, 3); expect(ESC_DOORS).toHaveLength(ESC_BLOCKS.length + 4)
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
    // delapan lajur eskalator dalam (dua ruas di tiap sisi Gerbang Raja Fahd) bersama delapan lajur kedua blok; daftar mal tidak lagi memuat eskalator Makkah
    expect(MAKKAH_RIDES).toHaveLength(INNER_RIDES.length + ROOF_RIDES.length + 8 + MASAA_RIDES.length + DOWN_RIDES.length + KA_RIDES.length); expect(KA_RIDES).toHaveLength(16); expect(DOWN_RIDES).toHaveLength(10); expect(ROOF_RIDES).toHaveLength(8); expect(INNER_RIDES).toHaveLength(8); expect(MASAA_RIDES).toHaveLength(2)
    expect(RIDES.some((r) => r.zone === 'makkah')).toBe(false)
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

describe('eskalator dalam di kedua sisi Gerbang Raja Fahd: dua ruas lewat mezanin', () => {
  const gate = toFahd(...GATES.find((g) => g.id === 'fahd')!.pos), LANTAI = [...INNER_ESC, ...MID_ESC]
  test('ruas pertama naik ke arah gerbang, ruas kedua berbalik; sumbu dan ujungnya di mezanin menurut peta, kemiringan 30°, bertumpuk sampai atap', () => {
    expect(ALL_ESC).toHaveLength(8); expect(Math.abs(gate[0])).toBeLessThan(1)
    for (const s of [1, -1] as const) {
      const [a, b, a2, b2] = ALL_ESC.filter((g) => g.side === s)
      // way 948830323, 948830326 (selatan) dan 948830338, 948830322 (utara)
      const peta = s > 0 ? { b: [15.1, 10.8], u: 34 } : { b: [16.7, 12.4], u: 35.9 }
      expect(Math.abs(a.b - peta.b[0])).toBeLessThan(0.25); expect(Math.abs(b.b - peta.b[1])).toBeLessThan(0.25); expect(Math.abs(FAHD_ESC.edge - peta.u)).toBeLessThan(1.1)
      expect([a.dir, b.dir, a2.dir, b2.dir]).toEqual([-1, 1, -1, 1]); expect([a2.b, b2.b]).toEqual([a.b, b.b])
      expect([a.y0, a.y1, b.y0, b.y1, a2.y0, a2.y1, b2.y0, b2.y1]).toEqual([0, MEZ_Y, MEZ_Y, UPPER_H, UPPER_H, MEZ2_Y, MEZ2_Y, HH.main])
      // badan kedua ruas tidak bersentuhan
      expect(a.b - b.b).toBeGreaterThan(2 * (FAHD_ESC.half + FAHD_ESC.lane / 2) + 0.4)
      for (const g of [a, b]) for (const u of [innerFoot(g), innerTop(g), INNER_FOOT + 3]) expect(inPoly(...innerAt(g, u, g.b), FAHD_HALL)).toBe(true)
    }
    expect(Math.atan2(FAHD_ESC.rise, FAHD_ESC.run)).toBeCloseTo(Math.PI / 6, 9)
  })
  test('tiap ruas sepasang lajur: lajur naik di kanan arah naik; pijakannya tidak menangkap orang yang baru turun dari lajur lain', () => {
    expect(INNER_RIDES).toHaveLength(8); expect(ROOF_RIDES).toHaveLength(8)
    for (const g of ALL_ESC) {
      const [up, down] = [...INNER_RIDES, ...ROOF_RIDES].filter((r) => r.group === g.id); expect([up.up, down.up]).toEqual([true, false])
      expect(g.side * g.dir * (innerLane(g, false) - innerLane(g, true))).toBeCloseTo(2 * FAHD_ESC.half, 9); expect(2 * FAHD_ESC.half).toBeGreaterThan(FAHD_ESC.lane + 0.29)
      for (const r of [up, down]) {
        const a = toFahd(r.from[0], r.from[2]), b = toFahd(r.to[0], r.to[2])
        expect(a[1]).toBeCloseTo(innerLane(g, r.up), 6); expect(b[1]).toBeCloseTo(innerLane(g, r.up), 6)
        expect(Math.abs(b[0] - a[0])).toBeCloseTo(FAHD_ESC.run, 6); expect(Math.abs(r.to[1] - r.from[1])).toBeCloseTo(FAHD_ESC.rise, 6)
        const on: Pt = [(r.on[0] + r.on[1]) / 2, (r.on[2] + r.on[3]) / 2]
        expect(Math.hypot(on[0] - r.from[0], on[1] - r.from[2])).toBeCloseTo(0.5, 6)
        // orang yang berbelok 1,4 m di depan ujung lajur tidak ikut terbawa
        for (const x of [r.on[0], r.on[1]]) for (const z of [r.on[2], r.on[3]]) expect(Math.abs(toFahd(x, z)[0] - a[0])).toBeLessThan(1.4)
        // dalam selisih tinggi yang memicu naik (1,5 m, render/Player.tsx) tidak ada ujung lajur lain di atas pijakan ini
        for (const o of MAKKAH_RIDES.filter((q) => q !== r && Math.abs(q.to[1] - r.from[1]) < 1.5)) expect(o.to[0] > r.on[0] && o.to[0] < r.on[1] && o.to[2] > r.on[2] && o.to[2] < r.on[3]).toBe(false)
      }
    }
  })
  test('tiang tidak menembus eskalator dan mezanin, deret di sebelahnya tetap berdiri, dan fasilitas tidak menyentuhnya', () => {
    for (const [x, z] of [...hallColumns(), ...floor2Columns()]) { expect(nearFahdEsc(x, z, TIANG_ESC - 0.01)).toBe(false); expect(inMezanin(x, z, 0.5)).toBe(false) }
    const wing = hallColumns().map((p) => toFahd(p[0], p[1]))
    for (const s of [1, -1]) for (const a of [27.5, 32.5, 37.5, 42.5]) expect(wing.some(([ca, cb]) => Math.abs(ca - s * a) < 0.01 && Math.abs(cb - 18.7) < 0.01)).toBe(true)
    for (const f of FACILITIES.filter((q) => !q.masaa)) { const r = Math.max(FACILITY_SIZE[f.kind].w, FACILITY_SIZE[f.kind].d) / 2; expect({ id: f.id, near: nearFahdEsc(f.pos[0], f.pos[1], FAHD_ESC.lane / 2 + 0.3 + r) || inMezanin(f.pos[0], f.pos[1], r) }).toEqual({ id: f.id, near: false }) }
  })
  test('bukaan pelat hanya untuk ruas kedua: tinggi bebas penuh sampai tepinya, berpagar di tiga sisi, simpul di sekitarnya bebas', () => {
    const h = (u: number) => MEZ_Y + (FAHD_ESC.rise * (u - FAHD_ESC.edge)) / FAHD_ESC.run
    expect(UPPER_H - SLAB_T - h(INNER_WELL.u0)).toBeGreaterThanOrEqual(HEADROOM); expect(UPPER_H - SLAB_T - h(INNER_WELL.u0 + 1)).toBeLessThan(HEADROOM + 0.4)
    // puncak ruas pertama jauh di bawah pelat, jadi tidak perlu bukaan
    expect(UPPER_H - SLAB_T - MEZ_Y).toBeGreaterThan(HEADROOM + 1)
    for (const g of MID_ESC) {
      const poly = innerWell(g), rails = innerRails(g), nav = innerNav(g.side), q = pijak(g), q0 = pijak(INNER_ESC.find((k) => k.side === g.side)!)
      for (const p of poly) { expect(inPoly(p[0], p[1], MAIN_OUTER)).toBe(true); expect(inPoly(p[0], p[1], RING_OUTER)).toBe(false) }
      const mid = innerAt(g, (INNER_WELL.u0 + INNER_WELL.u1) / 2, g.b); expect(inInnerWell(mid[0], mid[1])).toBe(true); expect(inPoly(mid[0], mid[1], poly)).toBe(true)
      expect(rails).toHaveLength(3)
      for (const p of [q.up1, q.dn1, nav.land, nav.lane, nav.nave]) { for (const [a, b] of rails) expect(distSegPt(p, a, b)).toBeGreaterThan(0.4); expect(inInnerWell(p[0], p[1])).toBe(false); expect(blockedAt(p[0], UPPER_H, p[1])).toBeNull() }
      for (const p of [nav.nave, nav.lane, nav.front, q0.up0, q0.dn0]) expect(blockedAt(p[0], 0, p[1])).toBeNull()
      for (const p of [nav.mzA, nav.mzB, q0.up1, q0.dn1, q.up0, q.dn0]) expect(blockedAt(p[0], MEZ_Y, p[1])).toBeNull()
    }
  })
  test('tinggi permukaan eskalator bersambung di mezanin, dan tidak ada di luar lajur', () => {
    for (const r of INNER_RIDES) {
      const [lo, hi] = r.up ? [r.from, r.to] : [r.to, r.from]
      expect(innerEscHeight(lo[0], lo[2])).toBeCloseTo(lo[1], 6); expect(innerEscHeight(hi[0], hi[2])).toBeCloseTo(hi[1], 6)
      expect(blockedAt((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2)).toBeNull()
    }
    expect(innerEscHeight(...fromFahd(40, 25))).toBeNull(); for (const g of LANTAI) expect(innerEscHeight(...innerAt(g, 30, g.b))).toBeNull()
  })
  test('graf navigasi: dari Gerbang Raja Fahd ke mezanin lalu ke lantai atas, naik dan turun hanya lewat lajurnya sendiri; Pintu 78 dan 80 dari pelataran', () => {
    const kind = (path: string[]) => path.slice(1).map((id, i) => HARAM_NAV.edges.find((e) => (e.a === path[i] && e.b === id) || (!e.oneWay && e.b === path[i] && e.a === id))!.kind)
    const G = { ...HARAM_NAV, edges: HARAM_NAV.edges.map((e) => (e.kind === 'stairs' || e.kind === 'lift' ? { ...e, closed: true } : e)) }
    for (const s of ['selatan', 'utara']) {
      const id = `esd_${s}`
      expect(kind(findPath(HARAM_NAV, 'g_fahd', `${id}_depan`)!).every((x) => x === 'walk')).toBe(true)
      const up = findPath(G, `${id}_depan`, `${id}2_bordes`)!, down = findPath(G, `${id}2_bordes`, `${id}_depan`)!
      for (const p of [up, down]) { expect(kind(p).filter((x) => x === 'escalator')).toHaveLength(2); expect(p).toContain(`mz_${s}_a`); expect(p).toContain(`mz_${s}_b`) }
      expect(up.some((x) => x.includes('_turun_'))).toBe(false); expect(down.some((x) => x.includes('_naik_'))).toBe(false)
      const luar = findPath(HARAM_NAV, `luar_${s}_sisi`, `mz_${s}_pintu`)!; expect(luar).toContain(`luar_${s}_pintu`); expect(kind(luar).filter((x) => x !== 'walk')).toEqual(['stairs', 'stairs'])
    }
    expect(kind(findPath(HARAM_NAV, 'lt2_depan', 'pandang')!).every((x) => x === 'walk')).toBe(true)
  })
})

describe('mezanin di Gerbang Raja Fahd', () => {
  test('dinding, pintu 78 dan 80, dan tangga luar menurut peta', () => {
    for (const s of [1, -1] as const) {
      for (const [u, b] of MEZ.wall[s]) expect(distPoly(...fromFahd(s * u, b), MAIN_OUTER)).toBeLessThan(0.15)
      const door = toFahd(...MEZ_DOORS[s > 0 ? 0 : 1]), peta = s > 0 ? [28.2, 5.9] : [-30.4, 6.5]
      expect(Math.hypot(door[0] - peta[0], door[1] - peta[1])).toBeLessThan(2)
      const ruas = INCLINES.filter((i) => i.id.startsWith(s > 0 ? 'luar_s' : 'luar_u')), belok = bordesBelok(s); expect(ruas.map((t) => [t.h0, t.h1])).toEqual([[0, belok.h], [belok.h, MEZ_Y]])
      expect(slopeOf(ruas[0])).toBeCloseTo(slopeOf(ruas[1]), 6)
      // bentuk siku seperti di peta: garisnya berakhir di u = 34,6 dan 32,1; seperti di foto, bordesnya menerus sejajar dinding; dan tidak ada bagiannya yang menutupi lubang tangga basemen
      const { u1, ujung } = tanggaLuar(s); expect(Math.abs(ujung - (s > 0 ? 34.6 : 32.1))).toBeLessThan(3.6); expect(ujung - u1).toBeGreaterThan(2.3)
      const lubang = Math.min(...holeRails(TURUN_BASEMEN[s > 0 ? 0 : 1]).flat().map((p) => Math.abs(toFahd(...p)[0])))
      for (const p of [...bordesLuar(s).polys.flat(), ...bordesLuar(s).posts, ...ruas.flatMap((t) => rect(t, 0, 1))]) expect(Math.abs(toFahd(...p)[0])).toBeLessThan(lubang - 0.3)
      // pagar ruas panjang tidak menembus lantai bordes atas
      for (const p of rect(ruas[1], 0, 0.95, 0.2)) expect(bordesLuar(s).polys.some((q) => inPoly(...p, q))).toBe(false)
      // tangga luar seluruhnya di pelataran, di luar dinding; bordesnya bertemu dinding di depan pintu
      for (const p of ruas.flatMap((t) => rect(t, 0, 1))) { expect(inPoly(...p, MAIN_OUTER)).toBe(false); expect(distPoly(...p, MAIN_OUTER)).toBeGreaterThan(0.6) }
      const n = luarNav(s); for (const p of [n.top, n.sudut, n.luar]) { expect(inBordesLuar(...p)).toBe(true); expect(bordesLuar(s).rails.every(([a, b]) => distSegPt(p, a, b) > 0.5)).toBe(true) }
      expect(inMezanin(...n.dalam)).toBe(true); for (const p of [n.sisi, n.foot]) expect(blockedAt(p[0], 0, p[1])).toBeNull()
    }
  })
  test('lantainya memuat ujung tangga dan eskalator, tingginya di tengah, orang di bawahnya bisa lewat, dan lantai navigasinya dikenali di tengah tangga', () => {
    expect(MEZ_Y).toBe(UPPER_H / 2); expect(MEZ_Y - 0.35).toBeGreaterThan(HEADROOM + 1)
    for (const s of [1, -1] as const) {
      const { polys } = mezanin(s), di = (p: Pt) => polys.some((q) => inPoly(...p, q))
      for (const u of [27.3, 31, 34.8]) for (const b of [12.6, 15]) expect(di(fromFahd(s * u, b))).toBe(true)
      for (const [y, f] of [[0, 0], [2, 0], [3.4, 5], [MEZ_Y, 5], [7.4, 5], [8.4, 1], [UPPER_H, 1], [MEZ2_Y, 6], [HH.main, 3]] as const) expect(climbFloor(...fromFahd(s * 24, 8), y)).toBe(f)
    }
    expect(climbFloor(0, 80, 3)).toBeNull()
  })
})
