'use client'
import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { MAIN_OUTER, MATAF_POLY } from '../../config/haram'
import { DECOR } from '../../data/haramDecor'
import { playerPos } from '../../input/input'
import { useGame } from '../../state/store'
import { hallCeilingTexture, hallTileTexture } from '../textures'
import { fahdCapGeo, sideCapGeo } from './geo'
import { InstLod, PERLENGKAPAN_URL, partsOf } from './InstLod'
import { polishedFloor, setKilapNight } from './lantaiKilap'
import { hallLanterns } from './modules'

/**
 * Hiasan interior Masjidil Haram (fase E): plafon berpanel, lampu gantung, pola ubin.
 * Letak dan ukurannya PENATAAN SIMULASI menurut foto rujukan (docs/UKURAN.md), bukan denah resmi.
 */

/** bahan plafon berpanel dengan panel lampu yang berpendar; dipakai plafon lantai dasar dan lantai 2 */
export function useCeilingMaterial(night: boolean) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: hallCeilingTexture(), emissive: '#ffffff', emissiveMap: hallCeilingTexture(true), roughness: 0.9 }), [])
  mat.emissiveIntensity = night ? 1.1 : 0.95
  return mat
}

/** tampil hanya selama tinggi pemain memenuhi `when` (lampu satu lantai tidak digambar saat pemain di lantai lain) */
export function ShowWhen({ when, children }: { when: (y: number) => boolean; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => { if (ref.current) ref.current.visible = when(playerPos.y) })
  return <group ref={ref}>{children}</group>
}

/**
 * lantai ruang shalat lantai dasar dengan pola ubin yang sejajar kisi tiang (satu draw call, di atas lantai dunia).
 * Tanpa `material` dipakai tekstur ubin sederhana (tampilan jauh, sebelum berkas perlengkapan terunduh).
 */
export function HaramHallFloor({ material }: { material?: THREE.Material }) {
  // lantai sayap Raja Fahd digambar tipis di atas lantai bangunan lama, dengan pola yang searah kisi 5 m sayap
  const geo = useMemo(() => sideCapGeo(MAIN_OUTER, [MATAF_POLY], 0.015), []), wing = useMemo(() => fahdCapGeo(0.022), [])
  const tex = useMemo(() => (material ? null : hallTileTexture()), [material])
  const plain = useMemo(() => (tex ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, metalness: 0.03 }) : null), [tex])
  useEffect(() => () => plain?.dispose(), [plain])
  const mat = material ?? plain!
  return <><mesh geometry={geo} material={mat} receiveShadow /><mesh geometry={wing} material={mat} receiveShadow /></>
}

/** lantai marmer mengilap: pola satu petak tiang dari perlengkapan_haram.glb, memantulkan lampu plafon dan tiang (render/haram/lantaiKilap.ts) */
export function HaramPolishedFloor({ night }: { night: boolean }) {
  const { nodes } = useGLTF(PERLENGKAPAN_URL), quality = useGame((s) => s.quality)
  const mat = useMemo(() => {
    const src = partsOf(nodes, 'pl_lantai')[0].material as THREE.MeshStandardMaterial, t = src.map!
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / DECOR.grid, 1 / DECOR.grid); t.needsUpdate = true
    return polishedFloor(src, quality)
  }, [nodes, quality])
  useEffect(() => () => mat.dispose(), [mat])
  useEffect(() => setKilapNight(night), [night])
  return <HaramHallFloor material={mat} />
}

/** lentera gantung ruang shalat lantai dasar */
export function HaramHallLamps() {
  const items = useMemo(hallLanterns, [])
  return <ShowWhen when={(y) => y < 8.5}><InstLod name="lentera" items={items} /></ShowWhen>
}
