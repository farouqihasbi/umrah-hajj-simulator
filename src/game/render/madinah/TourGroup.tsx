'use client'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { H1, leadPlan } from '../../data/hari1'
import { stepsFor } from '../../data/madinahMission'
import { playerPos } from '../../input/input'
import { followerAt, leadStep, pathLength, pointAt } from '../../logic/follow'
import type { Pt } from '../../logic/mission'
import { useGame } from '../../state/store'
import { Character } from '../Character'
import { MUTAWWIF_LOOK, TOURLEADER_LOOK, makeLook } from '../people/look'

const MEMBERS = 4

/**
 * Tour Leader dan rombongan NPC untuk misi "Hari Pertama di Madinah" dan "Ziarah Madinah bersama rombongan" (tanpa tabrakan).
 * Tour Leader berjalan di lintasan langkah misi sambil mengangkat bendera, berhenti menunggu bila pemain tertinggal,
 * dan anggota rombongan berbaris di belakangnya. Mutawwif menunggu di halaman Masjid Quba.
 */
export function TourGroup() {
  const lead = useRef<THREE.Group>(null), leadSpeed = useRef(0)
  const refs = useRef<(THREE.Group | null)[]>([]), speeds = useMemo(() => Array.from({ length: MEMBERS }, () => ({ current: 0 })), [])
  const looks = useMemo(() => Array.from({ length: MEMBERS }, (_, i) => makeLook(900 + i * 17, 'city')), [])
  const still = useRef(0)
  const st = useRef<{ path: Pt[] | null; s: number }>({ path: null, s: 0 })
  useFrame((_, dt) => {
    const g = useGame.getState(), cur = g.mission.done ? null : stepsFor(g.mode)?.[g.mission.index]?.id ?? null
    const plan = leadPlan(cur, playerPos.z), t = st.current
    if (t.path !== plan.path) { t.path = plan.path; t.s = plan.mode === 'end' ? pathLength(plan.path) : 0 }
    let moving = false
    if (plan.mode === 'walk' && g.screen === 'playing' && !g.talk) { const r = leadStep(plan.path, t.s, [playerPos.x, playerPos.z], Math.min(dt, 0.1)); t.s = r.s; moving = r.moving }
    const p = pointAt(plan.path, t.s)
    if (lead.current) { lead.current.position.set(p.x, 0, p.z); lead.current.rotation.y = moving ? p.heading : Math.atan2(playerPos.x - p.x, playerPos.z - p.z) }
    leadSpeed.current = moving ? 3 : 0
    for (let i = 0; i < MEMBERS; i++) {
      const f = followerAt(plan.path, t.s, i), r = refs.current[i]
      if (r) { r.position.set(f.x, 0, f.z); r.rotation.y = f.heading }
      speeds[i].current = moving ? 3 : 0
    }
  })
  return (
    <>
      <group ref={lead} position={[H1.tl[0], 0, H1.tl[1]]}><Character speed={leadSpeed} outfit="staff" look={TOURLEADER_LOOK} hero pose="RaiseFlag" /></group>
      {looks.map((L, i) => <group key={i} ref={(el) => { refs.current[i] = el }} position={[H1.tl[0] - 1 - i, 0, H1.tl[1] + 1]}><Character speed={speeds[i]} look={L} pose="Wait" /></group>)}
      <group position={[H1.mutawwif[0], 0, H1.mutawwif[1]]} rotation={[0, -Math.PI / 2, 0]}><Character speed={still} outfit="staff" look={MUTAWWIF_LOOK} hero pose="Talk" /></group>
    </>
  )
}
