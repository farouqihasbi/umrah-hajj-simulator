'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { ABRAJ_DOOR, CLOCK, CLOCK_SHOWS, cityWalls, clockHands, northFace, tower } from '../config/abraj'
import { abrajGeo, arcadeGeo, hotelsGeo } from './abrajGeo'
import { runBox } from './haram/geo'
import { Plaque, Sign } from './madinah/parts'
import { abrajLights, abrajTexture, facadeLights, facadeTexture } from './textures'

const GOLD = '#D4A646', FACE = '#f6f1df', GREEN = '#2f6b46', INK = '#1c1b19'
const wallMat = (map: THREE.Texture, lights: THREE.Texture, night: boolean) => new THREE.MeshStandardMaterial({ map, emissiveMap: lights, emissive: new THREE.Color('#ffd9a0'), emissiveIntensity: night ? 1.1 : 0, vertexColors: true, roughness: 0.55, userData: { brick: true } })

/** satu muka jam: bidang, cincin hijau, dua belas tanda jam dan dua jarum (menghadap +z) */
function ClockFace({ r, night }: { r: number; night: boolean }) {
  const h = clockHands(...CLOCK_SHOWS), mark = <meshStandardMaterial color={INK} userData={{ noBrick: true }} />
  return (
    <>
      <mesh><circleGeometry args={[r, 48]} /><meshStandardMaterial color={FACE} emissive={FACE} emissiveIntensity={night ? 1 : 0.2} userData={{ noBrick: true }} /></mesh>
      <mesh position={[0, 0, 0.1]}><ringGeometry args={[r * 0.9, r, 48]} /><meshStandardMaterial color={GREEN} emissive={GREEN} emissiveIntensity={night ? 0.8 : 0} userData={{ noBrick: true }} /></mesh>
      {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2, big = i % 3 === 0; return <mesh key={i} position={[Math.sin(a) * r * 0.79, Math.cos(a) * r * 0.79, 0.12]} rotation={[0, 0, -a]}><planeGeometry args={[big ? r * 0.075 : r * 0.04, r * 0.16]} />{mark}</mesh> })}
      {/* jarum berputar searah jarum jam dari angka 12; pangkalnya di pusat */}
      {([[h.hour, 0.5, 0.085], [h.minute, 0.74, 0.055]] as const).map(([a, l, w], i) => (
        <group key={i} rotation={[0, 0, -a]} position={[0, 0, 0.2 + i * 0.1]}><mesh position={[0, r * l * 0.42, 0]}><planeGeometry args={[r * w, r * l]} />{mark}</mesh></group>
      ))}
      <mesh position={[0, 0, 0.4]}><circleGeometry args={[r * 0.07, 20]} /><meshStandardMaterial color={GOLD} userData={{ noBrick: true }} /></mesh>
    </>
  )
}

/**
 * Kompleks Abraj Al-Bait dan hotel di sekitar Masjidil Haram, dari tapak dan tinggi OpenStreetMap (config/abraj.ts, data/abrajOsm.ts).
 * Semua bangunan digabung per bahan: tiga geometri untuk Abraj, dua untuk bangunan sekitar, tiga untuk deret lengkung di kaki podium.
 * Letak pintu, bentuk lengkung, warna batu dan pola jendela adalah perkiraan. Bidang tulisan di atas muka jam sengaja dibiarkan polos.
 */
export function Abraj({ night = false }: { night?: boolean }) {
  const g = useMemo(() => ({ a: abrajGeo(), h: hotelsGeo(), k: arcadeGeo(), walls: cityWalls().map(runBox) }), [])
  const m = useMemo(() => ({ abraj: wallMat(abrajTexture(), abrajLights(), night), hotel: wallMat(facadeTexture(), facadeLights(), night) }), [night])
  const C = CLOCK, D = ABRAJ_DOOR
  const door = (d: { x: number; z: number }, lines: string[], out = 1.7) => (
    <group key={d.x} position={[d.x, 0, d.z - out]}>
      <mesh position={[0, 3.2, -0.08]} rotation={[0, Math.PI, 0]}><planeGeometry args={[9.2, 6.4]} /><meshStandardMaterial color="#231a12" emissive="#ffcf87" emissiveIntensity={night ? 0.55 : 0.1} roughness={0.4} userData={{ noBrick: true }} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 4.8, 3.2, 0.4]}><boxGeometry args={[0.6, 6.4, 1.2]} /><meshStandardMaterial color={GOLD} metalness={0.4} roughness={0.4} /></mesh>)}
      <mesh position={[0, 6.6, -0.6]}><boxGeometry args={[12, 0.5, 3.2]} /><meshStandardMaterial color={GOLD} metalness={0.4} roughness={0.4} /></mesh>
      <Plaque lines={lines} position={[0, 9.2, -0.5]} ry={Math.PI} width={12} />
    </group>
  )
  const zamzam = tower('zamzam')
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {g.walls.map((b, i) => <CuboidCollider key={i} args={[b.half, 10, 0.5]} position={[b.x, 10, b.z]} rotation={[0, b.ry, 0]} />)}
      </RigidBody>
      {/* tanah di luar pelataran marmer, tempat hotel-hotel berdiri */}
      <mesh position={[-60, -0.12, 60]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[4000, 4000]} /><meshStandardMaterial color="#cbbfa6" roughness={0.95} userData={{ noBrick: true }} /></mesh>
      <mesh geometry={g.a.wall} material={m.abraj} castShadow receiveShadow />
      <mesh geometry={g.a.stone} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.5} userData={{ noBrick: true }} /></mesh>
      <mesh geometry={g.a.gold} castShadow><meshStandardMaterial vertexColors metalness={0.45} roughness={0.35} userData={{ noBrick: true }} /></mesh>
      <mesh geometry={g.h.wall} material={m.hotel} castShadow receiveShadow />
      <mesh geometry={g.h.roof} receiveShadow><meshStandardMaterial vertexColors roughness={0.6} userData={{ noBrick: true }} /></mesh>
      <mesh geometry={g.k.stone} castShadow receiveShadow><meshStandardMaterial color="#efe4c9" roughness={0.45} /></mesh>
      <mesh geometry={g.k.glass}><meshStandardMaterial color="#2a3a44" emissive="#ffcf87" emissiveIntensity={night ? 0.5 : 0.04} metalness={0.3} roughness={0.2} userData={{ noBrick: true }} /></mesh>
      <mesh geometry={g.k.trim}><meshStandardMaterial color={GOLD} metalness={0.4} roughness={0.35} /></mesh>
      {/* empat muka jam pada bidang bloknya, dan bulan sabit di puncak 601 m */}
      {[[0, 1, C.hz, C.rNS], [Math.PI, -1, C.hz, C.rNS], [Math.PI / 2, 1, C.hx, C.rEW], [-Math.PI / 2, -1, C.hx, C.rEW]].map(([ry, s, d, r], i) => (
        <group key={i} position={i < 2 ? [C.x, C.y, C.z + s * (d + 0.3)] : [C.x + s * (d + 0.3), C.y, C.z]} rotation={[0, ry, 0]}><ClockFace r={r} night={night} /></group>
      ))}
      <mesh position={[C.x, (C.moon + C.top) / 2 + 1, C.z]} rotation={[0, 0, Math.PI * 0.78]}><torusGeometry args={[9.6, 1.6, 8, 28, Math.PI * 1.45]} /><meshStandardMaterial color="#e7c860" metalness={0.5} roughness={0.3} userData={{ noBrick: true }} /></mesh>
      {door(D.mall, ['ABRAJ AL-BAIT MALL', 'أبراج البيت'])}
      {door(D.hotel, ['PULLMAN ZAMZAM', 'لوبي الفندق'], 0.8)}
      <Sign lines={['Menara Jam Makkah']} position={[C.x, 96, northFace(tower('jam'), C.x) - 6]} width={18} />
      <Sign lines={['Menara Zamzam']} position={[-135, 96, northFace(zamzam, -135) - 6]} width={14} />
    </>
  )
}
