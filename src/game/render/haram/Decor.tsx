'use client'
import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { MAIN_OUTER } from '../../config/haram'
import { hallHoles } from '../../config/lantaiMataf'
import { DECOR } from '../../data/haramDecor'
import { playerPos } from '../../input/input'
import { hallCeilingTexture, hallTileTexture } from '../textures'
import { capGeo, fahdCapGeo } from './geo'
import { InstLod } from './InstLod'
import { hallLanterns } from './modules'

/**
 * Hiasan interior Masjidil Haram (fase E): plafon berpanel, lampu gantung, pola ubin.
 * Semuanya prosedural dan di-instance; RANCANGAN PERMAINAN bergaya balok mainan, bukan salinan interior yang sebenarnya.
 */

/** bahan plafon berpanel dengan panel lampu yang berpendar; dipakai plafon lantai dasar dan lantai 2 */
export function useCeilingMaterial(night: boolean) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: hallCeilingTexture(), emissive: '#fff3d6', emissiveMap: hallCeilingTexture(true), roughness: 0.9 }), [])
  mat.emissiveIntensity = night ? 1.5 : 0.7
  return mat
}

/** tampil hanya selama tinggi pemain memenuhi `when` (lampu satu lantai tidak digambar saat pemain di lantai lain) */
export function ShowWhen({ when, children }: { when: (y: number) => boolean; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => { if (ref.current) ref.current.visible = when(playerPos.y) })
  return <group ref={ref} matrixAutoUpdate={false}>{children}</group>
}

/**
 * lantai ruang shalat lantai dasar dengan pola ubin yang sejajar kisi tiang (satu draw call, di atas lantai dunia).
 * `baked` = bahan lantai kedua bangunan dari interior_haram.glb yang cahayanya sudah di-bake; tanpa itu dipakai tekstur ubin sederhana.
 */
export function HaramHallFloor({ baked }: { baked?: { floor: THREE.Material; wing: THREE.Material } }) {
  // lantai sayap Raja Fahd digambar tipis di atas lantai bangunan lama, dengan pola yang searah kisi 5 m sayap
  const geo = useMemo(() => capGeo(MAIN_OUTER, hallHoles(), 0.015), []), wing = useMemo(() => fahdCapGeo(0.022), [])
  const tex = useMemo(() => (baked ? null : hallTileTexture()), [baked])
  const plain = useMemo(() => (tex ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, metalness: 0.03 }) : null), [tex])
  useEffect(() => () => plain?.dispose(), [plain])
  return <><mesh geometry={geo} material={baked?.floor ?? plain!} receiveShadow /><mesh geometry={wing} material={baked?.wing ?? plain!} receiveShadow /></>
}

/** lentera gantung ruang shalat lantai dasar */
export function HaramHallLamps() {
  const items = useMemo(hallLanterns, [])
  return <ShowWhen when={(y) => y < 8.5}><InstLod name="lentera" items={items} /></ShowWhen>
}
