import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { HIJR, KAABA, MATAF } from '../config/world'

const root = join(import.meta.dir, '../../..')
const buf = readFileSync(join(root, 'public/assets/buildings/kaaba.glb'))
const gltf = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'))
const script = readFileSync(join(root, 'tools/blender/build_tahap1.py'), 'utf8')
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
    expect(Math.abs(k.max[0] - KAABA.sizeX / 2)).toBeLessThan(0.2); expect(Math.abs(k.max[2] - KAABA.sizeZ / 2)).toBeLessThan(0.2)
    // tidak keluar dari kotak tabrakan: bagian terlebar adalah dinding Hijir Ismail (setengah lebar + setengah tebal)
    const all = box(`kaaba_lod${lod}`)
    expect(all.max[0]).toBeLessThanOrEqual(HIJR.halfWidth + HIJR.wallThickness / 2 + 0.01); expect(all.max[2]).toBeLessThan(KAABA.sizeZ / 2 + 0.65); expect(all.min[1]).toBeGreaterThan(-0.01)
    expect(all.min[2]).toBeCloseTo(-(KAABA.sizeZ / 2 + HIJR.depth + HIJR.wallThickness), 1)
  }
  expect(script).toContain(`SX, SZ, H = ${KAABA.sizeX}, ${KAABA.sizeZ}, ${KAABA.height}`)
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
})

test('kaligrafi tidak digambar: bidangnya memakai bahan tersendiri yang bertanda, dan skrip tidak memuat huruf Arab', () => {
  const m = gltf.materials.find((x: { name: string }) => x.name === 'kaligrafi')
  expect(m.extras.status).toBe('perlu aset kaligrafi')
  expect(script).not.toMatch(/[\u0600-\u06ff]/)
})
