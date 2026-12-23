'use client'
import { TIME_INFO, crowdAt, timeInfo } from '../../config/timeOfDay'
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider, Physics, RigidBody } from '@react-three/rapier'
import { MK_STOP } from '../../config/makkahSites'
import { MK_GUIDE } from '../../data/ziarahMk'
import { MD_GUIDE } from '../../data/ziarahMd'
import { Sign } from './parts'
import type * as THREE from 'three'
import { playerPos } from '../../input/input'
import { useGame, type TimeOfDay } from '../../state/store'
import { QUALITY } from '../../state/store'
import { Crowd } from '../Crowd'
import { Haram } from '../Haram'
import { Kaaba } from '../Kaaba'
import { AUTOPILOT } from '../Player'
import { SkyLight } from '../SkyLight'
import { Masaa } from '../Masaa'
import { Mall } from '../makkah/Mall'
import { ZLobby, ZRoom } from '../makkah/ZamzamHotel'
import { Airport } from '../transit/Airport'
import { BusRide } from '../transit/BusRide'
import { Station } from '../transit/Station'
import { TrainRide } from '../transit/TrainRide'
import { City } from './City'
import { MadinahPlayer } from './MadinahPlayer'
import { Nabawi } from './Nabawi'
import { Guide } from './Quba'
import { Kamar, Koridor, Site } from './Sites'
import { TourGroup } from './TourGroup'
import { LedGroup } from './LedGroup'
import { PartyNpcs } from '../people/PartyNpcs'
import { RoomingDriver } from '../people/RoomingDriver'
import { ROOMING } from '../../logic/rooming'
import { LED_MEMBER_IDS, TRAVEL_GROUP } from '../../data/npc'
import { H1 } from '../../data/hari1'
import { HOTELS } from '../../data/hotels'
import { MW_MEMBERS } from '../../data/mw'
import { TL, TL_JOIN_AFTER, TL_MEMBERS, TL_STRAGGLER } from '../../data/tl'
import { Character } from '../Character'
import { INTERIOR } from '../../data/interior'
import { MUTAWWIF_LOOK, TOURLEADER_LOOK } from '../people/look'

const TL_LATE = { index: TL_STRAGGLER, at: TL.straggler, after: TL_JOIN_AFTER }
const STILL = { current: 0 }
/** NPC rombongan yang sudah digambar misi itu sendiri: Tour Leader di lobi (bab miqat), mutawwif di tepi Mataf (bab Mengenal Masjidil Haram) */
const PARTY_SKIP: Record<string, string[]> = { interior: [TRAVEL_GROUP.mutawwifId] }
import { NavTrail } from '../NavTrail'

const SKY = TIME_INFO

/** halte bus ziarah sejarah di pelataran depan hotel Tower Zamzam (Expansion Pack modul 3): papan dan bus yang diparkir */
function MakkahBusStop() {
  const [bx, bz] = MK_STOP.bus
  return (
    <>
      <RigidBody type="fixed" colliders={false} position={[bx, 0, bz]}>
        <CuboidCollider args={[5.5, 1.8, 1.3]} position={[0, 1.8, 0]} />
        <mesh position={[0, 1.95, 0]} castShadow><boxGeometry args={[11, 3.1, 2.6]} /><meshStandardMaterial color="#f4f1e8" roughness={0.5} /></mesh>
        <mesh position={[0, 2.5, 0]}><boxGeometry args={[10.4, 1, 2.64]} /><meshStandardMaterial color="#22303c" metalness={0.5} roughness={0.2} /></mesh>
        <mesh position={[0, 1.2, 0]}><boxGeometry args={[11.02, 0.3, 2.65]} /><meshStandardMaterial color="#2f6b46" /></mesh>
      </RigidBody>
      <Sign lines={['HALTE BUS ZIARAH', 'Jabal Nur · Jabal Tsur']} position={[MK_STOP.at[0], 5, MK_STOP.at[1] + 2.5]} width={8} />
    </>
  )
}

/** langit, matahari yang mengikuti pemain, dan cahaya lingkungan sesuai waktu */
function Atmosphere({ tod, shadows }: { tod: TimeOfDay; shadows: boolean }) {
  const sun = useRef<THREE.DirectionalLight>(null), lamp = useRef<THREE.PointLight>(null)
  const k = SKY[tod], env = useGame((s) => s.quality !== 'low') && !AUTOPILOT
  useFrame(({ camera: c }) => {
    const l = sun.current
    if (l) { l.position.set(playerPos.x + k.dir[0], k.dir[1], playerPos.z + k.dir[2]); l.target.position.set(playerPos.x, 0, playerPos.z); l.target.updateMatrixWorld() }
    lamp.current?.position.set(playerPos.x + (c.position.x - playerPos.x) * 0.8, 7.5, playerPos.z + (c.position.z - playerPos.z) * 0.8)
  })
  return (
    <>
      <color attach="background" args={[k.bg]} />
      <fog attach="fog" args={[k.bg, 160, 1100]} />
      <hemisphereLight args={[k.bg, k.ground, k.hemi * (env ? 0.62 : 1)]} />
      {env && <SkyLight sky={k.bg} ground={k.ground} sun={k.sun} dir={k.dir} power={0.5 * Math.min(1, k.hemi)} />}
      <directionalLight ref={sun} intensity={k.power} color={k.sun} castShadow={shadows}
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.14}
        shadow-camera-left={-80} shadow-camera-right={80} shadow-camera-top={80} shadow-camera-bottom={-80} shadow-camera-near={5} shadow-camera-far={300} />
      {/* cahaya pengisi tanpa bayangan dari arah berlawanan, supaya sisi teduh tidak kelabu */}
      <directionalLight position={[-k.dir[0], 50, -k.dir[2]]} intensity={k.power * (env ? 0.18 : 0.35)} color="#eaf2ff" />
      {/* malam: cahaya lampu jalan di sekitar pemain */}
      <pointLight ref={lamp} intensity={k.dark ? 60 : tod === 'magrib' ? 25 : 0} distance={60} decay={1.4} color="#ffe2a8" />
    </>
  )
}

export function MadinahWorld({ shadows, crowd }: { shadows: boolean; crowd: number }) {
  const zone = useGame((s) => s.zone)
  const tod = useGame((s) => s.tod)
  const runId = useGame((s) => s.runId)
  const paused = useGame((s) => s.screen !== 'playing' || s.bookOpen || !!s.travel || s.busMenu || s.mapOpen || !!s.infoId || !!s.shopOpen || s.suitOpen || s.wardOpen || s.bagOpen || s.claimOpen || s.checkOpen || s.liftOpen || s.miqatOpen || !!s.talk || s.navOpen)
  const quality = useGame((s) => s.quality)
  const guided = useGame((s) => s.mode === 'quba')
  const group = useGame((s) => s.mode === 'hari1' || s.mode === 'madinah')
  const led = useGame((s) => s.mode === 'tlQuba')
  const taught = useGame((s) => s.mode === 'mwHaram')
  const interior = useGame((s) => s.mode === 'interior')
  const miqat = useGame((s) => s.mode === 'miqat')
  // rombongan beridentitas berdiri di titik kumpulnya selama perjalanan berbab, kecuali di misi yang menggambar rombongannya sendiri
  const party = useGame((s) => (s.journey.active || s.mode === 'keMakkah' || s.mode in ROOMING) && !['hari1', 'madinah', 'tlQuba', 'mwHaram', 'miqat'].includes(s.mode))
  const rooming = useGame((s) => s.mode in ROOMING)
  const mode = useGame((s) => s.mode)
  // rombongan yang sudah naik bus ke Quba sudah lengkap, jadi tidak ada yang menyusul
  const atQuba = useGame((s) => s.mm[1] > 1600)
  const busCity = useGame((s) => (s.mode === 'tibaMed' ? 'med' : 'jed'))
  // kota dan kamar: lampu menyala pada waktu gelap; Masjidil Haram: lampu masjid sudah menyala sejak Magrib, dan jamaah mengikuti waktu
  const night = timeInfo(tod).dark, haramNight = timeInfo(tod).lamps
  return (
    <>
      <Atmosphere tod={tod} shadows={shadows} />
      <Physics key={zone} gravity={[0, -20, 0]} paused={paused} timeStep="vary">
        {zone === 'city'
          ? <><City night={night} crowd={crowd} /><Nabawi night={night} open={tod === 'pagi' || tod === 'siang'} crowd={crowd} /></>
          : zone === 'kamar' ? <Kamar night={night} />
          : zone === 'koridor' ? <Koridor />
          : zone === 'makkah' ? <><Haram night={haramNight} /><Kaaba /><Masaa crowd={crowdAt(Math.round(crowd / 3), tod)} night={haramNight} /></>
          : zone === 'mall' ? <Mall crowd={crowd} />
          : zone === 'zlobby' ? <ZLobby group={party} />
          : zone === 'zkor' ? <Koridor base={1205} mine={HOTELS.zamzam.roomNo} />
          : zone === 'zroom' ? <ZRoom night={night} />
          : zone === 'jed' || zone === 'med' ? <Airport city={zone} crowd={crowd} />
          : zone === 'bus' ? <BusRide city={busCity} />
          : zone === 'stmk' || zone === 'stmd' ? <Station city={zone} />
          : zone === 'kereta' ? <TrainRide />
          : <Site zone={zone} />}
        <MadinahPlayer key={runId} />
        {guided && zone === 'city' && <Guide key={`g${runId}`} />}
        {((group && zone === 'city') || (miqat && (zone === 'city' || zone === 'birali'))) && <TourGroup key={`t${runId}`} />}
        {led && zone === 'city' && <LedGroup key={`l${runId}`} names={TL_MEMBERS} ids={LED_MEMBER_IDS} late={atQuba ? undefined : TL_LATE} />}
        {led && zone === 'city' && <group position={[H1.mutawwif[0], 0, H1.mutawwif[1]]} rotation={[0, -Math.PI / 2, 0]}><Character speed={STILL} outfit="staff" look={MUTAWWIF_LOOK} hero pose="Talk" /></group>}
        {/* misi eksplorasi interior: mutawwif menunggu di tepi pelataran Mataf (data/interior.ts) */}
        {interior && zone === 'makkah' && <group position={[INTERIOR.mutawwif[0], 0, INTERIOR.mutawwif[1]]} rotation={[0, Math.PI / 2 + 0.6, 0]}><Character speed={STILL} outfit="staff" look={MUTAWWIF_LOOK} hero pose="Talk" /></group>}
        {taught && zone === 'makkah' && <LedGroup key={`m${runId}`} names={MW_MEMBERS} ids={LED_MEMBER_IDS} ctx="haram" />}
        {zone === 'makkah' && <MakkahBusStop />}
        {/* misi ziarah sejarah: mutawwif memberi pengantar di awal misi (depan hotel Makkah, lobi hotel Madinah) */}
        {mode === 'ziarahMk' && zone === 'makkah' && <group position={[MK_GUIDE[0], 0, MK_GUIDE[1]]} rotation={[0, Math.PI / 3, 0]}><Character speed={STILL} outfit="staff" look={MUTAWWIF_LOOK} hero pose="Talk" /></group>}
        {mode === 'ziarahMd' && zone === 'city' && <group position={[MD_GUIDE[0], 0, MD_GUIDE[1]]} rotation={[0, Math.PI / 3, 0]}><Character speed={STILL} outfit="staff" look={MUTAWWIF_LOOK} hero pose="Talk" /></group>}
        {rooming && <RoomingDriver />}
        {party && (zone === 'city' || zone === 'makkah' || zone === 'zlobby') && <PartyNpcs key={`p${runId}${zone}`} zone={zone} skip={PARTY_SKIP[mode]} />}
      </Physics>
      {zone === 'makkah' && <Crowd count={QUALITY[quality].crowd} shadows={quality === 'high'} />}
      {zone === 'makkah' && <NavTrail />}
    </>
  )
}
