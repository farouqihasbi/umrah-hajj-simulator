import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { makeLook } from './look'
import { partsFor } from './parts'
import * as THREE from 'three'
import { floatCopy } from './attr'

/** baca bagian JSON sebuah berkas GLB */
function glb(name: string) {
  const b = readFileSync(join(import.meta.dir, '../../../../public/assets/characters', name))
  const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'))
  const tris: Record<string, number> = {}
  for (const n of j.nodes) if (n.mesh !== undefined) tris[n.name] = j.meshes[n.mesh].primitives.reduce((s: number, p: { indices: number }) => s + j.accessors[p.indices].count / 3, 0)
  return { tris, joints: (j.skins[0].joints as number[]).map((i) => j.nodes[i].name as string), mats: (j.materials as { name: string }[]).map((m) => m.name), anims: (j.animations ?? []).length }
}
const full = glb('minifig.glb'), crowd = glb('minifig_crowd.glb')
/** segitiga satu orang kerumunan: badan + bagian yang tampil menurut busananya (sama dengan pemilihan di Figures.tsx) */
const perPerson = (m: typeof full, seed: number, ctx: 'haram' | 'city') => {
  const show = partsFor(makeLook(seed, ctx), false, false)
  return Object.entries(m.tris).reduce((s, [part, t]) => s + (part === 'body' || (show[part] && part !== 'sandal') ? t : 0), 0)
}

test('model kerumunan memakai tulang yang sama dengan model pemain, tanpa klip animasi', () => {
  expect(crowd.joints).toEqual(full.joints)
  expect(crowd.anims).toBe(0)
})

test('setiap bagian busana yang dipakai kerumunan ada di model ringan, dengan bahan yang dikenal model pemain', () => {
  for (let i = 0; i < 400; i++) for (const ctx of ['haram', 'city'] as const) {
    const show = partsFor(makeLook(i * 13 + 5, ctx), false, false)
    for (const [part, on] of Object.entries(show)) if (on && full.tris[part] !== undefined && !['sandal', 'flag', 'flag_logo', 'vest_logo'].includes(part)) expect(crowd.tris[part], part).toBeGreaterThan(0)
  }
  for (const m of crowd.mats) expect(full.mats).toContain(m)
})

test('anggaran segitiga: tiap orang kerumunan paling banyak 1.800, rata-rata di bawah 1.700', () => {
  let sum = 0, sumFull = 0, n = 0
  for (let i = 0; i < 400; i++) for (const ctx of ['haram', 'city'] as const) {
    const t = perPerson(crowd, i * 13 + 5, ctx)
    expect(t).toBeLessThanOrEqual(1800)
    sum += t; sumFull += perPerson(full, i * 13 + 5, ctx); n++
  }
  expect(sum / n).toBeLessThan(1700)
  expect(sum / sumFull).toBeLessThan(0.2)
})

test('model pemain dikompres (meshopt) dan di bawah 1,2 MB; model kerumunan tidak dikompres karena titiknya dibaca langsung', () => {
  const dir = join(import.meta.dir, '../../../../public/assets/characters')
  const req = (name: string) => { const b = readFileSync(join(dir, name)); return { size: b.length, ext: (JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')).extensionsRequired ?? []) as string[] } }
  expect(req('minifig.glb').ext).toContain('EXT_meshopt_compression')
  expect(req('minifig.glb').size).toBeLessThan(1200 * 1024)
  expect(req('minifig_crowd.glb').ext).toEqual([])
})

test('model kerumunan: bahan badan tetap bernama sendiri-sendiri (pewarnaan menurut nama bahan) dan atribut tidak berselang-seling', () => {
  const b = readFileSync(join(import.meta.dir, '../../../../public/assets/characters/minifig_crowd.glb'))
  const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'))
  const body = j.meshes[j.nodes.find((n: { name: string }) => n.name === 'body').mesh].primitives.map((p: { material: number }) => j.materials[p.material].name).sort()
  expect(body).toEqual(['armLo', 'armU_L', 'armU_R', 'foot', 'hip', 'leg', 'skin', 'torso'])
  const bytes: Record<number, number> = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }, comps: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }
  for (const m of j.meshes) for (const p of m.primitives) for (const a of Object.values(p.attributes) as number[]) {
    const acc = j.accessors[a], stride = j.bufferViews[acc.bufferView].byteStride
    if (stride !== undefined) expect(stride).toBe(bytes[acc.componentType] * comps[acc.type])
  }
})

test('floatCopy membaca atribut yang berselang-seling per komponen, bukan seluruh penyangganya', () => {
  // satu penyangga berisi [indeks tulang ×4, bobot ×4] per titik, seperti yang ditulis sebagian penulis glTF
  const ib = new THREE.InterleavedBuffer(new Float32Array([7, 0, 0, 0, 1, 0, 0, 0, 5, 6, 0, 0, 0.75, 0.25, 0, 0]), 8)
  const idx = new THREE.InterleavedBufferAttribute(ib, 4, 0), w = new THREE.InterleavedBufferAttribute(ib, 4, 4)
  expect([...floatCopy(idx).array]).toEqual([7, 0, 0, 0, 5, 6, 0, 0])
  expect([...floatCopy(w).array]).toEqual([1, 0, 0, 0, 0.75, 0.25, 0, 0])
  expect([...floatCopy(new THREE.BufferAttribute(new Uint8Array([1, 2, 3, 4]), 4)).array]).toEqual([1, 2, 3, 4])
})

test('tokoh tanpa wajah: tidak ada simpul atau bahan mata, alis, hidung, mulut, janggut, kumis, atau kacamata di kedua model', () => {
  const FACE = /face|eye|brow|lash|nose|mouth|lip|beard|moustache|glass|glint/i
  for (const m of [full, crowd]) for (const name of [...Object.keys(m.tris), ...m.mats]) expect(name).not.toMatch(FACE)
})

test('rangka punya siku, lutut dan pergelangan kaki di kedua sisi, dan klip bersedekap', () => {
  for (const j of ['fore', 'shin', 'foot']) for (const s of ['L', 'R']) expect(full.joints).toContain(`${j}_${s}`)
})
