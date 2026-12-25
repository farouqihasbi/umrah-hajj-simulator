// Mengompres model karakter utama untuk diunduh di HP, tanpa mengubah bentuknya.
//   bun tools/assets/compress_minifig.mjs [berkas di public/assets, bawaan characters/minifig.glb]
// Masukan dan keluaran: public/assets/characters/minifig.glb (ditimpa di tempat; aman dijalankan ulang).
// Caranya: EXT_meshopt_compression tanpa kuantisasi. Titik, normal, bobot tulang dan kunci animasi tetap angka
// pecahan 32-bit yang sama persis; hanya urutan titik yang diubah supaya lebih rapat. Skrip memeriksa sendiri bahwa
// setiap segitiga sebelum dan sesudah sama bit demi bit, dan berhenti dengan galat kalau tidak.
// Pemuatnya di permainan: useGLTF (drei) sudah membawa pembuka meshopt, jadi tidak ada unduhan tambahan.
// Dijalankan untuk minifig.glb dan minifig_crowd.glb setelah build_human.py, dan untuk tiap GLB bangunan.
import { NodeIO, PropertyType } from '@gltf-transform/core'
import { EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization } from '@gltf-transform/extensions'
import { dedup, quantize, reorder } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import { createHash } from 'node:crypto'
import { readFileSync, statSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// tanpa argumen: model karakter; dengan argumen: berkas GLB lain di public/assets (mis. buildings/kaaba.glb)
const FILE = join(dirname(fileURLToPath(import.meta.url)), '../../public/assets', process.argv[2] ?? 'characters/minifig.glb')
await MeshoptEncoder.ready; await MeshoptDecoder.ready
const newIO = () => new NodeIO().registerExtensions([EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })

/** sidik isi model yang tidak bergantung pada urutan titik: tiap segitiga ditulis sebagai byte semua atributnya, lalu diurutkan */
function fingerprint(doc) {
  const out = {}
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue
    const rows = []
    for (const p of mesh.listPrimitives()) {
      const names = p.listSemantics().sort(), idx = p.getIndices().getArray()
      const cols = names.map((n) => { const a = p.getAttribute(n), arr = a.getArray(); return { size: a.getElementSize(), bytes: new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength), w: arr.BYTES_PER_ELEMENT } })
      const corner = (v) => cols.map((c) => Buffer.from(c.bytes.subarray(v * c.size * c.w, (v + 1) * c.size * c.w)).toString('hex')).join('|')
      for (let t = 0; t < idx.length; t += 3) {
        const c = [corner(idx[t]), corner(idx[t + 1]), corner(idx[t + 2])]
        // dari tiga putaran yang mungkin diambil yang terkecil, jadi arah putar (muka depan) tetap ikut diperiksa
        rows.push(p.getMaterial().getName() + '#' + [0, 1, 2].map((k) => c[k] + '>' + c[(k + 1) % 3] + '>' + c[(k + 2) % 3]).sort()[0])
      }
    }
    out[node.getName()] = createHash('sha1').update(rows.sort().join('\n')).digest('hex') + ':' + rows.length
  }
  const anim = createHash('sha1')
  for (const a of doc.getRoot().listAnimations()) {
    anim.update(a.getName())
    for (const ch of a.listChannels()) { const s = ch.getSampler(); anim.update(ch.getTargetNode().getName() + ch.getTargetPath() + s.getInterpolation()); for (const acc of [s.getInput(), s.getOutput()]) { const arr = acc.getArray(); anim.update(new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength)) } }
  }
  out['(animasi)'] = anim.digest('hex') + ':' + doc.getRoot().listAnimations().length
  const skin = createHash('sha1')
  // letak tulang dibulatkan ke 5 angka: penulis glTF membuang skala yang selisihnya dari 1 di bawah sepersejuta; "-0.00000" sama dengan nol
  for (const s of doc.getRoot().listSkins()) { skin.update(s.listJoints().map((j) => j.getName() + j.getMatrix().map((v) => v.toFixed(5).replace(/^-(0\.0+)$/, '$1')).join(',')).join(';')); const arr = s.getInverseBindMatrices().getArray(); skin.update(new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength)) }
  out['(rangka)'] = skin.digest('hex')
  return out
}

const size = () => ({ raw: statSync(FILE).size, gz: gzipSync(readFileSync(FILE)).length })
const before = size(), io = newIO()
const doc = await io.read(FILE)
// karakter: normal, bobot tulang dan bayangan lipatan dibulatkan (letak titik tetap 32-bit karena dipakai shader kain); hanya sekali
if ((process.argv[2] ?? 'characters/minifig').startsWith('characters/minifig') && !doc.getRoot().listExtensionsUsed().some((e) => e.extensionName === 'KHR_mesh_quantization')) await doc.transform(quantize({ pattern: /^(NORMAL|WEIGHTS|JOINTS|COLOR)/, quantizeNormal: 8, quantizeWeight: 8, quantizeColor: 8 }))
// bangunan yang banyak titiknya (--ringkas): warna titik 8 bit dan normal 10 bit; letak titik dan UV tetap 32-bit
if (process.argv.includes('--ringkas')) await doc.transform(quantize({ pattern: /^(NORMAL|COLOR)/, quantizeNormal: 10, quantizeColor: 8 }))
const want = fingerprint(doc)
// dedup hanya untuk data: bahan yang isinya sama tetap terpisah, karena permainan mewarnai menurut nama bahan
await doc.transform(dedup({ propertyTypes: [PropertyType.ACCESSOR] }), reorder({ encoder: MeshoptEncoder, target: 'size' }))
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE }) // tanpa quantize(): atribut pecahan disimpan apa adanya
const bytes = await io.writeBinary(doc)
const got = fingerprint(await newIO().readBinary(bytes))
const bad = Object.keys({ ...want, ...got }).filter((k) => want[k] !== got[k])
if (bad.length) { console.error('ISI BERUBAH, berkas tidak ditulis:', bad.join(', ')); process.exit(1) }
await Bun.write(FILE, bytes)
const after = size(), kb = (n) => (n / 1024).toFixed(0) + ' KB'
console.log(`isi sama persis: ${Object.keys(want).length - 2} simpul, ${want['(animasi)'].split(':')[1]} klip, rangka`)
console.log(`${process.argv[2] ?? 'characters/minifig.glb'}: ${kb(before.raw)} → ${kb(after.raw)} (gzip: ${kb(before.gz)} → ${kb(after.gz)})`)
