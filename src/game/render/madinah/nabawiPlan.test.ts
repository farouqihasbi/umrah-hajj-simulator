import { expect, test } from 'bun:test'
import { BIG_GATES, CHAMBER, DOME, ESCALATORS, FENCE_GATES, GATE, PLAZA_RING, SERVICES, fenceRuns, MIMBAR, MIMBAR_BOX, MINARETS, gateDoors, gateFace, MOSQUE_WALLS, MQ, MUWAJAHAH_Z, NB_BAY, OLD_AXIS, OLD_WALLS, OT_BAY, RAWDAH, solidRuns, type Pt } from '../../config/madinah'
import { inPoly } from '../../config/haram'
import { NABAWI_STEPS, QUBA_STEPS } from '../../data/madinahMission'
import { MIHRABS, MUWAJAHAH, PILLARS } from '../../data/nabawiOld'
import { DOME_BAYS, DOME_MAP, DOME_SPAN, SLIDING_DOMES } from './domes'
import { FLOOR_MOTIFS, MARBLE_RING, floorUv, foldUmbrella } from './pelataran'
import * as N from './nabawiModules'
import { nabawiDalamMods } from './nabawiDalamModules'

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
  for (const a of courts) for (const b of courts) if (a !== b) expect(a.x1 <= b.x0 - 5.99 || b.x1 <= a.x0 - 5.99 || a.z1 <= b.z0 - 5.99 || b.z1 <= a.z0 - 5.99).toBe(true)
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
test('tiap pintu tunggal bisa dilalui: 8 m ke dalam dan ke luar dari sumbunya tidak ada tiang, dan sumbu pintu luar jatuh di tengah petak', () => {
  const cols = N.nabawiColumns(), spots = N.gateSpots()
  expect(spots.length).toBe(MOSQUE_WALLS.reduce((n, s) => n + s.gates.length, 0) + OLD_WALLS.reduce((n, s) => n + s.gates.length, 0) - BIG_GATES.length)
  // pintu bagian Utsmani membuka ke lorong selebar 4 atau 5 m di antara dua baris tiang: yang diperiksa lorongnya bebas
  const ott = (g: { x: number; z: number; alongX: boolean }) => !g.alongX && (g.x === MQ.oldX0 || g.x === MQ.oldX1) && g.z > MQ.zOttoman
  for (const g of spots) for (let d = -8; d <= 8; d += 0.5) {
    const x = g.alongX ? g.x : g.x + d, z = g.alongX ? g.z + d : g.z
    expect({ g, d, hit: cols.some((p) => Math.hypot(p[0] - x, p[1] - z) < (ott(g) ? 1.9 : 2.9)) }).toEqual({ g, d, hit: false })
  }
  for (const s of MOSQUE_WALLS) for (const g of s.gates) {
    const alongX = s.a[1] === s.b[1], inWing = alongX ? s.a[1] === MQ.zNorth || s.a[1] === MQ.zWing : s.a[0] === MQ.x0 || s.a[0] === MQ.x1
    if (!inWing) continue
    const k = alongX ? (g - MQ.x0) / NB_BAY : (g - MQ.zNorth) / NB_BAY
    expect(k - Math.floor(k)).toBeCloseTo(0.5, 5)
  }
})
test('bukaan pintu bebas dari ruas dinding padat: orang selebar bahu bisa lewat di tengah dan 2,5 m ke kiri-kanannya (1,3 m di pintu Utsmani yang lebih sempit)', () => {
  // kotak tabrakan tiap ruas dinding seperti di Nabawi.tsx: tebal paling sedikit 1,5 m, ditambah 0,4 m jari-jari badan pemain
  const runs = N.wallSolids()
  const solid = (x: number, z: number) => runs.some(({ a, b }) => Math.abs(x - (a[0] + b[0]) / 2) < Math.max(1.5, Math.abs(b[0] - a[0])) / 2 + 0.4 && Math.abs(z - (a[1] + b[1]) / 2) < Math.max(1.5, Math.abs(b[1] - a[1])) / 2 + 0.4)
  for (const g of N.gateSpots()) for (const o of !g.alongX && g.z > MQ.zWing ? [-1.3, 0, 1.3] : [-2.5, 0, 2.5]) for (let d = -3; d <= 3; d += 0.25) {
    const x = g.alongX ? g.x + o : g.x + d, z = g.alongX ? g.z + d : g.z + o
    expect({ g, o, d, solid: solid(x, z) }).toEqual({ g, o, d, solid: false })
  }
  // dan dinding di luar bukaan benar-benar padat: 6 m dari sumbu pintu
  for (const g of N.gateSpots()) expect(solid(g.alongX ? g.x + 6 : g.x, g.alongX ? g.z : g.z + 6)).toBe(true)
})
test('lengkung menghubungkan tiang yang bersebelahan; langit-langit dan atap menutup seluruh bangunan kecuali petak kubah dan halaman', () => {
  const cols = N.nabawiColumns(), near = (x: number, z: number) => cols.some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.01)
  for (const [span, a] of [...N.saudiArches().map((m) => [NB_BAY, m] as const), ...N.ottomanArches().map((m) => [OT_BAY.z, m] as const)]) {
    const half = ((a.s?.[0] ?? 1) * span) / 2, [x, , z] = a.p, ew = !a.ry
    expect(near(x - (ew ? half : 0), z - (ew ? 0 : half)) && near(x + (ew ? half : 0), z + (ew ? 0 : half))).toBe(true)
  }
  const foot = (MQ.x1 - MQ.x0) * (MQ.zWing - MQ.zNorth) + (MQ.oldX1 - MQ.oldX0) * (MQ.zQibla - MQ.zWing), open = 27 * 324 + N.COURTS.reduce((s, c) => s + area(c), 0) - N.porchRects().reduce((s, c) => s + area(c), 0)
  const roof = N.nabawiRoof().reduce((s, r) => s + area(r), 0), ceil = N.saudiCeiling().reduce((s, m) => s + (m.s?.[0] ?? 1) * (m.s?.[2] ?? 1) * 36, 0) + N.ottomanBays().reduce((s, b) => s + b.w * b.d, 0)
  // tepi bangunan lama di selatan dibulatkan ke garis kisi: selisih kecil diperbolehkan
  expect(Math.abs(roof - (foot - open)) / foot).toBeLessThan(0.005); expect(Math.abs(ceil - (foot - open)) / foot).toBeLessThan(0.005)
  // tidak ada petak langit-langit di atas petak kubah
  for (const c of N.domeCourts()) expect(N.saudiCeiling().some((m) => m.p[0] > c.x0 && m.p[0] < c.x1 && m.p[2] > c.z0 && m.p[2] < c.z1)).toBe(false)
})
test('menara tidak tertabrak tiang', () => {
  const cols = N.nabawiColumns()
  MINARETS.forEach((m, i) => expect(cols.some((p: Pt) => Math.hypot(p[0] - m[0], p[1] - m[1]) < N.minaretClear(i))).toBe(false))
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
test('enam pintu bagian Utsmani jatuh di tengah lorong; Bab as-Salam segaris dengan lorong Muwajahah di depan pagar', () => {
  const rows = N.OT_ZS, gates = MOSQUE_WALLS.filter((s) => s.a[0] === s.b[0] && (s.a[0] === MQ.oldX0 || s.a[0] === MQ.oldX1)).flatMap((s) => s.gates)
  expect(gates.length).toBe(6)
  for (const g of gates) { const d = rows.map((z) => z - g), below = Math.max(...d.filter((v) => v < 0)), above = Math.min(...d.filter((v) => v > 0)); expect(-below).toBeCloseTo(above, 5); expect(above).toBeGreaterThanOrEqual(2) }
  expect(gates).toContain(MUWAJAHAH_Z); expect(MUWAJAHAH_Z - CHAMBER.z1).toBeCloseTo(OT_BAY.z / 2, 5); expect(MUWAJAHAH[1]).toBe(CHAMBER.z1)
  // titik pintu di garis luar peta: as-Salam z −26,6; Abu Bakar −40,7; ar-Rahmah −60,7; al-Baqi' −27,7; an-Nisa −59,7. Geseran ke tengah lorong paling banyak 3,9 m
  for (const z of [-26.6, -40.7, -60.7, -27.7, -59.7]) expect(Math.min(...gates.map((g) => Math.abs(g - z)))).toBeLessThanOrEqual(3.95)
  // Bab as-Salam dan Bab al-Baqi' berhadapan di ujung lorong Muwajahah; Bab ar-Rahmah dan Bab an-Nisa berhadapan
  const west = MOSQUE_WALLS.find((s) => s.a[0] === MQ.oldX0 && s.b[0] === MQ.oldX0)!.gates, east = MOSQUE_WALLS.find((s) => s.a[0] === MQ.oldX1 && s.b[0] === MQ.oldX1)!.gates
  expect(west).toContain(MUWAJAHAH_Z); expect(east).toContain(MUWAJAHAH_Z); expect(west.filter((g) => east.includes(g)).length).toBe(2)
})
test('mimbar di ujung barat Raudhah, Mihrab Nabawi di timurnya, Mihrab Sulaimani di baratnya, Mihrab Utsmani di dinding kiblat; semuanya di antara tiang', () => {
  const cols = N.nabawiColumns(), byId = Object.fromEntries(MIHRABS.map((m) => [m.id, m.p]))
  expect(MIMBAR[0] > RAWDAH.x0 && MIMBAR[0] < RAWDAH.x0 + OT_BAY.x && MIMBAR[1] > RAWDAH.z0 && MIMBAR[1] < RAWDAH.z1).toBe(true)
  expect(byId.nabawi[0]).toBeGreaterThan(MIMBAR[0]); expect(byId.nabawi[0]).toBeLessThan(RAWDAH.x1); expect(byId.nabawi[1]).toBe(RAWDAH.z1)
  expect(byId.sulaimani[0]).toBeLessThan(MIMBAR[0]); expect(MQ.zQibla - byId.utsmani[1]).toBeLessThan(1.5)
  // badan mihrab selebar 3,4 m dan tapak mimbar tidak menimpa tiang
  for (const p of Object.values(byId)) expect(cols.some((c) => Math.abs(c[0] - p[0]) < 2.2 && Math.abs(c[1] - p[1]) < 0.9)).toBe(false)
  expect(cols.some((c) => c[0] > MIMBAR_BOX.x0 - 0.5 && c[0] < MIMBAR_BOX.x1 + 0.5 && c[1] > MIMBAR_BOX.z0 && c[1] < MIMBAR_BOX.z1)).toBe(false)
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
  // dikurangi sembilan petak di bawah Kubah Hijau dan dua petak kaki menara sisi kiblat
  expect(domed.length).toBe(17 * 8 - 9 - 2); expect(N.silverDomes().length).toBe(domed.length); expect(nabawiDalamMods().nd_kubah_lama.length).toBe(domed.length)
  for (const b of domed) { expect(b.w).toBeCloseTo(OT_BAY.x, 5); expect(b.d).toBeCloseTo(OT_BAY.z, 5); expect(b.x > CHAMBER.x0 && b.x < CHAMBER.x1 && b.z > CHAMBER.z0 && b.z < CHAMBER.z1).toBe(false) }
  // dua kubah yang lebih besar: di depan Mihrab Utsmani dan di balik Bab as-Salam
  expect(N.silverDomes().filter((d) => (d.s?.[0] ?? 1) > 2.5).length).toBe(2)
  expect(N.greenDome()[0].p[0]).toBe(DOME[0]); expect(N.greenDome()[0].p[2]).toBe(DOME[1])
})

// ---------- langkah 3: gerbang dan menara
test('sembilan gerbang besar: tujuh berpintu lima di utara, barat dan timur, dua berpintu tiga di selatan perluasan; Gerbang Raja Fahd di tengah sisi utara', () => {
  const five = BIG_GATES.filter((g) => gateDoors(g.kind) === 5), three = BIG_GATES.filter((g) => gateDoors(g.kind) === 3)
  expect(five.length).toBe(7); expect(three.length).toBe(2)
  expect(five.filter((g) => g.z === MQ.zNorth).length).toBe(3); expect(five.filter((g) => g.x === MQ.x0).length).toBe(2); expect(five.filter((g) => g.x === MQ.x1).length).toBe(2)
  for (const g of three) expect(g.z).toBe(MQ.zWing)
  const fahd = BIG_GATES.filter((g) => g.kind === 'fahd'); expect(fahd.length).toBe(1); expect(fahd[0].z).toBe(MQ.zNorth)
  // di tengah sisi utara (selisih dari tengah paling banyak satu petak), diapit dua menara 104 m
  expect(Math.abs(fahd[0].x - (MQ.x0 + MQ.x1) / 2)).toBeLessThanOrEqual(NB_BAY)
  const flank = MINARETS.slice(4).filter((m) => Math.abs(m[1] - MQ.zNorth) < 3 && Math.abs(m[0] - fahd[0].x) < 40)
  expect(flank.length).toBe(2); expect(flank.some((m) => m[0] < fahd[0].x) && flank.some((m) => m[0] > fahd[0].x)).toBe(true)
  // tiap gerbang besar terdaftar sebagai pintu di dindingnya, dan sumbunya di tengah petak
  for (const g of BIG_GATES) {
    expect(MOSQUE_WALLS.some((s) => (s.a[1] === s.b[1] ? g.alongX && s.a[1] === g.z && s.gates.includes(g.x) : !g.alongX && s.a[0] === g.x && s.gates.includes(g.z)))).toBe(true)
    const k = g.alongX ? (g.x - MQ.x0) / NB_BAY : (g.z - MQ.zNorth) / NB_BAY; expect(k - Math.floor(k)).toBeCloseTo(0.5, 5)
  }
  // letak di peta: tengah tonjolan gerbang di garis luar (utara x 130,7; 3,6; −118; barat dan timur z −117,9 dan −252,5; selatan x −120,3 dan 139,7)
  const map: [number, number][] = [[130.7, MQ.zNorth], [3.6, MQ.zNorth], [-118, MQ.zNorth], [MQ.x0, -117.9], [MQ.x0, -252.5], [MQ.x1, -117.9], [MQ.x1, -252.5], [-120.3, MQ.zWing], [139.7, MQ.zWing]]
  for (const [x, z] of map) expect(BIG_GATES.some((g) => Math.hypot(g.x - x, g.z - z) <= 2.3)).toBe(true)
})
test('pintu gerbang besar: daun 3 × 6 m tiap satu petak, bukaan bebas, pilar di antaranya padat, tidak ada tiang di jalur tiap pintu', () => {
  expect(GATE.doorW).toBe(3); expect(GATE.doorH).toBe(6); expect(GATE.pitch).toBe(NB_BAY)
  const { runs, towers } = N.bigGateSolids(), cols = N.nabawiColumns(), doors = N.bigDoors(), walls = N.wallSolids()
  expect(doors.length).toBe(7 * 5 + 2 * 3); expect(towers.length).toBe(18)
  const hit = (rs: { a: Pt; b: Pt }[], x: number, z: number) => rs.some(({ a, b }) => Math.abs(x - (a[0] + b[0]) / 2) < Math.max(1.5, Math.abs(b[0] - a[0])) / 2 + 0.4 && Math.abs(z - (a[1] + b[1]) / 2) < Math.max(1.5, Math.abs(b[1] - a[1])) / 2 + 0.4)
  for (const d of doors) {
    // badan selebar 0,8 m lewat di tengah pintu dan 0,7 m ke kiri-kanannya, dari 4 m di luar muka gerbang sampai 14 m ke dalam
    for (const o of [-0.7, 0, 0.7]) for (let t = -14; t <= 4; t += 0.25) {
      const g = BIG_GATES.find((b) => (b.alongX ? d.alongX && Math.abs(b.z + b.out * GATE.porch - d.p[1]) < 0.01 && Math.abs(b.x - d.p[0]) < 13 : !d.alongX && Math.abs(b.x + b.out * GATE.porch - d.p[0]) < 0.01 && Math.abs(b.z - d.p[1]) < 13))!
      const x = d.alongX ? d.p[0] + o : d.p[0] + g.out * t, z = d.alongX ? d.p[1] + g.out * t : d.p[1] + o
      expect({ d, o, t, solid: hit(runs, x, z) || hit(walls, x, z) || towers.some((r) => x > r.x0 - 0.4 && x < r.x1 + 0.4 && z > r.z0 - 0.4 && z < r.z1 + 0.4) || cols.some((c) => Math.hypot(c[0] - x, c[1] - z) < 1.4) }).toEqual({ d, o, t, solid: false })
    }
    // pilar di antara dua pintu (3 m dari sumbu pintu) padat
    const px = d.alongX ? d.p[0] + 3 : d.p[0], pz = d.alongX ? d.p[1] : d.p[1] + 3
    expect(hit(runs, px, pz) || towers.some((r) => px >= r.x0 - 0.4 && px <= r.x1 + 0.4 && pz >= r.z0 - 0.4 && pz <= r.z1 + 0.4)).toBe(true)
  }
  // menara pintu tidak menimpa menara masjid, dan serambi tercakup atap
  for (const r of towers) for (const m of MINARETS) expect(m[0] > r.x0 - 3.6 && m[0] < r.x1 + 3.6 && m[1] > r.z0 - 3.6 && m[1] < r.z1 + 3.6).toBe(false)
  expect(N.porchRects().length).toBe(9); for (const r of N.porchRects()) expect(Math.min(r.x1 - r.x0, r.z1 - r.z0)).toBeCloseTo(GATE.porch, 5)
  for (const g of BIG_GATES) expect(N.porchColumns().filter((c) => (g.alongX ? c[1] === g.z && Math.abs(c[0] - g.x) <= gateFace(g.kind) + 0.01 : c[0] === g.x && Math.abs(c[1] - g.z) <= gateFace(g.kind) + 0.01)).length).toBe(gateDoors(g.kind) + 1)
})
test('sepuluh menara di letak peta: empat menara lama 70 m, enam menara perluasan 104 m; dua menara sisi kiblat berdiri di selatan lorong Muwajahah', () => {
  // letak dan tinggi di peta (OpenStreetMap)
  const map: [number, number, number][] = [[-34.6, -23.8, 70], [45.3, -24.9, 70], [-40.4, -190.2, 70], [48.9, -190, 70], [-187.6, -86.3, 104], [199.3, -84.5, 104], [-186.6, -280.2, 104], [199.4, -281.4, 104], [-26.5, -292.3, 104], [38.1, -291.3, 104]]
  expect(MINARETS.length).toBe(10)
  MINARETS.forEach((m, i) => expect(Math.hypot(m[0] - map[i][0], m[1] - map[i][1])).toBeLessThanOrEqual(i < 2 ? 1.8 : 0.6))
  expect((['menara_salam', 'menara_utama', 'menara_nb70'] as const).map((k) => N.minaretMods(k).length)).toEqual([1, 1, 2]); expect(N.minaretMods('menara_nb104').length).toBe(map.filter((m) => m[2] === 104).length)
  // dua menara sisi kiblat: di tengah satu petak bagian Utsmani, tepat di selatan lorong Muwajahah, tidak di lorongnya
  for (const m of MINARETS.slice(0, 2)) {
    expect(N.OT_XS.some((x) => Math.abs(m[0] - x - OT_BAY.x / 2) < 1e-6)).toBe(true); expect(m[1] - MUWAJAHAH_Z).toBeCloseTo(OT_BAY.z, 5)
    // kaki menara 4,7 m muat di petak 5,33 × 5 m; tiang di sudut petaknya tetap ada (kecuali satu di menara timur, yang jatuh di garis tiang pertama di depan Bab al-Baqi')
    const corners = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => N.ottomanColumns().some((c) => Math.hypot(c[0] - (m[0] + (sx * OT_BAY.x) / 2), c[1] - (m[1] + (sz * OT_BAY.z) / 2)) < 0.01)))
    expect(corners.filter(Boolean).length).toBeGreaterThanOrEqual(3)
  }
})
test('empat bangunan eskalator di letak peta: di dalam perluasan, tidak menimpa petak kubah, tiang atau pintu', () => {
  expect(ESCALATORS.length).toBe(4); expect(N.escalatorMods().length).toBe(4)
  const cols = N.nabawiColumns(), courts = N.domeCourts()
  for (const e of ESCALATORS) {
    const r = { x0: e.c[0] - e.hx, x1: e.c[0] + e.hx, z0: e.c[1] - e.hz, z1: e.c[1] + e.hz }
    expect(r.x0 > MQ.x0 && r.x1 < MQ.x1 && r.z0 > MQ.zNorth && r.z1 < MQ.zWing).toBe(true)
    // menempel sisi dalam dinding: paling jauh 5 m dari dinding barat, timur atau selatan perluasan
    expect(Math.min(r.x0 - MQ.x0, MQ.x1 - r.x1, MQ.zWing - r.z1)).toBeLessThan(5)
    for (const c of courts) expect(r.x0 < c.x1 && r.x1 > c.x0 && r.z0 < c.z1 && r.z1 > c.z0).toBe(false)
    expect(cols.some((c) => c[0] > r.x0 - 0.8 && c[0] < r.x1 + 0.8 && c[1] > r.z0 - 0.8 && c[1] < r.z1 + 0.8)).toBe(false)
    for (const g of N.gateSpots()) expect(g.alongX ? Math.abs(g.x - e.c[0]) < e.hx + 3.6 && Math.abs(g.z - e.c[1]) < e.hz + 3 : Math.abs(g.z - e.c[1]) < e.hz + 3.6 && Math.abs(g.x - e.c[0]) < e.hx + 3).toBe(false)
  }
})

// ---------- langkah 4: pelataran
const segDist = (x: number, z: number, a: Pt, b: Pt) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) }
test('27 kubah geser di letak peta: tiap petak di peta punya satu kubah paling jauh 5,5 m darinya', () => {
  expect(DOME_MAP.length).toBe(27)
  const used = new Set<number>()
  for (const [x, z] of DOME_MAP) {
    const k = SLIDING_DOMES.findIndex(([a, b]) => Math.hypot(a - x, b - z) < 5.5)
    expect({ x, z, k: k >= 0 }).toEqual({ x, z, k: true }); expect(used.has(k)).toBe(false); used.add(k)
  }
  // petak tengah tiap kelompok berada di sumbu gerbang utamanya
  for (const g of BIG_GATES.filter((b) => b.alongX && b.z === MQ.zNorth)) expect(SLIDING_DOMES.some(([x]) => Math.abs(x - g.x) < 0.01)).toBe(true)
  for (const g of BIG_GATES.filter((b) => !b.alongX && b.z === -254.3)) expect(SLIDING_DOMES.some(([, z]) => Math.abs(z - g.z) < 0.01)).toBe(true)
})
test('pagar halaman mengikuti garis peta: 48 gerbang bernomor 301–369 terletak di garis pagar dan celahnya bebas', () => {
  expect(PLAZA_RING.length).toBe(13); expect(FENCE_GATES.length).toBe(48)
  // nomor 301 sampai 369 tanpa 306 (tidak ada di peta)
  const nums = FENCE_GATES.flatMap((g) => { const [a, b = a] = g.n.split('–').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i) })
  expect(nums.sort((a, b) => a - b)).toEqual(Array.from({ length: 69 }, (_, i) => 301 + i).filter((n) => n !== 306))
  const edges = PLAZA_RING.map((a, i) => [a, PLAZA_RING[(i + 1) % PLAZA_RING.length]] as [Pt, Pt]), runs = fenceRuns()
  for (const g of FENCE_GATES) {
    expect(Math.min(...edges.map(([a, b]) => segDist(g.x, g.z, a, b)))).toBeLessThan(0.6)
    // orang lewat di tengah celah dan sampai 1,5 m dari tepinya tanpa menyentuh pagar (tebal tabrakan 0,75 m, badan 0,4 m)
    expect({ n: g.n, d: Math.min(...runs.map((r) => segDist(g.x, g.z, r.a, r.b))) >= g.half - 0.01 }).toEqual({ n: g.n, d: true }); expect(g.half).toBeGreaterThanOrEqual(4.5)
  }
  for (const r of runs) expect(Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1])).toBeGreaterThan(0.5)
  // panjang pagar padat ditambah celah = keliling garis pagar
  const per = edges.reduce((s, [a, b]) => s + Math.hypot(b[0] - a[0], b[1] - a[1]), 0), solid = runs.reduce((s, r) => s + Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), 0)
  expect(per).toBeGreaterThan(2300); expect(per).toBeLessThan(2500); expect(solid).toBeGreaterThan(per * 0.6); expect(solid).toBeLessThan(per - 48 * 8)
  // bangunan masjid seluruhnya di dalam pagar; di peta pagar tenggara lewat 1,2 m dari sudut tenggara perluasan, sudut lainnya paling sedikit 50 m dari pagar
  for (const [x, z] of N.MOSQUE_POLY) expect(N.inPlaza(x, z, x === MQ.x1 && z === MQ.zWing ? 1 : 50)).toBe(true)
  expect(N.fencePiers().length).toBeGreaterThan(80); expect(N.plazaLabels().length).toBe(48 * 2 + 36 * 2)
})
test('36 bangunan layanan bernomor 201–236 di letak peta: di dalam pagar, di luar masjid, tidak saling menimpa', () => {
  expect(SERVICES.map((v) => v.n)).toEqual(Array.from({ length: 36 }, (_, i) => 201 + i)); expect(N.serviceMods().length).toBe(36)
  for (const v of SERVICES) {
    expect(v.w).toBeGreaterThan(11); expect(v.w).toBeLessThan(18); expect(v.d).toBeGreaterThan(10.5); expect(v.d).toBeLessThan(17)
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = v.x + (sx * v.w) / 2, z = v.z + (sz * v.d) / 2; expect({ n: v.n, in: N.inPlaza(x, z, 1) }).toEqual({ n: v.n, in: true }); expect(N.mosqueDist(x, z)).toBeGreaterThan(20) }
    for (const o of SERVICES) if (o !== v) expect(Math.abs(o.x - v.x) > (o.w + v.w) / 2 + 20 || Math.abs(o.z - v.z) > (o.d + v.d) / 2 + 20).toBe(true)
  }
})
test('250 payung halaman di kisi 26 m: di dalam pagar, 14 m dari dinding masjid, di luar bangunan layanan dan celah gerbang', () => {
  const u = N.plazaUmbrellas(); expect(u.length).toBe(250); expect(N.UMBRELLA_PITCH).toBe(26)
  const ax = (MQ.x0 + MQ.x1) / 2
  for (const { p: [x, , z], s } of u) {
    expect(N.inPlaza(x, z, 9)).toBe(true); expect(N.mosqueDist(x, z)).toBeGreaterThanOrEqual(14); expect(N.inService(x, z, 1.5)).toBe(false)
    expect(FENCE_GATES.some((g) => Math.hypot(g.x - x, g.z - z) < 14)).toBe(false)
    // kisi simetris terhadap sumbu Gerbang Raja Fahd
    const k = (x - ax - 13) / 26; expect(Math.abs(k - Math.round(k))).toBeLessThan(1e-6)
    expect(s![1] === 1 || Math.abs(s![1] - 15.03 / 14.04) < 1e-9).toBe(true)
  }
  for (let a = 0; a < u.length; a++) for (let b = a + 1; b < u.length; b++) expect(Math.hypot(u[a].p[0] - u[b].p[0], u[a].p[2] - u[b].p[2])).toBeGreaterThanOrEqual(25.99)
  // dua ketinggian berselang: payung bertetangga tidak sama tinggi
  for (const a of u) for (const b of u) if (Math.abs(Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]) - 26) < 0.01) expect(a.s![1] !== b.s![1]).toBe(true)
  // tajuk (setengah lebar 13 m) tidak mengenai menara pintu gerbang besar
  for (const t of N.bigGateSolids().towers) for (const { p: [x, , z] } of u) expect(x < t.x0 - 13 || x > t.x1 + 13 || z < t.z0 - 13 || z > t.z1 + 13).toBe(true)
})
test('bagian luar: dinding Utsmani hanya di selatan perluasan, tiang serambi tidak menghalangi pintu, nomor pintu di muka menara pintu', () => {
  for (const m of [...N.ottomanWalls(), ...N.ottomanGates()]) expect(m.p[2]).toBeGreaterThan(MQ.zWing)
  expect(N.ottomanGates().length).toBe(6)
  // semua pintu dan ruas dinding tetap terpasang, hanya terbagi menurut bangunannya
  expect(N.nabawiGates().length + N.ottomanGates().length).toBe(N.gateSpots().length)
  const pairs = N.porchPairs(), towers = N.bigGateSolids().towers; expect(pairs.length).toBe(41 * 2)
  for (const d of N.bigDoors()) for (const q of pairs) { const along = d.alongX ? Math.abs(q[0] - d.p[0]) : Math.abs(q[1] - d.p[1]), off = d.alongX ? Math.abs(q[1] - d.p[1]) : Math.abs(q[0] - d.p[0]); if (off < 2) expect(along - N.PORCH_PAIR.half).toBeGreaterThan(GATE.doorW / 2 + 0.4) }
  const nums = N.gateNumbers(), of = (gx: number, gz: number) => nums.filter((n) => Math.hypot(n.p[0] - gx, n.p[2] - gz) < 26).map((n) => n.t)
  expect(nums.length).toBe(7 * 4 + 2 * 2 + 10 * 2); expect(of(MQ.x1, -116.3).sort()).toEqual(['33', '35', '٣٣', '٣٥'])
  expect(of(137.8, MQ.zWing).sort()).toEqual(['37', '٣٧'])
  // dilihat dari luar, nomor 35 di kiri (selatan) sisi timur; tiap angka menempel tepat di muka sebuah menara pintu
  const z = (t: string) => nums.find((n) => n.t === t)!.p[2]; expect(z('35')).toBeGreaterThan(z('33')); expect(z('35')).toBeGreaterThan(z('٣٥'))
  for (const n of nums.slice(0, 32)) expect(towers.some((r) => n.p[0] > r.x0 - 0.1 && n.p[0] < r.x1 + 0.1 && n.p[2] > r.z0 - 0.1 && n.p[2] < r.z1 + 0.1)).toBe(true)
})
test('lantai pelataran: marmer putih mengelilingi bangunan di dalam pagar, sudut petak granit tepat di tiang payung', () => {
  for (const s of MOSQUE_WALLS) for (const p of [s.a, s.b]) expect(inPoly(p[0], p[1], MARBLE_RING)).toBe(true)
  for (const p of MARBLE_RING) expect(inPoly(p[0], p[1], PLAZA_RING)).toBe(true)
  // seluruh gerbang besar beserta serambi depannya berada di atas marmer
  for (const [x, z] of N.porchPairs()) expect(inPoly(x, z, MARBLE_RING)).toBe(true)
  for (const { p } of N.plazaUmbrellas()) for (const v of floorUv(p[0], p[2])) expect(Math.abs(v * 3 - Math.round(v * 3))).toBeLessThan(1e-6)
})
test('atap: pembagian bidangnya menutup luas yang sama, timbal hanya di bagian Utsmani, benda atap tidak menimpa kubah geser, halaman atau menara', () => {
  const zones = N.roofZones(), A = (l: { x0: number; x1: number; z0: number; z1: number }[]) => l.reduce((t, r) => t + (r.x1 - r.x0) * (r.z1 - r.z0), 0)
  expect(A(zones)).toBeCloseTo(A(N.nabawiRoof()), 3); for (const k of ['petak', 'pinggir', 'lama', 'timbal']) expect(zones.some((z) => z.kind === k)).toBe(true)
  for (const z of zones) if (z.kind === 'timbal') { expect(z.z0).toBeGreaterThanOrEqual(MQ.zOttoman); expect(z.x0).toBeGreaterThan(MQ.oldX0 - 6) }
  for (const m of [...N.roofRails(), ...N.roofWaves()]) {
    expect(m.p[1]).toBe(MQ.roof); expect(SLIDING_DOMES.some((d) => Math.abs(d[0] - m.p[0]) < 9 && Math.abs(d[1] - m.p[2]) < 9)).toBe(false)
    expect(N.COURTS.some((c) => m.p[0] > c.x0 - 4 && m.p[0] < c.x1 + 4 && m.p[2] > c.z0 - 1 && m.p[2] < c.z1 + 1)).toBe(false)
  }
  for (const m of N.roofWaves()) for (const q of MINARETS) expect(Math.hypot(q[0] - m.p[0], q[1] - m.p[2])).toBeGreaterThan(8)
})
test('pintu Utsmani menyempit menjadi 4 m; jalur misi, rombongan dan kunjungan yang menembus dindingnya lewat di tengah pintu', () => {
  const doors = N.gateSpots().filter((g) => !g.alongX && g.z > MQ.zWing); expect(doors.length).toBe(6)
  for (const g of doors) { const near = N.wallSolids().filter((r) => r.a[0] === g.x && r.b[0] === g.x).flatMap((r) => [r.a[1], r.b[1]]).map((z) => Math.abs(z - g.z)); expect(Math.min(...near)).toBeCloseTo(N.OTTOMAN_DOOR, 5) }
  let n = 0
  for (const steps of [NABAWI_STEPS, QUBA_STEPS]) { let from: Pt | null = null; for (const s of steps) { if (s.zone !== 'city') { from = null; continue } const path: Pt[] = [...(from ? [from] : []), ...(s.route as Pt[])]; from = path.at(-1)!
    for (let i = 1; i < path.length; i++) for (const x of [MQ.oldX0, MQ.oldX1]) { const [a, b] = [path[i - 1], path[i]]; if ((a[0] - x) * (b[0] - x) >= 0) continue; const z = a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); if (z < MQ.zWing || z > MQ.zQibla) continue; n++; expect({ s: s.id, z, ok: doors.some((g) => g.x === x && Math.abs(g.z - z) < N.OTTOMAN_DOOR - 0.9) }).toEqual({ s: s.id, z, ok: true }) } } }
  expect(n).toBeGreaterThan(0)
})
test('tembok rendah, rel kubah geser dan kubah timbal: pintu tetap bebas, rel tidak menabrak kubah berikutnya, kubah tidak bertumpuk', () => {
  for (const { p } of N.ottomanGates()) if (p[0] > 0) expect(p[2] < N.LOW_WALL.z0 - 4.5 || p[2] > N.LOW_WALL.z1 + 4.5).toBe(true)
  const c = N.slidingDomes().map((d) => d.p)
  for (const a of c) { for (const b of c) if (a[0] === b[0] && b[2] < a[2]) expect(a[2] - 27.4).toBeGreaterThan(b[2] + 9); expect(a[2] - 27.4).toBeGreaterThan(MQ.zNorth + 10) }
  // kubah yang bergeser penuh tetap di landasannya dan tidak menyentuh kubah di utaranya
  expect(N.DOME_SLIDE).toBe(DOME_SPAN * NB_BAY)
  const s = N.silverDomes(); expect(new Set(s.map((d) => d.s![0])).size).toBeGreaterThan(4)
  for (const a of s) for (const b of s) if (a !== b) expect(Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2])).toBeGreaterThan((a.s![0] + b.s![0]) * 0.98)
})
test('payung melipat: terbuka tidak berubah, terlipat merapat ke tiang, ujungnya naik dulu, tiang dan lampu diam', () => {
  for (const p of [[13, 14.04, 13], [13, 14.04, 0], [2, 12, 1], [0, 15, 0]] as const) foldUmbrella(p[0], p[1], p[2], 1).forEach((v, i) => expect(v).toBeCloseTo(p[i], 6))
  const [x, y, z] = foldUmbrella(13, 14.04, 13, 0); expect(Math.hypot(x, z)).toBeLessThan(1.3); expect(y).toBeGreaterThan(18); expect(y).toBeLessThan(21.1)
  expect(foldUmbrella(0.5, 6, 0.2, 0)).toEqual([0.5, 6, 0.2]); expect(foldUmbrella(0.9, 9.6, 0, 0.4)).toEqual([0.9, 9.6, 0])
  const t = foldUmbrella(13, 14.04, 0, 0.5); expect(t[1]).toBeGreaterThan(17); expect(t[0]).toBeGreaterThan(6)
})
test('daun gerbang pagar terbuka ke dalam dan tidak menutup jalan; kubah kecil Utsmani tidak menabrak kubah besar; urutan motif lantai', () => {
  const l = N.fenceLeaves(); expect(l.length).toBe(2 * FENCE_GATES.length)
  for (const { p, ry = 0 } of l) expect(N.inPlaza(p[0] + Math.cos(ry) * 2.6, p[2] - Math.sin(ry) * 2.6)).toBe(true)
  for (const g of FENCE_GATES) for (const { p, ry = 0 } of l) for (const t of [0, 1.3, 2.6]) expect(Math.hypot(p[0] + Math.cos(ry) * t - g.x, p[2] - Math.sin(ry) * t - g.z)).toBeGreaterThan(1.5)
  const s = N.smallDomes(), b = N.silverDomes(); expect(s.length).toBeGreaterThan(40)
  for (const a of s) for (const c of b) expect(Math.hypot(a.p[0] - c.p[0], a.p[2] - c.p[2])).toBeGreaterThan(a.s![0] * 1.08 + c.s![0] * 1.08 - 0.15)
  expect(FLOOR_MOTIFS.map((r) => r.length)).toEqual([3, 3, 3])
})
