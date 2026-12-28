'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { MAIN_OUTER, inPoly } from '../../config/haram'
import { padatUtara, pelataranUtara } from '../../config/kompleksUtara'
import { inKa } from '../../config/perluasan'
import { FLOOR } from '../stoneStyle'
import { capGeo } from './geo'
import { ShowIf } from './MasaaUpper'
import { bagianUtara } from './kompleksUtaraGeo'

/** dari dalam masjid lama, dari atapnya, dari dalam perluasan, dan dari pelataran selatan kompleks ini tertutup gedung perluasan */
export const utaraTampak = (x: number, y: number, z: number) => !(z > 150 || inPoly(x, z, MAIN_OUTER) || (y < 34 && inKa(x, z)))

/** kompleks bertingkat di utara Perluasan Raja Abdullah (config/kompleksUtara.ts); belum bisa dimasuki */
export function KompleksUtara({ night }: { night: boolean }) {
  const g = useMemo(() => ({ bagian: bagianUtara().map((b) => ({ badan: b.badan.geometri(), kaca: b.kaca.geometri() })), padat: padatUtara(), lantai: capGeo(pelataranUtara(), [], -0.03) }), [])
  const bahan = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, userData: { sorot: 0.34 } }), [])
  const kaca = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.1, emissive: new THREE.Color('#ffcf8a'), emissiveIntensity: night ? 0.13 : 0, userData: { noBrick: true } }), [night])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {g.padat.map((p, i) => <CuboidCollider key={i} args={[p.hw, p.h / 2, p.hd]} position={[p.x, p.h / 2, p.z]} rotation={[0, p.ry, 0]} />)}
      </RigidBody>
      <ShowIf when={utaraTampak}>
        <mesh geometry={g.lantai} receiveShadow><meshStandardMaterial {...FLOOR} userData={{ lantai: 'pelataran', sorot: 0.26 }} /></mesh>
        {g.bagian.map((b, i) => <group key={i}><mesh geometry={b.badan} material={bahan} castShadow={i < 4} receiveShadow /><mesh geometry={b.kaca} material={kaca} /></group>)}
      </ShowIf>
    </>
  )
}
