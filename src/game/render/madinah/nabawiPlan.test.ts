import { expect, test } from 'bun:test'
import { MINARETS, MOSQUE_WALLS, MQ, NB_BAY, OLD_AXIS, OLD_WALLS, solidRuns, type Pt } from '../../config/madinah'
import { DOME_BAYS, DOME_SPAN, SLIDING_DOMES } from './domes'
import * as N from './nabawiModules'

// Denah Masjid Nabawi langkah 1: ukuran dari peta dan sumber tertulis (docs/ARSITEKTUR-NABAWI.md, docs/UKURAN.md).
const area = (r: { x0: number; x1: number; z0: number; z1: number }) => (r.x1 - r.x0) * (r.z1 - r.z0)

test('luas perluasan Raja Fahd dan bangunan lama mendekati sumber', () => {
  const old = (MQ.oldX1 - MQ.oldX0) * (MQ.zQibla - MQ.oldNorth), wing = (MQ.x1 - MQ.x0) * (MQ.zWing - MQ.zNorth) - (MQ.oldX1 - MQ.oldX0) * (MQ.zWing - MQ.oldNorth)
  expect(MQ.oldX1 - MQ.oldX0).toBeCloseTo(94.9, 1); expect(MQ.zQibla - MQ.oldNorth).toBeCloseTo(175.4, 1)
  // sumber: perluasan 82.000 m² (peta 81.489), seluruh bangunan 98.326 m² (peta 98.094)
  expect(Math.abs(wing - 82000) / 82000).toBeLessThan(0.02); expect(Math.abs(wing + old - 98326) / 98326).toBeLessThan(0.015)
  // perluasan Saudi pertama sepanjang 128 m dari dinding utara bangunan lama
  expect(MQ.zOttoman - MQ.oldNorth).toBeCloseTo(128, 5)
  expect(MQ.ceil).toBe(12.55); expect(MQ.spring).toBe(5.6); expect(MQ.roof).toBeCloseTo(16.65 - 3.55, 5)
})
test('kisi perluasan: jarak tiang 6 m, bilangan petak bulat, dinding tepat di garis kisi', () => {
  expect(NB_BAY).toBe(6); expect(N.NB_COLS).toBe(69); expect(N.NB_ROWS).toBe(37)
  expect(N.gx(N.NB_COLS)).toBeCloseTo(MQ.x1, 5); expect(N.gz(N.NB_ROWS)).toBeCloseTo(MQ.zWing, 5)
  const cells = N.wingCells(), at = new Map(cells.map((c) => [`${c.i},${c.j}`, c.p]))
  for (const { p, i, j } of cells) {
    expect(p[0]).toBeCloseTo(N.gx(i), 5); expect(p[1]).toBeCloseTo(N.gz(j), 5)
    const e = at.get(`${i + 1},${j}`); if (e) expect(e[0] - p[0]).toBeCloseTo(6, 5)
    expect(p[0] > MQ.x0 + 5 && p[0] < MQ.x1 - 5 && p[1] > MQ.zNorth + 5 && p[1] < MQ.zWing - 5).toBe(true)
    expect(N.inOld(p[0], p[1])).toBe(false)
  }
})
test('jumlah tiang perluasan mendekati sumber (2.028 dan 2.104); tiang lepas perluasan Saudi pertama mendekati 232', () => {
  const wing = N.wingCells().length, old = N.oldCells().length
  expect(wing).toBeGreaterThan(1950); expect(wing).toBeLessThan(2110)
  expect(old).toBeGreaterThan(210); expect(old).toBeLessThan(255)
  // tidak ada dua tiang yang berimpit
  const all = N.nabawiColumns(), seen = new Set(all.map(([x, z]) => `${Math.round(x * 2)},${Math.round(z * 2)}`)); expect(seen.size).toBe(all.length)
})
test('27 petak kubah geser 18 × 18 m: bebas tiang di tengahnya, di dalam perluasan, tidak bersinggungan dan simetris terhadap Gerbang Raja Fahd', () => {
  expect(DOME_BAYS.length).toBe(27); expect(DOME_SPAN * NB_BAY).toBe(18); expect(SLIDING_DOMES.length).toBe(27)
  const cols = N.nabawiColumns(), courts = N.domeCourts()
  for (const c of courts) {
    expect(c.x1 - c.x0).toBeCloseTo(18, 5); expect(c.z1 - c.z0).toBeCloseTo(18, 5)
    expect(cols.some(([x, z]) => x > c.x0 + 0.1 && x < c.x1 - 0.1 && z > c.z0 + 0.1 && z < c.z1 - 0.1)).toBe(false)
    // empat sudut petak tetap bertiang
    for (const [x, z] of [[c.x0, c.z0], [c.x1, c.z0], [c.x0, c.z1], [c.x1, c.z1]]) expect(cols.some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.01)).toBe(true)
    expect(c.x0 >= MQ.x0 + 12 && c.x1 <= MQ.x1 - 12 && c.z0 >= MQ.zNorth + 12 && c.z1 <= MQ.zWing - 12).toBe(true)
    expect(c.x1 < MQ.oldX0 - 5 || c.x0 > MQ.oldX1 + 5 || c.z1 < MQ.oldNorth - 5).toBe(true)
  }
  for (const a of courts) for (const b of courts) if (a !== b) expect(a.x1 <= b.x0 - 12 || b.x1 <= a.x0 - 12 || a.z1 <= b.z0 - 12 || b.z1 <= a.z0 - 12).toBe(true)
  const gate = MOSQUE_WALLS.find((s) => s.a[1] === MQ.zNorth && s.b[1] === MQ.zNorth)!.gates.reduce((a, b) => (Math.abs(a - OLD_AXIS) < Math.abs(b - OLD_AXIS) ? a : b))
  for (const [x, z] of SLIDING_DOMES) expect(SLIDING_DOMES.some(([a, b]) => Math.abs(a - (2 * gate - x)) < 0.01 && b === z)).toBe(true)
})
test('dua halaman dalam mengikuti peta (selisih paling besar 2,4 m) dan bebas tiang', () => {
  const map = [{ x0: -22.5, x1: 31.3, z0: -167.2, z1: -130.1 }, { x0: -21.5, x1: 30.3, z0: -112.9, z1: -75.4 }], cols = N.nabawiColumns()
  N.COURTS.forEach((c, k) => {
    for (const key of ['x0', 'x1', 'z0', 'z1'] as const) expect(Math.abs(c[key] - map[k][key])).toBeLessThan(2.4)
    expect(cols.some(([x, z]) => x > c.x0 + 0.1 && x < c.x1 - 0.1 && z > c.z0 + 0.1 && z < c.z1 - 0.1)).toBe(false)
  })
  expect(N.courtUmbrellas().length).toBe(12)
})
test('tiap pintu bisa dilalui: 8 m ke dalam dan ke luar dari sumbunya tidak ada tiang, dan sumbu pintu luar jatuh di tengah petak', () => {
  const cols = N.nabawiColumns(), spots = N.gateSpots()
  expect(spots.length).toBe(MOSQUE_WALLS.reduce((n, s) => n + s.gates.length, 0) + OLD_WALLS.reduce((n, s) => n + s.gates.length, 0))
  for (const g of spots) for (let d = -8; d <= 8; d += 0.5) {
    const x = g.alongX ? g.x : g.x + d, z = g.alongX ? g.z + d : g.z
    expect({ g, d, hit: cols.some((p) => Math.hypot(p[0] - x, p[1] - z) < 2.9) }).toEqual({ g, d, hit: false })
  }
  for (const s of MOSQUE_WALLS) for (const g of s.gates) {
    const alongX = s.a[1] === s.b[1], inWing = alongX ? s.a[1] === MQ.zNorth || s.a[1] === MQ.zWing : s.a[0] === MQ.x0 || s.a[0] === MQ.x1
    if (!inWing) continue
    const k = alongX ? (g - MQ.x0) / NB_BAY : (g - MQ.zNorth) / NB_BAY
    expect(k - Math.floor(k)).toBeCloseTo(0.5, 5)
  }
})
test('bukaan pintu bebas dari ruas dinding padat: orang selebar bahu bisa lewat di tengah dan 2,5 m ke kiri-kanannya', () => {
  // kotak tabrakan tiap ruas dinding seperti di Nabawi.tsx: tebal paling sedikit 1,5 m, ditambah 0,4 m jari-jari badan pemain
  const runs = [...MOSQUE_WALLS, ...OLD_WALLS].flatMap((s) => solidRuns(s, N.DOOR_HALF))
  const solid = (x: number, z: number) => runs.some(({ a, b }) => Math.abs(x - (a[0] + b[0]) / 2) < Math.max(1.5, Math.abs(b[0] - a[0])) / 2 + 0.4 && Math.abs(z - (a[1] + b[1]) / 2) < Math.max(1.5, Math.abs(b[1] - a[1])) / 2 + 0.4)
  for (const g of N.gateSpots()) for (const o of [-2.5, 0, 2.5]) for (let d = -3; d <= 3; d += 0.25) {
    const x = g.alongX ? g.x + o : g.x + d, z = g.alongX ? g.z + d : g.z + o
    expect({ g, o, d, solid: solid(x, z) }).toEqual({ g, o, d, solid: false })
  }
  // dan dinding di luar bukaan benar-benar padat: 6 m dari sumbu pintu
  for (const g of N.gateSpots()) expect(solid(g.alongX ? g.x + 6 : g.x, g.alongX ? g.z : g.z + 6)).toBe(true)
})
test('lengkung menghubungkan tiang yang bersebelahan; langit-langit dan atap menutup seluruh bangunan kecuali petak kubah dan halaman', () => {
  const cols = N.nabawiColumns(), near = (x: number, z: number) => cols.some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.01)
  for (const a of N.nabawiArches()) {
    const half = ((a.s?.[0] ?? 1) * NB_BAY) / 2, [x, , z] = a.p, ew = !a.ry
    expect(near(x - (ew ? half : 0), z - (ew ? 0 : half)) && near(x + (ew ? half : 0), z + (ew ? 0 : half))).toBe(true)
  }
  const foot = (MQ.x1 - MQ.x0) * (MQ.zWing - MQ.zNorth) + (MQ.oldX1 - MQ.oldX0) * (MQ.zQibla - MQ.zWing), open = 27 * 324 + N.COURTS.reduce((s, c) => s + area(c), 0)
  const roof = N.nabawiRoof().reduce((s, r) => s + area(r), 0), ceil = N.nabawiCeiling().reduce((s, m) => s + (m.s?.[0] ?? 1) * (m.s?.[2] ?? 1) * 36, 0)
  // tepi bangunan lama di selatan dibulatkan ke garis kisi: selisih kecil diperbolehkan
  expect(Math.abs(roof - (foot - open)) / foot).toBeLessThan(0.005); expect(Math.abs(ceil - (foot - open)) / foot).toBeLessThan(0.005)
  // tidak ada petak langit-langit di atas petak kubah
  for (const c of N.domeCourts()) expect(N.nabawiCeiling().some((m) => m.p[0] > c.x0 && m.p[0] < c.x1 && m.p[2] > c.z0 && m.p[2] < c.z1)).toBe(false)
})
test('menara tidak tertabrak tiang', () => {
  const cols = N.nabawiColumns()
  for (const m of MINARETS) expect(cols.some((p: Pt) => Math.hypot(p[0] - m[0], p[1] - m[1]) < 5.5)).toBe(false)
})
