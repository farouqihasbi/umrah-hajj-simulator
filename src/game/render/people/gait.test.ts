import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as THREE from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MAX_RATE, STANCE, advance, bodyDrop, newWalk, sole, strideFor, strideLength } from './gait'

const b = readFileSync(join(import.meta.dir, '../../../../public/assets/characters/minifig.glb'))
const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, '')
const mix = new THREE.AnimationMixer(gltf.scene), at = (n: string) => gltf.scene.getObjectByName(n)!.getWorldPosition(new THREE.Vector3())
const clip = (n: string) => gltf.animations.find((a) => a.name === n)!
function pose(name: string, k: number) { mix.stopAllAction(); const c = clip(name), a = mix.clipAction(c).reset().play(); a.timeScale = 0; a.time = c.duration * (((k % 1) + 1) % 1); mix.update(0); gltf.scene.updateMatrixWorld(true) }

test('tokoh berjalan: pangkal jari kaki yang menapak diam di lantai, tidak tergelincir', () => {
  // laju (m/dtk) yang dipakai Character.tsx sebagai patokan kecepatan klip
  for (const [name, v] of [['Walk', 1.25], ['WalkR', 1.15], ['WalkL', 0.62], ['Push', 1], ['PushR', 1], ['CarryBag', 1.25], ['CarryBagR', 1.15], ['PullSuitcase', 1.25], ['PullSuitcaseR', 1.15]] as const) {
    const T = clip(name).duration
    for (const [side, off] of [['L', 0.25], ['R', 0.75]] as const) {
      const z: number[] = [], y: number[] = []
      for (let p = 0.12; p <= STANCE - 0.02; p += 0.04) { pose(name, off + p); const q = at('toe_' + side); z.push(q.z + v * T * p); y.push(q.y) }
      expect(Math.max(...z) - Math.min(...z), `${name} ${side} geser`).toBeLessThan(0.02); expect(Math.max(...y) - Math.min(...y), `${name} ${side} tinggi`).toBeLessThan(0.012)
    }
  }
})

test('klip berulang tanpa jeda: kunci pertama di detik 0', () => { for (const a of gltf.animations) expect(a.tracks[0].times[0], a.name).toBeLessThan(0.001) })

test('tokoh berjalan: tumit mendarat lebih dulu, terangkat saat menolak, dan lutut menekuk saat diayun', () => {
  for (const name of ['Walk', 'WalkR', 'Push']) {
    const pitch = (p: number) => { pose(name, 0.25 + p); return at('toe_L').y - at('foot_L').y }, rest = pitch(0.25)
    expect(pitch(0), 'ujung kaki naik').toBeGreaterThan(rest + 0.01); expect(pitch(STANCE - 0.02), 'tumit naik').toBeLessThan(rest - 0.03)
    pose(name, 0.25 + 0.78); expect(at('foot_L').y, 'kaki diayun').toBeGreaterThan(0.12)
  }
})

test('kerumunan: telapak yang menapak mundur secepat badannya maju dan tidak masuk ke lantai', () => {
  for (const k of [0.3, 0.41, 0.62, 0.78, 1]) {
    const x: number[] = []
    for (let p = 0.14; p <= 0.44; p += 0.02) { const drop = bodyDrop((p + 0.25) * Math.PI * 2, k), s = sole(p, k); x.push(s[1][0] + strideLength(k) * p); expect(s[1][1] - drop, `tinggi ${k} ${p}`).toBeLessThan(0.028) }   // langkah pendek: ujung kaki belakang masih menapak sejenak
    expect(Math.max(...x) - Math.min(...x), `geser ${k}`).toBeLessThan(0.05)
    for (let p = 0; p < 1; p += 0.02) for (const v of [...sole(p, k), ...sole(p + 0.5, k)]) expect(v[1] - bodyDrop((p + 0.25) * Math.PI * 2, k)).toBeGreaterThan(-1e-9)
  }
})

test('irama langkah mengikuti jarak: berhenti berarti berdiri, lompatan tempat bukan langkah, dan iramanya wajar', () => {
  const run = (v: number, max: number, dt = 1 / 60) => { const w = newWalk(0); let x = 0, turns = 0, last = 0; for (let i = 1; i <= 600; i++) { x += v * dt; advance(w, x, 0, i * dt, true, max); if (i > 300) turns += (w.phase - last + Math.PI * 2) % (Math.PI * 2); last = w.phase } return { w, rate: turns / (Math.PI * 2) / (300 * dt) } }
  for (const [v, max] of [[0.5, 0.62], [0.9, 0.78], [1.25, 1], [1.2, 0.62]] as const) { const { w, rate } = run(v, max); expect(w.k).toBeCloseTo(strideFor(v, max), 2); expect(rate * strideLength(w.k)).toBeCloseTo(v, 1); expect(rate).toBeLessThan(1.7); expect(rate).toBeGreaterThan(0.5) }
  expect(run(4, 1).rate).toBeLessThanOrEqual(MAX_RATE + 0.01)
  const { w } = run(1, 1); for (let i = 1; i < 120; i++) advance(w, w.x, 0, 10 + i / 60, true, 1)
  expect(w.k).toBe(0); advance(w, w.x + 20, 0, 13, true, 1); expect(w.k).toBe(0)
})
