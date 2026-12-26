'use client'
import { Suspense, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { CuboidCollider, CylinderCollider, RigidBody, TrimeshCollider, type RapierRigidBody } from '@react-three/rapier'
import * as THREE from 'three'
import { BAY, GOLF, LANE, LANE_LEN, ROOF_Y, START_LINE, laneAt, laneEdge, laneNear } from '../../config/atap'
import { roofWells } from '../../config/haramEscalators'
import { levelAt } from '../../config/fahd'
import { MAIN_OUTER, RING_OUTER, type Pt } from '../../config/haram'
import { canopies, parkedCarts, roofSolids, ticketBooth } from '../../data/haramAtap'
import { playerPos } from '../../input/input'
import { CART, cartStep } from '../../logic/golf'
import { Character, SIT_VALUE } from '../Character'
import { Plaque } from '../madinah/parts'
import { IHRAM, makeLook } from '../people/look'
import { ShowWhen } from './Decor'
import { capGeo, runBox } from './geo'
import { ATAP_URL, InstLod, partsOf } from './InstLod'

const edges = (p: Pt[]) => p.map((a, i): [Pt, Pt] => [a, p[(i + 1) % p.length]])
const onRoof = (y: number) => levelAt(y) === 2

/** badan padat atap: pelat berlubang, tembok tepi luar dan dalam, dan bendanya (data/haramAtap.ts). Gambar pelatnya di Building.tsx */
function RoofSolids() {
  const g = useMemo(() => {
    const path = (p: Pt[]) => p.map(([x, z]) => new THREE.Vector2(x, -z)), shape = new THREE.Shape(path(MAIN_OUTER))
    for (const h of [RING_OUTER, ...roofWells()]) shape.holes.push(new THREE.Path(path(h)))
    const v = new Float32Array(new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, ROOF_Y - 0.6, 0).toNonIndexed().attributes.position.array)
    return { slab: [v, new Uint32Array(v.length / 3).map((_, i) => i)] as [Float32Array, Uint32Array], walls: [...edges(MAIN_OUTER), ...edges(RING_OUTER)].map(runBox), solids: roofSolids() }
  }, [])
  return (
    <RigidBody type="fixed" colliders={false}>
      <TrimeshCollider args={g.slab} />
      {g.walls.map((b, i) => <CuboidCollider key={`t${i}`} args={[b.half, 1.1, 0.5]} position={[b.x, ROOF_Y + 1.1, b.z]} rotation={[0, b.ry, 0]} />)}
      {g.solids.map((s, i) => s.r
        ? <CylinderCollider key={i} args={[s.h / 2, s.r]} position={[s.x, ROOF_Y + s.h / 2, s.z]} />
        : <CuboidCollider key={i} args={[s.hw, s.h / 2, s.hd]} position={[s.x, ROOF_Y + s.h / 2, s.z]} rotation={[0, s.ry, 0]} />)}
    </RigidBody>
  )
}

/** lajur kereta: permukaan lebih gelap dengan garis tepi, dan garis awal putaran searah Hajar Aswad */
function Lane() {
  const g = useMemo(() => {
    const [a, b] = START_LINE, l = Math.hypot(b[0] - a[0], b[1] - a[1])
    return {
      road: capGeo(laneEdge(LANE.half), [laneEdge(-LANE.half)], ROOF_Y + 0.015),
      lines: [LANE.half, -LANE.half + 0.18].map((s) => capGeo(laneEdge(s), [laneEdge(s - 0.18)], ROOF_Y + 0.025)),
      start: { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, l, ry: Math.atan2(b[0] - a[0], b[1] - a[1]) },
    }
  }, [])
  return (
    <>
      <mesh geometry={g.road} receiveShadow><meshStandardMaterial color="#b9b4a8" roughness={0.75} userData={{ noBrick: true }} /></mesh>
      {g.lines.map((geo, i) => <mesh key={i} geometry={geo}><meshStandardMaterial color="#0E4F45" roughness={0.6} userData={{ noBrick: true }} /></mesh>)}
      <mesh position={[g.start.x, ROOF_Y + 0.03, g.start.z]} rotation={[0, g.start.ry, 0]}><boxGeometry args={[0.5, 0.02, g.start.l]} /><meshStandardMaterial color="#2f9e5f" emissive="#1c7a45" emissiveIntensity={0.5} userData={{ noBrick: true }} /></mesh>
    </>
  )
}

/** sopir dan dua penumpang berihram per kereta; hanya ada selama pemain di atap */
const SEATS: [number, number][] = [[0.36, 0.94], [-0.34, 0.3], [0.32, -0.97]]
const LOOKS = Array.from({ length: GOLF.moving }, (_, c) => [makeLook(701 + c, 'staff', { female: false }), ...[0, 1].map((k) => makeLook(733 + c * 5 + k, 'haram', { female: false, outfit: 'ihram', cloth: IHRAM, age: 2, sling: false }))])

/** kereta golf yang mengitari Ka'bah di lajurnya, searah tawaf; berhenti bila ada kereta atau pemain di depannya (logic/golf.ts) */
function MovingCarts() {
  const { nodes } = useGLTF(ATAP_URL), parts = useMemo(() => partsOf(nodes, 'at_kereta_lod0'), [nodes])
  const bodies = useRef<(RapierRigidBody | null)[]>([]), s = useRef(Array.from({ length: GOLF.moving }, (_, i) => (BAY + 40 + (i * LANE_LEN) / GOLF.moving) % LANE_LEN))
  const sit = useRef(SIT_VALUE), still = useRef(0), [people, setPeople] = useState(onRoof(playerPos.y))
  const start = useMemo(() => s.current.map((v) => laneAt(v)), [])
  useFrame((_, dt) => {
    const up = onRoof(playerPos.y)
    if (up !== people) setPeople(up)
    if (!up) return
    const near = laneNear(playerPos.x, playerPos.z)
    s.current = cartStep(s.current, Math.min(dt, 0.1), LANE_LEN, near.d < CART.side ? near.s : null)
    s.current.forEach((v, i) => {
      const { p, ry } = laneAt(v), b = bodies.current[i]
      b?.setNextKinematicTranslation({ x: p[0], y: ROOF_Y, z: p[1] }); b?.setNextKinematicRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) })
    })
  })
  return (
    <>
      {start.map(({ p, ry }, i) => (
        <RigidBody key={i} ref={(b) => { bodies.current[i] = b }} type="kinematicPosition" colliders={false} position={[p[0], ROOF_Y, p[1]]} rotation={[0, ry, 0]}>
          <CuboidCollider args={[GOLF.w / 2, GOLF.h / 2, GOLF.d / 2]} position={[0, GOLF.h / 2, 0]} />
          {parts.map((m) => <mesh key={m.uuid} geometry={m.geometry} material={m.material} position={m.position} quaternion={m.quaternion} scale={m.scale} castShadow receiveShadow />)}
          {people && SEATS.map(([x, z], k) => <group key={k} position={[x, 0.38, z]}><Character speed={still} outfit={k ? 'ihram' : 'staff'} look={LOOKS[i][k]} pray={sit} /></group>)}
        </RigidBody>
      ))}
    </>
  )
}

function Models() {
  const g = useMemo(() => ({ kanopi: canopies(), kereta: parkedCarts(), loket: [ticketBooth()] }), []), [k] = g.loket, ry = k.ry ?? 0
  const [a, b] = START_LINE
  return (
    <>
      <InstLod name="at_kanopi" items={g.kanopi} shadow /><InstLod name="at_kereta" items={g.kereta} /><InstLod name="at_loket" items={g.loket} />
      <MovingCarts />
      <Plaque lines={['KERETA GOLF · TAWAF', 'عربات الطواف']} position={[k.p[0] + Math.sin(ry) * 1.24, ROOF_Y + 2.32, k.p[2] + Math.cos(ry) * 1.24]} ry={ry} width={0.9} />
      {/* terbaca dari dalam dan dari luar lajur */}
      {[0, Math.PI].map((t) => <Plaque key={t} lines={['GARIS AWAL PUTARAN', 'searah Hajar Aswad']} position={[b[0], ROOF_Y + 2.5, b[1]]} ry={Math.atan2(a[0] - b[0], a[1] - b[1]) + t} width={3.2} />)}
      <mesh position={[b[0], ROOF_Y + 0.9, b[1]]}><cylinderGeometry args={[0.05, 0.05, 1.8, 8]} /><meshStandardMaterial color="#c6c9cc" metalness={0.7} roughness={0.35} userData={{ noBrick: true }} /></mesh>
    </>
  )
}

/** Lantai atap Masjidil Haram (config/atap.ts). Lajur dan modelnya hanya digambar dari atap; dari bawah tertutup tembok tepi dan pelatnya */
export function HaramAtap() {
  return (
    <>
      <RoofSolids />
      <ShowWhen when={onRoof}><Lane /><Suspense fallback={null}><Models /></Suspense></ShowWhen>
    </>
  )
}
