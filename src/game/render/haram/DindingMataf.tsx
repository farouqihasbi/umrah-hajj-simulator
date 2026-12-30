'use client'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { DASAR_DINDING, DINDING, pilarMataf } from '../../config/dindingMataf'
import { matafScreenTexture } from '../textures'
import { KELOMPOK_DINDING, dindingMataf } from './dindingMatafGeo'

const H = (DINDING.awal - DASAR_DINDING) / 2
/** dinding lengkung besar di sekeliling Mataf, dari lantai Mataf sampai teras; pembatas tepinya sudah bertabrakan di LantaiMataf.tsx */
export function DindingMataf({ night = false }: { night?: boolean }) {
  const g = useMemo(() => ({ badan: KELOMPOK_DINDING.map(dindingMataf), pilar: pilarMataf(), pola: matafScreenTexture() }), [])
  useEffect(() => () => { g.pola.dispose(); for (const b of g.badan) for (const v of Object.values(b)) v.dispose() }, [g])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {g.pilar.map((p, i) => <CuboidCollider key={i} args={[p.hw, H, p.hd]} position={[p.x, DASAR_DINDING + H, p.z]} rotation={[0, p.ry, 0]} />)}
      </RigidBody>
      {g.badan.map((b, i) => (
        <group key={i}>
          <mesh geometry={b.polos} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.7} userData={{ sorot: 0.36 }} /></mesh>
          <mesh geometry={b.pola} castShadow receiveShadow><meshStandardMaterial vertexColors map={g.pola} alphaTest={0.35} side={THREE.DoubleSide} roughness={0.75} userData={{ sorot: 0.36 }} /></mesh>
          <mesh geometry={b.nyala}><meshBasicMaterial color={night ? '#fff0c8' : '#b9bdc4'} side={THREE.DoubleSide} /></mesh>
        </group>
      ))}
    </>
  )
}
