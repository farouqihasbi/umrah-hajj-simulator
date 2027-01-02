import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DEFAULT_AVATAR, HIJAB_STYLES, MUTAWWIF_LOOK, TOURLEADER_LOOK, makeLook, playerLook, type Look } from './look'
import { CROWD_LOD, crowdLod } from './crowdLod'
import { HIJAB_HEM, partsFor } from './parts'
import { FOOT_LAID, PRAY_BLEND, PRAY_CYCLE, PRAY_POSE, SUJUD_ARM, prayDrop, prayPose, prayShift, type PrayBody, type PrayPose } from '../../data/haramPrayer'
import { SAF_GAP, STAND_BACK } from '../../config/haramPrayer'
import { KARPET } from '../../data/haramKarpet'
import * as THREE from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { floatCopy } from './attr'
import { FOLD_NODES, VEIL_NODES, dressMaterial } from './fabric'

/** baca bagian JSON sebuah berkas GLB */
function glb(name: string) {
  const b = readFileSync(join(import.meta.dir, '../../../../public/assets/characters', name))
  const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'))
  const tris: Record<string, number> = {}
  for (const n of j.nodes) if (n.mesh !== undefined) tris[n.name] = j.meshes[n.mesh].primitives.reduce((s: number, p: { indices: number }) => s + j.accessors[p.indices].count / 3, 0)
  return { tris, joints: ((j.skins?.[0].joints ?? []) as number[]).map((i) => j.nodes[i].name as string), mats: (j.materials as { name: string }[]).map((m) => m.name), anims: (j.animations ?? []).length, clips: ((j.animations ?? []) as { name: string }[]).map((a) => a.name) }
}
const full = glb('minifig.glb'), crowd = glb('minifig_crowd.glb'), chair = glb('kursi_roda.glb')
const lod = (l: number) => Object.fromEntries(Object.entries(crowd.tris).filter(([n]) => n.endsWith(`_lod${l}`)).map(([n, t]) => [n.slice(0, -5), t]))
const LOD = [0, 1, 2, 3].map(lod)
/** segitiga satu orang: badan + bagian yang tampil menurut busananya (sama dengan pemilihan di Figures.tsx dan Character.tsx) */
const perPerson = (tris: Record<string, number>, L: Look) => { const show = partsFor(L, false, false); return Object.entries(tris).reduce((s, [part, t]) => s + (part === 'body' || show[part] ? t : 0), 0) }
const LOOKS = Array.from({ length: 400 }, (_, i) => (['haram', 'city', 'staff'] as const).map((c) => makeLook(i * 13 + 5, c))).flat()

test('model kerumunan memakai tulang yang sama dengan model pemain, tanpa klip animasi', () => {
  expect(crowd.joints).toEqual(full.joints)
  expect(crowd.anims).toBe(0)
})

test('setiap bagian busana ada di keempat tingkat detail; tas dan kartu boleh hilang di tingkat jauh, sandal dan telapak kaki rinci tidak dipakai kerumunan', () => {
  for (const L of LOOKS) for (const [part, on] of Object.entries(partsFor(L, false, false))) {
    if (!on || full.tris[part] === undefined || ['sandal', 'kaki', 'sepatu', 'lengan', 'flag'].includes(part)) continue
    expect(LOD[0][part], part).toBeGreaterThan(0); expect(LOD[1][part], part).toBeGreaterThan(0)
    if (!['bag', 'bag_f', 'bag_i', 'idcard', 'idcard_f'].includes(part)) expect(LOD[2][part], part).toBeGreaterThan(0)
    if (!['bag', 'bag_f', 'bag_i', 'idcard', 'idcard_f', 'tongkat'].includes(part)) expect(LOD[3][part], part).toBeGreaterThan(0)
  }
  for (const m of crowd.mats) expect([...full.mats, 'hip']).toContain(m)   // pinggul pemain tidak dibuat, karena selalu di balik kain
})

test('anggaran segitiga: tokoh paling banyak 5.000 termasuk tas dan ransel; kerumunan 3.300 / 1.800 / 450 / 240', () => {
  for (const L of LOOKS) {
    expect(perPerson(full.tris, L)).toBeLessThanOrEqual(5000)
    ;[3300, 1800, 450, 240].forEach((max, l) => expect(perPerson(LOD[l], L)).toBeLessThanOrEqual(max))
  }
  for (const female of [false, true]) for (const ihram of [false, true]) for (const hijabStyle of HIJAB_STYLES.map(([h]) => h)) expect(perPerson(full.tris, playerLook(female, ihram, 'krem', 1, { ...DEFAULT_AVATAR, backpack: true, handbag: false, hijabStyle }))).toBeLessThanOrEqual(5000)
  expect(perPerson(full.tris, TOURLEADER_LOOK) + full.tris.flag).toBeLessThanOrEqual(5200)
  expect([0, 1, 2].map((l) => chair.tris[`kursi_roda_lod${l}`] <= [2500, 1200, 400][l])).toEqual([true, true, true])
})

test('tingkat detail kerumunan menurut jarak, dengan kelonggaran di batasnya supaya tidak berganti bolak-balik', () => {
  expect([2, 15, 30, 80].map((d) => crowdLod(d, -1))).toEqual([0, 1, 2, 3])
  expect(crowdLod(CROWD_LOD[0] + 0.5, 0)).toBe(0); expect(crowdLod(CROWD_LOD[0] + 0.5, 1)).toBe(1)
  expect(crowdLod(CROWD_LOD[1] + 1, 1)).toBe(1); expect(crowdLod(CROWD_LOD[1] + 1, 2)).toBe(2)
  expect(crowdLod(CROWD_LOD[2] + 2, 2)).toBe(2); expect(crowdLod(CROWD_LOD[2] + 2, 3)).toBe(3)
  expect(crowdLod(7, -1, 0.6)).toBe(1)
})

test('lanjut usia: membungkuk, sebagian bertongkat; petugas, mutawwif dan jamaah lain tidak; tongkat hanya tampil pada yang memilikinya', () => {
  const old = LOOKS.filter((L) => L.elder)
  expect(old.length).toBeGreaterThan(50); expect(old.every((L) => L.age === 2 && L.outfit !== 'staff')).toBe(true)
  expect(old.some((L) => L.cane)).toBe(true); expect(old.some((L) => !L.cane)).toBe(true)
  for (const L of LOOKS) { if (L.cane) expect(L.elder).toBe(true); expect(partsFor(L, false, false).tongkat).toBe(!!L.cane) }
  expect(MUTAWWIF_LOOK.elder).toBeUndefined()
  for (const c of ['IdleL', 'WalkL', 'Push', 'PushR', 'PushIdle', 'Idle', 'WalkR', 'JogR', 'Salat']) expect(full.clips).toContain(c)
})

test('ketiga berkas dikompres meshopt dan kecil', () => {
  const dir = join(import.meta.dir, '../../../../public/assets/characters')
  for (const [name, kb] of [['minifig.glb', 780], ['minifig_crowd.glb', 440], ['kursi_roda.glb', 120]] as const) {
    const b = readFileSync(join(dir, name))
    expect(JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')).extensionsRequired).toContain('EXT_meshopt_compression')
    expect(b.length).toBeLessThan(kb * 1024)
  }
})

test('bahan badan tetap bernama sendiri-sendiri di tiap tingkat, karena pewarnaannya menurut nama bahan', () => {
  const b = readFileSync(join(import.meta.dir, '../../../../public/assets/characters/minifig_crowd.glb'))
  const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'))
  for (const l of [0, 1, 2]) {
    const body = j.meshes[j.nodes.find((n: { name: string }) => n.name === `body_lod${l}`).mesh].primitives.map((p: { material: number }) => j.materials[p.material].name).sort()
    expect(body).toEqual(['armLo', 'armU_L', 'armU_R', 'foot', 'hip', 'leg', 'skin', 'torso'])
  }
})

test('warna lengan bawah (kulit pada pria berihram) hanya ada di lengan, tidak di pinggul yang bersebelahan dengannya', async () => {
  let seen = 0
  for (const name of ['minifig.glb', 'minifig_crowd.glb']) {
    const b = readFileSync(join(import.meta.dir, '../../../../public/assets/characters', name)), g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, '')
    g.scene.traverse((o) => {
      const m = o as THREE.SkinnedMesh
      if (!m.isSkinnedMesh || (m.material as THREE.Material).name !== 'armLo') return
      const si = m.geometry.getAttribute('skinIndex'), sw = m.geometry.getAttribute('skinWeight'), leg = m.skeleton.bones.map((q) => /^(hips|leg|shin)/.test(q.name))
      seen++
      for (let i = 0; i < si.count; i++) expect([0, 1, 2, 3].reduce((s, k) => s + (leg[si.getComponent(i, k)] ? sw.getComponent(i, k) : 0), 0), `${name} ${m.name} titik ${i}`).toBeLessThan(0.5)
    })
  }
  expect(seen).toBe(4)   // tokoh dan tiga tingkat; di tingkat terjauh lengan bawahnya tidak punya sisi sendiri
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
  for (const j of ['fore', 'palm', 'jari', 'shin', 'foot']) for (const s of ['L', 'R']) expect(full.joints).toContain(`${j}_${s}`)
})

test('gambar lipatan: satu per simpul berbusana, 1024 px atau kurang, kecil, dan simpulnya punya koordinat gambar', () => {
  const dir = join(import.meta.dir, '../../../../public/assets/characters'), b = readFileSync(join(dir, 'minifig.glb'))
  const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'))
  let total = 0
  for (const n of FOLD_NODES) {
    const w = readFileSync(join(dir, `lipatan_${n}.webp`)); total += w.length
    expect(w.subarray(8, 16).toString('latin1')).toBe('WEBPVP8 ')
    const px = n.startsWith('hijab') ? 512 : 1024
    expect([w.readUInt16LE(26) & 0x3fff, w.readUInt16LE(28) & 0x3fff]).toEqual([px, px])
    for (const p of j.meshes[j.nodes.find((x: { name: string }) => x.name === n).mesh].primitives) expect(p.attributes.TEXCOORD_0).toBeDefined()
  }
  expect(total).toBeLessThan(500 * 1024)   // kerudung: hanya gambar model yang dipakai tokohnya yang diunduh
})

test('kain polos dan kain berlipat tidak berbagi shader', () => {
  const key = (node: string) => dressMaterial(new THREE.MeshStandardMaterial(), 'cloth', node).customProgramCacheKey()
  expect(key('robe_f')).not.toBe(key('shirt')); expect(key('robe_f')).not.toBe(key('robe_m')); expect(key('rida')).toBe(key('rida_idtiba')); expect(key('izar')).not.toBe(key('rida'))
})

test('hijab yang menutup dada: tali kartu di balik kain, kartunya tidak tampak pada hijab panjang', () => {
  const on = (hijabStyle: Look['hijabStyle']) => { const p = partsFor({ ...playerLook(true, 'HOTEL'), idCard: true, hijabStyle }, false, false); return [p.idcard, p.idcard_f] }
  expect(on('travel')).toEqual([true, false]); expect(on('sedang')).toEqual([false, true]); expect(on('panjang')).toEqual([false, false])
})

test('tinggi kancing di shader sama dengan yang dibuat skrip Blender', () => {
  const read = (f: string) => /BUTTONS = \[([^\]]+)\]/.exec(readFileSync(join(import.meta.dir, f), 'utf8'))![1]
  expect(read('fabric.ts')).toBe(read('../../../../tools/blender/build_human.py'))
})

test('tinggi tepi hijab, yang menentukan bagian abaya yang tidak digambar, sama dengan yang dibuat skrip Blender', () => {
  const py = readFileSync(join(import.meta.dir, '../../../../tools/blender/build_human.py'), 'utf8')
  for (const [style, hem] of Object.entries(HIJAB_HEM)) {
    const show = partsFor({ ...playerLook(true, 'HOTEL'), hijabStyle: style as Look['hijabStyle'] }, false, false), node = Object.keys(show).find((n) => n.startsWith('hijab') && show[n])!
    expect([style, Number(new RegExp(`hij\\('${node}', ([.\\d]+)`).exec(py)![1])]).toEqual([style, hem])
  }
})

test('kaki pemain: satu bentuk saja, dan telapak telanjang tetap tampil saat sandalnya dititipkan; badan di balik gamis dan abaya tidak digambar', () => {
  for (const L of LOOKS) {
    const on = partsFor(L, false, false), bare = partsFor(L, false, false, { barefoot: true })
    expect(on.kaki).toBe(!on.sepatu); expect(on.sandal).toBe(on.kaki)
    expect([bare.kaki, bare.sepatu, bare.sandal]).toEqual([on.kaki, on.sepatu, false])
    expect(on.lengan).toBe(on.izar)
  }
})

test('tangan dan kaki dari Rhino: permukaan NURBS di tools/rhino/out/ dibuat dari ukuran di tangan_kaki.json', () => {
  const read = (f: string) => JSON.parse(readFileSync(join(import.meta.dir, '../../../../tools/rhino', f), 'utf8')), out = read('out/tangan_kaki.json')
  expect(out.param, 'jalankan tools/rhino/tangan_kaki.py lagi').toEqual(read('tangan_kaki.json'))
  expect(out.permukaan.length).toBe(12)
})

test('kerudung dari Rhino: enam lembar SubD dan NURBS yang sama, tertutup melingkar, tepinya sama dengan HIJAB_HEM, dan wajah tetap terbuka polos', () => {
  const root = join(import.meta.dir, '../../../../tools/rhino/out'), q = JSON.parse(readFileSync(join(root, 'kerudung.json'), 'utf8')) as { nu: number; model: Record<string, { param: { tepi: number }; titik: number[][]; baris: number }> }
  expect(readFileSync(join(root, 'kerudung.3dm')).subarray(0, 24).toString('latin1')).toContain('3D Geometry File Format')
  expect(Object.keys(q.model).sort()).toEqual([...VEIL_NODES].sort())
  const hems = Object.values(HIJAB_HEM).map((h) => h.toFixed(3))
  for (const [n, m] of Object.entries(q.model)) {
    expect(m.titik.length % q.nu, n).toBe(0); expect(hems, n).toContain(m.param.tepi.toFixed(3))
    // tepi atas membingkai wajah, tepi bawah menutup bahu: lembarnya melebar ke bawah
    const top = m.titik.slice(0, q.nu), low = m.titik.slice(-q.nu), wide = (l: number[][]) => Math.max(...l.map((p) => Math.abs(p[0])))
    expect(wide(low), n).toBeGreaterThan(wide(top))
  }
})

test("kain ihram dari Rhino: tiga lembar terbuka SubD dan NURBS; izar melilit lebih dari satu putaran, dan idtiba' membuka bahu kanan saja", () => {
  const root = join(import.meta.dir, '../../../../tools/rhino/out'), q = JSON.parse(readFileSync(join(root, 'ihram.json'), 'utf8')) as { model: Record<string, { baris: number; kolom: number; titik: number[][] }> }
  expect(readFileSync(join(root, 'ihram.3dm')).subarray(0, 24).toString('latin1')).toContain('3D Geometry File Format')
  expect(Object.keys(q.model).sort()).toEqual(['izar', 'rida', 'rida_idtiba'])
  const m = (n: string) => q.model[n].titik.map((p) => p.map((v) => v / 1e5))
  for (const [n, k] of Object.entries(q.model)) expect(k.titik.length, n).toBe(k.baris * k.kolom)
  // izar: sudut yang ditempuh satu baris di tengah kain, dari ujung dalam ke ujung luar
  const c = q.model.izar.kolom, row = m('izar').slice(9 * c, 10 * c), ang = row.map((p) => Math.atan2(p[0], -p[1]))
  const turn = ang.slice(1).reduce((s, a, i) => { let d = a - ang[i]; while (d < -Math.PI) d += 2 * Math.PI; while (d > Math.PI) d -= 2 * Math.PI; return s + d }, 0)
  expect(turn).toBeGreaterThan(2 * Math.PI * 1.1)
  // menutup pusar sampai bawah lutut (lutut .475 m), tetapi tidak menyentuh lantai
  const z = m('izar').map((p) => p[2]); expect(Math.max(...z)).toBeGreaterThan(1.02); expect(Math.min(...z)).toBeGreaterThan(.12); expect(Math.min(...z)).toBeLessThan(.25)
  // kiri tokoh = +x: kain di atas bahu (z > 1,38) ada di kedua sisi pada rida, hanya di kiri pada idtiba'
  const bahu = (n: string, s: number) => m(n).some((p) => p[2] > 1.38 && p[0] * s > .09)
  expect([bahu('rida', 1), bahu('rida', -1), bahu('rida_idtiba', 1), bahu('rida_idtiba', -1)]).toEqual([true, true, true, false])
})

test('jari tangan dari Rhino: lima jari terpisah dengan celah di antara jari yang bertetangga, jari tengah paling panjang', () => {
  const root = join(import.meta.dir, '../../../../tools/rhino/out'), q = JSON.parse(readFileSync(join(root, 'jari.json'), 'utf8')) as { jari: Record<string, { baris: number; kolom: number; titik: number[][] }> }
  expect(readFileSync(join(root, 'jari.3dm')).subarray(0, 24).toString('latin1')).toContain('3D Geometry File Format')
  expect(Object.keys(q.jari)).toEqual(['telunjuk', 'tengah', 'manis', 'kelingking', 'jempol'])
  // letak ke belakang (y, meter) tepi depan dan tepi belakang jari di buku tengahnya (baris ke-3): jari berikutnya mulai setelah jari sebelumnya selesai
  const tepi = Object.values(q.jari).slice(0, 4).map((k) => { const y = k.titik.slice(3 * k.kolom, 4 * k.kolom).map((p) => p[1] / 1e5); return [Math.min(...y), Math.max(...y)] })
  // titik kendali sekitar 11 persen di luar permukaannya, jadi celah permukaan lebih lebar daripada angka ini
  for (let i = 0; i < 3; i++) expect(tepi[i + 1][0] - tepi[i][1]).toBeGreaterThan(.001)
  const ujung = Object.values(q.jari).map((k) => { expect(k.titik.length).toBe(k.baris * k.kolom); return Math.min(...k.titik.map((p) => p[2])) })
  expect(ujung.indexOf(Math.min(...ujung))).toBe(1); expect(ujung.indexOf(Math.max(...ujung))).toBe(4)
})

/** letak sendi satu orang kerumunan pada sikap `q`; rumusnya sama dengan shader di Figures.tsx, sendi diamnya dibaca dari rangka model */
const bone = (() => {
  const b = readFileSync(join(import.meta.dir, '../../../../public/assets/characters/minifig_crowd.glb')), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'))
  const objs: THREE.Object3D[] = j.nodes.map((n: { name: string; translation?: number[]; rotation?: number[]; scale?: number[] }) => { const o = new THREE.Object3D(); o.name = n.name
    if (n.translation) o.position.fromArray(n.translation); if (n.rotation) o.quaternion.fromArray(n.rotation); if (n.scale) o.scale.fromArray(n.scale); return o })
  j.nodes.forEach((n: { children?: number[] }, i: number) => n.children?.forEach((c) => objs[i].add(objs[c]))); objs.forEach((o) => { if (!o.parent) o.updateMatrixWorld(true) })
  const at = new Map(objs.map((o) => [o.name, o.getWorldPosition(new THREE.Vector3())]))
  return (n: string) => at.get(n)!
})()
function crowdJoints(q: PrayBody) {
  const { clamp, lerp, smoothstep } = THREE.MathUtils, X = new THREE.Vector3(1, 0, 0), turn = (p: THREE.Vector3, piv: THREE.Vector3, a: number) => p.clone().sub(piv).applyAxisAngle(X, a).add(piv)
  const hips = bone('hips'), sh = bone('arm_L'), el = bone('fore_L'), wr = bone('palm_L'), kn = bone('shin_L'), an = bone('foot_L'), off = new THREE.Vector3(0, prayDrop(q.leg, q.knee), prayShift(q.leg, q.knee))
  const bend = -0.25 - q.fold * 1.35 - Math.max(0, -q.arm - 0.2) * 0.3 + SUJUD_ARM.elbow * clamp((q.bend - SUJUD_ARM.from) / (PRAY_POSE.sujud.bend - SUJUD_ARM.from), 0, 1)
  const flat = 1.5708 * smoothstep(q.bend, 1.5, 1.8), palm = -flat - ((q.bend + q.arm + bend) * flat) / 1.5708, foot = lerp(-(q.leg + q.knee) / 2, FOOT_LAID.turn, smoothstep(q.knee, FOOT_LAID.from, FOOT_LAID.to))
  const trunk = (p: THREE.Vector3) => turn(p, hips, q.bend).add(off), arm = (p: THREE.Vector3) => trunk(turn(p, sh, q.arm)), fore = (p: THREE.Vector3) => arm(turn(p, el, bend))
  const leg = (p: THREE.Vector3) => turn(p, bone('leg_L'), q.leg).add(off), shin = (p: THREE.Vector3) => leg(turn(p, kn, q.knee))
  // titik tengkorak yang paling rendah, dan tingginya pada pose diam
  let low = { y: 9, rest: 0, z: 0 }, front = -9
  for (let a = 0; a < Math.PI * 2; a += 0.02) { const p = new THREE.Vector3(0, 1.582 + 0.098 * Math.sin(a), -0.004 + 0.096 * Math.cos(a)), w = trunk(turn(p, bone('head'), SUJUD_ARM.neck * smoothstep(q.bend, 1.5, 2.1))); front = Math.max(front, w.z); if (w.y < low.y) low = { y: w.y, rest: p.y, z: w.z } }
  return { shoulder: arm(sh), elbow: arm(el), wrist: fore(wr), tip: fore(turn(bone('jari_L'), wr, palm)), knee: leg(kn), toe: shin(turn(bone('toe_L'), an, foot)), heel: shin(an).z - 0.09, low, front }
}

test('satu orang satu petak karpet: pada tiap gerakan, tumit, jari tangan dan kepala berada di dalam petaknya sendiri', () => {
  const ahead = STAND_BACK + SAF_GAP / 2, behind = STAND_BACK - SAF_GAP / 2
  for (const [step, q] of Object.entries(PRAY_POSE)) {
    const p = crowdJoints(q)
    expect(Math.max(p.front, p.tip.z), step).toBeLessThan(ahead); expect(p.heel, step).toBeGreaterThan(behind)
  }
  // karpet lepas di lantai dasar Masjidil Haram lebih sempit dari petaknya: yang menyentuh lantai tetap di atasnya
  const s = crowdJoints(PRAY_POSE.sujud), edge = KARPET.w / 2
  expect(Math.max(s.low.z, s.tip.z)).toBeLessThan(STAND_BACK + edge); expect(crowdJoints(PRAY_POSE.qiyam).heel).toBeGreaterThan(STAND_BACK - edge)
})

test('sujud kerumunan: dahi, kedua telapak, lutut dan ujung kaki menyentuh lantai, telapak rata dengan jari ke depan, siku terangkat dan mengarah ke belakang', () => {
  const p = crowdJoints(PRAY_POSE.sujud), ax = p.wrist.clone().sub(p.shoulder), out = p.elbow.clone().sub(p.shoulder)
  expect(p.wrist.y).toBeGreaterThan(0.02); expect(p.wrist.y).toBeLessThan(0.05)          // tebal pergelangan di atas lantai
  expect(Math.abs(p.tip.y - p.wrist.y)).toBeLessThan(0.005); expect(p.tip.z - p.wrist.z).toBeGreaterThan(0.08)
  expect(p.elbow.y).toBeGreaterThan(0.12); expect(out.addScaledVector(ax, -out.dot(ax) / ax.lengthSq()).normalize().z).toBeLessThan(-0.9)
  expect(p.knee.y).toBeCloseTo(0.065, 2); expect(p.toe.y).toBeCloseTo(0.014, 2)
  // dahi: di atas alis (1,59 m) dan di bawah batas rambut (1,628 m)
  expect(Math.abs(p.low.y)).toBeLessThan(0.015); expect(p.low.rest).toBeGreaterThan(1.59); expect(p.low.rest).toBeLessThan(1.628)
})

test('kerumunan turun ke sujud dan bangkit darinya: kaki tidak bergeser, lutut dan telapak tangan tiba bersama, dahi paling akhir', () => {
  const Q = { ...PRAY_POSE.qiyam, step: 'qiyam' } as PrayPose
  let t = 0, seen = 0
  PRAY_CYCLE.forEach(([step, d], i) => {
    const prev = PRAY_CYCLE[(i + PRAY_CYCLE.length - 1) % PRAY_CYCLE.length][0], from = t; t += d
    if (step !== 'sujud' && prev !== 'sujud') return
    const land: Record<string, number> = {}, stand = step === 'qiyam' || prev === 'itidal'
    for (let k = 0; k <= 1.0001; k += 0.02) {
      const p = crowdJoints(prayPose({ off: 0, tempo: 1, sit: false }, from + k * PRAY_BLEND, Q)), tag = `${prev} ke ${step} ${k.toFixed(2)}`
      expect(p.low.y, tag).toBeGreaterThan(-0.01); expect(p.wrist.y, tag).toBeGreaterThan(0.01); expect(p.knee.y, tag).toBeGreaterThan(0.06)
      if (stand) { expect(Math.abs(p.toe.z - 0.118), tag).toBeLessThan(0.005); expect(p.toe.y, tag).toBeLessThan(0.03) } else expect(Math.abs(p.knee.z - 0.46), tag).toBeLessThan(0.01)
      for (const [n, y, max] of [['lutut', p.knee.y, 0.07], ['tangan', p.wrist.y, 0.04], ['dahi', p.low.y, 0.015]] as const) if (y < max) land[n] ??= k
    }
    if (prev === 'itidal') { seen++; expect(Math.abs(land.lutut - land.tangan)).toBeLessThan(0.05); expect(land.dahi - Math.max(land.lutut, land.tangan)).toBeGreaterThan(0.15) }
  })
  expect(seen).toBe(2)
})

test('karakter utama: kain lipat hanya bergerak di klip Salat, ujung kaki di klip itu dan klip berjalan, jari hanya di klip itu dan klip yang memegang sesuatu, jadi berkasnya tetap kecil', () => {
  const b = readFileSync(join(import.meta.dir, '../../../../public/assets/characters/minifig.glb')), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'))
  const uses = (a: { channels: { target: { node: number } }[] }) => new Set(a.channels.map((c) => j.nodes[c.target.node].name as string).filter((n) => /^(palm|jari|telunjuk|tengah|manis|kecil|jempol|ibu|toe|paha|lipat|kain)_/.test(n)))
  const grip: Record<string, string> = { IdleL: 'R', WalkL: 'R', Push: 'LR', PushR: 'LR', PushIdle: 'LR', CarryBag: 'L', CarryBagR: 'L', CarryBagF: 'L', CarryBagRF: 'L', PullSuitcaseF: 'R', PullSuitcaseRF: 'R', RaiseFlag: 'R', PullSuitcase: 'R', PullSuitcaseR: 'R', HoldSuitcase: 'R', Drink: 'R' }
  for (const a of j.animations) {
    const u = uses(a)
    if (a.name === 'Salat') expect(u.size).toBe(12)
    else { const walks = /^((Walk|CarryBag|PullSuitcase)R?F?|WalkL|PushR?|JogR?)$/.test(a.name); expect(u.has('toe_L') && u.has('toe_R'), a.name).toBe(walks); for (const n of u) if (!n.startsWith('toe_')) expect(grip[a.name]?.includes(n.at(-1)!) && /^(palm|jari|telunjuk|tengah|manis|kecil|jempol|ibu)_/.test(n), `${a.name} ${n}`).toBe(true); for (const t of grip[a.name] ?? '') for (const n of ['jari_', 'telunjuk_', 'tengah_', 'manis_', 'kecil_', 'jempol_', 'ibu_']) expect(u.has(n + t), `${a.name} ${n}${t}`).toBe(true) }
  }
})
