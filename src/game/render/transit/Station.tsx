'use client'
import { useMemo, useRef } from 'react'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { RAIL_PT, ST, ST_BENCHES, ST_COUNTER, ST_EDGE, ST_FENCE, ST_KIOSK, ST_TRAIN, ST_WALLS, type Box } from '../../config/rail'
import { RAIL } from '../../data/rail'
import { Character } from '../Character'
import { Block, Inst, Palms, Plaque, Sign, type InstItem } from '../madinah/parts'

const PALMS0: [number, number][] = [[-18, -47], [18, -47]]

const { hx: HX, h: H } = ST
const SOUTH = Math.PI // papan yang dibaca orang yang berjalan ke selatan (menuju peron)

/** dinding setinggi langit-langit dengan tabrakan */
function Wall({ box }: { box: Box }) {
  const [x, z, w, d] = box
  return (
    <group position={[x, H / 2, z]}>
      <CuboidCollider args={[w / 2, H / 2, d / 2]} />
      <mesh receiveShadow><boxGeometry args={[w, H, d]} /><meshStandardMaterial color="#ece7dc" roughness={0.85} /></mesh>
    </group>
  )
}

/**
 * Stasiun kereta cepat (Expansion Pack modul 2): satu tata ruang generik untuk stasiun Makkah (`stmk`, keberangkatan) dan
 * stasiun Madinah (`stmd`, kedatangan). Aula depan dengan loket tiket → gerbang tiket → ruang tunggu → dua peron; kereta
 * berdiri di peron 2. Dinding dan perabot diambil dari `config/rail.ts`, data yang sama dengan uji lintasan.
 * Rancangan interpretatif, bukan denah stasiun Haramain yang sebenarnya.
 */
export function Station({ city }: { city: 'stmk' | 'stmd' }) {
  const still = useRef(0)
  const A = city === 'stmk' ? RAIL.from : RAIL.to
  const [tx, tz, tw, td] = ST_TRAIN
  const posts = useMemo<InstItem[]>(() => [-2.9, 2.9].flatMap((x) => [-9.4, -6.6].map((z) => ({ p: [x, 0.55, z] as [number, number, number] }))), [])
  const columns = useMemo<InstItem[]>(() => [-18, -6, 6, 18].flatMap((x) => [-30, -18, 4].map((z) => ({ p: [x, H / 2, z] as [number, number, number] }))), [])
  const lamps = useMemo<InstItem[]>(() => [-18, -6, 6, 18].map((x) => ({ p: [x, 5.4, 19] as [number, number, number] })), [])
  const windows = useMemo<InstItem[]>(() => Array.from({ length: 11 }, (_, i) => ({ p: [tx - tw / 2 + 1.6 + i * 2.15, 2.05, tz - td / 2 - 0.02] as [number, number, number] })), [tx, tz, tw, td])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[40, 0.5, 46]} position={[0, -0.5, -12]} />
        {ST_WALLS.map((b, i) => <Wall key={i} box={b} />)}
        {/* batas pelataran depan dan batas belakang rel */}
        <CuboidCollider args={[HX + 1, H / 2, 0.5]} position={[0, H / 2, ST.zPlaza - 0.5]} />
        <CuboidCollider args={[HX + 1, H / 2, 0.5]} position={[0, H / 2, ST.zEdge + 4]} />
        <CuboidCollider args={[ST_EDGE[2] / 2, 1.2, ST_EDGE[3] / 2]} position={[ST_EDGE[0], 1.2, ST_EDGE[1]]} />
        <Block x={ST_COUNTER[0]} z={ST_COUNTER[1]} w={ST_COUNTER[2]} d={ST_COUNTER[3]} h={1.15} color="#3f5a72" shadow={false} />
        <Block x={ST_KIOSK[0]} z={ST_KIOSK[1]} w={ST_KIOSK[2]} d={ST_KIOSK[3]} h={2.4} color="#2f6b46" shadow={false} />
        {ST_BENCHES.map(([x, z, w, d], i) => <Block key={i} x={x} z={z} w={w} d={d} h={0.5} color="#3f5a72" shadow={false} />)}
        <Block x={ST_FENCE[0]} z={ST_FENCE[1]} w={ST_FENCE[2]} d={ST_FENCE[3]} h={1.2} color="#c9ccd1" shadow={false} />
        {/* rangkaian kereta di peron 2 */}
        <Block x={tx} z={tz} w={tw} d={td} h={3.4} color="#f4f1e8" />
      </RigidBody>
      <mesh position={[tx, 1.15, tz - td / 2 - 0.03]}><boxGeometry args={[tw, 0.35, 0.05]} /><meshStandardMaterial color="#0E4F45" /></mesh>
      <Inst items={windows} shadow={false}><boxGeometry args={[1.5, 0.9, 0.05]} /><meshStandardMaterial color="#22303c" metalness={0.5} roughness={0.2} userData={{ noBrick: true }} /></Inst>
      <mesh position={[RAIL_PT.trainDoor[0], 1.3, tz - td / 2 - 0.04]}><boxGeometry args={[1.3, 2.3, 0.06]} /><meshStandardMaterial color="#39424a" metalness={0.4} roughness={0.3} /></mesh>
      <Plaque lines={[`Gerbong ${RAIL.ticket.car}`]} position={[RAIL_PT.trainDoor[0], 3, tz - td / 2 - 0.08]} ry={SOUTH} width={2.4} />

      {/* lantai aula, pelataran, peron, garis kuning, bantalan rel peron 1, langit-langit */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -8]} receiveShadow><planeGeometry args={[HX * 2, 64]} /><meshStandardMaterial color="#cfc9ba" roughness={0.45} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, (ST.zPlaza + ST.zFront) / 2]} receiveShadow><planeGeometry args={[HX * 2 + 20, ST.zFront - ST.zPlaza]} /><meshStandardMaterial color="#b9b3a6" roughness={0.85} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, ST.zEdge - 0.7]}><planeGeometry args={[HX * 2, 0.35]} /><meshStandardMaterial color="#e0b020" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, ST.zEdge + 2]}><planeGeometry args={[HX * 2, 4]} /><meshStandardMaterial color="#5a5148" roughness={1} /></mesh>
      {[1.1, 2.5].map((dz) => <mesh key={dz} position={[-HX / 2, 0.08, ST.zEdge + dz]}><boxGeometry args={[HX, 0.12, 0.12]} /><meshStandardMaterial color="#8a8f96" metalness={0.6} roughness={0.4} /></mesh>)}
      <mesh position={[0, H, -13]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[HX * 2, 54]} /><meshStandardMaterial color="#f6f4ee" emissive="#fff6e0" emissiveIntensity={0.3} /></mesh>
      <mesh position={[0, 5.6, 19]}><boxGeometry args={[HX * 2, 0.25, 10]} /><meshStandardMaterial color="#e6e2d8" /></mesh>
      <Inst items={columns}><cylinderGeometry args={[0.35, 0.35, H, 12]} /><meshStandardMaterial color="#c9ccd1" metalness={0.4} roughness={0.4} /></Inst>
      <Inst items={lamps} shadow={false}><boxGeometry args={[2.4, 0.12, 0.5]} /><meshStandardMaterial color="#fff6e0" emissive="#fff1d6" emissiveIntensity={1.2} userData={{ noBrick: true }} /></Inst>
      <Inst items={posts} shadow={false}><boxGeometry args={[0.25, 1.1, 0.9]} /><meshStandardMaterial color="#55585e" metalness={0.4} roughness={0.4} /></Inst>
      <Palms list={PALMS0} />

      {/* papan petunjuk dwibahasa */}
      <Plaque lines={A.sign} position={[0, 7.4, ST.zFront - 0.4]} ry={SOUTH} width={16} />
      <Plaque lines={['Tiket', 'التذاكر']} position={[-18.9, 3.4, -24]} ry={Math.PI / 2} width={5} />
      <Plaque lines={['Informasi']} position={[17.9, 3.3, -24]} ry={-Math.PI / 2} width={3.6} />
      <Plaque lines={['Gerbang tiket', 'بوابات التذاكر']} position={[0, 6, ST.zGate - 0.4]} ry={SOUTH} width={9} />
      <Plaque lines={['Ruang tunggu', 'صالة الانتظار']} position={[0, 6, 2]} ry={SOUTH} width={9} />
      <Plaque lines={['Peron 1', 'arah Jeddah']} position={[-ST.platX, 4.6, ST.zPlat - 0.4]} ry={SOUTH} width={4.4} />
      <Plaque lines={['Peron 2', 'arah Madinah']} position={[ST.platX, 4.6, ST.zPlat - 0.4]} ry={SOUTH} width={4.4} />
      <Plaque lines={['Pintu keluar', 'خروج']} position={[0, 6, ST.zGate + 0.4]} width={8} />
      <Plaque lines={['Pintu keluar', 'خروج']} position={[0, 6, ST.zFront + 0.5]} width={8} />
      <Sign lines={['ROMBONGAN UMRAH', 'titik kumpul']} position={[10, 3.3, -30]} width={4.4} />

      {/* petugas loket dan gerbang, dan penumpang lain */}
      <group position={[ST_COUNTER[0], 0, -24]} rotation={[0, Math.PI / 2, 0]}><Character speed={still} outfit="staff" /></group>
      <group position={[-4.2, 0, -9.6]} rotation={[0, Math.PI, 0]}><Character speed={still} outfit="staff" /></group>
      {([[10, -29, 0.6], [12, -30.5, -0.4], [-8, -18, 2.2], [-16, 3, 0], [18, 9, Math.PI], [-6, 19, Math.PI], [16, 19.5, Math.PI]] as const).map(([x, z, ry], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, ry, 0]}><Character speed={still} outfit="thobe" pose={i === 0 ? 'Talk' : 'Wait'} /></group>
      ))}
    </>
  )
}
