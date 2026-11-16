import { expect, test } from 'bun:test'
import { NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'
import { join } from 'node:path'
import { statSync } from 'node:fs'
import { HIJR, KAABA } from '../config/world'

const FILE = join(import.meta.dir, '../../../public/assets/buildings/kaaba.glb')
await MeshoptDecoder.ready
const doc = await new NodeIO().registerExtensions([EXTMeshoptCompression]).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read(FILE)
const root = doc.getRoot()

test('Ka\'bah balok: ringan untuk HP (di bawah 16 ribu segitiga, di bawah 450 KB, dikompres)', () => {
  let tris = 0
  for (const m of root.listMeshes()) for (const p of m.listPrimitives()) tris += p.getIndices()!.getCount() / 3
  expect(tris).toBeGreaterThan(8000)
  expect(tris).toBeLessThan(16000)
  expect(statSync(FILE).size).toBeLessThan(450 * 1024)
  expect(root.listExtensionsUsed().map((e) => e.extensionName)).toContain('EXT_meshopt_compression')
})

test('Ka\'bah balok: tanpa tulisan (tidak ada tekstur atau gambar), bahan sesuai daftar', () => {
  expect(root.listTextures().length).toBe(0)
  expect(root.listMaterials().map((m) => m.getName()).sort()).toEqual(['blackstone', 'gold', 'golddark', 'hijr', 'kiswah', 'marble', 'silver', 'stone'])
})

test('Ka\'bah balok: ukuran dan letak sama dengan KAABA dan HIJR di config/world.ts (tabrakan dan hitungan tawaf tidak berubah)', () => {
  const box = (name: string) => {
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]
    for (const n of root.listNodes()) {
      if (n.getName() !== name) continue
      for (const p of n.getMesh()!.listPrimitives()) { const a = p.getAttribute('POSITION')!, v = [0, 0, 0]; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], v[k]); mx[k] = Math.max(mx[k], v[k]) } } }
    }
    return { mn, mx }
  }
  // badan kiswah: tepat seukuran Ka'bah (ditambah tonjolan pinggul balok beberapa sentimeter), tinggi sampai tepi atap
  const k = box('kaaba_kiswah')
  expect(k.mx[0]).toBeGreaterThan(KAABA.sizeX / 2); expect(k.mx[0]).toBeLessThan(KAABA.sizeX / 2 + 0.08)
  expect(k.mx[2]).toBeGreaterThan(KAABA.sizeZ / 2); expect(k.mx[2]).toBeLessThan(KAABA.sizeZ / 2 + 0.08)
  expect(k.mn[0]).toBeLessThan(-KAABA.sizeX / 2); expect(k.mn[2]).toBeLessThan(-KAABA.sizeZ / 2)
  expect(k.mn[1]).toBeCloseTo(0.3, 2)
  expect(k.mx[1]).toBeGreaterThan(0.3 + KAABA.height); expect(k.mx[1]).toBeLessThan(0.3 + KAABA.height + 0.6)
  // Hijr Ismail: seluruhnya di sisi -z (barat laut), terpisah dari dinding Ka'bah oleh celah, selebar dan setinggi HIJR
  const h = box('kaaba_hijr')
  expect(h.mx[2]).toBeLessThanOrEqual(-KAABA.sizeZ / 2 - HIJR.gap + 0.08)
  expect(h.mn[2]).toBeGreaterThan(-KAABA.sizeZ / 2 - HIJR.depth - HIJR.wallThickness - 0.2)
  expect(h.mx[0]).toBeCloseTo(HIJR.halfWidth + HIJR.wallThickness / 2, 0)
  expect(h.mx[1]).toBeGreaterThan(HIJR.wallHeight); expect(h.mx[1]).toBeLessThan(HIJR.wallHeight + 0.08)
  // sabuk dan pelat emas, pintu: menempel di dinding, tidak lebih dari 0,35 m keluar (kecuali Mizab di sisi -z)
  const g = box('kaaba_gold')
  expect(g.mx[0]).toBeLessThan(KAABA.sizeX / 2 + 0.35); expect(g.mx[2]).toBeLessThan(KAABA.sizeZ / 2 + 0.35)
  expect(g.mn[2]).toBeLessThan(-KAABA.sizeZ / 2 - 1.5)
})
