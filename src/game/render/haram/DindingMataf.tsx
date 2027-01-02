'use client'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { DASAR_DINDING, DINDING, pilarMataf } from '../../config/dindingMataf'
import { dindingMatafTertutup } from '../../config/ruangDasar'
import { matafScreenTexture } from '../textures'
import { KELOMPOK_DINDING, dindingMataf } from './dindingMatafGeo'

/** jarak kamera (m) ke satu kelompok sisi sebelum bentuk ringannya dipakai */
const JAUH = 62
const H = (DINDING.awal - DASAR_DINDING) / 2
/** dinding lengkung besar di sekeliling Mataf, dari lantai Mataf sampai teras; pembatas tepinya sudah bertabrakan di LantaiMataf.tsx */
export function DindingMataf({ night = false }: { night?: boolean }) {
  const g = useMemo(() => ({ badan: KELOMPOK_DINDING.flatMap((k) => [false, true].map((ringan) => { const b = dindingMataf(k, ringan); b.polos.computeBoundingBox(); return { ...b, ringan, kotak: b.polos.boundingBox! } })), pilar: pilarMataf(), pola: matafScreenTexture() }), [])
  useEffect(() => () => { g.pola.dispose(); for (const b of g.badan) for (const v of [b.polos, b.pola, b.nyala]) v.dispose() }, [g])
  const ref = useRef<(THREE.Group | null)[]>([])
  // dari jauh dipakai bentuk ringannya; di luar jangkauan peta bayangan (InstLod.tsx, 140 m) tidak ikut digambar di sana
  useFrame(({ camera }) => { const c = camera.position, tutup = dindingMatafTertutup(c.x, c.y, c.z); g.badan.forEach((b, i) => {
    const o = ref.current[i]; if (!o) return
    const d = b.kotak.distanceToPoint(camera.position); o.visible = !tutup && d > JAUH === b.ringan
    if (o.visible) for (const m of o.children.slice(0, 2)) m.castShadow = d < 110
  }) })
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {g.pilar.map((p, i) => <CuboidCollider key={i} args={[p.hw, H, p.hd]} position={[p.x, DASAR_DINDING + H, p.z]} rotation={[0, p.ry, 0]} />)}
      </RigidBody>
      {g.badan.map((b, i) => (
        <group key={i} ref={(o) => { ref.current[i] = o }}>
          <mesh geometry={b.polos} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.7} userData={{ sorot: 0.36 }} /></mesh>
          <mesh geometry={b.pola} castShadow receiveShadow><meshStandardMaterial vertexColors map={g.pola} alphaTest={0.35} side={THREE.DoubleSide} roughness={0.75} userData={{ sorot: 0.36 }} /></mesh>
          <mesh geometry={b.nyala}><meshBasicMaterial color={night ? '#fff0c8' : '#b9bdc4'} side={THREE.DoubleSide} /></mesh>
        </group>
      ))}
    </>
  )
}
