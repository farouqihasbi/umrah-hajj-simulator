'use client'
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { playerPos } from '../../input/input'
import { companionStep, companionTarget, forbidden, hasCompanion, type Pt } from '../../logic/companion'
import { useGame } from '../../state/store'
import { Character } from '../Character'
import { MUTAWWIF_LOOK } from '../people/look'

/** catatan untuk uji main otomatis: pendamping pernah tampil, pernah masuk area terlarang (harus tidak pernah), jarak terjauh dari pemain */
export const companionStats = { seen: false, breach: false, maxGap: 0 }

/**
 * Mutawwif pendamping di Masjidil Haram: berjalan di sisi kanan-belakang pemain selama umrah dan latihan sa'i.
 * Tanpa tabrakan dan tanpa pengaruh pada hitungan. Posisinya selalu dari `logic/companion.ts`, yang tidak pernah
 * menaruhnya di dalam Ka'bah atau Hijir Ismail.
 */
export function Companion() {
  const on = useGame((s) => hasCompanion(s.mode, s.role) && s.phase !== 'done')
  const group = useRef<THREE.Group>(null), speed = useRef(0)
  const st = useRef<{ pos: Pt | null; last: Pt | null; heading: number; ground: number }>({ pos: null, last: null, heading: 0, ground: Infinity })
  useFrame((_, dt) => {
    const g = group.current, s = st.current
    if (!on || !g) { s.pos = null; return }
    const p: Pt = [playerPos.x, playerPos.z]
    if (s.last) { const dx = p[0] - s.last[0], dz = p[1] - s.last[1]; if (Math.hypot(dx, dz) > 0.02) s.heading = Math.atan2(dx, dz) }
    s.last = p
    const target = companionTarget(p, s.heading)
    const r = s.pos ? companionStep(s.pos, target, Math.min(dt, 0.1)) : { pos: target, moving: false }
    const from = s.pos ?? r.pos
    s.pos = r.pos
    s.ground = Math.min(s.ground, playerPos.y)
    g.position.set(r.pos[0], Math.max(0, playerPos.y - s.ground), r.pos[1])
    g.rotation.y = r.moving ? Math.atan2(r.pos[0] - from[0], r.pos[1] - from[1]) : Math.atan2(p[0] - r.pos[0], p[1] - r.pos[1])
    speed.current = r.moving ? Math.min(6.4, Math.hypot(r.pos[0] - from[0], r.pos[1] - from[1]) / Math.max(dt, 1e-3)) : 0
    companionStats.seen = true
    if (forbidden(r.pos[0], r.pos[1])) companionStats.breach = true
    companionStats.maxGap = Math.max(companionStats.maxGap, Math.hypot(p[0] - r.pos[0], p[1] - r.pos[1]))
  })
  if (!on) return null
  return <group ref={group} position={[playerPos.x + 1.5, 0, playerPos.z]}><Character speed={speed} outfit="staff" look={MUTAWWIF_LOOK} hero pose="Talk" /></group>
}
