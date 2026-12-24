import { describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { ABRAJ_DOOR, ARCADE, CLOCK, CLOCK_SHOWS, FRONT, HOTELS_NEAR, PODIUM, PORTAL, arcadeRuns, cityWalls, clockHands, inCityBuilding, outOfBuildings, northFace, outward, runsOf, tower } from './abraj'
import { FAHD_WING, KA_EXT, MAIN_OUTER, inPoly, type Pt } from './haram'
import { ESC_BLOCKS } from './haramEscalators'
import { MK_STOP } from './makkahSites'
import { ANNEXES, ANNEX, annexZ } from './masaaUpper'
import { WORLD, fromMasaa } from './world'
import { ABRAJ_PARTS, NEARBY } from '../data/abrajOsm'
import { FACILITIES } from '../data/haramFacilities'
import { HARAM_NAV } from '../data/haramNav'
import { KEMAKKAH_STEPS } from '../data/keMakkah'
import { ZAMZAM_START, ZAMZAM_STEPS } from '../data/zamzam'
import { MK_GUIDE, ZIARAH_MK_STEPS } from '../data/ziarahMk'
import { SPOTS } from '../logic/npcWorld'
import { bays, clockHead, gateway } from '../render/abrajModules'
import { hotelsGeo } from '../render/hotelGeo'

const area = (p: Pt[]) => p.reduce((a, q, i) => { const r = p[(i + 1) % p.length]; return a + q[0] * r[1] - r[0] * q[1] }, 0) / 2
const tris = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3
const step = (steps: { id: string; route: Pt[] }[], id: string) => steps.find((s) => s.id === id)!.route

describe('Abraj Al-Bait dan hotel sekitar', () => {
  test('ukuran dari peta: podium 80 m, enam menara 232 dan 279 m, Menara Jam 356 m sampai badan dan 469 m sampai atas muka jam', () => {
    expect(PODIUM.y1).toBe(80); expect(Math.abs(area(PODIUM.p))).toBeGreaterThan(31000)
    for (const [k, h] of [['safa', 232], ['marwah', 232], ['qibla', 232.4], ['maqam', 232.4], ['zamzam', 279], ['hajar', 279], ['jam', 356]] as const) expect({ k, h: tower(k).y1 }).toEqual({ k, h })
    expect(CLOCK.y).toBeCloseTo(447.5, 1); expect(CLOCK.top).toBe(601)
    // muka jam tidak lebih lebar daripada bidangnya dan tidak lebih tinggi daripada bloknya
    expect(CLOCK.rNS).toBeLessThan(43 / 2); expect(CLOCK.rEW).toBeLessThan(CLOCK.hz)
    // setiap menara berdiri di atas bagian lain yang setinggi dasarnya
    for (const p of ABRAJ_PARTS) if (p.k && p.y0 > 0) { const c: Pt = [p.p.reduce((a, q) => a + q[0], 0) / p.p.length, p.p.reduce((a, q) => a + q[1], 0) / p.p.length]; expect(ABRAJ_PARTS.some((q) => q.y0 === 0 && q.y1 === p.y0 && inPoly(c[0], c[1], q.p))).toBe(true) }
  })
  test('garis luar berputar searah sehingga dinding menghadap keluar', () => {
    for (const b of [...ABRAJ_PARTS, ...NEARBY]) {
      expect(area(b.p)).toBeLessThan(0); expect(b.y1).toBeGreaterThan(b.y0)
      const r = runsOf(b.p).reduce((m, q) => (Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) > Math.hypot(m[1][0] - m[0][0], m[1][1] - m[0][1]) ? q : m)), n = outward(r), m: Pt = [(r[0][0] + r[1][0]) / 2, (r[0][1] + r[1][1]) / 2]
      expect(inPoly(m[0] - n[0] * 0.3, m[1] - n[1] * 0.3, b.p)).toBe(true); expect(inPoly(m[0] + n[0] * 0.3, m[1] + n[1] * 0.3, b.p)).toBe(false)
    }
  })
  test('pintu mal dan hotel menempel di muka utara podium; titik pakai dan titik keluarnya di pelataran', () => {
    for (const [d, p] of [[ABRAJ_DOOR.mall, PORTAL], [ABRAJ_DOOR.hotel, FRONT]] as const) {
      expect(d.z).toBeCloseTo(northFace(p, d.x), 6); expect(inPoly(d.x, d.z + 0.5, p.p)).toBe(true); expect(inCityBuilding(d.x, d.z - 0.5)).toBe(false)
      for (const q of [d.use, d.out]) { expect(inCityBuilding(...q)).toBe(false); expect(q[1]).toBeLessThan(WORLD.maxZ) }
    }
    expect(ABRAJ_DOOR.mall.x - ABRAJ_DOOR.hotel.x).toBeGreaterThan(20)
  })
  test('tidak ada titik atau jalur permainan yang berada di dalam bangunan', () => {
    const pts: [string, Pt][] = [['mulai zamzam', ZAMZAM_START], ['pemandu ziarah', MK_GUIDE], ['halte', MK_STOP.at], ['turun bus', MK_STOP.arrive], ['rombongan', SPOTS.zamzam.at as Pt],
      ['turunmk', step(KEMAKKAH_STEPS as never, 'turunmk')[0]], ['depan', step(ZAMZAM_STEPS as never, 'depan')[0]], ['mkhalte', step(ZIARAH_MK_STEPS as never, 'mkhalte')[0]], ...FACILITIES.map((f): [string, Pt] => [f.id, f.stand])]
    for (const x of [-5.5, 5.5]) for (const z of [-1.3, 1.3]) pts.push(['bus', [MK_STOP.bus[0] + x, MK_STOP.bus[1] + z]])
    // jarak bebas satu meter ke segala arah
    for (const [id, q] of pts) for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) expect({ id, dalam: inCityBuilding(q[0] + dx, q[1] + dz) }).toEqual({ id, dalam: false })
    const by = new Map(HARAM_NAV.nodes.map((n) => [n.id, n]))
    for (const e of HARAM_NAV.edges) {
      const a = by.get(e.a)!, b = by.get(e.b)!
      if (a.floor || b.floor) continue
      for (let i = 0; i <= 80; i++) { const x = a.pos[0] + ((b.pos[0] - a.pos[0]) * i) / 80, z = a.pos[1] + ((b.pos[1] - a.pos[1]) * i) / 80; expect({ e: `${e.a}-${e.b}`, dalam: inCityBuilding(x, z) }).toEqual({ e: `${e.a}-${e.b}`, dalam: false }) }
    }
  })
  test("bangunan sekitar tidak bertumpuk dengan Masjidil Haram, bangunan eskalator, maupun bangunan naik Mas'a", () => {
    expect(HOTELS_NEAR.length).toBeGreaterThan(150); expect(HOTELS_NEAR.filter((b) => !b.est).length).toBeGreaterThan(30)
    for (const b of HOTELS_NEAR) for (const g of [MAIN_OUTER, FAHD_WING, KA_EXT]) for (const [x, z] of b.p) expect(inPoly(x, z, g)).toBe(false)
    for (const k of ANNEXES) { const [a, c] = annexZ(k); for (const x of [ANNEX.x0 + 1, ANNEX.mid, ANNEX.x1]) for (let z = a; z <= c; z += 1) expect(inCityBuilding(...fromMasaa(x, z))).toBe(false) }
    expect(ESC_BLOCKS.length).toBe(2)
    // hotel yang tingginya tercatat di peta tetap ada
    for (const [n, h] of [['أبراج الصفوة', 160], ['Al Jawar Tower Hotel', 115], ['فندق دار التوحيد', 70]] as const) expect(HOTELS_NEAR.find((b) => b.n === n)!.y1).toBe(h)
  })
  test('tabrakan menutup semua dinding di kawasan jalan, dan tidak ada celah masuk ke podium dari pelataran', () => {
    const walls = cityWalls()
    expect(walls.length).toBeLessThan(260)
    for (const b of [...ABRAJ_PARTS, ...HOTELS_NEAR]) if (b.y0 < 10) for (const r of runsOf(b.p)) if (r.some(([x, z]) => x > WORLD.minX && x < WORLD.maxX && z > WORLD.minZ && z < WORLD.maxZ)) expect(walls.some((w) => w[0] === r[0] && w[1] === r[1])).toBe(true)
  })
  test('simpanan lama di tempat yang sekarang menjadi bangunan dipindah ke pelataran, titik lain tidak berubah', () => {
    expect(inCityBuilding(-140, 311)).toBe(true)
    for (const q of [[-140, 311], [-140, 316], [-70, 316], [-60, 325], [150, 190], [10, 310]] as Pt[]) {
      const r = outOfBuildings(q); expect(inCityBuilding(...r)).toBe(false); expect(r[0] > WORLD.minX && r[0] < WORLD.maxX && r[1] > WORLD.minZ && r[1] < WORLD.maxZ).toBe(true)
    }
    const r = outOfBuildings([-140, 311]); expect(Math.hypot(r[0] + 140, r[1] - 311)).toBeLessThan(12)
    for (const q of [[0, 60], [-70, 250], ZAMZAM_START, MK_GUIDE, ABRAJ_DOOR.hotel.out, ABRAJ_DOOR.mall.out, MK_STOP.arrive] as Pt[]) expect(outOfBuildings(q)).toEqual(q)
  })
  test('deret lengkung hanya di muka yang terbuka, dan gapura tengah memakai bentuknya sendiri', () => {
    const runs = arcadeRuns()
    expect(runs.length).toBeGreaterThanOrEqual(6)
    for (const r of runs) {
      const n = outward(r), l = Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]); expect(l).toBeGreaterThanOrEqual(ARCADE.bay)
      for (const t of [0.1, 0.5, 0.9]) { const x = r[0][0] + (r[1][0] - r[0][0]) * t, z = r[0][1] + (r[1][1] - r[0][1]) * t; expect(inCityBuilding(x + n[0] * 0.8, z + n[1] * 0.8)).toBe(false); expect(inCityBuilding(x - n[0] * 0.5, z - n[1] * 0.5)).toBe(true) }
    }
    expect(runs.some((r) => r.every(([x]) => x > -115.5 && x < -79) && Math.abs(r[0][1] - 320) < 1.5)).toBe(true)
  })
  test('jarum jam tetap 10.10 dan berputar searah jarum jam', () => {
    expect(CLOCK_SHOWS).toEqual([10, 10])
    expect(clockHands(3, 0).hour).toBeCloseTo(Math.PI / 2, 9); expect(clockHands(6, 30).minute).toBeCloseTo(Math.PI, 9); expect(clockHands(15, 0).hour).toBeCloseTo(clockHands(3, 0).hour, 9)
  })
  test('petak kaki podium mengisi seluruh deret, menghadap pelataran, dan pintu lobi berada tepat di tengah satu petak', () => {
    const { petak, sayap } = bays(), g = gateway()[0], len = arcadeRuns().reduce((q, r) => q + Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]), 0)
    expect([...petak, ...sayap].reduce((q, m) => q + m.s![0] * ARCADE.bay, 0)).toBeCloseTo(len, 5); expect(sayap.length).toBeGreaterThanOrEqual(8)
    for (const m of [...petak, ...sayap, g]) { expect(inCityBuilding(m.p[0] + Math.sin(m.ry!) * 1.5, m.p[2] + Math.cos(m.ry!) * 1.5)).toBe(false); expect(m.s?.[0] ?? 1).toBeGreaterThan(0.7); expect(m.s?.[0] ?? 1).toBeLessThan(1.3) }
    expect(Math.min(...petak.map((m) => Math.hypot(m.p[0] - ABRAJ_DOOR.hotel.x, m.p[2] - ABRAJ_DOOR.hotel.z)))).toBeLessThan(0.1)
    expect(Math.abs(g.p[0] - ABRAJ_DOOR.mall.x)).toBeLessThan(0.1); expect(Math.cos(g.ry!)).toBeLessThan(-0.99); expect(clockHead()[0].p).toEqual([CLOCK.x, 0, CLOCK.z])
  })
  test('geometri hotel: angka sah, menghadap keluar, dan ringan', () => {
    const h = hotelsGeo()
    expect(tris(h.wall) + tris(h.roof)).toBeLessThan(8000)
    // urutan sudut tiap segitiga searah dengan normalnya, jadi muka luar tidak hilang
    for (const g of [h.wall, h.roof]) {
      const p = g.getAttribute('position'), n = g.getAttribute('normal'), ix = g.index!, v = (i: number) => new THREE.Vector3().fromBufferAttribute(p, ix.getX(i))
      for (const q of p.array) if (!Number.isFinite(q)) throw new Error('angka tidak sah')
      let bad = 0
      for (let i = 0; i < ix.count; i += 3) { const c = v(i + 1).sub(v(i)).cross(v(i + 2).sub(v(i))); if (c.length() > 1e-3 && c.dot(new THREE.Vector3().fromBufferAttribute(n, ix.getX(i))) <= 0) bad++ }
      expect(bad).toBe(0)
    }
  })
})
