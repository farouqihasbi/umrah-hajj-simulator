import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { FAHD_HALL, GATES, HH, MAIN_OUTER, inPoly } from '../../config/haram'
import { ESC, ESC_BLOCKS, ESC_DOORS, MEZ_DOORS, escFootprint } from '../../config/haramEscalators'
import { AJYAD } from '../../config/jembatanAjyad'
import { BADAN_GERBANG, GERBANG_TIGA, MAIN_TAKIK, PINTU_ATAS, gateById, jarakDinding, gateFrame, gatePoint, gateSpec, padatGerbang, takikSerambi } from '../../config/haramGates'
import { FAHD, KUBAH_ATAP, MEZ, MEZ_Y, UPPER_H } from '../../config/fahd'
import { PINTU } from '../../config/pintuFahd'
import { blockedAt } from '../../data/haramObstacles'
import { ROOF_DOMES } from './modules'
import { FASAD_MODULES, FS_W, MELAR, dindingEskalator, dindingUtama, gerbangMods, isiRuas, type FasadModName, type Petak } from './fasadModules'

const buf = readFileSync(join(import.meta.dir, '../../../../public/assets/buildings/fasad_haram.glb')), gltf = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'))
type Prim = { indices: number; material: number; attributes: Record<string, number> }
const prims = (n: string): Prim[] => gltf.meshes[gltf.nodes.find((q: { name: string }) => q.name === n).mesh].primitives
const tris = (n: string) => prims(n).reduce((s, p) => s + gltf.accessors[p.indices].count / 3, 0)
const box = (n: string) => { const a = prims(n).map((p) => gltf.accessors[p.attributes.POSITION]); return { min: [0, 1, 2].map((i) => Math.min(...a.map((x) => x.min[i]))), max: [0, 1, 2].map((i) => Math.max(...a.map((x) => x.max[i]))) } }
/** modul yang diambil dari berkas model; muka luar Mas'a selain kubah Marwah, sisi melengkung, serambi dan puncak gerbang, dan hiasan balkon digambar lewat kode (diuji di fasadMasaa.test.ts, sisiLengkung.test.ts, serambiGerbang.test.ts dan puncakGerbang.test.ts) */
const NAMA = (Object.keys(FASAD_MODULES) as FasadModName[]).filter((n) => !n.startsWith('sl_') && !n.startsWith('sg_') && !n.startsWith('pg_') && !n.startsWith('mn_') && (!n.startsWith('ms_') || n === 'ms_marwah'))
/** kedua ujung petak di dinding */
const ujung = ({ m, p, ry = 0, s }: Petak) => [-1, 1].map((k) => [p[0] + (k * Math.cos(ry) * FS_W[m] * s![0]) / 2, p[2] - (k * Math.sin(ry) * FS_W[m] * s![0]) / 2] as [number, number])

test('model fasad: tiga tingkat detail, ringan dari jauh, muat di bola pembungkusnya, berkasnya di bawah 3,5 MB', () => {
  for (const n of NAMA) {
    const t = [0, 1, 2].map((l) => tris(`${n}_lod${l}`)), m = FASAD_MODULES[n], b = box(`${n}_lod0`)
    expect(t[0], n).toBeLessThanOrEqual(n === 'fs_gerbang' ? 7000 : n === 'gb_ukir' ? 11500 : n === 'ka_gerbang' ? 10500 : n === 'ms_marwah' ? 4500 : n === 'fs_kubah' ? 9000 : n.startsWith('ka_') ? 850 : n.startsWith('menara_hr') ? 4000 : n === 'menara_konsol' ? 3000 : 1100); expect(t[1], n).toBeLessThan(t[0] + 0.5); expect(t[2], n).toBeLessThanOrEqual(t[1]); expect(t[2], n).toBeLessThanOrEqual(n.startsWith('menara_hr') ? 950 : n === 'fs_ajyad' ? 60 : n === 'ka_gerbang' ? 300 : n === 'ms_marwah' ? 650 : n === 'fs_kubah' ? 550 : n === 'fs_gerbang' ? 220 : n.startsWith('fs_') ? 12 : 200)
    expect(Math.hypot(Math.max(-b.min[0], b.max[0]), Math.max(b.max[1] - m.cy, m.cy - b.min[1]), Math.max(-b.min[2], b.max[2])), n).toBeLessThanOrEqual(m.r + 1)
  }
  expect(gltf.extensionsRequired).toContain('EXT_meshopt_compression'); expect(buf.length).toBeLessThan(3.5 * 1024 * 1024)
  expect(gltf.materials.map((m: { name: string }) => m.name).sort()).toEqual(['abdullah_jauh', 'fasad_batu', 'fasad_jauh', 'masaa_jauh', 'menara'])
})
test('ukuran model sama dengan ukuran bangunan: dinding 21 m, bukaan pintu, mezanin dan jembatan', () => {
  const b = box('fs_jendela_lod2'); expect(b.max[1]).toBeCloseTo(HH.main, 2); expect(b.max[0] * 2).toBeCloseTo(FS_W.fs_jendela, 2)
  // kisi jendela yang menjorok tetap di depan garis dinding (dinding batu polos di Building.tsx tidak menutupinya)
  expect(box('fs_jendela_lod0').min[2]).toBeGreaterThan(0.02)
  const py = readFileSync(join(import.meta.dir, '../../../../tools/blender/build_fasad_haram.py'), 'utf8')
  expect(py).toContain(`PINTU_H, PINTU_W = ${PINTU.h}, ${PINTU.half}`); expect(py).toContain(`y0, y1 = ${MEZ_Y}, ${MEZ_Y + MEZ.doorH}`)
  // lubang jembatan 9,9–15,75 m mencakup leher bangunan eskalator, dari bawah pelat sampai atapnya
  expect(py).toContain('BUKA_ATAS, JEMBATAN = 9.3, (9.9, 15.75)'); expect(UPPER_H - 0.6).toBeCloseTo(9.9, 6); expect(UPPER_H + ESC.doorH + 0.6).toBeLessThan(15.75)
  const g = GERBANG_TIGA; expect(py).toContain(`'h': 30.0, 'muka': ${gateSpec(gateById('abdulaziz')).front}, 'dinding': -1.9, 'tiang': ${g.tiang}, 'pintu': ${g.pintuH}`)
  const d = BADAN_GERBANG; expect(py).toContain(`'tepi': ${d.tepi}, 'blok': 10.7, 'sayap': ${d.sayap}, 'muka_sayap': ${d.mukaSayap},`)
})
test('isi ruas: tepat sepanjang ruasnya, petaknya tidak ditarik lebih dari 8% dan setangkup', () => {
  for (let len = 0.05; len < 56; len += 0.37) {
    const l = isiRuas(len); expect(l.reduce((n, [, w]) => n + w, 0)).toBeCloseTo(len, 6)
    expect(l.map(([m]) => m)).toEqual([...l].reverse().map(([m]) => m))
    for (const [m, w] of l) if (m !== 'fs_lajur') { expect(w / FS_W[m], `${len} ${m}`).toBeLessThanOrEqual(MELAR + 1e-9); expect(w / FS_W[m], `${len} ${m}`).toBeGreaterThan(0.93) }
  }
})
test('dinding utama: menghadap ke luar, sambung-menyambung tanpa bertumpuk, dan tidak menutup gerbang', () => {
  const all = dindingUtama()
  for (const { p, ry = 0 } of all) expect(inPoly(p[0] + Math.sin(ry) * 0.5, p[2] + Math.cos(ry) * 0.5, MAIN_OUTER)).toBe(false)
  for (let i = 1; i < all.length; i++) if (all[i].ry === all[i - 1].ry) {
    const d = Math.hypot(all[i].p[0] - all[i - 1].p[0], all[i].p[2] - all[i - 1].p[2]), w = (FS_W[all[i].m] * all[i].s![0] + FS_W[all[i - 1].m] * all[i - 1].s![0]) / 2
    expect(d).toBeGreaterThan(w - 0.01)
  }
  for (const g of GATES.filter((q) => gateSpec(q).tiga)) for (const m of all) for (const [x, z] of ujung(m)) {
    // di belakang badan bawah menaranya boleh ada dinding yang membelok (Gerbang Raja Fahd), asal tidak di muka gerbang
    const f = gateFrame(g), dx = x - f.x, dz = z - f.z, lx = dx * Math.cos(f.ry) - dz * Math.sin(f.ry), lz = dx * Math.sin(f.ry) + dz * Math.cos(f.ry)
    if (Math.abs(lz) < 12) { expect(Math.abs(lx), g.id).toBeGreaterThan(gateSpec(g).half + gateSpec(g).pier); if (Math.abs(lx) < BADAN_GERBANG.sayap - 0.2) expect(lz, g.id).toBeLessThan(BADAN_GERBANG.mukaSayap - 1) }
  }
  expect(all.filter((m) => m.m === 'fs_mezanin')).toHaveLength(MEZ_DOORS.length); expect(all.filter((m) => m.m === 'fs_jembatan' || m.m === 'sl_jembatan')).toHaveLength(ESC_DOORS.length)
})
test('Bab Ajyad: satu petak tiga pintu di ujung jembatan, sejajar dinding, dan pintunya lapang di sumbu jalur', () => {
  const g = GATES.find((q) => q.atas)!, f = gateFrame(g), p = dindingUtama().filter((m) => m.m === 'sl_ajyad'), q = PINTU_ATAS; expect(p).toHaveLength(1)
  expect(p[0].s![0]).toBeCloseTo(1, 2); expect(Math.cos(p[0].ry! - f.ry)).toBeCloseTo(1, 4); const tengah = gatePoint(f, 0, -jarakDinding(g)); expect(Math.hypot(p[0].p[0] - tengah[0], p[0].p[2] - tengah[1])).toBeLessThan(0.05)
  const py = readFileSync(join(import.meta.dir, '../../../../tools/blender/build_fasad_haram.py'), 'utf8'); expect(py).toContain(`AJYAD = {'half': ${q.half}, 'tiang': .6, 'y0': ${UPPER_H}, 'y1': ${UPPER_H + q.h}}`)
  expect(q.half * 2).toBeCloseTo(AJYAD.jalan, 6); expect(q.tiang - q.tiangHalf).toBeGreaterThan(1.6)
})
test('bangunan eskalator: keempat mukanya terlapisi penuh, dengan pintu belakang dan bukaan jembatan', () => {
  const all = dindingEskalator(), panjang = all.slice().filter((m) => !(m.m === 'fs_lajur' && ESC_BLOCKS.some((k) => escFootprint(k).some((c) => Math.hypot(c[0] - m.p[0], c[1] - m.p[2]) < 0.01)))).reduce((n, m) => n + FS_W[m.m] * m.s![0], 0)
  expect(panjang).toBeCloseTo(ESC_BLOCKS.reduce((n, k) => n + 2 * (k.width + k.b1 - k.b0), 0), 2)
  expect(all.filter((m) => m.m === 'fs_pintu')).toHaveLength(2); expect(all.filter((m) => m.m === 'fs_jembatan')).toHaveLength(2)
  for (const k of ESC_BLOCKS) { const fp = escFootprint(k); for (const { p, ry = 0 } of all) expect(inPoly(p[0] + Math.sin(ry) * 0.5, p[2] + Math.cos(ry) * 0.5, fp)).toBe(false) }
})
test('gerbang besar tiga lengkung: empat gerbang; pintu tengah lapang, tiangnya padat bagi jamaah', () => {
  const tiga = GATES.filter((g) => gateSpec(g).tiga); expect(gerbangMods()).toHaveLength(4); expect(tiga.map((g) => g.id)).toEqual(['abdulaziz', 'fahd', 'umrah', 'fath'])
  expect(GERBANG_TIGA.pintuH).toBeGreaterThan(PINTU.h)
  for (const g of tiga) {
    const f = gateFrame(g), s = gateSpec(g)
    for (const x of [-0.9, 0, 0.9]) for (let z = -3; z <= 3; z += 0.25) expect(blockedAt(gatePoint(f, x, z)[0], 0, gatePoint(f, x, z)[1])).toBeNull()
    for (const [x, z] of padatGerbang(s)) { const p = gatePoint(f, x, z); expect(blockedAt(p[0], 0, p[1])).not.toBeNull() }
  }
})
test('serambi gerbang setinggi dua lantai: pelat dan plafon berhenti di punggung dinding dalamnya', () => {
  for (const g of GATES.filter((q) => gateSpec(q).tiga)) {
    const f = gateFrame(g), at = (x: number, z: number) => inPoly(...gatePoint(f, x, z), MAIN_TAKIK)
    for (const x of [-6.9, 0, 6.9]) { expect([g.id, at(x, -2.8)]).toEqual([g.id, false]); expect([g.id, at(x, -3.1)]).toEqual([g.id, true]) }
    expect(at(7.2, -2.8)).toBe(true)
  }
  expect(MAIN_TAKIK).toHaveLength(MAIN_OUTER.length + 4 * 4); expect(takikSerambi(FAHD_HALL)).toHaveLength(FAHD_HALL.length + 4)
})
test('tiga kubah atap: ukurannya sama dengan skrip pembuatnya, tidak saling menyentuh, dan jalan di sela keduanya tetap lapang', () => {
  const k = KUBAH_ATAP, b = box('fs_kubah_lod0'), py = readFileSync(join(import.meta.dir, '../../../../tools/blender/build_fasad_haram.py'), 'utf8')
  expect(py).toContain(`KUBAH_ATAP = {'alas': ${k.alas}, 'leher': ${k.leher}.0, 'puncak': ${k.puncak}.0, 'jendela': ${k.jendela}}`); expect(HH.main + k.puncak).toBe(33)
  // foto udara 2019: 24 lengkung di sisi luar, satu bidang hijau untuk tiap dua lengkung
  expect(k.jendela).toBe(24); expect(py).toContain('k3 = 4 if lod < 2 else 2')
  expect(b.min[1]).toBeCloseTo(0, 2); expect(b.max[1]).toBeGreaterThan(k.puncak + 1.5); expect(b.max[1]).toBeLessThan(k.puncak + 2.8); expect(b.max[0]).toBeLessThanOrEqual(k.alas + 0.01)
  // garis tengah lehernya ±15 m seperti di peta
  expect(k.leher * 2).toBeGreaterThan(13.5); expect(k.leher * 2).toBeLessThanOrEqual(FAHD.domeR * 2)
  for (let i = 1; i < ROOF_DOMES.length; i++) expect(Math.hypot(ROOF_DOMES[i][0] - ROOF_DOMES[i - 1][0], ROOF_DOMES[i][1] - ROOF_DOMES[i - 1][1]) - 2 * k.alas).toBeGreaterThan(3)
})
