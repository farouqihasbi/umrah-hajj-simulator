import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { KERETA, KIPAS, LAMPU, PAGAR, RAK } from '../../data/haramPerlengkapan'
import { DECOR } from '../../data/haramDecor'
import { FAHD, HH } from '../../config/haram'
import { PERLENGKAPAN_MODULES, type PerlengkapanModName } from './perlengkapanModules'

const root = join(import.meta.dir, '../../../..'), buf = readFileSync(join(root, 'public/assets/buildings/perlengkapan_haram.glb'))
const gltf = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'))
type Prim = { indices: number; material: number; attributes: Record<string, number> }
const prims = (n: string): Prim[] => gltf.meshes[gltf.nodes.find((q: { name: string }) => q.name === n).mesh].primitives
const tris = (n: string) => prims(n).reduce((s, p) => s + gltf.accessors[p.indices].count / 3, 0)
const box = (n: string) => { const a = prims(n).map((p) => gltf.accessors[p.attributes.POSITION]); return { min: [0, 1, 2].map((i) => Math.min(...a.map((x) => x.min[i]))), max: [0, 1, 2].map((i) => Math.max(...a.map((x) => x.max[i]))) } }

test('modul perlengkapan: tiga tingkat detail yang makin ringan, muat di bola pembungkusnya, berkasnya kecil', () => {
  for (const n of Object.keys(PERLENGKAPAN_MODULES) as PerlengkapanModName[]) {
    const t = [0, 1, 2].map((l) => tris(`${n}_lod${l}`)), m = PERLENGKAPAN_MODULES[n], b = box(`${n}_lod0`)
    expect(t[0], n).toBeLessThanOrEqual(n === 'pl_lampu' ? 3500 : 1500); expect(t[1], n).toBeLessThan(t[0]); expect(t[2], n).toBeLessThan(t[1])
    expect(Math.hypot(Math.max(-b.min[0], b.max[0]), Math.max(b.max[1] - m.cy, m.cy - b.min[1]), Math.max(-b.min[2], b.max[2])), n).toBeLessThanOrEqual(m.r + 0.6)
  }
  expect(gltf.extensionsRequired).toContain('EXT_meshopt_compression'); expect(buf.length).toBeLessThan(520 * 1024)
})

test('ukuran model cocok dengan penataan dan tabrakannya; bilah kipas bahan tersendiri supaya hanya bilahnya yang berputar', () => {
  const k = box('pl_kipas_lod0'), r = box('pl_rak_lod0'), c = box('pl_kereta_lod0')
  expect(Math.max(k.max[0], k.max[2])).toBeLessThanOrEqual(KIPAS.r + 0.02); expect(k.max[1]).toBeCloseTo(0, 2)
  expect(r.max[2]).toBeLessThanOrEqual(RAK.d + 0.021); expect(r.max[0]).toBeCloseTo(RAK.half, 2); expect(r.min[1]).toBeGreaterThan(1); expect(r.max[1]).toBeLessThan(2.1)
  expect(c.max[0] - c.min[0]).toBeLessThanOrEqual(KERETA.w + 0.01); expect(c.max[2] - c.min[2]).toBeLessThanOrEqual(KERETA.d + 0.01); expect(c.max[1]).toBeCloseTo(KERETA.h, 2); expect(c.min[1]).toBeCloseTo(0, 2)
  const a = box('pl_lampu_lod0'); expect(a.max[1]).toBeCloseTo(0, 2); expect(-a.min[1]).toBeCloseTo(LAMPU.h, 1); expect(-a.min[1]).toBeLessThanOrEqual(LAMPU.h + 0.01); expect(Math.max(a.max[0], -a.min[0], a.max[2], -a.min[2])).toBeLessThanOrEqual(LAMPU.r)
  const g = box('pl_pagar_lod0'); expect(g.max[0] - g.min[0]).toBeLessThanOrEqual(PAGAR.w + 0.04); expect(g.min[1]).toBeCloseTo(0, 2); expect(g.max[1]).toBeLessThan(PAGAR.h + 0.1)
  // bilah bermuka dua: muka bawahnya terlihat dari lantai
  for (const l of [0, 1, 2]) expect(gltf.accessors[prims(`pl_kipas_lod${l}`).find((p) => gltf.materials[p.material].name === 'bilah')!.indices].count / 3).toBe(36)
  const mats = gltf.materials.map((m: { name: string }) => m.name)
  for (const l of [0, 1, 2]) expect(prims(`pl_kipas_lod${l}`).map((p) => mats[p.material]).sort()).toEqual(['bilah', 'perlengkapan'])
})

test('kaca lampu berpendar memakai gambarnya sendiri, dan rangkanya tidak ikut berpendar', () => {
  const mat = (n: string) => gltf.materials.find((m: { name: string }) => m.name === n)
  expect(mat('nyala').emissiveTexture).toBeDefined(); expect(mat('nyala').emissiveFactor).toEqual([1, 1, 1]); expect(mat('perlengkapan').emissiveFactor).toBeUndefined()
  for (const l of [0, 1, 2]) expect(prims(`pl_lampu_lod${l}`).map((p) => gltf.materials[p.material].name).sort()).toEqual(['nyala', 'perlengkapan'])
})

test('plafon berceruk: selebar petaknya, balok di 8,30 m, bidang tengah sedikit di bawah pelat plafon, lampunya menyala dari gambar sendiri', () => {
  for (const [n, w] of [['pl_plafon', DECOR.grid], ['pl_plafon5', FAHD.step]] as const) for (const l of [0, 1, 2]) {
    const b = box(`${n}_lod${l}`)
    expect(b.max[0] - b.min[0], n).toBeCloseTo(w, 3); expect(b.max[2] - b.min[2], n).toBeCloseTo(w, 3); expect(b.min[1], n).toBeCloseTo(8.3, 3); expect(b.max[1], n).toBeLessThanOrEqual(HH.ceil + 1e-4)
    expect(prims(`${n}_lod${l}`).map((p) => gltf.materials[p.material].name)).toEqual(['plafon'])
  }
  const m = gltf.materials.find((q: { name: string }) => q.name === 'plafon'); expect(m.emissiveTexture).toBeDefined()
})
