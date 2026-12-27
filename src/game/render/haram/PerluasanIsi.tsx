'use client'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { crowdFor, timeInfo } from '../../config/timeOfDay'
import { crowdPose, lodEvery, sidestep, worshippersOf, type CrowdPose } from '../../data/haramCrowd'
import { KARPET } from '../../data/haramKarpet'
import { prayPose, type PrayPose } from '../../data/haramPrayer'
import { KA_ISI_SOLIDS, kaCarpets, kaCarts, kaRacks, kaScreens, kaSigns } from '../../data/perluasanIsi'
import { buildKa, kaCount, kaSeen } from '../../data/perluasanJamaah'
import { playerPos } from '../../input/input'
import { setWorshippers } from '../../logic/prayBarrier'
import { QUALITY, useGame } from '../../state/store'
import { Figures, type FiguresHandle } from '../people/Figures'
import { SignFaces } from './Interior'
import { InstLod } from './InstLod'
import { Woven } from './PrayerZones'

/** jamaah gedung ini (data/perluasanJamaah.ts); letak dan sikapnya fungsi murni dari waktu, seperti kerumunan utama */
function Jamaah() {
  const count = useGame((s) => kaCount(crowdFor(QUALITY[s.quality].crowd, s.tod, s.sepi))), pray = useGame((s) => timeInfo(s.tod).pray)
  const fig = useRef<FiguresHandle>(null), npcs = useMemo(() => buildKa(count, pray), [count, pray]), looks = useMemo(() => npcs.map((n) => n.look), [npcs])
  useEffect(() => { setWorshippers('perluasan', worshippersOf(npcs)); return () => setWorshippers('perluasan', []) }, [npcs])
  const st = useRef({ frame: 0, last: null as FiguresHandle | null, warm: 0, pose: { x: 0, z: 0, ry: 0, moving: false, y: 0 } as CrowdPose, pray: { step: 'qiyam', bend: 0, leg: 0, arm: 0, knee: 0, fold: 0 } as PrayPose })
  useFrame((state) => {
    const f = fig.current, s = st.current
    if (!f) return
    if (s.last !== f) { s.last = f; s.warm = 4 }
    const all = s.warm > 0
    if (all) s.warm--
    s.frame++
    const t = state.clock.elapsedTime, cam = state.camera.position, P = s.pose
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i]
      crowdPose(n, t, P)
      const every = all ? 1 : lodEvery(Math.hypot(P.x - cam.x, P.z - cam.z))
      if ((s.frame + i) % every) continue
      if (!kaSeen(cam.x, cam.y, cam.z, [P.x, P.z], !!n.pray)) { f.set(i, P.x, -60, P.z, P.ry, 0); continue }
      if (n.pray) { f.set(i, P.x, 0, P.z, P.ry, 0); f.pose(i, prayPose(n.pray, t, s.pray)); continue }
      if (P.moving && playerPos.y < 2) sidestep(P, playerPos.x, playerPos.z, false)
      f.set(i, P.x, P.moving ? Math.abs(Math.sin(t * 5 + n.bob)) * 0.03 : 0, P.z, P.ry, P.moving && every === 1 ? t * 5 + n.bob : 0)
    }
    f.commit()
  })
  return count > 0 ? <Figures ref={fig} count={count} ctx="haram" batas looks={looks} /> : null
}

/** karpet, sekat, rak mushaf, wadah Zamzam, papan, dan jamaah di lantai dasar Perluasan Raja Abdullah; terpasang bersama isi gedungnya (Perluasan.tsx) */
export function PerluasanIsi() {
  const g = useMemo(() => {
    const c = kaCarpets(), signs = kaSigns()
    return { long: c.filter((q) => q.len === KARPET.long), short: c.filter((q) => q.len === KARPET.short), screens: kaScreens(), racks: kaRacks(), carts: kaCarts(), signs, frames: signs.map((s) => ({ p: s.p, ry: s.ry })) }
  }, [])
  return (
    <group name="isi_perluasan">
      <Woven long={g.long} short={g.short} tipis />
      <InstLod name="ih_sekat" items={g.screens} /><InstLod name="pl_rak" items={g.racks} /><InstLod name="pl_kereta" items={g.carts} /><InstLod name="ih_papan" items={g.frames} />
      {g.signs.map((s) => <SignFaces key={s.id} s={s} />)}
      <Jamaah />
    </group>
  )
}
/** tabrakan sekat dan wadah Zamzam; selalu ada, walaupun gambarnya baru dipasang saat pemain mendekat */
export const PerluasanIsiSolids = () => (
  <RigidBody type="fixed" colliders={false}>
    {KA_ISI_SOLIDS.map((b, i) => <CuboidCollider key={i} args={[b.hw, b.h / 2, b.hd]} position={[b.x, b.h / 2, b.z]} rotation={[0, b.ry, 0]} />)}
  </RigidBody>
)
