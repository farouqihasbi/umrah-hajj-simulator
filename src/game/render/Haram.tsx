'use client'
import { useMemo } from 'react'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { MATAF_POLY } from '../config/haram'
import { BLACK_STONE, MAQAM, MATAF, START_ANGLE, WORLD } from '../config/world'
import { Abraj } from './Abraj'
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
  const lineLen = MATAF.outer - 8, lineMid = 8 + lineLen / 2
  const dir: [number, number] = [Math.cos(START_ANGLE), -Math.sin(START_ANGLE)]
  return (
    <>
      <mesh geometry={floor} receiveShadow><meshStandardMaterial map={tex} roughness={0.18} metalness={0.05} userData={{ brick: true }} /></mesh>
      <mesh position={[dir[0] * lineMid, 0.035, dir[1] * lineMid]} rotation={[0, START_ANGLE, 0]} receiveShadow>
        <boxGeometry args={[lineLen, 0.02, 0.4]} /><meshStandardMaterial color="#6b4a1f" roughness={0.6} />
      </mesh>
      <mesh position={[dir[0] * (MATAF.outer + 1), 2.2, dir[1] * (MATAF.outer + 1)]}>
        <boxGeometry args={[0.5, 4.4, 0.5]} /><meshStandardMaterial color="#1fbf5f" emissive="#1fbf5f" emissiveIntensity={0.9} />
      </mesh>
      <mesh position={[BLACK_STONE[0] * 1.02, 0.036, BLACK_STONE[1] * 1.02]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.7, 20]} /><meshStandardMaterial color="#6b4a1f" />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        <group position={[MAQAM[0], 0, MAQAM[1]]}>
          <CylinderCollider args={[1.4, 1.1]} position={[0, 1.4, 0]} />
          <mesh position={[0, 0.25, 0]} castShadow receiveShadow><cylinderGeometry args={[1.1, 1.2, 0.5, 20]} /><meshStandardMaterial color="#efe9db" roughness={0.5} /></mesh>
          <mesh position={[0, 1.5, 0]} castShadow><cylinderGeometry args={[0.8, 0.8, 2, 20]} /><meshStandardMaterial color="#e7c860" metalness={0.5} roughness={0.2} transparent opacity={0.8} /></mesh>
          <mesh position={[0, 2.5, 0]} castShadow><sphereGeometry args={[0.8, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#d9b23c" metalness={0.6} roughness={0.3} /></mesh>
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
