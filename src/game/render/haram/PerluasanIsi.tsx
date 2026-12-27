'use client'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import type { Vector3 } from 'three'
import { lewatRuangKosong } from '../../config/perluasan'
import { KA_Y } from '../../config/perluasanDasar'
import { crowdFor, timeInfo } from '../../config/timeOfDay'
import { crowdPose, lodEvery, sidestep, worshippersOf, type CrowdPose } from '../../data/haramCrowd'
import { KARPET } from '../../data/haramKarpet'
import { prayPose, type PrayPose } from '../../data/haramPrayer'
import { KA_ISI_SOLIDS, KA_ISI_SOLIDS_ATAS, kaCarpets, kaCarts, kaRacks, kaScreens, kaSigns, type Lantai } from '../../data/perluasanIsi'
import { buildKa, buildKaAtas, kaCount, kaCountAtas, kaSeen } from '../../data/perluasanJamaah'
import { playerPos } from '../../input/input'
import { setWorshippers } from '../../logic/prayBarrier'
import { QUALITY, useGame } from '../../state/store'
import { Figures, type FiguresHandle } from '../people/Figures'
import { ShowWhen } from './Decor'
import { SignFaces } from './Interior'
import { InstLod } from './InstLod'
import { Woven } from './PrayerZones'

/** jamaah kedua lantai gedung ini dalam satu kerumunan (data/perluasanJamaah.ts); letak dan sikapnya fungsi murni dari waktu, seperti kerumunan utama */
function Jamaah() {
  const crowd = useGame((s) => crowdFor(QUALITY[s.quality].crowd, s.tod, s.sepi)), dasar = kaCount(crowd), count = dasar + kaCountAtas(crowd), pray = useGame((s) => timeInfo(s.tod).pray)
  const fig = useRef<FiguresHandle>(null), npcs = useMemo(() => (count > 0 ? [...buildKa(dasar, pray), ...buildKaAtas(count - dasar, pray)] : []), [dasar, count, pray]), looks = useMemo(() => npcs.map((n) => n.look), [npcs])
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
      if (!kaSeen(cam.x, cam.y, cam.z, [P.x, P.z], !!n.pray, i >= dasar)) { f.set(i, P.x, -60, P.z, P.ry, 0); continue }
      if (n.pray) { f.set(i, P.x, P.y, P.z, P.ry, 0); f.pose(i, prayPose(n.pray, t, s.pray)); continue }
      if (P.moving && Math.abs(playerPos.y - P.y) < 2) sidestep(P, playerPos.x, playerPos.z, false)
      f.set(i, P.x, P.y + (P.moving ? Math.abs(Math.sin(t * 5 + n.bob)) * 0.03 : 0), P.z, P.ry, P.moving && every === 1 ? t * 5 + n.bob : 0)
    }
    f.commit()
  })
  return count > 0 ? <Figures ref={fig} count={count} ctx="haram" batas looks={looks} /> : null
}

/** benda di lantai `l` yang tertutup pelat lantai atas tidak digambar; dari lantai lain hanya yang terlihat lewat ruang kosong */
const pelat = (l: Lantai) => (c: Vector3) => (c.y > KA_Y.upper) === !!l ? null : (x: number, z: number, r: number) => lewatRuangKosong(c.x, c.y, c.z, x, l * KA_Y.upper + 1, z, r)
const TUTUP = [pelat(0), pelat(1)] as const
/** karpet, sekat, rak mushaf, wadah Zamzam dan papan satu lantai */
function Isi({ l }: { l: Lantai }) {
  const g = useMemo(() => {
    const c = kaCarpets(l), signs = kaSigns(l)
    return { long: c.filter((q) => q.len === KARPET.long), short: c.filter((q) => q.len === KARPET.short), screens: kaScreens(l), racks: kaRacks(l), carts: kaCarts(l), signs, frames: signs.map((s) => ({ p: s.p, ry: s.ry })) }
  }, [l])
  const tutup = TUTUP[l]
  return (
    <>
      {/* dari lantai dasar karpet lantai atas tidak terlihat, dan papannya tidak terbaca */}
      <ShowWhen when={(y) => !l || y > 3}><Woven long={g.long} short={g.short} tipis />{g.signs.map((s) => <SignFaces key={s.id} s={s} />)}<InstLod name="ih_papan" items={g.frames} tutup={tutup} /></ShowWhen>
      <InstLod name="ih_sekat" items={g.screens} tutup={tutup} /><InstLod name="pl_rak" items={g.racks} tutup={tutup} /><InstLod name="pl_kereta" items={g.carts} tutup={tutup} />
    </>
  )
}
/** isi kedua lantai Perluasan Raja Abdullah dan jamaahnya; terpasang bersama isi gedungnya (Perluasan.tsx) */
export const PerluasanIsi = () => <group name="isi_perluasan"><Isi l={0} /><Isi l={1} /><Jamaah /></group>
/** tabrakan sekat dan wadah Zamzam; selalu ada, walaupun gambarnya baru dipasang saat pemain mendekat */
export const PerluasanIsiSolids = () => (
  <RigidBody type="fixed" colliders={false}>
    {[KA_ISI_SOLIDS, KA_ISI_SOLIDS_ATAS].flatMap((list, l) => list.map((b, i) => <CuboidCollider key={`${l}${i}`} args={[b.hw, b.h / 2, b.hd]} position={[b.x, l * KA_Y.upper + b.h / 2, b.z]} rotation={[0, b.ry, 0]} />))}
  </RigidBody>
)
