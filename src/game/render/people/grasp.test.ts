import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as THREE from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { ARM_SWING, caneStep, strideLength } from './gait'
import { CANE, CHAIR_GRIP, GRASP, LUGGAGE, THUMB, caneArm, caneTip, caneWalk } from './grasp'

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
  return { at: new THREE.Vector3((s === 'L' ? 1 : -1) * 0.2078, 0.779, 0.028).applyMatrix4(m), dir: new THREE.Vector3(0, 0, 1).transformDirection(m) }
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

/** titik-titik tongkat setelah digerakkan rangka */
const cane = gltf.scene.getObjectByName('tongkat') as THREE.SkinnedMesh
const canePoints = () => Array.from({ length: cane.geometry.getAttribute('position').count }, (_, i) => cane.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(cane.matrixWorld))
const lowest = (P: THREE.Vector3[]) => P.reduce((a, b) => (b.y < a.y ? b : a))

test('tongkat: gagangnya di dalam kepalan; saat berdiri mendatar dan ujungnya diam di lantai', () => {
  const tips: THREE.Vector3[] = []
  for (let k = 0; k < 1; k += 0.125) {
    pose('IdleL', k); const f = fist('R'), P = canePoints(); tips.push(lowest(P))
    expect(Math.min(...P.map((p) => p.distanceTo(f.at)))).toBeLessThan(0.03); expect(Math.abs(tips.at(-1)!.y), `ujung ${k}`).toBeLessThan(0.006); expect(Math.abs(f.dir.y)).toBeLessThan(0.1)
  }
  for (const t of tips) expect(t.distanceTo(tips[0])).toBeLessThan(0.02)
})

test('tongkat saat berjalan: menapak selama kaki kiri menapak, tidak masuk ke lantai, lalu diangkat beberapa senti', () => {
  let high = 0
  for (let i = 0; i < 24; i++) {
    const k = i / 24, step = caneStep(k - 0.25).up; pose('WalkL', k); const t = lowest(canePoints()); high = Math.max(high, t.y)
    expect(t.y, `tidak masuk lantai ${k}`).toBeGreaterThan(-0.01); if (!step) expect(t.y, `menapak ${k}`).toBeLessThan(0.012)
    expect(fist('R').at.y, `tinggi tangan ${k}`).toBeGreaterThan(0.65)
  }
  expect(high).toBeGreaterThan(0.03); expect(high).toBeLessThan(0.07)
})

test('tongkat di kerumunan: rumus shader menaruh ujungnya di lantai pada setiap fase langkah, tanpa sendi yang janggal', () => {
  const at = (n: string) => { const i = skin.skeleton.bones.findIndex((o) => o.name === n), p = new THREE.Vector3().setFromMatrixPosition(skin.skeleton.boneInverses[i].clone().invert()); return [p.y, p.z] as const }
  const r = { hip: at('hips'), shoulder: at('arm_R'), elbow: at('fore_R'), wrist: at('palm_R') }
  const s = caneArm(r, 0, 0); expect(s.elbow).toBeCloseTo(CANE.elbow, 1); expect(s.palm).toBeCloseTo(GRASP.palm, 1)
  for (const k of [0.1, 0.3, 0.41, 0.515]) {
    const walk = caneWalk(r, k)
    for (let i = 0; i < 50; i++) {
      const a = (i / 50) * Math.PI * 2, q = walk(a), y = caneTip(r, CANE.arm - ARM_SWING * k * Math.sin(a), q.elbow, q.palm)[0], up = caneStep(i / 50 - 0.25).up
      expect(Math.abs(y - CANE.floor - CANE.lift * Math.min(1, strideLength(k) / 0.5) * up), `${k} ${i}`).toBeLessThan(0.003)
      expect(q.elbow).toBeLessThan(0.05); expect(q.elbow).toBeGreaterThan(-1.1); expect(q.palm).toBeGreaterThan(-0.3); expect(q.palm).toBeLessThan(1)
    }
  }
})

test('jari menutup hanya pada klip yang memegang sesuatu, dan kerumunan memakai putaran yang sama dengan karakter utama', () => {
  const names = ['jari_R', 'telunjuk_R', 'tengah_R', 'manis_R', 'kecil_R', 'jempol_R', 'ibu_R', 'telunjuk_ujung_R', 'kecil_ujung_R']; mix.stopAllAction()
  const rest = new Map(names.map((n) => [n, turn(n).quaternion.clone()])), bend = (n: string) => 2 * Math.acos(Math.min(1, Math.abs(turn(n).quaternion.clone().premultiply(rest.get(n)!.clone().invert()).w)))
  pose('IdleL', 0.3); [GRASP.jari, GRASP.telunjuk, GRASP.tengah, GRASP.manis, GRASP.kecil, THUMB[0].angle, THUMB[1].angle].forEach((v, i) => expect(bend(names[i]), names[i]).toBeCloseTo(v, 2))
  // jempol kanan pada ruang model: putarannya terhadap induknya sama dengan yang dipakai shader
  const M = (n: string) => { const i = skin.skeleton.bones.findIndex((o) => o.name === n); return skin.skeleton.bones[i].matrixWorld.clone().multiply(skin.skeleton.boneInverses[i]) }
  for (const [n, up, t] of [['jempol_R', 'palm_R', THUMB[0]], ['ibu_R', 'jempol_R', THUMB[1]]] as const) {
    const q = new THREE.Quaternion().setFromRotationMatrix(M(up).invert().multiply(M(n))); expect(Math.abs(q.dot(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...t.axis), t.angle))), n).toBeGreaterThan(0.999)
  }
  for (const c of ['Idle', 'Walk', 'Salat']) { pose(c, 0.5); for (const n of names.slice(1)) expect(bend(n), `${c} ${n}`).toBeLessThan(0.02) }
})
