import { describe, expect, test } from 'bun:test'
import { blockedAt } from '../data/haramObstacles'
import { MATAF_POLY, MAIN_OUTER, distPoly, distSeg, groundY, inPoly, startHeight, porticoColumns, type Pt } from './haram'
import { DOWN_RIDES } from './haramEscalators'
import { TURUN_BASEMEN, holesIn, DOWN, HEADROOM, SLAB_T, UPPER_H, along, holeStart, inHole, runOf, slopeOf } from './haramStairs'
import { capGeo } from '../render/haram/geo'
import { BASEMENT, BASEMENT_H, WORLD_RECT, groundHoles, hallHoles, basementColumns, basementWalls, downHeight, groundWells, inBasement, inCorridor } from './lantaiMataf'
import { MATAF_FLOOR, navFloor } from './masaaUpper'
import { ZONES } from '../data/madinahMission'
import { levelOf, levelY } from './mall'
import { MATAF_DROP, MATAF_Y } from './turunMataf'

/** dua segi banyak cembung terpisah: ada garis sisi yang memisahkan keduanya */
const apart = (p: Pt[], q: Pt[]) => [p, q].some((poly) => poly.some((a, i) => {
  const b = poly[(i + 1) % poly.length], nx = b[1] - a[1], nz = a[0] - b[0], on = (r: Pt[]) => r.map(([x, z]) => x * nx + z * nz), u = on(p), v = on(q)
  return Math.max(...u) < Math.min(...v) || Math.max(...v) < Math.min(...u)
}))

describe('lantai Mataf (−1)', () => {
  test('pelataran 4,9 m di bawah lantai dasar; lorongnya cukup tinggi untuk orang berjalan', () => {
    expect(MATAF_DROP).toBe(4.9); expect(BASEMENT_H).toBeCloseTo(MATAF_DROP - SLAB_T, 6); expect(BASEMENT_H).toBeGreaterThan(HEADROOM)
    expect(groundY(20, 20)).toBe(MATAF_Y); expect(groundY(0, 120)).toBe(0)
    // tinggi tersimpan 0 (permainan baru, atau simpanan dari sebelum Mataf diturunkan) di atas Mataf = berdiri di Mataf; tinggi lain tidak diubah
    expect(startHeight(0, ...ZONES.makkah.spawn)).toBe(MATAF_Y); expect(startHeight(0, 0, 120)).toBe(0); expect(startHeight(UPPER_H, -70, 10)).toBe(UPPER_H); expect(startHeight(MATAF_Y, -66, 30)).toBe(MATAF_Y)
    // lantai yang dikenali navigasi dan misi dari tinggi pemain
    expect(navFloor(MATAF_Y)).toBe(MATAF_FLOOR); expect(navFloor(0)).toBe(0); expect([MATAF_Y, 0, 10.5].map(levelOf)).toEqual([-1, 0, 1]); expect(levelY('makkah', -1)).toBe(MATAF_Y)
  })
  test('lubang jalan turun dan lift tidak saling tumpang tindih, di dalam bangunan, dan tidak memotong tepi Mataf', () => {
    const w = groundWells()
    expect(w).toHaveLength(DOWN.length + TURUN_BASEMEN.length + 2)
    for (let i = 0; i < w.length; i++) {
      // lubang tangga basemen sayap Raja Fahd seluruhnya di pelataran, yang lain seluruhnya di dalam bangunan
      const dalam = !holesIn('basemen').some((h) => h[0][0] === w[i][0][0])
      for (const [x, z] of w[i]) { expect(inPoly(x, z, MAIN_OUTER)).toBe(dalam); expect(inPoly(x, z, MATAF_POLY)).toBe(false) }
      for (let j = 0; j < i; j++) expect(apart(w[i], w[j]), `${i} ${j}`).toBe(true)
    }
  })
  test('pelat, lantai aula dan plafon lorong terpotong tepat di lubangnya: Mataf terbuka ke langit', () => {
    const area = (p: Pt[]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0) / 2)
    for (const [outer, up, holes] of [[WORLD_RECT, true, groundHoles()], [MAIN_OUTER, true, hallHoles()], [MAIN_OUTER, false, hallHoles()]] as const) {
      const cut = holes.reduce((s, h) => s + area(h), 0), g = capGeo(outer, holes, 0, up), p = g.getAttribute('position'), ix = g.index!
      let sum = 0
      for (let i = 0; i < ix.count; i += 3) sum += area([0, 1, 2].map((k): Pt => [p.getX(ix.getX(i + k)), p.getZ(ix.getX(i + k))]))
      expect(Math.abs(sum - (area(outer) - cut))).toBeLessThan(1)
    }
    for (const q of BASEMENT) expect(inPoly(q[0], q[1], MAIN_OUTER)).toBe(true)
  })
  test('tiang lorong berdiri di dalam lorong dan tidak menghalangi jalan turun', () => {
    const cols = basementColumns()
    expect(cols.length).toBeGreaterThan(150)
    for (const [x, z] of cols) { expect(inCorridor(x, z)).toBe(true); expect(downHeight(x, z)).toBeNull() }
    for (const i of DOWN) for (const [x, z] of porticoColumns()) { const { t, s } = along(i, x, z); expect(t > 0 && t < 1 && s < i.width / 2 + 0.6, `${i.id} serambi`).toBe(false) }
  })
  test('dinding luar lorong terbuka di setiap jalan turun yang menembusnya', () => {
    const walls = basementWalls()
    for (const i of DOWN) for (let t = 0; t <= 1; t += 0.02) {
      const x = i.bottom[0] + (i.top[0] - i.bottom[0]) * t, z = i.bottom[1] + (i.top[1] - i.bottom[1]) * t
      expect(Math.min(...walls.map(([a, b]) => distSeg(x, z, a, b))), i.id).toBeGreaterThan(0.9)
    }
  })
  test('tiap jalan turun: kakinya di lorong, puncaknya di lantai dasar, dan bisa dipijak dari ujung ke ujung', () => {
    for (const i of DOWN) {
      const run = runOf(i), ux = (i.top[0] - i.bottom[0]) / run, uz = (i.top[1] - i.bottom[1]) / run
      expect(inBasement(...i.bottom), i.id).toBe(true); expect(inHole(i.top[0] + ux * 0.6, i.top[1] + uz * 0.6, 0), i.id).toBe(false)
      expect(blockedAt(i.bottom[0] - ux * 1.2, MATAF_Y, i.bottom[1] - uz * 1.2), `${i.id} kaki`).toBeNull()
      expect(blockedAt(i.top[0] + ux * 1.2, 0, i.top[1] + uz * 1.2), `${i.id} puncak`).toBeNull()
      for (let t = 0.1; t < 0.95; t += 0.05) expect(blockedAt(i.bottom[0] + ux * run * t, MATAF_Y * (1 - t), i.bottom[1] + uz * run * t), i.id).toBeNull()
      const deg = (slopeOf(i) * 180) / Math.PI
      if (i.arah) expect(deg).toBeCloseTo(30, 0); else { expect(deg).toBeGreaterThan(15); expect(deg).toBeLessThan(25) }
      // ruang kepala di tempat pelat mulai menutup tangga
      expect(-SLAB_T - MATAF_Y * (1 - holeStart(i))).toBeGreaterThan(-SLAB_T)
    }
  })
  test('eskalator Mataf membawa pemain ke arah papannya: naik dari lantai −1, turun dari lantai dasar', () => {
    for (const r of DOWN_RIDES) { const naik = DOWN.find((i) => i.id === r.id)!.arah === 'naik'; expect(r.level).toBe(naik ? -1 : 0); expect(r.to[1] > r.from[1]).toBe(naik) }
  })
  test('di tepi Mataf lantai dasar berpagar, dan di bawahnya pelataran bisa ditempati', () => {
    expect(blockedAt(0, 0, 40)).toContain('tidak ada lantai'); expect(blockedAt(0, MATAF_Y, 40)).toBeNull()
    const [a, b] = MATAF_POLY, m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], k = 1 + 0.2 / Math.hypot(...m)
    expect(distPoly(...m, MATAF_POLY)).toBeLessThan(0.01); expect(blockedAt(m[0] * k, 0, m[1] * k)).toBe('pagar tepi Mataf')
  })
})
