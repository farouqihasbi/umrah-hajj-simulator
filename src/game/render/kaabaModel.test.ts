import { expect, test } from 'bun:test'
import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { KALIGRAFI_DIPERIKSA, gambarKiswah, tampilKaligrafi } from '../config/kaligrafi'
import { HIJR, KAABA, KAABA_CORNERS, KAABA_SIDES, MATAF, kaabaOutline } from '../config/world'

const root = join(import.meta.dir, '../../..')
const buf = readFileSync(join(root, 'public/assets/buildings/kaaba.glb'))
const gltf = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'))
const script = readFileSync(join(root, 'tools/blender/build_tahap1.py'), 'utf8'), sulaman = readFileSync(join(root, 'tools/blender/kiswah.py'), 'utf8')
type Prim = { indices: number; material: number; attributes: { POSITION: number } }
const prims = (name: string): Prim[] => gltf.meshes[gltf.nodes.find((n: { name: string }) => n.name === name).mesh].primitives
const tris = (name: string) => prims(name).reduce((s, p) => s + gltf.accessors[p.indices].count / 3, 0)
const box = (name: string, mat?: string) => {
  const ps = prims(name).filter((p) => !mat || gltf.materials[p.material].name === mat).map((p) => gltf.accessors[p.attributes.POSITION])
  return { min: [0, 1, 2].map((i) => Math.min(...ps.map((a) => a.min[i]))), max: [0, 1, 2].map((i) => Math.max(...ps.map((a) => a.max[i]))) }
}

test('ukuran model sama dengan config/world.ts, jadi tabrakan dan hitungan tawaf cocok dengan yang terlihat', () => {
  for (const lod of [0, 1, 2]) {
    const k = box(`kaaba_lod${lod}`, 'kain')
    expect(k.max[1]).toBeCloseTo(KAABA.height, 2)
    // kain mengikuti keempat sudut: kotak pembungkusnya sama dengan kotak pembungkus KAABA_CORNERS (kain boleh menggembung sampai 0,25 m di tepi bukaan bawah pintu; tabrakan 0,5 m)
    const cx = KAABA_CORNERS.map((c) => c[0]), cz = KAABA_CORNERS.map((c) => c[1])
    expect(k.max[0] - Math.max(...cx)).toBeGreaterThan(-0.01); expect(k.max[0] - Math.max(...cx)).toBeLessThan(0.25)
    expect(Math.min(...cx) - k.min[0]).toBeGreaterThan(-0.01); expect(Math.min(...cx) - k.min[0]).toBeLessThan(0.25)
    expect(k.max[2] - Math.max(...cz)).toBeGreaterThan(-0.01); expect(k.max[2] - Math.max(...cz)).toBeLessThan(0.25)
    expect(Math.min(...cz) - k.min[2]).toBeGreaterThan(-0.01); expect(Math.min(...cz) - k.min[2]).toBeLessThan(0.25)
    // tidak keluar dari kotak tabrakan: bagian terlebar adalah dinding Hijir Ismail (setengah lebar + setengah tebal)
    const all = box(`kaaba_lod${lod}`)
    expect(all.max[0]).toBeLessThanOrEqual(HIJR.halfWidth + HIJR.wallThickness / 2 + 0.01); expect(all.max[2]).toBeLessThan(Math.max(...cz) + 0.6); expect(all.min[1]).toBeGreaterThan(-0.01)
    expect(all.min[2]).toBeCloseTo(-(KAABA.sizeZ / 2 + HIJR.depth + HIJR.wallThickness), 1)
  }
  // skrip membaca sudut dan tinggi langsung dari config/world.ts, jadi tidak ada angka kedua yang bisa berbeda
  expect(script).toContain("KAABA_CORNERS"); expect(script).not.toMatch(/SX, SZ, H = [\d.]+,/)
  // lampu awal tawaf berdiri tepat di luar area tawaf, dan tidak ada garis di lantai
  expect(box('lampu_tawaf').min[0]).toBeGreaterThan(MATAF.outer); expect(gltf.materials.map((m: { name: string }) => m.name)).not.toContain('garis')
})

test('anggaran: tiap model utama paling banyak 30 ribu segitiga dan tiap tingkat detail jauh lebih ringan dari sebelumnya', () => {
  for (const n of ['kaaba', 'maqam']) {
    expect(tris(`${n}_lod0`)).toBeLessThanOrEqual(30000)
    expect(tris(`${n}_lod1`)).toBeLessThan(tris(`${n}_lod0`) * 0.4); expect(tris(`${n}_lod2`)).toBeLessThan(tris(`${n}_lod1`) * 0.5)
  }
})

test('berkas dikompres meshopt, di bawah 1 MB, dan teksturnya paling besar 1024 px', () => {
  expect(gltf.extensionsRequired).toContain('EXT_meshopt_compression')
  expect(buf.length).toBeLessThan(1024 * 1024)
  expect(script).toContain('Atlas(1024)')
  expect(gltf.images.length).toBe(6)
  // sulaman kiswah diunduh terpisah: satu perangkat saja, paling banyak 1,2 MB
  for (const t of [true, false]) expect(Object.values(gambarKiswah(t)).reduce((s, u) => s + statSync(join(root, 'public', u)).size, 0)).toBeLessThan(1.2 * 1024 * 1024)
})

test('kaligrafi kosong sampai pemilik proyek memeriksanya: tiga bahan bertanda, tulisannya hanya lewat ?kaligrafi=1', () => {
  for (const n of ['kaligrafi', 'kaligrafi2', 'kaligrafi3']) expect(gltf.materials.find((x: { name: string }) => x.name === n).extras.status).toBe('perlu aset kaligrafi')
  expect(script).not.toMatch(/[\u0600-\u06ff]/); expect(sulaman).not.toMatch(/[\u0600-\u06ff]/)
  expect(tampilKaligrafi('?kaligrafi=1')).toBe(true); expect(tampilKaligrafi('')).toBe(KALIGRAFI_DIPERIKSA)
  expect(Object.keys(gambarKiswah(false))).not.toContain('kain'); expect(gambarKiswah(false).kaligrafi).toContain('kosong')
  // saklar hanya boleh menyala bila semua teks sudah ditandai diperiksa; tiap teks bersumber dan dipakai skrip sulaman
  const teks: Record<string, { arab: string; sumber: string; status: string }> = JSON.parse(readFileSync(join(root, 'tools/kaligrafi/teks.json'), 'utf8'))
  expect(Object.keys(teks).length).toBeGreaterThan(50)
  for (const t of Object.values(teks)) {
    expect(t.arab).toMatch(/[\u0600-\u06ff]/); expect(t.sumber.length).toBeGreaterThan(5)
    expect(['belum diperiksa', 'diperiksa pemilik']).toContain(t.status)
    if (KALIGRAFI_DIPERIKSA) expect(t.status).toBe('diperiksa pemilik')
  }
})

test("empat dinding Ka'bah sepanjang ukuran sumber, hampir siku, berpusat di titik asal; pintunya 1,71 × 3,18 m dengan ambang 2,22 m", () => {
  const P = KAABA_CORNERS, len = (i: number) => Math.hypot(P[(i + 1) % 4][0] - P[i][0], P[(i + 1) % 4][1] - P[i][1])
  // docs/UKURAN.md: Hajar Aswad ke sudut utara 11,68; sudut utara ke sudut barat 9,90; sudut barat ke Rukun Yamani 12,04; Rukun Yamani ke Hajar Aswad 10,18
  expect(KAABA_SIDES).toEqual({ door: 11.68, hijr: 9.9, southwest: 12.04, southeast: 10.18 })
  const want = [KAABA_SIDES.door, KAABA_SIDES.hijr, KAABA_SIDES.southwest, KAABA_SIDES.southeast]
  for (let i = 0; i < 4; i++) expect(Math.abs(len(i) - want[i])).toBeLessThan(0.002)
  expect(Math.abs(P.reduce((s, p) => s + p[0], 0))).toBeLessThan(0.002); expect(Math.abs(P.reduce((s, p) => s + p[1], 0))).toBeLessThan(0.002)
  for (let i = 0; i < 4; i++) {
    const a = P[(i + 3) % 4], b = P[i], c = P[(i + 1) % 4], u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]]
    const deg = (Math.acos((u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v)) * 180) / Math.PI
    expect(Math.abs(deg - 90)).toBeLessThan(2)
  }
  // Hajar Aswad di (+x,+z), sudut utara di (+x,-z), sudut barat di (-x,-z), Rukun Yamani di (-x,+z); lebar rata-rata dipakai aturan Hijir dan kerumunan
  expect(P.map(([x, z]) => [Math.sign(x), Math.sign(z)])).toEqual([[1, 1], [1, -1], [-1, -1], [-1, 1]])
  expect(KAABA.sizeX).toBeCloseTo((KAABA_SIDES.hijr + KAABA_SIDES.southeast) / 2, 2); expect(KAABA.sizeZ).toBeCloseTo((KAABA_SIDES.door + KAABA_SIDES.southwest) / 2, 2)
  // garis luar yang digeser 0,5 m: tiap sisi tepat 0,5 m di luar sisi aslinya dan tetap sejajar
  const O = kaabaOutline(0.5)
  for (let i = 0; i < 4; i++) {
    const [ax, az] = P[i], [bx, bz] = P[(i + 1) % 4], L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L
    for (const q of [O[i], O[(i + 1) % 4]]) expect((q[0] - ax) * nx + (q[1] - az) * nz).toBeCloseTo(0.5, 6)
  }
  expect(kaabaOutline(0)).toEqual(P.map(([x, z]) => [expect.closeTo(x, 9), expect.closeTo(z, 9)]))
  // pintu di model: daun 1,71 × 3,18, ambang 2,22 di atas lantai, tepinya 2,0 m dari sudut Hajar Aswad
  expect(script).toContain("DOOR = dict(gap=2.0, w=1.71, y=2.22, h=3.18)")
})

test("bentuk mengikuti sumber: 41 gelang di syadzarwan tiga sisi, tidak ada syadzarwan di bawah pintu, tirai pintu selebar 3,2 m, tiga lentera di dinding Hijir", () => {
  // docs/UKURAN.md: 41 gelang pengikat kain, hanya di tiga sisi yang bersyadzarwan (sisi Hijir tidak)
  const r = script.match(/RINGS = \{'pintu': (\d+), 'tenggara': (\d+), 'barat_daya': (\d+)\}/)!
  expect(Number(r[1]) + Number(r[2]) + Number(r[3])).toBe(41)
  // celah syadzarwan di bawah pintu lebih lebar dari pintunya sendiri
  const gap = Number(script.match(/^GAP = ([\d.]+)/m)![1])
  expect(gap * 2).toBeGreaterThan(1.71); expect(gap * 2).toBeLessThan(4)
  // tirai pintu: 3,2 m diukur dari foto dinding pintu (docs/UKURAN.md mencatat sumber yang menyebut 3,5 dan 4 m), tergantung di depan pintu (menonjol 0,2 sampai 0,45 m dari dinding pintu, sisi +x)
  expect(script).toMatch(/CURT = dict\(w=3\.2, /)
  const cx = Math.max(...KAABA_CORNERS.map((c) => c[0]))
  for (const lod of [0, 1, 2]) {
    const out = box(`kaaba_lod${lod}`, 'kaligrafi').max[0] - cx
    expect(out).toBeGreaterThan(0.2); expect(out).toBeLessThan(0.45)
  }
  // tiga lentera di dinding Hijir: kedua ujung dan puncak lengkung
  expect(script).toContain('for sd in (-1, 0, 1):')
  // hizam dua lembar per sisi, panel, medali, persegi, dan tirai semuanya bidang sulaman
  for (const n of ["f'hizam_{name}_{n}'", "f'panel_{sisi}_2'", "'panjang'", "'q_akbar'", "uv('persegi')", "uv('sitarah')"]) expect(script).toContain(n)
})
