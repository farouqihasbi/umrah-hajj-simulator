'use client'
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { playerPos } from '../../input/input'

// Perabot hotel bergaya balok mainan. Semua bentuk dirakit dari kotak dan silinder sederhana;
// pola sambungan balok digambar oleh shader gaya balok (render/brickStyle.ts), jadi tidak ada geometri tambahan.
// Komponen di sini hanya tampilan: tabrakan dipasang oleh pemanggil (Block) untuk benda yang besar.
type V3 = [number, number, number]
const WOOD = '#6b4a2a', GOLD = '#D4A646', GREEN = '#0E4F45', LINEN = '#f6f2e8'

/** kotak berwarna; `p` = pusat, `s` = ukuran */
export function Bx({ p, s, c, r = 0.6 }: { p: V3; s: V3; c: string; r?: number }) {
  return <mesh position={p} castShadow receiveShadow><boxGeometry args={s} /><meshStandardMaterial color={c} roughness={r} /></mesh>
}
const Cyl = ({ p, r, h, c, seg = 16 }: { p: V3; r: number; h: number; c: string; seg?: number }) => (
  <mesh position={p} castShadow><cylinderGeometry args={[r, r, h, seg]} /><meshStandardMaterial color={c} roughness={0.5} /></mesh>
)
/** panel kaca plastik bening */
export const Glass = ({ p, s, o = 0.35 }: { p: V3; s: V3; o?: number }) => (
  <mesh position={p}><boxGeometry args={s} /><meshStandardMaterial color="#9cc4e0" transparent opacity={o} roughness={0.2} /></mesh>
)

/** sofa: dudukan, sandaran dan dua lengan; menghadap +z sebelum diputar */
export function Sofa({ at, ry = 0, w = 2.6, c = '#3f5a72' }: { at: [number, number]; ry?: number; w?: number; c?: string }) {
  return (
    <group position={[at[0], 0, at[1]]} rotation={[0, ry, 0]}>
      <Bx p={[0, 0.25, 0]} s={[w, 0.5, 1]} c={c} />
      <Bx p={[0, 0.7, -0.38]} s={[w, 0.55, 0.24]} c={c} />
      <Bx p={[-w / 2 + 0.12, 0.55, 0.05]} s={[0.24, 0.3, 0.9]} c={c} />
      <Bx p={[w / 2 - 0.12, 0.55, 0.05]} s={[0.24, 0.3, 0.9]} c={c} />
      {[-0.6, 0.6].map((x) => <Bx key={x} p={[x * (w / 2.6), 0.56, 0.08]} s={[w / 2 - 0.34, 0.12, 0.7]} c="#587a96" />)}
    </group>
  )
}
/** meja: daun meja dan satu kaki tengah */
export function Table({ at, w = 1.2, d = 0.8, h = 0.45, c = WOOD }: { at: [number, number]; w?: number; d?: number; h?: number; c?: string }) {
  return (
    <group position={[at[0], 0, at[1]]}>
      <Bx p={[0, h - 0.05, 0]} s={[w, 0.1, d]} c={c} r={0.4} />
      <Bx p={[0, (h - 0.1) / 2, 0]} s={[0.24, h - 0.1, 0.24]} c="#3a2a1a" />
    </group>
  )
}
export function Chair({ at, ry = 0, c = '#8a6a48' }: { at: [number, number]; ry?: number; c?: string }) {
  return (
    <group position={[at[0], 0, at[1]]} rotation={[0, ry, 0]}>
      <Bx p={[0, 0.42, 0]} s={[0.46, 0.08, 0.46]} c={c} />
      <Bx p={[0, 0.72, -0.2]} s={[0.46, 0.6, 0.07]} c={c} />
      <Bx p={[0, 0.19, 0]} s={[0.14, 0.38, 0.14]} c="#3a2a1a" />
    </group>
  )
}
/** lampu berdiri dengan kap menyala */
export function FloorLamp({ at, on = true }: { at: [number, number]; on?: boolean }) {
  return (
    <group position={[at[0], 0, at[1]]}>
      <Cyl p={[0, 0.04, 0]} r={0.22} h={0.08} c="#3a3d44" />
      <Cyl p={[0, 0.8, 0]} r={0.04} h={1.5} c={GOLD} seg={8} />
      <mesh position={[0, 1.65, 0]}><cylinderGeometry args={[0.2, 0.3, 0.36, 16]} /><meshBasicMaterial color={on ? '#fff1c4' : '#8a8576'} /></mesh>
    </group>
  )
}
/** lampu gantung bundar di langit-langit */
export const CeilingLamp = ({ p, on = true, r = 0.5 }: { p: V3; on?: boolean; r?: number }) => (
  <group position={p}>
    <mesh><cylinderGeometry args={[r, r * 0.8, 0.14, 20]} /><meshBasicMaterial color={on ? '#fff4d2' : '#8a8576'} /></mesh>
    <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[r * 1.12, r * 1.12, 0.06, 20]} /><meshStandardMaterial color={GOLD} roughness={0.4} /></mesh>
  </group>
)
export function Plant({ at, s = 1 }: { at: [number, number]; s?: number }) {
  return (
    <group position={[at[0], 0, at[1]]} scale={s}>
      <Cyl p={[0, 0.25, 0]} r={0.28} h={0.5} c="#b98e6a" />
      <mesh position={[0, 0.95, 0]} castShadow><icosahedronGeometry args={[0.5, 1]} /><meshStandardMaterial color="#3f8a3c" roughness={0.9} flatShading /></mesh>
      <mesh position={[0.18, 1.45, 0.1]} castShadow><icosahedronGeometry args={[0.3, 1]} /><meshStandardMaterial color="#4a9a46" roughness={0.9} flatShading /></mesh>
    </group>
  )
}
/** koper tegak beroda dengan gagang */
export function Suitcase({ at, ry = 0, c = '#3f5a72', y = 0, flat = false }: { at: [number, number]; ry?: number; c?: string; y?: number; flat?: boolean }) {
  return (
    <group position={[at[0], y, at[1]]} rotation={[flat ? -Math.PI / 2 : 0, ry, 0]}>
      <Bx p={[0, 0.36, 0]} s={[0.46, 0.66, 0.26]} c={c} r={0.45} />
      <Bx p={[0, 0.36, 0.135]} s={[0.36, 0.5, 0.02]} c="#2b3f52" />
      <Bx p={[0, 0.78, 0]} s={[0.26, 0.16, 0.04]} c="#22262b" />
      {[-0.17, 0.17].map((x) => <Cyl key={x} p={[x, 0.03, 0]} r={0.04} h={0.05} c="#16181b" seg={8} />)}
    </group>
  )
}
/** jam dinding; jarum mengikuti waktu permainan */
const HOUR: Record<string, number> = { subuh: 5, pagi: 8, siang: 12, sore: 16, magrib: 18, isya: 20, malam: 21 }
export function WallClock({ p, ry = 0, tod = 'siang' }: { p: V3; ry?: number; tod?: string }) {
  const h = HOUR[tod] ?? 12
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.46, 0.46, 0.06, 28]} /><meshStandardMaterial color={GOLD} roughness={0.4} /></mesh>
      <mesh position={[0, 0, 0.04]}><circleGeometry args={[0.39, 28]} /><meshBasicMaterial color="#fafcfb" /></mesh>
      {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <mesh key={i} position={[Math.sin(a) * 0.33, Math.cos(a) * 0.33, 0.045]}><circleGeometry args={[i % 3 ? 0.014 : 0.026, 8]} /><meshBasicMaterial color="#14181c" /></mesh> })}
      <group position={[0, 0, 0.05]} rotation={[0, 0, -((h % 12) / 12) * Math.PI * 2]}><mesh position={[0, 0.1, 0]}><planeGeometry args={[0.04, 0.22]} /><meshBasicMaterial color="#14181c" /></mesh></group>
      <group position={[0, 0, 0.055]}><mesh position={[0, 0.15, 0]}><planeGeometry args={[0.026, 0.32]} /><meshBasicMaterial color="#14181c" /></mesh></group>
    </group>
  )
}
/** pintu lift: dua daun logam, bingkai, tombol panggil dan penunjuk lantai; menghadap +z sebelum diputar */
export function LiftDoor({ p, ry = 0, w = 1.8 }: { p: V3; ry?: number; w?: number }) {
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <Bx p={[0, 1.25, 0]} s={[w + 0.4, 2.5, 0.08]} c="#3a3d44" />
      {[-1, 1].map((k) => <Bx key={k} p={[k * w / 4, 1.15, 0.05]} s={[w / 2 - 0.03, 2.2, 0.05]} c="#aeb3b8" r={0.3} />)}
      <Bx p={[0, 2.42, 0.06]} s={[0.6, 0.2, 0.04]} c="#14181c" />
      <mesh position={[0, 2.42, 0.085]}><planeGeometry args={[0.16, 0.1]} /><meshBasicMaterial color="#ffb347" /></mesh>
      <Bx p={[w / 2 + 0.36, 1.15, 0.05]} s={[0.16, 0.3, 0.05]} c="#c9ccd1" r={0.3} />
      <mesh position={[w / 2 + 0.36, 1.2, 0.08]}><circleGeometry args={[0.04, 12]} /><meshBasicMaterial color="#35e06f" /></mesh>
    </group>
  )
}
/**
 * bidang satu sisi: hanya terlihat dari arah hadapnya (`ry` 0 = menghadap +z). Dipakai untuk sekat dan pintu di tepi ruangan,
 * supaya kamera yang berada di baliknya tidak terhalang.
 */
export function Pane({ p, s, ry = 0, c = '#e9e2d0', o = 1 }: { p: V3; s: [number, number]; ry?: number; c?: string; o?: number }) {
  return <mesh position={p} rotation={[0, ry, 0]}><planeGeometry args={s} /><meshStandardMaterial color={c} roughness={o < 1 ? 0.2 : 0.7} transparent={o < 1} opacity={o} /></mesh>
}
/**
 * pintu kaca geser otomatis di dinding selatan ruangan: membuka saat pemain mendekat.
 * `at` = pusat ambang pintu, lebar bukaan `w` sepanjang x. Semua bidang menghadap ke dalam ruangan (-z).
 */
export function AutoDoor({ at, w = 3.6 }: { at: [number, number]; w?: number }) {
  const l = useRef<THREE.Group>(null), r = useRef<THREE.Group>(null), open = useRef(0)
  useFrame((_, dt) => {
    const near = Math.hypot(playerPos.x - at[0], playerPos.z - at[1]) < 4.5
    open.current = Math.max(0, Math.min(1, open.current + (near ? 1 : -1) * dt * 1.8))
    const k = open.current * (w / 2 - 0.1)
    if (l.current) l.current.position.x = -w / 4 - k
    if (r.current) r.current.position.x = w / 4 + k
  })
  return (
    <group position={[at[0], 0, at[1]]}>
      <Pane p={[0, 2.75, 0]} s={[w * 2 + 0.3, 0.3]} ry={Math.PI} c="#3a3d44" />
      {[-w, w].map((x) => <Pane key={x} p={[x * 0.75, 1.3, 0.01]} s={[w / 2, 2.6]} ry={Math.PI} c="#9cc4e0" o={0.3} />)}
      <group ref={l}><Pane p={[0, 1.3, 0]} s={[w / 2, 2.6]} ry={Math.PI} c="#9cc4e0" o={0.42} /><Pane p={[w / 4 - 0.03, 1.3, -0.01]} s={[0.06, 2.6]} ry={Math.PI} c="#c9ccd1" /></group>
      <group ref={r}><Pane p={[0, 1.3, 0]} s={[w / 2, 2.6]} ry={Math.PI} c="#9cc4e0" o={0.42} /><Pane p={[-w / 4 + 0.03, 1.3, -0.01]} s={[0.06, 2.6]} ry={Math.PI} c="#c9ccd1" /></group>
      <Bx p={[0, 0.012, -0.9]} s={[w, 0.02, 1.2]} c="#3a3d44" />
    </group>
  )
}
/** tempat tidur tunggal: kepala di sisi -x; panjang 2 m sepanjang x */
export function Bed({ at, c = GREEN }: { at: [number, number]; c?: string }) {
  return (
    <group position={[at[0], 0, at[1]]}>
      <Bx p={[0, 0.16, 0]} s={[2.05, 0.32, 1]} c={WOOD} />
      <Bx p={[0.02, 0.42, 0]} s={[1.96, 0.2, 0.94]} c={LINEN} r={0.9} />
      <Bx p={[0.42, 0.535, 0]} s={[1.16, 0.05, 0.96]} c={c} r={0.9} />
      <Bx p={[-0.72, 0.58, 0]} s={[0.4, 0.12, 0.66]} c="#ffffff" r={0.9} />
      <Bx p={[-1.0, 0.6, 0]} s={[0.1, 1.2, 1.04]} c={WOOD} />
      <Bx p={[-0.94, 0.95, 0]} s={[0.04, 0.3, 0.8]} c={GOLD} r={0.4} />
    </group>
  )
}
/** nakas dengan lampu tidur */
export function Nightstand({ at, on = true }: { at: [number, number]; on?: boolean }) {
  return (
    <group position={[at[0], 0, at[1]]}>
      <Bx p={[0, 0.25, 0]} s={[0.36, 0.5, 0.34]} c={WOOD} />
      <mesh position={[0, 0.66, 0]}><cylinderGeometry args={[0.07, 0.11, 0.2, 12]} /><meshBasicMaterial color={on ? '#fff1c4' : '#8a8576'} /></mesh>
    </group>
  )
}
/** rak koper: rangka rendah dengan bilah */
export function LuggageRack({ at }: { at: [number, number] }) {
  return (
    <group position={[at[0], 0, at[1]]}>
      {[-0.55, 0.55].map((x) => <Bx key={x} p={[x, 0.24, 0]} s={[0.08, 0.48, 0.62]} c="#3a2a1a" />)}
      {[-0.22, 0, 0.22].map((z) => <Bx key={z} p={[0, 0.46, z]} s={[1.2, 0.05, 0.12]} c={WOOD} />)}
    </group>
  )
}
/** kamar mandi kecil: sekat, shower kaca, wastafel dengan cermin, toilet. Sudut barat-utara di `at`, lebar `w` (x) dan dalam `d` (z) */
export function Bathroom({ at, w = 3.2, d = 1.8 }: { at: [number, number]; w?: number; d?: number }) {
  const T = '#e6eef2'
  return (
    <group position={[at[0], 0, at[1]]}>
      <Bx p={[w / 2, 0.012, d / 2]} s={[w, 0.02, d]} c={T} r={0.3} />
      {/* shower di sisi barat */}
      <Bx p={[0.5, 0.05, d / 2]} s={[0.9, 0.1, d - 0.2]} c="#fafcfb" r={0.3} />
      <Pane p={[0.98, 1.05, d / 2]} s={[d - 0.2, 2]} ry={Math.PI / 2} c="#9cc4e0" o={0.35} />
      <Cyl p={[0.2, 1.1, d - 0.25]} r={0.025} h={2} c="#c9ccd1" seg={8} />
      <Cyl p={[0.32, 2.05, d - 0.25]} r={0.12} h={0.04} c="#c9ccd1" seg={12} />
      {/* wastafel dan cermin di dinding selatan */}
      <Bx p={[1.7, 0.8, d - 0.24]} s={[0.8, 0.12, 0.44]} c="#fafcfb" r={0.3} />
      <Bx p={[1.7, 0.4, d - 0.24]} s={[0.7, 0.72, 0.36]} c={WOOD} />
      <Cyl p={[1.7, 0.94, d - 0.1]} r={0.025} h={0.18} c="#c9ccd1" seg={8} />
      <mesh position={[1.7, 1.6, d - 0.035]} rotation={[0, Math.PI, 0]}><planeGeometry args={[0.7, 0.8]} /><meshBasicMaterial color="#cfe3ee" /></mesh>
      {/* toilet di sisi timur */}
      <Bx p={[2.7, 0.2, d - 0.42]} s={[0.4, 0.4, 0.56]} c="#fafcfb" r={0.3} />
      <Bx p={[2.7, 0.55, d - 0.16]} s={[0.44, 0.5, 0.18]} c="#fafcfb" r={0.3} />
      <Bx p={[2.7, 0.42, d - 0.44]} s={[0.42, 0.04, 0.5]} c="#dfe6ea" r={0.3} />
    </group>
  )
}
/** set meja makan: meja dan empat kursi */
export function DiningSet({ at }: { at: [number, number] }) {
  return (
    <group>
      <Table at={at} w={1.1} d={1.1} h={0.76} />
      <Chair at={[at[0], at[1] - 0.85]} />
      <Chair at={[at[0], at[1] + 0.85]} ry={Math.PI} />
      <Chair at={[at[0] - 0.85, at[1]]} ry={Math.PI / 2} />
      <Chair at={[at[0] + 0.85, at[1]]} ry={-Math.PI / 2} />
      <Bx p={[at[0], 0.79, at[1]]} s={[0.3, 0.03, 0.3]} c="#fafcfb" />
    </group>
  )
}
/** troli: kotak beroda (troli kebersihan atau troli koper) */
export function Cart({ at, c = '#c9a227', load }: { at: [number, number]; c?: string; load?: string[] }) {
  return (
    <group position={[at[0], 0, at[1]]}>
      <Bx p={[0, 0.2, 0]} s={[1.1, 0.1, 0.6]} c={c} r={0.4} />
      {[-0.5, 0.5].map((x) => <Cyl key={x} p={[x, 0.75, 0.26]} r={0.025} h={1.1} c={GOLD} seg={8} />)}
      {[-0.5, 0.5].map((x) => <Cyl key={x} p={[x, 0.75, -0.26]} r={0.025} h={1.1} c={GOLD} seg={8} />)}
      <Bx p={[0, 1.3, 0]} s={[1.1, 0.04, 0.6]} c={GOLD} r={0.4} />
      {[[-0.42, 0.24], [0.42, 0.24], [-0.42, -0.24], [0.42, -0.24]].map(([x, z]) => <Cyl key={`${x}${z}`} p={[x, 0.07, z]} r={0.07} h={0.06} c="#16181b" seg={8} />)}
      {load?.map((col, i) => <Bx key={i} p={[-0.3 + i * 0.3, 0.52, 0]} s={[0.26, 0.54, 0.44]} c={col} r={0.45} />)}
    </group>
  )
}
