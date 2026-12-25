import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DEFAULT_AVATAR, HIJAB_STYLES, MUTAWWIF_LOOK, TOURLEADER_LOOK, makeLook, playerLook, type Look } from './look'
import { CROWD_LOD, crowdLod } from './crowdLod'
import { partsFor } from './parts'
import { PRAY_POSE, SUJUD_ARM, prayDrop } from '../../data/haramPrayer'
import * as THREE from 'three'
import { floatCopy } from './attr'
import { FOLD_NODES, dressMaterial } from './fabric'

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
const LOD = [0, 1, 2].map(lod)
/** segitiga satu orang: badan + bagian yang tampil menurut busananya (sama dengan pemilihan di Figures.tsx dan Character.tsx) */
const perPerson = (tris: Record<string, number>, L: Look) => { const show = partsFor(L, false, false); return Object.entries(tris).reduce((s, [part, t]) => s + (part === 'body' || show[part] ? t : 0), 0) }
const LOOKS = Array.from({ length: 400 }, (_, i) => (['haram', 'city', 'staff'] as const).map((c) => makeLook(i * 13 + 5, c))).flat()

test('model kerumunan memakai tulang yang sama dengan model pemain, tanpa klip animasi', () => {
  expect(crowd.joints).toEqual(full.joints)
  expect(crowd.anims).toBe(0)
})

test('setiap bagian busana ada di ketiga tingkat detail; tas dan kartu boleh hilang di tingkat jauh, sandal tidak dipakai kerumunan', () => {
  for (const L of LOOKS) for (const [part, on] of Object.entries(partsFor(L, false, false))) {
    if (!on || full.tris[part] === undefined || ['sandal', 'flag'].includes(part)) continue
    expect(LOD[0][part], part).toBeGreaterThan(0); expect(LOD[1][part], part).toBeGreaterThan(0)
    if (!['bag', 'bag_f', 'bag_i', 'idcard', 'idcard_f'].includes(part)) expect(LOD[2][part], part).toBeGreaterThan(0)
  }
  for (const m of crowd.mats) expect(full.mats).toContain(m)
})

test('anggaran segitiga: tokoh paling banyak 5.000 termasuk tas dan ransel; kerumunan 3.300 / 1.800 / 450', () => {
  for (const L of LOOKS) {
    expect(perPerson(full.tris, L)).toBeLessThanOrEqual(5000)
    ;[3300, 1800, 450].forEach((max, l) => expect(perPerson(LOD[l], L)).toBeLessThanOrEqual(max))
  }
  for (const female of [false, true]) for (const ihram of [false, true]) for (const hijabStyle of HIJAB_STYLES.map(([h]) => h)) expect(perPerson(full.tris, playerLook(female, ihram, 'krem', 1, { ...DEFAULT_AVATAR, backpack: true, handbag: false, hijabStyle }))).toBeLessThanOrEqual(5000)
  expect(perPerson(full.tris, TOURLEADER_LOOK) + full.tris.flag).toBeLessThanOrEqual(5200)
  expect([0, 1, 2].map((l) => chair.tris[`kursi_roda_lod${l}`] <= [2500, 1200, 400][l])).toEqual([true, true, true])
})

test('tingkat detail kerumunan menurut jarak, dengan kelonggaran di batasnya supaya tidak berganti bolak-balik', () => {
  expect([2, 15, 80].map((d) => crowdLod(d, -1))).toEqual([0, 1, 2])
  expect(crowdLod(CROWD_LOD[0] + 0.5, 0)).toBe(0); expect(crowdLod(CROWD_LOD[0] + 0.5, 1)).toBe(1)
  expect(crowdLod(CROWD_LOD[1] + 1, 1)).toBe(1); expect(crowdLod(CROWD_LOD[1] + 1, 2)).toBe(2)
  expect(crowdLod(7, -1, 0.6)).toBe(1)
})

test('lanjut usia: membungkuk, sebagian bertongkat; petugas, mutawwif dan jamaah lain tidak; tongkat hanya tampil pada yang memilikinya', () => {
  const old = LOOKS.filter((L) => L.elder)
  expect(old.length).toBeGreaterThan(50); expect(old.every((L) => L.age === 2 && L.outfit !== 'staff')).toBe(true)
  expect(old.some((L) => L.cane)).toBe(true); expect(old.some((L) => !L.cane)).toBe(true)
  for (const L of LOOKS) { if (L.cane) expect(L.elder).toBe(true); expect(partsFor(L, false, false).tongkat).toBe(!!L.cane) }
  expect(MUTAWWIF_LOOK.elder).toBeUndefined()
  for (const c of ['IdleL', 'WalkL', 'Push', 'PushR', 'PushIdle', 'Idle', 'WalkR', 'JogR', 'Qiyam', 'Ruku', 'Sujud', 'Julus']) expect(full.clips).toContain(c)
})

test('ketiga berkas dikompres meshopt dan kecil', () => {
  const dir = join(import.meta.dir, '../../../../public/assets/characters')
  for (const [name, kb] of [['minifig.glb', 700], ['minifig_crowd.glb', 400], ['kursi_roda.glb', 120]] as const) {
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
    expect([w.readUInt16LE(26) & 0x3fff, w.readUInt16LE(28) & 0x3fff]).toEqual([1024, 1024])
    for (const p of j.meshes[j.nodes.find((x: { name: string }) => x.name === n).mesh].primitives) expect(p.attributes.TEXCOORD_0).toBeDefined()
  }
  expect(total).toBeLessThan(400 * 1024)
})

test('kain polos dan kain berlipat tidak berbagi shader', () => {
  const key = (node: string) => dressMaterial(new THREE.MeshStandardMaterial(), 'cloth', node).customProgramCacheKey()
  expect(key('robe_f')).not.toBe(key('shirt')); expect(key('robe_f')).not.toBe(key('robe_m')); expect(key('izar')).toBe(key('rida'))
})

test('hijab yang menutup dada: tali kartu di balik kain, kartunya tidak tampak pada hijab panjang', () => {
  const on = (hijabStyle: Look['hijabStyle']) => { const p = partsFor({ ...playerLook(true, 'HOTEL'), idCard: true, hijabStyle }, false, false); return [p.idcard, p.idcard_f] }
  expect(on('travel')).toEqual([true, false]); expect(on('sedang')).toEqual([false, true]); expect(on('panjang')).toEqual([false, false])
})

test('tinggi kancing di shader sama dengan yang dibuat skrip Blender', () => {
  const read = (f: string) => /BUTTONS = \[([^\]]+)\]/.exec(readFileSync(join(import.meta.dir, f), 'utf8'))![1]
  expect(read('fabric.ts')).toBe(read('../../../../tools/blender/build_human.py'))
})

test('sujud kerumunan: dahi dan kedua telapak menyentuh lantai, telapak rata dengan jari ke depan, siku terangkat', () => {
  // letak sendi pada pose diam, dibaca dari rangka model
  const b = readFileSync(join(import.meta.dir, '../../../../public/assets/characters/minifig_crowd.glb')), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'))
  const objs: THREE.Object3D[] = j.nodes.map((n: { name: string; translation?: number[]; rotation?: number[]; scale?: number[] }) => { const o = new THREE.Object3D(); o.name = n.name
    if (n.translation) o.position.fromArray(n.translation); if (n.rotation) o.quaternion.fromArray(n.rotation); if (n.scale) o.scale.fromArray(n.scale); return o })
  j.nodes.forEach((n: { children?: number[] }, i: number) => n.children?.forEach((c) => objs[i].add(objs[c]))); objs.forEach((o) => { if (!o.parent) o.updateMatrixWorld(true) })
  const at = (n: string) => objs.find((o) => o.name === n)!.getWorldPosition(new THREE.Vector3()), X = new THREE.Vector3(1, 0, 0)
  const q = PRAY_POSE.sujud, y = prayDrop(q.leg, q.knee), turn = (p: THREE.Vector3, piv: THREE.Vector3, a: number) => p.clone().sub(piv).applyAxisAngle(X, a).add(piv)
  const hip = at('hips'), sh = at('arm_L'), el = at('fore_L'), wr = at('palm_L'), bend = -0.25 - Math.max(0, -q.arm - 0.2) * 0.3 + SUJUD_ARM.elbow   // sama dengan shader di Figures.tsx
  const arm = (p: THREE.Vector3) => turn(turn(p, sh, q.arm), hip, q.bend), fore = (p: THREE.Vector3) => arm(turn(p, el, bend))
  expect(fore(wr).y + y).toBeGreaterThan(0.02); expect(fore(wr).y + y).toBeLessThan(0.05)          // tebal pergelangan di atas lantai
  expect(arm(el).y + y).toBeGreaterThan(0.12)
  expect(q.bend + q.arm + bend + SUJUD_ARM.palm).toBeCloseTo(-Math.PI / 2, 2)                       // jari mendatar ke depan
  // dahi: titik tengkorak yang paling rendah berada di atas alis (1,59 m) dan di bawah batas rambut (1,628 m)
  let low = { y: 9, rest: 0 }
  for (let a = 0; a < Math.PI * 2; a += 0.01) { const p = new THREE.Vector3(0, 1.582 + 0.098 * Math.sin(a), -0.004 + 0.096 * Math.cos(a)), w = turn(turn(p, at('head'), SUJUD_ARM.neck), hip, q.bend); if (w.y + y < low.y) low = { y: w.y + y, rest: p.y } }
  expect(Math.abs(low.y)).toBeLessThan(0.015); expect(low.rest).toBeGreaterThan(1.59); expect(low.rest).toBeLessThan(1.628)
})

test('karakter utama: hanya klip Sujud yang menekuk pergelangan dan meluruskan jari, jadi berkasnya tetap kecil', () => {
  const b = readFileSync(join(import.meta.dir, '../../../../public/assets/characters/minifig.glb')), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'))
  const uses = (a: { channels: { target: { node: number } }[] }) => new Set(a.channels.map((c) => j.nodes[c.target.node].name as string).filter((n) => /^(palm|jari)_/.test(n)))
  for (const a of j.animations) expect([a.name, uses(a).size]).toEqual([a.name, a.name === 'Sujud' ? 4 : 0])
})
