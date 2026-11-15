'use client'
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Physics } from '@react-three/rapier'
import type * as THREE from 'three'
import { playerPos } from '../../input/input'
import { useGame, type TimeOfDay } from '../../state/store'
import { QUALITY } from '../../state/store'
import { Crowd } from '../Crowd'
import { Haram } from '../Haram'
import { Kaaba } from '../Kaaba'
import { Masaa } from '../Masaa'
import { Mall } from '../makkah/Mall'
import { ZLobby, ZRoom } from '../makkah/ZamzamHotel'
import { Airport } from '../transit/Airport'
import { BusRide } from '../transit/BusRide'
import { City } from './City'
import { MadinahPlayer } from './MadinahPlayer'
import { Nabawi } from './Nabawi'
import { Guide } from './Quba'
import { Kamar, Koridor, Site } from './Sites'
import { TourGroup } from './TourGroup'
import { LedGroup } from './LedGroup'
import { H1 } from '../../data/hari1'
import { HOTELS } from '../../data/hotels'
import { MW_MEMBERS } from '../../data/mw'
import { TL, TL_JOIN_AFTER, TL_MEMBERS, TL_STRAGGLER } from '../../data/tl'
import { Character } from '../Character'
import { MUTAWWIF_LOOK, TOURLEADER_LOOK } from '../people/look'

const TL_LATE = { index: TL_STRAGGLER, at: TL.straggler, after: TL_JOIN_AFTER }
const STILL = { current: 0 }
import { NavTrail } from '../NavTrail'

const SKY: Record<TimeOfDay, { bg: string; sun: string; power: number; dir: [number, number, number]; hemi: number; ground: string }> = {
  pagi: { bg: '#bfdcf3', sun: '#ffe2b8', power: 2.0, dir: [70, 45, 30], hemi: 1.2, ground: '#e0d2b4' },
  siang: { bg: '#9ccbf2', sun: '#fff3dc', power: 2.5, dir: [-40, 90, 35], hemi: 1.5, ground: '#e9dcc0' },
  sore: { bg: '#f3c9a2', sun: '#ffc48f', power: 1.8, dir: [-80, 34, 30], hemi: 1.0, ground: '#b89c80' },
  subuh: { bg: '#2a3350', sun: '#b9c4ff', power: 0.6, dir: [80, 30, 30], hemi: 0.5, ground: '#3a3a48' },
  magrib: { bg: '#c9805a', sun: '#ff9d6b', power: 1.1, dir: [-90, 16, 30], hemi: 0.5, ground: '#6a5648' },
  malam: { bg: '#0b1026', sun: '#9db4ff', power: 0.45, dir: [30, 80, 30], hemi: 0.5, ground: '#2a2a3a' },
}

/** langit, matahari yang mengikuti pemain, dan cahaya lingkungan sesuai waktu */
function Atmosphere({ tod, shadows }: { tod: TimeOfDay; shadows: boolean }) {
  const sun = useRef<THREE.DirectionalLight>(null), lamp = useRef<THREE.PointLight>(null)
  const k = SKY[tod]
  useFrame(() => {
    const l = sun.current
    if (l) { l.position.set(playerPos.x + k.dir[0], k.dir[1], playerPos.z + k.dir[2]); l.target.position.set(playerPos.x, 0, playerPos.z); l.target.updateMatrixWorld() }
    lamp.current?.position.set(playerPos.x, 9, playerPos.z)
  })
  return (
    <>
      <color attach="background" args={[k.bg]} />
      <fog attach="fog" args={[k.bg, 160, 1100]} />
      <hemisphereLight args={[k.bg, k.ground, k.hemi]} />
      <directionalLight ref={sun} intensity={k.power} color={k.sun} castShadow={shadows}
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.05}
        shadow-camera-left={-80} shadow-camera-right={80} shadow-camera-top={80} shadow-camera-bottom={-80} shadow-camera-near={5} shadow-camera-far={300} />
      {/* cahaya pengisi tanpa bayangan dari arah berlawanan, supaya sisi teduh tidak kelabu */}
      <directionalLight position={[-k.dir[0], 50, -k.dir[2]]} intensity={k.power * 0.35} color="#eaf2ff" />
      {/* malam: cahaya lampu jalan di sekitar pemain */}
      <pointLight ref={lamp} intensity={tod === 'malam' || tod === 'subuh' ? 60 : tod === 'magrib' ? 25 : 0} distance={60} decay={1.4} color="#ffe2a8" />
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
  const miqat = useGame((s) => s.mode === 'miqat')
  // rombongan yang sudah naik bus ke Quba sudah lengkap, jadi tidak ada yang menyusul
  const atQuba = useGame((s) => s.mm[1] > 1600)
  const busCity = useGame((s) => (s.mode === 'tibaMed' ? 'med' : 'jed'))
  const night = tod === 'malam' || tod === 'subuh'
  return (
    <>
      <Atmosphere tod={tod} shadows={shadows} />
      <Physics key={zone} gravity={[0, -20, 0]} paused={paused} timeStep="vary">
        {zone === 'city'
          ? <><City night={night} crowd={crowd} /><Nabawi night={night} open={tod === 'pagi' || tod === 'siang'} crowd={crowd} /></>
          : zone === 'kamar' ? <Kamar night={night} />
          : zone === 'koridor' ? <Koridor />
          : zone === 'makkah' ? <><Haram night={night} /><Kaaba /><Masaa crowd={Math.round(crowd / 3)} night={night} /></>
          : zone === 'mall' ? <Mall crowd={crowd} />
          : zone === 'zlobby' ? <ZLobby />
          : zone === 'zkor' ? <Koridor base={1205} mine={HOTELS.zamzam.roomNo} />
          : zone === 'zroom' ? <ZRoom night={night} />
          : zone === 'jed' || zone === 'med' ? <Airport city={zone} crowd={crowd} />
          : zone === 'bus' ? <BusRide city={busCity} />
          : <Site zone={zone} />}
        <MadinahPlayer key={runId} />
        {guided && zone === 'city' && <Guide key={`g${runId}`} />}
        {group && zone === 'city' && <TourGroup key={`t${runId}`} />}
        {led && zone === 'city' && <LedGroup key={`l${runId}`} names={TL_MEMBERS} late={atQuba ? undefined : TL_LATE} />}
        {led && zone === 'city' && <group position={[H1.mutawwif[0], 0, H1.mutawwif[1]]} rotation={[0, -Math.PI / 2, 0]}><Character speed={STILL} outfit="staff" look={MUTAWWIF_LOOK} hero pose="Talk" /></group>}
        {miqat && zone === 'city' && <group position={[H1.tl[0], 0, H1.tl[1]]} rotation={[0, Math.PI / 4, 0]}><Character speed={STILL} outfit="staff" look={TOURLEADER_LOOK} hero pose="RaiseFlag" /></group>}
        {taught && zone === 'makkah' && <LedGroup key={`m${runId}`} names={MW_MEMBERS} ctx="haram" />}
      </Physics>
      {zone === 'makkah' && <Crowd count={QUALITY[quality].crowd} shadows={quality === 'high'} />}
      {zone === 'makkah' && <NavTrail />}
    </>
  )
}
