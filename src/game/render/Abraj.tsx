'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import type { Bx } from '../config/madinah'
import { ABRAJ, ABRAJ_TOWERS, CLOCK_TOWER } from '../config/world'
import { mergeBoxes } from './madinah/geometry'
import { Plaque, Sign } from './madinah/parts'
import { facadeLights, facadeTexture } from './textures'

/** Kompleks Abraj Al-Bait dilihat dari pelataran: podium, enam menara hotel, dan Menara Jam (ukuran perkiraan) */
export function Abraj({ night = false }: { night?: boolean }) {
  const A = ABRAJ, C = CLOCK_TOWER
  const geo = useMemo(() => {
    const list: Bx[] = [
      { x: (A.x0 + A.x1) / 2, z: (A.z0 + A.z1) / 2, w: A.x1 - A.x0, d: A.z1 - A.z0, h: A.h, color: '#eadbb4' },
      ...ABRAJ_TOWERS.map((t) => ({ x: t.x, z: t.z, w: t.w, d: t.w, h: t.h, color: '#e2d2a8' })),
      { x: C.x, z: C.z, w: C.w, d: C.w, h: C.h, color: '#d9c797' },
    ]
    return mergeBoxes(list)
  }, [A, C])
  const wall = useMemo(() => new THREE.MeshStandardMaterial({ map: facadeTexture(), emissiveMap: facadeLights(), emissive: new THREE.Color('#ffd9a0'), emissiveIntensity: night ? 1.1 : 0, vertexColors: true, roughness: 0.5, userData: { brick: true } }), [night])
  const door = (x: number, lines: string[]) => (
    <group key={x}>
      <mesh position={[x, 3, A.z0 - 0.08]} rotation={[0, Math.PI, 0]}><planeGeometry args={[12, 6]} /><meshStandardMaterial color="#231a12" roughness={0.5} /></mesh>
      <mesh position={[x, 6.4, A.z0 - 1.2]}><boxGeometry args={[16, 0.5, 3]} /><meshStandardMaterial color="#D4A646" metalness={0.4} roughness={0.4} /></mesh>
      <Plaque lines={lines} position={[x, 9.4, A.z0 - 0.1]} ry={Math.PI} width={16} />
    </group>
  )
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[(A.x1 - A.x0) / 2, 10, (A.z1 - A.z0) / 2]} position={[(A.x0 + A.x1) / 2, 10, (A.z0 + A.z1) / 2]} />
      </RigidBody>
      <mesh geometry={geo.walls} material={wall} castShadow receiveShadow />
      <mesh geometry={geo.roofs} receiveShadow><meshStandardMaterial vertexColors roughness={0.45} userData={{ studs: true }} /></mesh>
      {/* kepala Menara Jam */}
      {/* Menara Jam: bantalan, blok jam dengan empat muka, menara sudut, mahkota, permata kaca dan bulan sabit */}
      <mesh position={[C.x, C.h + 3, C.z]} castShadow><boxGeometry args={[C.w + 16, 6, C.w + 16]} /><meshStandardMaterial color="#a8894a" roughness={0.4} /></mesh>
      <mesh position={[C.x, C.h + 41, C.z]} castShadow><boxGeometry args={[C.w + 8, 70, C.w + 8]} /><meshStandardMaterial color="#b79a58" roughness={0.4} /></mesh>
      {[0, 1, 2, 3].map((i) => {
        const a = (i * Math.PI) / 2, r = C.w / 2 + 4.3
        return (
          <group key={i} position={[C.x + Math.sin(a) * r, C.h + 41, C.z + Math.cos(a) * r]} rotation={[0, a, 0]}>
            <mesh><circleGeometry args={[27, 48]} /><meshStandardMaterial color="#f6f1df" emissive="#f6f1df" emissiveIntensity={night ? 1 : 0.2} userData={{ noBrick: true }} /></mesh>
            <mesh position={[0, 0, 0.1]}><ringGeometry args={[24.5, 27, 48]} /><meshStandardMaterial color="#2f6b46" emissive="#2f6b46" emissiveIntensity={night ? 0.8 : 0} userData={{ noBrick: true }} /></mesh>
            <mesh position={[0, 8, 0.2]}><boxGeometry args={[1.6, 18, 0.2]} /><meshStandardMaterial color="#1c1b19" userData={{ noBrick: true }} /></mesh>
            <mesh position={[5.5, 0, 0.2]} rotation={[0, 0, Math.PI / 2]}><boxGeometry args={[1.6, 12, 0.2]} /><meshStandardMaterial color="#1c1b19" userData={{ noBrick: true }} /></mesh>
          </group>
        )
      })}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => (
        <group key={`${sx}${sz}`} position={[C.x + sx * (C.w / 2 + 6), C.h + 76, C.z + sz * (C.w / 2 + 6)]}>
          <mesh position={[0, 7, 0]} castShadow><cylinderGeometry args={[5, 5, 14, 12]} /><meshStandardMaterial color="#b79a58" roughness={0.4} /></mesh>
          <mesh position={[0, 14, 0]}><sphereGeometry args={[5.4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#D4A646" metalness={0.4} roughness={0.35} /></mesh>
        </group>
      ))}
      <mesh position={[C.x, C.h + 76 + 14, C.z]} castShadow><boxGeometry args={[C.w - 14, 28, C.w - 14]} /><meshStandardMaterial color="#a8894a" roughness={0.4} /></mesh>
      <mesh position={[C.x, C.h + 104 + 10, C.z]}><cylinderGeometry args={[11, 16, 20, 8]} /><meshStandardMaterial color="#6fc3c9" metalness={0.2} roughness={0.15} emissive="#6fc3c9" emissiveIntensity={night ? 0.7 : 0.1} flatShading userData={{ noBrick: true }} /></mesh>
      <mesh position={[C.x, C.h + 124 + 30, C.z]}><coneGeometry args={[7, 60, 8]} /><meshStandardMaterial color="#D4A646" metalness={0.4} roughness={0.35} /></mesh>
      <mesh position={[C.x, C.h + 196, C.z]} rotation={[0, Math.PI / 2, Math.PI * 0.78]}><torusGeometry args={[10, 2, 8, 24, Math.PI * 1.45]} /><meshStandardMaterial color="#e7c860" metalness={0.5} roughness={0.3} userData={{ noBrick: true }} /></mesh>
      {door(A.mallDoor, ['ABRAJ AL-BAIT MALL', 'أبراج البيت'])}
      {door(A.hotelDoor, ['PULLMAN ZAMZAM', 'لوبي الفندق'])}
      <Sign lines={['Menara Jam Makkah']} position={[C.x, A.h + 14, A.z0 - 6]} width={18} />
      <Sign lines={['Menara ZamZam']} position={[-137, A.h + 30, A.z0 - 6]} width={14} />
    </>
  )
}
