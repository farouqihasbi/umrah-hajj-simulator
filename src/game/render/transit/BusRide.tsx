'use client'
import { useCallback, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { BUS } from '../../config/airport'
import { AIRPORTS, type ArrivalCity } from '../../data/arrival'
import { stepsFor } from '../../data/madinahMission'
import { useGame } from '../../state/store'
import { Character, SIT_VALUE } from '../Character'
import { InstLod } from '../haram/InstLod'
import type { Mod } from '../haram/modules'
import { GUIDE_LOOK, MUTAWWIF_LOOK } from '../people/look'
import { npcLook } from '../people/npcLook'
import { NPC_BY_ID, TRAVEL_GROUP } from '../../data/npc'
import { ROSTER } from '../../logic/group'
import { busOrder } from '../../logic/boarding'
import { PenumpangBus } from './Penumpang'
import { Fleet, Prop, PropInst, type Ride } from './Props'
import { Inst, Plaque, type InstItem } from '../madinah/parts'

const { hx: HX, hz: HZ } = BUS
/** panjang satu pola pemandangan yang diulang */
const L = 160
const SEAT_W = HX - 0.45
const SIT = SIT_VALUE

/** kendaraan lain di jalan: `x` lajurnya, `v` lajunya (m/dtk, negatif = berlawanan arah). Bus pemain melaju di x = 0 */
const LALIN = Array.from({ length: 13 }, (_, i) => {
  const lawan = i % 3 !== 0
  return { x: lawan ? 7.8 : 3.3, v: lawan ? -(20 + (i % 4) * 2) : 25 + (i % 5), z0: i * 41, bus: i % 5 === 1, c: ['#f3f3ef', '#5a6a86', '#d8d8d2', '#c9b27a', '#8a8f96', '#ffffff'][i % 6] }
})
const PANJANG_LALIN = LALIN.length * 41
function LaluLintas({ laju }: { laju: { current: { v: number } } }) {
  const list = useMemo<(Ride & { z: number })[]>(() => LALIN.map((k) => ({ p: [k.x, -1, 0], ry: (Math.sign(k.v) * Math.PI) / 2, c: k.bus ? '#ffffff' : k.c, bus: k.bus, z: k.z0 })), [])
  const step = useCallback((dt: number) => list.forEach((r, i) => {
    r.z = (((r.z + (LALIN[i].v - laju.current.v) * dt) % PANJANG_LALIN) + PANJANG_LALIN) % PANJANG_LALIN
    r.p[2] = r.z - PANJANG_LALIN / 2
  }), [list, laju])
  return <Fleet list={list} step={step} />
}

/** pemandangan di luar jendela: bergerak mundur saat bus berjalan */
function Scenery({ city, moving }: { city: ArrivalCity; moving: boolean }) {
  const grp = useRef<THREE.Group>(null), st = useRef({ off: 0, v: 0 }), geser = useRef(0)
  const copies = [-1, 0, 1, 2]
  const { hills, lamps, dashes, kurma, pagar } = useMemo(() => {
    let seed = city === 'jed' ? 7 : 19
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const hills: InstItem[] = [], lamps: InstItem[] = [], dashes: InstItem[] = [], kurma: Mod[] = [], pagar: InstItem[] = []
    for (const k of copies) {
      for (let i = 0; i < 14; i++) {
        const side = i % 2 ? 1 : -1, r = 10 + rnd() * 26
        hills.push({ p: [side * (45 + rnd() * 90), -1, k * L + rnd() * L], s: [r, r * (0.5 + rnd() * 0.6), r], c: ['#b79f76', '#a88f68', '#c2ab84'][i % 3] })
      }
      for (let z = 0; z < L; z += 32) { lamps.push({ p: [-7.5, 3, k * L + z] }, { p: [11, 3, k * L + z + 16] }) }
      // kurma di kedua tepi jalan, lebih rapat di Madinah
      for (let z = 5; z < L; z += city === 'med' ? 13 : 23) for (const x of [-10.5, 15]) { const s = 0.85 + rnd() * 0.4; kurma.push({ p: [x + (rnd() - 0.5) * 2.5, -1, k * L + z + rnd() * 6], ry: rnd() * 6, s: [s, s, s] }) }
      for (const x of [-6.4, 11.6]) pagar.push({ p: [x, -0.45, k * L + L / 2] })
      for (let z = 0; z < L; z += 8) dashes.push({ p: [5, -0.97, k * L + z] })
    }
    return { hills, lamps, dashes, kurma, pagar }
  }, [city]) // eslint-disable-line react-hooks/exhaustive-deps
  useFrame((_, dt) => {
    const s = st.current
    s.v += ((moving ? 24 : 0) - s.v) * Math.min(1, dt * 0.9)
    s.off = (s.off + s.v * dt) % L
    if (grp.current) grp.current.position.z = -s.off
    geser.current = -s.off
  })
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.02, 0]}><planeGeometry args={[900, 900]} /><meshStandardMaterial color="#c9b48a" roughness={1} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2.5, -1, 0]}><planeGeometry args={[16, 900]} /><meshStandardMaterial color="#4a4d52" roughness={0.9} /></mesh>
      <group ref={grp}>
        <Inst items={hills} shadow={false}><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial roughness={1} flatShading userData={{ noBrick: true }} /></Inst>
        <Inst items={lamps} shadow={false}><cylinderGeometry args={[0.12, 0.16, 8, 8]} /><meshStandardMaterial color="#8a8f96" userData={{ noBrick: true }} /></Inst>
        <Inst items={dashes} shadow={false}><boxGeometry args={[0.2, 0.02, 3]} /><meshStandardMaterial color="#f1ece0" userData={{ noBrick: true }} /></Inst>
        <Inst items={pagar} shadow={false}><boxGeometry args={[0.06, 0.32, L]} /><meshStandardMaterial color="#c9ccd1" metalness={0.4} roughness={0.5} userData={{ noBrick: true }} /></Inst>
        {copies.map((k) => <Plaque key={k} lines={AIRPORTS[city].destSign} position={[10.5, 3.4, k * L + 90]} ry={Math.PI} width={7} />)}
      </group>
      <InstLod name="kurma" items={kurma} geserZ={geser} />
      <LaluLintas laju={st} />
    </>
  )
}

/** Interior bus rombongan dari bandara ke hotel. Dinding digambar dari sisi dalam supaya kamera di luar tetap melihat ke dalam. */
export function BusRide({ city }: { city: ArrivalCity }) {
  const moving = useGame((s) => { const st = stepsFor(s.mode); return !!st && !s.mission.done && st[s.mission.index]?.id === 'perjalanan' && s.mission.waited > 0 })
  const still = useRef(0), sit = useRef(SIT)
  // penumpang beridentitas: anggota rombongan yang tercatat duduk di bus, di kursi dari depan ke belakang (mutawwif berdiri di depan)
  const onBus = useGame((g) => (g.mode === 'keMakkah' ? ROSTER.filter((id) => id !== TRAVEL_GROUP.mutawwifId && g.party.npcs[id]?.boarded).map((id) => `${id}:${g.party.npcs[id].clothing}`).join(',') : ''))
  const party = useMemo(() => {
    if (!onBus) return null
    const free = [...BUS.rows].reverse().flatMap((z) => [-1, 1].map((side) => ({ x: side * 0.87, z }))).filter((q) => !(q.x > 0 && q.z === BUS.seat[1]))
    return busOrder(onBus.split(',').map((t) => t.split(':')[0])).slice(0, free.length).map((id, i) => ({ id, ...free[i], look: npcLook(NPC_BY_ID[id], onBus.includes(`${id}:ihram`) ? 'ihram' : 'perjalanan') }))
  }, [onBus])
  const pz = BUS.seat[1]
  // kursi: dua sisi lorong; kursi pemain dibiarkan kosong dan tanpa tabrakan
  const seats = BUS.rows.flatMap((z) => [-1, 1].map((s) => ({ x: s * (0.45 + SEAT_W / 2), z, mine: s > 0 && z === pz })))
  const seatItems = useMemo(() => seats.filter((s) => !s.mine).map((s) => ({ p: [s.x, 0, s.z] as [number, number, number] })), []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[HX, 0.5, HZ]} position={[0, -0.5, 0]} />
        <CuboidCollider args={[0.15, 1.5, HZ]} position={[-HX - 0.15, 1.5, 0]} />
        <CuboidCollider args={[0.15, 1.5, HZ]} position={[HX + 0.15, 1.5, 0]} />
        <CuboidCollider args={[HX, 1.5, 0.15]} position={[0, 1.5, -HZ - 0.15]} />
        <CuboidCollider args={[HX, 1.5, 0.15]} position={[0, 1.5, HZ + 0.15]} />
        {seats.filter((s) => !s.mine).map((s) => <CuboidCollider key={`${s.x}${s.z}`} args={[SEAT_W / 2, 0.6, 0.25]} position={[s.x, 0.6, s.z]} />)}
        <CuboidCollider args={[0.5, 0.6, 0.5]} position={[-0.75, 0.6, 5.2]} />
      </RigidBody>
      <Prop name="bus_dalam" shadow={false} />
      <PropInst name="kursi_bus" items={seatItems} />
      {seats.filter((s) => s.mine).map((s) => <Prop key="mine" name="kursi_bus" p={[s.x, 0, s.z]} c="#a8f0c0" shadow={false} />)}
      <Plaque lines={['Pintu']} position={[HX - 0.02, 2.15, 4.8]} ry={-Math.PI / 2} width={1} />
      <Plaque lines={['Kursi Anda']} position={[HX - 0.02, 2.15, pz]} ry={-Math.PI / 2} width={1.5} />

      {/* sopir, pembimbing dan jamaah */}
      <group position={[-0.75, 0.05, 4.9]}><Character speed={still} outfit="staff" pray={sit} /></group>
      <group position={[-0.2, 0, 4.1]} rotation={[0, Math.PI, 0]}><Character speed={still} outfit="staff" look={party ? MUTAWWIF_LOOK : GUIDE_LOOK} hero pose="Talk" /></group>
      {/* bab perjalanan ke Makkah: yang duduk adalah rombongan beridentitas yang sama (V12 fase G); di bus bandara penumpang tanpa nama */}
      {party
        ? party.map((r) => <group key={r.id} position={[r.x, 0.05, r.z - 0.05]}><Character speed={still} outfit={r.look.outfit === 'ihram' ? 'ihram' : r.look.outfit === 'staff' ? 'staff' : 'thobe'} look={r.look} pray={sit} /></group>)
        : <PenumpangBus ihram={city === 'jed'} />}
      <Scenery city={city} moving={moving} />
      <pointLight position={[0, 2.1, -2]} intensity={10} distance={12} color="#fff1d6" />
      <pointLight position={[0, 2.1, 3]} intensity={10} distance={12} color="#fff1d6" />
    </>
  )
}
