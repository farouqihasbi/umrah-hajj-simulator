'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import type { Pt } from '../../config/madinah'
import { marbleGridTexture, plazaTexture } from '../textures'
import { FLOOR_RING, MARBLE_RING, floorUv } from './pelataran'

const ring = (p: Pt[]) => p.map(([x, z]) => new THREE.Vector2(x, -z))
function flat(outer: Pt[], hole: Pt[] | null, uv: (x: number, z: number) => Pt) {
  const s = new THREE.Shape(ring(outer)); if (hole) s.holes.push(new THREE.Path(ring(hole)))
  const g = new THREE.ShapeGeometry(s), p = g.attributes.position, u = g.attributes.uv
  for (let i = 0; i < p.count; i++) u.setXY(i, ...uv(p.getX(i), -p.getY(i)))
  return g
}
/** lantai pelataran: granit berpetak, dan marmer putih di sekeliling masjid (bentuknya: pelataran.ts); keduanya setinggi sama, tidak bertumpuk */
export function PlazaFloor({ night }: { night: boolean }) {
  const m = useMemo(() => ({ granit: flat(FLOOR_RING, MARBLE_RING, floorUv), marmer: flat(MARBLE_RING, null, (x, z) => [x / 6, -z / 6]), a: plazaTexture(), b: marbleGridTexture() }), [])
  return (
    <group position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh geometry={m.granit} receiveShadow><meshStandardMaterial map={m.a} roughness={0.45} emissiveMap={m.a} emissive="#ffe6c4" emissiveIntensity={night ? 0.14 : 0} userData={{ noBrick: true }} /></mesh>
      <mesh geometry={m.marmer} receiveShadow><meshStandardMaterial map={m.b} roughness={0.3} emissiveMap={m.b} emissive="#ffe6c4" emissiveIntensity={night ? 0.14 : 0} userData={{ noBrick: true }} /></mesh>
    </group>
  )
}
