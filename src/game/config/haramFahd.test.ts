import { describe, expect, test } from 'bun:test'
import { AISLES, FAHD, FAHD_HALL, FAHD_NAVE_END, FAHD_WING, GATES, MAIN_OUTER, MINARETS, OLD_GRID, distPoly, distSeg, fromFahd, hallCells, hallColumns, inFahd, inPoly, toFahd, underRoof } from './haram'
import { INCLINES, along } from './haramStairs'

/** luas poligon (rumus tali sepatu) */
const area = (p: [number, number][]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0)) / 2

describe('sayap Perluasan Raja Fahd: garis luar dan kerangka dari peta', () => {
  test('luasnya sesuai sumber: garis luar OSM ±21.400 m², ruang salat di dalam bangunan permainan ±20.000 m² (Saudipedia: lantai dasar 20.000 m²)', () => {
    expect(area(FAHD_WING)).toBeGreaterThan(21000); expect(area(FAHD_WING)).toBeLessThan(21800)
    expect(area(FAHD_HALL)).toBeGreaterThan(19500); expect(area(FAHD_HALL)).toBeLessThan(21000)
  })
  test('ruang salat sayap berada di dalam garis luar OSM dan di dalam bangunan utama permainan', () => {
    for (const [x, z] of FAHD_HALL) {
      expect(inPoly(x, z, FAHD_WING) || distPoly(x, z, FAHD_WING) < 0.6).toBe(true)
      expect(inPoly(x, z, MAIN_OUTER) || distPoly(x, z, MAIN_OUTER) < 0.6).toBe(true)
    }
  })
  test('kerangka sayap: bolak-balik tepat, tegak lurus, dan sumbu panjangnya 55,84° dari timur', () => {
    for (const [a, b] of [[0, 0], [12.5, 78.7], [-60, 30], [95, 119]]) { const [x, z] = fromFahd(a, b), [a2, b2] = toFahd(x, z); expect(a2).toBeCloseTo(a, 9); expect(b2).toBeCloseTo(b, 9) }
    const o = fromFahd(0, 0), u = fromFahd(1, 0), v = fromFahd(0, 1)
    expect(Math.atan2(u[1] - o[1], u[0] - o[0]) * 180 / Math.PI).toBeCloseTo(55.84, 6)
    expect((u[0] - o[0]) * (v[0] - o[0]) + (u[1] - o[1]) * (v[1] - o[1])).toBeCloseTo(0, 9)
    // `b` bertambah ke arah Ka'bah (titik asal permainan)
    expect(Math.hypot(...fromFahd(0, 50))).toBeLessThan(Math.hypot(...fromFahd(0, 0)))
  })
  test('titik asal kerangka di tengah dua menara Gerbang Raja Fahd, dan gerbangnya di sumbu itu', () => {
    const near = MINARETS.map((m) => ({ m, ab: toFahd(m.x, m.z) })).filter(({ ab }) => Math.abs(ab[1]) < 3 && Math.abs(ab[0]) < 25)
    expect(near.length).toBe(2)
    expect(near[0].ab[0] + near[1].ab[0]).toBeCloseTo(0, 0)
    expect(Math.abs(near[0].ab[0])).toBeGreaterThan(15)
    const g = GATES.find((k) => k.id === 'fahd')!, [a, b] = toFahd(g.pos[0], g.pos[1])
    expect(Math.abs(a)).toBeLessThan(1); expect(Math.abs(b)).toBeLessThan(7)
  })
  test('tiga kubah: berderet sejajar fasad, berjarak 20 m, yang tengah di sumbu gerbang, paling jauh 2,5 m dari letaknya di peta OSM', () => {
    const osm: [number, number][] = [[-156.8, 73.7], [-145.7, 90.8], [-134.8, 107.3]]
    expect(FAHD.domes.map(([a]) => a)).toEqual([-20, 0, 20])
    FAHD.domes.forEach(([a, b], i) => { const [x, z] = fromFahd(a, b); expect(Math.hypot(x - osm[i][0], z - osm[i][1])).toBeLessThan(2.5); expect(inFahd(x, z)).toBe(true); expect(b).toBe(FAHD.domes[0][1]) })
    // tiap kubah tepat di tengah petak tiga kali tiga modul kisi
    for (const [a, b] of FAHD.domes) { expect(Math.abs((a / FAHD.step) % 1)).toBe(0); expect(((b - FAHD.row0) / FAHD.step - 0.5) % 1).toBeCloseTo(0, 9) }
    expect(FAHD.domeR * 2).toBeGreaterThan(14); expect(FAHD.domeR * 2).toBeLessThanOrEqual(3 * FAHD.step)
  })
})

describe('tata tiang ruang salat: kisi 5 m di sayap Raja Fahd, kisi 9 m di bangunan lama', () => {
  const cells = hallCells(), wing = cells.filter((c) => c.g === 1), old = cells.filter((c) => c.g === 0)
  test('jumlah tiang sayap per lantai mendekati separuh 1.453 tiang yang disebut Saudipedia untuk dua lantai', () => {
    expect(wing.length).toBeGreaterThan(680); expect(wing.length).toBeLessThan(760)
    expect(hallColumns().length).toBe(cells.length)
  })
  test('tiang sayap tepat di kisi 5 m yang searah sayap, di dalam ruang salat sayap, 2,2 m dari dindingnya; tidak ada yang dobel', () => {
    const seen = new Set<string>()
    for (const c of wing) {
      const [a, b] = toFahd(c.p[0], c.p[1])
      expect(a).toBeCloseTo((c.i + 0.5) * FAHD.step, 6); expect(b).toBeCloseTo(FAHD.row0 + c.j * FAHD.step, 6)
      expect(inFahd(c.p[0], c.p[1])).toBe(true); expect(distPoly(c.p[0], c.p[1], FAHD_HALL)).toBeGreaterThanOrEqual(2.2); expect(underRoof(c.p[0], c.p[1])).toBe(true)
      const k = `${c.i},${c.j}`; expect(seen.has(k)).toBe(false); seen.add(k)
    }
  })
  test('tiang bangunan lama tetap di kisi 9 m searah mata angin dan berhenti 3 m sebelum batas sayap', () => {
    expect(old.length).toBeGreaterThan(450)
    for (const c of old) {
      expect(c.p[0]).toBe(OLD_GRID.x0 + c.i * OLD_GRID.step); expect(c.p[1]).toBe(OLD_GRID.z0 + c.j * OLD_GRID.step)
      expect(inFahd(c.p[0], c.p[1])).toBe(false); expect(distPoly(c.p[0], c.p[1], FAHD_HALL)).toBeGreaterThanOrEqual(3)
    }
    // tiang kedua kisi tidak saling berimpit di batas sayap
    for (const o of old) for (const w of wing) if (Math.abs(o.p[0] - w.p[0]) < 4 && Math.abs(o.p[1] - w.p[1]) < 4) expect(Math.hypot(o.p[0] - w.p[0], o.p[1] - w.p[1])).toBeGreaterThan(3)
  })
  test('lorong Gerbang Raja Fahd mengikuti sumbu sayap: bebas tiang selebar tiga modul sampai batas dalam sayap, lalu berbelok ke ujung lorong lama', () => {
    const g = GATES.find((k) => k.id === 'fahd')!.pos, segs = AISLES.filter(([a, b]) => a === g || a === FAHD_NAVE_END || b === FAHD_NAVE_END)
    expect(segs.length).toBe(2); expect(segs[0][1]).toBe(FAHD_NAVE_END); expect(segs[1][0]).toBe(FAHD_NAVE_END)
    expect(toFahd(...FAHD_NAVE_END)[0]).toBeCloseTo(0, 6); expect(toFahd(...FAHD_NAVE_END)[1]).toBeGreaterThan(FAHD.depth)
    for (const c of cells) for (const [a, b] of segs) expect(distSeg(c.p[0], c.p[1], a, b)).toBeGreaterThanOrEqual(5)
    // deret tiang pertama di kiri dan kanan lorong berdiri di a = ±7,5 (setengah lebar lorong = FAHD.nave)
    const edge = wing.filter((c) => Math.abs(Math.abs(toFahd(c.p[0], c.p[1])[0]) - FAHD.nave) < 1e-6)
    expect(edge.length).toBeGreaterThan(40)
    expect(wing.some((c) => Math.abs(toFahd(c.p[0], c.p[1])[0]) < FAHD.nave - 1e-6)).toBe(false)
  })
  test('tidak ada tiang sayap yang berdiri di tapak ramp', () => {
    for (const c of wing) for (const i of INCLINES) { const { t, s } = along(i, c.p[0], c.p[1]); expect(t > -0.02 && t < 1.02 && s < i.width / 2 + 1.5).toBe(false) }
  })
})
