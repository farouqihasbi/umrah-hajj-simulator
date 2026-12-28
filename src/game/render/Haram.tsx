'use client'
import { useMemo } from 'react'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { diBasemen } from '../config/basemenFahd'
import { BASEMENT } from '../config/lantaiMataf'
import { MATAF_Y } from '../config/turunMataf'
import { MAQAM, WORLD } from '../config/world'
import { Abraj } from './Abraj'
import { Maqam, TawafLamp } from './Kaaba'
import { HaramArches, HaramColumns, HaramLighting, HaramMinarets, HaramPortico, MasjidilHaramMainBuilding } from './haram/Building'
import { HaramHallLamps } from './haram/Decor'
import { HaramFacilities } from './haram/Facilities'
import { HaramLayanan } from './haram/Layanan'
import { capGeo } from './haram/geo'
import { FLOOR } from './stoneStyle'
import { HaramInterior, HaramInteriorSolids } from './haram/Interior'
import { HaramGates } from './haram/Gates'
import { HaramFasad } from './haram/Fasad'
import { HaramUpper } from './haram/Upper'
import { HaramFloor2 } from './haram/Floor2'
import { TempatMinum } from './haram/TempatMinum'
import { HaramInclines } from './haram/Inclines'
import { HaramEscalatorBlocks } from './haram/EscalatorBlocks'
import { HaramPintuSayap } from './haram/PintuSayap'
import { HaramInnerEscalators } from './haram/InnerEscalators'
import { HaramLantaiMataf } from './haram/LantaiMataf'
import { HaramBasemenFahd } from './haram/BasemenFahd'
import { ShowIf } from './haram/MasaaUpper'
import { HaramAtap } from './haram/Atap'
import { KompleksUtara } from './haram/KompleksUtara'
import { HaramPerluasan } from './haram/Perluasan'
import { HaramVertikal } from './haram/Vertikal'

/** lantai Mataf: pelataran dan lorong beratap di sekelilingnya, satu bidang, dengan garis saf melingkar (config/saf.ts, digambar render/stoneStyle.ts), lampu awal tawaf, Maqam Ibrahim */
export function Mataf() {
  const floor = useMemo(() => capGeo(BASEMENT, [], 0.02), [])
  return (
    <>
      <mesh geometry={floor} receiveShadow><meshStandardMaterial {...FLOOR} userData={{ lantai: 'saf', sorot: 0.12 }} /></mesh>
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

const diAtas = (x: number, y: number, z: number) => !diBasemen(x, y, z)
/** Masjidil Haram pada skala asli: lantai dunia, Mataf, bangunan utama, tiang, lengkung, gerbang, menara, perluasan utara, Abraj Al-Bait */
export function Haram({ night = false }: { night?: boolean }) {
  const W = { w: WORLD.maxX - WORLD.minX, d: WORLD.maxZ - WORLD.minZ, cx: (WORLD.minX + WORLD.maxX) / 2, cz: (WORLD.minZ + WORLD.maxZ) / 2 }
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[W.w / 2, 10, 1]} position={[W.cx, 10, WORLD.minZ - 1]} />
        <CuboidCollider args={[W.w / 2, 10, 1]} position={[W.cx, 10, WORLD.maxZ + 1]} />
        <CuboidCollider args={[1, 10, W.d / 2]} position={[WORLD.minX - 1, 10, W.cz]} />
        <CuboidCollider args={[1, 10, W.d / 2]} position={[WORLD.maxX + 1, 10, W.cz]} />
      </RigidBody>
      <HaramLantaiMataf night={night} />
      <HaramBasemenFahd night={night} />
      <HaramInclines />
      <TempatMinum />
      <HaramVertikal />
      <HaramPintuSayap />
      {/* dari dalam basemen sayap tidak ada yang terlihat dari bangunan di atasnya; tabrakannya tetap ada */}
      <ShowIf when={diAtas}>
        <group position={[0, MATAF_Y, 0]}><Mataf /><HaramPortico /></group>
        <MasjidilHaramMainBuilding night={night} />
        <HaramArches night={night} />
        <HaramUpper />
        <HaramFloor2 night={night} />
        <HaramInterior night={night} />
        <HaramInteriorSolids />
        <HaramHallLamps />
        <HaramEscalatorBlocks />
        <HaramInnerEscalators />
        <HaramAtap />
        <HaramColumns />
        <HaramGates />
        <HaramFasad />
        <HaramFacilities />
        <HaramLayanan />
        <HaramMinarets />
        <HaramPerluasan night={night} />
        <KompleksUtara night={night} />
        <HaramLighting night={night} />
        <Abraj night={night} />
      </ShowIf>
    </>
  )
}
