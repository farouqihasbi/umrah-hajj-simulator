'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { Detailed, useGLTF } from '@react-three/drei'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { HIJR, KAABA, START_ANGLE } from '../config/world'

/**
 * Ka'bah beserta Hijr Ismail, Maqam Ibrahim dan lampu awal tawaf dari satu berkas model (tools/blender/build_tahap1.py), tiga tingkat detail.
 * Tabrakan TIDAK diambil dari model, tetapi dari config/world.ts, jadi hitungan tawaf tidak bergantung pada bentuk modelnya.
 * Sumbu lokal: +x = dinding timur laut (pintu), +z = dinding tenggara, sudut (+x,+z) = Hajar Aswad,
 * sudut (-x,+z) = Rukun Yamani, -z = dinding barat laut (Mizab dan Hijr Ismail).
 * Bidang kaligrafi kosong bertanda "perlu aset kaligrafi" memakai bahan bernama `kaligrafi`.
 */
export const KAABA_URL = '/assets/buildings/kaaba.glb'
/** jarak kamera (m) mulai memakai tiap tingkat detail */
export const KAABA_LOD = [0, 60, 170], MAQAM_LOD = [0, 22, 70]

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
      for (const t of [mat.map, mat.normalMap, mat.roughnessMap]) if (t) t.anisotropy = 8
      if (mat.name === 'kaca') mat.depthWrite = false
    }
    return out
  }, [nodes, name])
  return <group>{meshes.map((m) => <mesh key={m.uuid} geometry={m.geometry} material={m.material} castShadow={shadow && !(m.material as THREE.Material).transparent} receiveShadow />)}</group>
}

export function Kaaba() {
  const { sizeX: sx, sizeZ: sz, height: h } = KAABA
  const T = HIJR.wallThickness, a = HIJR.halfWidth, b = HIJR.depth + T / 2 - HIJR.gap, hijrDepth = HIJR.gap + b + T / 2
  return (
    <RigidBody type="fixed" colliders={false} rotation={[0, KAABA.yaw, 0]}>
      <CuboidCollider args={[sx / 2 + 0.5, h / 2, sz / 2 + 0.5]} position={[0, h / 2, 0]} />
      <CuboidCollider args={[a + T / 2, 1.5, hijrDepth / 2]} position={[0, 1.5, -sz / 2 - hijrDepth / 2]} />
      <Detailed distances={KAABA_LOD}><Part name="kaaba_lod0" /><Part name="kaaba_lod1" /><Part name="kaaba_lod2" /></Detailed>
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
useGLTF.preload(KAABA_URL)
