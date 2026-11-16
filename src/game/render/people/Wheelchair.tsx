'use client'
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { wheelPose, type WheelLane } from '../../data/saiCrowd'
import { Character, SIT_VALUE } from '../Character'

/**
 * Jamaah berkursi roda dengan pendorongnya, bolak-balik di satu lajur lurus pada x tetap (data/saiCrowd.ts: `wheelPose`, fungsi murni dari waktu).
 * Menggambarkan kebutuhan aksesibilitas; tanpa tabrakan, jadi ditempatkan di jalur khusus kursi roda.
 */
export function WheelchairPilgrim({ lane }: { lane: WheelLane }) {
  const grp = useRef<THREE.Group>(null)
  const sit = useRef(SIT_VALUE), still = useRef(0), walk = useRef(lane.v)
  useFrame((state) => {
    const p = wheelPose(lane, state.clock.elapsedTime)
    if (grp.current) { grp.current.position.set(p.x, 0, p.z); grp.current.rotation.y = p.dir > 0 ? 0 : Math.PI }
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
