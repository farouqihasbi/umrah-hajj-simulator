'use client'
import { assetUrl } from '../../config/build'
import { Suspense, useMemo, useRef, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { Clone, Detailed, useGLTF } from '@react-three/drei'
import type * as THREE from 'three'
import { underRoof } from '../../config/haram'
import { WHEEL_TRIP, tripPose, type TripPose } from '../../data/haramUpper'
import { INTERIOR } from '../../data/interior'
import { wheelPose, type WheelLane } from '../../data/saiCrowd'
import { playerPos } from '../../input/input'
import { callLift, inCabin, inDoorway, liftRig } from '../../logic/haramLift'
import { Character, SIT_VALUE } from '../Character'
import { CHAIR_GRIP } from './grasp'
import { IHRAM, makeLook, type Look } from './look'

const URL = assetUrl('/assets/characters/kursi_roda.glb')
/** jarak kamera pergantian tingkat detail kursi roda */
const CHAIR_LOD = [0, 10, 28]
/** kursi roda kosong (tools/blender/build_tahap4.py), tiga tingkat detail */
export function ChairModel() {
  const { nodes, materials } = useGLTF(URL)
  useMemo(() => { for (const m of Object.values(materials)) m.userData.noBrick = true }, [materials])
  return <Detailed distances={CHAIR_LOD}>{[0, 1, 2].map((l) => <Clone key={l} object={nodes[`kursi_roda_lod${l}`]} castShadow={l < 2} />)}</Detailed>
}
useGLTF.preload(URL)
const RIDER = makeLook(907, 'haram', { female: false, outfit: 'ihram', cloth: IHRAM, age: 2, hair: '#6b6b6b', sling: false }), PUSHER = makeLook(911, 'haram', { female: false, outfit: 'ihram', cloth: IHRAM, age: 1, sling: false })

/**
 * Kursi roda dengan jamaah yang duduk dan pendorong di belakangnya; `walk` = kecepatan langkah pendorong.
 * `rider` dan `pusher` memberi tampilan tetap (NPC beridentitas); tanpa keduanya: lansia berihram didorong jamaah dewasa. `alone` = tanpa pendorong.
 */
export function Chair({ walk, rider = RIDER, pusher = PUSHER, alone = false }: { walk: MutableRefObject<number>; rider?: Look; pusher?: Look; alone?: boolean }) {
  const sit = useRef(SIT_VALUE), still = useRef(0)
  // tinggi dan lebar pendorong tetap (1,68 m), supaya kedua tangannya tepat di gagang (klip `Push*`)
  const fit = useMemo(() => ({ ...pusher, h: 1, w: 1 }), [pusher])
  return (
    <>
      <Suspense fallback={null}><ChairModel /></Suspense>
      <group position={[0, 0.06, 0.03]}><Character speed={still} outfit="ihram" look={rider} pray={sit} /></group>
      {!alone && <group position={[0, 0, -CHAIR_GRIP.behind]}><Character speed={walk} outfit="ihram" look={fit} push /></group>}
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
