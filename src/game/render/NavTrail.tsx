'use client'
import { HARAM_NAV_OPEN } from '../data/haramAccess'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { floorH, levelOf } from '../config/mall'
import { HARAM_NAV } from '../data/haramNav'
import { playerPos } from '../input/input'
import { guide } from '../logic/navgraph'
import { useGame } from '../state/store'

const MAX = 180, STEP = 2.2
const byId = new Map(HARAM_NAV.nodes.map((n) => [n.id, n]))

/**
 * Garis jalur navigasi di lantai: deretan titik hijau dari pemain ke simpul-simpul rute berikutnya di lantai yang sama,
 * berhenti di eskalator atau lift tempat rute berpindah lantai. Dihitung ulang beberapa kali per detik.
 */
export function NavTrail() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const t = useRef(1)
  const M = useMemo(() => new THREE.Matrix4(), [])
  useFrame((_, dt) => {
    const m = ref.current
    if (!m) return
    t.current += dt
    if (t.current < 0.3) return
    t.current = 0
    const g = useGame.getState()
    let n = 0
    if (g.hnav && g.screen === 'playing' && !(g.mode !== 'free' && (g.phase === 'tawaf' || g.phase === 'sai'))) {
      const level = levelOf(playerPos.y), r = guide(HARAM_NAV_OPEN, playerPos.x, playerPos.z, level, g.hnav.to, { accessible: g.navAccess })
      if (r && !r.arrived) {
        const y = level * floorH('makkah') + 0.09
        let ax = playerPos.x, az = playerPos.z, carry = STEP
        for (const id of r.guidance.path) {
          const nd = byId.get(id)
          if (!nd || nd.floor !== level) break
          const dx = nd.pos[0] - ax, dz = nd.pos[1] - az, len = Math.hypot(dx, dz)
          for (let s = carry; s < len && n < MAX; s += STEP) { M.makeTranslation(ax + (dx / len) * s, y, az + (dz / len) * s); m.setMatrixAt(n++, M) }
          carry = STEP - ((len - carry) % STEP + STEP) % STEP
          ax = nd.pos[0]; az = nd.pos[1]
        }
      }
    }
    m.count = n
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, MAX]} frustumCulled={false}>
      <cylinderGeometry args={[0.32, 0.32, 0.04, 14]} />
      <meshBasicMaterial color="#0E4F45" />
    </instancedMesh>
  )
}
