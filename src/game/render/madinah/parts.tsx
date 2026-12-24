'use client'
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard } from '@react-three/drei'
import * as THREE from 'three'
import { CuboidCollider, CylinderCollider } from '@react-three/rapier'
import type { Pt } from '../../config/madinah'
import { signTexture } from '../textures'
import { InstLod } from '../haram/InstLod'
import { palmMods } from '../transit/layananModules'

export interface InstItem { p: [number, number, number]; s?: [number, number, number]; ry?: number; c?: string }
/** banyak salinan satu bentuk dalam satu draw call */
export function Inst({ items, children, shadow = true }: { items: InstItem[]; children: ReactNode; shadow?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), col = new THREE.Color()
    items.forEach((it, i) => {
      P.set(...it.p); S.set(...(it.s ?? [1, 1, 1])); e.set(0, it.ry ?? 0, 0); q.setFromEuler(e)
      M.compose(P, q, S); m.setMatrixAt(i, M)
      if (it.c) m.setColorAt(i, col.set(it.c))
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [items])
  if (!items.length) return null
  return <instancedMesh ref={ref} args={[undefined, undefined, items.length]} castShadow={shadow} receiveShadow frustumCulled={false}>{children}</instancedMesh>
}

/** papan nama yang selalu menghadap kamera */
export function Sign({ lines, position, width = 7 }: { lines: string[]; position: [number, number, number]; width?: number }) {
  const key = lines.join('|')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const tex = useMemo(() => signTexture(lines), [key])
  const h = (width * (lines.length > 1 ? 224 : 128)) / 512
  return <Billboard position={position}><mesh><planeGeometry args={[width, h]} /><meshBasicMaterial map={tex} /></mesh></Billboard>
}
/** papan nama menempel di dinding, menghadap arah `ry` */
export function Plaque({ lines, position, ry = 0, width = 7 }: { lines: string[]; position: [number, number, number]; ry?: number; width?: number }) {
  const key = lines.join('|')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const tex = useMemo(() => signTexture(lines), [key])
  const h = (width * (lines.length > 1 ? 224 : 128)) / 512
  return <mesh position={position} rotation={[0, ry, 0]}><planeGeometry args={[width, h]} /><meshBasicMaterial map={tex} /></mesh>
}

/** papan yang hanya dipasang selagi kamera lebih dekat dari `far` meter: ratusan papan nomor tanpa menambah beban gambar di kejauhan */
export function NearPlaques({ list, far = 95 }: { list: { lines: string[]; p: [number, number, number]; ry: number; w: number }[]; far?: number }) {
  const [on, setOn] = useState<number[]>([]), t = useRef(0), key = useRef('')
  useFrame(({ camera }, dt) => {
    t.current -= dt; if (t.current > 0) return
    t.current = 0.4
    const c = camera.position, near: number[] = []
    list.forEach((l, i) => { if (Math.abs(l.p[0] - c.x) < far && Math.abs(l.p[2] - c.z) < far && c.y < 60) near.push(i) })
    const k = near.join(','); if (k !== key.current) { key.current = k; setOn(near) }
  })
  return <>{on.map((i) => <Plaque key={i} lines={list[i].lines} position={list[i].p} ry={list[i].ry} width={list[i].w} />)}</>
}

export function Minaret({ at, h = 70, cap = '#D4A646', solid = true }: { at: Pt; h?: number; cap?: string; solid?: boolean }) {
  return (
    <group position={[at[0], 0, at[1]]}>
      {solid && <CylinderCollider args={[6, 2.4]} position={[0, 6, 0]} />}
      <mesh position={[0, 2, 0]} castShadow receiveShadow><boxGeometry args={[4.6, 4, 4.6]} /><meshStandardMaterial color="#e9e2d0" roughness={0.6} /></mesh>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow><cylinderGeometry args={[1.5, 2.1, h, 16]} /><meshStandardMaterial color="#f3eee2" roughness={0.6} /></mesh>
      {[0.42, 0.66, 0.86].map((f, i) => (
        <mesh key={f} position={[0, h * f, 0]} castShadow><cylinderGeometry args={[3 - i * 0.5, 2.3 - i * 0.4, 1.1, 16]} /><meshStandardMaterial color="#e6dfcd" roughness={0.6} /></mesh>
      ))}
      <mesh position={[0, h + 3, 0]} castShadow><coneGeometry args={[1.7, 6, 14]} /><meshStandardMaterial color={cap} metalness={0.55} roughness={0.35} /></mesh>
      <mesh position={[0, h + 7.4, 0]} rotation={[0, 0, Math.PI * 0.78]}><torusGeometry args={[0.8, 0.18, 6, 16, Math.PI * 1.45]} /><meshStandardMaterial color="#d9b23c" metalness={0.6} roughness={0.3} /></mesh>
    </group>
  )
}

export function Dome({ at, y, r, color = '#f2eee4', drum = 0 }: { at: Pt; y: number; r: number; color?: string; drum?: number }) {
  return (
    <group position={[at[0], y, at[1]]}>
      {drum > 0 && <mesh position={[0, drum / 2, 0]} castShadow><cylinderGeometry args={[r * 0.96, r, drum, 24]} /><meshStandardMaterial color="#e9e2d0" roughness={0.6} /></mesh>}
      <mesh position={[0, drum, 0]} castShadow><sphereGeometry args={[r, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={color} roughness={0.4} metalness={0.1} /></mesh>
      <mesh position={[0, drum + r + 0.6, 0]}><sphereGeometry args={[Math.max(0.3, r * 0.07), 8, 6]} /><meshStandardMaterial color="#d9b23c" metalness={0.6} roughness={0.3} /></mesh>
      <mesh position={[0, drum + r + 1.6, 0]} rotation={[0, 0, Math.PI * 0.78]}><torusGeometry args={[Math.max(0.5, r * 0.1), 0.14, 6, 14, Math.PI * 1.45]} /><meshStandardMaterial color="#d9b23c" metalness={0.6} roughness={0.3} /></mesh>
    </group>
  )
}

/** balok padat sederhana dengan tabrakan */
export function Block({ x, z, w, d, h, color, y = 0, solid = true, shadow = true }: { x: number; z: number; w: number; d: number; h: number; color: string; y?: number; solid?: boolean; shadow?: boolean }) {
  return (
    <group position={[x, y, z]}>
      {solid && <CuboidCollider args={[w / 2, Math.max(h / 2, 1.5), d / 2]} position={[0, Math.max(h / 2, 1.5), 0]} />}
      <mesh position={[0, h / 2, 0]} castShadow={shadow} receiveShadow><boxGeometry args={[w, h, d]} /><meshStandardMaterial color={color} roughness={0.75} /></mesh>
    </group>
  )
}

/** pohon kurma (modul kurma di layanan.glb); tinggi sekitar 7–9 m */
export function Palms({ list }: { list: Pt[] }) {
  const items = useMemo(() => palmMods(list), [list])
  return <InstLod name="kurma" items={items} shadow />
}
