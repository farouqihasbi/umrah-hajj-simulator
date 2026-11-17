'use client'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import type * as THREE from 'three'
import { BUS_STOP, QUBA_BUS } from '../../config/madinah'
import { H1, leadPlan } from '../../data/hari1'
import { stepsFor } from '../../data/madinahMission'
import { MIQAT, MIQAT_BUS, MIQAT_PATHS, miqatPlan } from '../../data/miqat'
import { NPC_BY_ID, NPC_JAMAAH, TRAVEL_GROUP } from '../../data/npc'
import { playerPos } from '../../input/input'
import { joinAll, nextBoarders, reconcile, seat, stopAt, syncIhram, tripOf, tripPhase } from '../../logic/boarding'
import { LEADER, leadStep, pathLength, pointAt } from '../../logic/follow'
import { AUTO_AFTER, INCIDENTS, incidentAt, incidentFor, interrupted, openIncident, resolve, resolvedCard, trigger } from '../../logic/incident'
import { marchSpeed } from '../../logic/npc'
import type { Pt } from '../../logic/mission'
import { chairPair, marchChair, marchSlot, nearestNpc, slotPose, walkersOf, type Placed } from '../../logic/npcWorld'
import { useGame } from '../../state/store'
import { Character } from '../Character'
import { FAST } from '../people/pace'
import { Figures, type FiguresHandle } from '../people/Figures'
import { MUTAWWIF_LOOK, TOURLEADER_LOOK } from '../people/look'
import { npcLook } from '../people/npcLook'
import { partyStats } from '../people/PartyNpcs'
import { Chair } from '../people/Wheelchair'
import { Sign } from './parts'

const WALKERS = walkersOf(TRAVEL_GROUP.members), PAIR = chairPair(TRAVEL_GROUP.members)
const TLID = TRAVEL_GROUP.tourLeaderId, MWID = TRAVEL_GROUP.mutawwifId
/** bus rombongan yang menunggu di tiap halte: pusat badan bus dan titik pintunya (penempatan simulasi) */
export const GROUP_BUS = {
  nabawi: { at: [BUS_STOP[0] + 12, BUS_STOP[1] + 9.5] as Pt, door: [BUS_STOP[0] + 8, BUS_STOP[1] + 7.6] as Pt },
  quba: { at: [QUBA_BUS[0] + 17, QUBA_BUS[1] + 6] as Pt, door: [QUBA_BUS[0] + 13, QUBA_BUS[1] + 4.1] as Pt },
}
const BUS = { w: 11.1, d: 2.7 }
/** rombongan berjalan secepat anggota paling pelan yang berjalan kaki (V12 fase G), tidak lebih cepat dari Tour Leader */
const LEAD_SPEED = FAST ? 30 : Math.min(LEADER.speed, marchSpeed(NPC_JAMAAH))
const WALK = 2.4, REVEAL = 0.45, HIDDEN = -60
/** alat uji `?insiden=1`: kejadian jamaah tertinggal langsung terjadi begitu ruas jalan kakinya dimulai */
const FORCE_INCIDENT = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('insiden')
/** tempat berhenti tiap jamaah yang punya kejadian (tetap, dari data kejadian) */
const INCIDENT_AT: Record<string, Pt> = Object.fromEntries(INCIDENTS.map((i) => [i.npc, incidentAt(i)]))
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
 * Tour Leader dan rombongan NPC untuk misi rombongan (tanpa tabrakan): "Hari Pertama di Madinah", "Ziarah Madinah bersama rombongan",
 * dan sejak V12 fase G misi miqat (lobi → halte → Bir Ali → bus ke Makkah; lintasannya di `data/miqat.ts`).
 * Tour Leader berjalan di lintasan langkah misi sambil mengangkat bendera, berhenti menunggu bila pemain tertinggal.
 * Di belakangnya berjalan sepuluh jamaah BERIDENTITAS dari rombongan yang sama (`data/npc.ts`, V12 fase E): dua lajur,
 * lalu jamaah berkursi roda dengan pendampingnya (`logic/npcWorld.ts`). Mutawwif menunggu di halaman Masjid Quba.
 *
 * Boarding (V12 fase F, `logic/boarding.ts`): komponen ini menyesuaikan state rombongan dengan langkah misi lewat GroupDirector.
 * Di halte, jamaah berjalan satu per satu ke pintu bus lalu dicatat duduk (yang sudah duduk tidak digambar lagi); setelah bus
 * tiba mereka muncul kembali berurutan. Rombongan berjalan secepat anggota paling pelan yang berjalan kaki (`marchSpeed`).
 */
export function TourGroup() {
  const lead = useRef<THREE.Group>(null), leadSpeed = useRef(0)
  const fig = useRef<FiguresHandle>(null), chair = useRef<THREE.Group>(null), push = useRef(0)
  const still = useRef(0)
  const st = useRef<{ path: Pt[] | null; s: number }>({ path: null, s: 0 })
  /** yang sedang berjalan ke pintu bus, dan waktu sejak rombongan turun dari bus (untuk muncul berurutan) */
  const bd = useRef<{ ids: string[]; t: number; dur: number; from: Pt } | null>(null), rev = useRef({ t: Infinity, was: -1 })
  const pre = useRef(PRESEAT), half = useRef(0)
  const quba = useGame((s) => s.mm[1] > 1600), zone = useGame((s) => s.zone), trip = useGame((s) => tripOf(s.mode)) ?? 'kota'
  // tampilan mengikuti busana tiap NPC (jamaah pria berkain ihram setelah langkah persiapan di Bir Ali)
  const worn = useGame((s) => TRAVEL_GROUP.members.map((id) => (s.party.npcs[id]?.clothing === 'ihram' ? 'i' : 'p')).join(''))
  const lookOf = (id: string) => npcLook(NPC_BY_ID[id], worn[TRAVEL_GROUP.members.indexOf(id)] === 'i' ? 'ihram' : 'perjalanan')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const looks = useMemo(() => WALKERS.map(lookOf), [worn])
  const mw = useRef<THREE.Group>(null), mwSpeed = useRef(0)
  /** kejadian jamaah tertinggal (V12 fase J): lama rombongan menunggu, siapa yang sedang berjalan kembali ke barisan, dan penanda tempatnya */
  const inc = useRef({ wait: 0, was: '', back: null as { id: string; from: Pt; t: number; dur: number } | null }), mark = useRef<THREE.Mesh>(null)
  const placed = useMemo<Placed[]>(() => [...WALKERS, ...(PAIR ? [PAIR.rider] : []), MWID].map((id) => ({ id, x: 0, z: 0, ry: 0 })), [])
  useEffect(() => { partyStats.shown = placed.length - 1 + (PAIR?.pusher ? 1 : 0) + 1; return () => { partyStats.shown = 0; partyStats.lead = null; useGame.setState({ nearNpc: null }) } }, [placed])
  useFrame((state, dt) => {
    const g = useGame.getState(), cur = g.mission.done ? null : stepsFor(g.mode)?.[g.mission.index]?.id ?? null
    const plan = trip === 'miqat' ? miqatPlan(cur, g.zone) : leadPlan(cur, playerPos.z), t = st.current, L = pathLength(plan.path), step = Math.min(dt, 0.1), live = g.screen === 'playing'
    if (t.path !== plan.path) { t.path = plan.path; t.s = plan.mode === 'end' ? L : 0 }
    let moving = false
    if (plan.mode === 'walk' && live && !g.talk) { const r = leadStep(plan.path, t.s, [playerPos.x, playerPos.z], step, LEAD_SPEED); t.s = r.s; moving = r.moving }
    // langkah sesudah berjalan: Tour Leader yang belum sampai meneruskan sampai ujung lintasan tanpa menunggu pemain
    else if (plan.mode === 'end' && live && t.s < L) { t.s = Math.min(L, t.s + LEAD_SPEED * step); moving = true }
    const p = pointAt(plan.path, t.s)

    // ---------- state rombongan mengikuti langkah misi ----------
    const door = g.zone === 'birali' ? MIQAT_BUS.door : playerPos.z > 1600 ? GROUP_BUS.quba.door : GROUP_BUS.nabawi.door
    const halte = stopAt(g.zone, playerPos.z)!
    const want = tripPhase(trip, cur, g.zone, playerPos.z, plan.mode !== 'start' && t.s >= L - 0.01)
    let party = g.party
    // mutawwif di Bir Ali: menunggu di halaman masjid; saat rombongan kembali ke bus ia ikut berjalan tepat di belakang Tour Leader
    const mwHere = trip === 'miqat' && g.zone === 'birali', mwJoined = mwHere && plan.path === MIQAT_PATHS.bus
    const mwPose = () => {
      if (!mwJoined) return { x: MIQAT.mutawwif[0], z: MIQAT.mutawwif[1], heading: Math.PI / 4 }
      const q = slotPose(plan.path, t.s, 1.2, 0), k = Math.min(1, t.s / 4)
      return { x: MIQAT.mutawwif[0] + (q.x - MIQAT.mutawwif[0]) * k, z: MIQAT.mutawwif[1] + (q.z - MIQAT.mutawwif[1]) * k, heading: q.heading }
    }
    const riding = (id: string) => party.npcs[id].boarded
    if (rev.current.was < 0) rev.current.was = WALKERS.filter(riding).length
    // hanya selama permainan berjalan: di layar akhir misi rombongan sudah dikembalikan ke keadaan bab berikutnya
    if (!g.travel && live) {
      if (want.join) party = joinAll(party)
      if (trip === 'miqat') party = syncIhram(party, cur)
      party = reconcile(party, want.phase, want.at, halte)
      // seorang jamaah berhenti di tengah ruas jalan kaki; bila pemain tidak menjemputnya, Tour Leader menjemput setelah rombongan menunggu
      const due = incidentFor(g.mode, cur, g.zone, playerPos.z)
      if (due && want.phase === 'jalan' && !g.incidentsDone.includes(due.id)) {
        const q = trigger(party, due, FORCE_INCIDENT ? Infinity : t.s)
        if (q !== party) { party = q; useGame.setState({ incidentsDone: [...g.incidentsDone, due.id] }) }
      }
      const open = openIncident(party, g.mode)
      if (open && want.phase !== 'jalan' && live) {
        if ((inc.current.wait += step) >= (FAST ? 0.05 : AUTO_AFTER)) { party = resolve(party, open); useGame.setState({ card: resolvedCard(open, false) }) }
      } else if (!open) inc.current.wait = 0
      if (pre.current > 0 && party.group.boardingOpen) {
        for (; pre.current >= 1; pre.current--) party = seat(party, nextBoarders(party))
        half.current = pre.current; pre.current = 0
      }
      const b = bd.current
      if (want.phase !== 'boarding' || !party.group.boardingOpen) bd.current = null
      else if (live && !b) {
        const ids = nextBoarders(party), k = WALKERS.indexOf(ids[0])
        const from = ids.length ? (k >= 0 ? marchSlot(plan.path, t.s, k) : ids[0] === MWID ? mwPose() : marchChair(plan.path, t.s, WALKERS.length)) : null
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
    // yang tertinggal berdiri di tempatnya berhenti; setelah kejadian selesai ia berjalan kembali ke tempatnya di barisan
    const lost = openIncident(party, g.mode), lostAt = lost ? incidentAt(lost) : null, ic = inc.current
    if (!lost && ic.was && !ic.back) {
      const k = WALKERS.indexOf(ic.was), from = INCIDENT_AT[ic.was], q = k >= 0 && from ? marchSlot(plan.path, t.s, k) : null
      if (q && from) ic.back = { id: ic.was, from, t: 0, dur: FAST ? 0.02 : Math.max(0.5, Math.hypot(q.x - from[0], q.z - from[1]) / (WALK * 1.5)) }
    }
    ic.was = lost ? lost.npc : ''
    if (ic.back && live && (ic.back.t += step) >= ic.back.dur) ic.back = null
    if (mark.current) { mark.current.visible = !!lostAt; if (lostAt) mark.current.position.set(lostAt[0], 0.05, lostAt[1]) }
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
      if (lostAt && lost!.npc === id && interrupted(party, id)) {
        n.x = lostAt[0]; n.z = lostAt[1]
        f?.set(k, n.x, 0, n.z, Math.atan2(p.x - n.x, p.z - n.z), 0)
        continue
      }
      if (ic.back && ic.back.id === id) {
        const v = Math.min(1, ic.back.t / ic.back.dur)
        n.x = ic.back.from[0] + (q.x - ic.back.from[0]) * v; n.z = ic.back.from[1] + (q.z - ic.back.from[1]) * v
        f?.set(k, n.x, Math.abs(Math.sin(wph)) * 0.03, n.z, Math.atan2(q.x - ic.back.from[0], q.z - ic.back.from[1]), wph)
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
    {
      const q = mwPose(), n = placed[placed.length - 1], going = !!b && b.ids.includes(MWID), gone = !mwHere || riding(MWID)
      n.x = gone ? 1e6 : going ? b!.from[0] + (door[0] - b!.from[0]) * u : q.x; n.z = going ? b!.from[1] + (door[1] - b!.from[1]) * u : q.z
      if (mw.current) { mw.current.visible = !gone; mw.current.position.set(n.x, 0, n.z); mw.current.rotation.y = going ? toDoor : q.heading }
      mwSpeed.current = going || (mwJoined && moving) ? 3 : 0
    }
    const near = nearestNpc(placed, playerPos.x, playerPos.z) ?? (!riding(TLID) && Math.hypot(p.x - playerPos.x, p.z - playerPos.z) < 3 ? TLID : null)
    if (g.nearNpc !== near) useGame.setState({ nearNpc: near })
  })
  return (
    <>
      <group ref={lead} position={[H1.tl[0], 0, H1.tl[1]]}><Character speed={leadSpeed} outfit="staff" look={TOURLEADER_LOOK} hero pose="RaiseFlag" /></group>
      <Figures ref={fig} count={WALKERS.length} ctx="city" looks={looks} />
      {PAIR && (
        <group ref={chair} position={[H1.tl[0] - 6, 0, H1.tl[1] + 4]}>
          <Chair walk={push} rider={lookOf(PAIR.rider)} pusher={PAIR.pusher ? lookOf(PAIR.pusher) : undefined} alone={!PAIR.pusher} />
        </group>
      )}
      {trip === 'kota' && <group position={[H1.mutawwif[0], 0, H1.mutawwif[1]]} rotation={[0, -Math.PI / 2, 0]}><Character speed={still} outfit="staff" look={MUTAWWIF_LOOK} hero pose="Talk" /></group>}
      {trip === 'miqat' && zone === 'birali' && <group ref={mw} position={[MIQAT.mutawwif[0], 0, MIQAT.mutawwif[1]]}><Character speed={mwSpeed} outfit="staff" look={MUTAWWIF_LOOK} hero pose="Talk" /></group>}
      {/* bus rombongan: di halte Masjid Nabawi selama pemain di sisi kota; di Quba menutupi balok bus yang sudah ada (tabrakannya dari balok itu); di Bir Ali di tepi parkir */}
      {zone === 'city' && !quba && <GroupBus at={GROUP_BUS.nabawi.at} solid />}
      {zone === 'city' && trip === 'kota' && <GroupBus at={GROUP_BUS.quba.at} solid={false} />}
      {zone === 'birali' && <GroupBus at={MIQAT_BUS.at} solid />}
      {/* penanda tempat jamaah yang tertinggal atau menunggu bantuan */}
      <mesh ref={mark} visible={false} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.9, 1.15, 28]} /><meshBasicMaterial color="#e0a020" transparent opacity={0.85} /></mesh>
    </>
  )
}
