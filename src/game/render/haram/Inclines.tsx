'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { ConvexHullCollider, CuboidCollider, RigidBody } from '@react-three/rapier'
import { FAHD, type Pt } from '../../config/haram'
import { FAHD_RISES, INCLINES, UPPER_H, fahdLanding, holeRails, runOf, slabY, slopeOf, type Incline } from '../../config/haramStairs'
import { Plaque } from '../madinah/parts'
import { runBox } from './geo'

const WHITE = '#fbf9f3', STONE = '#e4dfd2'
/** tebal bidang tabrakan dan tinggi dinding tepi */
const T = 0.3, SIDE_H = 1.0, LAND_T = 0.35

function InclinePart({ i }: { i: Incline }) {
  const run = runOf(i), th = slopeOf(i), h = i.h1 - i.h0, L = Math.hypot(run, h), yaw = Math.atan2(i.top[0] - i.bottom[0], i.top[1] - i.bottom[1])
  // titik tengah bidang miring, digeser setengah tebal ke bawah supaya permukaan atasnya tepat dari kaki ke puncak ruas ini
  const mid: [number, number, number] = [0, h / 2 - (T / 2) * Math.cos(th), run / 2 + (T / 2) * Math.sin(th)]
  // dinding tepi berujung tegak: kotak yang dimiringkan menjorok 0,4 m ke bordes dan menahan orang yang berbelok di sana
  const sides = useMemo(() => [-1, 1].map((s) => new Float32Array([0, 0.2].flatMap((w) => [[0, 0], [run, h]].flatMap(([z, y]) => [0, SIDE_H].flatMap((u) => [s * (i.width / 2 + w), y + u, z]))))), [i, run, h])
  const posts = useMemo(() => (i.kind === 'ramp' ? Array.from({ length: Math.floor(run / 8) }, (_, k) => (k + 1) * 8).filter((z) => z < run - 2) : []), [i, run])
  return (
    <>
      <group position={[i.bottom[0], i.h0, i.bottom[1]]} rotation={[0, yaw, 0]}>
        <CuboidCollider args={[i.width / 2, T / 2, L / 2]} position={mid} rotation={[-th, 0, 0]} />
        {sides.map((v, k) => <ConvexHullCollider key={k} args={[v]} />)}
        {i.kind === 'ramp' && <mesh position={mid} rotation={[-th, 0, 0]} castShadow receiveShadow><boxGeometry args={[i.width, T, L]} /><meshStandardMaterial color={STONE} roughness={0.55} /></mesh>}
        {/* ramp: tiang penyangga dari lantai sampai sisi bawah bidang */}
        {posts.map((z) => { const y = (z / run) * h - T; return <mesh key={z} position={[0, y / 2, z]} castShadow><boxGeometry args={[0.8, y, 0.8]} /><meshStandardMaterial color={WHITE} roughness={0.5} /></mesh> })}
        {(i.h0 <= 0 || i.h0 === UPPER_H) && <Plaque lines={[`${i.kind.toUpperCase()} · ${i.h0 < 0 ? 'LANTAI DASAR' : i.h0 ? 'ATAP' : 'LANTAI ATAS'}`]} position={[0, 3.6, 0.4]} ry={Math.PI} width={2.6} />}
        {/* di puncak jalan turun: terbaca dari lantai dasar oleh orang yang datang dari gerbang */}
        {i.h0 < 0 && <Plaque lines={[`${i.kind.toUpperCase()} · MATAF`, 'المطاف']} position={[0, h + 3.4, run]} width={2.6} />}
      </group>
      {/* pagar di sekeliling lubang pada lantai atas (sisi puncak terbuka) */}
      {i.slab && holeRails(i).map((r, k) => <RailWall key={k} r={r} y={slabY(i)} />)}
    </>
  )
}
/** tabrakan pagar datar setinggi pinggang; gambarnya di Vertikal.tsx */
export function RailWall({ r, y }: { r: [Pt, Pt]; y: number }) { const b = runBox(r); return <CuboidCollider args={[b.half, 0.6, 0.12]} position={[b.x, y + 0.6, b.z]} rotation={[0, b.ry, 0]} /> }

/** bordes setengah tinggi ruang tangga Raja Fahd: pelat marmer segi lima, dua penyangga dari lantai di bawahnya (`h0`), dan pagarnya */
function Landing({ s, h0, mid }: { s: 1 | -1; h0: number; mid: number }) {
  const { poly, rails } = fahdLanding(s), H = mid - LAND_T - h0
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(() => new THREE.ExtrudeGeometry(new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: LAND_T, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, mid - LAND_T, 0), [s, mid])
  const hull = useMemo(() => new Float32Array(poly.flatMap(([x, z]) => [x, mid, z, x, mid - LAND_T, z])), [s, mid]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <ConvexHullCollider args={[hull]} />
      <mesh geometry={g} castShadow receiveShadow><meshStandardMaterial color={STONE} roughness={0.4} /></mesh>
      {[1, 2].map((k) => { const [x, z] = [poly[k + 1][0] * 0.86 + (poly[0][0] + poly[4][0]) * 0.07, poly[k + 1][1] * 0.86 + (poly[0][1] + poly[4][1]) * 0.07]; return <mesh key={k} position={[x, h0 + H / 2, z]} rotation={[0, -FAHD.ang, 0]}><boxGeometry args={[0.45, H, 0.45]} /><meshStandardMaterial color={WHITE} roughness={0.5} /></mesh> })}
      {rails.map((r, k) => <RailWall key={k} r={r} y={mid} />)}
    </>
  )
}

/**
 * Tangga dan ramp yang bisa dipijak (lantai dasar ⇄ lantai atas ⇄ atap). Tabrakannya bidang miring rata, jadi pemain naik dan
 * turun dengan berjalan biasa; anak tangga dan pagarnya digambar Vertikal.tsx. Tangga Raja Fahd menurut peta, tangga teras dan ramp penempatan simulasi (config/haramStairs.ts).
 */
export function HaramInclines() {
  return <RigidBody type="fixed" colliders={false}>{INCLINES.map((i) => <InclinePart key={i.id} i={i} />)}{FAHD_RISES.flatMap((r) => ([1, -1] as const).map((s) => <Landing key={`${s}${r.h0}`} s={s} h0={r.h0} mid={r.mid} />))}</RigidBody>
}
