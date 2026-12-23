'use client'
import { Component, Suspense, forwardRef, useImperativeHandle, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { useGLTF } from '@react-three/drei'
import { floatCopy } from './attr'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { makeLook, type Ctx, type Look } from './look'
import type { PrayBody } from '../../data/haramPrayer'
import { CROWD_URL, partsFor, tintFor } from './parts'

export interface FiguresHandle {
  /** letakkan orang ke-i; ry = arah hadap, phase = fase langkah */
  set: (i: number, x: number, y: number, z: number, ry: number, phase: number) => void
  /** sikap badan orang ke-i (gerakan shalat, data/haramPrayer.ts). Bawaan = berdiri */
  pose: (i: number, p: PrayBody) => void
  commit: () => void
}
const FRONT = 1.2
/** `looks[i]` mengganti tampilan acak orang ke-i (petugas, pemimpin rombongan, lanjut usia) */
type FigProps = { count: number; ctx?: Ctx; shadows?: boolean; seed?: number; looks?: (Look | undefined)[] }

/**
 * CADANGAN bila model karakter gagal dimuat. Kerumunan jamaah bergaya mainan balok dengan instancing: lima draw call (badan, kepala, rambut pria, hijab wanita, lengan) berapa pun jumlah orangnya.
 * Tiap orang punya jenis kelamin, warna kulit, busana, tinggi dan lebar badan sendiri (people/look.ts).
 */
const SimpleFigures = forwardRef<FiguresHandle, FigProps>(function SimpleFigures({ count, ctx = 'city', shadows = false, seed = 0, looks }, ref) {
  const body = useRef<THREE.InstancedMesh>(null), head = useRef<THREE.InstancedMesh>(null), hair = useRef<THREE.InstancedMesh>(null), hijab = useRef<THREE.InstancedMesh>(null), arms = useRef<THREE.InstancedMesh>(null)
  const people = useMemo(() => {
    let m = 0, f = 0
    return Array.from({ length: count }, (_, i) => { const l = looks?.[i] ?? makeLook(seed * 1000 + i * 13 + 5, ctx); return { l, k: l.female ? f++ : m++, sx: (0.94 + (l.w - 1) * 0.55) * l.h } })
  }, [count, ctx, seed, looks])
  const nF = people.filter((p) => p.l.female).length, nM = count - nF
  const geo = useMemo(() => {
    // siluet berjubah dari kaki sampai bahu
    // siluet mainan balok: kaki/kain berbentuk balok, badan trapesium, kepala bulat, lengan tabung
    const lower = new THREE.BoxGeometry(0.52, 0.64, 0.3); lower.translate(0, 0.32, 0)
    const torso = new THREE.CylinderGeometry(0.283, 0.354, 0.48, 4, 1); torso.rotateY(Math.PI / 4); torso.scale(1, 1, 0.52); torso.translate(0, 0.9, 0)
    const b = mergeGeometries([lower.toNonIndexed(), torso.toNonIndexed()])!
    const h = new THREE.SphereGeometry(0.186, 14, 10); h.translate(0, 1.343, 0)
    // rambut cetak: tudung setengah bola yang membungkus bagian atas kepala bulat
    const hr = new THREE.SphereGeometry(0.198, 14, 7, 0, Math.PI * 2, 0, Math.PI * 0.42); hr.translate(0, 1.343, 0.004)
    const c1 = new THREE.SphereGeometry(0.215, 14, 10, Math.PI / 2 + FRONT / 2, Math.PI * 2 - FRONT, 0, Math.PI * 0.86)
    const c2 = new THREE.SphereGeometry(0.215, 8, 5, Math.PI / 2 - FRONT / 2, FRONT, 0, Math.PI * 0.3)
    for (const c of [c1, c2]) { c.scale(1, 1.04, 1); c.translate(0, 1.355, -0.01) }
    const drape = new THREE.CylinderGeometry(0.2, 0.285, 0.36, 14, 1, true); drape.scale(1, 1, 0.72); drape.translate(0, 1.09, 0)
    const hj = mergeGeometries([c1, c2, drape])!
    const a = new THREE.CapsuleGeometry(0.068, 0.3, 3, 8); a.translate(0, -0.2, 0)
    return { b, h, hr, hj, a }
  }, [])
  const T = useMemo(() => ({ base: new THREE.Matrix4(), m: new THREE.Matrix4(), loc: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3() }), [])

  useLayoutEffect(() => {
    const c = new THREE.Color()
    people.forEach((p, i) => {
      body.current?.setColorAt(i, c.set(p.l.cloth)); head.current?.setColorAt(i, c.set(p.l.skin))
      arms.current?.setColorAt(i * 2, c.set(p.l.cloth)); arms.current?.setColorAt(i * 2 + 1, c.set(p.l.cloth))
      if (p.l.female) hijab.current?.setColorAt(p.k, c.set(p.l.hijab)); else hair.current?.setColorAt(p.k, c.set(p.l.hair))
    })
    for (const r of [body, head, hair, hijab, arms]) if (r.current?.instanceColor) r.current.instanceColor.needsUpdate = true
  }, [people])

  useImperativeHandle(ref, () => ({
    set(i, x, y, z, ry, phase) {
      const p = people[i]
      if (!p) return
      T.e.set(0, ry, 0); T.q.setFromEuler(T.e); T.p.set(x, y, z); T.s.set(p.sx, p.l.h, p.sx)
      T.base.compose(T.p, T.q, T.s)
      body.current?.setMatrixAt(i, T.base); head.current?.setMatrixAt(i, T.base)
      ;(p.l.female ? hijab : hair).current?.setMatrixAt(p.k, T.base)
      const sw = Math.sin(phase) * 0.45
      for (const side of [-1, 1]) {
        T.e.set(side * sw, 0, side * 0.14); T.q.setFromEuler(T.e); T.p.set(side * 0.285, 1.07, 0); T.s.set(1, 1, 1)
        T.loc.compose(T.p, T.q, T.s); T.m.multiplyMatrices(T.base, T.loc)
        arms.current?.setMatrixAt(i * 2 + (side > 0 ? 1 : 0), T.m)
      }
    },
    pose() { /* bentuk cadangan tidak punya sendi: tetap berdiri */ },
    commit() { for (const r of [body, head, hair, hijab, arms]) if (r.current) r.current.instanceMatrix.needsUpdate = true },
  }), [people, T])

  const mat = <meshStandardMaterial roughness={0.75} userData={{ noBrick: true }} />
  return (
    <>
      <instancedMesh ref={body} args={[geo.b, undefined, count]} castShadow={shadows} frustumCulled={false}>{mat}</instancedMesh>
      <instancedMesh ref={head} args={[geo.h, undefined, count]} frustumCulled={false}><meshStandardMaterial roughness={0.4} userData={{ noBrick: true }} /></instancedMesh>
      {nM > 0 && <instancedMesh key={`m${nM}`} ref={hair} args={[geo.hr, undefined, nM]} frustumCulled={false}>{mat}</instancedMesh>}
      {nF > 0 && <instancedMesh key={`f${nF}`} ref={hijab} args={[geo.hj, undefined, nF]} frustumCulled={false}><meshStandardMaterial roughness={0.5} side={THREE.DoubleSide} userData={{ noBrick: true }} /></instancedMesh>}
      <instancedMesh ref={arms} args={[geo.a, undefined, count * 2]} frustumCulled={false}>{mat}</instancedMesh>
    </>
  )
})

// ---------- kerumunan dari model karakter utama ----------
/** satu kelompok gambar: semua orang yang memakai bagian model yang sama (mis. rambut ikal, kain izar) */
interface Bucket { part: string; mat: string; geo: THREE.BufferGeometry; color: THREE.Color; side: THREE.Side }
const PART_NAMES = Object.keys(partsFor({ female: false, outfit: 'ihram' } as Look, false, false))
/** bagian yang tidak dipakai kerumunan: bendera dan logo hanya milik pemandu */
// sandal (864 segitiga per orang) juga dilewati di kerumunan: dari jarak kerumunan hampir tidak terlihat, kaki tetap digambar
const SKIP = ['flag', 'flag_logo', 'vest_logo', 'sandal']
let _buckets: Bucket[] | null = null
/** pecah model karakter (pose diam) menjadi kelompok per bagian dan bahan; dihitung sekali untuk semua kerumunan */
function bucketsOf(scene: THREE.Object3D): Bucket[] {
  if (_buckets) return _buckets
  scene.updateMatrixWorld(true)
  const byKey = new Map<string, { part: string; mat: string; list: THREE.BufferGeometry[]; color: THREE.Color; side: THREE.Side }>()
  scene.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    let part = 'base'
    for (let p: THREE.Object3D | null = m; p; p = p.parent) if (PART_NAMES.includes(p.name)) { part = p.name; break }
    if (SKIP.includes(part)) return
    const src = m.material as THREE.MeshStandardMaterial
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', floatCopy(m.geometry.getAttribute('position')))
    g.setAttribute('normal', floatCopy(m.geometry.getAttribute('normal')))
    // bobot tulang ikut dibawa supaya kaki dan lengan bisa diayun di shader (indeks tulang disalin sebagai bilangan pecahan)
    const si = m.geometry.getAttribute('skinIndex'), sw = m.geometry.getAttribute('skinWeight')
    g.setAttribute('skinIndex', floatCopy(si))
    g.setAttribute('skinWeight', floatCopy(sw))
    // bayangan lipatan kain yang disimpan di model sebagai warna titik
    const co = m.geometry.getAttribute('color'), shade = new Float32Array((co?.count ?? g.getAttribute('position').count) * 3).fill(1)
    if (co) for (let i = 0; i < co.count; i++) shade.fill(co.getX(i), i * 3, i * 3 + 3)
    g.setAttribute('color', new THREE.BufferAttribute(shade, 3))
    if (m.geometry.index) g.setIndex(m.geometry.index.clone())
    g.applyMatrix4(m.matrixWorld)
    const key = `${part}|${src.name}`
    const e = byKey.get(key) ?? { part, mat: src.name, list: [], color: src.color.clone(), side: src.side }
    e.list.push(g.index ? g.toNonIndexed() : g); byKey.set(key, e)
  })
  return (_buckets = [...byKey.values()].map((e) => ({ part: e.part, mat: e.mat, geo: e.list.length > 1 ? mergeGeometries(e.list)! : e.list[0], color: e.color, side: e.side })))
}

/** sendi yang diayun di shader, urut dengan `uPiv`/`uIdx`: paha, betis, telapak, lengan atas, lengan bawah; kiri lalu kanan */
const JOINTS = ['leg_L', 'leg_R', 'shin_L', 'shin_R', 'foot_L', 'foot_R', 'arm_L', 'arm_R', 'fore_L', 'fore_R']
/** ayunan kaki maksimum (radian); sama dengan klip jalan berkain panjang karakter utama */
const STRIDE = 0.33
interface Rig { piv: THREE.Vector3[]; idx: number[]; /** sendi pinggul, nomor tulang kain bawah dan tulang pinggul */ hip: THREE.Vector3; skirt: number; hips: number }
let _rig: Rig | null = null
/** letak sendi serta nomor tulangnya, dibaca dari rangka model */
function rigOf(scene: THREE.Object3D): Rig {
  if (_rig) return _rig
  scene.updateMatrixWorld(true)
  let bones: THREE.Bone[] = []
  scene.traverse((o) => { const sk = (o as THREE.SkinnedMesh).skeleton; if (sk && !bones.length) bones = sk.bones })
  const at = (n: string) => scene.getObjectByName(n)?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3(), no = (n: string) => bones.findIndex((b) => b.name === n)
  return (_rig = { piv: JOINTS.map(at), idx: JOINTS.map(no), hip: at('hips'), skirt: no('skirt'), hips: no('hips') })
}
/**
 * bahan kerumunan: kaki (paha, lutut, telapak) dan lengan (bahu, siku) diayun di shader memakai bobot tulang model, sama seperti rangka
 * karakter utama. `aSwing` = (sinus, cosinus fase langkah, tangan bersedekap); lutut menekuk hanya pada kaki yang sedang melangkah ke depan.
 * `aPose` = (badan membungkuk, paha, lengan, lutut) untuk gerakan shalat. Normal ikut diputar supaya pencahayaannya benar.
 */
function swingMaterial(side: THREE.Side, rig: Rig, mat: string) {
  const m = new THREE.MeshStandardMaterial({ roughness: mat === 'skin' || mat === 'torso' ? 0.55 : 0.85, side, vertexColors: true })
  m.userData.noBrick = true
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uPiv = { value: rig.piv }; sh.uniforms.uIdx = { value: rig.idx }
    sh.uniforms.uHip = { value: rig.hip }; sh.uniforms.uSkirt = { value: rig.skirt }; sh.uniforms.uHips = { value: rig.hips }
    sh.vertexShader = `attribute vec4 skinIndex;\nattribute vec4 skinWeight;\nattribute vec3 aSwing;\nattribute vec4 aPose;\nuniform vec3 uPiv[10];\nuniform float uIdx[10];\nuniform vec3 uHip;\nuniform float uSkirt;\nuniform float uHips;
vec3 rotX(vec3 q, float g) { float c = cos(g), s = sin(g); return vec3(q.x, q.y * c - q.z * s, q.y * s + q.z * c); }
vec3 rotY(vec3 q, float g) { float c = cos(g), s = sin(g); return vec3(q.x * c + q.z * s, q.y, q.z * c - q.x * s); }
// w = 1: titik (berputar terhadap sendi); w = 0: arah (normal)
vec3 swingBone(vec3 p, float idx, float w) {
  if (abs(idx - uHips) < 0.5) return p;
  for (int i = 0; i < 10; i++) {
    if (abs(idx - uIdx[i]) > 0.5) continue;
    int s = i - (i / 2) * 2;                 // 0 kiri, 1 kanan
    float sg = s == 0 ? 1. : -1.;
    if (i < 6) {
      float th = -sg * aSwing.x * ${STRIDE.toFixed(2)} + aPose.y;
      float kn = aPose.w + .72 * pow(max(0., sg * (aSwing.y * .94 - aSwing.x * .34)), 1.5);
      if (i >= 4) { vec3 a = uPiv[4 + s] * w; p = a + rotX(p - a, aPose.w > .5 ? min(1.15, aPose.w - 1.6) : -(th + kn) * .5); }
      if (i >= 2) { vec3 k = uPiv[2 + s] * w; p = k + rotX(p - k, kn); }
      vec3 l = uPiv[s] * w; return l + rotX(p - l, th);
    }
    float am = sg * aSwing.x * .34 + aPose.z, f = aSwing.z;
    if (i >= 8) { vec3 e = uPiv[8 + s] * w; p = e + rotY(rotX(p - e, -.25 - f * 1.35 - max(0., -am - .2) * .3), -sg * f * 1.1); }
    vec3 a = uPiv[6 + s] * w; p = a + rotX(p - a, am);
    return uHip * w + rotX(p - uHip * w, aPose.x);
  }
  if (abs(idx - uSkirt) < 0.5) return uHip * w + rotX(p - uHip * w, aPose.y);
  return uHip * w + rotX(p - uHip * w, aPose.x);
}
vec3 swingAll(vec3 p, float w) {
  vec3 o = vec3(0.); float n = 0.;
  for (int k = 0; k < 4; k++) if (skinWeight[k] > .01) { o += swingBone(p, skinIndex[k], w) * skinWeight[k]; n += skinWeight[k]; }
  return n > 0. ? o / n : p;
}
` + sh.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
  objectNormal = normalize(swingAll(objectNormal, 0.0));`).replace('#include <begin_vertex>', `#include <begin_vertex>
  transformed = swingAll(transformed, 1.0);`)
  }
  m.customProgramCacheKey = () => 'crowd-pose'
  return m
}

/**
 * Kerumunan yang memakai versi ringan model karakter utama (minifig_crowd.glb, sekitar 1,5 ribu segitiga per orang; model pemain sekitar 20 ribu)
 * dalam pose diam: rambut, hijab, kain ihram, gamis, dan badan yang sama bentuknya dengan pemain, digambar dengan instancing per bagian. Tiap orang tetap punya jenis kelamin, warna kulit, model rambut atau hijab, busana, tinggi dan lebar sendiri.
 * Tiap orang melangkah dengan kaki dan lengannya sendiri: ayunan dihitung di shader dari fase langkah orang itu.
 */
const GlbFigures = forwardRef<FiguresHandle, FigProps>(function GlbFigures({ count, ctx = 'city', shadows = false, seed = 0, looks }, ref) {
  const gltf = useGLTF(CROWD_URL)
  const buckets = useMemo(() => bucketsOf(gltf.scene), [gltf.scene])
  const plan = useMemo(() => {
    const members: number[][] = buckets.map(() => [])
    const people = Array.from({ length: count }, (_, i) => {
      const l = looks?.[i] ?? makeLook(seed * 1000 + i * 13 + 5, ctx), show = partsFor(l, false, false), tint = tintFor(l)
      const slots: [number, number][] = []
      buckets.forEach((b, k) => { if (b.part === 'base' || show[b.part]) { slots.push([k, members[k].length]); members[k].push(i) } })
      return { l, tint, slots, stride: show.robe_f ? 0.62 : show.robe_m || show.izar ? 0.8 : 1, sy: l.h, sx: l.h * (0.97 + (l.w - 1) * 0.3) }
    })
    return { people, members }
  }, [buckets, count, ctx, seed, looks])
  const meshes = useRef<(THREE.InstancedMesh | null)[]>([]), posed = useRef(false)
  // tiap kelompok punya geometri sendiri (berbagi data titik) dengan atribut ayunan per orang, dan bahan yang mengayun kaki serta lengan
  const draw = useMemo(() => {
    const rig = rigOf(gltf.scene)
    return buckets.map((b, k) => {
      const n = plan.members[k].length
      if (!n) return null
      const g = new THREE.BufferGeometry()
      for (const name of ['position', 'normal', 'skinIndex', 'skinWeight', 'color']) g.setAttribute(name, b.geo.getAttribute(name))
      const swing = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); swing.setUsage(THREE.DynamicDrawUsage)
      g.setAttribute('aSwing', swing)
      const pose = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); pose.setUsage(THREE.DynamicDrawUsage)
      g.setAttribute('aPose', pose)
      return { g, swing, pose, mat: swingMaterial(b.side, rig, b.mat) }
    })
  }, [buckets, plan, gltf.scene])
  const T = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(0, 0, 0, 'YXZ'), p: new THREE.Vector3(), s: new THREE.Vector3() }), [])

  useLayoutEffect(() => {
    const c = new THREE.Color()
    plan.people.forEach((p) => { for (const [k, slot] of p.slots) { const t = p.tint[buckets[k].mat]; meshes.current[k]?.setColorAt(slot, t ? c.set(t) : c.copy(buckets[k].color)) } })
    for (const m of meshes.current) if (m?.instanceColor) m.instanceColor.needsUpdate = true
  }, [plan, buckets])

  useImperativeHandle(ref, () => ({
    set(i, x, y, z, ry, phase) {
      const p = plan.people[i]
      if (!p) return
      T.e.set(0, ry, 0); T.q.setFromEuler(T.e); T.s.set(p.sx, p.sy, p.sx)
      // saat kaki terentang badan turun sedikit supaya telapak tetap di lantai (pemanggil menambah ayunan naik 3 cm)
      const sn = phase ? Math.sin(phase) * p.stride : 0, cs = phase ? Math.cos(phase) : 0
      T.p.set(x, y - Math.abs(sn) * 0.073 * p.sy, z)
      T.m.compose(T.p, T.q, T.s)
      // langkah: kaki dan lengan berayun mengikuti fase langkah orang ini; langkah pemakai jubah dan izar lebih pendek supaya kain tidak tertarik meruncing
      for (const [k, slot] of p.slots) { meshes.current[k]?.setMatrixAt(slot, T.m); const d = draw[k]; if (d) { d.swing.array[slot * 3] = sn; d.swing.array[slot * 3 + 1] = cs } }
    },
    pose(i, q) {
      const p = plan.people[i]
      if (!p) return
      for (const [k, slot] of p.slots) { const d = draw[k]; if (d) { d.pose.array.set([q.bend, q.leg, q.arm, q.knee], slot * 4); d.swing.array[slot * 3 + 2] = q.fold } }
      posed.current = true
    },
    commit() {
      for (const m of meshes.current) if (m) m.instanceMatrix.needsUpdate = true
      for (const d of draw) if (d) { d.swing.needsUpdate = true; if (posed.current) d.pose.needsUpdate = true }
      posed.current = false
    },
  }), [plan, T, draw])

  return (
    <>
      {buckets.map((b, k) => { const d = draw[k]; return d && (
        <instancedMesh key={`${b.part}|${b.mat}|${plan.members[k].length}`} ref={(el) => { meshes.current[k] = el }} args={[d.g, d.mat, plan.members[k].length]} castShadow={shadows} frustumCulled={false} />
      ) })}
    </>
  )
})

class FigFallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}
/** kerumunan jamaah: memakai model karakter utama; bila model gagal dimuat, memakai bentuk balok sederhana */
export const Figures = forwardRef<FiguresHandle, FigProps>(function Figures(props, ref) {
  return (
    <FigFallback fallback={<SimpleFigures ref={ref} {...props} />}>
      <Suspense fallback={null}><GlbFigures ref={ref} {...props} /></Suspense>
    </FigFallback>
  )
})
