'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { INCLINES, UPPER_H, holeRails, runOf, slopeOf, type Incline } from '../../config/haramStairs'
import { Plaque } from '../madinah/parts'
import { runBox } from './geo'

const WHITE = '#fbf9f3', STONE = '#e4dfd2', GOLD = '#D4A646'
/** tebal bidang tabrakan dan tinggi dinding tepi */
const T = 0.3, SIDE_H = 1.0

/** anak tangga: satu geometri gabungan; permukaan rata-rata anak tangga berimpit dengan bidang tabrakan yang miring */
function stepsGeo(i: Incline): THREE.BufferGeometry {
  const run = runOf(i), n = Math.round(UPPER_H / 0.19), rise = UPPER_H / n, tread = run / n, parts: THREE.BufferGeometry[] = []
  for (let k = 0; k < n; k++) parts.push(new THREE.BoxGeometry(i.width, 0.5, tread).translate(0, (k + 0.5) * rise - 0.25, (k + 0.5) * tread))
  return mergeGeometries(parts)!
}

function InclinePart({ i }: { i: Incline }) {
  const run = runOf(i), th = slopeOf(i), L = Math.hypot(run, UPPER_H), yaw = Math.atan2(i.top[0] - i.bottom[0], i.top[1] - i.bottom[1])
  const steps = useMemo(() => (i.id === 'tangga' ? stepsGeo(i) : null), [i])
  // titik tengah bidang miring, digeser setengah tebal ke bawah supaya permukaan atasnya tepat dari (0,0) ke (run, 9,5)
  const mid: [number, number, number] = [0, UPPER_H / 2 - (T / 2) * Math.cos(th), run / 2 + (T / 2) * Math.sin(th)]
  const side = (s: number): [number, number, number] => [s * (i.width / 2 + 0.1), UPPER_H / 2 + (SIDE_H / 2) * Math.cos(th), run / 2 - (SIDE_H / 2) * Math.sin(th)]
  const posts = useMemo(() => (i.id === 'ramp' ? Array.from({ length: Math.floor(run / 8) }, (_, k) => (k + 1) * 8).filter((z) => z < run - 2) : []), [i, run])
  return (
    <>
      <group position={[i.bottom[0], 0, i.bottom[1]]} rotation={[0, yaw, 0]}>
        <CuboidCollider args={[i.width / 2, T / 2, L / 2]} position={mid} rotation={[-th, 0, 0]} />
        {[-1, 1].map((s) => <CuboidCollider key={s} args={[0.1, SIDE_H / 2, L / 2]} position={side(s)} rotation={[-th, 0, 0]} />)}
        {steps
          ? <mesh geometry={steps} castShadow receiveShadow><meshStandardMaterial color={STONE} roughness={0.5} /></mesh>
          : <mesh position={mid} rotation={[-th, 0, 0]} castShadow receiveShadow><boxGeometry args={[i.width, T, L]} /><meshStandardMaterial color={STONE} roughness={0.55} /></mesh>}
        {/* dinding tepi dan pegangan emas di kedua sisi */}
        {[-1, 1].map((s) => (
          <group key={s} position={side(s)} rotation={[-th, 0, 0]}>
            <mesh castShadow><boxGeometry args={[0.2, SIDE_H, L]} /><meshStandardMaterial color={WHITE} roughness={0.45} /></mesh>
            <mesh position={[0, SIDE_H / 2 + 0.05, 0]}><boxGeometry args={[0.24, 0.1, L]} /><meshStandardMaterial color={GOLD} roughness={0.35} metalness={0.4} /></mesh>
          </group>
        ))}
        {/* ramp: tiang penyangga dari lantai sampai sisi bawah bidang */}
        {posts.map((z) => { const h = (z / run) * UPPER_H - T; return <mesh key={z} position={[0, h / 2, z]} castShadow><boxGeometry args={[0.8, h, 0.8]} /><meshStandardMaterial color={WHITE} roughness={0.5} /></mesh> })}
        <Plaque lines={[i.id === 'tangga' ? 'TANGGA · LANTAI ATAS' : 'RAMP · LANTAI ATAS']} position={[i.width / 2 + 0.25, 2.4, 0.6]} ry={Math.PI} width={3.6} />
      </group>
      {/* pagar di sekeliling lubang pada lantai atas (sisi puncak terbuka) */}
      {holeRails(i).map((r, k) => { const b = runBox(r); return (
        <group key={k} position={[b.x, UPPER_H + 0.5, b.z]} rotation={[0, b.ry, 0]}>
          <CuboidCollider args={[b.half, 0.6, 0.12]} position={[0, 0.1, 0]} />
          <mesh><boxGeometry args={[b.half * 2, 1, 0.2]} /><meshStandardMaterial color={WHITE} roughness={0.45} /></mesh>
          <mesh position={[0, 0.55, 0]}><boxGeometry args={[b.half * 2, 0.1, 0.24]} /><meshStandardMaterial color={GOLD} roughness={0.35} metalness={0.4} /></mesh>
        </group>
      ) })}
    </>
  )
}

/**
 * Tangga dan ramp yang bisa dipijak (lantai dasar ⇄ lantai atas). Tabrakannya bidang miring rata, jadi pemain naik dan
 * turun dengan berjalan biasa; anak tangga hanya gambar. Letaknya penempatan simulasi (lihat config/haramStairs.ts).
 */
export function HaramInclines() {
  return <RigidBody type="fixed" colliders={false}>{INCLINES.map((i) => <InclinePart key={i.id} i={i} />)}</RigidBody>
}
