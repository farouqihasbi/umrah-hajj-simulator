import { expect, test } from 'bun:test'
import { NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'
import { join } from 'node:path'
import { statSync } from 'node:fs'
import { BRICK_GATES, GATE_SPECS } from '../config/haramGates'

await MeshoptDecoder.ready
const io = new NodeIO().registerExtensions([EXTMeshoptCompression]).registerDependencies({ 'meshopt.decoder': MeshoptDecoder })

test('empat gerbang utama punya model balok: Raja Abdulaziz, Raja Fahd, Raja Abdullah, As-Salam', () => {
  expect([...BRICK_GATES].sort()).toEqual(['abdulaziz', 'abdullah', 'fahd', 'salam'])
})

for (const id of BRICK_GATES) {
  const spec = GATE_SPECS[id], file = join(import.meta.dir, '../../../public', spec.url!)
  const root = (await io.read(file)).getRoot()
  const box = (name?: string) => {
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]
    for (const n of root.listNodes()) {
      if (!n.getMesh() || (name && n.getName() !== name)) continue
      for (const p of n.getMesh()!.listPrimitives()) { const a = p.getAttribute('POSITION')!, v = [0, 0, 0]; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], v[k]); mx[k] = Math.max(mx[k], v[k]) } } }
    }
    return { mn, mx }
  }

  test(`gerbang ${id}: ringan untuk HP (di bawah 9 ribu segitiga, di bawah 240 KB, dikompres)`, () => {
    let tris = 0
    for (const m of root.listMeshes()) for (const p of m.listPrimitives()) tris += p.getIndices()!.getCount() / 3
    expect(tris).toBeGreaterThan(4000)
    expect(tris).toBeLessThan(9000)
    expect(statSync(file).size).toBeLessThan(240 * 1024)
    expect(root.listExtensionsUsed().map((e) => e.extensionName)).toContain('EXT_meshopt_compression')
  })

  test(`gerbang ${id}: tanpa tulisan atau hiasan bergambar (tidak ada tekstur), bahan sesuai daftar`, () => {
    expect(root.listTextures().length).toBe(0)
    const allowed = ['bronze', 'cream', 'dark', 'marble', 'shade', 'white']
    for (const m of root.listMaterials()) expect(allowed).toContain(m.getName())
    // pintu perunggu hanya ada di gerbang yang tertutup
    expect(root.listMaterials().some((m) => m.getName() === 'bronze')).toBe(!spec.open)
  })

  test(`gerbang ${id}: ukuran sama dengan GATE_SPECS (tabrakan, portal prosedural dan model balok berimpit)`, () => {
    const m = box('gate_marble'), W = spec.half + spec.pier
    // pilar: dari tepi bukaan sampai lebar penuh, dari tanah sampai tinggi portal, tonjolan luar dan dalam sesuai
    expect(m.mx[0]).toBeGreaterThan(W); expect(m.mx[0]).toBeLessThan(W + 0.1)
    expect(m.mn[0]).toBeLessThan(-W); expect(m.mn[0]).toBeGreaterThan(-W - 0.1)
    expect(m.mn[1]).toBeCloseTo(0, 2); expect(m.mx[1]).toBeCloseTo(spec.h, 2)
    expect(m.mx[2]).toBeGreaterThan(spec.front); expect(m.mx[2]).toBeLessThan(spec.front + 0.1)
    expect(m.mn[2]).toBeGreaterThan(-spec.back - 0.1); expect(m.mn[2]).toBeLessThanOrEqual(-spec.back + 0.001)
    // ambang dan lengkung tidak turun di bawah awal lengkung, jadi bukaan setinggi orang tetap bebas selebar 2 × half
    const c = box('gate_cream'), d = box('gate_dark')
    const low = Math.min(c.mn[1], d.mn[1]) // muka bawah undak pertama menonjol setebal pinggul balok (0,06 m)
    expect(low).toBeGreaterThan(spec.spring - 0.07); expect(low).toBeLessThanOrEqual(spec.spring + 0.001)
    expect(c.mx[0]).toBeLessThan(W + 0.5)
    // puncak gerigi
    const w = box('gate_white'); expect(w.mx[1]).toBeGreaterThan(spec.h + 1.5); expect(w.mx[1]).toBeLessThan(spec.h + 2.2)
    if (!spec.open) { const b = box('gate_bronze'); expect(b.mn[1]).toBeLessThan(1); expect(b.mx[0]).toBeLessThanOrEqual(spec.half + 0.01); expect(b.mx[2]).toBeLessThan(spec.front) }
  })
}
