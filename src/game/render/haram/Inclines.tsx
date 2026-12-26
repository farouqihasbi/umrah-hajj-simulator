'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { ConvexHullCollider, CuboidCollider, RigidBody } from '@react-three/rapier'
import type { Pt } from '../../config/haram'
import { FAHD, MEZ, MEZ_Y, bordesBelok, bordesLuar, mezanin } from '../../config/fahd'
import { MEZ_DOORS, doorRuns } from '../../config/haramEscalators'
import { FAHD_RISES, INCLINES, UPPER_H, holeRails, holeStart, runOf, slabY, slopeOf, type Incline } from '../../config/haramStairs'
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
        {(i.h0 <= 0 || i.h0 === UPPER_H) && <Plaque lines={[`${i.kind.toUpperCase()} · ${i.h0 < 0 ? 'LANTAI DASAR' : i.h0 ? 'ATAP' : i.id.startsWith('luar') ? `PINTU ${MEZ.no[i.id === 'luar_s1' ? 1 : -1]}` : 'LANTAI ATAS'}`]} position={[0, 3.6, 0.4]} ry={Math.PI} width={i.id.startsWith('luar') ? i.width + 0.7 : 2.6} />}
        {/* tangga luar berdiri di pelataran terbuka, jadi papannya bertiang; tiangnya di luar pagar */}
        {i.id.startsWith('luar') && i.h0 === 0 && [-1, 1].map((s) => <mesh key={s} position={[s * (i.width / 2 + 0.35), 2, 0.36]} castShadow><boxGeometry args={[0.09, 4, 0.09]} /><meshStandardMaterial color="#b98b3f" roughness={0.35} metalness={0.5} /></mesh>)}
        {/* di puncak jalan turun: terbaca dari lantai dasar oleh orang yang datang dari gerbang */}
        {i.slab === 'dasar' && <Plaque lines={[`${i.kind.toUpperCase()} · MATAF`, 'المطاف']} position={[0, h + 3.4, run]} width={2.6} />}
        {/* tangga basemen di pelataran: papannya di atas pagar ujung lubang, menghadap orang yang datang dari luar */}
        {i.slab === 'basemen' && <Plaque lines={[`BASEMEN · PINTU ${i.id === 'basemen_s' ? '81 82 83' : '75 76 77'}`, 'القبو']} position={[0, h + 1.65, run * holeStart(i) - 0.2]} width={3.2} />}
      </group>
      {/* pagar di sekeliling lubang pada lantai atas (sisi puncak terbuka) */}
      {i.slab && holeRails(i).map((r, k) => <RailWall key={k} r={r} y={slabY(i)} />)}
    </>
  )
}
/** tabrakan pagar datar setinggi pinggang; gambarnya di Vertikal.tsx */
export function RailWall({ r, y }: { r: [Pt, Pt]; y: number }) { const b = runBox(r); return <CuboidCollider args={[b.half, 0.6, 0.12]} position={[b.x, y + 0.6, b.z]} rotation={[0, b.ry, 0]} /> }

/** pelat marmer dari bidang-bidang cembung setinggi `y`, penyangganya dari lantai di bawahnya (`h0`), dan tabrakan pagarnya */
function Pelat({ polys, rails, posts, y, h0, tebal = LAND_T }: ReturnType<typeof mezanin> & { y: number; h0: number; tebal?: number }) {
  const H = y - tebal - h0
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(() => polys.map((poly) => ({ hull: new Float32Array(poly.flatMap(([x, z]) => [x, y, z, x, y - tebal, z])), geo: new THREE.ExtrudeGeometry(new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: tebal, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y - tebal, 0) })), [y])
  return (
    <>
      {g.map(({ hull, geo }, k) => <group key={k}><ConvexHullCollider args={[hull]} /><mesh geometry={geo} castShadow receiveShadow><meshStandardMaterial color={STONE} roughness={0.4} /></mesh></group>)}
      {posts.map(([x, z], k) => <group key={k} position={[x, h0 + H / 2, z]} rotation={[0, -FAHD.ang, 0]}><CuboidCollider args={[0.23, H / 2, 0.23]} /><mesh><boxGeometry args={[0.45, H, 0.45]} /><meshStandardMaterial color={WHITE} roughness={0.5} /></mesh></group>)}
      {rails.map((r, k) => <RailWall key={k} r={r} y={y} />)}
    </>
  )
}
/** bordes belok tangga luar: pejal sampai pelataran */
function Belok({ s }: { s: 1 | -1 }) { const { poly, rails, h } = bordesBelok(s); return <Pelat polys={[poly]} rails={rails} posts={[]} y={h} h0={0} tebal={h} /> }
/** kusen dan papan nomor Pintu 78 dan 80 di mezanin (config/fahd.ts `MEZ`), terbaca dari dalam dan dari bordes tangga luar */
function PintuMezanin({ s }: { s: 1 | -1 }) {
  const [a, b] = doorRuns(MEZ_DOORS)[s > 0 ? 0 : 1], q = runBox([a, b]), h = MEZ.doorH
  return (
    <group position={[q.x, MEZ_Y, q.z]} rotation={[0, q.ry, 0]}>
      {[-1, 1].map((k) => <mesh key={k} position={[k * (q.half - 0.12), h / 2, 0]}><boxGeometry args={[0.24, h, 1.34]} /><meshStandardMaterial color="#b98b3f" roughness={0.35} metalness={0.5} /></mesh>)}
      <mesh position={[0, h - 0.12, 0]}><boxGeometry args={[q.half * 2, 0.24, 1.34]} /><meshStandardMaterial color="#b98b3f" roughness={0.35} metalness={0.5} /></mesh>
      {[0, Math.PI].map((ry) => <Plaque key={ry} lines={[`PINTU ${MEZ.no[s]}`, `باب ${MEZ.no[s]}`]} position={[0, h + 0.75, ry ? -0.72 : 0.72]} ry={ry} width={2.6} />)}
    </group>
  )
}

/**
 * Tangga dan ramp yang bisa dipijak (lantai dasar ⇄ lantai atas ⇄ atap). Tabrakannya bidang miring rata, jadi pemain naik dan
 * turun dengan berjalan biasa; anak tangga dan pagarnya digambar Vertikal.tsx. Tangga Raja Fahd menurut peta, tangga teras dan ramp penempatan simulasi (config/haramStairs.ts).
 */
export function HaramInclines() {
  return <RigidBody type="fixed" colliders={false}>{INCLINES.map((i) => <InclinePart key={i.id} i={i} />)}{([1, -1] as const).map((s) => <group key={s}>{FAHD_RISES.map((r) => <Pelat key={r.h0} {...mezanin(s)} y={r.mid} h0={r.h0} />)}<Pelat {...bordesLuar(s)} y={MEZ_Y} h0={0} /><Belok s={s} /><PintuMezanin s={s} /></group>)}</RigidBody>
}
