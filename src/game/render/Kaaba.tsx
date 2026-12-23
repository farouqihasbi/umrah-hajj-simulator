'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { HIJR, KAABA } from '../config/world'
import { clothMaterial, clothWall, doorPanelTexture, hizamTexture, panelTexture } from './kiswah'

/**
 * Ka'bah beserta Hijr Ismail (seluruhnya dari kode, tanpa berkas model): kain kiswah hitam yang jatuh bergelombang, sabuk dan hiasan emas
 * berpola geometris (tanpa tulisan, lihat render/kiswah.ts), pintu emas, Hajar Aswad, Rukun Yamani, Mizab, dan alas marmer.
 * Sumbu lokal: +x = dinding timur laut (pintu), +z = dinding tenggara, sudut (+x,+z) = Hajar Aswad,
 * sudut (-x,+z) = Rukun Yamani, -z = dinding barat laut (Mizab dan Hijr Ismail).
 */
const GOLD = '#D4A646'
/** letak hiasan di bawah sabuk (pecahan panjang dinding) dan lebarnya (m) */
const PANELS: [number, number][] = [[-0.36, 1.7], [-0.12, 1.7], [0.12, 1.7], [0.36, 1.7]]

export function Kaaba() {
  const { sizeX: sx, sizeZ: sz, height: h } = KAABA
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
  const y0 = 0.3, bandY = y0 + h * 0.70, top = y0 + h
  const kis = useMemo(() => {
    const belt = hizamTexture(), beltZ = belt.clone(); belt.repeat.set(3, 1); beltZ.repeat.set(3.5, 1); beltZ.needsUpdate = true
    // benang emas menonjol: gambar yang sama dipakai sebagai peta tonjolan
    const thread = (t: THREE.Texture) => { const m = new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 1.6, roughness: 0.42, metalness: 0.45, emissive: '#5a4208', emissiveIntensity: 0.18, emissiveMap: t }); m.userData.noBrick = true; return m }
    const door = doorPanelTexture()
    return {
      cloth: clothMaterial(), wallX: clothWall(sx, h, 1.3), wallZ: clothWall(sz, h, 4.1), beltX: thread(belt), beltZ: thread(beltZ), panel: thread(panelTexture()),
      door: (() => { const m = thread(door); m.metalness = 0.7; m.roughness = 0.3; m.emissiveIntensity = 0.3; return m })(),
    }
  }, [sx, sz, h])
  /** empat sisi: putaran, setengah tebal, panjang, geometri kain, bahan sabuk */
  const sides = [
    { ry: 0, off: sz / 2, len: sx, geo: kis.wallX, belt: kis.beltX }, { ry: Math.PI, off: sz / 2, len: sx, geo: kis.wallX, belt: kis.beltX },
    { ry: Math.PI / 2, off: sx / 2, len: sz, geo: kis.wallZ, belt: kis.beltZ }, { ry: -Math.PI / 2, off: sx / 2, len: sz, geo: kis.wallZ, belt: kis.beltZ },
  ]
  const doorZ = sz / 2 - 2.95
  return (
    <RigidBody type="fixed" colliders={false} rotation={[0, KAABA.yaw, 0]}>
      <CuboidCollider args={[sx / 2 + 0.5, h / 2, sz / 2 + 0.5]} position={[0, h / 2, 0]} />
      <CuboidCollider args={[a + T / 2, 1.5, hijrDepth / 2]} position={[0, 1.5, -sz / 2 - hijrDepth / 2]} />

      {/* alas (shadharwan) marmer miring */}
      <mesh position={[0, 0.25, 0]} scale={[sx + 1.1, 1, sz + 1.1]} castShadow receiveShadow>
        <cylinderGeometry args={[Math.SQRT1_2 * k, Math.SQRT1_2, 0.5, 4, 1, false, Math.PI / 4]} />
        <meshStandardMaterial color="#f1eee6" roughness={0.3} flatShading />
      </mesh>
      {/* badan (menjatuhkan bayangan) dan empat lembar kain di luarnya */}
      <mesh position={[0, h / 2 + y0, 0]} castShadow material={kis.cloth}><boxGeometry args={[sx, h, sz]} /></mesh>
      {sides.map((q, i) => (
        <group key={i} rotation={[0, q.ry, 0]}>
          <mesh geometry={q.geo} material={kis.cloth} position={[0, y0, q.off]} receiveShadow />
          <mesh position={[0, bandY, q.off + 0.085]} material={q.belt}><boxGeometry args={[q.len + 0.17, 0.95, 0.09]} /></mesh>
          {PANELS.map(([f, w]) => <mesh key={f} position={[f * q.len, bandY - 1.15, q.off + 0.085]} material={kis.panel}><boxGeometry args={[w, 0.85, 0.05]} /></mesh>)}
        </group>
      ))}
      {/* tepi atap berlapis kain dan lantai atap marmer */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[0, top + 0.2, s * (sz / 2 - 0.2)]} castShadow material={kis.cloth}><boxGeometry args={[sx + 0.08, 0.4, 0.48]} /></mesh>
          <mesh position={[s * (sx / 2 - 0.2), top + 0.2, 0]} castShadow material={kis.cloth}><boxGeometry args={[0.48, 0.4, sz - 0.8]} /></mesh>
        </group>
      ))}
      <mesh position={[0, top + 0.03, 0]}><boxGeometry args={[sx - 0.8, 0.06, sz - 0.8]} /><meshStandardMaterial color="#e9e6de" /></mesh>

      {/* pintu emas: bingkai, dua daun pintu dan ambang, tanpa tulisan */}
      <group position={[sx / 2, 2.15 + 1.55, doorZ]}>
        <mesh position={[0.1, 0, 0]} castShadow><boxGeometry args={[0.2, 3.6, 2.4]} /><meshStandardMaterial color="#9a7414" metalness={0.4} roughness={0.35} /></mesh>
        <mesh position={[0.17, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow material={kis.door}><boxGeometry args={[1.94, 3.1, 0.12]} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} position={[0.27, -0.1, s * 0.16]}><sphereGeometry args={[0.09, 10, 8]} /><meshStandardMaterial color="#9a7414" metalness={0.5} roughness={0.3} /></mesh>)}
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

      {/* Hijr Ismail: dinding lengkung marmer */}
      <mesh geometry={wall} position={[0, 0, hijrZ]} castShadow receiveShadow><meshStandardMaterial color="#f3efe6" roughness={0.3} /></mesh>
      {/* lantai dan lampu Hijr Ismail */}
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
