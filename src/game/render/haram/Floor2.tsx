'use client'
import { useMemo } from 'react'
import { holesIn } from '../../config/haramStairs'
import * as THREE from 'three'
import { CuboidCollider, CylinderCollider, RigidBody, TrimeshCollider } from '@react-three/rapier'
import { F2_BAY, HH, MAIN_OUTER, RING_OUTER, floor2Columns, ringPiers, ringRuns, underRoof } from '../../config/haram'
import { MASAA } from '../../config/world'
import { UPPER_Y } from '../../data/interior'
import { Inst, Plaque, type InstItem } from '../madinah/parts'
import { CAPITAL, DECOR } from '../../data/haramDecor'
import { carpetTexture } from '../textures'
import { HideWhenInside } from './Building'
import { HaramChandeliers, capitalGeo, useCeilingMaterial } from './Decor'
import { archBays, capGeo, closedRuns, railGeo, runBox } from './geo'

const STONE = '#d9d6cf', WHITE = '#fbf9f3', GOLD = '#D4A646', CREAM = '#ecdfb8'

/**
 * Lantai 2 bangunan utama Masjidil Haram: pelat lantai yang bisa dipijak di seluruh bangunan (di luar cincin teras), deret lengkung
 * sungguhan di sepanjang sisi yang menghadap Mataf (jalan masuk dari teras; di sisi timur menjadi balkon berpagar), tiang, dan karpet.
 * Tata ruang, kisi tiang dan warna karpet adalah rancangan permainan (interpretatif), bukan denah lantai atas yang sebenarnya.
 * Plafon berpanel hanya menghadap ke bawah (satu sisi), jadi kamera yang berada di atasnya tetap melihat ke dalam; atap di atasnya
 * tetap disembunyikan selama pemain berada di ruang ini.
 */
export function HaramFloor2({ night = false }: { night?: boolean }) {
  const g = useMemo(() => {
    const shape = new THREE.Shape(MAIN_OUTER.map(([x, z]) => new THREE.Vector2(x, -z)))
    shape.holes.push(new THREE.Path(RING_OUTER.map(([x, z]) => new THREE.Vector2(x, -z))))
    // lubang tempat ramp muncul di lantai 2
    for (const h of holesIn('lantai2')) shape.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))))
    const slabGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, UPPER_Y - 0.6, 0).toNonIndexed()
    const v = new Float32Array(slabGeo.attributes.position.array), idx = new Uint32Array(v.length / 3).map((_, i) => i)
    const bays = archBays(closedRuns(RING_OUTER), HH.main - UPPER_Y, F2_BAY, 1.4, 0.85)
    const { balcony } = ringRuns()
    const cols = floor2Columns()
    return {
      slab: [v, idx] as [Float32Array, Uint32Array],
      top: capGeo(MAIN_OUTER, [RING_OUTER, ...holesIn('lantai2')], UPPER_Y + 0.01),
      wall: bays.wall.translate(0, UPPER_Y, 0), ring: bays.ring.translate(0, UPPER_Y, 0),
      piers: ringPiers(), balcony: balcony.map(runBox), rail: railGeo(balcony, UPPER_Y, UPPER_Y + 1, 0.4),
      cols, shaft: cols.map<InstItem>(([x, z]) => ({ p: [x, UPPER_Y + 5.4, z] })), base: cols.map<InstItem>(([x, z]) => ({ p: [x, UPPER_Y + 0.5, z] })), cap: cols.map<InstItem>(([x, z]) => ({ p: [x, CAPITAL.upper.y, z] })),
      ceil: capGeo(MAIN_OUTER, [RING_OUTER], DECOR.ceil2, false), capGeom: capitalGeo(CAPITAL.upper),
    }
  }, [])
  const ceilMat = useCeilingMaterial(night)
  const carpet = useMemo(() => { const t = carpetTexture('#1f6a4a', 'rgba(255,236,170,.55)'); t.repeat.set(1 / 3, 1 / 3); return t }, [])
  const E = MASAA.x0, eastLen = 105.6 + 153, eastMid = (105.6 - 153) / 2
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <TrimeshCollider args={g.slab} />
        {/* kaki lengkung dan tiang: tabrakan silinder sederhana */}
        {g.piers.map(([x, z], i) => <CylinderCollider key={`p${i}`} args={[3, 1]} position={[x, UPPER_Y + 3, z]} />)}
        {g.cols.map(([x, z], i) => <CylinderCollider key={`c${i}`} args={[3, 0.8]} position={[x, UPPER_Y + 3, z]} />)}
        {/* pagar balkon di sisi timur dan dinding penutup ke arah Mas'a */}
        {g.balcony.map((b, i) => <CuboidCollider key={`b${i}`} args={[b.half, 1.1, 0.3]} position={[b.x, UPPER_Y + 1.1, b.z]} rotation={[0, b.ry, 0]} />)}
        <CuboidCollider args={[0.4, (HH.main - UPPER_Y) / 2, eastLen / 2]} position={[E, (HH.main + UPPER_Y) / 2, eastMid]} />
      </RigidBody>
      {/* semua tampilan lantai 2 disembunyikan saat pemain di lantai dasar di bawah atap, supaya kamera tetap melihat ke dalam */}
      <HideWhenInside inside={underRoof}>
        <mesh geometry={g.top} receiveShadow><meshStandardMaterial map={carpet} roughness={0.9} /></mesh>
        <mesh geometry={g.wall} castShadow receiveShadow><meshStandardMaterial color={STONE} roughness={0.5} /></mesh>
        <mesh geometry={g.ring}><meshStandardMaterial color={CREAM} roughness={0.45} /></mesh>
        <mesh geometry={g.rail}><meshStandardMaterial color={WHITE} roughness={0.4} /></mesh>
        <mesh position={[E, (HH.main + UPPER_Y) / 2, eastMid]}><boxGeometry args={[0.8, HH.main - UPPER_Y, eastLen]} /><meshStandardMaterial color={STONE} roughness={0.5} /></mesh>
        <Inst items={g.base} shadow={false}><boxGeometry args={[1.8, 1, 1.8]} /><meshStandardMaterial color="#eeeae0" roughness={0.45} /></Inst>
        <Inst items={g.shaft} shadow={false}><cylinderGeometry args={[0.55, 0.62, 9.8, 12]} /><meshStandardMaterial color={WHITE} roughness={0.3} /></Inst>
        <Inst items={g.cap} shadow={false}><primitive object={g.capGeom} attach="geometry" /><meshStandardMaterial vertexColors roughness={0.4} /></Inst>
        <mesh geometry={g.ceil} material={ceilMat} />
        <Plaque lines={['LANTAI 2 · RUANG SHALAT']} position={[-103.5, UPPER_Y + 4.2, 7]} ry={-Math.PI / 2 - 0.2} width={8} />
      </HideWhenInside>
      <HaramChandeliers night={night} />
    </>
  )
}
