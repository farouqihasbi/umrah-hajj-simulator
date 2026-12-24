'use client'
import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { MAQAM, WORLD } from '../config/world'
import { Abraj } from './Abraj'
import { Maqam, TawafLamp } from './Kaaba'
import { HaramArches, HaramColumns, HaramEnvironment, HaramLighting, HaramMinarets, HaramPortico, MasjidilHaramMainBuilding } from './haram/Building'
import { HaramHallLamps } from './haram/Decor'
import { HaramFacilities } from './haram/Facilities'
import { HaramInterior, HaramInteriorSolids } from './haram/Interior'
import { HaramGates } from './haram/Gates'
import { MASJID_URL, partsOf } from './haram/InstLod'
import { HaramUpper } from './haram/Upper'
import { HaramFloor2 } from './haram/Floor2'
import { HaramInclines } from './haram/Inclines'
import { HaramEscalatorBlocks } from './haram/EscalatorBlocks'
import { HaramInnerEscalators } from './haram/InnerEscalators'
import { marbleTexture } from './textures'

/** pelataran Mataf: ubin marmer melingkar dari masjid.glb (dipotong pada poligon OSM), lampu awal tawaf, Maqam Ibrahim */
export function Mataf() {
  const { nodes } = useGLTF(MASJID_URL)
  const floor = useMemo(() => partsOf(nodes, 'lantai_mataf'), [nodes])
  return (
    <>
      {floor.map((m) => <mesh key={m.uuid} geometry={m.geometry} material={m.material} receiveShadow />)}
      <TawafLamp />
      <RigidBody type="fixed" colliders={false}>
        <group position={[MAQAM[0], 0, MAQAM[1]]}>
          <CylinderCollider args={[1.4, 1.1]} position={[0, 1.4, 0]} />
          <Maqam />
        </group>
      </RigidBody>
    </>
  )
}

/** Masjidil Haram pada skala asli: lantai dunia, Mataf, bangunan utama, tiang, lengkung, gerbang, menara, perluasan utara, Abraj Al-Bait */
export function Haram({ night = false }: { night?: boolean }) {
  const W = { w: WORLD.maxX - WORLD.minX, d: WORLD.maxZ - WORLD.minZ, cx: (WORLD.minX + WORLD.maxX) / 2, cz: (WORLD.minZ + WORLD.maxZ) / 2 }
  const marble = useMemo(() => { const t = marbleTexture(); t.repeat.set(W.w / 1.5, W.d / 1.5); return t }, [W.w, W.d])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[W.w / 2, 0.5, W.d / 2]} position={[W.cx, -0.5, W.cz]} />
        <CuboidCollider args={[W.w / 2, 10, 1]} position={[W.cx, 10, WORLD.minZ - 1]} />
        <CuboidCollider args={[W.w / 2, 10, 1]} position={[W.cx, 10, WORLD.maxZ + 1]} />
        <CuboidCollider args={[1, 10, W.d / 2]} position={[WORLD.minX - 1, 10, W.cz]} />
        <CuboidCollider args={[1, 10, W.d / 2]} position={[WORLD.maxX + 1, 10, W.cz]} />
        <mesh position={[W.cx, 0, W.cz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[W.w, W.d]} /><meshStandardMaterial map={marble} roughness={0.35} userData={{ brick: true }} />
        </mesh>
      </RigidBody>
      <Mataf />
      <MasjidilHaramMainBuilding night={night} />
      <HaramArches night={night} />
      <HaramPortico />
      <HaramUpper />
      <HaramFloor2 night={night} />
      <HaramInterior night={night} />
      <HaramInteriorSolids />
      <HaramHallLamps />
      <HaramInclines />
      <HaramEscalatorBlocks />
      <HaramInnerEscalators />
      <HaramColumns />
      <HaramGates />
      <HaramFacilities />
      <HaramMinarets />
      <HaramEnvironment />
      <HaramLighting night={night} />
      <Abraj night={night} />
    </>
  )
}
