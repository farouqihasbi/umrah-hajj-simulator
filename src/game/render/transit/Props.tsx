'use client'
import { useEffect, useLayoutEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { CuboidCollider } from '@react-three/rapier'
import { InstLod, LAYANAN_URL, partsOf } from '../haram/InstLod'
import type { Mod } from '../haram/modules'
import type { PropName } from './layananModules'

// Benda dari layanan.glb: satu buah (Prop), banyak yang diam (PropInst), bus parkir (BusAt), dan kendaraan berwarna (Fleet).
const tints = new Map<string, THREE.Material>()
/** bahan atlas dengan warna pengali; satu salinan per warna */
function tinted(m: THREE.Material, c?: string) {
  if (!c || m.name === 'cahaya') return m
  const k = `${m.uuid}${c}`
  if (!tints.has(k)) { const t = (m as THREE.MeshStandardMaterial).clone(); t.color.set(c); t.userData.noBrick = true; tints.set(k, t) }
  return tints.get(k)!
}
export function Prop({ name, p = [0, 0, 0], ry = 0, s = [1, 1, 1], c, shadow = true }: { name: PropName; p?: [number, number, number]; ry?: number; s?: [number, number, number]; c?: string; shadow?: boolean }) {
  const { nodes } = useGLTF(LAYANAN_URL), parts = useMemo(() => partsOf(nodes, name), [nodes, name])
  return <group position={p} rotation={[0, ry, 0]} scale={s}>{parts.map((m) => <mesh key={m.uuid} geometry={m.geometry} material={tinted(m.material as THREE.Material, c)} castShadow={shadow} receiveShadow />)}</group>
}
export function PropInst({ name, items, shadow = false, c }: { name: PropName; items: Mod[]; shadow?: boolean; c?: string }) {
  const { nodes } = useGLTF(LAYANAN_URL)
  const group = useMemo(() => {
    const g = new THREE.Group(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3()
    for (const m of partsOf(nodes, name)) {
      const im = new THREE.InstancedMesh(m.geometry, tinted(m.material as THREE.Material, c), items.length)
      items.forEach((it, i) => im.setMatrixAt(i, M.compose(P.set(...it.p), q.setFromAxisAngle(Y, it.ry ?? 0), S.set(...(it.s ?? [1, 1, 1])))))
      im.castShadow = shadow; im.receiveShadow = true; im.computeBoundingSphere(); g.add(im)
    }
    return g
  }, [nodes, name, items, shadow, c])
  useEffect(() => () => group.children.forEach((c) => (c as THREE.InstancedMesh).dispose()), [group])
  return <primitive object={group} />
}
/** kotak tabrakan saja; bentuknya digambar model */
export const Solid = ({ x, z, w, d, h = 3 }: { x: number; z: number; w: number; d: number; h?: number }) => <CuboidCollider args={[w / 2, Math.max(h, 3) / 2, d / 2]} position={[x, Math.max(h, 3) / 2, z]} />
/** bus parkir: depan menghadap −x, pintu di sisi −z. Dengan `solid`, harus berada di dalam RigidBody */
export function BusAt({ x, z, ry = 0, solid = false }: { x: number; z: number; ry?: number; solid?: boolean }) {
  const items = useMemo<Mod[]>(() => [{ p: [x, 0, z], ry }], [x, z, ry]), side = Math.abs(Math.sin(ry)) > 0.5
  return <>{solid && <Solid x={x} z={z} w={side ? 2.6 : 12.3} d={side ? 12.3 : 2.6} h={3.7} />}<InstLod name="bus" items={items} shadow /></>
}

export interface Ride { p: [number, number, number]; ry: number; c: string; bus?: boolean }
/** kendaraan berwarna dengan dua tingkat detail; `step` mengubah letaknya tiap bingkai (lalu lintas) */
export function Fleet({ list, step }: { list: Ride[]; step?: (dt: number) => void }) {
  const { nodes } = useGLTF(LAYANAN_URL)
  const g = useMemo(() => {
    const group = new THREE.Group()
    const make = (n: string) => partsOf(nodes, n).map((m) => { const im = new THREE.InstancedMesh(m.geometry, m.material, list.length); im.setColorAt(0, new THREE.Color('#fff')); im.frustumCulled = false; im.castShadow = im.receiveShadow = true; im.count = 0; group.add(im); return im })
    return { group, sets: [make('mobil_lod1'), make('mobil_lod2'), make('bus_lod1'), make('bus_lod2')] }
  }, [nodes, list])
  useEffect(() => () => { g.sets.flat().forEach((im) => im.dispose()) }, [g])
  const t = useMemo(() => ({ M: new THREE.Matrix4(), q: new THREE.Quaternion(), Y: new THREE.Vector3(0, 1, 0), P: new THREE.Vector3(), S: new THREE.Vector3(1, 1, 1), c: new THREE.Color() }), [])
  useFrame(({ camera }, dt) => {
    step?.(dt)
    const n = [0, 0, 0, 0]
    for (const r of list) {
      const k = (r.bus ? 2 : 0) + (Math.hypot(r.p[0] - camera.position.x, r.p[2] - camera.position.z) < 60 ? 0 : 1), i = n[k]++
      t.M.compose(t.P.set(...r.p), t.q.setFromAxisAngle(t.Y, r.ry), t.S); t.c.set(r.c)
      for (const im of g.sets[k]) { im.setMatrixAt(i, t.M); im.setColorAt(i, t.c) }
    }
    g.sets.forEach((ims, k) => ims.forEach((im) => { im.count = n[k]; im.visible = n[k] > 0; im.instanceMatrix.needsUpdate = true; im.instanceColor!.needsUpdate = true }))
  })
  useLayoutEffect(() => { g.group.name = 'kendaraan' }, [g])
  return <primitive object={g.group} />
}
