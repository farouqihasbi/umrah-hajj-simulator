'use client'
import { LUGGAGE } from './people/grasp'
import { Component, Suspense, useEffect, useMemo, useRef, type MutableRefObject, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { useAnimations, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { ProceduralCharacter } from './people/Procedural'
import { makeLook, type Look } from './people/look'
import { FOLD_NODES, dressMaterial } from './people/fabric'
import { CLIP_PACE, clipRate, paceOf } from './people/gait'
import { CHARACTER_URL, hijabHem, partsFor, tintFor } from './people/parts'
import { SALAT_LEN } from '../data/salat'
export { partsFor, tintFor }

/** nilai `pray` yang berarti duduk di kursi (bus, ruang tunggu); detik shalat tidak pernah mencapainya */
export const SIT_VALUE = Infinity
/** satu berkas untuk semua karakter (tools/blender/build_human.py): badan berproporsi manusia tanpa wajah + busana dan aksesori sebagai simpul */
const URL = CHARACTER_URL
/** tinggi model di berkas dan tinggi karakter di dunia (m) untuk skala tinggi badan 1 */
const MODEL_H = 1.68
/** tulang jari tangan kiri, dan klip yang menggerakkannya sendiri (`GENGGAM` di build_human.py) */
const FIST_L = ['jari_L', ...['telunjuk', 'tengah', 'manis', 'kecil'].flatMap((n) => [n + '_L', n + '_ujung_L']), 'jempol_L', 'ibu_L'], OWN_LEFT = /^(CarryBag|Push)/
export const CHAR_H = 1.68
const bend = new THREE.Quaternion()
let nextSeed = 1

/** logo kloterin (tulisan putih) sebagai tekstur bersama untuk bendera rombongan dan punggung rompi pemandu */
let _logo: THREE.CanvasTexture | null = null
function logoTexture() {
  if (_logo) return _logo
  const c = document.createElement('canvas'); c.width = 1024; c.height = 243
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  const img = new Image()
  img.onload = () => { c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height); t.needsUpdate = true }
  img.src = '/assets/brand/kloterin-light.svg'
  return (_logo = t)
}
const LOGO_RATIO = 150 / 632
/** tempel bidang berlogo pada tulang: posisi dan arah diberikan di ruang model (pose diam), lalu diubah ke ruang tulang supaya ikut bergerak */
function stickLogo(bone: THREE.Object3D, name: string, width: number, at: THREE.Vector3, x: [number, number, number], y: [number, number, number], z: [number, number, number]) {
  const mat = new THREE.MeshStandardMaterial({ map: logoTexture(), transparent: true, depthWrite: false, roughness: 0.5 })
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, width * LOGO_RATIO), mat)
  m.name = name
  new THREE.Matrix4().makeBasis(new THREE.Vector3(...x), new THREE.Vector3(...y), new THREE.Vector3(...z)).setPosition(at)
    .premultiply(new THREE.Matrix4().copy(bone.matrixWorld).invert()).decompose(m.position, m.quaternion, m.scale)
  bone.add(m)
}
/** logo di kedua sisi bendera (tulang lengan kanan) dan di punggung rompi (tulang badan) */
function addLogos(s: THREE.Object3D, flag: THREE.Object3D | null) {
  s.updateMatrixWorld(true)
  const arm = s.getObjectByName('arm_R'), torso = s.getObjectByName('torso'), vest = s.getObjectByName('vest')
  if (flag && arm) {
    // kain bendera: lebar searah X, tiang searah Z (ujung tiang di +Z), tipis searah Y
    const b = new THREE.Box3().setFromObject(flag), c = b.getCenter(new THREE.Vector3()), w = Math.min((b.max.x - b.min.x) * 0.86, ((b.max.z - b.min.z) * 0.8) / LOGO_RATIO)
    stickLogo(arm, 'flag_logo', w, c.clone().setY(b.min.y - 0.004), [1, 0, 0], [0, 0, 1], [0, -1, 0])
    stickLogo(arm, 'flag_logo', w, c.clone().setY(b.max.y + 0.004), [-1, 0, 0], [0, 0, 1], [0, 1, 0])
  }
  if (vest && torso) {
    const b = new THREE.Box3().setFromObject(vest)
    stickLogo(torso, 'vest_logo', (b.max.x - b.min.x) * 0.72, new THREE.Vector3((b.min.x + b.max.x) / 2, b.min.y + (b.max.y - b.min.y) * 0.62, b.min.z - 0.004), [-1, 0, 0], [0, 1, 0], [0, 0, -1])
  }
}

/** klip tindakan perjalanan dan Tour Leader di minifig.glb */
export type Act = 'UseLift' | 'OpenDoor' | 'CheckIn' | 'BoardBus' | 'ExitBus' | 'Shopping' | 'Manifest' | 'Brief' | 'Drink' | 'Sit'
interface Props {
  speed: MutableRefObject<number>; outfit?: 'ihram' | 'thobe' | 'staff'; pray?: MutableRefObject<number>; bag?: boolean; luggage?: boolean
  /** memegang dokumen perjalanan (paspor dan tiket) di tangan kiri */
  docs?: boolean
  /** tanpa sandal (sedang dititipkan di rak); hanya terlihat pada busana bersandal: ihram dan gamis pria */
  barefoot?: boolean
  /** tampilan tetap (pemain, pembimbing); bila kosong dipilih acak sesuai `outfit` */
  look?: Look; hero?: boolean
  /** idtiba': bahu kanan terbuka (pria berihram saat tawaf) */
  idtiba?: boolean
  /** mendorong kursi roda: kedua tangan di gagang (letak sama dengan kursi_roda.glb) */
  push?: boolean
  /** klip yang dipaksa saat diam */
  pose?: 'Talk' | 'Point' | 'RaiseFlag' | 'Wait' | 'Wave' | 'Shopping'
  /** klip yang dimainkan selama nilainya terisi (menekan tombol lift, membuka pintu, check-in, naik/turun bus, manifest, briefing); mengalahkan jalan dan diam */
  act?: MutableRefObject<Act | null>
  /** sisa detik isyarat tangan (istilam): selama > 0, tangan kanan diangkat walaupun sedang berjalan */
  gesture?: MutableRefObject<number>
}

/** berkain panjang: langkahnya sedikit lebih pendek supaya kain ikut mengayun tanpa tertembus kaki */
const longCloth = (L: Look) => L.female || L.outfit === 'ihram' || L.outfit === 'gamis'

function GlbCharacter({ speed, pray, bag = false, luggage = false, docs = false, barefoot = false, L, hero, idtiba = false, pose, gesture, act, push = false }: Props & { L: Look; hero: boolean }) {
  const gltf = useGLTF(URL)
  const group = useRef<THREE.Group>(null)
  // ayunan kain: sinus dan cosinus fase langkah dikali besarnya, lalu puntiran saat berbelok (people/sway.ts)
  const sway = useMemo(() => ({ value: new THREE.Vector3() }), []), cloth = useRef({ k: 0, dk: 0, yaw: NaN, turn: 0, phase: 0 })
  const scene = useMemo(() => {
    const s = cloneSkinned(gltf.scene) as THREE.Group
    const tint = tintFor(L)
    const cache = new Map<string, THREE.Material>()
    let flagCloth: THREE.Object3D | null = null
    s.traverse((o) => {
      const m = o as THREE.SkinnedMesh
      if (!m.isMesh) return
      m.frustumCulled = false; m.castShadow = hero
      const src = m.material as THREE.MeshStandardMaterial
      if (src.name === 'flag') flagCloth = m
      // simpul berbahan banyak menjadi grup: nama simpulnya ada di induknya
      const own = (FOLD_NODES as readonly string[]).find((n) => o.name === n || o.parent?.name === n) ?? '', key = src.name + '|' + own
      let mat = cache.get(key)
      if (!mat) {
        const c = dressMaterial(src.clone(), src.name, own, hijabHem(L), sway); const t = tint[src.name]
        if (t) c.color.set(t)
        cache.set(key, (mat = c))
      }
      m.material = mat
    })
    // logo hanya dipasang pada tokoh berompi (pemandu, petugas); merekalah yang membawa bendera
    if (L.outfit === 'staff') addLogos(s, flagCloth)
    return s
  }, [gltf.scene, L, hero, sway])
  const { actions } = useAnimations(gltf.animations, group)
  const cur = useRef(''), pace = useRef<0 | 1 | 2>(0)
  const papers = useMemo(() => scene.getObjectByName('docs') ?? null, [scene])
  const cane = useMemo(() => scene.getObjectByName('tongkat') ?? null, [scene])
  const cup = useMemo(() => scene.getObjectByName('cup') ?? null, [scene])
  // diletakkan selama shalat: alas kaki dan semua tas (tali tas menembus hijab pendek saat sujud)
  const aside = useMemo(() => ['sandal', 'shopbag', 'handbag', 'bag', 'bag_f', 'bag_i', 'backpack', 'backpack_out'].flatMap((n) => scene.getObjectByName(n) ?? []), [scene])
  // bendera diturunkan saat Tour Leader memeriksa manifest (tangan kanan dipakai menunjuk daftar)
  const banner = useMemo(() => scene.getObjectByName('flag') ?? null, [scene])

  // tas tangan dijinjing tangan kiri: pada klip yang tidak menggerakkan jari kiri, jarinya ditutup di sini dengan putaran dari klip CarryBag.
  // lansia tanpa tongkat memakai klip lansia yang sama, tetapi tangan kanannya terbuka
  const fingers = useMemo(() => {
    const clip = gltf.animations.find((a) => a.name === 'CarryBag')
    const of = (names: string[]) => names.flatMap((n) => { const bone = scene.getObjectByName(n), rest = gltf.scene.getObjectByName(n), t = clip?.tracks.find((k) => k.name === n + '.quaternion'); return bone && rest ? [{ bone, rest: rest.quaternion, grip: t ? new THREE.Quaternion().fromArray(t.values) : rest.quaternion }] : [] })
    return { left: L.handbag ? of(FIST_L) : [], right: L.elder && !L.cane ? of(['palm_R', ...FIST_L.map((n) => n.replace('_L', '_R'))]) : [] }
  }, [scene, gltf, L.handbag, L.elder, L.cane])
  // kain di lutut (tulang `lipat_`) menekuk setengah dari tekukan kakinya, jadi kain bawahnya melengkung, tidak patah; klip Salat punya gerak kainnya sendiri
  const knees = useMemo(() => ['L', 'R'].flatMap((s) => {
    const [shin, fold] = ['shin_', 'lipat_'].map((n) => scene.getObjectByName(n + s)), [a, b] = ['shin_', 'lipat_'].map((n) => gltf.scene.getObjectByName(n + s))
    return shin && fold && a && b ? [{ shin, fold, back: a.quaternion.clone().invert(), rest: b.quaternion.clone() }] : []
  }), [scene, gltf])
  const show = useMemo(() => partsFor(L, idtiba, pose === 'RaiseFlag', { shop: bag, docs, barefoot }), [L, idtiba, pose, bag, docs, barefoot])
  useEffect(() => {
    const tint = tintFor(L, idtiba)
    scene.traverse((o) => {
      if (o.name in show) o.visible = show[o.name]
      // bahu kanan hanya sewarna kulit selama idtiba'
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
      if (m && (m.name === 'torso' || m.name === 'armU_R')) m.color.set(tint[m.name])
    })
  }, [scene, show, idtiba, L])

  const R = longCloth(L) ? 'R' : ''
  // lanjut usia berjalan dan berdiri dengan klipnya sendiri, kecuali tangannya sedang dipakai
  const old = !!L.elder && !luggage && !bag && !push
  useFrame((_, dt) => {
    const p = pray && pray.current >= 0 ? pray.current : -1, v = p >= 0 ? 0 : speed.current
    let name = 'Idle'
    pace.current = paceOf(v, pace.current)
    if (p >= 0) name = p === SIT_VALUE ? 'Sit' : 'Salat'
    else if (push) name = v > 0.25 ? 'Push' + R : 'PushIdle'
    else if (old) name = v > 0.25 ? 'WalkL' : pose && pose !== 'Wait' ? pose : 'IdleL'
    else if (pace.current === 2 && !luggage) name = 'Jog' + R
    else if (v > 0.25) name = (luggage ? 'PullSuitcase' : bag || show.handbag ? 'CarryBag' : 'Walk') + R + (pace.current ? 'F' : '')
    else if (pose) name = pose
    else if (luggage) name = 'HoldSuitcase'
    if (p < 0 && act?.current && actions[act.current]) name = act.current
    // kertas di tangan kiri saat memeriksa manifest atau menyerahkan dokumen check-in
    if (banner) banner.visible = pose === 'RaiseFlag' && name !== 'Manifest'
    if (papers) papers.visible = !bag && (docs || name === 'Manifest' || name === 'CheckIn')
    if (cane) cane.visible = !!L.cane && (name === 'IdleL' || name === 'WalkL')
    if (cup) cup.visible = name === 'Drink'
    for (const o of aside) o.visible = show[o.name] && name !== 'Salat'
    if (p < 0 && gesture && gesture.current > 0) name = 'Wave'
    const next = actions[name]
    if (next && cur.current !== name) {
      // selesai shalat: bangkit dari duduk, bukan melompat berdiri
      const prev = actions[cur.current], fade = cur.current === 'Salat' ? 0.8 : 0.2
      next.reset().fadeIn(fade).play()
      // berganti irama (jalan, jalan cepat, lari): kaki melanjutkan langkah yang sama, tidak mengulang dari awal
      if (prev && CLIP_PACE[name] && CLIP_PACE[cur.current]) next.time = (prev.time / prev.getClip().duration) * next.getClip().duration
      prev?.fadeOut(fade)
      cur.current = name
    }
    // klip shalat mengikuti detik dari misi, jadi gerakan dan bilah kemajuannya selalu sama
    if (next && name === 'Salat') { next.timeScale = 0; next.time = Math.min(p, SALAT_LEN) }
    else if (next) next.timeScale = clipRate(name, v)
    // kain: besarnya menyusul seperti pegas, jadi masih mengayun sebentar sesudah berhenti; saat berbelok tepi bawahnya tertinggal
    const c = cloth.current, step = Math.min(dt, 0.05), walk = CLIP_PACE[name]
    if (walk && next) c.phase = (next.time / next.getClip().duration) * Math.PI * 2
    else if (c.k > 0.02) c.phase += step * 5
    c.dk += (((walk ? walk.k : 0) - c.k) * 60 - c.dk * 11) * step; c.k = p >= 0 ? 0 : Math.max(0, c.k + c.dk * step)
    const e = group.current?.matrixWorld.elements
    if (e && step > 0) {
      const yaw = Math.atan2(e[8], e[10]), d = Number.isNaN(c.yaw) ? 0 : Math.atan2(Math.sin(yaw - c.yaw), Math.cos(yaw - c.yaw)); c.yaw = yaw
      c.turn += (THREE.MathUtils.clamp((-d / step) * 0.06, -0.22, 0.22) - c.turn) * Math.min(1, step * 7)
    }
    if (p < 0) for (const q of knees) q.fold.quaternion.copy(q.rest).slerp(bend.copy(q.shin.quaternion).multiply(q.back).multiply(q.rest), 0.5 * Math.min(1, c.k * 2))
    sway.value.set(Math.sin(c.phase) * c.k, Math.cos(c.phase) * c.k, p >= 0 ? 0 : c.turn)
  })

  // sesudah klipnya (useAnimations terdaftar lebih dulu, jadi sudah dijalankan pada frame ini)
  useFrame(() => {
    if (!OWN_LEFT.test(cur.current)) { const k = show.handbag && cur.current !== 'Salat'; for (const f of fingers.left) if (k || f.bone.name !== 'jari_L') f.bone.quaternion.copy(k ? f.grip : f.rest) }
    if (cur.current === 'IdleL' || cur.current === 'WalkL') for (const f of fingers.right) f.bone.quaternion.copy(f.rest)
  })

  const s = (CHAR_H * L.h) / MODEL_H, wx = s * (0.97 + (L.w - 1) * 0.3)
  return (
    <group ref={group}>
      <primitive object={scene} scale={[wx, s, wx]} />
      {luggage && (
        // koper beroda ditarik miring di belakang kanan; gagangnya sampai ke tangan kanan (klip PullSuitcase/HoldSuitcase)
        <group position={[LUGGAGE.x * wx, LUGGAGE.y * s, LUGGAGE.z * s]} rotation={[LUGGAGE.tilt, 0, 0]} scale={s}>
          <mesh position={[0, 0.31, -0.02]} castShadow><boxGeometry args={[0.36, 0.56, 0.24]} /><meshStandardMaterial color="#3f5a72" roughness={0.45} /></mesh>
          <mesh position={[0, 0.31, -0.145]}><boxGeometry args={[0.28, 0.44, 0.02]} /><meshStandardMaterial color="#35495c" roughness={0.5} /></mesh>
          {[-0.09, 0.09].map((x) => <mesh key={x} position={[x, 0.805, 0.06]}><boxGeometry args={[0.016, 0.45, 0.016]} /><meshStandardMaterial color="#8a8f96" metalness={0.5} roughness={0.4} /></mesh>)}
          <mesh position={[0, ...LUGGAGE.grip]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.0138, 0.0138, 0.21, 10]} /><meshStandardMaterial color="#2b2a28" roughness={0.5} /></mesh>
          {[-0.14, 0.14].map((x) => <mesh key={x} position={[x, 0.0, 0.07]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.045, 0.045, 0.04, 12]} /><meshStandardMaterial color="#1c1b19" roughness={0.6} /></mesh>)}
        </group>
      )}
    </group>
  )
}
useGLTF.preload(URL)

/** bila GLB gagal dimuat, karakter prosedural lama dipakai supaya permainan tetap jalan */
class Fallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

/**
 * Karakter manusia berproporsi nyata TANPA WAJAH: kepala polos, tangan berjari, kain berlipat.
 * Satu model GLB ber-rig (leher, bahu, siku, pinggul, lutut, pergelangan kaki) dan klip animasi; busana, rambut, hijab dan aksesori dipilih dari `look`.
 * `pray` (detik, <0 = tidak shalat) memutar ilustrasi gerakan shalat dua rakaat (data/salat.ts); nilai SIT_VALUE = duduk di kursi.
 */
export function Character(props: Props) {
  const seed = useMemo(() => nextSeed++, [])
  const { look, outfit = 'ihram', hero = false } = props
  const L = useMemo(() => look ?? makeLook(seed * 37 + 11, outfit === 'staff' ? 'staff' : outfit === 'ihram' ? 'haram' : 'city'), [look, seed, outfit])
  return (
    <Fallback fallback={<ProceduralCharacter {...props} look={L} />}>
      <Suspense fallback={null}><GlbCharacter {...props} L={L} hero={hero} /></Suspense>
    </Fallback>
  )
}
