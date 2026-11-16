import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { makeLook } from './look'
import { partsFor } from './parts'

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

test('anggaran segitiga: tiap orang kerumunan paling banyak 1.800, rata-rata di bawah 1.500', () => {
  let sum = 0, sumFull = 0, n = 0
  for (let i = 0; i < 400; i++) for (const ctx of ['haram', 'city'] as const) {
    const t = perPerson(crowd, i * 13 + 5, ctx)
    expect(t).toBeLessThanOrEqual(1800)
    sum += t; sumFull += perPerson(full, i * 13 + 5, ctx); n++
  }
  expect(sum / n).toBeLessThan(1500)
  expect(sum / sumFull).toBeLessThan(0.2)
})

test('model pemain dikompres (meshopt) dan di bawah 900 KB; model kerumunan tidak dikompres karena titiknya dibaca langsung', () => {
  const dir = join(import.meta.dir, '../../../../public/assets/characters')
  const req = (name: string) => { const b = readFileSync(join(dir, name)); return { size: b.length, ext: (JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')).extensionsRequired ?? []) as string[] } }
  expect(req('minifig.glb').ext).toEqual(['EXT_meshopt_compression'])
  expect(req('minifig.glb').size).toBeLessThan(900 * 1024)
  expect(req('minifig_crowd.glb').ext).toEqual([])
})
