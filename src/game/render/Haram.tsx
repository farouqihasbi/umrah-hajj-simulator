'use client'
import { useMemo } from 'react'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { MATAF_POLY } from '../config/haram'
import { MAQAM, WORLD } from '../config/world'
import { Abraj } from './Abraj'
import { Maqam, TawafLamp } from './Kaaba'
import { HaramArches, HaramColumns, HaramEnvironment, HaramLighting, HaramMinarets, HaramPortico, MasjidilHaramMainBuilding } from './haram/Building'
import { HaramHallLamps } from './haram/Decor'
import { HaramFacilities } from './haram/Facilities'
import { capGeo } from './haram/geo'
import { FLOOR } from './stoneStyle'
import { HaramInterior, HaramInteriorSolids } from './haram/Interior'
import { HaramGates } from './haram/Gates'
import { HaramUpper } from './haram/Upper'
import { HaramFloor2 } from './haram/Floor2'
import { HaramInclines } from './haram/Inclines'
import { HaramEscalatorBlocks } from './haram/EscalatorBlocks'
import { HaramInnerEscalators } from './haram/InnerEscalators'
import { HaramAtap } from './haram/Atap'
import { HaramVertikal } from './haram/Vertikal'

/** pelataran Mataf (poligon OSM) dengan garis saf melingkar (config/saf.ts, digambar render/stoneStyle.ts), lampu awal tawaf, Maqam Ibrahim */
export function Mataf() {
  const floor = useMemo(() => capGeo(MATAF_POLY, [], 0.02), [])
  return (
    <>
      <mesh geometry={floor} receiveShadow><meshStandardMaterial {...FLOOR} userData={{ lantai: 'saf' }} /></mesh>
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
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[W.w / 2, 0.5, W.d / 2]} position={[W.cx, -0.5, W.cz]} />
        <CuboidCollider args={[W.w / 2, 10, 1]} position={[W.cx, 10, WORLD.minZ - 1]} />
        <CuboidCollider args={[W.w / 2, 10, 1]} position={[W.cx, 10, WORLD.maxZ + 1]} />
        <CuboidCollider args={[1, 10, W.d / 2]} position={[WORLD.minX - 1, 10, W.cz]} />
        <CuboidCollider args={[1, 10, W.d / 2]} position={[WORLD.maxX + 1, 10, W.cz]} />
        <mesh position={[W.cx, 0, W.cz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[W.w, W.d]} /><meshStandardMaterial {...FLOOR} userData={{ lantai: 'pelataran' }} />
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
      <HaramVertikal />
      <HaramAtap />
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
