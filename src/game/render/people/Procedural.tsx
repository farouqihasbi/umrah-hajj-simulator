'use client'
import { useMemo, useRef, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { makeLook, type Look } from './look'
import { foldTexture, towelTexture } from '../textures'

const RAKAAT = 4.5 // detik per rakaat dalam simulasi
let nextSeed = 1
const FRONT = 1.6 // lebar bukaan wajah pada hijab (radian)

/**
 * Karakter manusia prosedural yang modular (lihat people/look.ts): kepala dengan wajah, rambut, janggut atau hijab;
 * badan, lengan bersiku, kaki berlutut, sandal; busana ihram dua lembar, gamis, koko, abaya, atau seragam petugas.
 * Pria tanpa penutup kepala, wanita selalu berhijab. `pray` (detik, <0 = tidak shalat) memutar ilustrasi gerakan shalat;
 * nilai > 3,7 dalam satu rakaat = duduk. Ini masih aset prosedural, bukan model GLB hasil pemindaian; lihat docs/ASSETS.md.
 */
export function ProceduralCharacter({ speed, outfit = 'ihram', pray, bag = false, luggage = false, look, hero = false }: {
  speed: MutableRefObject<number>; outfit?: 'ihram' | 'thobe' | 'staff'; pray?: MutableRefObject<number>; bag?: boolean; luggage?: boolean
  /** tampilan tetap (pemain, pembimbing); bila kosong dipilih acak sesuai `outfit` */
  look?: Look; hero?: boolean
}) {
  const seed = useMemo(() => nextSeed++, [])
  const L = useMemo(() => look ?? makeLook(seed * 37 + 11, outfit === 'staff' ? 'staff' : outfit === 'ihram' ? 'haram' : 'city', outfit === 'ihram' ? undefined : undefined), [look, seed, outfit])
  const legL = useRef<THREE.Group>(null), legR = useRef<THREE.Group>(null), shinL = useRef<THREE.Group>(null), shinR = useRef<THREE.Group>(null)
  const armL = useRef<THREE.Group>(null), armR = useRef<THREE.Group>(null), foreL = useRef<THREE.Group>(null), foreR = useRef<THREE.Group>(null)
  const root = useRef<THREE.Group>(null), upper = useRef<THREE.Group>(null), head = useRef<THREE.Group>(null), skirt = useRef<THREE.Mesh>(null)
  const phase = useRef(seed * 1.7), clock = useRef(seed * 3.1)

  useFrame((_, dt) => {
    const k = Math.min(1, dt * 8), t = (clock.current += dt)
    const p = pray && pray.current >= 0 ? pray.current % RAKAAT : -1
    // sasaran pose: condong badan, turun badan, lipat paha, tekuk lutut
    let bend = 0, drop = 0, fold = 0, knee = 0
    if (p >= 0) {
      if (p > 1.2 && p <= 2.2) bend = 1.4 // rukuk
      else if (p > 2.7 && p <= 3.7) { bend = 1.85; drop = 0.52; fold = 1.5; knee = 1.4 } // sujud
      else if (p > 3.7) { drop = 0.45; fold = 1.5; knee = 1.5 } // duduk
    }
    const v = p >= 0 ? 0 : speed.current, walk = Math.min(1, v / 3)
    phase.current += dt * (2 + v * 2.2)
    const amp = walk * 0.6, s = Math.sin(phase.current), idle = p < 0 && v < 0.2
    const to = (o: THREE.Object3D | null, x: number) => { if (o) o.rotation.x += (x - o.rotation.x) * k }
    to(legL.current, -fold + s * amp); to(legR.current, -fold - s * amp)
    to(shinL.current, knee + Math.max(0, Math.sin(phase.current + 1.2)) * amp * 1.2)
    to(shinR.current, knee + Math.max(0, Math.sin(phase.current + 1.2 + Math.PI)) * amp * 1.2)
    to(armL.current, -s * amp * 0.7 - (fold ? 0.5 : 0)); to(armR.current, s * amp * 0.7 - (fold ? 0.5 : 0))
    to(foreL.current, -0.18 - walk * 0.35 - (fold ? 0.6 : 0)); to(foreR.current, -0.18 - walk * 0.35 - (fold ? 0.6 : 0))
    if (upper.current) {
      upper.current.rotation.x += (bend + walk * 0.05 - upper.current.rotation.x) * k
      upper.current.rotation.y = s * amp * 0.12
      upper.current.scale.y = 1 + Math.sin(t * 1.6) * 0.006 // napas
    }
    if (head.current) {
      // saat diam sesekali menoleh; saat berjalan menghadap depan
      const turn = idle ? Math.sin(t * 0.37) * Math.max(0, Math.sin(t * 0.11)) * 0.5 : 0
      head.current.rotation.y += (turn - head.current.rotation.y) * Math.min(1, dt * 3)
      head.current.rotation.x = idle ? Math.sin(t * 0.23) * 0.04 : 0
    }
    if (root.current) {
      root.current.position.y += (-drop + Math.abs(Math.cos(phase.current)) * 0.035 * walk - root.current.position.y) * k
      root.current.rotation.z = idle ? Math.sin(t * 0.5) * 0.012 : s * amp * 0.03
    }
    if (skirt.current) { skirt.current.rotation.x = s * amp * 0.06; skirt.current.scale.z = 1 + Math.abs(s) * amp * 0.14 }
  })

  const o = L.outfit, robe = o === 'gamis' || o === 'abaya', ihram = o === 'ihram', pants = o === 'koko' || o === 'staff'
  const towel = useMemo(() => (ihram ? towelTexture() : foldTexture()), [ihram])
  const cloth = <meshStandardMaterial color={L.cloth} map={towel} bumpMap={towel} bumpScale={ihram ? 0.6 : 0.25} roughness={ihram ? 1 : 0.85} />
  const skin = <meshStandardMaterial color={L.skin} roughness={0.75} />
  const hairM = <meshStandardMaterial color={L.hair} roughness={0.9} />
  const hij = <meshStandardMaterial color={L.hijab} roughness={0.9} side={THREE.DoubleSide} />
  const legM = pants ? <meshStandardMaterial color={L.cloth2} roughness={0.9} /> : robe && L.female ? cloth : skin
  // tepi bawah kain: izar sampai betis, gamis sampai mata kaki, abaya hampir menyentuh lantai, koko sampai paha
  const hem = ihram ? 0.3 : o === 'gamis' ? 0.13 : o === 'abaya' ? 0.05 : 0.62, hemR = ihram ? 0.21 : o === 'gamis' ? 0.24 : o === 'abaya' ? 0.29 : 0.2
  const sleeveLow = ihram ? skin : cloth
  const sx = 0.94 + (L.w - 1) * 0.55
  const leg = (ref: React.RefObject<THREE.Group>, shin: React.RefObject<THREE.Group>, x: number) => (
    <group ref={ref} position={[x, 0.9, 0]}>
      <mesh position={[0, -0.22, 0]} castShadow><capsuleGeometry args={[0.066, 0.32, 4, 8]} />{legM}</mesh>
      <group ref={shin} position={[0, -0.45, 0]}>
        <mesh position={[0, -0.2, 0]} castShadow><capsuleGeometry args={[0.05, 0.3, 4, 8]} />{legM}</mesh>
        <mesh position={[0, -0.415, 0.045]}><boxGeometry args={[0.085, 0.05, 0.22]} />{skin}</mesh>
        {/* sandal */}
        <mesh position={[0, -0.445, 0.05]}><boxGeometry args={[0.1, 0.022, 0.26]} /><meshStandardMaterial color="#3a2a1e" roughness={0.9} /></mesh>
        {hero && <mesh position={[0, -0.4, 0.09]}><boxGeometry args={[0.1, 0.03, 0.03]} /><meshStandardMaterial color="#3a2a1e" /></mesh>}
      </group>
    </group>
  )
  const arm = (ref: React.RefObject<THREE.Group>, fore: React.RefObject<THREE.Group>, side: number) => (
    <group ref={ref} position={[side * 0.215, 1.43, 0]} rotation={[0, 0, side * 0.07]}>
      <mesh position={[0, -0.14, 0]} castShadow><capsuleGeometry args={[ihram || robe ? 0.052 : 0.046, 0.22, 4, 8]} />{cloth}</mesh>
      <group ref={fore} position={[0, -0.29, 0]}>
        <mesh position={[0, -0.12, 0]} castShadow><capsuleGeometry args={[0.038, 0.2, 4, 8]} />{sleeveLow}</mesh>
        <mesh position={[0, -0.27, 0]}><sphereGeometry args={[0.042, 8, 6]} />{skin}</mesh>
        {side > 0 && bag && <mesh position={[0, -0.47, 0.02]} castShadow><boxGeometry args={[0.1, 0.34, 0.3]} /><meshStandardMaterial color="#D4A646" roughness={0.8} /></mesh>}
        {side < 0 && hero && <mesh position={[0, -0.21, 0]}><cylinderGeometry args={[0.041, 0.041, 0.02, 10]} /><meshStandardMaterial color="#2f6b46" /></mesh>}
      </group>
    </group>
  )
  return (
    <group scale={[sx * L.h, L.h, sx * L.h]}>
      <group ref={root}>
        {luggage && (
          <group position={[0.42, 0, -0.18]}>
            <mesh position={[0, 0.4, 0]} castShadow><boxGeometry args={[0.3, 0.62, 0.44]} /><meshStandardMaterial color="#3f5a72" roughness={0.7} /></mesh>
            <mesh position={[0, 0.9, -0.16]}><boxGeometry args={[0.2, 0.4, 0.03]} /><meshStandardMaterial color="#8a8f96" metalness={0.5} roughness={0.4} /></mesh>
          </group>
        )}
        {leg(legL, shinL, -0.09)}
        {leg(legR, shinR, 0.09)}
        {/* kain bawah: izar, gamis, abaya, atau bagian bawah baju koko */}
        {o !== 'staff' && (
          <mesh ref={skirt} position={[0, (1.04 + hem) / 2, 0]} scale={[1, 1, 0.82]} castShadow>
            <cylinderGeometry args={[0.172, hemR, 1.04 - hem, 16, 1, true]} />{cloth}
          </mesh>
        )}
        <group ref={upper} position={[0, 0.98, 0]}>
          <group position={[0, -0.98, 0]}>
            <mesh position={[0, 1.22, 0]} scale={[1, 1, 0.74]} castShadow><capsuleGeometry args={[0.165, 0.3, 6, 14]} />{cloth}</mesh>
            {[-1, 1].map((s) => <mesh key={s} position={[s * 0.185, 1.43, 0]} castShadow><sphereGeometry args={[0.078, 10, 8]} />{cloth}</mesh>)}
            {ihram && (
              <>
                {/* rida': lembar atas disampirkan ke bahu kiri, ujungnya menjuntai di punggung */}
                <mesh position={[0.01, 1.25, 0.112]} rotation={[0.1, 0, 0.62]} castShadow><capsuleGeometry args={[0.036, 0.5, 4, 8]} />{cloth}</mesh>
                <mesh position={[-0.16, 1.24, -0.135]} rotation={[0.08, 0, 0]} castShadow><boxGeometry args={[0.17, 0.44, 0.04]} />{cloth}</mesh>
                {/* gulungan izar di pinggang */}
                <mesh position={[0, 1.04, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.8, 1]}><torusGeometry args={[0.165, 0.03, 6, 18]} />{cloth}</mesh>
              </>
            )}
            {o === 'staff' && <mesh position={[0, 0.98, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.76, 1]}><torusGeometry args={[0.158, 0.022, 6, 18]} /><meshStandardMaterial color="#1c1b19" /></mesh>}
            {arm(armL, foreL, -1)}
            {arm(armR, foreR, 1)}
            {/* tas selempang kecil dan kartu identitas rombongan */}
            {L.sling && (
              <>
                {/* saat berihram tas dipakai di pinggang, tanpa tali menyilang di atas kain */}
                {!ihram && <mesh position={[0, 1.24, 0.128]} rotation={[0, 0, -0.62]}><boxGeometry args={[0.028, 0.6, 0.012]} /><meshStandardMaterial color="#2b2a28" /></mesh>}
                <mesh position={[0.2, 0.99, 0.06]} castShadow><boxGeometry args={[0.16, 0.13, 0.07]} /><meshStandardMaterial color="#3a342c" roughness={0.8} /></mesh>
              </>
            )}
            {L.idCard && !L.female && <mesh position={[-0.02, 1.2, 0.132]}><boxGeometry args={[0.062, 0.085, 0.008]} /><meshStandardMaterial color="#f4f6f8" /></mesh>}
            {L.idCard && L.female && <mesh position={[-0.02, 1.13, 0.19]}><boxGeometry args={[0.062, 0.085, 0.008]} /><meshStandardMaterial color="#f4f6f8" /></mesh>}
            {/* hijab: kain menjuntai menutup bahu dan dada */}
            {L.female && <mesh position={[0, 1.38, 0]} scale={[1, 1, 0.84]} castShadow><cylinderGeometry args={[0.105, 0.262, 0.4, 16, 1, true]} />{hij}</mesh>}
            <mesh position={[0, 1.535, 0]}><cylinderGeometry args={[0.048, 0.055, 0.1, 10]} />{skin}</mesh>
            <group ref={head} position={[0, 1.6, 0]}>
              <mesh position={[0, 0.06, 0]} scale={[0.92, 1.12, 1]} castShadow><sphereGeometry args={[0.1, 18, 14]} />{skin}</mesh>
              {/* wajah: mata, alis, hidung, mulut */}
              {[-1, 1].map((s) => (
                <group key={s}>
                  <mesh position={[s * 0.034, 0.075, 0.09]}><sphereGeometry args={[0.011, 8, 6]} /><meshStandardMaterial color="#1c1410" roughness={0.4} /></mesh>
                  <mesh position={[s * 0.034, 0.097, 0.091]} rotation={[0, 0, -s * 0.12]}><boxGeometry args={[0.032, 0.006, 0.008]} />{hairM}</mesh>
                  {!L.female && <mesh position={[s * 0.092, 0.06, 0]}><sphereGeometry args={[0.019, 8, 6]} />{skin}</mesh>}
                </group>
              ))}
              <mesh position={[0, 0.05, 0.1]} rotation={[-0.25, 0, 0]}><boxGeometry args={[0.02, 0.04, 0.022]} />{skin}</mesh>
              <mesh position={[0, 0.013, 0.093]}><boxGeometry args={[0.036, 0.007, 0.006]} /><meshStandardMaterial color="#8a4a40" roughness={0.7} /></mesh>
              {L.female ? (
                <>
                  {/* hijab menutup rambut, dahi atas dan dagu; wajah tetap terlihat */}
                  <mesh position={[0, 0.062, -0.004]} scale={[0.98, 1.1, 1.03]} castShadow><sphereGeometry args={[0.116, 18, 12, Math.PI / 2 + FRONT / 2, Math.PI * 2 - FRONT, 0, Math.PI * 0.82]} />{hij}</mesh>
                  <mesh position={[0, 0.062, -0.004]} scale={[0.98, 1.1, 1.03]}><sphereGeometry args={[0.116, 10, 6, Math.PI / 2 - FRONT / 2, FRONT, 0, Math.PI * 0.34]} />{hij}</mesh>
                  <mesh position={[0, 0.062, -0.004]} scale={[0.98, 1.1, 1.03]}><sphereGeometry args={[0.116, 10, 4, Math.PI / 2 - FRONT / 2, FRONT, Math.PI * 0.66, Math.PI * 0.16]} />{hij}</mesh>
                </>
              ) : (
                <>
                  {/* rambut pendek rapi, tanpa penutup kepala; lansia lebih tipis */}
                  <mesh position={[0, 0.07, -0.008]} rotation={[-0.32, 0, 0]} scale={[0.95, 1.1, 1.04]} castShadow><sphereGeometry args={[0.104, 16, 10, 0, Math.PI * 2, 0, Math.PI * (L.age === 2 ? 0.42 : 0.5)]} />{hairM}</mesh>
                  {L.beard > 0 && (
                    <mesh position={[0, 0.05, 0.012]} scale={[0.9, 1.05, 0.86]}>
                      <sphereGeometry args={[L.beard === 2 ? 0.105 : 0.099, 12, 6, 0.25, Math.PI - 0.5, Math.PI * (L.beard === 2 ? 0.56 : 0.64), Math.PI * (L.beard === 2 ? 0.3 : 0.2)]} />{hairM}
                    </mesh>
                  )}
                </>
              )}
            </group>
          </group>
        </group>
      </group>
    </group>
  )
}
