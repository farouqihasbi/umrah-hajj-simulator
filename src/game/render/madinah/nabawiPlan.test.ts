import { expect, test } from 'bun:test'
import { CHAMBER, DOME, MIMBAR, MINARETS, MOSQUE_WALLS, MQ, MUWAJAHAH_Z, NB_BAY, OLD_AXIS, OLD_WALLS, OT_BAY, RAWDAH, solidRuns, type Pt } from '../../config/madinah'
import { MIHRABS, MUWAJAHAH, PILLARS } from '../../data/nabawiOld'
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
  const roof = N.nabawiRoof().reduce((s, r) => s + area(r), 0), ceil = [...N.nabawiCeiling(), ...N.ottomanDomeCeilings()].reduce((s, m) => s + (m.s?.[0] ?? 1) * (m.s?.[2] ?? 1) * 36, 0)
  // tepi bangunan lama di selatan dibulatkan ke garis kisi: selisih kecil diperbolehkan
  expect(Math.abs(roof - (foot - open)) / foot).toBeLessThan(0.005); expect(Math.abs(ceil - (foot - open)) / foot).toBeLessThan(0.005)
  // tidak ada petak langit-langit di atas petak kubah
  for (const c of N.domeCourts()) expect(N.nabawiCeiling().some((m) => m.p[0] > c.x0 && m.p[0] < c.x1 && m.p[2] > c.z0 && m.p[2] < c.z1)).toBe(false)
})
test('menara tidak tertabrak tiang', () => {
  const cols = N.nabawiColumns()
  for (const m of MINARETS) expect(cols.some((p: Pt) => Math.hypot(p[0] - m[0], p[1] - m[1]) < 5.5)).toBe(false)
})

// ---------- langkah 2: bangunan lama
test('petak bagian Utsmani diturunkan dari sumber: pagar kamar makam 16 × 15 m di titik Kubah Hijau, Raudhah 22 m dan 26,5 m kali 15 m', () => {
  expect(CHAMBER.x1 - CHAMBER.x0).toBeCloseTo(16, 5); expect(CHAMBER.z1 - CHAMBER.z0).toBeCloseTo(15, 5)
  expect((CHAMBER.x0 + CHAMBER.x1) / 2).toBeCloseTo(DOME[0], 5); expect((CHAMBER.z0 + CHAMBER.z1) / 2).toBeCloseTo(DOME[1], 5)
  expect(3 * OT_BAY.x).toBeCloseTo(16, 5); expect(3 * OT_BAY.z).toBeCloseTo(15, 5)
  // Raudhah yang terlihat 22 m (empat petak 21,3), dari mimbar sampai kamar 26,5 m (lima petak 26,7), lebarnya 15 m
  expect(Math.abs(RAWDAH.x1 - RAWDAH.x0 - 22)).toBeLessThan(1); expect(Math.abs(5 * OT_BAY.x - 26.5)).toBeLessThan(0.5); expect(RAWDAH.z1 - RAWDAH.z0).toBeCloseTo(15, 5)
  expect(RAWDAH.x1).toBeCloseTo(CHAMBER.x0, 5)
  // Kubah Hijau tetap di dalam bangunan lama dan Raudhah di bagian Utsmani
  expect(CHAMBER.x1 < MQ.oldX1 && CHAMBER.z0 > MQ.zOttoman && CHAMBER.z1 < MQ.zQibla && RAWDAH.x0 > MQ.oldX0).toBe(true)
})
test('tiang bagian Utsmani: di kisi 5,33 × 5 m, tidak ada di dalam pagar kamar makam, pagar itu sendiri bertiang di tiap simpulnya', () => {
  const cells = N.ottomanCells(), at = new Map(cells.map((c) => [`${c.i},${c.j}`, c.p]))
  expect(N.OT_XS.length).toBe(18); expect(N.OT_ZS.length).toBe(10)
  expect(N.OT_XS[0] - MQ.oldX0).toBeGreaterThan(1.5); expect(MQ.oldX1 - N.OT_XS[17]).toBeGreaterThan(1.5); expect(MQ.zQibla - N.OT_ZS[9]).toBeGreaterThan(3)
  for (const { p, i, j } of cells) {
    const e = at.get(`${i + 1},${j}`), s = at.get(`${i},${j + 1}`)
    if (e) expect(e[0] - p[0]).toBeCloseTo(OT_BAY.x, 5)
    if (s && j > 0) expect(s[1] - p[1]).toBeCloseTo(OT_BAY.z, 5)
    expect(p[0] > CHAMBER.x0 + 0.1 && p[0] < CHAMBER.x1 - 0.1 && p[1] > CHAMBER.z0 + 0.1 && p[1] < CHAMBER.z1 - 0.1).toBe(false)
    expect(p[0] > MQ.oldX0 && p[0] < MQ.oldX1 && p[1] >= MQ.zOttoman && p[1] < MQ.zQibla).toBe(true)
  }
  expect(cells.length).toBeGreaterThan(150); expect(cells.length).toBeLessThan(180)
  // sisi barat dan selatan pagar (yang menghadap Raudhah dan lorong Muwajahah) bertiang lengkap
  for (let k = 0; k <= 3; k++) { expect(cells.some((c) => Math.hypot(c.p[0] - CHAMBER.x0, c.p[1] - (CHAMBER.z0 + k * OT_BAY.z)) < 0.01)).toBe(true); expect(cells.some((c) => Math.hypot(c.p[0] - (CHAMBER.x0 + k * OT_BAY.x), c.p[1] - CHAMBER.z1) < 0.01)).toBe(true) }
  // tiang bagian Saudi pertama berhenti sebelum batas bagian Utsmani
  for (const c of N.oldCells()) expect(c.p[1]).toBeLessThan(MQ.zOttoman - 5)
})
test('empat pintu bagian Utsmani jatuh di tengah lorong; Bab as-Salam segaris dengan lorong Muwajahah di depan pagar', () => {
  const rows = N.OT_ZS, gates = MOSQUE_WALLS.filter((s) => s.a[0] === s.b[0] && (s.a[0] === MQ.oldX0 || s.a[0] === MQ.oldX1)).flatMap((s) => s.gates)
  expect(gates.length).toBe(4)
  for (const g of gates) expect(Math.min(...rows.map((z) => Math.abs(z - g)))).toBeCloseTo(OT_BAY.z / 2, 5)
  expect(gates).toContain(MUWAJAHAH_Z); expect(MUWAJAHAH_Z - CHAMBER.z1).toBeCloseTo(OT_BAY.z / 2, 5); expect(MUWAJAHAH[1]).toBe(CHAMBER.z1)
  // letak di peta: Gerbang 1 z −30, Gerbang 2 z −42, Gerbang 41 z −24, Gerbang 40 z −50; geseran paling banyak 1,5 m
  for (const z of [-30, -42, -24, -50]) expect(Math.min(...gates.map((g) => Math.abs(g - z)))).toBeLessThanOrEqual(1.5)
})
test('mimbar di ujung barat Raudhah, Mihrab Nabawi di timurnya, Mihrab Sulaimani di baratnya, Mihrab Utsmani di dinding kiblat; semuanya di antara tiang', () => {
  const cols = N.nabawiColumns(), byId = Object.fromEntries(MIHRABS.map((m) => [m.id, m.p]))
  expect(MIMBAR[0] > RAWDAH.x0 && MIMBAR[0] < RAWDAH.x0 + OT_BAY.x && MIMBAR[1] > RAWDAH.z0 && MIMBAR[1] < RAWDAH.z1).toBe(true)
  expect(byId.nabawi[0]).toBeGreaterThan(MIMBAR[0]); expect(byId.nabawi[0]).toBeLessThan(RAWDAH.x1); expect(byId.nabawi[1]).toBe(RAWDAH.z1)
  expect(byId.sulaimani[0]).toBeLessThan(MIMBAR[0]); expect(MQ.zQibla - byId.utsmani[1]).toBeLessThan(1.5)
  // badan mihrab selebar 3,4 m dan mimbar 1,7 × 3 m tidak menimpa tiang
  for (const p of Object.values(byId)) expect(cols.some((c) => Math.abs(c[0] - p[0]) < 2.2 && Math.abs(c[1] - p[1]) < 0.9)).toBe(false)
  expect(cols.some((c) => Math.abs(c[0] - MIMBAR[0]) < 1.4 && Math.abs(c[1] - MIMBAR[1]) < 2)).toBe(false)
  for (const m of [...MIHRABS, ...PILLARS]) { expect(m.name.length).toBeGreaterThan(5); expect(/[\u0600-\u06ff]/.test(m.arab)).toBe(true); expect(m.note.length).toBeGreaterThan(10) }
})
test('enam tiang bernama di Raudhah adalah tiang sungguhan; tiga di antaranya di garis pagar kamar makam', () => {
  const cols = N.ottomanColumns()
  expect(PILLARS.map((p) => p.id)).toEqual(['mukhallaqah', 'aisyah', 'taubah', 'sarir', 'mahras', 'wufud'])
  for (const p of PILLARS) {
    expect(cols.some((c) => Math.hypot(c[0] - p.p[0], c[1] - p.p[1]) < 0.01)).toBe(true)
    expect(p.p[0] >= RAWDAH.x0 - 0.01 && p.p[0] <= RAWDAH.x1 + 0.01 && p.p[1] >= RAWDAH.z0 - 0.01 && p.p[1] <= RAWDAH.z1 + 0.01).toBe(true)
  }
  expect(PILLARS.filter((p) => Math.abs(p.p[0] - CHAMBER.x0) < 0.01).map((p) => p.id)).toEqual(['sarir', 'mahras', 'wufud'])
  // Mukhallaqah di samping Mihrab Nabawi; Taubah di timur Aisyah; Sarir di timur Taubah
  const P = Object.fromEntries(PILLARS.map((p) => [p.id, p.p])), mih = MIHRABS.find((m) => m.id === 'nabawi')!.p
  expect(Math.hypot(P.mukhallaqah[0] - mih[0], P.mukhallaqah[1] - mih[1])).toBeLessThan(3)
  expect(P.taubah[0] - P.aisyah[0]).toBeCloseTo(OT_BAY.x, 5); expect(P.sarir[0] - P.taubah[0]).toBeCloseTo(OT_BAY.x, 5); expect(P.taubah[1]).toBe(P.aisyah[1])
})
test('tiap petak penuh bagian Utsmani berkubah, kecuali di bawah Kubah Hijau; kubah atap dan langit-langit berkubah sama banyak', () => {
  const bays = N.ottomanBays(), domed = bays.filter((b) => b.domed)
  expect(bays.reduce((s, b) => s + b.w * b.d, 0)).toBeGreaterThan((MQ.oldX1 - MQ.oldX0) * (MQ.zQibla - MQ.zOttoman))
  expect(domed.length).toBe(17 * 8 - 9); expect(N.silverDomes().length).toBe(domed.length); expect(N.ottomanDomeCeilings().length).toBe(domed.length)
  for (const b of domed) { expect(b.w).toBeCloseTo(OT_BAY.x, 5); expect(b.d).toBeCloseTo(OT_BAY.z, 5); expect(b.x > CHAMBER.x0 && b.x < CHAMBER.x1 && b.z > CHAMBER.z0 && b.z < CHAMBER.z1).toBe(false) }
  // dua kubah yang lebih besar: di depan Mihrab Utsmani dan di balik Bab as-Salam
  expect(N.silverDomes().filter((d) => (d.s?.[0] ?? 1) > 2.5).length).toBe(2)
  expect(N.greenDome()[0].p[0]).toBe(DOME[0]); expect(N.greenDome()[0].p[2]).toBe(DOME[1])
})
