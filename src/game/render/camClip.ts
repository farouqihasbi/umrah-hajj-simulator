import { useRapier, type RapierRigidBody } from '@react-three/rapier'
import { useMemo } from 'react'
import type * as THREE from 'three'
import { clipDistance } from '../logic/camera'

export type CamClip = (origin: THREE.Vector3, target: THREE.Vector3, self: RapierRigidBody | null) => void

/**
 * Pencegah kamera menembus bangunan: sinar dari titik pandang (kepala pemain) ke posisi kamera yang diinginkan.
 * Bila sinar mengenai benda bertabrakan (dinding, tiang, Ka'bah, pelat lantai atas), `target` digeser ke depan benda itu.
 * Area pemicu (sensor) dan badan pemain sendiri diabaikan. Kerumunan tidak punya tabrakan, jadi tidak ikut dihitung.
 */
export function useCamClip(): CamClip {
  const { world, rapier } = useRapier()
  return useMemo(() => {
    const ray = new rapier.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 })
    return (origin, target, self) => {
      const dx = target.x - origin.x, dy = target.y - origin.y, dz = target.z - origin.z, len = Math.hypot(dx, dy, dz)
      if (len < 1e-3) return
      ray.origin.x = origin.x; ray.origin.y = origin.y; ray.origin.z = origin.z
      ray.dir.x = dx / len; ray.dir.y = dy / len; ray.dir.z = dz / len
      const hit = world.castRay(ray, len, true, rapier.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, self ?? undefined)
      const d = clipDistance(len, hit ? hit.timeOfImpact : null)
      if (d < len) target.set(origin.x + ray.dir.x * d, origin.y + ray.dir.y * d, origin.z + ray.dir.z * d)
    }
  }, [world, rapier])
}
