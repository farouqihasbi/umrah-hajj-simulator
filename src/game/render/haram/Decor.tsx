'use client'
import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { MAIN_OUTER, MATAF_POLY } from '../../config/haram'
import { DECOR, hallChandeliers } from '../../data/haramDecor'
import { playerPos } from '../../input/input'
import { Inst, type InstItem } from '../madinah/parts'
import { hallCeilingTexture, hallTileTexture } from '../textures'
import { capGeo, fahdCapGeo } from './geo'
import { InstLod } from './InstLod'
import { hallLanterns } from './modules'

const GOLD = '#D4A646'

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
  return <group ref={ref}>{children}</group>
}

/**
 * lantai ruang shalat lantai dasar dengan pola ubin yang sejajar kisi tiang (satu draw call, di atas lantai dunia).
 * `baked` = bahan lantai dari interior_haram.glb yang cahayanya sudah di-bake; tanpa itu dipakai tekstur ubin sederhana.
 */
export function HaramHallFloor({ baked }: { baked?: THREE.Material }) {
  // lantai sayap Raja Fahd digambar tipis di atas lantai bangunan lama, dengan pola yang searah kisi 5 m sayap
  const geo = useMemo(() => capGeo(MAIN_OUTER, [MATAF_POLY], 0.015), []), wing = useMemo(() => fahdCapGeo(0.022), [])
  const tex = useMemo(() => (baked ? null : hallTileTexture()), [baked])
  const plain = useMemo(() => (tex ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, metalness: 0.03 }) : null), [tex])
  useEffect(() => () => plain?.dispose(), [plain])
  const mat = baked ?? plain!
  return <><mesh geometry={geo} material={mat} receiveShadow /><mesh geometry={wing} material={mat} receiveShadow /></>
}

/** lentera gantung ruang shalat lantai dasar */
export function HaramHallLamps() {
  const items = useMemo(hallLanterns, [])
  return <ShowWhen when={(y) => y < 8.5}><InstLod name="lentera" items={items} /></ShowWhen>
}

/** lampu gantung besar lantai 2: batang dan cincin emas, lentera tengah dan cincin cahaya berpendar (dua draw call) */
export function HaramChandeliers({ night = false }: { night?: boolean }) {
  const g = useMemo(() => {
    const items = hallChandeliers().map<InstItem>(([x, z]) => ({ p: [x, DECOR.chandelierY, z] }))
    const rod = DECOR.ceil2 - DECOR.chandelierY
    // batang dan jari-jari bersisi tiga tanpa tutup, cincin sepuluh sisi, lentera tengah bersisi empat: 66 segitiga per lampu
    const metal = mergeGeometries([
      new THREE.CylinderGeometry(0.07, 0.07, rod, 3, 1, true).translate(0, rod / 2, 0),
      new THREE.CylinderGeometry(1.6, 1.6, 0.3, 10, 1, true),
      new THREE.CylinderGeometry(0.06, 0.06, 3.2, 3, 1, true).rotateZ(Math.PI / 2), new THREE.CylinderGeometry(0.06, 0.06, 3.2, 3, 1, true).rotateX(Math.PI / 2),
    ])
    const glass = mergeGeometries([
      new THREE.CylinderGeometry(0.7, 0.52, 0.9, 4, 1, true).rotateY(Math.PI / 4).translate(0, -0.45, 0),
      new THREE.CylinderGeometry(1.5, 1.5, 0.14, 10, 1, true).translate(0, -0.22, 0),
    ])
    return { items, metal, glass }
  }, [])
  return (
    <ShowWhen when={(y) => y > 3}>
      <Inst items={g.items} shadow={false}><primitive object={g.metal} attach="geometry" /><meshStandardMaterial color={GOLD} roughness={0.35} side={THREE.DoubleSide} userData={{ noBrick: true }} /></Inst>
      <Inst items={g.items} shadow={false}><primitive object={g.glass} attach="geometry" /><meshStandardMaterial color="#fff3cf" emissive="#ffc861" emissiveIntensity={night ? 1.7 : 0.8} side={THREE.DoubleSide} userData={{ noBrick: true }} /></Inst>
    </ShowWhen>
  )
}
