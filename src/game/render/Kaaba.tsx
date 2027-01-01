'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { Detailed, useGLTF } from '@react-three/drei'
import { ConvexHullCollider, CuboidCollider, RigidBody } from '@react-three/rapier'
import { HIJR, KAABA, START_ANGLE, kaabaOutline } from '../config/world'
import { assetUrl } from '../config/build'
import { gambarKiswah, tampilKaligrafi } from '../config/kaligrafi'
import { useGame } from '../state/store'
import { fitMaterial, fitTexture } from './hemat'
import { hijrWall } from '../logic/hijr'
import { natSyadzarwan } from './haram/lorongBawahGeo'

const HIJR_WALL = hijrWall()
/** badan tabrakan Ka'bah: segi empat sebenarnya ditambah 0,5 m untuk syadzarwan */
export const KAABA_PAD = 0.5
const HULL = new Float32Array(kaabaOutline(KAABA_PAD).flatMap(([x, z]) => [x, 0, z, x, KAABA.height, z]))

/**
 * Ka'bah beserta Hijir Ismail, Maqam Ibrahim dan lampu awal tawaf dari satu berkas model (tools/blender/build_tahap1.py), tiga tingkat detail.
 * Tabrakan TIDAK diambil dari model, tetapi dari config/world.ts, jadi hitungan tawaf tidak bergantung pada bentuk modelnya.
 * Sumbu lokal: +x = dinding timur laut (pintu), +z = dinding tenggara, sudut (+x,+z) = Hajar Aswad,
 * sudut (-x,+z) = Rukun Yamani, -z = dinding barat laut (Mizab dan Hijir Ismail).
 * Sulaman kiswah (bahan `kaligrafi`, `kaligrafi2`, `kaligrafi3`) digambar di berkas tersendiri: kosong bertanda "perlu aset kaligrafi",
 * atau berisi tulisan bila sudah diperiksa (config/kaligrafi.ts). Hanya satu perangkat gambar yang diunduh.
 */
export const KAABA_URL = assetUrl('/assets/buildings/kaaba.glb')
/** jarak kamera (m) mulai memakai tiap tingkat detail */
export const KAABA_LOD = [0, 60, 170], MAQAM_LOD = [0, 22, 70]

const SULAM = gambarKiswah(typeof window !== 'undefined' && tampilKaligrafi(window.location.search))
const dipasang = new WeakSet<THREE.Material>()
/** pasang gambar sulaman pada bahannya; bila gagal terunduh, bidangnya tetap hitam polos */
function pasangSulam(mat: THREE.MeshStandardMaterial) {
  const url = SULAM[mat.name]
  if (!url || dipasang.has(mat)) return
  dipasang.add(mat)
  new THREE.TextureLoader().load(url, (t) => {
    t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping
    fitTexture(t, true)
    mat.map = t; mat.color.set('#fff')
    if (mat.name === 'kain') { mat.normalMap = mat.roughnessMap = mat.metalnessMap = null; mat.roughness = 0.62; mat.metalness = 0; if (useGame.getState().quality !== 'lite') { mat.bumpMap = t; mat.bumpScale = 2 } }
    else { mat.metalness = 0.35; if (useGame.getState().quality !== 'lite') { mat.bumpMap = t; mat.bumpScale = 1.5 } }
    mat.needsUpdate = true
  })
}

/** satu simpul model; tiap bahan menjadi satu mesh */
function Part({ name, shadow = true }: { name: string; shadow?: boolean }) {
  const { nodes } = useGLTF(KAABA_URL)
  const meshes = useMemo(() => {
    const out: THREE.Mesh[] = []
    nodes[name].traverse((o) => { if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh) })
    for (const m of out) {
      const mat = m.material as THREE.MeshStandardMaterial
      // hanya marmer yang memakai urat batu dari render/stoneStyle.ts; sisanya sudah punya tekstur atau warna sendiri
      if (mat.name !== 'marmer') mat.userData.noBrick = true
      for (const t of [mat.map, mat.normalMap, mat.roughnessMap, mat.metalnessMap]) fitTexture(t, true)
      fitMaterial(mat, useGame.getState().quality === 'lite')
      pasangSulam(mat)
      if (mat.name === 'kaca') mat.depthWrite = false
    }
    return out
  }, [nodes, name])
  return <group>{meshes.map((m) => <mesh key={m.uuid} geometry={m.geometry} material={m.material} castShadow={shadow && !(m.material as THREE.Material).transparent} receiveShadow />)}</group>
}

export function Kaaba() {
  const nat = useMemo(natSyadzarwan, [])
  return (
    <RigidBody type="fixed" colliders={false} rotation={[0, KAABA.yaw, 0]}>
      <ConvexHullCollider args={[HULL]} />
      {/* dinding Hijr mengikuti lengkungannya dan kedua celahnya terbuka: pemain bisa masuk, dan penjelasan "memotong lewat Hijir" muncul bila ia menembusnya */}
      {HIJR_WALL.map((w, i) => <CuboidCollider key={i} args={[w.half, 1.5, HIJR.wallThickness / 2]} position={[w.x, 1.5, w.z]} rotation={[0, w.ry, 0]} />)}
      <Detailed distances={KAABA_LOD}><Part name="kaaba_lod0" /><Part name="kaaba_lod1" /><Part name="kaaba_lod2" /></Detailed>
      <Detailed distances={[0, 22]}><mesh geometry={nat}><meshStandardMaterial color="#8f8b83" roughness={0.9} userData={{ noBrick: true }} /></mesh><group /></Detailed>
    </RigidBody>
  )
}

/** Maqam Ibrahim; letak dan tabrakannya diatur pemanggil (Haram.tsx) */
export function Maqam() {
  return <Detailed distances={MAQAM_LOD}><Part name="maqam_lod0" /><Part name="maqam_lod1" /><Part name="maqam_lod2" /></Detailed>
}

/** lampu hijau penanda awal tawaf di tepi mataf, sejajar sudut Hajar Aswad (garis cokelat di lantai tidak ada lagi, seperti di tempat aslinya) */
export function TawafLamp() {
  return <group rotation={[0, START_ANGLE, 0]}><Part name="lampu_tawaf" shadow={false} /></group>
}
