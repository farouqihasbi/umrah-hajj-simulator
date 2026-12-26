'use client'
import { Suspense, useMemo } from 'react'
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { ABRAJ_DOOR, ARCADE, CLOCK, PORTAL, arcadeRuns, cityWalls, northFace, runsOf, tower } from '../config/abraj'
import { ABRAJ_BODY, bays, clockHead, gateway } from './abrajModules'
import { hotelsGeo } from './hotelGeo'
import { WORLD_RECT } from '../config/lantaiMataf'
import { capGeo, runBox } from './haram/geo'
import { ABRAJ_URL, InstLod, partsOf, useAbrajLight } from './haram/InstLod'
import { Plaque, Sign } from './madinah/parts'
import { facadeLights, facadeTexture } from './textures'

const GOLD = '#D4A646'

/** model Abraj Al-Bait dari Blender: badan bertekstur, petak kaki podium, gapura, dan kepala Menara Jam */
function Model({ night }: { night: boolean }) {
  const { nodes } = useGLTF(ABRAJ_URL)
  useAbrajLight(night)
  const body = useMemo(() => ABRAJ_BODY.flatMap((n) => partsOf(nodes, n).map((m, i) => ({ key: n + i, m }))), [nodes])
  const mods = useMemo(() => ({ ...bays(), gate: gateway(), head: clockHead() }), [])
  return (
    <>
      {body.map(({ key, m }) => <mesh key={key} geometry={m.geometry} material={m.material} castShadow receiveShadow />)}
      <InstLod name="petak" items={mods.petak} />
      <InstLod name="sayap" items={mods.sayap} shadow />
      <InstLod name="gapura" items={mods.gate} shadow />
      <InstLod name="kepala" items={mods.head} />
    </>
  )
}

/**
 * Kompleks Abraj Al-Bait dan hotel di sekitar Masjidil Haram, dari tapak dan tinggi OpenStreetMap (config/abraj.ts, data/abrajOsm.ts).
 * Abraj memakai model Blender (abraj.glb); bangunan sekitar digabung menjadi dua geometri. Letak pintu dan susunan muka bangunan adalah
 * perkiraan. Bidang kaligrafi Menara Jam (di atas muka jam dan pita di bawahnya) dibiarkan kosong: perlu aset kaligrafi.
 */
export function Abraj({ night = false }: { night?: boolean }) {
  const g = useMemo(() => ({
    // berlubang di bawah pelat lantai dasar, yang sendiri berlubang di Mataf dan di jalan turunnya
    tanah: capGeo([[-2060, -1940], [1940, -1940], [1940, 2060], [-2060, 2060]], [WORLD_RECT], -0.12), h: hotelsGeo(), walls: cityWalls().map((r) => ({ ...runBox(r), t: 0.5 })),
    // petak dan gapura menonjol dari garis dinding, jadi tabrakannya lebih tebal
    front: [...arcadeRuns().map((r) => ({ ...runBox(r), t: ARCADE.depth })), ...runsOf(PORTAL.p).filter(([a, b]) => Math.max(a[1], b[1]) < 317).map((r) => ({ ...runBox(r), t: 1.5 }))],
  }), [])
  const hotel = useMemo(() => new THREE.MeshStandardMaterial({ map: facadeTexture(), emissiveMap: facadeLights(), emissive: new THREE.Color('#ffd9a0'), emissiveIntensity: night ? 1.1 : 0, vertexColors: true, roughness: 0.55, userData: { brick: true } }), [night])
  const { mall, hotel: lobby } = ABRAJ_DOOR
  const glow = <meshStandardMaterial color="#6b4a24" emissive="#ffcf87" emissiveIntensity={night ? 0.7 : 0.22} roughness={0.4} userData={{ noBrick: true }} />
  const gold = <meshStandardMaterial color={GOLD} metalness={0.4} roughness={0.4} />
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {[...g.walls, ...g.front].map((b, i) => <CuboidCollider key={i} args={[b.half, 10, b.t]} position={[b.x, 10, b.z]} rotation={[0, b.ry, 0]} />)}
      </RigidBody>
      {/* tanah di luar pelataran marmer, tempat hotel-hotel berdiri */}
      <mesh geometry={g.tanah}><meshStandardMaterial color="#cbbfa6" roughness={0.95} userData={{ noBrick: true }} /></mesh>
      <Suspense fallback={null}><Model night={night} /></Suspense>
      <mesh geometry={g.h.wall} material={hotel} castShadow receiveShadow />
      <mesh geometry={g.h.roof} receiveShadow><meshStandardMaterial vertexColors roughness={0.6} userData={{ noBrick: true }} /></mesh>
      {/* pintu mal di dalam relung gapura */}
      <group position={[mall.x, 0, mall.z + 2.75]}>
        <mesh position={[0, 2.6, 0]} rotation={[0, Math.PI, 0]}><planeGeometry args={[6.4, 5.2]} />{glow}</mesh>
        <mesh position={[0, 5.4, -0.2]}><boxGeometry args={[7, 0.35, 0.8]} />{gold}</mesh>
        <Plaque lines={['ABRAJ AL-BAIT MALL', 'أبراج البيت']} position={[0, 7.6, -0.15]} ry={Math.PI} width={7.4} />
      </group>
      {/* pintu lobi hotel di etalase petak tengah */}
      <group position={[lobby.x, 0, lobby.z]}>
        <mesh position={[0, 2, -0.2]} rotation={[0, Math.PI, 0]}><planeGeometry args={[4.4, 4]} />{glow}</mesh>
        {[-1, 1].map((s) => <mesh key={s} position={[s * 2.1, 2.1, -0.3]}><boxGeometry args={[0.22, 4.2, 0.3]} />{gold}</mesh>)}
        <mesh position={[0, 4.35, -1.1]}><boxGeometry args={[5, 0.25, 2.2]} />{gold}</mesh>
        <Plaque lines={['PULLMAN ZAMZAM', 'لوبي الفندق']} position={[0, 5.7, -1.15]} ry={Math.PI} width={5} />
      </group>
      <Sign lines={['Menara Jam Makkah']} position={[CLOCK.x, 96, northFace(tower('jam'), CLOCK.x) - 6]} width={18} />
      <Sign lines={['Menara Zamzam']} position={[-135, 96, northFace(tower('zamzam'), -135) - 6]} width={14} />
    </>
  )
}
