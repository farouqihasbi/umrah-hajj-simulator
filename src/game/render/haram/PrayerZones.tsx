'use client'
import { Suspense, useLayoutEffect, useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { KARPET, carpets, type Carpet } from '../../data/haramKarpet'
import { texAniso } from '../hemat'
import { PERLENGKAPAN_URL, partsOf } from './InstLod'

const LIST = { [KARPET.long]: carpets().filter((c) => c.len === KARPET.long), [KARPET.short]: carpets().filter((c) => c.len === KARPET.short) }
/** semua lembar berukuran sama dalam satu draw call, sedikit di atas lantai */
function Sheets({ items, geometry, material }: { items: readonly Carpet[]; geometry: THREE.BufferGeometry; material: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    items.forEach((c, i) => { o.position.set(c.p[0], c.p[1] + 0.018, c.p[2]); o.rotation.y = c.ry ?? 0; o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix) })
    ref.current!.instanceMatrix.needsUpdate = true; ref.current!.computeBoundingSphere()
  }, [items])
  return <instancedMesh ref={ref} args={[geometry, material, items.length]} receiveShadow />
}
/** karpet polos untuk tampilan jauh, sebelum berkas perlengkapan terunduh */
function Plain() {
  const g = useMemo(() => {
    const box = (len: number) => new THREE.BoxGeometry(len, KARPET.h, KARPET.w).translate(0, KARPET.h / 2, 0)
    return { long: box(KARPET.long), short: box(KARPET.short), mat: new THREE.MeshStandardMaterial({ color: KARPET.polos, roughness: 0.95, userData: { noBrick: true }, ...OFFSET }) }
  }, [])
  return <><Sheets items={LIST[KARPET.long]} geometry={g.long} material={g.mat} /><Sheets items={LIST[KARPET.short]} geometry={g.short} material={g.mat} /></>
}
const OFFSET = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }
/** karpet bermotif: zona salat lantai dasar, atau daftar lembar lain (ruang salat wanita, render/haram/Layanan.tsx) */
export function Woven({ long: panjang = LIST[KARPET.long], short: pendek = LIST[KARPET.short] }: { long?: readonly Carpet[]; short?: readonly Carpet[] }) {
  const { nodes } = useGLTF(PERLENGKAPAN_URL)
  const g = useMemo(() => {
    const [long, short] = [partsOf(nodes, 'pl_karpet4')[0], partsOf(nodes, 'pl_karpet3')[0]], mat = long.material as THREE.MeshStandardMaterial
    Object.assign(mat, OFFSET); if (mat.map) { mat.map.anisotropy = texAniso(); mat.map.needsUpdate = true }
    return { long: long.geometry, short: short.geometry, mat }
  }, [nodes])
  return <>{panjang.length > 0 && <Sheets items={panjang} geometry={g.long} material={g.mat} />}{pendek.length > 0 && <Sheets items={pendek} geometry={g.short} material={g.mat} />}</>
}

/**
 * Karpet zona salat di lantai dasar (data/haramKarpet.ts): satu deret lembar lepas per saf, menghadap Ka'bah, dengan lantai terlihat di antaranya.
 * Dua draw call untuk semua zona, tanpa tabrakan. Letaknya penempatan simulasi. `woven` = pakai karpet bermotif dari perlengkapan_haram.glb.
 */
export function HaramPrayerZones({ woven = false }: { woven?: boolean }) {
  return woven ? <Suspense fallback={<Plain />}><Woven /></Suspense> : <Plain />
}
