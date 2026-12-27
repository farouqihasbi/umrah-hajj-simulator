import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { GATES, HH } from '../../config/haram'
import { MASAA, MASAA_ANGLE, MASAA_MID_X, fromMasaa, toMasaa } from '../../config/world'
import { FACILITY_SIZE } from '../../data/haramFacilities'
import { LANE_MAX, LANE_MIN, TURN_MARWAH, TURN_SAFA, WHEEL_HALF, inGreen } from '../../data/saiCrowd'
import { BAY_Z, CEIL_H, GREEN_SEG, HILL_OFF, MASAA_MODULES, PANTUL, RING_SAFA, WEST_END, Z_NORTH, Z_SOUTH, fasciaRuns, ceiling, edgeColumns, greenLamps, greenMarks, groundRuns, innerWalls, lowWall, marwahWall, outerWalls, pendants, westBeams, type MasaaModName } from './masaaModules'

const buf = readFileSync(join(import.meta.dir, '../../../../public/assets/buildings/masaa.glb'))
const gltf = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'))
const prims = (name: string) => gltf.meshes[gltf.nodes.find((n: { name: string }) => n.name === name).mesh].primitives as { indices: number; material: number; attributes: { POSITION: number } }[]
const tris = (name: string) => prims(name).reduce((s, p) => s + gltf.accessors[p.indices].count / 3, 0)
const box = (name: string, mat?: string) => { const a = prims(name).filter((p) => !mat || gltf.materials[p.material].name === mat).map((p) => gltf.accessors[p.attributes.POSITION]); return { min: [0, 1, 2].map((i) => Math.min(...a.map((x) => x.min[i]))), max: [0, 1, 2].map((i) => Math.max(...a.map((x) => x.max[i]))) } }

test('tiap modul punya tiga tingkat detail yang makin ringan dan muat di bola pembungkusnya', () => {
  for (const n of Object.keys(MASAA_MODULES) as MasaaModName[]) {
    const t = [0, 1, 2].map((l) => tris(`${n}_lod${l}`)), b = box(`${n}_lod0`), m = MASAA_MODULES[n]
    expect(t[0]).toBeLessThanOrEqual(30000); expect(t[1], n).toBeLessThan(t[0] * 0.6); expect(t[2], n).toBeLessThan(t[1] * 0.6)
    expect(Math.hypot(Math.max(-b.min[0], b.max[0]), Math.max(b.max[1] - m.cy, m.cy - b.min[1]), Math.max(-b.min[2], b.max[2])), n).toBeLessThanOrEqual(m.r + 1)
  }
})

test('bahan yang diterangi di malam hari ada di berkas model', () => {
  const nama = gltf.materials.map((m: { name: string }) => m.name); for (const n of PANTUL) expect(nama).toContain(n)
})

test("lantai menutup seluruh Mas'a, dan jalur kursi roda tidak menyentuh lajur pejalan kaki", () => {
  const f = box('lantai_masaa'), w = box('lantai_masaa', 'lajur_roda')
  expect(f.min[0]).toBeCloseTo(MASAA.x0, 1); expect(f.max[0]).toBeCloseTo(MASAA.x1, 1); expect(f.min[2]).toBeCloseTo(Z_NORTH, 1); expect(f.max[2]).toBeCloseTo(Z_SOUTH, 1)
  expect(w.max[0] - MASAA_MID_X).toBeGreaterThan(WHEEL_HALF); expect(w.max[0] - MASAA_MID_X).toBeLessThan(LANE_MIN); expect(f.max[1]).toBeLessThan(0.05)
})

test('bukit Safa dan Marwah berada di belakang titik balik jamaah dan di dalam kotak tabrakannya', () => {
  // tiang gelang Safa berdiri di dalam kotak itu juga, jadi tidak perlu tabrakan sendiri
  const g = JSON.parse(readFileSync(join(import.meta.dir, '../../../../tools/rhino/interior.json'), 'utf8')).modul.masaa_cincin; expect(g.sayap + g.kaki).toBeLessThanOrEqual(3.1); expect(g.pelipit).toBe(RING_SAFA.z); expect(g.garis / 2).toBe(RING_SAFA.r)
  for (const n of ['bukit_safa', 'bukit_marwah']) {
    const b = box(`${n}_lod0`)
    expect(b.max[0] - b.min[0]).toBeLessThanOrEqual(38.1); expect(b.max[2]).toBeLessThanOrEqual(3.6); expect(b.min[2]).toBeGreaterThanOrEqual(-3.6)
  }
  expect(MASAA.safaZ + HILL_OFF - 3.55).toBeGreaterThan(TURN_SAFA); expect(MASAA.marwahZ - HILL_OFF + 3.55).toBeLessThan(TURN_MARWAH)
})

test('lampu hijau membentang tepat dari batas ke batas lari kecil, dan tiang hijau berdiri di kedua batasnya', () => {
  const s = greenLamps().map((m) => [m.p[2] - (GREEN_SEG / 2) * m.s![2], m.p[2] + (GREEN_SEG / 2) * m.s![2]]).sort((a, b) => a[0] - b[0])
  expect(s[0][0]).toBeCloseTo(MASAA.greenZ1, 6); expect(s[s.length - 1][1]).toBeCloseTo(MASAA.greenZ0, 6)
  for (let i = 1; i < s.length; i++) expect(s[i][0]).toBeCloseTo(s[i - 1][1], 6)
  for (const m of greenLamps()) expect(inGreen(m.p[2])).toBe(true)
  const b = box('lampu_hijau_lod0'); expect(b.max[2] - b.min[2]).toBeCloseTo(GREEN_SEG, 2)
  expect(new Set(greenMarks().map((m) => m.p[2]))).toEqual(new Set([MASAA.greenZ0, MASAA.greenZ1]))
})

test('tiang berada di luar lajur, tidak menutup gerbang dan celah masuk; plafon rapat dan menyentuh kepala tiang', () => {
  for (const { p } of edgeColumns()) {
    expect(Math.abs(p[0] - MASAA_MID_X) - 0.75).toBeGreaterThan(LANE_MAX)
    if (p[0] > MASAA_MID_X) for (const g of GATES.filter((q) => q.on === 'masaa')) expect(Math.abs(p[2] - toMasaa(...g.pos)[1])).toBeGreaterThan(5.6)
    else expect(Math.abs(p[2])).toBeGreaterThan(4)
  }
  const c = ceiling().map((m) => [m.p[2] - (BAY_Z / 2) * (m.s?.[2] ?? 1), m.p[2] + (BAY_Z / 2) * (m.s?.[2] ?? 1)]).sort((a, b) => a[0] - b[0])
  expect(c[0][0]).toBeCloseTo(Z_NORTH, 6); expect(c[c.length - 1][1]).toBeCloseTo(Z_SOUTH, 6)
  for (let i = 1; i < c.length; i++) expect(c[i][0]).toBeCloseTo(c[i - 1][1], 6)
  expect(box('tiang_masaa_lod0').max[1]).toBeCloseTo(CEIL_H - 0.6, 2); expect(box('plafon_lod0').min[1]).toBeCloseTo(CEIL_H - 0.6, 2)
})

test('dinding dalam menghadap lintasan, dinding luar menghadap keluar, dan pembatas membuka celah masuk', () => {
  const inside = (x: number, z: number) => x > MASAA.x0 - 0.5 && x < MASAA.x1 + 0.5 && z > Z_NORTH - 0.5 && z < Z_SOUTH + 0.5
  for (const { p, ry = 0 } of innerWalls()) expect(inside(p[0] + Math.sin(ry), p[2] + Math.cos(ry))).toBe(true)
  for (const { p, ry = 0 } of outerWalls()) expect(inside(p[0] + Math.sin(ry), p[2] + Math.cos(ry))).toBe(false)
  for (const { p } of lowWall()) expect(Math.abs(p[2])).toBeGreaterThan(MASAA.gateZ)
})

test('jendela berdiri di antara tiang, dan dinding serta balok barat menyambung tanpa celah', () => {
  const span = (m: { p: number[]; s?: number[] }) => [m.p[2] - (BAY_Z / 2) * m.s![0], m.p[2] + (BAY_Z / 2) * m.s![0]] as const
  const side = innerWalls().filter((m) => Math.abs(Math.sin(m.ry!)) > 0.9)
  // batas petak dinding jatuh di as tiang atau di ujung ruas dinding (sisa di bawah 2,1 m digabung), jadi tidak ada tiang di depan bagian tengah jendela
  const ends = groundRuns().flatMap(([a, b]) => [a[1], b[1]])
  for (const m of side) for (const { p } of edgeColumns().filter((c) => Math.sign(c.p[0]) === Math.sign(m.p[0]))) { const [a, b] = span(m); expect(p[2] > a + 2.1 && p[2] < b - 2.1, `tiang ${p[2]} di depan petak ${a}..${b}`).toBe(false) }
  for (const m of side) for (const v of span(m)) expect(ends.some((e) => Math.abs(e - v) < 1e-6) || side.some((q) => q !== m && span(q).some((e) => Math.abs(e - v) < 1e-6))).toBe(true)
  const w = westBeams().map(span).sort((a, b) => a[0] - b[0])
  expect(w[0][0]).toBeCloseTo(WEST_END, 6); expect(w[w.length - 1][1]).toBeCloseTo(Z_SOUTH, 6)
  for (let i = 1; i < w.length; i++) expect(w[i][0]).toBeCloseTo(w[i - 1][1], 6)
})

test('dinding berpintu di belakang Marwah mengisi tepat petak yang dilepas; lampu gantung di luar gelang Safa dan rangka lampu hijau', () => {
  const [d] = marwahWall(), half = 12 * d.s![0], end = innerWalls().filter((m) => m.p[2] < Z_NORTH)
  expect(end.length).toBeGreaterThan(0); for (const m of end) expect(Math.abs(m.p[0] - MASAA_MID_X) - (BAY_Z / 2) * m.s![0]).toBeGreaterThanOrEqual(half - 1e-6)
  const c = MASAA.safaZ + HILL_OFF - RING_SAFA.z
  expect(pendants().length).toBeGreaterThan(80)
  for (const { p } of pendants()) {
    expect(Math.hypot(p[0] - MASAA_MID_X, p[2] - c)).toBeGreaterThan(RING_SAFA.r)
    if (inGreen(p[2])) expect(Math.abs(p[0] - MASAA_MID_X)).toBeGreaterThan(8)
  }
})

test('meja Zamzam cocok dengan tapak tabrakannya; berkas terkompresi di bawah 1 MB', () => {
  const b = box('zamzam_lod0', 'marmer'), { w, d, h } = FACILITY_SIZE.zamzam
  expect(b.max[0] - b.min[0]).toBeCloseTo(w + 0.1, 1); expect(b.max[2] - b.min[2]).toBeCloseTo(d + 0.06, 1); expect(b.max[1]).toBeCloseTo(h + 0.06, 1)
  expect(gltf.extensionsRequired).toContain('EXT_meshopt_compression'); expect(buf.length).toBeLessThan(1024 * 1024)
})

test("Mas'a miring 6,6 derajat, selebar 40 m, dan melewati titik Safa dan Marwah pada peta", () => {
  expect(MASAA.x1 - MASAA.x0).toBe(40); expect((MASAA_ANGLE * 180) / Math.PI).toBeCloseTo(6.6, 6)
  // node OSM Safa (128, 78) dan Marwah (96, -296): masing-masing di ujung lintasan dan di dalam lebarnya
  const s = toMasaa(128, 78), m = toMasaa(96, -296)
  expect(Math.abs(s[1] - MASAA.safaZ)).toBeLessThan(3); expect(Math.abs(m[1] - MASAA.marwahZ)).toBeLessThan(3)
  for (const p of [s, m]) expect(Math.abs(p[0])).toBeLessThan(20)
  for (const [x, z] of [[-20, 77], [20, -296], [3, 0]]) { const q = toMasaa(...fromMasaa(x, z)); expect(q[0]).toBeCloseTo(x, 9); expect(q[1]).toBeCloseTo(z, 9) }
})

test("ruang Mas'a setinggi 11,75 m: dinding, plafon, lampu hijau dan ambang ke ruang masjid mengikutinya", () => {
  // docs/UKURAN.md: tinggi lantai Mas'a 11,75 m; panjang bangunan 394 m (di sini 393: 373 antara titik Safa dan Marwah ditambah 10 m di tiap ujung)
  expect(CEIL_H).toBe(11.75); expect(Z_SOUTH - Z_NORTH).toBe(393)
  const wall = box('dinding_lod0'), panel = box('plafon_lod0', 'plafon'), lamp = box('lampu_hijau_lod0', 'lampu_hijau')
  expect(wall.min[1]).toBeCloseTo(0, 3); expect(wall.max[1]).toBeCloseTo(CEIL_H, 3)
  for (const l of [1, 2]) expect(box(`dinding_lod${l}`).max[1]).toBeCloseTo(CEIL_H, 3)
  expect(panel.min[1]).toBeCloseTo(CEIL_H, 3); expect(panel.max[1]).toBeLessThanOrEqual(CEIL_H + 0.36)
  // lampu hijau tergantung di bawah balok, jauh di atas kepala
  expect(lamp.max[1]).toBeLessThan(CEIL_H - 0.6); expect(lamp.min[1]).toBeGreaterThan(CEIL_H - 1.2)
  // lebih tinggi dari lantai dasar masjid (10,5) dan tetap di bawah atap bangunan utama dan atap Mas'a
  expect(CEIL_H).toBeGreaterThan(HH.ring); expect(CEIL_H).toBeLessThan(HH.main); expect(HH.masaa).toBeGreaterThan(CEIL_H)
  // ambang menutup dari plafon ruang masjid sampai plafon Mas'a, sepanjang sisi yang terbuka ke ruang masjid
  const [[a, b]] = fasciaRuns()
  expect(a[1]).toBe(WEST_END); expect(b[1]).toBeCloseTo(Z_SOUTH + 0.5, 6); expect(a[0]).toBeGreaterThan(MASAA.x0 + 0.45); expect(a[0]).toBeLessThan(MASAA.x0 + 0.9)
  const beam = box('ambang_lod0'); expect(beam.min[1]).toBeLessThanOrEqual(HH.ceil); expect(beam.max[1]).toBeCloseTo(CEIL_H, 2)
})
