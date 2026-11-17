'use client'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import type * as THREE from 'three'
import { BUS_STOP, QUBA_BUS } from '../../config/madinah'
import { H1, leadPlan } from '../../data/hari1'
import { stepsFor } from '../../data/madinahMission'
import { NPC_BY_ID, TRAVEL_GROUP } from '../../data/npc'
import { playerPos } from '../../input/input'
import { groupPhase, nextBoarders, reconcile, seat } from '../../logic/boarding'
import { LEADER, leadStep, pathLength, pointAt } from '../../logic/follow'
import { STOPS } from '../../logic/group'
import type { Pt } from '../../logic/mission'
import { chairPair, marchChair, marchSlot, nearestNpc, walkersOf, type Placed } from '../../logic/npcWorld'
import { useGame } from '../../state/store'
import { Character } from '../Character'
import { AUTOPILOT } from '../Player'
import { Figures, type FiguresHandle } from '../people/Figures'
import { MUTAWWIF_LOOK, TOURLEADER_LOOK } from '../people/look'
import { npcLook } from '../people/npcLook'
import { partyStats } from '../people/PartyNpcs'
import { Chair } from '../people/Wheelchair'
import { Sign } from './parts'

const WALKERS = walkersOf(TRAVEL_GROUP.members), PAIR = chairPair(TRAVEL_GROUP.members)
const LOOKS = WALKERS.map((id) => npcLook(NPC_BY_ID[id]))
const TLID = TRAVEL_GROUP.tourLeaderId
/** bus rombongan yang menunggu di tiap halte: pusat badan bus dan titik pintunya (penempatan simulasi) */
export const GROUP_BUS = {
  nabawi: { at: [BUS_STOP[0] + 12, BUS_STOP[1] + 9.5] as Pt, door: [BUS_STOP[0] + 8, BUS_STOP[1] + 7.6] as Pt },
  quba: { at: [QUBA_BUS[0] + 17, QUBA_BUS[1] + 6] as Pt, door: [QUBA_BUS[0] + 13, QUBA_BUS[1] + 4.1] as Pt },
}
const BUS = { w: 11.1, d: 2.7 }
/** uji main otomatis mempercepat rombongan supaya tidak menunggu ratusan meter jalan kaki; `?lambat=1` mempertahankan kecepatan asli (untuk memotret boarding) */
const FAST = AUTOPILOT && !(typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('lambat'))
const LEAD_SPEED = FAST ? 30 : LEADER.speed
const WALK = 2.4, REVEAL = 0.45, HIDDEN = -60
/** alat uji `?duduk=3.5`: tiga kelompok pertama langsung duduk dan kelompok berikutnya sudah setengah jalan ke pintu bus */
const PRESEAT = typeof window !== 'undefined' ? Number(new URLSearchParams(window.location.search).get('duduk')) || 0 : 0

/** bus rombongan yang diparkir di halte (balok sederhana bergaya mainan); `solid` memberinya tabrakan */
function GroupBus({ at, solid }: { at: Pt; solid: boolean }) {
  const { w, d } = BUS
  return (
    <group position={[at[0], 0, at[1]]}>
      {solid && <RigidBody type="fixed" colliders={false}><CuboidCollider args={[w / 2, 1.8, d / 2]} position={[0, 1.8, 0]} /></RigidBody>}
      <mesh position={[0, 1.95, 0]} castShadow><boxGeometry args={[w, 3.1, d]} /><meshStandardMaterial color="#f4f1e8" roughness={0.5} /></mesh>
      <mesh position={[0, 2.5, 0]}><boxGeometry args={[w - 0.6, 1, d + 0.04]} /><meshStandardMaterial color="#22303c" metalness={0.5} roughness={0.2} /></mesh>
      <mesh position={[0, 1.2, 0]}><boxGeometry args={[w + 0.02, 0.3, d + 0.05]} /><meshStandardMaterial color="#2f6b46" /></mesh>
      {/* pintu di sisi halte */}
      <mesh position={[-4, 1.5, -d / 2 - 0.03]}><boxGeometry args={[1.2, 2.2, 0.05]} /><meshStandardMaterial color="#39424a" metalness={0.4} roughness={0.3} /></mesh>
      {[-w / 2 + 2, w / 2 - 2].flatMap((wx) => [-d / 2, d / 2].map((wz) => (
        <mesh key={`${wx}${wz}`} position={[wx, 0.5, wz]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.5, 0.5, 0.3, 14]} /><meshStandardMaterial color="#1c1b19" /></mesh>
      )))}
      <Sign lines={[`BUS ${TRAVEL_GROUP.vehicle.number}`, 'Rombongan']} position={[0, 4.4, 0]} width={5} />
    </group>
  )
}

/**
 * Tour Leader dan rombongan NPC untuk misi "Hari Pertama di Madinah" dan "Ziarah Madinah bersama rombongan" (tanpa tabrakan).
 * Tour Leader berjalan di lintasan langkah misi sambil mengangkat bendera, berhenti menunggu bila pemain tertinggal.
 * Di belakangnya berjalan sepuluh jamaah BERIDENTITAS dari rombongan yang sama (`data/npc.ts`, V12 fase E): dua lajur,
 * lalu jamaah berkursi roda dengan pendampingnya (`logic/npcWorld.ts`). Mutawwif menunggu di halaman Masjid Quba.
 *
 * Boarding (V12 fase F, `logic/boarding.ts`): komponen ini menyesuaikan state rombongan dengan langkah misi lewat GroupDirector.
 * Di halte, jamaah berjalan satu per satu ke pintu bus lalu dicatat duduk (yang sudah duduk tidak digambar lagi); setelah bus
 * tiba mereka muncul kembali berurutan. Rombongan masih berjalan dengan kecepatan Tour Leader (kecepatan menurut anggota
 * yang paling pelan masuk fase G).
 */
export function TourGroup() {
  const lead = useRef<THREE.Group>(null), leadSpeed = useRef(0)
  const fig = useRef<FiguresHandle>(null), chair = useRef<THREE.Group>(null), push = useRef(0)
  const still = useRef(0)
  const st = useRef<{ path: Pt[] | null; s: number }>({ path: null, s: 0 })
  /** yang sedang berjalan ke pintu bus, dan waktu sejak rombongan turun dari bus (untuk muncul berurutan) */
  const bd = useRef<{ ids: string[]; t: number; dur: number; from: Pt } | null>(null), rev = useRef({ t: Infinity, was: -1 })
  const pre = useRef(PRESEAT), half = useRef(0)
  const quba = useGame((s) => s.mm[1] > 1600)
  const placed = useMemo<Placed[]>(() => [...WALKERS, ...(PAIR ? [PAIR.rider] : [])].map((id) => ({ id, x: 0, z: 0, ry: 0 })), [])
  useEffect(() => { partyStats.shown = placed.length + (PAIR?.pusher ? 1 : 0) + 1; return () => { partyStats.shown = 0; partyStats.lead = null; useGame.setState({ nearNpc: null }) } }, [placed])
  useFrame((state, dt) => {
    const g = useGame.getState(), cur = g.mission.done ? null : stepsFor(g.mode)?.[g.mission.index]?.id ?? null
    const plan = leadPlan(cur, playerPos.z), t = st.current, L = pathLength(plan.path), step = Math.min(dt, 0.1), live = g.screen === 'playing'
    if (t.path !== plan.path) { t.path = plan.path; t.s = plan.mode === 'end' ? L : 0 }
    let moving = false
    if (plan.mode === 'walk' && live && !g.talk) { const r = leadStep(plan.path, t.s, [playerPos.x, playerPos.z], step, LEAD_SPEED); t.s = r.s; moving = r.moving }
    // langkah sesudah berjalan: Tour Leader yang belum sampai meneruskan sampai ujung lintasan tanpa menunggu pemain
    else if (plan.mode === 'end' && live && t.s < L) { t.s = Math.min(L, t.s + LEAD_SPEED * step); moving = true }
    const p = pointAt(plan.path, t.s)

    // ---------- state rombongan mengikuti langkah misi ----------
    const here = playerPos.z > 1600, door = here ? GROUP_BUS.quba.door : GROUP_BUS.nabawi.door
    const want = groupPhase(cur, here, plan.mode !== 'start' && t.s >= L - 0.01)
    let party = g.party
    const riding = (id: string) => party.npcs[id].boarded
    if (rev.current.was < 0) rev.current.was = WALKERS.filter(riding).length
    // hanya selama permainan berjalan: di layar akhir misi rombongan sudah dikembalikan ke keadaan bab berikutnya
    if (!g.travel && live) {
      party = reconcile(party, want.phase, want.at, here ? STOPS.halteQuba : STOPS.halteNabawi)
      if (pre.current > 0 && party.group.boardingOpen) {
        for (; pre.current >= 1; pre.current--) party = seat(party, nextBoarders(party))
        half.current = pre.current; pre.current = 0
      }
      const b = bd.current
      if (want.phase !== 'boarding' || !party.group.boardingOpen) bd.current = null
      else if (live && !b) {
        const ids = nextBoarders(party), k = WALKERS.indexOf(ids[0])
        const from = ids.length ? (k >= 0 ? marchSlot(plan.path, t.s, k) : marchChair(plan.path, t.s, WALKERS.length)) : null
        if (from) bd.current = { ids, t: 0, dur: FAST ? 0.02 : Math.max(0.8, Math.hypot(door[0] - from.x, door[1] - from.z) / WALK), from: [from.x, from.z] }
        if (bd.current && half.current > 0) { bd.current.t = half.current * bd.current.dur; half.current = 0 }
      } else if (live && b && (b.t += step) >= b.dur) { party = seat(party, b.ids); bd.current = null }
      if (party !== g.party) useGame.setState({ party })
    }
    // baru turun dari bus: muncul satu per satu
    const now = WALKERS.filter(riding).length
    if (rev.current.was > 0 && now === 0 && !FAST) rev.current.t = 0
    rev.current.was = now
    if (live) rev.current.t += step
    const shown = (order: number) => rev.current.t >= order * REVEAL
    const b = bd.current, u = b ? Math.min(1, b.t / b.dur) : 0, toDoor = b ? Math.atan2(door[0] - b.from[0], door[1] - b.from[1]) : 0

    if (lead.current) { lead.current.visible = !riding(TLID); lead.current.position.set(p.x, 0, p.z); lead.current.rotation.y = moving ? p.heading : Math.atan2(playerPos.x - p.x, playerPos.z - p.z) }
    leadSpeed.current = moving ? 3 : 0
    partyStats.lead = [p.x, p.z]
    const f = fig.current, ph = moving ? state.clock.elapsedTime * 5 : 0, wph = state.clock.elapsedTime * 5
    for (let k = 0; k < WALKERS.length; k++) {
      const q = marchSlot(plan.path, t.s, k), n = placed[k], id = WALKERS[k]
      if (riding(id) || !shown(k + 1)) { n.x = 1e6; f?.set(k, q.x, HIDDEN, q.z, 0, 0); continue }
      if (b && b.ids.includes(id)) {
        n.x = b.from[0] + (door[0] - b.from[0]) * u; n.z = b.from[1] + (door[1] - b.from[1]) * u
        f?.set(k, n.x, Math.abs(Math.sin(wph)) * 0.03, n.z, toDoor, wph)
        continue
      }
      n.x = q.x; n.z = q.z
      f?.set(k, q.x, moving ? Math.abs(Math.sin(ph + k * 1.7)) * 0.03 : 0, q.z, q.heading, moving ? ph + k * 1.7 : 0)
    }
    f?.commit()
    if (PAIR) {
      const q = marchChair(plan.path, t.s, WALKERS.length), n = placed[WALKERS.length], c = chair.current, gone = riding(PAIR.rider) || !shown(0)
      const going = !!b && b.ids.includes(PAIR.rider)
      n.x = gone ? 1e6 : going ? b!.from[0] + (door[0] - b!.from[0]) * u : q.x; n.z = going ? b!.from[1] + (door[1] - b!.from[1]) * u : q.z
      if (c) { c.visible = !gone; c.position.set(n.x, 0, n.z); c.rotation.y = going ? toDoor : q.heading }
      push.current = moving || going ? 3 : 0
    }
    const near = nearestNpc(placed, playerPos.x, playerPos.z) ?? (!riding(TLID) && Math.hypot(p.x - playerPos.x, p.z - playerPos.z) < 3 ? TLID : null)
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
      {/* bus rombongan: di halte Masjid Nabawi selama pemain di sisi kota; di Quba menutupi balok bus yang sudah ada (tabrakannya dari balok itu) */}
      {!quba && <GroupBus at={GROUP_BUS.nabawi.at} solid />}
      <GroupBus at={GROUP_BUS.quba.at} solid={false} />
    </>
  )
}
