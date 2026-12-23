'use client'
import { useMemo } from 'react'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { MATAF_POLY } from '../config/haram'
import { MAQAM, WORLD } from '../config/world'
import { Abraj } from './Abraj'
import { Maqam, TawafLine } from './Kaaba'
import { HaramArches, HaramColumns, HaramEnvironment, HaramLighting, HaramMinarets, MasjidilHaramMainBuilding } from './haram/Building'
import { HaramHallFloor, HaramHallLamps } from './haram/Decor'
import { HaramFacilities } from './haram/Facilities'
import { HaramPrayerZones } from './haram/PrayerZones'
import { HaramGates } from './haram/Gates'
import { capGeo } from './haram/geo'
import { HaramUpper } from './haram/Upper'
import { HaramFloor2 } from './haram/Floor2'
import { HaramInclines } from './haram/Inclines'
import { marbleTexture, matafFloorTexture } from './textures'

/** pelataran Mataf: bentuk poligon dari OSM, lantai marmer dengan sambungan melingkar, garis awal tawaf, Maqam Ibrahim */
export function Mataf() {
  const floor = useMemo(() => capGeo(MATAF_POLY, [], 0.02), [])
  const tex = useMemo(matafFloorTexture, [])
  return (
    <>
      <mesh geometry={floor} receiveShadow><meshStandardMaterial map={tex} roughness={0.18} metalness={0.05} userData={{ brick: true }} /></mesh>
      <TawafLine />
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
      <HaramUpper />
      <HaramFloor2 night={night} />
      <HaramHallFloor />
      <HaramHallLamps night={night} />
      <HaramInclines />
      <HaramColumns />
      <HaramGates />
      <HaramFacilities />
      <HaramPrayerZones />
      <HaramMinarets night={night} />
      <HaramEnvironment />
      <HaramLighting night={night} />
      <Abraj night={night} />
    </>
  )
}
