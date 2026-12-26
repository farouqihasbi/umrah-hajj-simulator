import { useMemo, useRef } from 'react'
import type { RapierRigidBody } from '@react-three/rapier'
import { LIFTS, callLift, inCabin, inDoorway, liftFloor, liftIndicator, liftRigs, liftStart, liftStep, liftTravel, liftY, nearestLift, type LiftId } from '../logic/haramLift'

/**
 * alat uji: ?lift=a[,b] memanggil lift ke lantai a begitu permainan dimulai; bila b diisi, tombol lantai b ditekan begitu pemain
 * berdiri di dalam kabin yang pintunya terbuka. Dipakai bersama ?autopilot&spawn=…&to=… untuk uji naik turun tanpa tombol.
 */
const LIFT_TEST: number[] | null = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('lift') ? new URLSearchParams(window.location.search).get('lift')!.split(',').map(Number) : null

export interface LiftIn { b: RapierRigidBody; dt: number; playing: boolean; tapped: boolean; /** sedang tawaf atau sa'i: lift tidak ditawarkan */ ritual?: boolean; /** sedang dibawa eskalator */ riding?: boolean }

/**
 * Lift Masjidil Haram untuk kedua pemain (Player.tsx dan madinah/MadinahPlayer.tsx): dipanggil tiap frame, menjalankan semua kabin dan mengangkat pemain yang ada di dalamnya.
 * Tombol interaksi di depan pintu memanggil kabin; di dalam kabin memilih lantai berikutnya. `view` adalah isi `liftView` di store untuk panelnya (ui/LiftUi.tsx).
 */
export function useLift(at: readonly [number, number], startY: number) {
  // kabin mulai di lantai tempat pemain mulai, supaya simpanan yang berakhir di dalam kabin lantai atas tidak terkurung
  useMemo(() => { for (const l of LIFTS) liftRigs[l.id].s = liftStart(liftFloor(l, startY)); if (LIFT_TEST) callLift(LIFT_TEST[0], nearestLift(...at).id) }, [at, startY])
  /** lift yang sedang membawa pemain */
  const ride = useRef<LiftId | null>(null)
  return ({ b, dt, playing, tapped, ritual = false, riding: onEscalator = false }: LiftIn) => {
    const pos = b.translation(), lift = nearestLift(pos.x, pos.z), rig = liftRigs[lift.id]
    // yang sudah terbawa kabin tetap dianggap di dalamnya, walau tertinggal tingginya karena bingkai lambat
    const riding = ride.current === lift.id
    const inLift = !ritual && inCabin(pos.x, pos.z, lift) && (riding || Math.abs(pos.y - liftY(rig.s, lift.ys)) < 1.2)
    const here = liftFloor(lift, pos.y), atLift = !ritual && !inLift && Math.abs(lift.ys[here] - pos.y) < 2 && Math.hypot(lift.stand[0] - pos.x, lift.stand[1] - pos.z) < 3.5
    if (playing) {
      if (tapped && inLift) callLift((rig.s.floor + 1) % lift.ys.length, lift.id)
      else if (LIFT_TEST && LIFT_TEST.length > 1 && inLift && rig.s.phase === 'open' && rig.s.floor !== LIFT_TEST[1]) callLift(LIFT_TEST[1], lift.id)
      else if (tapped && atLift && !onEscalator) callLift(here, lift.id)
      // semua kabin maju tiap frame; hanya lift terdekat yang bisa berisi atau terhalang pemain
      for (const l of LIFTS) { const r = liftRigs[l.id], mine = l === lift; r.s = liftStep(r.s, dt, { inside: mine && inLift, blocking: mine && inDoorway(pos.x, pos.z, l) && Math.abs(pos.y - l.ys[r.s.floor]) < 1.2 }, liftTravel(l, r.s.floor, r.s.target)) }
    }
    const carried = inLift && rig.s.phase === 'moving'
    if (playing) ride.current = carried ? lift.id : null
    // bingkai pertama setelah tiba ikut diangkat, supaya kaki tepat di lantai tujuan sebelum pijakan poros muncul lagi
    if (playing && (carried || (riding && inLift))) {
      b.setTranslation({ x: pos.x, y: liftY(rig.s, lift.ys) + 0.05, z: pos.z }, true)
      b.setLinvel({ x: 0, y: 0, z: 0 }, true)
    }
    return { lift, rig, inLift, atLift, carried, spot: inLift ? 'liftIn' : atLift ? 'lift' : null, view: `${rig.s.phase}|${rig.s.floor}|${liftIndicator(rig.s, lift.ys)}|${lift.id}|${here}` }
  }
}
