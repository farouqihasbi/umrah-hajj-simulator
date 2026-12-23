'use client'
import { MK_SITES } from '../../data/ziarahMk'
import { HistoricHill } from '../makkah/HistoricHill'
import { useMemo } from 'react'
import * as THREE from 'three'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import type { Pt } from '../../config/madinah'
import { HAJI_BOUNDS, isHajiZone } from '../../data/haji'
import { ZONES, type ZoneId } from '../../data/madinahMission'
import { arcadeTexture } from '../textures'
import { useGame } from '../../state/store'
import { Masyair } from '../masyair/Masyair'
import { BirAli } from './BirAli'
import { KHA, QIB } from '../../config/madinahSites'
import { Character } from '../Character'
import { BusAt, Prop, Solid } from '../transit/Props'
import { MUTAWWIF_LOOK } from '../people/look'
import { Block, Dome, Inst, Minaret, Palms, Plaque, Sign, type InstItem } from './parts'

const PALMS0: [number, number][] = [[-70, 20], [-60, 50], [70, 20], [60, 50], [-80, -40], [80, -40], [-30, 70], [30, 70], [-90, 80], [90, 80]]
const PALMS1: [number, number][] = [[-50, 20], [50, 20], [-60, -30], [60, -30], [-20, 60], [20, 60]]

const HALF = 150

function Mosque({ x0, x1, z0, z1, h, name, ar, domes, minarets }: { x0: number; x1: number; z0: number; z1: number; h: number; name: string; ar: string; domes: [number, number, number][]; minarets: Pt[] }) {
  const w = x1 - x0, d = z1 - z0
  const mats = useMemo(() => {
    const plain = new THREE.MeshStandardMaterial({ color: '#f6f2e8', roughness: 0.7 })
    const t = arcadeTexture(); t.repeat.set(Math.round(w / 5), 1)
    const t2 = arcadeTexture(); t2.repeat.set(Math.round(d / 5), 1)
    const fx = new THREE.MeshStandardMaterial({ map: t, color: '#ffffff', roughness: 0.7 }), fz = new THREE.MeshStandardMaterial({ map: t2, color: '#ffffff', roughness: 0.7 })
    return [fz, fz, plain, plain, fx, fx]
  }, [w, d])
  return (
    <>
      <group position={[(x0 + x1) / 2, 0, (z0 + z1) / 2]}>
        <CuboidCollider args={[w / 2, h / 2, d / 2]} position={[0, h / 2, 0]} />
        <mesh position={[0, h / 2, 0]} castShadow receiveShadow material={mats}><boxGeometry args={[w, h, d]} /></mesh>
      </group>
      {domes.map(([x, z, r], i) => <Dome key={i} at={[x, z]} y={h} r={r} drum={r * 0.25} />)}
      {minarets.map((m, i) => <Minaret key={i} at={m} h={46} cap="#e8e2d0" />)}
      <Sign lines={[name, ar]} position={[(x0 + x1) / 2, h + 16, z1]} width={18} />
    </>
  )
}

function Mountain({ x, z, r, h, color }: { x: number; z: number; r: number; h: number; color: string }) {
  const geo = useMemo(() => {
    const g = new THREE.ConeGeometry(1, 1, 18, 5), p = g.attributes.position
    let s = Math.round(x * 7 + z + 1000)
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0.49) continue; const k = 0.8 + rnd() * 0.4; p.setXYZ(i, p.getX(i) * k, y + (rnd() - 0.5) * 0.08, p.getZ(i) * k) }
    g.computeVertexNormals()
    return g
  }, [x, z])
  return <mesh geometry={geo} position={[x, h / 2 - 1, z]} scale={[r, h, r]} castShadow receiveShadow><meshStandardMaterial color={color} roughness={1} flatShading /></mesh>
}

function SiteContent({ zone }: { zone: ZoneId }) {
  return isHajiZone(zone) ? <Masyair zone={zone} /> : <ZiarahContent zone={zone} />
}
/** papan sejarah dengan mutawwif pemandu di sampingnya; mutawwif hanya tampil di misi ziarah sejarah terpandu */
function HistoryBoard({ at, guide, title }: { at: Pt; guide: Pt; title: string }) {
  const guided = useGame((s) => s.mode === 'ziarahMd')
  return (
    <>
      <Block x={at[0]} z={at[1]} w={0.4} d={4} h={3.2} color="#0E4F45" />
      <Plaque lines={[title, 'papan sejarah']} position={[at[0] - 0.22, 2, at[1]]} ry={-Math.PI / 2} width={3.6} />
      {guided && <group position={[guide[0], 0, guide[1]]} rotation={[0, -Math.PI / 2, 0]}><Character speed={STILL} outfit="staff" look={MUTAWWIF_LOOK} hero pose="Talk" /></group>}
    </>
  )
}
/** penanda arah kiblat: panah di lantai (ke utara bila `north`, selain itu ke selatan) dan papan keterangan */
function QiblaMarker({ at, north = false, lines }: { at: Pt; north?: boolean; lines: string[] }) {
  const dir = north ? -1 : 1
  return (
    <>
      <mesh position={[at[0], 0.07, at[1]]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.7, 5]} /><meshStandardMaterial color="#D4A646" /></mesh>
      <mesh position={[at[0], 0.08, at[1] + dir * 3.1]} rotation={[-Math.PI / 2, 0, north ? 0 : Math.PI]}><circleGeometry args={[1.3, 3, Math.PI / 2]} /><meshStandardMaterial color="#D4A646" /></mesh>
      <Sign lines={lines} position={[at[0] + (at[0] < 0 ? -5 : 5), 3, at[1]]} width={7} />
    </>
  )
}
const STILL = { current: 0 }
function ZiarahContent({ zone }: { zone: ZoneId }) {
  const trenchMounds = useMemo<InstItem[]>(() => Array.from({ length: 14 }, (_, i): InstItem => ({ p: [KHA.trench.x0 + 5 + i * 10, 0.25, KHA.trench.z - KHA.trench.w / 2 - 1] })), [])
  const graves = useMemo<InstItem[]>(() => Array.from({ length: 40 }, (_, i): InstItem => ({ p: [-46 + (i % 10) * 5.6, 0.2, -64 + Math.floor(i / 10) * 11] })), [])
  if (zone === 'quba') {
    return (
      <>
        <Mosque x0={-45} x1={45} z0={-70} z1={0} h={12} name="MASJID QUBA" ar="مسجد قباء" domes={[[0, -35, 12], [-26, -20, 6], [26, -20, 6], [-26, -52, 6], [26, -52, 6]]} minarets={[[-48, -73], [48, -73], [-48, 3], [48, 3]]} />
        <Palms list={PALMS0} />
      </>
    )
  }
  if (zone === 'birali') return <BirAli />
  const mk = MK_SITES.find((s) => s.zone === zone)
  if (mk) return <HistoricHill site={mk} />
  if (zone === 'qiblatain') {
    return (
      <>
        <Mosque x0={-26} x1={26} z0={-46} z1={0} h={11} name="MASJID QIBLATAIN" ar="مسجد القبلتين" domes={[[-9, -24, 8], [11, -24, 6]]} minarets={[[-29, 3], [29, 3]]} />
        <Palms list={PALMS1} />
        <HistoryBoard at={QIB.board} guide={QIB.guide} title="MASJID QIBLATAIN" />
        {/* dua penanda arah kiblat (alat bantu di permainan): panah di lantai dan papan */}
        <QiblaMarker at={QIB.oldQibla} north lines={['KIBLAT LAMA', 'arah Baitul Maqdis (utara)']} />
        <QiblaMarker at={QIB.newQibla} lines={['KIBLAT SEKARANG', "arah Ka'bah (selatan)"]} />
      </>
    )
  }
  if (zone === 'khandaq') {
    const small: [number, number, number, string][] = [[-46, -52, 7, 'Masjid Al-Fath'], [-18, -44, 4, 'Masjid Salman Al-Farisi'], [18, -46, 4, 'Masjid Umar'], [46, -54, 6, 'Masjid Ali']]
    return (
      <>
        <Mountain x={0} z={-120} r={110} h={48} color="#96573f" />
        <Mountain x={-120} z={-150} r={90} h={36} color="#a8684c" />
        <Mosque x0={-30} x1={30} z0={-28} z1={0} h={10} name="MASJID AL-KHANDAQ" ar="مسجد الخندق" domes={[[0, -14, 7]]} minarets={[[-33, 3], [33, 3]]} />
        {small.map(([x, z, y, name]) => (
          <group key={name}>
            <Block x={x} z={z} w={9} d={8} h={5} y={y} color="#f1ece0" />
            <Sign lines={[name]} position={[x, y + 8, z]} width={10} />
          </group>
        ))}
        <Sign lines={["JABAL SALA'"]} position={[0, 56, -120]} width={16} />
        <HistoryBoard at={KHA.board} guide={KHA.guide} title="KAWASAN KHANDAQ" />
        {/* penanda garis parit (rekonstruksi; parit asli sudah tidak tersisa): hanya tampilan, tanpa tabrakan */}
        <mesh position={[(KHA.trench.x0 + KHA.trench.x1) / 2, 0.07, KHA.trench.z]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[KHA.trench.x1 - KHA.trench.x0, KHA.trench.w]} /><meshStandardMaterial color="#5a4a3a" roughness={1} /></mesh>
        <Inst items={trenchMounds} shadow={false}><boxGeometry args={[6, 0.5, 1.2]} /><meshStandardMaterial color="#b89f7a" roughness={1} /></Inst>
        <Sign lines={['PENANDA GARIS PARIT', 'rekonstruksi']} position={[-24, 3.2, KHA.trench.z - 4]} width={8} />
      </>
    )
  }
  if (zone === 'uhud') {
    return (
      <>
        {[[-220, -260, 150, 110], [-60, -290, 170, 130], [110, -270, 160, 120], [260, -250, 140, 100]].map(([x, z, r, h]) => <Mountain key={x} x={x} z={z} r={r} h={h} color="#8f4f3b" />)}
        <Mountain x={62} z={-22} r={30} h={11} color="#8c6d52" />
        <Sign lines={['JABAL UHUD', 'جبل أحد']} position={[0, 60, -150]} width={26} />
        <Sign lines={['Jabal Rumat', 'bukit pemanah']} position={[62, 16, -22]} width={10} />
        {/* makam syuhada: berpagar, dilihat dari luar */}
        <CuboidCollider args={[32, 2, 26]} position={[-20, 2, -46]} />
        <mesh position={[-20, 0.06, -46]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[64, 52]} /><meshStandardMaterial color="#b9a680" roughness={1} /></mesh>
        {[[-20, -72, 64, 0.6], [-20, -20, 64, 0.6], [-52, -46, 0.6, 52], [12, -46, 0.6, 52]].map(([x, z, w, d], i) => (
          <mesh key={i} position={[x, 1.1, z]} castShadow><boxGeometry args={[w, 2.2, d]} /><meshStandardMaterial color="#e6ddc6" roughness={0.8} /></mesh>
        ))}
        <Inst items={graves} shadow={false}><boxGeometry args={[0.6, 0.4, 1]} /><meshStandardMaterial color="#7c6a4b" roughness={1} /></Inst>
        <Sign lines={['MAKAM SYUHADA UHUD', 'شهداء أحد']} position={[-20, 7, -20]} width={14} />
        <Mosque x0={-130} x1={-80} z0={-40} z1={0} h={10} name="Masjid Sayyid asy-Syuhada" ar="مسجد سيد الشهداء" domes={[[-105, -20, 7]]} minarets={[[-133, 3], [-77, 3]]} />
      </>
    )
  }
  return null
}

/** lokasi ziarah: kawasan kecil yang dimuat tersendiri setelah perjalanan bus */
export function Site({ zone }: { zone: ZoneId }) {
  const bus = ZONES[zone].bus as Pt, haji = isHajiZone(zone), B = haji ? HAJI_BOUNDS[zone] : { x0: -HALF, x1: HALF, z0: -HALF, z1: HALF }
  const cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2, hw = (B.x1 - B.x0) / 2, hd = (B.z1 - B.z0) / 2
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[hw, 0.5, hd]} position={[cx, -0.5, cz]} />
        <CuboidCollider args={[hw, 10, 1]} position={[cx, 10, B.z0]} />
        <CuboidCollider args={[hw, 10, 1]} position={[cx, 10, B.z1]} />
        <CuboidCollider args={[1, 10, hd]} position={[B.x0, 10, cz]} />
        <CuboidCollider args={[1, 10, hd]} position={[B.x1, 10, cz]} />
        {!haji && <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[4000, 4000]} /><meshStandardMaterial color="#cdbd98" roughness={1} /></mesh>}
        {!haji && <mesh position={[0, 0.04, 40]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[150, 120]} /><meshStandardMaterial color="#e6dfcf" roughness={0.5} /></mesh>}
        <mesh position={[0, 0.05, 132]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[haji ? 700 : 300, 16]} /><meshStandardMaterial color="#3b3e45" roughness={0.95} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-40} /></mesh>
        <BusAt x={bus[0] + 12} z={bus[1] + 8} solid />
        <SiteContent zone={zone} />
      </RigidBody>
      <Sign lines={['HALTE BUS']} position={[bus[0], 5, bus[1] + 3]} width={6} />
    </>
  )
}

/** kamar hotel: ruang kecil dengan bidang dinding menghadap ke dalam agar kamera luar tetap bisa melihat */
export function Kamar({ night }: { night: boolean }) {
  const W = 9, D = 7, H = 3
  const wall = <meshStandardMaterial color="#f1e9d6" roughness={0.85} />
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[W / 2, 0.5, D / 2]} position={[0, -0.5, 0]} />
        <CuboidCollider args={[W / 2, 3, 0.3]} position={[0, 3, -D / 2 - 0.3]} />
        <CuboidCollider args={[W / 2, 3, 0.3]} position={[0, 3, D / 2 + 0.3]} />
        <CuboidCollider args={[0.3, 3, D / 2]} position={[-W / 2 - 0.3, 3, 0]} />
        <CuboidCollider args={[0.3, 3, D / 2]} position={[W / 2 + 0.3, 3, 0]} />
        <Solid x={-2.9} z={-2.2} w={2.1} d={2.2} />
        <Solid x={-2.9} z={0.6} w={2.1} d={2.2} />
        <Block x={3.9} z={-2.4} w={0.7} d={2} h={2.2} color="#6b4a2a" shadow={false} />
        {/* koper */}
        <Solid x={1} z={-2.9} w={1.3} d={0.8} />
      </RigidBody>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[W, D]} /><meshStandardMaterial color="#8a6a48" roughness={0.6} /></mesh>
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[W, D]} /><meshStandardMaterial color="#f6f1e4" /></mesh>
      <mesh position={[0, H / 2, -D / 2]}><planeGeometry args={[W, H]} />{wall}</mesh>
      <mesh position={[0, H / 2, D / 2]} rotation={[0, Math.PI, 0]}><planeGeometry args={[W, H]} />{wall}</mesh>
      <mesh position={[-W / 2, H / 2, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[D, H]} />{wall}</mesh>
      <mesh position={[W / 2, H / 2, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[D, H]} />{wall}</mesh>
      {[-2.2, 0.6].map((z) => <group key={z}><Prop name="prb_ranjang" p={[-3.35, 0, z]} s={[1, 1, 1.75]} /><Prop name="prb_nakas" p={[-4.2, 0, z + 1.35]} /></group>)}
      <Prop name="prb_rak_koper" p={[1, 0, -2.9]} /><Prop name="prb_koper" p={[0.8, 0.5, -2.9]} c="#5b87a8" /><Prop name="prb_tanaman" p={[3.8, 0, 3]} s={[0.8, 0.8, 0.8]} />
      <Prop name="prb_meja" p={[-3.9, 0, 2.95]} s={[1, 0.75, 0.6]} /><Prop name="prb_kursi" p={[-3.9, 0, 2.4]} />
      {/* jendela ke arah kota */}
      <mesh position={[0.6, 1.7, -D / 2 + 0.02]}><planeGeometry args={[3, 1.6]} /><meshBasicMaterial color={night ? '#0e1430' : '#bcd9f0'} /></mesh>
      <mesh position={[0.6, 1.25, -D / 2 + 0.03]}><planeGeometry args={[3, 0.7]} /><meshBasicMaterial color={night ? '#2a2f4a' : '#e9e1cf'} /></mesh>
      <mesh position={[1.1, 1.75, -D / 2 + 0.04]}><circleGeometry args={[0.28, 20, 0, Math.PI]} /><meshBasicMaterial color="#2f9a55" /></mesh>
      <Plaque lines={['PINTU KAMAR']} position={[W / 2 - 0.05, 2.5, 2]} ry={-Math.PI / 2} width={1.9} />
      <mesh position={[W / 2 - 0.04, 1.1, 2]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[1.2, 2.2]} /><meshStandardMaterial color="#6b4a2a" roughness={0.5} /></mesh>
      <pointLight position={[0, 2.6, 0]} intensity={18} distance={12} color="#fff1d6" />
    </>
  )
}


/** koridor lantai kamar: lorong lurus dengan deret pintu bernomor, pintu kamar pemain, dan lift di ujung timur */
export function Koridor({ base = 510, mine = '512' }: { base?: number; mine?: string }) {
  const L = 28, W = 3.4, H = 3
  const wall = <meshStandardMaterial color="#f4efe2" roughness={0.8} />
  const n = (k: number) => String(base + k)
  const doors: [number, string, number][] = [[-11, n(0), -1], [-6, n(2), -1], [-1, n(4), -1], [4, n(6), -1], [-8.5, n(1), 1], [-3.5, n(3), 1], [1.5, n(5), 1], [6.5, n(7), 1]]
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[L / 2, 0.5, W / 2]} position={[0, -0.5, 0]} />
        <CuboidCollider args={[L / 2, 3, 0.3]} position={[0, 3, -W / 2 - 0.3]} />
        <CuboidCollider args={[L / 2, 3, 0.3]} position={[0, 3, W / 2 + 0.3]} />
        <CuboidCollider args={[0.3, 3, W / 2]} position={[-L / 2 - 0.3, 3, 0]} />
        <CuboidCollider args={[0.3, 3, W / 2]} position={[L / 2 + 0.3, 3, 0]} />
      </RigidBody>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[L, W]} /><meshStandardMaterial color="#0E4F45" roughness={0.7} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[0, 0.01, s * (W / 2 - 0.25)]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[L, 0.18]} /><meshStandardMaterial color="#D4A646" roughness={0.5} /></mesh>)}
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[L, W]} /><meshStandardMaterial color="#fafcfb" /></mesh>
      <mesh position={[0, H / 2, -W / 2]}><planeGeometry args={[L, H]} />{wall}</mesh>
      <mesh position={[0, H / 2, W / 2]} rotation={[0, Math.PI, 0]}><planeGeometry args={[L, H]} />{wall}</mesh>
      <mesh position={[-L / 2, H / 2, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[W, H]} />{wall}</mesh>
      <mesh position={[L / 2, H / 2, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[W, H]} />{wall}</mesh>
      {doors.map(([x, no, side]) => (
        <group key={no} position={[x, 0, side * (W / 2 - 0.03)]} rotation={[0, side < 0 ? 0 : Math.PI, 0]}>
          <mesh position={[0, 1.1, 0]}><planeGeometry args={[1.1, 2.2]} /><meshStandardMaterial color={no === mine ? '#b98a4e' : '#6b4a2a'} roughness={0.5} /></mesh>
          <mesh position={[0.42, 1.05, 0.02]}><boxGeometry args={[0.08, 0.2, 0.04]} /><meshStandardMaterial color="#D4A646" roughness={0.4} /></mesh>
          <Plaque lines={[no]} position={[0, 2.5, 0.01]} width={0.7} />
        </group>
      ))}
      <mesh position={[L / 2 - 0.04, 1.15, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[1.8, 2.3]} /><meshStandardMaterial color="#aeb3b8" roughness={0.35} /></mesh>
      <Plaque lines={['LIFT']} position={[L / 2 - 0.05, 2.6, 0]} ry={-Math.PI / 2} width={1.4} />
      {[-9, -3, 3, 9].map((x) => <pointLight key={x} position={[x, 2.6, 0]} intensity={9} distance={9} color="#fff1d6" />)}
    </>
  )
}
