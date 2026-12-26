import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { HH, KA_EXT, MAIN_OUTER, MATAF_POLY, PORTICO, PORTICO_FRONT, PORTICO_POLY, RING, RING_OUTER, arcadeColumns, porticoColumns, porticoPiers, distPoly, inPoly, wallRuns, GATES } from '../../config/haram'
import { DECOR } from '../../data/haramDecor'
import { UPPER_Y } from '../../data/interior'
import { BAY, FASAD_W, MODULES, arcade, arcadeLamps, balconyRail, cornerColumns, mainCrest, mainFacade, portico, porticoStand, roofLamps, roofVents, roofRail, terraceEnds, terraceRail, type ModName } from './modules'
import { extCrest, extFacade, extSkylights, extUpper } from '../../data/perluasan'

const buf = readFileSync(join(import.meta.dir, '../../../../public/assets/buildings/masjid.glb'))
const gltf = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'))
const prims = (name: string) => gltf.meshes[gltf.nodes.find((n: { name: string }) => n.name === name).mesh].primitives as { indices: number; attributes: { POSITION: number } }[]
const tris = (name: string) => prims(name).reduce((s, p) => s + gltf.accessors[p.indices].count / 3, 0)
const box = (name: string) => { const a = prims(name).map((p) => gltf.accessors[p.attributes.POSITION]); return { min: [0, 1, 2].map((i) => Math.min(...a.map((x) => x.min[i]))), max: [0, 1, 2].map((i) => Math.max(...a.map((x) => x.max[i]))) } }
const names = Object.keys(MODULES) as ModName[]

test('tiap modul punya tiga tingkat detail yang makin ringan dan muat di bola pembungkusnya', () => {
  for (const n of names) {
    const t = [0, 1, 2].map((l) => tris(`${n}_lod${l}`))
    expect(t[0]).toBeLessThanOrEqual(30000); expect(t[2], n).toBeLessThan(t[1] * 0.6)
    // tiang persegi sudah ringan (paling banyak 150 segitiga) di tingkat terdekat
    if (t[0] > 150) expect(t[1], n).toBeLessThan(t[0] * 0.5)
    const b = box(`${n}_lod0`), far = Math.hypot(Math.max(-b.min[0], b.max[0]), Math.max(b.max[1] - MODULES[n].cy, MODULES[n].cy - b.min[1]), Math.max(-b.min[2], b.max[2]))
    expect(far, n).toBeLessThanOrEqual(MODULES[n].r + 1)
    expect(MODULES[n].lod[0]).toBeLessThan(MODULES[n].lod[1])
  }
})

test('tinggi modul cocok dengan lantai bangunan: tiang menyentuh plafon, lengkung setinggi lantainya', () => {
  for (const l of [0, 1]) {
    expect(box(`tiang_lod${l}`).max[1]).toBeCloseTo(HH.ceil, 2); expect(box(`tiang2_lod${l}`).max[1] + UPPER_Y).toBeCloseTo(DECOR.ceil2, 1)
    expect(box(`lengkung_lod${l}`).max[1]).toBeCloseTo(HH.ring, 2); expect(box(`lengkung2_lod${l}`).max[1] + UPPER_Y).toBeCloseTo(HH.main, 2)
  }
})

test('kaki lengkung serambi jatuh tepat di tiangnya, jadi tabrakan tiang cocok dengan yang terlihat', () => {
  const feet = arcade().flatMap(({ p, ry = 0, s }) => [-1, 1].map((k) => [p[0] + (k * Math.cos(ry) * BAY * s![0]) / 2, p[2] - (k * Math.sin(ry) * BAY * s![0]) / 2]))
  for (const [x, z] of arcadeColumns()) expect(Math.min(...feet.map(([a, b]) => Math.hypot(a - x, b - z)))).toBeLessThan(0.01)
  for (const { p } of arcadeLamps()) expect(distPoly(p[0], p[2], MATAF_POLY)).toBeLessThan(0.01)
})

test('dinding luar: modul menghadap ke luar bangunan dan tidak menutup bukaan gerbang', () => {
  const main = mainFacade(wallRuns(MAIN_OUTER, GATES.filter((g) => g.on === 'main').map((g) => g.pos)))
  for (const [mods, poly] of [[main, MAIN_OUTER], [extFacade(), KA_EXT], [extUpper(), KA_EXT], [mainCrest(), MAIN_OUTER], [extCrest(), KA_EXT]] as const) for (const { p, ry = 0 } of mods) expect(inPoly(p[0] + Math.sin(ry) * 0.5, p[2] + Math.cos(ry) * 0.5, poly)).toBe(false)
  for (const g of GATES.filter((q) => q.on === 'main')) for (const { p } of main) expect(Math.hypot(p[0] - g.pos[0], p[2] - g.pos[1])).toBeGreaterThan(6)
  expect(main.every((m) => m.s![0] * FASAD_W < FASAD_W * 1.6)).toBe(true)
})

test('pagar tidak bertumpuk di sisi yang sama', () => {
  const at = [...terraceRail(), ...roofRail(), ...terraceEnds(), ...balconyRail()].map(({ p }) => p.map((v) => v.toFixed(1)).join())
  expect(new Set(at).size).toBe(at.length)
})

test('berkas masjid terkompresi di bawah 1 MB, dan lantai Mataf tidak lagi ikut di dalamnya (digambar shader saf)', () => {
  expect(gltf.nodes.some((n: { name: string }) => n.name === 'lantai_mataf')).toBe(false)
  expect(gltf.extensionsRequired).toContain('EXT_meshopt_compression'); expect(buf.length).toBeLessThan(1024 * 1024)
})

test('serambi Utsmani: tiangnya di dalam pelataran, lengkungnya menghadap Ka\'bah, dan kaki lengkung tepat di tiang', () => {
  const cols = porticoColumns(), bays = portico()
  expect(cols.length).toBe(bays.length + 1)
  for (const [x, z] of cols) { expect(inPoly(x, z, MATAF_POLY)).toBe(true); expect(Math.hypot(x, z)).toBeGreaterThan(45) }
  for (const p of PORTICO_FRONT) expect(distPoly(p[0], p[1], MATAF_POLY)).toBeGreaterThan(PORTICO.depth - 0.7)
  for (const { p, ry = 0, s } of bays) {
    expect(Math.sin(ry) * -p[0] + Math.cos(ry) * -p[2]).toBeGreaterThan(0)
    expect(inPoly(p[0] - Math.sin(ry) * 2.35, p[2] - Math.cos(ry) * 2.35, PORTICO_POLY)).toBe(true)
    for (const k of [-1, 1]) { const x = p[0] + (k * Math.cos(ry) * PORTICO.bay * s![0]) / 2, z = p[2] - (k * Math.sin(ry) * PORTICO.bay * s![0]) / 2; expect(Math.min(...cols.map((c) => Math.hypot(c[0] - x, c[1] - z)))).toBeLessThan(0.01) }
  }
})

test('serambi Utsmani: pilar batu di tiap sudut dan paling jauh tiga lengkung dari pilar berikutnya; sisanya tiang marmer', () => {
  const cols = porticoColumns(), pier = porticoPiers(), at = cols.flatMap((c, i) => (pier.some(({ p }) => p[0] === c[0] && p[1] === c[1]) ? [i] : []))
  expect(porticoStand().length + pier.length).toBe(cols.length)
  for (const q of PORTICO_FRONT) expect(pier.some(({ p }) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.01)).toBe(true)
  at.slice(1).forEach((k, i) => expect(k - at[i]).toBeLessThanOrEqual(3))
  // lebar petak tidak diregangkan berlebihan, supaya lengkung dan kubahnya tetap berbentuk
  for (const { s } of portico()) { expect(s![0]).toBeGreaterThan(0.7); expect(s![0]).toBeLessThan(1.35) }
})

test('perlengkapan atap berada di atas atapnya sendiri, tidak melayang di atas Mataf', () => {
  for (const { p } of [...roofLamps(), ...roofVents()]) { expect(inPoly(p[0], p[2], MAIN_OUTER) && !inPoly(p[0], p[2], RING_OUTER)).toBe(true); expect(p[1]).toBe(HH.main) }
  const sky = extSkylights(); expect(sky.length).toBeGreaterThan(10)
  for (const { p } of sky) expect(inPoly(p[0], p[2], KA_EXT)).toBe(true)
  sky.forEach((a, i) => sky.forEach((b, j) => { if (j > i) expect(Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2])).toBeGreaterThan(27) }))
})

test('lengkungan dari Rhino: ukuran model mengikuti tools/rhino/lengkungan.json, dan modul uji ikut berubah menurut angkanya', () => {
  const read = (f: string) => JSON.parse(readFileSync(join(import.meta.dir, '../../../../tools/rhino', f), 'utf8'))
  const cfg = read('lengkungan.json').modul as Record<string, Record<string, number>>
  for (const [id, p] of Object.entries(cfg)) {
    const out = read(`out/${id}.json`) as { param: Record<string, number>; lod: { n: string; p: number[] }[][] }
    expect(out.param, `${id}: jalankan ulang tools/rhino/jalankan_lengkungan.py`).toEqual(p)
    for (const l of out.lod) {
      const at = (names: string[], k: number) => l.filter((q) => !names.length || names.includes(q.n)).flatMap((q) => q.p.filter((_, i) => i % 3 === k)).map((v) => v / 1e4)
      expect(Math.max(...at([], 0))).toBeCloseTo(p.bentang / 2, 3); expect(Math.max(...at([], 1))).toBeCloseTo(p.tinggi, 3); expect(Math.min(...at([], 1))).toBe(0)
      expect(Math.max(...at(['perut'], 1))).toBeCloseTo(p.puncak, 3); expect(Math.min(...at(['perut'], 1))).toBeCloseTo(p.awal, 3)
    }
  }
  const b = box('lengkung_lod0'); expect(b.max[0] - b.min[0]).toBeCloseTo(cfg.lengkungan.bentang, 2); expect(cfg.lengkungan.bentang).toBe(BAY)
  expect(tris('lengkung_lod0')).toBeGreaterThan(2000); expect(cornerColumns().length).toBeGreaterThan(3)
})
test('lengkung besar lantai atas selebar satu modul fasad cincin (15,1 m), dan deretnya menaruh satu modul per bentang', () => {
  for (const l of [0, 1, 2]) { const b = box(`lengkung2_lod${l}`); expect(b.max[0] - b.min[0]).toBeCloseTo(RING.module, 2); expect(b.max[0] + b.min[0]).toBeCloseTo(0, 2) }
  expect(RING.module).toBe(15.1)
})
