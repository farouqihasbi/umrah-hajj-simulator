'use client'
import { useMemo } from 'react'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { DEPAN_MINUM, LEBAR_MINUM, MINUM, POS_MINUM, RY_MINUM } from '../../config/tempatMinum'
import { tempatMinum } from './tempatMinumGeo'

/** tempat minum bermotif bintang di pelataran barat (config/tempatMinum.ts). Tabrakannya satu kotak termasuk pijakannya, supaya lansia tidak perlu naik pijakan untuk minum */
export function TempatMinum() {
  const g = useMemo(tempatMinum, []), d = (DEPAN_MINUM + MINUM.tebal / 2) / 2
  return (
    <group position={[POS_MINUM[0], 0, POS_MINUM[1]]} rotation={[0, RY_MINUM, 0]}>
      <RigidBody type="fixed" colliders={false}><CuboidCollider args={[LEBAR_MINUM / 2, MINUM.sandaran / 2, d]} position={[0, MINUM.sandaran / 2, d - MINUM.tebal / 2]} /></RigidBody>
      <mesh geometry={g.batu} castShadow receiveShadow><meshStandardMaterial color="#efece4" roughness={0.5} userData={{ noBrick: true, sorot: 0.42 }} /></mesh>
      <mesh geometry={g.cekung} receiveShadow><meshStandardMaterial color="#b9b4a8" roughness={0.6} userData={{ noBrick: true, sorot: 0.3 }} /></mesh>
      <mesh geometry={g.garis}><meshStandardMaterial color="#2b2c33" roughness={0.6} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} userData={{ noBrick: true }} /></mesh>
      <mesh geometry={g.logam}><meshStandardMaterial color="#8d9299" roughness={0.3} metalness={0.6} userData={{ noBrick: true }} /></mesh>
    </group>
  )
}
