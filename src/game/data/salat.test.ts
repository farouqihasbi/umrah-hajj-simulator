import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as THREE from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { PRAY_CYCLE } from './haramPrayer'
import { QUBA_STEPS } from './madinahMission'
import { SAF_GAP, SLOT_GAP, STAND_BACK, matSpot } from '../config/haramPrayer'
import { QB, QUBA_CARPET, QUBA_ENTRY, QUBA_FLOOR, QUBA_PRAY, qubaFloor, qubaSitters } from '../config/madinah'
import { SALAT_LEN, SALAT_STEPS, salatStep } from './salat'

// klip `Salat` diukur dari berkas yang benar-benar dikirim ke pemain, bukan dari skrip pembuatnya
const b = readFileSync(join(import.meta.dir, '../../../public/assets/characters/minifig.glb'))
const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, '')
const clip = gltf.animations.find((a) => a.name === 'Salat')!, mix = new THREE.AnimationMixer(gltf.scene), act = mix.clipAction(clip).play()
act.timeScale = 0
let skin!: THREE.SkinnedMesh
gltf.scene.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) skin = o as THREE.SkinnedMesh })
const at = (n: string) => gltf.scene.getObjectByName(n)!.getWorldPosition(new THREE.Vector3())
/** titik tengkorak yang paling rendah: elips kepala pada pose diam yang dibawa tulang kepala */
function lowestHead() {
  const i = skin.skeleton.bones.findIndex((o) => o.name === 'head'), m = skin.skeleton.bones[i].matrixWorld.clone().multiply(skin.skeleton.boneInverses[i])
  return Math.min(...Array.from({ length: 180 }, (_, k) => new THREE.Vector3(0, 1.582 + 0.098 * Math.sin(k / 28.6), -0.004 + 0.096 * Math.cos(k / 28.6)).applyMatrix4(m).y))
}
const pose = (t: number) => { act.time = t; mix.update(0); gltf.scene.updateMatrixWorld(true) }
/** awal, tengah dan akhir tiap sikap yang ditahan */
const held = (name: string) => SALAT_STEPS.filter(([s]) => s === name).flatMap(([, a, z]) => [a, (a + z) / 2, z])

test('urutan klip Salat: dua rakaat lalu tasyahud, sama dengan jamaah kerumunan, dan lamanya sama dengan lama misinya', () => {
  expect(SALAT_STEPS.map(([s]) => s)).toEqual(PRAY_CYCLE.map(([s]) => s).filter((s) => s !== 'jeda'))
  SALAT_STEPS.forEach(([, a, z], i) => { expect(z).toBeGreaterThan(a); if (i) expect(a).toBeGreaterThan(SALAT_STEPS[i - 1][2]) })
  expect(SALAT_STEPS.at(-1)![2]).toBe(SALAT_LEN)
  expect(clip.duration).toBeGreaterThanOrEqual(SALAT_LEN); expect(clip.duration).toBeLessThan(SALAT_LEN + 0.1)
  expect(QUBA_STEPS.find((s) => s.id === 'shalat')!.waitSec).toBe(SALAT_LEN)
  expect([0, 4, 5, 9.8, SALAT_LEN, 99].map(salatStep)).toEqual(['qiyam', 'ruku', 'ruku', 'sujud', 'tasyahud', 'tasyahud'])
})

test('setiap sujud: siku mengarah ke belakang dan terangkat, telapak tangan rata di bawah bahu, dahi, lutut dan ujung kaki di lantai', () => {
  expect(held('sujud').length).toBe(12)
  for (const t of held('sujud')) {
    pose(t)
    const low = lowestHead(); expect(low, `dahi ${t}`).toBeGreaterThan(-0.005); expect(low, `dahi ${t}`).toBeLessThan(0.02)
    for (const [s, side] of [['L', 1], ['R', -1]] as const) {
      const sh = at('arm_' + s), el = at('fore_' + s), wr = at('palm_' + s), tip = at('jari_' + s), tag = `${s} ${t}`
      // tonjolan siku: dari garis bahu-pergelangan ke siku. Depan = +Z
      const ax = wr.clone().sub(sh), out = el.clone().sub(sh); out.addScaledVector(ax, -out.dot(ax) / ax.lengthSq()).normalize()
      expect(out.z, `siku ke belakang ${tag}`).toBeLessThan(-0.85); expect(out.x * side, `siku tidak melebar ${tag}`).toBeLessThan(0.4); expect(el.y, `siku terangkat ${tag}`).toBeGreaterThan(0.12)
      expect(Math.abs(wr.x - sh.x), tag).toBeLessThan(0.08); expect(Math.abs(wr.z - sh.z), tag).toBeLessThan(0.08)
      expect(wr.y, tag).toBeGreaterThan(0.015); expect(wr.y, tag).toBeLessThan(0.04); expect(Math.abs(tip.y - wr.y), tag).toBeLessThan(0.02); expect(tip.z - wr.z, tag).toBeGreaterThan(0.07)
      expect(at('shin_' + s).y, `lutut ${tag}`).toBeCloseTo(0.067, 2); expect(at('toe_' + s).y, `ujung kaki ${tag}`).toBeCloseTo(0.014, 2)
    }
  }
})

test('sikap lain: berdiri tegak, punggung mendatar saat rukuk, lutut di lantai dan tangan di paha saat duduk', () => {
  for (const t of [...held('qiyam'), ...held('itidal')]) { pose(t); expect(at('hips').y).toBeGreaterThan(0.89); expect(at('head').y).toBeGreaterThan(1.4) }
  for (const t of held('ruku')) { pose(t); expect(at('hips').y).toBeGreaterThan(0.87); expect(Math.abs(at('head').y - at('hips').y)).toBeLessThan(0.15) }
  for (const t of [...held('duduk'), ...held('tasyahud')]) { pose(t); for (const s of ['L', 'R']) { expect(at('shin_' + s).y).toBeLessThan(0.08); expect(at('palm_' + s).y).toBeGreaterThan(0.15) } expect(at('hips').y).toBeLessThan(0.25) }
})

test('selama berdiri, rukuk dan sujud pangkal jari kaki diam di tempatnya', () => {
  for (const t of ['qiyam', 'ruku', 'itidal', 'sujud'].flatMap(held)) { pose(t); for (const s of ['L', 'R']) expect(Math.abs(at('toe_' + s).z - 0.118), `${s} ${t}`).toBeLessThan(0.003) }
})

test('karpet lurus: titik berdiri di tengah lebar petak dan 45 cm di belakang tengahnya, di petak terdekat', () => {
  for (const [x, z] of [[645, 3110], [600.1, 3092.3], [688, 3130]]) {
    const [a, b] = matSpot(QUBA_CARPET.x0, QUBA_CARPET.z1, x, z), frac = (v: number) => v - Math.floor(v)
    expect(frac((a - QUBA_CARPET.x0) / SLOT_GAP)).toBeCloseTo(0.5, 6); expect(frac((QUBA_CARPET.z1 - b - STAND_BACK) / SAF_GAP)).toBeCloseTo(0.5, 6)
    expect(Math.abs(a - x)).toBeLessThanOrEqual(SLOT_GAP / 2 + 1e-9); expect(Math.abs(b - z)).toBeLessThanOrEqual(SAF_GAP / 2 + 1e-9)
  }
  expect(QUBA_PRAY[1]).toBeGreaterThan(QB.court.z1)
})

test('jamaah duduk di Quba: di karpet ruang shalat, satu petak satu orang, bebas dari tiang dan tempat shalat pemain', () => {
  const list = qubaSitters(70)
  expect(list.length).toBe(70); expect(qubaSitters(70)).toEqual(list)
  list.forEach(([x, z], i) => {
    expect(z).toBeGreaterThan(QB.court.z1); expect(z).toBeLessThan(QUBA_CARPET.z1 - 1)
    for (let cx = QB.x0 + 10; cx < QB.x1; cx += 10) for (let cz = QB.z0 + 10; cz < QB.z1; cz += 10) expect(Math.hypot(x - cx, z - cz)).toBeGreaterThan(1.5)
    expect(Math.hypot(x - QUBA_PRAY[0], z - QUBA_PRAY[1])).toBeGreaterThan(2)
    for (const [a, b] of list.slice(i + 1)) expect(Math.hypot(a - x, b - z)).toBeGreaterThan(1)
  })
})

test('di Quba orang digambar di atas lantainya: karpet ruang shalat, halaman dalam, alun-alun; di luar itu tanah kota', () => {
  expect(qubaFloor(...QUBA_PRAY)).toBe(QUBA_FLOOR.hall)
  expect(QUBA_ENTRY.map(([x, z]) => qubaFloor(x, z))).toEqual([QUBA_FLOOR.plaza, QUBA_FLOOR.plaza, QUBA_FLOOR.hall, QUBA_FLOOR.court])
  expect(qubaFloor(0, 0)).toBe(0)
})
