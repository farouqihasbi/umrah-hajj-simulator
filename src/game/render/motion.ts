import type { CamClip } from './camClip'
import * as THREE from 'three'
import type { RapierRigidBody } from '@react-three/rapier'
import { PLAYER } from '../config/world'
import { camRig } from '../input/input'

/** keadaan gerak dan kamera satu pemain */
export interface Motion { speed: { current: number }; heading: number; snap: boolean; target: THREE.Vector3; look: THREE.Vector3 }
export const createMotion = (): Motion => ({ speed: { current: 0 }, heading: Math.PI, snap: true, target: new THREE.Vector3(), look: new THREE.Vector3() })

/** Terapkan kecepatan ke badan pemain, putar karakter, dan tempatkan kamera orang ketiga/pertama. */
export function applyMotion(m: Motion, b: RapierRigidBody, visual: THREE.Object3D | null, camera: THREE.Camera, first: boolean, vx: number, vz: number, dt: number, clip?: CamClip, /** lantai yang digambar lebih tinggi daripada tanah tempat badan berpijak */ naik = 0) {
  const tanah = b.translation(), pos = { x: tanah.x, y: tanah.y + naik, z: tanah.z }, lv = b.linvel()
  b.setLinvel({ x: vx, y: lv.y, z: vz }, true)
  const v = Math.hypot(vx, vz)
  m.speed.current += (v - m.speed.current) * Math.min(1, dt * 10)
  if (v > 0.2) {
    let d = Math.atan2(vx, vz) - m.heading
    while (d > Math.PI) d -= Math.PI * 2
    while (d < -Math.PI) d += Math.PI * 2
    m.heading += d * Math.min(1, dt * 10)
  }
  if (visual) { visual.rotation.y = m.heading; visual.visible = !first }
  const head = PLAYER.height - 0.15
  if (first) {
    camera.position.set(pos.x, pos.y + head, pos.z)
    m.look.set(pos.x - Math.sin(camRig.yaw) * 10, pos.y + head + (0.42 - camRig.pitch) * 8, pos.z - Math.cos(camRig.yaw) * 10)
  } else {
    const ch = Math.cos(camRig.pitch) * camRig.dist
    m.target.set(pos.x + Math.sin(camRig.yaw) * ch, pos.y + 1.2 + Math.sin(camRig.pitch) * camRig.dist, pos.z + Math.cos(camRig.yaw) * ch)
    m.look.set(pos.x, pos.y + 1.35, pos.z)
    // kamera tidak menembus dinding, tiang atau perabot
    clip?.(m.look, m.target, b)
    if (m.snap) { camera.position.copy(m.target); m.snap = false } else camera.position.lerp(m.target, Math.min(1, dt * 12))
    m.look.set(pos.x, pos.y + 1.35, pos.z)
  }
  camera.lookAt(m.look)
}
