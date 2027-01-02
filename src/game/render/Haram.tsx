'use client'
import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { diBasemen } from '../config/basemenFahd'
import { BASEMENT } from '../config/lantaiMataf'
import { MATAF_Y } from '../config/turunMataf'
import { MAQAM } from '../config/world'
import { tembokDunia } from '../config/pelataranUtara'
import { Abraj } from './Abraj'
import { KAABA_URL, Maqam, TawafLamp } from './Kaaba'
import { LorongMataf } from './haram/LorongMataf'
import { HaramArches, HaramColumns, HaramLighting, HaramMinarets, HaramPortico, MasjidilHaramMainBuilding } from './haram/Building'
import { HaramHallLamps } from './haram/Decor'
import { HaramFacilities } from './haram/Facilities'
import { HaramLayanan } from './haram/Layanan'
import { capGeo } from './haram/geo'
import { FLOOR } from './stoneStyle'
import { HaramInterior, HaramInteriorSolids } from './haram/Interior'
import { HaramGates } from './haram/Gates'
import { MASAA_URL, MASJID_URL } from './haram/InstLod'
import { HaramFasad } from './haram/Fasad'
import { HaramUpper } from './haram/Upper'
import { HaramFloor2 } from './haram/Floor2'
import { TempatMinum } from './haram/TempatMinum'
import { HaramInclines } from './haram/Inclines'
import { MezaninFahd } from './haram/Mezanin'
import { HaramEscalatorBlocks } from './haram/EscalatorBlocks'
import { HaramPintuSayap } from './haram/PintuSayap'
import { HaramInnerEscalators } from './haram/InnerEscalators'
import { JamaahAtap, JamaahLantaiAtas, JamaahLantaiDasar } from './haram/JamaahDuduk'
import { HaramLantaiMataf } from './haram/LantaiMataf'
import { HaramBasemenFahd } from './haram/BasemenFahd'
import { ShowIf } from './haram/MasaaUpper'
import { HaramAtap } from './haram/Atap'
import { PelataranUtara } from './haram/PelataranUtara'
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
/** unduh serentak berkas awal kawasan Haram; dimulai saat kawasannya digambar, supaya Madinah dan bandara tidak ikut mengunduhnya */
const muatHaram = () => { for (const u of [MASJID_URL, MASAA_URL, KAABA_URL]) useGLTF.preload(u) }
/** Masjidil Haram pada skala asli: lantai dunia, Mataf, bangunan utama, tiang, lengkung, gerbang, menara, perluasan utara, Abraj Al-Bait */
export function Haram({ night = false }: { night?: boolean }) {
  muatHaram()
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {tembokDunia().map((t, i) => <CuboidCollider key={i} args={[t.hx, 10, t.hz]} position={[t.x, 10, t.z]} />)}
      </RigidBody>
      <HaramLantaiMataf night={night} />
      <HaramBasemenFahd night={night} />
      <HaramInclines />
      <MezaninFahd />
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
        <JamaahLantaiDasar /><JamaahLantaiAtas /><JamaahAtap />
        <HaramHallLamps />
        <HaramEscalatorBlocks />
        <HaramInnerEscalators />
        <HaramAtap />
        <HaramColumns />
        <LorongMataf night={night} />
        <HaramGates />
        <HaramFasad />
        <HaramFacilities />
        <HaramLayanan />
        <HaramMinarets />
        <HaramPerluasan night={night} />
        <KompleksUtara night={night} />
        <PelataranUtara />
        <HaramLighting night={night} />
        <Abraj night={night} />
      </ShowIf>
    </>
  )
}
