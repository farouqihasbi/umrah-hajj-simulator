// Membuat model ringan untuk kerumunan dari model karakter utama.
//   bun tools/assets/build_crowd_lod.mjs [rasio] [galat]
// Masukan : public/assets/characters/minifig.glb (hasil tools/blender/build_minifig.py)
// Keluaran: public/assets/characters/minifig_crowd.glb
// Bentuk, nama simpul, nama bahan dan bobot tulang tetap sama, jadi kerumunan memakai kode yang sama
// (render/people/Figures.tsx); hanya jumlah segitiganya yang dikurangi. Klip animasi dibuang karena
// kerumunan mengayun kaki dan lengan di shader. Jalankan ulang setiap kali minifig.glb dibangun ulang.
import { NodeIO, PropertyType, VertexLayout } from '@gltf-transform/core'
import { weld, unweld, simplify, prune, dedup } from '@gltf-transform/functions'
import { EXTMeshoptCompression } from '@gltf-transform/extensions'
import { MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'
import { statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const DIR = join(dirname(fileURLToPath(import.meta.url)), '../../public/assets/characters')
const SRC = join(DIR, 'minifig.glb'), OUT = join(DIR, 'minifig_crowd.glb')
const ratio = Number(process.argv[2]) || 0.12, error = Number(process.argv[3]) || 0.05, CREASE = 40
/** simpul yang tidak pernah dipakai kerumunan (lihat SKIP dan partsFor di render/people) */
const DROP = ['flag', 'cup', 'flag_logo', 'vest_logo', 'sandal', 'backpack', 'backpack_out', 'handbag', 'shopbag', 'docs', 'hijab_square', 'hijab_travel', 'hijab_waist', 'brows', 'lashes', 'beard', 'moustache', 'glasses']

const tris = (doc) => {
  const per = {}
  for (const m of doc.getRoot().listMeshes()) per[m.getName()] = m.listPrimitives().reduce((n, p) => n + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0)
  return per
}

/** normal baru: rata-rata sisi yang bertemu di satu titik selama sudut antarsisinya di bawah `deg`; di atas itu tepinya tetap tajam */
function creaseNormals(deg) {
  const lim = Math.cos((deg * Math.PI) / 180)
  return (doc) => {
    const buffer = doc.getRoot().listBuffers()[0]
    for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
      const pos = p.getAttribute('POSITION').getArray(), nTri = pos.length / 9
      const face = new Float32Array(nTri * 3), at = new Map()
      for (let t = 0; t < nTri; t++) {
        const a = t * 9, ux = pos[a + 3] - pos[a], uy = pos[a + 4] - pos[a + 1], uz = pos[a + 5] - pos[a + 2], vx = pos[a + 6] - pos[a], vy = pos[a + 7] - pos[a + 1], vz = pos[a + 8] - pos[a + 2]
        face[t * 3] = uy * vz - uz * vy; face[t * 3 + 1] = uz * vx - ux * vz; face[t * 3 + 2] = ux * vy - uy * vx // panjangnya = 2 × luas, jadi sisi besar lebih berbobot
        for (let c = 0; c < 3; c++) { const k = `${pos[a + c * 3].toFixed(5)},${pos[a + c * 3 + 1].toFixed(5)},${pos[a + c * 3 + 2].toFixed(5)}`; (at.get(k) ?? at.set(k, []).get(k)).push(t) }
      }
      const len = (t) => Math.hypot(face[t * 3], face[t * 3 + 1], face[t * 3 + 2]) || 1
      const out = new Float32Array(pos.length)
      for (let t = 0; t < nTri; t++) for (let c = 0; c < 3; c++) {
        const i = t * 9 + c * 3, lt = len(t)
        let x = 0, y = 0, z = 0
        for (const o of at.get(`${pos[i].toFixed(5)},${pos[i + 1].toFixed(5)},${pos[i + 2].toFixed(5)}`)) {
          const dot = (face[t * 3] * face[o * 3] + face[t * 3 + 1] * face[o * 3 + 1] + face[t * 3 + 2] * face[o * 3 + 2]) / (lt * len(o))
          if (o === t || dot >= lim) { x += face[o * 3]; y += face[o * 3 + 1]; z += face[o * 3 + 2] }
        }
        const l = Math.hypot(x, y, z) || 1
        out[i] = x / l; out[i + 1] = y / l; out[i + 2] = z / l
      }
      p.setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(out).setBuffer(buffer))
    }
  }
}

await MeshoptSimplifier.ready; await MeshoptDecoder.ready
// minifig.glb boleh sudah dikompres (compress_minifig.mjs); model kerumunan sendiri ditulis tanpa kompresi karena Figures.tsx membaca titiknya langsung
// tiap atribut ditulis di penyangganya sendiri (tidak berselang-seling), supaya mudah dibaca langsung
const io = new NodeIO().setVertexLayout(VertexLayout.SEPARATE).registerExtensions([EXTMeshoptCompression]).registerDependencies({ 'meshopt.decoder': MeshoptDecoder })
const doc = await io.read(SRC)
for (const e of doc.getRoot().listExtensionsUsed()) e.dispose()
const before = tris(doc)
for (const a of doc.getRoot().listAnimations()) a.dispose()
for (const n of doc.getRoot().listNodes()) if (DROP.includes(n.getName())) n.dispose()
// Model asal bersudut tajam: tiap sisi punya normal sendiri, sehingga titiknya tidak bisa disatukan dan penyederhanaan macet.
// Karena itu normal dibuang dulu, titik disatukan menurut letak, disederhanakan, lalu normal dihitung ulang.
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) for (const name of p.listSemantics()) if (name === 'NORMAL' || name.startsWith('TEXCOORD') || name === 'TANGENT') p.setAttribute(name, null)
await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio, error }), unweld(), creaseNormals(CREASE), weld(), prune(), dedup({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.MESH] })) // bahan tidak digabung: permainan mewarnai menurut nama bahan (torso, hip, armU_L, ...)
const after = tris(doc)
await io.write(OUT, doc)

const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0)
for (const k of Object.keys(after)) console.log(k.padEnd(14), String(before[k]).padStart(6), '→', String(after[k]).padStart(5))
console.log('total'.padEnd(14), String(sum(before)).padStart(6), '→', String(sum(after)).padStart(5))
console.log(`${OUT}: ${statSync(OUT).size} byte (asal ${statSync(SRC).size} byte)`)
