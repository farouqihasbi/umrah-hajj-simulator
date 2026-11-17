'use client'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { H1, leadPlan } from '../../data/hari1'
import { stepsFor } from '../../data/madinahMission'
import { NPC_BY_ID, TRAVEL_GROUP } from '../../data/npc'
import { playerPos } from '../../input/input'
import { leadStep, pathLength, pointAt } from '../../logic/follow'
import type { Pt } from '../../logic/mission'
import { chairPair, marchChair, marchSlot, nearestNpc, walkersOf, type Placed } from '../../logic/npcWorld'
import { useGame } from '../../state/store'
import { Character } from '../Character'
import { Figures, type FiguresHandle } from '../people/Figures'
import { MUTAWWIF_LOOK, TOURLEADER_LOOK } from '../people/look'
import { npcLook } from '../people/npcLook'
import { partyStats } from '../people/PartyNpcs'
import { Chair } from '../people/Wheelchair'

const WALKERS = walkersOf(TRAVEL_GROUP.members), PAIR = chairPair(TRAVEL_GROUP.members)
const LOOKS = WALKERS.map((id) => npcLook(NPC_BY_ID[id]))

/**
 * Tour Leader dan rombongan NPC untuk misi "Hari Pertama di Madinah" dan "Ziarah Madinah bersama rombongan" (tanpa tabrakan).
 * Tour Leader berjalan di lintasan langkah misi sambil mengangkat bendera, berhenti menunggu bila pemain tertinggal.
 * Di belakangnya berjalan sepuluh jamaah BERIDENTITAS dari rombongan yang sama (`data/npc.ts`, V12 fase E): dua lajur,
 * lalu jamaah berkursi roda dengan pendampingnya (`logic/npcWorld.ts`). Mutawwif menunggu di halaman Masjid Quba.
 * Rombongan masih berjalan dengan kecepatan Tour Leader; kecepatan menurut anggota yang paling pelan masuk fase G.
 */
export function TourGroup() {
  const lead = useRef<THREE.Group>(null), leadSpeed = useRef(0)
  const fig = useRef<FiguresHandle>(null), chair = useRef<THREE.Group>(null), push = useRef(0)
  const still = useRef(0)
  const st = useRef<{ path: Pt[] | null; s: number }>({ path: null, s: 0 })
  const placed = useMemo<Placed[]>(() => [...WALKERS, ...(PAIR ? [PAIR.rider] : [])].map((id) => ({ id, x: 0, z: 0, ry: 0 })), [])
  useEffect(() => { partyStats.shown = placed.length + (PAIR?.pusher ? 1 : 0) + 1; return () => { partyStats.shown = 0; partyStats.lead = null; useGame.setState({ nearNpc: null }) } }, [placed])
  useFrame((state, dt) => {
    const g = useGame.getState(), cur = g.mission.done ? null : stepsFor(g.mode)?.[g.mission.index]?.id ?? null
    const plan = leadPlan(cur, playerPos.z), t = st.current
    if (t.path !== plan.path) { t.path = plan.path; t.s = plan.mode === 'end' ? pathLength(plan.path) : 0 }
    let moving = false
    if (plan.mode === 'walk' && g.screen === 'playing' && !g.talk) { const r = leadStep(plan.path, t.s, [playerPos.x, playerPos.z], Math.min(dt, 0.1)); t.s = r.s; moving = r.moving }
    const p = pointAt(plan.path, t.s)
    if (lead.current) { lead.current.position.set(p.x, 0, p.z); lead.current.rotation.y = moving ? p.heading : Math.atan2(playerPos.x - p.x, playerPos.z - p.z) }
    leadSpeed.current = moving ? 3 : 0
    partyStats.lead = [p.x, p.z]
    const f = fig.current, ph = moving ? state.clock.elapsedTime * 5 : 0
    for (let k = 0; k < WALKERS.length; k++) {
      const q = marchSlot(plan.path, t.s, k), n = placed[k]
      n.x = q.x; n.z = q.z
      f?.set(k, q.x, moving ? Math.abs(Math.sin(ph + k * 1.7)) * 0.03 : 0, q.z, q.heading, moving ? ph + k * 1.7 : 0)
    }
    f?.commit()
    if (PAIR) {
      const q = marchChair(plan.path, t.s, WALKERS.length), n = placed[WALKERS.length]
      n.x = q.x; n.z = q.z
      if (chair.current) { chair.current.position.set(q.x, 0, q.z); chair.current.rotation.y = q.heading }
      push.current = moving ? 3 : 0
    }
    const near = nearestNpc(placed, playerPos.x, playerPos.z) ?? (Math.hypot(p.x - playerPos.x, p.z - playerPos.z) < 3 ? TRAVEL_GROUP.tourLeaderId : null)
    if (g.nearNpc !== near) useGame.setState({ nearNpc: near })
  })
  return (
    <>
      <group ref={lead} position={[H1.tl[0], 0, H1.tl[1]]}><Character speed={leadSpeed} outfit="staff" look={TOURLEADER_LOOK} hero pose="RaiseFlag" /></group>
      <Figures ref={fig} count={WALKERS.length} ctx="city" looks={LOOKS} />
      {PAIR && (
        <group ref={chair} position={[H1.tl[0] - 6, 0, H1.tl[1] + 4]}>
          <Chair walk={push} rider={npcLook(NPC_BY_ID[PAIR.rider])} pusher={PAIR.pusher ? npcLook(NPC_BY_ID[PAIR.pusher]) : undefined} alone={!PAIR.pusher} />
        </group>
      )}
      <group position={[H1.mutawwif[0], 0, H1.mutawwif[1]]} rotation={[0, -Math.PI / 2, 0]}><Character speed={still} outfit="staff" look={MUTAWWIF_LOOK} hero pose="Talk" /></group>
    </>
  )
}
