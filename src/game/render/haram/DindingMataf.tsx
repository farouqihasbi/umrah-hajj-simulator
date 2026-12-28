'use client'
import { useMemo } from 'react'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { DASAR_DINDING, DINDING, pilarMataf } from '../../config/dindingMataf'
import { KELOMPOK_DINDING, dindingMataf } from './dindingMatafGeo'

const H = (DINDING.awal - DASAR_DINDING) / 2
/** dinding lengkung besar di sekeliling Mataf, dari lantai Mataf sampai teras; pembatas tepinya sudah bertabrakan di LantaiMataf.tsx */
export function DindingMataf() {
  const g = useMemo(() => ({ badan: KELOMPOK_DINDING.map(dindingMataf), pilar: pilarMataf() }), [])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {g.pilar.map((p, i) => <CuboidCollider key={i} args={[p.hw, H, p.hd]} position={[p.x, DASAR_DINDING + H, p.z]} rotation={[0, p.ry, 0]} />)}
      </RigidBody>
      {g.badan.map((b, i) => <mesh key={i} geometry={b} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.7} userData={{ sorot: 0.36 }} /></mesh>)}
    </>
  )
}
