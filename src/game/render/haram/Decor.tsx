'use client'
import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { MAIN_OUTER, MATAF_POLY } from '../../config/haram'
import { DECOR, hallChandeliers, hallLamps } from '../../data/haramDecor'
import { playerPos } from '../../input/input'
import { Inst, type InstItem } from '../madinah/parts'
import { hallCeilingTexture, hallTileTexture } from '../textures'
import { capGeo } from './geo'

const GOLD = '#D4A646'

/**
 * Hiasan interior Masjidil Haram (fase E): plafon berpanel, lampu gantung, kapital tiang bertingkat, pola ubin.
 * Semuanya prosedural dan di-instance; RANCANGAN PERMAINAN bergaya balok mainan, bukan salinan interior yang sebenarnya.
 */

/** bahan plafon berpanel dengan panel lampu yang berpendar; dipakai plafon lantai dasar dan lantai 2 */
export function useCeilingMaterial(night: boolean) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: hallCeilingTexture(), emissive: '#fff3d6', emissiveMap: hallCeilingTexture(true), roughness: 0.9 }), [])
  mat.emissiveIntensity = night ? 1.5 : 0.7
  return mat
}

/**
 * Kapital tiang: lonceng persegi yang melebar ke atas (emas) dan papan atas (krem), satu bentuk untuk satu draw call.
 * `w` lebar papan atas, `h` tinggi seluruhnya, `foot` setengah lebar kaki lonceng; titik tengah bentuk di (0, 0, 0).
 */
export function capitalGeo({ w, h, foot }: { w: number; h: number; foot: number }) {
  const slab = Math.min(0.35, h * 0.28), bellH = h - slab, top = w / 2 - 0.08
  const paint = (g: THREE.BufferGeometry, c: string) => {
    const col = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(a, 3))
    return g
  }
  // silinder bersisi empat yang diputar 45° = limas terpancung persegi; dibuat tak-berindeks supaya sisi-sisinya rata.
  // Tanpa tutup: tutup atas tertutup papan, tutup bawah tertutup batang tiang (hemat 8 segitiga per tiang, ada seribu tiang).
  const bell = new THREE.CylinderGeometry(top * Math.SQRT2, foot * Math.SQRT2, bellH, 4, 1, true).rotateY(Math.PI / 4).translate(0, -h / 2 + bellH / 2, 0).toNonIndexed()
  bell.computeVertexNormals()
  const abacus = new THREE.BoxGeometry(w, slab, w).translate(0, h / 2 - slab / 2, 0).toNonIndexed()
  return mergeGeometries([paint(bell, GOLD), paint(abacus, '#f1e9d2')])
}

/** tampil hanya selama tinggi pemain memenuhi `when` (lampu satu lantai tidak digambar saat pemain di lantai lain) */
function ShowWhen({ when, children }: { when: (y: number) => boolean; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => { if (ref.current) ref.current.visible = when(playerPos.y) })
  return <group ref={ref}>{children}</group>
}

/** lantai ruang shalat lantai dasar dengan pola ubin yang sejajar kisi tiang (satu draw call, di atas lantai dunia) */
export function HaramHallFloor() {
  const geo = useMemo(() => capGeo(MAIN_OUTER, [MATAF_POLY], 0.015), [])
  const tex = useMemo(hallTileTexture, [])
  return <mesh geometry={geo} receiveShadow><meshStandardMaterial map={tex} roughness={0.3} metalness={0.03} /></mesh>
}

/** lentera gantung lantai dasar: rantai dan tudung emas, badan lentera berpendar (dua draw call) */
export function HaramHallLamps({ night = false }: { night?: boolean }) {
  const g = useMemo(() => {
    const items = hallLamps().map<InstItem>(([x, z]) => ({ p: [x, DECOR.lampY, z] }))
    const chain = DECOR.lampDrop - 0.55
    // bentuk bersisi empat tanpa tutup (lentera balok): 30 segitiga per lampu
    const metal = mergeGeometries([
      new THREE.CylinderGeometry(0.05, 0.05, chain, 3, 1, true).translate(0, 0.55 + chain / 2, 0),
      new THREE.CylinderGeometry(0.06, 0.6, 0.25, 4, 1, true).rotateY(Math.PI / 4).translate(0, 0.45 + 0.125, 0),
      new THREE.CylinderGeometry(0.42, 0.04, 0.2, 4, 1, true).rotateY(Math.PI / 4).translate(0, -0.55, 0),
    ])
    return { items, metal, glass: new THREE.CylinderGeometry(0.5, 0.42, 0.9, 4, 1, true).rotateY(Math.PI / 4) }
  }, [])
  return (
    <ShowWhen when={(y) => y < 8.5}>
      <Inst items={g.items} shadow={false}><primitive object={g.metal} attach="geometry" /><meshStandardMaterial color={GOLD} roughness={0.35} side={THREE.DoubleSide} userData={{ noBrick: true }} /></Inst>
      <Inst items={g.items} shadow={false}><primitive object={g.glass} attach="geometry" /><meshStandardMaterial color="#fff3cf" emissive="#ffc861" emissiveIntensity={night ? 1.7 : 0.8} side={THREE.DoubleSide} userData={{ noBrick: true }} /></Inst>
    </ShowWhen>
  )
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
