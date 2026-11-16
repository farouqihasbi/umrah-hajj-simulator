'use client'
import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { KAABA_BAND, KAABA_NEAR, detailOn } from '../logic/lod'
import * as THREE from 'three'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { HIJR, KAABA } from '../config/world'
import { Inst, type InstItem } from './madinah/parts'

/**
 * Ka'bah beserta Hijr Ismail sebagai model balok mainan: balok hitam, sabuk dan pelat emas, pintu emas, tepi atap (aset prosedural).
 * Sumbu lokal: +x = dinding timur laut (pintu), +z = dinding tenggara, sudut (+x,+z) = Hajar Aswad,
 * sudut (-x,+z) = Rukun Yamani, -z = dinding barat laut (Mizab dan Hijr Ismail).
 */
const GOLD = '#D4A646'
/** Ka'bah V2 dari balok sungguhan (tools/blender/build_kaaba.py, dikompres dengan tools/assets/compress_minifig.mjs) */
export const KAABA_URL = '/assets/buildings/kaaba.glb'

/** bila model gagal dimuat, tidak ada yang ditampilkan di sini dan Ka'bah prosedural tetap dipakai */
class Quiet extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? null : this.props.children }
}
function BrickKaaba({ onReady }: { onReady: () => void }) {
  const gltf = useGLTF(KAABA_URL)
  const scene = useMemo(() => {
    const s = gltf.scene.clone(true)
    s.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      // balok di model ini geometri sungguhan, jadi pola balok dari shader tidak dipakai
      const mat = (m.material as THREE.MeshStandardMaterial).clone(); mat.userData.noBrick = true
      if (mat.name === 'gold') { mat.emissive.set('#5a4208'); mat.emissiveIntensity = 0.2 }
      // bayangan dijatuhkan oleh satu balok sederhana (lihat di bawah), bukan oleh ribuan muka balok
      m.material = mat; m.castShadow = false; m.receiveShadow = true
    })
    return s
  }, [gltf.scene])
  useEffect(() => { onReady() }, [onReady])
  return <primitive object={scene} />
}
useGLTF.preload(KAABA_URL)
/** pelat emas di bawah sabuk: letak (pecahan panjang dinding) dan lebar (m), meniru susunan balok emas pada model mainan */
const PLATES: [number, number][] = [[-0.41, 0.55], [-0.27, 1.25], [-0.13, 0.55], [0.03, 1.4], [0.2, 0.55], [0.33, 1.1], [0.44, 0.5]]

/**
 * Dua tingkat detail: dari dekat model balok sungguhan (kaaba.glb, ±14 ribu segitiga); dari jauh, atau bila berkasnya gagal dimuat,
 * Ka'bah prosedural di bawah ini (beberapa ratus segitiga, pola balok dari shader). Tabrakan, lantai dan lampu Hijr Ismail sama untuk keduanya.
 */
export function Kaaba() {
  const { sizeX: sx, sizeZ: sz, height: h } = KAABA
  const simple = useRef<THREE.Group>(null), brick = useRef<THREE.Group>(null), state = useRef({ ready: false, on: false })
  useFrame(({ camera }) => {
    const st = state.current
    st.on = st.ready && detailOn(Math.hypot(camera.position.x, camera.position.z), st.on, KAABA_NEAR, KAABA_BAND)
    if (brick.current) brick.current.visible = st.on
    if (simple.current) simple.current.visible = !st.on
  })
  const T = HIJR.wallThickness, a = HIJR.halfWidth, b = HIJR.depth + T / 2 - HIJR.gap
  const { wall, floor } = useMemo(() => {
    const arc = (ra: number, rb: number, from: number, to: number) => Array.from({ length: 33 }, (_, i) => { const t = from + ((to - from) * i) / 32; return new THREE.Vector2(Math.cos(t) * ra, Math.sin(t) * rb) })
    const ring = new THREE.Shape([...arc(a + T / 2, b + T / 2, 0, Math.PI), ...arc(a - T / 2, b - T / 2, Math.PI, 0)])
    const wall = new THREE.ExtrudeGeometry(ring, { depth: HIJR.wallHeight, bevelEnabled: false })
    wall.rotateX(-Math.PI / 2)
    const floor = new THREE.ShapeGeometry(new THREE.Shape(arc(a - T / 2, b - T / 2, 0, Math.PI)))
    floor.rotateX(-Math.PI / 2)
    return { wall, floor }
  }, [a, b, T])
  const hijrZ = -sz / 2 - HIJR.gap, hijrDepth = HIJR.gap + b + T / 2
  const k = (sx + 0.15) / (sx + 1.1)
  const y0 = 0.3, bandY = y0 + h * 0.69, top = y0 + h
  // pelat emas di keempat dinding, sedikit menonjol seperti balok yang ditempel
  const plates = useMemo<InstItem[]>(() => {
    const out: InstItem[] = []
    for (const [f, w] of PLATES) {
      for (const s of [-1, 1]) {
        out.push({ p: [f * sx * s, bandY - 1.45, s * (sz / 2 + 0.05)], s: [w, 0.6, 0.12] })
        out.push({ p: [s * (sx / 2 + 0.05), bandY - 1.45, -f * sz * s], s: [0.12, 0.6, w * (sz / sx)] })
      }
    }
    return out
  }, [sx, sz, bandY])
  const doorZ = sz / 2 - 2.95
  return (
    <RigidBody type="fixed" colliders={false} rotation={[0, KAABA.yaw, 0]}>
      <CuboidCollider args={[sx / 2 + 0.5, h / 2, sz / 2 + 0.5]} position={[0, h / 2, 0]} />
      <CuboidCollider args={[a + T / 2, 1.5, hijrDepth / 2]} position={[0, 1.5, -sz / 2 - hijrDepth / 2]} />

      <group ref={brick} visible={false}>
        <Quiet><Suspense fallback={null}><BrickKaaba onReady={() => { state.current.ready = true }} /></Suspense></Quiet>
        {/* pelempar bayangan: balok tak terlihat seukuran badan Ka'bah */}
        <mesh position={[0, h / 2 + 0.3, 0]} castShadow><boxGeometry args={[sx, h, sz]} /><meshBasicMaterial colorWrite={false} depthWrite={false} /></mesh>
      </group>
      <group ref={simple}>
      {/* alas (shadharwan) dari balok putih miring */}
      <mesh position={[0, 0.25, 0]} scale={[sx + 1.1, 1, sz + 1.1]} castShadow receiveShadow>
        <cylinderGeometry args={[Math.SQRT1_2 * k, Math.SQRT1_2, 0.5, 4, 1, false, Math.PI / 4]} />
        <meshStandardMaterial color="#f1eee6" roughness={0.3} flatShading />
      </mesh>
      {/* badan: susunan balok hitam; garis sambungan digambar oleh gaya balok */}
      <mesh position={[0, h / 2 + y0, 0]} castShadow receiveShadow>
        <boxGeometry args={[sx, h, sz]} /><meshStandardMaterial color="#111113" roughness={0.42} />
      </mesh>
      {/* sabuk emas (hizam) dan deretan pelat emas di bawahnya */}
      <mesh position={[0, bandY, 0]} castShadow>
        <boxGeometry args={[sx + 0.26, 0.95, sz + 0.26]} /><meshStandardMaterial color={GOLD} metalness={0.35} roughness={0.32} />
      </mesh>
      <Inst items={plates}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color={GOLD} metalness={0.35} roughness={0.32} /></Inst>
      {/* tepi atap dan lantai atap putih */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[0, top + 0.2, s * (sz / 2 - 0.2)]} castShadow><boxGeometry args={[sx, 0.4, 0.4]} /><meshStandardMaterial color="#111113" roughness={0.42} /></mesh>
          <mesh position={[s * (sx / 2 - 0.2), top + 0.2, 0]} castShadow><boxGeometry args={[0.4, 0.4, sz - 0.8]} /><meshStandardMaterial color="#111113" roughness={0.42} /></mesh>
        </group>
      ))}
      <mesh position={[0, top + 0.03, 0]}><boxGeometry args={[sx - 0.8, 0.06, sz - 0.8]} /><meshStandardMaterial color="#e9e6de" roughness={0.3} userData={{ studs: true }} /></mesh>

      {/* pintu emas: bingkai, dua daun pintu dan ambang, tanpa tulisan */}
      <group position={[sx / 2, 2.15 + 1.55, doorZ]}>
        <mesh position={[0.05, 0, 0]} castShadow><boxGeometry args={[0.1, 3.6, 2.4]} /><meshStandardMaterial color="#9a7414" metalness={0.4} roughness={0.35} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} position={[0.13, 0, s * 0.49]} castShadow><boxGeometry args={[0.1, 3.1, 0.92]} /><meshStandardMaterial color="#e2b93b" metalness={0.45} roughness={0.28} emissive="#5a4208" emissiveIntensity={0.25} /></mesh>)}
        {[-1, 1].map((s) => <mesh key={s} position={[0.2, -0.1, s * 0.16]}><sphereGeometry args={[0.09, 10, 8]} /><meshStandardMaterial color="#9a7414" metalness={0.5} roughness={0.3} /></mesh>)}
        <mesh position={[0.12, -1.85, 0]}><boxGeometry args={[0.24, 0.3, 2.6]} /><meshStandardMaterial color="#e9e6de" roughness={0.3} /></mesh>
      </group>

      {/* Hajar Aswad dalam bingkai perak di sudut timur */}
      <group position={[sx / 2 + 0.05, 1.5, sz / 2 + 0.05]} rotation={[0, Math.PI / 4, 0]}>
        <mesh castShadow><torusGeometry args={[0.32, 0.13, 10, 24]} /><meshStandardMaterial color="#e3e6ea" metalness={0.9} roughness={0.2} userData={{ noBrick: true }} /></mesh>
        <mesh><sphereGeometry args={[0.2, 12, 10]} /><meshStandardMaterial color="#070707" roughness={0.5} userData={{ noBrick: true }} /></mesh>
      </group>
      {/* Rukun Yamani */}
      <mesh position={[-sx / 2 - 0.02, 1.4, sz / 2 + 0.02]} rotation={[0, Math.PI / 4, 0]}>
        <boxGeometry args={[0.5, 1.3, 0.5]} /><meshStandardMaterial color="#6f675a" roughness={0.6} />
      </mesh>
      {/* Mizab (talang emas) di atas Hijr Ismail */}
      <mesh position={[0, top - 0.05, -sz / 2 - 0.8]} castShadow>
        <boxGeometry args={[0.36, 0.28, 1.9]} /><meshStandardMaterial color="#e2b93b" metalness={0.5} roughness={0.25} />
      </mesh>

      {/* Hijr Ismail: dinding lengkung dari balok putih */}
      <mesh geometry={wall} position={[0, 0, hijrZ]} castShadow receiveShadow><meshStandardMaterial color="#f3efe6" roughness={0.3} /></mesh>
      </group>
      {/* lantai dan lampu Hijr Ismail: sama untuk kedua tingkat detail */}
      <mesh geometry={floor} position={[0, 0.04, hijrZ]} receiveShadow><meshStandardMaterial color="#e1dccd" roughness={0.3} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * a, HIJR.wallHeight, hijrZ - 0.35]}>
          <mesh position={[0, 0.08, 0]}><cylinderGeometry args={[0.2, 0.26, 0.16, 12]} /><meshStandardMaterial color={GOLD} metalness={0.4} roughness={0.3} /></mesh>
          <mesh position={[0, 0.6, 0]}><cylinderGeometry args={[0.06, 0.06, 0.9, 10]} /><meshStandardMaterial color={GOLD} metalness={0.4} roughness={0.3} userData={{ noBrick: true }} /></mesh>
          <mesh position={[0, 1.17, 0]}><cylinderGeometry args={[0.24, 0.1, 0.3, 12]} /><meshStandardMaterial color={GOLD} metalness={0.4} roughness={0.3} userData={{ noBrick: true }} /></mesh>
          <mesh position={[0, 1.42, 0]}><cylinderGeometry args={[0.16, 0.22, 0.2, 12]} /><meshStandardMaterial color="#2f8f57" roughness={0.3} emissive="#2f8f57" emissiveIntensity={0.25} userData={{ noBrick: true }} /></mesh>
        </group>
      ))}
    </RigidBody>
  )
}
