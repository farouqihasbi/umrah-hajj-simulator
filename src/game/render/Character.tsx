'use client'
import { Component, Suspense, useEffect, useMemo, useRef, type MutableRefObject, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { useAnimations, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { ProceduralCharacter } from './people/Procedural'
import { makeLook, type Look } from './people/look'
import { CHARACTER_URL, partsFor, tintFor } from './people/parts'
export { partsFor, tintFor }

const RAKAAT = 4.5 // detik per rakaat dalam simulasi
/** nilai `pray` yang berarti duduk di kursi (bus, ruang tunggu) */
export const SIT_VALUE = 4
/** satu berkas untuk semua karakter (tools/blender/build_minifig.py): badan mainan balok + busana dan aksesori sebagai simpul */
const URL = CHARACTER_URL
/** tinggi model di berkas dan tinggi karakter di dunia (m) untuk skala tinggi badan 1 */
const MODEL_H = 1.56
export const CHAR_H = 1.56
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

interface Props {
  speed: MutableRefObject<number>; outfit?: 'ihram' | 'thobe' | 'staff'; pray?: MutableRefObject<number>; bag?: boolean; luggage?: boolean
  /** tampilan tetap (pemain, pembimbing); bila kosong dipilih acak sesuai `outfit` */
  look?: Look; hero?: boolean
  /** idtiba': bahu kanan terbuka (pria berihram saat tawaf) */
  idtiba?: boolean
  /** klip yang dipaksa saat diam */
  pose?: 'Talk' | 'Point' | 'RaiseFlag' | 'Wait' | 'Wave' | 'Shopping'
  /** sisa detik isyarat tangan (istilam): selama > 0, tangan kanan diangkat walaupun sedang berjalan */
  gesture?: MutableRefObject<number>
}

/** berkain panjang: langkah berayun dengan kaki nyaris diam, karena kaki mainan tidak bisa melangkah di balik kain */
const longCloth = (L: Look) => L.female || L.outfit === 'ihram' || L.outfit === 'gamis'

function GlbCharacter({ speed, pray, bag = false, luggage = false, L, hero, idtiba = false, pose, gesture }: Props & { L: Look; hero: boolean }) {
  const gltf = useGLTF(URL)
  const group = useRef<THREE.Group>(null)
  const scene = useMemo(() => {
    const s = cloneSkinned(gltf.scene) as THREE.Group
    const tint = tintFor(L, idtiba)
    const cache = new Map<THREE.Material, THREE.Material>()
    let flagCloth: THREE.Object3D | null = null
    s.traverse((o) => {
      const m = o as THREE.SkinnedMesh
      if (!m.isMesh) return
      m.frustumCulled = false; m.castShadow = hero
      const src = m.material as THREE.MeshStandardMaterial
      if (src.name === 'flag') flagCloth = m
      let mat = cache.get(src)
      if (!mat) {
        const c = src.clone(); const t = tint[src.name]
        if (t) c.color.set(t)
        cache.set(src, (mat = c))
      }
      m.material = mat
    })
    // logo hanya dipasang pada tokoh berompi (pemandu, petugas); merekalah yang membawa bendera
    if (L.outfit === 'staff') addLogos(s, flagCloth)
    return s
  }, [gltf.scene, L, hero, idtiba])
  const { actions } = useAnimations(gltf.animations, group)
  const cur = useRef('')

  useEffect(() => {
    const show = partsFor(L, idtiba, pose === 'RaiseFlag')
    scene.traverse((o) => { if (o.name in show) o.visible = show[o.name] })
  }, [scene, idtiba, L, pose])

  const R = longCloth(L) ? 'R' : ''
  useFrame(() => {
    const p = pray && pray.current >= 0 ? pray.current : -1, v = p >= 0 ? 0 : speed.current
    let name = 'Idle'
    if (p === SIT_VALUE) name = 'Sit'
    else if (p >= 0) { const r = p % RAKAAT; name = r > 1.2 && r <= 2.2 ? 'Ruku' : r > 2.7 && r <= 3.7 ? 'Sujud' : r > 3.7 ? 'Julus' : 'Idle' }
    else if (v > 4.2) name = 'Jog' + R
    else if (v > 0.25) name = (bag || luggage ? 'CarryBag' : 'Walk') + R
    else if (pose) name = pose
    if (p < 0 && gesture && gesture.current > 0) name = 'Wave'
    const next = actions[name]
    if (next && cur.current !== name) {
      const prev = actions[cur.current]
      next.reset().fadeIn(0.2).play()
      prev?.fadeOut(0.2)
      cur.current = name
    }
    if (next) next.timeScale = name.startsWith('Walk') || name.startsWith('CarryBag') ? Math.max(0.7, Math.min(2, v / 1.3)) : name.startsWith('Jog') ? Math.max(0.8, Math.min(1.6, v / 5.5)) : 1
  })

  const s = (CHAR_H * L.h) / MODEL_H, wx = s * (0.97 + (L.w - 1) * 0.3)
  return (
    <group ref={group}>
      <primitive object={scene} scale={[wx, s, wx]} />
      {luggage && (
        <group position={[0.48, 0, -0.2]}>
          <mesh position={[0, 0.4, 0]} castShadow><boxGeometry args={[0.3, 0.62, 0.44]} /><meshStandardMaterial color="#3f5a72" roughness={0.45} /></mesh>
          <mesh position={[0, 0.84, -0.16]}><boxGeometry args={[0.2, 0.3, 0.03]} /><meshStandardMaterial color="#8a8f96" metalness={0.5} roughness={0.4} /></mesh>
        </group>
      )}
      {bag && <mesh position={[-0.44 * wx, 0.52 * s, 0.0]} castShadow><boxGeometry args={[0.1, 0.3, 0.28]} /><meshStandardMaterial color="#D4A646" roughness={0.5} /></mesh>}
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
 * Karakter manusia bergaya mainan balok (minifigure): kepala bulat polos tanpa wajah, badan trapesium, tangan capit, kaki balok.
 * Satu model GLB ber-rig dengan sendi mainan (leher, bahu, pinggul) dan klip animasi; busana, rambut, hijab dan aksesori dipilih dari `look`.
 * `pray` (detik, <0 = tidak shalat) memutar ilustrasi gerakan shalat; nilai SIT_VALUE = duduk di kursi.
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
