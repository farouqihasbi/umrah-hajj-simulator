'use client'
import { GRASP, THUMB, caneArm, caneWalk } from './grasp'
import { ARM_SWING, GAIT_GLSL, advance, bodyDrop, newWalk } from './gait'
import { Component, Suspense, forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { useGame } from '../../state/store'
import { CROWD_LOD_FACTOR, crowdLod, crowdSeen } from './crowdLod'
import { floatCopy } from './attr'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { makeLook, type Ctx, type Look } from './look'
import { FOLD_ARM, FOOT_LAID, PRAY_POSE, SUJUD_ARM, prayDrop, prayShift, type PrayBody } from '../../data/haramPrayer'
import { UNDER_HIJAB, sink } from './fabric'
import { drapeOf, swayGlsl, type Drape } from './sway'
import { CROWD_URL, hijabHem, partsFor, tintFor } from './parts'

export interface FiguresHandle {
  /** letakkan orang ke-i; ry = arah hadap; phase bukan 0 = sedang berjalan (nilainya hanya fase awal: langkahnya dihitung dari perpindahannya, gait.ts); jog = 1 bila berlari kecil (langkah lebih lebar, siku menekuk) */
  set: (i: number, x: number, y: number, z: number, ry: number, phase: number, jog?: number) => void
  /** sikap badan orang ke-i (gerakan shalat, data/haramPrayer.ts), dipanggil sesudah `set`: badannya ikut turun dan maju menurut lipatan kakinya. Bawaan = berdiri */
  pose: (i: number, p: PrayBody) => void
  commit: () => void
}
const FRONT = 1.2
/** `looks[i]` mengganti tampilan acak orang ke-i (petugas, pemimpin rombongan, lanjut usia) */
type FigProps = { count: number; ctx?: Ctx; shadows?: boolean; seed?: number; looks?: (Look | undefined)[]; /** yang sangat jauh tidak digambar (crowdLod.ts `crowdSeen`): untuk kawasan yang berdinding, bukan lapangan terbuka */ batas?: boolean }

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
/** satu kelompok gambar: semua orang yang memakai bagian model yang sama (mis. rambut ikal, kain izar) pada satu tingkat detail */
interface Bucket { part: string; /** bahan yang diwarnai per orang; kosong = warna tetap sudah tercetak di titiknya */ mat: string; geo: THREE.BufferGeometry; side: THREE.Side }
/** bagian yang tidak dipakai kerumunan: bendera dan logo hanya milik pemandu; sandal hampir tidak terlihat dari jarak kerumunan */
const SKIP = ['flag', 'flag_logo', 'vest_logo', 'sandal']
/** warna badan dipilih di shader dari nomor ini: kulit, badan dan lengan, pinggul, tungkai, telapak kaki, lengan bawah */
const BODY_SLOT: Record<string, number> = { skin: 0, torso: 1, armU_L: 1, armU_R: 1, armLo: 5, hip: 2, leg: 3, foot: 4 }
const LEVELS = 4
let _buckets: Bucket[][] | null = null
/**
 * Pecah model kerumunan (pose diam) menjadi kelompok per bagian, untuk keempat tingkat detail; dihitung sekali untuk semua kerumunan.
 * Satu bagian = satu panggilan gambar: delapan bahan badan digabung dengan nomor warna di tiap titik, bahan berwarna tetap dicetak ke titiknya.
 */
function bucketsOf(scene: THREE.Object3D): Bucket[][] {
  if (_buckets) return _buckets
  scene.updateMatrixWorld(true)
  const levels = Array.from({ length: LEVELS }, () => new Map<string, { mat: string; list: THREE.BufferGeometry[]; side: THREE.Side }>())
  scene.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    let name = ''
    for (let p: THREE.Object3D | null = m; p; p = p.parent) if (/_lod\d$/.test(p.name)) { name = p.name; break }
    const part = name.slice(0, -5), lv = levels[Number(name.slice(-1))]
    if (!lv || SKIP.includes(part)) return
    const src = m.material as THREE.MeshStandardMaterial, body = part === 'body', tinted = body || TINTED.has(src.name)
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', floatCopy(m.geometry.getAttribute('position')))
    g.setAttribute('normal', floatCopy(m.geometry.getAttribute('normal')))
    // bobot tulang ikut dibawa supaya kaki dan lengan bisa diayun di shader (indeks tulang disalin sebagai bilangan pecahan)
    g.setAttribute('skinIndex', floatCopy(m.geometry.getAttribute('skinIndex')))
    g.setAttribute('skinWeight', floatCopy(m.geometry.getAttribute('skinWeight')))
    // bayangan lipatan kain yang disimpan di model sebagai warna titik
    const co = m.geometry.getAttribute('color'), n = g.getAttribute('position').count, shade = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const a = co ? co.getX(i) : 1
      if (body) shade.set([a, BODY_SLOT[src.name] ?? 0, 0], i * 3)
      else if (tinted) shade.fill(a, i * 3, i * 3 + 3)
      else shade.set([a * src.color.r, a * src.color.g, a * src.color.b], i * 3)
    }
    g.setAttribute('color', new THREE.BufferAttribute(shade, 3))
    if (m.geometry.index) g.setIndex(m.geometry.index.clone())
    g.applyMatrix4(m.matrixWorld)
    const e = lv.get(part) ?? { mat: body ? 'body' : tinted ? src.name : '', list: [], side: src.side }
    e.list.push(g); lv.set(part, e)
  })
  return (_buckets = levels.map((lv) => [...lv].map(([part, e]) => ({ part, mat: e.mat, geo: e.list.length > 1 ? mergeGeometries(e.list)! : e.list[0], side: e.side }))))
}
/** bahan di luar badan yang warnanya mengikuti orangnya (parts.ts: tintFor) */
const TINTED = new Set(['hair', 'hijab', 'cloth', 'vest', 'leg'])

/** sendi yang diayun di shader, urut dengan `uPiv`/`uIdx`: paha, betis, telapak, lengan atas, lengan bawah, telapak tangan, pangkal jari, buku tengah keempat jari, pangkal dan buku jempol; kiri lalu kanan */
const JOINTS = ['leg_L', 'leg_R', 'shin_L', 'shin_R', 'foot_L', 'foot_R', 'arm_L', 'arm_R', 'fore_L', 'fore_R', 'palm_L', 'palm_R', 'jari_L', 'jari_R', 'telunjuk_L', 'telunjuk_R', 'tengah_L', 'tengah_R', 'manis_L', 'manis_R', 'kecil_L', 'kecil_R', 'jempol_L', 'jempol_R', 'ibu_L', 'ibu_R']
interface Rig { piv: THREE.Vector3[]; idx: number[]; /** sendi pinggul, nomor tulang kain bawah dan tulang pinggul */ hip: THREE.Vector3; skirt: number; hips: number; /** sendi leher dan nomor tulang kepala */ neck: THREE.Vector3; head: number }
let _rig: Rig | null = null
/** letak sendi serta nomor tulangnya, dibaca dari rangka model */
function rigOf(scene: THREE.Object3D): Rig {
  if (_rig) return _rig
  scene.updateMatrixWorld(true)
  let bones: THREE.Bone[] = []
  scene.traverse((o) => { const sk = (o as THREE.SkinnedMesh).skeleton; if (sk && !bones.length) bones = sk.bones })
  const at = (n: string) => scene.getObjectByName(n)?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3(), no = (n: string) => bones.findIndex((b) => b.name === n)
  return (_rig = { piv: JOINTS.map(at), idx: JOINTS.map(no), hip: at('hips'), skirt: no('skirt'), hips: no('hips'), neck: at('head'), head: no('head') })
}
/**
 * bahan kerumunan: kaki (paha, lutut, telapak) dan lengan (bahu, siku) diayun di shader memakai bobot tulang model, sama seperti rangka
 * karakter utama. `aSwing` = (sinus, cosinus fase langkah dikali besar langkahnya, tangan bersedekap, berlari kecil). Bertongkat: siku kanan di urutan ketiga dan -(1 + tekuk pergelangan) di urutan keempat; lutut menekuk hanya pada kaki yang sedang melangkah ke depan.
 * `aPose` = (badan membungkuk, paha, lengan, lutut) untuk gerakan shalat. Normal ikut diputar supaya pencahayaannya benar.
 */
function swingMaterial(side: THREE.Side, rig: Rig, mat: string, robe: boolean, drape: Drape | null) {
  const body = mat === 'body', m = new THREE.MeshStandardMaterial({ roughness: body ? 0.65 : 0.85, side, vertexColors: true })
  m.userData.noBrick = true
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uPiv = { value: rig.piv }; sh.uniforms.uIdx = { value: rig.idx }
    sh.uniforms.uHip = { value: rig.hip }; sh.uniforms.uNeck = { value: rig.neck }; sh.uniforms.uHead = { value: rig.head }; sh.uniforms.uSkirt = { value: rig.skirt }; sh.uniforms.uHips = { value: rig.hips }
    sh.vertexShader = `attribute vec4 skinIndex;\nattribute vec4 skinWeight;\nattribute vec4 aSwing;\nattribute vec4 aPose;\n${body ? 'attribute vec4 aCloth;\nattribute vec3 aHip;\n' : ''}\nuniform vec3 uPiv[26];\nuniform float uIdx[26];\nuniform vec3 uHip;\nuniform vec3 uNeck;\nuniform float uHead;\nuniform float uSkirt;\nuniform float uHips;
vec3 rotX(vec3 q, float g) { float c = cos(g), s = sin(g); return vec3(q.x, q.y * c - q.z * s, q.y * s + q.z * c); }
vec3 rotY(vec3 q, float g) { float c = cos(g), s = sin(g); return vec3(q.x * c + q.z * s, q.y, q.z * c - q.x * s); }
vec3 rotZ(vec3 q, float g) { float c = cos(g), s = sin(g); return vec3(q.x * c - q.y * s, q.x * s + q.y * c, q.z); }
vec3 rotA(vec3 q, vec3 k, float g) { return q * cos(g) + cross(k, q) * sin(g) + k * dot(k, q) * (1. - cos(g)); }
${GAIT_GLSL}
// w = 1: titik (berputar terhadap sendi); w = 0: arah (normal)
vec3 swingBone(vec3 p, float idx, float w) {
  if (abs(idx - uHips) < 0.5) return p;
  float jog = max(0., aSwing.w); bool grasp = aSwing.w < -.5;
  for (int i = 0; i < 26; i++) {
    if (abs(idx - uIdx[i]) > 0.5) continue;
    int s = i - (i / 2) * 2;                 // 0 kiri, 1 kanan
    float sg = s == 0 ? 1. : -1.;
    if (i < 6) {
      float k = length(aSwing.xy); vec3 lw = k > .001 ? legWalk(sg * aSwing.x / k, -sg * aSwing.y / k) * k : vec3(0.);
      float th = -lw.x * (1. + .15 * jog) + aPose.y, kn = aPose.w + lw.y * (1. + .35 * jog);
      if (i >= 4) { vec3 a = uPiv[4 + s] * w; p = a + rotX(p - a, mix(k > .001 ? -lw.z - th - kn : -(th + kn) * .5, ${FOOT_LAID.turn.toFixed(2)}, smoothstep(${FOOT_LAID.from.toFixed(1)}, ${FOOT_LAID.to.toFixed(1)}, aPose.w))); }
      if (i >= 2) { vec3 k = uPiv[2 + s] * w; p = k + rotX(p - k, kn); }
      vec3 l = uPiv[s] * w; return l + rotX(p - l, th);
    }
    float am = sg * aSwing.x * (${ARM_SWING.toFixed(2)} + .22 * jog) + aPose.z + (grasp && s == 0 ? .25 : 0.), f = grasp ? 0. : aSwing.z;
    float el = -.25 - f * 1.35 - jog * .95 - max(0., -am - .2) * .3 + (${SUJUD_ARM.elbow.toFixed(2)}) * clamp((aPose.x - ${SUJUD_ARM.from.toFixed(2)}) / ${(PRAY_POSE.sujud.bend - SUJUD_ARM.from).toFixed(3)}, 0., 1.);
    if (grasp && s == 1) el = aSwing.z;
    // jari tangan kanan melingkari gagang tongkat (hanya dua tingkat terdekat yang jarinya punya bobot sendiri)
    if (grasp && s == 1 && i >= 12) {
      if (i >= 22) {
        if (i >= 24) { vec3 t = uPiv[24 + s] * w; p = t + rotA(p - t, vec3(${THUMB[1].axis.map((v) => v.toFixed(4)).join(', ')}), ${THUMB[1].angle.toFixed(4)}); }
        vec3 t = uPiv[22 + s] * w; p = t + rotA(p - t, vec3(${THUMB[0].axis.map((v) => v.toFixed(4)).join(', ')}), ${THUMB[0].angle.toFixed(4)});
      } else {
        if (i >= 14) { vec3 r = uPiv[i] * w; p = r + rotZ(p - r, i >= 20 ? ${GRASP.kecil.toFixed(3)} : i >= 18 ? ${GRASP.manis.toFixed(3)} : i >= 16 ? ${GRASP.tengah.toFixed(3)} : ${GRASP.telunjuk.toFixed(3)}); }
        vec3 j = uPiv[12 + s] * w; p = j + rotZ(p - j, ${GRASP.jari.toFixed(3)});
      }
    }
    // sujud: telapak diputar menghadap ke bawah dan rata di lantai, berapa pun condongnya lengan bawah
    if (i >= 10) { vec3 h = uPiv[10 + s] * w; float fl = 1.5708 * smoothstep(1.5, 1.8, aPose.x); p = h + rotX(rotY(p - h, -sg * fl), -fl - (aPose.x + am + el) * fl / 1.5708);
      if (grasp && s == 1) p = h + rotX(p - h, -aSwing.w - 1.);
      p = h + rotZ(p - h, -sg * f * ${FOLD_ARM.hand.toFixed(2)}); }
    if (i >= 8) { vec3 e = uPiv[8 + s] * w; p = e + rotY(rotX(p - e, el), -sg * f * (s == 0 ? ${FOLD_ARM.left.toFixed(2)} : ${FOLD_ARM.right.toFixed(2)})); }
    vec3 a = uPiv[6 + s] * w; p = a + rotX(p - a, am);
    return uHip * w + rotX(p - uHip * w, aPose.x);
  }
  if (abs(idx - uHead) < 0.5) p = uNeck * w + rotX(p - uNeck * w, ${SUJUD_ARM.neck.toFixed(3)} * smoothstep(1.5, 2.1, aPose.x));
  if (abs(idx - uSkirt) < 0.5) return uHip * w + rotX(p - uHip * w, aPose.y);
  return uHip * w + rotX(p - uHip * w, aPose.x);
}
vec3 swingAll(vec3 p, float w) {
  vec3 o = vec3(0.); float n = 0.;
  for (int k = 0; k < 4; k++) if (skinWeight[k] > .01) { o += swingBone(p, skinIndex[k], w) * skinWeight[k]; n += skinWeight[k]; }
  return n > 0. ? o / n : p;
}
${drape ? swayGlsl(drape) : ''}` + sh.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>${drape ? '\n  vec3 swayed = position; swayAt(swayed, objectNormal, aSwing.xy);' : ''}
  objectNormal = normalize(swingAll(objectNormal, 0.0));`).replace('#include <begin_vertex>', `#include <begin_vertex>
  transformed = swingAll(${drape ? 'swayed' : 'transformed'}, 1.0);`)
    // badan: warna titik = (bayangan, nomor warna, 0); aCloth.w = tungkai (1), telapak (2), lengan bawah (4) sewarna kulit, dijumlahkan
    if (body) sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', `
  { float k = color.g; bool legSkin = mod(aCloth.w, 2.) > .5, footSkin = mod(floor(aCloth.w / 2. + .01), 2.) > .5;
    vec3 c = k < .5 ? instanceColor : k < 1.5 ? aCloth.xyz : k < 2.5 ? aHip : k < 3.5 ? (legSkin ? instanceColor : aHip) : k < 4.5 ? (footSkin ? instanceColor : vec3(.011, .010, .0097)) : (aCloth.w > 3.5 ? instanceColor : aCloth.xyz);
    vColor = c * color.r; }`).replace('#include <project_vertex>', sink('(1. - step(.5, abs(color.g - 2.)))'))   // pinggul (nomor 2) selalu di balik kain
    if (robe) {
      sh.vertexShader = 'attribute float aHem;\nvarying vec4 vTop;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vTop = vec4(position, aHem);\n#include <begin_vertex>')
      sh.fragmentShader = 'varying vec4 vTop;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n  ${UNDER_HIJAB('vTop', 'vTop.w')}`)
    }
  }
  m.customProgramCacheKey = () => (body ? 'crowd-body' : robe ? 'crowd-robe' : 'crowd-pose') + (drape ?? '')
  return m
}

/** sikap jamaah lanjut usia: badan membungkuk; dengan tongkat lengannya agak ke depan supaya tongkatnya tegak (sama dengan klip `IdleL` di build_human.py) */
const ELDER_POSE = { cane: [0.22, 0, -0.3, 0], plain: [0.13, 0, -0.1, 0] }
const LONE = new THREE.Color()
const now = () => performance.now() / 1000
const yz = (v: THREE.Vector3) => [v.y, v.z] as const

/**
 * Kerumunan yang memakai model karakter utama versi ringan (minifig_crowd.glb) dengan EMPAT TINGKAT DETAIL per orang: sekitar 3 ribu segitiga
 * di dekat kamera, 1,5 ribu di jarak sedang, 400 di kejauhan, dan 130 di tempat yang sangat jauh (crowdLod.ts). Orang di luar pandangan tidak digambar.
 * Digambar dengan instancing per bagian. Tiap orang tetap punya jenis kelamin, warna kulit, model rambut atau hijab, busana, tinggi dan lebar sendiri,
 * dan melangkah dengan kaki dan lengannya sendiri: ayunan dihitung di shader dari fase langkah orang itu.
 */
const GlbFigures = forwardRef<FiguresHandle, FigProps>(function GlbFigures({ count, ctx = 'city', shadows = false, seed = 0, looks, batas = false }, ref) {
  const gltf = useGLTF(CROWD_URL)
  const quality = useGame((s) => s.quality)
  const buckets = useMemo(() => bucketsOf(gltf.scene), [gltf.scene])
  const crowd = useMemo(() => {
    const cap = buckets.map((lv) => lv.map(() => 0))
    const people = Array.from({ length: count }, (_, i) => {
      const l = looks?.[i] ?? makeLook(seed * 1000 + i * 13 + 5, ctx), show = partsFor(l, false, false)
      const parts = buckets.map((lv, a) => lv.flatMap((b, k) => { if (b.part !== 'body' && !show[b.part]) return []; cap[a][k]++; return [k] }))
      return { l, tint: tintFor(l), parts, stride: (show.robe_f ? 0.62 : show.robe_m || show.izar ? 0.78 : 1) * (l.elder ? 0.66 : 1), sy: l.h, sx: l.h * (0.97 + (l.w - 1) * 0.3), walk: newWalk(i * 1.7) }
    })
    const mats = new Float32Array(count * 16), swing = new Float32Array(count * 4), pose = new Float32Array(count * 4), lod = new Int8Array(count).fill(-1)
    people.forEach((p, i) => { mats[i * 16 + 13] = -60; if (p.l.elder) pose.set(p.l.cane ? ELDER_POSE.cane : ELDER_POSE.plain, i * 4) })
    const rig = rigOf(gltf.scene), group = new THREE.Group()
    // tongkat: siku dan pergelangan saat berdiri, dan sepanjang satu langkah menurut besar langkahnya
    const arm = { hip: yz(rig.hip), shoulder: yz(rig.piv[7]), elbow: yz(rig.piv[9]), wrist: yz(rig.piv[11]) }, stand = caneArm(arm, 0, 0), walks = new Map<number, ReturnType<typeof caneWalk>>()
    const strideCane = (k: number) => { const n = Math.round(k * 50); return walks.get(n) ?? walks.set(n, caneWalk(arm, n / 50)).get(n)! }
    const draw = buckets.map((lv, a) => lv.map((b, k) => {
      const n = cap[a][k]
      if (!n) return null
      const g = new THREE.BufferGeometry()
      for (const name of ['position', 'normal', 'skinIndex', 'skinWeight', 'color']) g.setAttribute(name, b.geo.getAttribute(name))
      g.setIndex(b.geo.index)
      const attr = (name: string, size: number) => { const t = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size); t.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, t); return t }
      const body = b.mat === 'body', robe = b.part === 'robe_f', mesh = new THREE.InstancedMesh(g, swingMaterial(b.side, rig, b.mat, robe, body ? null : drapeOf(b.part)), n)
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3)
      // orang di tingkat terjauh tidak berbayangan: di layar bayangannya hanya beberapa titik, padahal tiap orang berbayangan digambar dua kali
      mesh.frustumCulled = false; mesh.castShadow = shadows && a < LEVELS - 1; mesh.visible = false; mesh.count = 0
      group.add(mesh)
      return { b, mesh, swing: attr('aSwing', 4), pose: attr('aPose', 4), cloth: body ? attr('aCloth', 4) : null, hip: body ? attr('aHip', 3) : null, hem: robe ? attr('aHem', 1) : null, who: new Int32Array(n).fill(-1), n: 0, tinted: false }
    }))
    return { people, mats, swing, pose, lod, group, draw, stand, strideCane }
  }, [buckets, count, ctx, seed, looks, shadows, gltf.scene])
  useEffect(() => () => { for (const d of crowd.draw.flat()) if (d) { d.mesh.dispose(); (d.mesh.material as THREE.Material).dispose() } }, [crowd])
  const T = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(0, 0, 0, 'YXZ'), p: new THREE.Vector3(), s: new THREE.Vector3(), f: new THREE.Frustum(), ball: new THREE.Sphere() }), [])

  useImperativeHandle(ref, () => ({
    set(i, x, y, z, ry, phase, jog = 0) {
      const p = crowd.people[i]
      if (!p) return
      T.e.set(0, ry, 0); T.q.setFromEuler(T.e); T.s.set(p.sx, p.sy, p.sx)
      // langkah pemakai jubah, izar, dan lansia lebih pendek supaya kain tidak tertarik meruncing; badan naik-turun supaya telapak yang menapak tepat di lantai
      const w = advance(p.walk, x, z, now(), phase !== 0, p.stride * (1 + 0.15 * jog), p.sy), sn = Math.sin(w.phase) * w.k, cs = Math.cos(w.phase) * w.k
      T.p.set(x, y - (w.k ? bodyDrop(w.phase, w.k) * p.sy : 0), z)
      T.m.compose(T.p, T.q, T.s).toArray(crowd.mats, i * 16)
      const o = i * 4
      crowd.swing[o] = sn; crowd.swing[o + 1] = cs; crowd.swing[o + 3] = phase ? jog : 0
    },
    pose(i, q) {
      if (!crowd.people[i]) return
      crowd.pose.set([q.bend, q.leg, q.arm, q.knee], i * 4); crowd.swing[i * 4 + 2] = q.fold
      // digeser sepanjang sumbu orang itu sendiri, jadi ikut menurut tinggi badannya
      const M = crowd.mats, o = i * 16, z = prayShift(q.leg, q.knee)
      M[o + 12] += M[o + 8] * z; M[o + 13] += M[o + 5] * prayDrop(q.leg, q.knee); M[o + 14] += M[o + 10] * z
    },
    commit() { /* penyusunan per tingkat detail dikerjakan tiap frame di bawah, karena bergantung pada kamera */ },
  }), [crowd, T])

  // tiap frame: orang yang terlihat dibagi ke tingkat detail menurut jaraknya, lalu datanya disalin berurutan ke kelompok gambarnya
  useFrame(({ camera }) => {
    const { people, mats, swing, pose, lod, group, draw } = crowd, k = CROWD_LOD_FACTOR[quality], c = camera.position
    camera.updateMatrixWorld(); T.f.setFromProjectionMatrix(T.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const lv of draw) for (const d of lv) if (d) d.n = 0
    for (let i = 0; i < people.length; i++) {
      const o = i * 16, y = mats[o + 13]
      if (y < -30) continue
      T.ball.center.set(mats[o + 12], y + 0.85, mats[o + 14]).applyMatrix4(group.matrixWorld)
      const dist = T.ball.center.distanceTo(c)
      if (batas && !crowdSeen(dist, c.y)) continue
      // yang menjatuhkan bayangan tetap digambar di sekitar kamera walaupun sedikit di luar pandangan
      T.ball.radius = shadows && dist < 40 ? 7 : 1.3
      if (!T.f.intersectsSphere(T.ball)) continue
      const p = people[i], a = (lod[i] = crowdLod(dist, lod[i], k))
      // tongkat digenggam selama lengannya dalam sikap bertongkat; selama shalat tongkatnya diletakkan
      const holds = !!p.l.cane && swing[i * 4 + 2] < 0.1 && Math.abs(pose[i * 4 + 2] - ELDER_POSE.cane[2]) < 0.02, sn = swing[i * 4], cs = swing[i * 4 + 1]
      const cane = !holds ? null : sn || cs ? crowd.strideCane(p.walk.k)(p.walk.phase) : crowd.stand
      for (const b of p.parts[a]) {
        const d = draw[a][b]!
        if (d.b.part === 'tongkat' && !cane) continue
        const at = d.n++
        for (let e = 0; e < 16; e++) d.mesh.instanceMatrix.array[at * 16 + e] = mats[o + e]
        for (let e = 0; e < 4; e++) { d.swing.array[at * 4 + e] = swing[i * 4 + e]; d.pose.array[at * 4 + e] = pose[i * 4 + e] }
        if (cane) { d.swing.array[at * 4 + 2] = cane.elbow; d.swing.array[at * 4 + 3] = -1 - cane.palm }
        if (d.who[at] === i) continue
        d.who[at] = i; d.tinted = true
        const col = (name: string, t: THREE.BufferAttribute, size: number) => { LONE.set(p.tint[name]); t.array[at * size] = LONE.r; t.array[at * size + 1] = LONE.g; t.array[at * size + 2] = LONE.b }
        if (d.cloth && d.hip) {
          col('skin', d.mesh.instanceColor!, 3); col('torso', d.cloth, 4); col('hip', d.hip, 3)
          d.cloth.array[at * 4 + 3] = (p.tint.leg === p.tint.skin ? 1 : 0) + (p.tint.foot === p.tint.skin ? 2 : 0) + (p.tint.armLo === p.tint.skin ? 4 : 0)
        } else if (d.b.mat) col(d.b.mat, d.mesh.instanceColor!, 3)
        if (d.hem) d.hem.array[at] = hijabHem(p.l)
      }
    }
    for (const lv of draw) for (const d of lv) {
      if (!d) continue
      d.mesh.count = d.n; d.mesh.visible = d.n > 0
      if (!d.n) continue
      for (const t of [d.mesh.instanceMatrix, d.swing, d.pose]) { t.clearUpdateRanges(); t.addUpdateRange(0, d.n * t.itemSize); t.needsUpdate = true }
      if (d.tinted) { d.tinted = false; for (const t of [d.mesh.instanceColor, d.cloth, d.hip, d.hem]) if (t) t.needsUpdate = true }
    }
  })
  return <primitive object={crowd.group} />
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
