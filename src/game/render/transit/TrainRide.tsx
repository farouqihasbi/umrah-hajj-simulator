'use client'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { TRAIN } from '../../config/rail'
import { RAIL } from '../../data/rail'
import { stepsFor } from '../../data/madinahMission'
import { BAG_COLORS } from '../../logic/arrival'
import { useGame } from '../../state/store'
import { BANGKU_KERETA, LEBAR_BANGKU, penumpangKereta } from '../../data/stasiunJamaah'
import { InstLod } from '../haram/InstLod'
import type { Mod } from '../haram/modules'
import { PenumpangDuduk } from './Penumpang'
import { Prop, PropInst } from './Props'
import { Inst, Plaque, type InstItem } from '../madinah/parts'

const { hx: HX, hz: HZ, h: H } = TRAIN
/** panjang satu pola pemandangan yang diulang */
const L = 180
const SEAT_W = HX - 0.5
const PENUMPANG = penumpangKereta()

/** pemandangan di luar jendela: gurun, bukit, rel sebelah dan tiang listrik, bergerak mundur saat kereta berjalan */
function Scenery({ moving }: { moving: boolean }) {
  const grp = useRef<THREE.Group>(null), st = useRef({ off: 0, v: 0 })
  const geser = useRef(0)
  const { hills, poles, ties, kurma } = useMemo(() => {
    let seed = 31
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const hills: InstItem[] = [], poles: InstItem[] = [], ties: InstItem[] = [], kurma: Mod[] = []
    for (const k of [-1, 0, 1, 2]) {
      for (let i = 0; i < 12; i++) {
        const side = i % 2 ? 1 : -1, r = 12 + rnd() * 30
        hills.push({ p: [side * (60 + rnd() * 110), -1.5, k * L + rnd() * L], s: [r, r * (0.4 + rnd() * 0.5), r], c: ['#b79f76', '#a88f68', '#c2ab84'][i % 3] })
      }
      // rumpun kurma sesekali di kejauhan
      for (const [z0, sisi] of [[20, -1], [95, 1], [140, -1]] as const) for (let i = 0; i < 6; i++) { const s = 0.8 + rnd() * 0.5; kurma.push({ p: [sisi * (22 + rnd() * 16), -1.5, k * L + z0 + rnd() * 26], ry: rnd() * 6, s: [s, s, s] }) }
      for (let z = 0; z < L; z += 30) poles.push({ p: [9.5, 3, k * L + z] })
      for (let z = 0; z < L; z += 1.5) ties.push({ p: [6, -1.36, k * L + z] })
    }
    return { hills, poles, ties, kurma }
  }, [])
  useFrame((_, dt) => {
    const s = st.current
    s.v += ((moving ? 70 : 0) - s.v) * Math.min(1, dt * 0.6)
    s.off = (s.off + s.v * dt) % L
    if (grp.current) grp.current.position.z = -s.off
    geser.current = -s.off
  })
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.5, 0]}><planeGeometry args={[1200, 1200]} /><meshStandardMaterial color="#c9b48a" roughness={1} userData={{ noBrick: true }} /></mesh>
      {[5.3, 6.7].map((x) => <mesh key={x} position={[x, -1.25, 0]}><boxGeometry args={[0.1, 0.12, 900]} /><meshStandardMaterial color="#8a8f96" metalness={0.6} roughness={0.4} /></mesh>)}
      <group ref={grp}>
        <Inst items={hills} shadow={false}><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial roughness={1} flatShading userData={{ noBrick: true }} /></Inst>
        <Inst items={poles} shadow={false}><cylinderGeometry args={[0.1, 0.14, 9, 8]} /><meshStandardMaterial color="#8a8f96" userData={{ noBrick: true }} /></Inst>
        <Inst items={ties} shadow={false}><boxGeometry args={[2.4, 0.1, 0.25]} /><meshStandardMaterial color="#6b6258" userData={{ noBrick: true }} /></Inst>
      </group>
      <InstLod name="kurma" items={kurma} geserZ={geser} />
    </>
  )
}

/**
 * Interior gerbong kereta cepat (Expansion Pack modul 2). Dinding digambar dari sisi dalam supaya kamera di luar tetap melihat
 * ke dalam. Kursi pemain (tiket contoh) berwarna hijau; penumpang lain tanpa nama. Rancangan interpretatif.
 */
export function TrainRide() {
  const moving = useGame((s) => { const st = stepsFor(s.mode); return !!st && !s.mission.done && st[s.mission.index]?.id === 'perjalanan' && s.mission.waited > 0 })
  const panel = <meshStandardMaterial color="#eef0f2" roughness={0.7} userData={{ noBrick: true }} />
  const pz = TRAIN.seat[1]
  const seats = TRAIN.rows.flatMap((z) => [-1, 1].map((s) => ({ x: s * BANGKU_KERETA, z, mine: s > 0 && z === pz })))
  const kursi = useMemo(() => TRAIN.rows.flatMap((z) => [-1, 1].filter((s) => !(s > 0 && z === pz)).map((s): Mod => ({ p: [s * BANGKU_KERETA, 0, z], s: [LEBAR_BANGKU, 1, 1] }))), [pz])
  // rak barang di atas jendela dengan tas dan koper penumpang
  const rak = useMemo<InstItem[]>(() => [-1, 1].flatMap((s) => Array.from({ length: 22 }, (_, i): InstItem[] => ((i * 7 + (s > 0 ? 3 : 0)) % 5 < 2 ? [] : [{ p: [s * 1.24, 2.17 + ((i * 3) % 4) * 0.015, -8.7 + i * 0.82], ry: ((i * 5) % 7) * 0.03, s: [0.34, 0.2 + ((i * 3) % 4) * 0.03, 0.52], c: BAG_COLORS[(i * 5 + (s > 0 ? 2 : 0)) % BAG_COLORS.length] }])).flat()), [])
  const pillars = useMemo<InstItem[]>(() => [-1, 1].flatMap((s) => Array.from({ length: 11 }, (_, i) => ({ p: [s * HX, 1.5, -9 + i * 1.8] as [number, number, number] }))), [])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[HX, 0.5, HZ]} position={[0, -0.5, 0]} />
        <CuboidCollider args={[0.15, 1.5, HZ]} position={[-HX - 0.15, 1.5, 0]} />
        <CuboidCollider args={[0.15, 1.5, HZ]} position={[HX + 0.15, 1.5, 0]} />
        <CuboidCollider args={[HX, 1.5, 0.15]} position={[0, 1.5, -HZ - 0.15]} />
        <CuboidCollider args={[HX, 1.5, 0.15]} position={[0, 1.5, HZ + 0.15]} />
        {seats.filter((s) => !s.mine).map((s) => <CuboidCollider key={`${s.x}${s.z}`} args={[SEAT_W / 2, 0.6, 0.25]} position={[s.x, 0.6, s.z]} />)}
      </RigidBody>
      <PropInst name="kursi_bus" items={kursi} />
      {seats.filter((s) => s.mine).map((s) => <Prop key="mine" name="kursi_bus" p={[s.x, 0, s.z]} s={[LEBAR_BANGKU, 1, 1]} c="#a8f0c0" shadow={false} />)}
      {/* rak barang, jalur lorong, dan dua garis lampu di langit-langit */}
      {[-1, 1].map((s) => <mesh key={s} position={[s * 1.24, 2.05, 0]}><boxGeometry args={[0.46, 0.03, HZ * 2 - 1.6]} /><meshStandardMaterial color="#c9ccd1" metalness={0.4} roughness={0.35} userData={{ noBrick: true }} /></mesh>)}
      <Inst items={rak} shadow={false}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial roughness={0.7} userData={{ noBrick: true }} /></Inst>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}><planeGeometry args={[0.72, HZ * 2]} /><meshStandardMaterial color="#0E4F45" roughness={0.95} userData={{ noBrick: true }} /></mesh>
      {[-1, 1].map((s) => <mesh key={`l${s}`} position={[s * 0.55, H - 0.015, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[0.16, HZ * 2 - 1]} /><meshStandardMaterial color="#fff6e0" emissive="#fff3dc" emissiveIntensity={1.3} userData={{ noBrick: true }} /></mesh>)}
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[HX * 2, HZ * 2]} /><meshStandardMaterial color="#4e5560" roughness={0.9} userData={{ noBrick: true }} /></mesh>
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[HX * 2, HZ * 2]} /><meshStandardMaterial color="#f4f5f6" emissive="#fff6e0" emissiveIntensity={0.3} userData={{ noBrick: true }} /></mesh>
      {[-1, 1].flatMap((s) => [[0.5, 1], [2.25, 0.5]].map(([y, h]) => (
        <mesh key={`${s}${y}`} position={[s * HX, y, 0]} rotation={[0, -s * Math.PI / 2, 0]}><planeGeometry args={[HZ * 2, h]} />{panel}</mesh>
      )))}
      <mesh position={[0, H / 2, -HZ]}><planeGeometry args={[HX * 2, H]} />{panel}</mesh>
      <mesh position={[0, H / 2, HZ]} rotation={[0, Math.PI, 0]}><planeGeometry args={[HX * 2, H]} />{panel}</mesh>
      <Inst items={pillars} shadow={false}><boxGeometry args={[0.08, 1, 0.14]} /><meshStandardMaterial color="#c9ccd1" userData={{ noBrick: true }} /></Inst>
      <Plaque lines={[`Gerbong ${RAIL.ticket.car}`, 'ke Madinah']} position={[0, 2.05, HZ - 0.03]} ry={Math.PI} width={2} />
      <Plaque lines={['Pintu']} position={[HX - 0.02, 2.25, TRAIN.door[1]]} ry={-Math.PI / 2} width={1} />
      <Plaque lines={[`Kursi ${RAIL.ticket.seat}`]} position={[HX - 0.02, 2.25, pz]} ry={-Math.PI / 2} width={1.5} />
      <PenumpangDuduk orang={PENUMPANG} />
      <Scenery moving={moving} />
      {[-6, 0, 6].map((z) => <pointLight key={z} position={[0, 2.2, z]} intensity={9} distance={11} color="#fff1d6" />)}
    </>
  )
}
