import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as THREE from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { CHAIR_GRIP, GRASP, LUGGAGE, thumbTurn } from './grasp'

// diukur dari berkas yang benar-benar dikirim ke pemain
const b = readFileSync(join(import.meta.dir, '../../../../public/assets/characters/minifig.glb'))
const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, '')
let skin!: THREE.SkinnedMesh
gltf.scene.traverse((o) => { if (!skin && (o as THREE.SkinnedMesh).isSkinnedMesh) skin = o as THREE.SkinnedMesh })
const mix = new THREE.AnimationMixer(gltf.scene)
/** mainkan klip pada bagian `k` (0-1) dari panjangnya */
function pose(name: string, k: number) { mix.stopAllAction(); const c = gltf.animations.find((a) => a.name === name)!, a = mix.clipAction(c).reset().play(); a.timeScale = 0; a.time = c.duration * k; mix.update(0); gltf.scene.updateMatrixWorld(true) }
const turn = (n: string) => gltf.scene.getObjectByName(n)!
/** poros genggaman satu tangan: titik tengah dan arahnya; `KEPAL['batang']` di build_human.py */
function fist(s: 'L' | 'R') {
  const i = skin.skeleton.bones.findIndex((o) => o.name === 'palm_' + s), m = skin.skeleton.bones[i].matrixWorld.clone().multiply(skin.skeleton.boneInverses[i])
  return { at: new THREE.Vector3((s === 'L' ? 1 : -1) * 0.208, 0.781, 0.028).applyMatrix4(m), dir: new THREE.Vector3(0, 0, 1).transformDirection(m) }
}
const near = (f: ReturnType<typeof fist>, at: THREE.Vector3, dir: THREE.Vector3, tag: string, m = 0.012, deg = 14) => {
  expect(f.at.distanceTo(at), `letak ${tag}`).toBeLessThan(m); expect(THREE.MathUtils.radToDeg(Math.acos(Math.min(1, Math.abs(f.dir.dot(dir.clone().normalize()))))), `arah ${tag}`).toBeLessThan(deg)
}

test('mendorong kursi roda: kedua kepalan tepat di gagang dan searah gagangnya, sepanjang langkah', () => {
  const [x, y, z] = CHAIR_GRIP.at
  for (const c of ['Push', 'PushR', 'PushIdle']) for (let k = 0; k < 1; k += 0.125) { pose(c, k); for (const s of ['L', 'R'] as const) near(fist(s), new THREE.Vector3(s === 'L' ? x : -x, y, z + CHAIR_GRIP.behind), new THREE.Vector3(...CHAIR_GRIP.dir), `${c} ${s} ${k}`) }
})

test('koper: tangan kanan menggenggam gagang koper yang ditarik, berdiri dan berjalan', () => {
  const at = new THREE.Vector3(0, ...LUGGAGE.grip).applyAxisAngle(new THREE.Vector3(1, 0, 0), LUGGAGE.tilt).add(new THREE.Vector3(LUGGAGE.x, LUGGAGE.y, LUGGAGE.z))
  for (const c of ['HoldSuitcase', 'PullSuitcase', 'PullSuitcaseR']) for (let k = 0; k < 1; k += 0.125) { pose(c, k); near(fist('R'), at, new THREE.Vector3(1, 0, 0), `${c} ${k}`, 0.025, 25) }
})

test('tongkat: gagangnya di dalam kepalan, mendatar saat berdiri, dan ujungnya di lantai', () => {
  const cane = gltf.scene.getObjectByName('tongkat') as THREE.SkinnedMesh, v = new THREE.Vector3()
  for (const c of ['IdleL', 'WalkL']) for (let k = 0; k < 1; k += 0.125) {
    pose(c, k); const f = fist('R'), P = cane.geometry.getAttribute('position'); let low = Infinity, bar = Infinity
    for (let i = 0; i < P.count; i++) { cane.getVertexPosition(i, v).applyMatrix4(cane.matrixWorld); low = Math.min(low, v.y); bar = Math.min(bar, v.distanceTo(f.at)) }
    expect(bar, `gagang ${c} ${k}`).toBeLessThan(0.03); expect(Math.abs(low), `ujung ${c} ${k}`).toBeLessThan(c === 'IdleL' ? 0.03 : 0.09)
    if (c === 'IdleL') expect(Math.abs(f.dir.y)).toBeLessThan(0.1)
  }
})

test('jari menutup hanya pada klip yang memegang sesuatu, dan kerumunan memakai putaran yang sama dengan karakter utama', () => {
  const bend = (n: string) => 2 * Math.acos(Math.min(1, Math.abs(turn(n).quaternion.clone().premultiply(rest.get(n)!.clone().invert()).w))), names = ['jari_R', 'ruas_R', 'kecil_R', 'jempol_R', 'palm_R']
  mix.stopAllAction(); const rest = new Map(names.map((n) => [n, turn(n).quaternion.clone()]))
  pose('IdleL', 0.3); const want = [GRASP.jari, GRASP.ruas, GRASP.kecil, thumbTurn().angle, GRASP.palm]; names.forEach((n, i) => expect(bend(n), n).toBeCloseTo(want[i], 2))
  // jempol kanan: pada ruang model, arah santainya diputar ke arah genggaman
  const i = skin.skeleton.bones.findIndex((o) => o.name === 'jempol_R'), p = skin.skeleton.bones.findIndex((o) => o.name === 'palm_R'), M = (q: number) => skin.skeleton.bones[q].matrixWorld.clone().multiply(skin.skeleton.boneInverses[q])
  const q = new THREE.Quaternion().setFromRotationMatrix(M(p).invert().multiply(M(i))), t = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...thumbTurn().axis), thumbTurn().angle); expect(Math.abs(q.dot(t))).toBeGreaterThan(0.999)
  for (const c of ['Idle', 'Walk', 'Salat']) { pose(c, 0.5); for (const n of names.slice(1, 4)) expect(bend(n), `${c} ${n}`).toBeLessThan(0.02) }
})
