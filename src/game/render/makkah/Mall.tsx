'use client'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { MALL, RIDES } from '../../config/mall'
import { PRODUCT_LIST } from '../../data/shop'
import { useGame } from '../../state/store'
import { Character } from '../Character'
import { Block, Inst, Plaque, type InstItem } from '../madinah/parts'
import { PolyWalkers } from '../madinah/Quba'
import { marbleTexture } from '../textures'

const { hx: HX, hz: HZ, floor: F, top: TOP, hole: H } = MALL

/** eskalator: bidang miring dengan anak tangga yang bergerak */
export function Escalator({ from, to }: { from: [number, number, number]; to: [number, number, number] }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 16; c.height = 32
    const g = c.getContext('2d')!
    g.fillStyle = '#5a5d64'; g.fillRect(0, 0, 16, 32); g.fillStyle = '#c9ccd1'; g.fillRect(0, 0, 16, 5)
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 24); t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
  const dz = to[2] - from[2], dy = to[1] - from[1], len = Math.hypot(dz, dy), up = dy > 0
  useFrame((_, dt) => { tex.offset.y += dt * (up === dz < 0 ? 1.2 : -1.2) })
  return (
    <group position={[from[0], (from[1] + to[1]) / 2, (from[2] + to[2]) / 2]} rotation={[dz < 0 ? Math.atan2(dy, -dz) : Math.atan2(-dy, dz), 0, 0]}>
      <mesh position={[0, -0.25, 0]} castShadow><boxGeometry args={[1.5, 0.4, len]} /><meshStandardMaterial color="#3a3d44" /></mesh>
      <mesh position={[0, -0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.2, len]} /><meshStandardMaterial map={tex} /></mesh>
      {[-0.72, 0.72].map((x) => <mesh key={x} position={[x, 0.5, 0]}><boxGeometry args={[0.08, 1, len]} /><meshStandardMaterial color="#9cc4e0" transparent opacity={0.45} /></mesh>)}
    </group>
  )
}

/** Abraj Al-Bait Mall: atrium dua lantai (rekonstruksi interpretatif) */
export function Mall({ crowd }: { crowd: number }) {
  const meal = useGame((s) => s.meal)
  const speed = useRef(0)
  const marble = useMemo(() => { const t = marbleTexture(); t.repeat.set(HX * 2 / 2.5, HZ * 2 / 2.5); return t }, [])
  const wall = <meshStandardMaterial color="#efe6d2" roughness={0.8} />
  // pelat lantai atas di sekeliling lubang atrium: [cx, cz, lebar, dalam]
  const slabs: [number, number, number, number][] = [
    [0, (-HZ + H.z0) / 2, HX * 2, H.z0 + HZ], [0, (H.z1 + HZ) / 2, HX * 2, HZ - H.z1],
    [(-HX + H.x0) / 2, (H.z0 + H.z1) / 2, H.x0 + HX, H.z1 - H.z0], [(H.x1 + HX) / 2, (H.z0 + H.z1) / 2, HX - H.x1, H.z1 - H.z0],
  ]
  // pagar kaca di tepi lubang (ada celah di ujung eskalator)
  const rails: [number, number, number, number][] = [[(-11 + H.x1) / 2, H.z0, H.x1 + 11, 0.15], [(H.x0 + H.x1) / 2, H.z1, H.x1 - H.x0, 0.15], [H.x0, (H.z0 + H.z1) / 2, 0.15, H.z1 - H.z0], [H.x1, (H.z0 + H.z1) / 2, 0.15, H.z1 - H.z0]]
  const goods = useMemo<InstItem[]>(() => {
    const out: InstItem[] = [], list = PRODUCT_LIST.filter((p) => p.cat !== 'menu')
    for (const [z, y] of [[-19, F], [19, F]] as [number, number][]) for (let r = 0; r < 3; r++) for (let i = 0; i < 26; i++) out.push({ p: [-12.5 + i, y + 0.8 + r * 0.9, z], c: list[(i + r * 3 + (z > 0 ? 5 : 0)) % list.length].color })
    return out
  }, [])
  const loop = useMemo<[number, number][]>(() => [[-24, -11], [24, -11], [24, 5], [-24, 5], [-24, -11]], [])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[HX, 0.5, HZ]} position={[0, -0.5, 0]} />
        <CuboidCollider args={[HX, TOP / 2, 0.5]} position={[0, TOP / 2, -HZ - 0.5]} />
        <CuboidCollider args={[HX, TOP / 2, 0.5]} position={[0, TOP / 2, HZ + 0.5]} />
        <CuboidCollider args={[0.5, TOP / 2, HZ]} position={[-HX - 0.5, TOP / 2, 0]} />
        <CuboidCollider args={[0.5, TOP / 2, HZ]} position={[HX + 0.5, TOP / 2, 0]} />
        {slabs.map(([x, z, w, d], i) => (
          <group key={i} position={[x, F - 0.2, z]}>
            <CuboidCollider args={[w / 2, 0.2, d / 2]} />
            <mesh receiveShadow castShadow><boxGeometry args={[w, 0.4, d]} /><meshStandardMaterial color="#e9e1cf" roughness={0.4} /></mesh>
          </group>
        ))}
        {rails.map(([x, z, w, d], i) => (
          <group key={i} position={[x, F + 0.55, z]}>
            <CuboidCollider args={[w / 2, 0.55, d / 2]} />
            <mesh><boxGeometry args={[w, 1.1, d]} /><meshStandardMaterial color="#9cc4e0" transparent opacity={0.4} /></mesh>
          </group>
        ))}
        {/* lantai 1: dua toko dengan konter dan etalase kaca */}
        <Block x={0} z={-14.5} w={16} d={1} h={1.1} y={F} color="#6b4a2a" />
        <Block x={0} z={14.5} w={16} d={1} h={1.1} y={F} color="#6b4a2a" />
        {[[-11, -14.5], [11, -14.5], [-11, 14.5], [11, 14.5]].map(([x, z]) => (
          <group key={`${x}${z}`} position={[x, F, z]}>
            <CuboidCollider args={[1.5, 0.8, 0.6]} position={[0, 0.8, 0]} />
            <mesh position={[0, 0.8, 0]}><boxGeometry args={[3, 1.6, 1.2]} /><meshStandardMaterial color="#bfe0f2" transparent opacity={0.35} /></mesh>
            <mesh position={[0, 0.5, 0]}><boxGeometry args={[2.4, 0.5, 0.8]} /><meshStandardMaterial color="#D4A646" metalness={0.4} roughness={0.4} /></mesh>
          </group>
        ))}
        {/* lantai dasar: food court, meja, bangku, kios, lift kaca */}
        <Block x={0} z={17.5} w={16} d={1} h={1.1} color="#8a6a48" />
        {[[8, 12], [13, 14.5]].map(([x, z]) => (
          <group key={`${x}${z}`} position={[x, 0, z]}>
            <CylinderCollider args={[0.4, 0.7]} position={[0, 0.4, 0]} />
            <mesh position={[0, 0.76, 0]} castShadow><cylinderGeometry args={[0.8, 0.8, 0.08, 20]} /><meshStandardMaterial color="#f1ece0" /></mesh>
            <mesh position={[0, 0.38, 0]}><cylinderGeometry args={[0.08, 0.3, 0.76, 10]} /><meshStandardMaterial color="#4a4a4e" /></mesh>
          </group>
        ))}
        <Block x={0} z={-3} w={3} d={0.8} h={0.5} color="#8a6a48" />
        <Block x={6} z={-5} w={2.4} d={2.4} h={2.4} color="#2f6b46" />
        <group position={[25, 0, -14]}>
          <CuboidCollider args={[1.5, TOP / 2, 1.5]} position={[0, TOP / 2, 0]} />
          <mesh position={[0, TOP / 2, 0]}><boxGeometry args={[3, TOP, 3]} /><meshStandardMaterial color="#9cc4e0" transparent opacity={0.3} metalness={0.3} roughness={0.1} /></mesh>
          <mesh position={[0, F + 1.3, 0]}><boxGeometry args={[2.6, 2.6, 2.6]} /><meshStandardMaterial color="#D4A646" metalness={0.5} roughness={0.4} transparent opacity={0.7} /></mesh>
        </group>
      </RigidBody>

      {/* lantai, langit-langit, dinding (bidang menghadap ke dalam) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[HX * 2, HZ * 2]} /><meshStandardMaterial map={marble} roughness={0.25} /></mesh>
      <mesh position={[0, TOP, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[HX * 2, HZ * 2]} /><meshStandardMaterial color="#f6f1e4" emissive="#fff4d6" emissiveIntensity={0.25} /></mesh>
      <mesh position={[0, TOP / 2, -HZ]}><planeGeometry args={[HX * 2, TOP]} />{wall}</mesh>
      <mesh position={[0, TOP / 2, HZ]} rotation={[0, Math.PI, 0]}><planeGeometry args={[HX * 2, TOP]} />{wall}</mesh>
      <mesh position={[-HX, TOP / 2, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[HZ * 2, TOP]} />{wall}</mesh>
      <mesh position={[HX, TOP / 2, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[HZ * 2, TOP]} />{wall}</mesh>

      {RIDES.filter((r) => r.zone === 'mall').map((r, i) => <Escalator key={i} from={r.from} to={r.to} />)}
      <Inst items={goods} shadow={false}><boxGeometry args={[0.7, 0.6, 0.4]} /><meshStandardMaterial roughness={0.7} /></Inst>

      <Plaque lines={['TOKO KURMA & OLEH-OLEH']} position={[0, F + 4.4, -HZ + 0.1]} width={16} />
      <Plaque lines={['PARFUM & PERLENGKAPAN IBADAH']} position={[0, F + 4.4, HZ - 0.1]} ry={Math.PI} width={18} />
      <Plaque lines={['FOOD COURT']} position={[0, 4, HZ - 0.1]} ry={Math.PI} width={9} />
      <Plaque lines={['Pintu ke pelataran', 'Masjidil Haram']} position={[0, 4, -HZ + 0.1]} width={10} />
      <mesh position={[0, 1.6, -HZ + 0.06]}><planeGeometry args={[5, 3.2]} /><meshStandardMaterial color="#231a12" /></mesh>
      <Plaque lines={['PULLMAN ZAMZAM', 'lobi hotel']} position={[HX - 0.1, 4, 0]} ry={-Math.PI / 2} width={9} />
      <mesh position={[HX - 0.06, 1.6, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[4, 3.2]} /><meshStandardMaterial color="#231a12" /></mesh>
      <Plaque lines={['ATM']} position={[-HX + 0.1, 3, 3]} ry={Math.PI / 2} width={3} />
      <mesh position={[-HX + 0.3, 1, 3]}><boxGeometry args={[0.6, 2, 1.2]} /><meshStandardMaterial color="#3f5a72" /></mesh>
      <Plaque lines={['Toilet']} position={[-HX + 0.1, 3, -6]} ry={Math.PI / 2} width={3.4} />
      <Plaque lines={['Eskalator ↑']} position={[-13, 3.4, 11.6]} ry={Math.PI} width={4} />
      <Plaque lines={['Lift']} position={[25, 3.4, -12.4]} width={3} />

      {/* penjual, petugas food court, petugas kebersihan */}
      <group position={[0, F, -16.5]}><Character speed={speed} outfit="staff" /></group>
      <group position={[0, F, 16.5]} rotation={[0, Math.PI, 0]}><Character speed={speed} outfit="staff" /></group>
      <group position={[0, 0, 19]} rotation={[0, Math.PI, 0]}><Character speed={speed} outfit="staff" /></group>
      <group position={[-22, 0, -14]}><Character speed={speed} outfit="staff" /></group>
      <PolyWalkers poly={loop} count={Math.max(6, Math.round(crowd * 0.12))} />

      {/* pesanan di meja */}
      {meal && [0, 1, 2].slice(0, Math.min(3, meal.length)).map((i) => (
        <mesh key={i} position={[8 + Math.cos(i * 2.1) * 0.4, 0.85, 12 + Math.sin(i * 2.1) * 0.4]}><cylinderGeometry args={[0.18, 0.14, 0.08, 14]} /><meshStandardMaterial color={['#d9a441', '#efe0b8', '#b9542c'][i]} /></mesh>
      ))}
      <pointLight position={[-14, 10, 0]} intensity={160} distance={60} decay={1.4} color="#fff1d6" />
      <pointLight position={[14, 10, 0]} intensity={160} distance={60} decay={1.4} color="#fff1d6" />
      <pointLight position={[0, 4.5, 12]} intensity={60} distance={30} decay={1.5} color="#ffe2b0" />
      <pointLight position={[0, 4.5, -12]} intensity={60} distance={30} decay={1.5} color="#ffe2b0" />
    </>
  )
}
