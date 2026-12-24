import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ABRAJ_DOOR, ARCADE, CLOCK, PODIUM, PORTAL, northFace, tower } from '../config/abraj'
import { ABRAJ_BODY, ABRAJ_MODULES, type AbrajModName } from './abrajModules'

const buf = readFileSync(join(import.meta.dir, '../../../public/assets/buildings/abraj.glb'))
const gltf = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'))
const prims = (name: string) => gltf.meshes[gltf.nodes.find((n: { name: string }) => n.name === name).mesh].primitives as { indices: number; material: number; attributes: { POSITION: number } }[]
const tris = (name: string) => prims(name).reduce((s, p) => s + gltf.accessors[p.indices].count / 3, 0)
const box = (name: string, mat?: string) => {
  const a = prims(name).filter((p) => !mat || gltf.materials[p.material].name === mat).map((p) => gltf.accessors[p.attributes.POSITION])
  return { min: [0, 1, 2].map((i) => Math.min(...a.map((x) => x.min[i]))), max: [0, 1, 2].map((i) => Math.max(...a.map((x) => x.max[i]))) }
}

test('tiap modul Abraj punya tiga tingkat detail, tidak makin berat, dan muat di bola pembungkusnya', () => {
  for (const n of Object.keys(ABRAJ_MODULES) as AbrajModName[]) {
    const t = [0, 1, 2].map((l) => tris(`${n}_lod${l}`)), b = box(`${n}_lod0`), m = ABRAJ_MODULES[n]
    expect(t[0], n).toBeLessThanOrEqual(30000); expect(t[1], n).toBeLessThan(t[0] * 0.7); expect(t[2], n).toBeLessThanOrEqual(t[1])
    expect(Math.hypot(Math.max(-b.min[0], b.max[0]), Math.max(b.max[1] - m.cy, m.cy - b.min[1]), Math.max(-b.min[2], b.max[2])), n).toBeLessThanOrEqual(m.r)
  }
  expect(ABRAJ_BODY.reduce((s, n) => s + tris(n), 0)).toBeLessThan(12000)
})

test('petak selebar deretnya dan setinggi tabrakannya; tonjolannya tidak melewati tabrakan', () => {
  const b = box('petak_lod0', 'ab_batu')
  expect(b.min[0]).toBeCloseTo(-ARCADE.bay / 2, 1); expect(b.max[0]).toBeCloseTo(ARCADE.bay / 2, 1); expect(b.max[1]).toBeCloseTo(ARCADE.h, 1); expect(b.max[2]).toBeLessThan(ARCADE.depth + 0.75)
})

test('gapura selebar bagian peta 55 m dan tidak menembus tanah', () => {
  const b = box('gapura_lod0'), xs = PORTAL.p.map((q) => q[0])
  expect(b.max[0] - b.min[0]).toBeGreaterThan(Math.max(...xs) - Math.min(...xs) - 0.5); expect(b.max[0] - b.min[0]).toBeLessThan(34.5)
  expect(b.min[1]).toBeGreaterThanOrEqual(-0.01); expect(b.max[1]).toBeCloseTo(PORTAL.y1, 0); expect(northFace(PORTAL, ABRAJ_DOOR.mall.x)).toBeLessThan(317)
})

test('Menara Jam: puncak bulan sabit 601 m, muka jam berpusat di tinggi peta, dan badan menara setinggi peta', () => {
  for (const l of [0, 1, 2]) expect(Math.abs(box(`kepala_lod${l}`).max[1] - CLOCK.top)).toBeLessThan(1)
  const d = box('kepala_lod0', 't_jam_muka'); expect((d.min[1] + d.max[1]) / 2).toBeCloseTo(CLOCK.y, 1)
  // Guinness World Records: garis tengah muka jam 43 m; panel di peta selebar 41 m, jadi bingkainya paling lebar 44 m
  expect(d.max[1] - d.min[1]).toBeGreaterThan(36); expect(d.max[1] - d.min[1]).toBeLessThan(44)
  expect(box('badan_jam', 't_kaca').max[1]).toBeLessThan(tower('jam').y1); expect(box('badan_podium').max[1]).toBeCloseTo(PODIUM.y1 + 0.6, 1)
})

test('berkas terkompresi di bawah 1,6 MB', () => {
  expect(gltf.extensionsRequired).toContain('EXT_meshopt_compression'); expect(buf.length).toBeLessThan(1.6 * 1024 * 1024)
})
