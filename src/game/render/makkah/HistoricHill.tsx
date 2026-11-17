'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { CuboidCollider } from '@react-three/rapier'
import { HILL, HILL_ANGLE, HILL_RUN } from '../../config/makkahSites'
import type { MkSite } from '../../data/ziarahMk'
import { Block, Inst, Plaque, Sign, type InstItem } from '../madinah/parts'

const R = HILL.rise, W = HILL.width, T = HILL.terrace
/** panjang bidang miring jalur daki */
const LEN = Math.hypot(HILL_RUN, R)
const MID_Z = (HILL.foot[1] + HILL.top[1]) / 2

/** bongkah batu tak beraturan (kerucut dengan permukaan diacak), hanya tampilan */
function Rock({ x, z, r, h, y = 0, color, seed }: { x: number; z: number; r: number; h: number; y?: number; color: string; seed: number }) {
  const geo = useMemo(() => {
    const g = new THREE.ConeGeometry(1, 1, 14, 4), p = g.attributes.position
    let s = seed
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < p.count; i++) { const py = p.getY(i); if (py > 0.49) continue; const k = 0.78 + rnd() * 0.44; p.setXYZ(i, p.getX(i) * k, py + (rnd() - 0.5) * 0.1, p.getZ(i) * k) }
    g.computeVertexNormals()
    return g
  }, [seed])
  return <mesh geometry={geo} position={[x, y + h / 2, z]} scale={[r, h, r]} castShadow receiveShadow><meshStandardMaterial color={color} roughness={1} flatShading userData={{ noBrick: true }} /></mesh>
}

/**
 * Bukit sejarah (Expansion Pack modul 3): papan sejarah di kaki, jalur daki lurus berpagar ke teras, dan gua di teras.
 * Dipakai untuk Jabal Nur dan Jabal Tsur; ukurannya dari `config/makkahSites.ts` (data yang sama dengan uji).
 * Harus digambar di dalam RigidBody tetap (lihat `Site`). Rancangan interpretatif berskala kecil.
 */
export function HistoricHill({ site }: { site: MkSite }) {
  const steps = useMemo<InstItem[]>(() => Array.from({ length: 30 }, (_, i) => { const u = (i + 0.5) / 30; return { p: [0, u * R + 0.03, HILL.foot[1] - u * HILL_RUN] as [number, number, number] } }), [])
  const rail = (x: number) => (
    <group key={x} position={[x, R / 2 + 0.45, MID_Z]} rotation={[HILL_ANGLE, 0, 0]}>
      <CuboidCollider args={[0.12, 0.6, LEN / 2]} />
      <mesh><boxGeometry args={[0.16, 0.9, LEN]} /><meshStandardMaterial color="#d9cfbb" roughness={0.9} /></mesh>
    </group>
  )
  // pagar teras: barat, timur, utara, dan selatan di kiri-kanan ujung jalur
  const edge: [number, number, number, number][] = [
    [T.x - T.w / 2, T.z, 0.3, T.d], [T.x + T.w / 2, T.z, 0.3, T.d], [T.x, T.z - T.d / 2, T.w, 0.3],
    [T.x - (T.w / 2 + W / 2) / 2 - 0.1, T.z + T.d / 2, T.w / 2 - W / 2 - 0.2, 0.3], [T.x + (T.w / 2 + W / 2) / 2 + 0.1, T.z + T.d / 2, T.w / 2 - W / 2 - 0.2, 0.3],
  ]
  return (
    <>
      {/* jalur daki: bidang miring dengan tabrakan, garis anak tangga, dan pagar di kedua sisi */}
      <group position={[0, R / 2 - 0.2 * Math.cos(HILL_ANGLE), MID_Z]} rotation={[HILL_ANGLE, 0, 0]}>
        <CuboidCollider args={[W / 2, 0.2, LEN / 2]} />
        <mesh receiveShadow><boxGeometry args={[W, 0.4, LEN]} /><meshStandardMaterial color="#c9b79a" roughness={1} /></mesh>
      </group>
      <Inst items={steps} shadow={false}><boxGeometry args={[W - 0.4, 0.06, 0.5]} /><meshStandardMaterial color="#a8957a" roughness={1} userData={{ noBrick: true }} /></Inst>
      {[-W / 2 - 0.1, W / 2 + 0.1].map(rail)}
      {/* badan bukit di bawah jalur dan teras */}
      <Block x={T.x} z={T.z} w={T.w} d={T.d} h={R} color={site.color} />
      {edge.map(([x, z, w, d], i) => (
        <group key={i} position={[x, R + 0.55, z]}>
          <CuboidCollider args={[w / 2, 0.55, d / 2]} />
          <mesh><boxGeometry args={[w, 1.1, d]} /><meshStandardMaterial color="#d9cfbb" roughness={0.9} /></mesh>
        </group>
      ))}
      {/* gua: dua bongkah batu dan batu penutup, mulutnya menghadap jalur */}
      {[-2.4, 2.4].map((dx) => <Block key={dx} x={HILL.cave[0] + dx} z={HILL.cave[1] - 3} w={2.6} d={5} h={3} y={R} color="#6f5846" />)}
      <Block x={HILL.cave[0]} z={HILL.cave[1] - 3} w={7.4} d={5} h={1.2} y={R + 3} color="#5f4a3b" solid={false} />
      <Block x={HILL.cave[0]} z={HILL.cave[1] - 5.4} w={2.2} d={0.4} h={3} y={R} color="#3a2d24" />
      <Plaque lines={site.caveSign} position={[HILL.cave[0], R + 5, HILL.cave[1] - 0.4]} width={4.6} />
      {/* bongkah batu di sekitar jalur dan gunung di belakang (hanya tampilan) */}
      <Rock x={0} z={-150} r={90} h={70} color={site.color} seed={11} />
      <Rock x={-110} z={-110} r={70} h={44} color={site.color} seed={23} />
      <Rock x={105} z={-120} r={75} h={50} color={site.color} seed={37} />
      {[[-12, 14, 5, 5], [13, 2, 6, 7], [-14, -12, 7, 9], [14, -20, 6, 10], [-16, 32, 4, 3], [15, 28, 4, 3]].map(([x, z, r, h], i) => <Rock key={i} x={x} z={z} r={r} h={h} color={site.color} seed={50 + i * 7} />)}
      {/* papan sejarah di kaki bukit dan papan nama */}
      <Block x={HILL.board[0]} z={HILL.board[1]} w={0.4} d={4} h={3.2} color="#0E4F45" />
      <Plaque lines={[site.name, 'papan sejarah']} position={[HILL.board[0] - 0.22, 2, HILL.board[1]]} ry={-Math.PI / 2} width={3.6} />
      <Sign lines={site.sign} position={[0, 6, HILL.foot[1] + 4]} width={10} />
    </>
  )
}
