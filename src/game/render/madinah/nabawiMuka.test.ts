import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { MeshoptDecoder } from 'meshoptimizer'

/* Model dekat tidak boleh menutup bukaan yang terbuka pada model jauhnya. Pernah terjadi: bibir atap melebar jadi blok
   putih yang menutup lengkung pintu, dan hanya tampak di jarak dekat, sehingga ukuran kotak pembungkus tidak menangkapnya. */
await MeshoptDecoder.ready
const buf = readFileSync(join(import.meta.dir, '../../../../public/assets/buildings/nabawi_luar.glb')), nj = buf.readUInt32LE(12), g = JSON.parse(buf.subarray(20, 20 + nj).toString('utf8')), bin = buf.subarray(28 + nj)
const isi = (i: number) => {
  const a = g.accessors[i], e = g.bufferViews[a.bufferView].extensions.EXT_meshopt_compression, u = new Uint8Array(e.count * e.byteStride)
  MeshoptDecoder.decodeGltfBuffer(u, e.count, e.byteStride, bin.subarray(e.byteOffset ?? 0, (e.byteOffset ?? 0) + e.byteLength), e.mode, e.filter); return { a, u, s: e.byteStride as number, o: (a.byteOffset ?? 0) as number }
}
/** segitiga satu model: x, y, z tiap sudut */
const segitiga = (n: string) => (g.meshes[g.nodes.find((o: { name: string }) => o.name === n).mesh].primitives as { indices: number; attributes: { POSITION: number } }[]).flatMap((p) => {
  const P = isi(p.attributes.POSITION), I = isi(p.indices), dv = new DataView(P.u.buffer), di = new DataView(I.u.buffer), T: number[][] = []
  expect(P.a.componentType).toBe(5126)
  const v = (k: number) => { const q = I.a.componentType === 5125 ? di.getUint32(I.o + k * 4, true) : di.getUint16(I.o + k * 2, true); return [0, 4, 8].map((d) => dv.getFloat32(P.o + q * P.s + d, true)) }
  for (let k = 0; k < I.a.count; k += 3) T.push([...v(k), ...v(k + 1), ...v(k + 2)])
  return T
})
/** permukaan terdepan (z terbesar) yang terlihat dari luar pada titik x, y */
const muka = (T: number[][], x: number, y: number) => {
  let z = -99
  for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of T) {
    const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(d) < 1e-9) continue
    const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, w = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d
    if (u >= 0 && w >= 0 && u + w <= 1) z = Math.max(z, u * az + w * bz + (1 - u - w) * cz)
  }
  return z
}
for (const n of ['nb_dinding', 'nb_gerbang', 'nb_gerbang3', 'nb_gerbang5', 'nb_gerbang_fahd']) test(`${n}: model dekat tidak menutup bukaan`, () => {
  const D = segitiga(`${n}_lod0`), J = segitiga(`${n}_lod1`), X = Math.max(...D.map((t) => Math.max(t[0], t[3], t[6]))), Y = Math.max(...D.map((t) => Math.max(t[1], t[4], t[7])))
  let tutup = 0, titik = 0
  for (let x = -X + 0.37; x < X; x += 0.71) for (let y = 0.53; y < Y; y += 0.67) { titik++; if (muka(D, x, y) - muka(J, x, y) > 0.6) tutup++ }
  expect(tutup / titik).toBeLessThan(0.04)
})
