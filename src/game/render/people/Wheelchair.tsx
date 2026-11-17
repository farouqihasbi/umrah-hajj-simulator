'use client'
import { useRef, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { underRoof } from '../../config/haram'
import { WHEEL_TRIP, tripPose, type TripPose } from '../../data/haramUpper'
import { INTERIOR } from '../../data/interior'
import { wheelPose, type WheelLane } from '../../data/saiCrowd'
import { playerPos } from '../../input/input'
import { callLift, inCabin, inDoorway, liftRig } from '../../logic/haramLift'
import { Character, SIT_VALUE } from '../Character'
import type { Look } from './look'

/**
 * Kursi roda dengan jamaah yang duduk dan pendorong di belakangnya; `walk` = kecepatan langkah pendorong.
 * `rider` dan `pusher` memberi tampilan tetap (NPC beridentitas); tanpa keduanya tampilannya acak. `alone` = tanpa pendorong.
 */
export function Chair({ walk, rider, pusher, alone = false }: { walk: MutableRefObject<number>; rider?: Look; pusher?: Look; alone?: boolean }) {
  const sit = useRef(SIT_VALUE), still = useRef(0)
  const metal = <meshStandardMaterial color="#8a8f96" metalness={0.6} roughness={0.35} />
  return (
    <>
      <mesh position={[0, 0.47, 0.05]}><boxGeometry args={[0.46, 0.05, 0.44]} /><meshStandardMaterial color="#22303c" roughness={0.8} /></mesh>
      <mesh position={[0, 0.78, -0.18]}><boxGeometry args={[0.46, 0.6, 0.04]} /><meshStandardMaterial color="#22303c" roughness={0.8} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.27, 0.3, -0.06]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.28, 0.02, 6, 20]} />{metal}</mesh>
          <mesh position={[s * 0.22, 0.09, 0.36]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.07, 0.02, 6, 12]} />{metal}</mesh>
          <mesh position={[s * 0.24, 1.02, -0.26]} rotation={[0.3, 0, 0]}><cylinderGeometry args={[0.012, 0.012, 0.3, 6]} />{metal}</mesh>
        </group>
      ))}
      <mesh position={[0, 0.16, 0.42]}><boxGeometry args={[0.4, 0.02, 0.14]} />{metal}</mesh>
      <group position={[0, 0.06, -0.02]}><Character speed={still} outfit="ihram" look={rider} pray={sit} /></group>
      {/* pendorong */}
      {!alone && <group position={[0, 0, -0.75]}><Character speed={walk} outfit="ihram" look={pusher} /></group>}
    </>
  )
}

/**
 * Jamaah berkursi roda dengan pendorongnya, bolak-balik di satu lajur lurus pada x tetap (data/saiCrowd.ts: `wheelPose`, fungsi murni dari waktu).
 * Menggambarkan kebutuhan aksesibilitas; tanpa tabrakan, jadi ditempatkan di jalur khusus kursi roda.
 */
export function WheelchairPilgrim({ lane }: { lane: WheelLane }) {
  const grp = useRef<THREE.Group>(null)
  const walk = useRef(lane.v)
  useFrame((state) => {
    const p = wheelPose(lane, state.clock.elapsedTime)
    if (grp.current) { grp.current.position.set(p.x, 0, p.z); grp.current.rotation.y = p.dir > 0 ? 0 : Math.PI }
  })
  return <group ref={grp}><Chair walk={walk} /></group>
}

/**
 * Jamaah berkursi roda di Masjidil Haram yang naik-turun lewat LIFT (data/haramUpper.ts: WHEEL_TRIP, fungsi murni dari waktu).
 * Simulasi sederhana: menunggu di depan pintu, tidak digambar selama di dalam lift, lalu muncul di lantai tujuan. Kabin lift yang
 * sebenarnya ikut dipanggil dan diberangkatkan bila pemain sedang tidak berada di kabin atau di ambang pintunya.
 */
export function HaramWheelchair() {
  const grp = useRef<THREE.Group>(null)
  const walk = useRef(0), st = useRef({ leg: null as unknown, pose: { x: 0, y: 0, z: 0, ry: 0, moving: false, hidden: false } as TripPose })
  useFrame((state) => {
    const g = grp.current
    if (!g) return
    const p = tripPose(WHEEL_TRIP, state.clock.elapsedTime, st.current.pose)
    if (p.leg !== st.current.leg) {
      st.current.leg = p.leg
      // lift tidak diganggu selama pemain di kabin, di ambang pintu, atau menunggu di dekat pintunya (6 m)
      const free = !inCabin(playerPos.x, playerPos.z) && !inDoorway(playerPos.x, playerPos.z) && Math.hypot(playerPos.x - INTERIOR.liftDoor[0], playerPos.z - INTERIOR.liftDoor[1]) > 6
      if (free && p.leg.kind === 'wait' && p.leg.lift !== undefined) callLift(p.leg.lift)
      else if (free && p.leg.kind === 'hidden' && p.leg.to !== undefined && liftRig.s.phase !== 'moving') callLift(p.leg.to)
    }
    // lantai atas disembunyikan selama pemain di lantai dasar di bawah atap; kursi roda di lantai atas ikut disembunyikan
    g.visible = !p.hidden && !(p.y > 9 && playerPos.y < 5 && underRoof(playerPos.x, playerPos.z))
    g.position.set(p.x, p.y, p.z); g.rotation.y = p.ry
    walk.current = p.moving ? 0.8 : 0
  })
  return <group ref={grp}><Chair walk={walk} /></group>
}
