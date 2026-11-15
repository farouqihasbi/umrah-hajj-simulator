'use client'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { AP, AP_GUIDE, AP_LANE_X } from '../../config/airport'
import { AIRPORTS, type ArrivalCity } from '../../data/arrival'
import { BAG_COLORS } from '../../logic/arrival'
import { useGame } from '../../state/store'
import { Character } from '../Character'
import { GUIDE_LOOK } from '../people/look'
import { Block, Inst, Palms, Plaque, Sign, type InstItem } from '../madinah/parts'
import { PolyWalkers } from '../madinah/Quba'

const { hx: HX, h: H } = AP
const SOUTH = Math.PI // papan yang dibaca penumpang yang berjalan ke selatan

/** dinding dengan tabrakan; `glass` untuk fasad kaca */
function Wall({ x, z, w, d, glass = false }: { x: number; z: number; w: number; d: number; glass?: boolean }) {
  return (
    <group position={[x, H / 2, z]}>
      <CuboidCollider args={[w / 2, H / 2, d / 2]} />
      <mesh receiveShadow><boxGeometry args={[w, H, d]} />
        {glass ? <meshStandardMaterial color="#9cc4e0" transparent opacity={0.3} metalness={0.3} roughness={0.1} /> : <meshStandardMaterial color="#ece7dc" roughness={0.85} />}
      </mesh>
    </group>
  )
}

/** koper yang berputar di sabuk bagasi */
function BeltBags({ count = 10 }: { count?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const m4 = useMemo(() => new THREE.Matrix4(), [])
  const { x: cx, z: cz, w, d } = AP.belt
  const a = w / 2 - 1, b = d / 2 - 1, per = 4 * (a + b)
  useLayoutEffect(() => {
    const c = new THREE.Color()
    for (let i = 0; i < count; i++) ref.current?.setColorAt(i, c.set(BAG_COLORS[i % BAG_COLORS.length]))
    if (ref.current?.instanceColor) ref.current.instanceColor.needsUpdate = true
  }, [count])
  useFrame((st) => {
    const m = ref.current
    if (!m) return
    for (let i = 0; i < count; i++) {
      // keliling persegi panjang, searah jarum jam
      let t = (st.clock.elapsedTime * 0.9 + (i * per) / count) % per, x: number, z: number
      if (t < 2 * a) { x = -a + t; z = -b } else if ((t -= 2 * a) < 2 * b) { x = a; z = -b + t } else if ((t -= 2 * b) < 2 * a) { x = a - t; z = b } else { x = -a; z = b - (t - 2 * a) }
      m4.makeTranslation(cx + x, 0.95, cz + z)
      m.setMatrixAt(i, m4)
    }
    m.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}><boxGeometry args={[0.75, 0.5, 0.5]} /><meshStandardMaterial roughness={0.7} /></instancedMesh>
}

/** bus rombongan yang menunggu di depan terminal */
function ParkedBus({ x, z, sign }: { x: number; z: number; sign: [string, string] | null }) {
  const { w, d } = AP.bus
  return (
    <group position={[x, 0, z]}>
      <CuboidCollider args={[w / 2, 1.8, d / 2]} position={[0, 1.8, 0]} />
      <mesh position={[0, 1.95, 0]} castShadow><boxGeometry args={[w, 3.1, d]} /><meshStandardMaterial color="#f4f1e8" roughness={0.5} /></mesh>
      <mesh position={[0, 2.5, 0]}><boxGeometry args={[w - 0.6, 1, d + 0.04]} /><meshStandardMaterial color="#22303c" metalness={0.5} roughness={0.2} /></mesh>
      <mesh position={[0, 1.2, 0]}><boxGeometry args={[w + 0.02, 0.3, d + 0.05]} /><meshStandardMaterial color="#2f6b46" /></mesh>
      {[-w / 2 + 2, w / 2 - 2].flatMap((wx) => [-d / 2, d / 2].map((wz) => (
        <mesh key={`${wx}${wz}`} position={[wx, 0.5, wz]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.5, 0.5, 0.3, 14]} /><meshStandardMaterial color="#1c1b19" /></mesh>
      )))}
      {sign && <Plaque lines={sign} position={[0, 3.9, -d / 2 - 0.05]} ry={SOUTH} width={6} />}
    </group>
  )
}

/** Aula kedatangan bandara: lorong pesawat → imigrasi → bagasi → bea cukai → aula jemput → bus. */
export function Airport({ city, crowd }: { city: ArrivalCity; crowd: number }) {
  const stamped = useGame((s) => s.stamped)
  const luggage = useGame((s) => s.luggage)
  const still = useRef(0)
  const A = AIRPORTS[city]
  const gaps = AP.counters.slice(0, -1).map((c) => c + 3.5)
  const posts = useMemo<InstItem[]>(() => {
    const out: InstItem[] = []
    for (const c of AP.counters) for (const s of [-1.5, 1.5]) for (let z = -38; z <= -24; z += 2.8) out.push({ p: [c + s, 0.5, z] })
    return out
  }, [])
  const queue = useMemo(() => {
    const per = crowd > 100 ? 3 : 2, out: [number, number][] = []
    for (const g of gaps) if (g !== AP_LANE_X) for (let i = 0; i < per; i++) out.push([g, -22.4 - i * 1.5])
    return out
  }, [crowd]) // eslint-disable-line react-hooks/exhaustive-deps
  const benches = useMemo<InstItem[]>(() => [-18, -14, 14, 18].flatMap((x) => [20, 25].map((z) => ({ p: [x, 0.25, z] as [number, number, number] }))), [])
  const columns = useMemo<InstItem[]>(() => [-24, -12, 12, 24].map((x) => ({ p: [x, 3.1, 36.4] })), [])
  const hall = useMemo<[number, number][]>(() => [[-22, 22], [22, 22]], [])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[45, 0.5, 62]} position={[0, -0.5, -8]} />
        {/* lorong dari pintu pesawat */}
        <Wall x={-AP.gateHx - 0.25} z={-51} w={0.5} d={18} />
        <Wall x={AP.gateHx + 0.25} z={-51} w={0.5} d={18} />
        <Wall x={0} z={AP.zGate - 0.25} w={13} d={0.5} />
        <Wall x={-18.25} z={AP.zHall - 0.25} w={23.5} d={0.5} />
        <Wall x={18.25} z={AP.zHall - 0.25} w={23.5} d={0.5} />
        {/* dinding samping aula */}
        <Wall x={-HX - 0.25} z={-6} w={0.5} d={72.5} />
        <Wall x={HX + 0.25} z={-6} w={0.5} d={72.5} />
        {/* loket imigrasi dan palang kaca di antara loket */}
        {AP.counters.map((c) => <Block key={c} x={c} z={AP.zCounter} w={3} d={2} h={1.15} color="#3f5a72" shadow={false} />)}
        {gaps.filter((g) => g !== AP_LANE_X).map((g) => <Block key={g} x={g} z={AP.zCounter} w={4} d={0.15} h={1.1} color="#9cc4e0" shadow={false} />)}
        <Block x={-26.25} z={AP.zCounter} w={7.5} d={0.3} h={1.1} color="#c9ccd1" shadow={false} />
        <Block x={26.25} z={AP.zCounter} w={7.5} d={0.3} h={1.1} color="#c9ccd1" shadow={false} />
        {/* sabuk bagasi */}
        <Block x={AP.belt.x} z={AP.belt.z} w={AP.belt.w} d={AP.belt.d} h={0.7} color="#55585e" shadow={false} />
        {/* bea cukai */}
        <Wall x={-17} z={AP.zCustoms} w={26} d={0.4} />
        <Wall x={17} z={AP.zCustoms} w={26} d={0.4} />
        <Block x={8} z={17.5} w={3.4} d={1.2} h={1} color="#6b4a2a" shadow={false} />
        {/* aula jemput: gerai dan fasad kaca */}
        <Block x={-27.5} z={20} w={5} d={5} h={2.6} color="#2f6b46" shadow={false} />
        <Block x={27.5} z={20} w={5} d={5} h={2.6} color="#8a6a48" shadow={false} />
        <Wall x={-17.5} z={AP.zFront} w={25} d={0.4} glass />
        <Wall x={17.5} z={AP.zFront} w={25} d={0.4} glass />
        {/* batas area luar */}
        <CuboidCollider args={[0.5, H / 2, 8.5]} position={[-HX - 0.5, H / 2, 38]} />
        <CuboidCollider args={[0.5, H / 2, 8.5]} position={[HX + 0.5, H / 2, 38]} />
        <CuboidCollider args={[HX + 1, H / 2, 0.5]} position={[0, H / 2, AP.zEnd + 0.5]} />
        <ParkedBus x={AP.bus.x} z={AP.bus.z} sign={A.destSign} />
        <ParkedBus x={-13} z={AP.bus.z} sign={null} />
      </RigidBody>
      {/* palang lajur pemain: terbuka setelah paspor diperiksa */}
      {!stamped && (
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[2, 2, 0.1]} position={[AP_LANE_X, 2, AP.zCounter]} />
          <mesh position={[AP_LANE_X, 0.9, AP.zCounter]}><boxGeometry args={[4, 0.12, 0.12]} /><meshStandardMaterial color="#b3261e" emissive="#b3261e" emissiveIntensity={0.5} /></mesh>
        </RigidBody>
      )}
      {/* jalur bea cukai: terbuka setelah koper diambil */}
      {!luggage && (
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[AP.customsHx, 2, 0.1]} position={[0, 2, AP.zCustoms]} />
          <mesh position={[0, 0.9, AP.zCustoms]}><boxGeometry args={[AP.customsHx * 2, 0.12, 0.12]} /><meshStandardMaterial color="#b3261e" emissive="#b3261e" emissiveIntensity={0.5} /></mesh>
        </RigidBody>
      )}

      {/* lantai, trotoar, jalur bus, langit-langit, kanopi */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -8]} receiveShadow><planeGeometry args={[90, 124]} /><meshStandardMaterial color="#bdb8ab" roughness={0.45} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 41.5]} receiveShadow><planeGeometry args={[90, 23]} /><meshStandardMaterial color="#4a4d52" roughness={0.9} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 33.4]} receiveShadow><planeGeometry args={[90, 6.4]} /><meshStandardMaterial color="#b9b3a6" roughness={0.8} /></mesh>
      <mesh position={[0, H, -15]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[HX * 2, 90]} /><meshStandardMaterial color="#f6f4ee" emissive="#fff6e0" emissiveIntensity={0.3} /></mesh>
      <mesh position={[0, 6.3, 33.5]} castShadow><boxGeometry args={[HX * 2, 0.3, 7]} /><meshStandardMaterial color="#e6e2d8" /></mesh>
      <Inst items={columns}><cylinderGeometry args={[0.3, 0.3, 6.2, 12]} /><meshStandardMaterial color="#c9ccd1" metalness={0.4} roughness={0.4} /></Inst>
      <Inst items={posts} shadow={false}><cylinderGeometry args={[0.05, 0.08, 1, 8]} /><meshStandardMaterial color="#D4A646" metalness={0.5} roughness={0.4} /></Inst>
      <Inst items={benches} shadow={false}><boxGeometry args={[3, 0.5, 0.7]} /><meshStandardMaterial color="#3f5a72" roughness={0.7} /></Inst>
      <mesh position={[AP.belt.x, 0.95, AP.belt.z]}><boxGeometry args={[AP.belt.w - 4, 0.9, AP.belt.d - 4]} /><meshStandardMaterial color="#c9ccd1" metalness={0.3} roughness={0.4} /></mesh>
      <BeltBags />
      <Palms list={[[-36, 44], [36, 44], [-36, 34], [36, 34]]} />

      {/* papan petunjuk dwibahasa */}
      <Plaque lines={['Kedatangan', 'القادمون']} position={[0, 5.6, AP.zHall + 1]} ry={SOUTH} width={8} />
      <Plaque lines={['Imigrasi', 'الجوازات']} position={[0, 5.8, -24]} ry={SOUTH} width={9} />
      <Plaque lines={[`Loket ${AP.counters.indexOf(0) + 1}`]} position={[0, 2.6, AP.zCounter]} ry={SOUTH} width={2.6} />
      <Plaque lines={['Pengambilan bagasi', 'استلام الأمتعة']} position={[0, 5.8, -9]} ry={SOUTH} width={11} />
      <Plaque lines={['Bea cukai', 'الجمارك']} position={[0, 5.8, AP.zCustoms - 0.4]} ry={SOUTH} width={8} />
      <Plaque lines={['Pintu keluar · Bus', 'خروج']} position={[0, 5.8, AP.zFront - 0.4]} ry={SOUTH} width={9} />
      <Plaque lines={A.sign} position={[0, 7.2, AP.zFront + 0.4]} width={18} />
      <Plaque lines={['Kartu SIM']} position={[-24.9, 3.3, 20]} ry={Math.PI / 2} width={4} />
      <Plaque lines={['Penukaran uang']} position={[24.9, 3.3, 20]} ry={-Math.PI / 2} width={4.6} />
      <Sign lines={['ROMBONGAN UMRAH', 'titik kumpul']} position={[AP_GUIDE[0] - 1.5, 3.3, AP_GUIDE[1] + 1.2]} width={4.4} />

      {/* petugas imigrasi, bea cukai, pembimbing, penumpang */}
      {AP.counters.map((c) => <group key={c} position={[c, 0, AP.zCounter]} rotation={[0, SOUTH, 0]}><Character speed={still} outfit="staff" /></group>)}
      <group position={[8, 0, 18.6]} rotation={[0, SOUTH, 0]}><Character speed={still} outfit="staff" /></group>
      <group position={[AP_GUIDE[0] - 1.5, 0, AP_GUIDE[1] + 1.2]} rotation={[0, SOUTH, 0]}><Character speed={still} outfit="staff" look={GUIDE_LOOK} hero pose="RaiseFlag" /></group>
      {queue.map(([x, z], i) => <group key={i} position={[x, 0, z]}><Character speed={still} outfit={i % 3 ? 'thobe' : 'ihram'} /></group>)}
      {[[-9, -6.2], [6, -6.2], [-14.2, 1], [14.2, 3], [-5, 8.2]].map(([x, z], i) => <group key={i} position={[x, 0, z]} rotation={[0, Math.atan2(-x, 1 - z), 0]}><Character speed={still} outfit="thobe" /></group>)}
      <PolyWalkers poly={hall} count={Math.max(4, Math.round(crowd * 0.05))} />

      {[-52, -30, -4, 22].map((z) => <pointLight key={z} position={[0, 7, z]} intensity={70} distance={70} decay={1.4} color="#fff4dc" />)}
    </>
  )
}
