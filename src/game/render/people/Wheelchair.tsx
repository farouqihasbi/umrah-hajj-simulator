'use client'
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { Character, SIT_VALUE } from '../Character'

/**
 * Jamaah berkursi roda dengan pendorongnya, bolak-balik di satu jalur lurus (z0 ke z1) pada x tetap.
 * Menggambarkan kebutuhan aksesibilitas; tanpa tabrakan, jadi ditempatkan di jalur khusus kursi roda.
 */
export function WheelchairPilgrim({ x, z0, z1, start = 0, v = 1.15 }: { x: number; z0: number; z1: number; start?: number; v?: number }) {
  const grp = useRef<THREE.Group>(null)
  const st = useRef({ z: z0 + (z1 - z0) * start, dir: 1 })
  const sit = useRef(SIT_VALUE), still = useRef(0), walk = useRef(v)
  useFrame((_, dt) => {
    const s = st.current, lo = Math.min(z0, z1), hi = Math.max(z0, z1)
    s.z += s.dir * v * Math.min(dt, 0.05)
    if (s.z > hi) { s.z = hi; s.dir = -1 } else if (s.z < lo) { s.z = lo; s.dir = 1 }
    if (grp.current) { grp.current.position.set(x, 0, s.z); grp.current.rotation.y = s.dir > 0 ? 0 : Math.PI }
  })
  const metal = <meshStandardMaterial color="#8a8f96" metalness={0.6} roughness={0.35} />
  return (
    <group ref={grp}>
      {/* kursi roda */}
      <mesh position={[0, 0.47, 0.05]}><boxGeometry args={[0.46, 0.05, 0.44]} /><meshStandardMaterial color="#22303c" roughness={0.8} /></mesh>
      <mesh position={[0, 0.78, -0.18]}><boxGeometry args={[0.46, 0.6, 0.04]} /><meshStandardMaterial color="#22303c" roughness={0.8} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.27, 0.3, -0.06]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.28, 0.02, 6, 20]} />{metal}</mesh>
          <mesh position={[s * 0.22, 0.09, 0.36]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.07, 0.02, 6, 12]} />{metal}</mesh>
          <mesh position={[s * 0.24, 1.02, -0.26]} rotation={[0.3, 0, 0]}><cylinderGeometry args={[0.012, 0.012, 0.3, 6]} />{metal}</mesh>
        </group>
      ))}
      <mesh position={[0, 0.16, 0.42]}><boxGeometry args={[0.4, 0.02, 0.14]} />{metal}</mesh>
      <group position={[0, 0.06, -0.02]}><Character speed={still} outfit="ihram" pray={sit} /></group>
      {/* pendorong */}
      <group position={[0, 0, -0.75]}><Character speed={walk} outfit="ihram" /></group>
    </group>
  )
}
