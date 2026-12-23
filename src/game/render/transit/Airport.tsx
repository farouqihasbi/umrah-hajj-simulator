'use client'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { AP, AP_GUIDE, AP_LANE_X } from '../../config/airport'
import { AIRPORTS, type ArrivalCity } from '../../data/arrival'
import { BAG_COLORS } from '../../logic/arrival'
import { useGame } from '../../state/store'
import { Character } from '../Character'
import { GUIDE_LOOK } from '../people/look'
import { Block, Inst, Palms, Plaque, Sign, type InstItem } from '../madinah/parts'
import { PolyWalkers } from '../madinah/Quba'
import { InstLod, LAYANAN_URL, partsOf } from '../haram/InstLod'
import type { Mod } from '../haram/modules'
import { BusAt, PropInst, Solid } from './Props'
import { airportColumns, hajjMasts, hajjTents } from './layananModules'

const PALMS0: [number, number][] = [[-36, 47], [36, 47], [-36, 30], [36, 30]]

const { hx: HX, h: H } = AP
const SOUTH = Math.PI // papan yang dibaca penumpang yang berjalan ke selatan

/** dinding dengan tabrakan; `glass` hanya tabrakan (fasadnya modul fasad_kaca) */
function Wall({ x, z, w, d, h = 5, glass = false }: { x: number; z: number; w: number; d: number; h?: number; glass?: boolean }) {
  return (
    <group position={[x, h / 2, z]}>
      <CuboidCollider args={[w / 2, h / 2, d / 2]} />
      {!glass && <mesh receiveShadow><boxGeometry args={[w, h, d]} /><meshStandardMaterial color="#ece7dc" roughness={0.85} userData={{ noBrick: true }} /></mesh>}
    </group>
  )
}
/** papan petunjuk yang digantung dengan dua batang dari atap */
function Hung({ lines, z, width, y = 5.8 }: { lines: string[]; z: number; width: number; y?: number }) {
  return <>{[-1, 1].map((s) => <mesh key={s} position={[(s * width) / 2.6, (y + H + 1.5) / 2, z + 0.06]}><cylinderGeometry args={[0.03, 0.03, H + 1.5 - y, 5]} /><meshStandardMaterial color="#8a8f96" /></mesh>)}<Plaque lines={lines} position={[0, y, z]} ry={SOUTH} width={width} /></>
}

/** koper yang berputar di sabuk bagasi */
function BeltBags({ count = 10 }: { count?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const m4 = useMemo(() => new THREE.Matrix4(), []), { nodes } = useGLTF(LAYANAN_URL)
  // koper direbahkan supaya terletak di atas ban
  const [geo, mat] = useMemo(() => { const m = partsOf(nodes, 'prb_koper')[0], g = m.geometry.clone(); g.translate(0, -0.4, 0); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / 2); return [g, m.material as THREE.Material] }, [nodes])
  const { x: cx, z: cz, w, d } = AP.belt
  const a = w / 2 - 0.9, b = d / 2 - 0.9, per = 4 * (a + b)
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
      m4.makeTranslation(cx + x, 0.8, cz + z)
      m.setMatrixAt(i, m4)
    }
    m.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[geo, mat, count]} frustumCulled={false} />
}

/** bus rombongan yang menunggu di depan terminal */
function ParkedBus({ x, z, sign }: { x: number; z: number; sign: [string, string] | null }) {
  return <><BusAt x={x} z={z} solid />{sign && <Plaque lines={sign} position={[x + 1, 4.9, z - AP.bus.d / 2]} ry={SOUTH} width={6} />}</>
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
    for (const c of AP.counters) for (const s of [-1.5, 1.5]) for (let z = -38; z <= -24; z += 2.8) if (Math.hypot(Math.abs(c + s) - 15, z + 36) > 1.6) out.push({ p: [c + s, 0.5, z] })
    return out
  }, [])
  const queue = useMemo(() => {
    const per = crowd > 100 ? 3 : 2, out: [number, number][] = []
    for (const g of gaps) if (g !== AP_LANE_X) for (let i = 0; i < per; i++) out.push([g, -22.4 - i * 1.5])
    return out
  }, [crowd]) // eslint-disable-line react-hooks/exhaustive-deps
  const benches = useMemo<Mod[]>(() => [-18, -14, 14, 18].flatMap((x) => [20, 25].map((z) => ({ p: [x * 1.25, 0, z] as [number, number, number] }))), [])
  const m = useMemo(() => ({
    cols: airportColumns(city), tents: hajjTents(), belt: [{ p: [AP.belt.x, 0, AP.belt.z] }] as Mod[], booths: AP.counters.map((c): Mod => ({ p: [c, 0, AP.zCounter] })), shops: [{ p: [-27.4, 0, 20], ry: Math.PI / 2 }, { p: [27.4, 0, 20], ry: -Math.PI / 2 }] as Mod[],
    trolleys: Array.from({ length: 7 }, (_, i): Mod => ({ p: [-24 + i * 0.75, 0, 11.6], ry: Math.PI })),
    // depan: kaca penuh dengan bukaan pintu; samping: kaca di atas dinding 5 m
    glass: [...[-27.5, -22.5, -17.5, -12.5, -7.5, 7.5, 12.5, 17.5, 22.5, 27.5].map((x): Mod => ({ p: [x, 0, AP.zFront] })), ...[-2.5, 2.5].map((x): Mod => ({ p: [x, 5, AP.zFront], s: [1, 0.75, 1] })), ...[-1, 1].flatMap((s) => Array.from({ length: 14 }, (_, i): Mod => ({ p: [s * (HX + 0.25), 5, AP.zHall + 2.6 + i * 5.14], ry: Math.PI / 2, s: [1.03, 0.75, 1] })))],
  }), [city])
  const masts = city === 'jed' ? hajjMasts().filter(([x]) => Math.abs(x) < 45) : []
  const hall = useMemo<[number, number][]>(() => [[-22, 22], [22, 22]], [])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[45, 0.5, 62]} position={[0, -0.5, -8]} />
        {/* lorong dari pintu pesawat */}
        <Wall x={-AP.gateHx - 0.25} z={-51} w={0.5} d={18} />
        <Wall x={AP.gateHx + 0.25} z={-51} w={0.5} d={18} />
        <Wall x={0} z={AP.zGate - 0.25} w={13} d={0.5} />
        <Wall x={-18.25} z={AP.zHall - 0.25} w={23.5} d={0.5} h={H + 2} />
        <Wall x={18.25} z={AP.zHall - 0.25} w={23.5} d={0.5} h={H + 2} />
        <mesh position={[0, (H + 7) / 2, AP.zHall - 0.25]}><boxGeometry args={[13, H - 3, 0.5]} /><meshStandardMaterial color="#ece7dc" roughness={0.85} userData={{ noBrick: true }} /></mesh>
        {/* dinding samping aula */}
        <Wall x={-HX - 0.25} z={-6} w={0.5} d={72.5} />
        <Wall x={HX + 0.25} z={-6} w={0.5} d={72.5} />
        {/* loket imigrasi dan palang kaca di antara loket */}
        {AP.counters.map((c) => <Solid key={c} x={c} z={AP.zCounter} w={3} d={2} />)}
        {gaps.filter((g) => g !== AP_LANE_X).map((g) => <Block key={g} x={g} z={AP.zCounter} w={4} d={0.15} h={1.1} color="#9cc4e0" shadow={false} />)}
        <Block x={-26.25} z={AP.zCounter} w={7.5} d={0.3} h={1.1} color="#c9ccd1" shadow={false} />
        <Block x={26.25} z={AP.zCounter} w={7.5} d={0.3} h={1.1} color="#c9ccd1" shadow={false} />
        {/* sabuk bagasi */}
        <Solid x={AP.belt.x} z={AP.belt.z} w={AP.belt.w} d={AP.belt.d} />
        {/* bea cukai */}
        <Wall x={-17} z={AP.zCustoms} w={26} d={0.4} />
        <Wall x={17} z={AP.zCustoms} w={26} d={0.4} />
        <Block x={8} z={17.5} w={3.4} d={1.2} h={1} color="#6b4a2a" shadow={false} />
        {/* aula jemput: gerai dan fasad kaca */}
        <Solid x={-27.4} z={20} w={5} d={5} />
        <Solid x={27.4} z={20} w={5} d={5} />
        {m.cols.map(({ p }, i) => <CylinderCollider key={i} args={[3, 1]} position={[p[0], 3, p[2]]} />)}
        {masts.map(([x, z]) => <CylinderCollider key={`${x},${z}`} args={[3, 1.3]} position={[x, 3, z]} />)}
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
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -8]} receiveShadow><planeGeometry args={[600, 600]} /><meshStandardMaterial color="#bdb8ab" roughness={0.45} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 41.5]} receiveShadow><planeGeometry args={[600, 23]} /><meshStandardMaterial color="#4a4d52" roughness={0.9} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 33.4]} receiveShadow><planeGeometry args={[600, 6.4]} /><meshStandardMaterial color="#b9b3a6" roughness={0.8} /></mesh>
      <mesh position={[0, 5, -51]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[13, 18]} /><meshStandardMaterial color="#f6f4ee" emissive="#fff6e0" emissiveIntensity={0.3} /></mesh>
      <InstLod name="kolom_palem" items={m.cols} />
      <InstLod name="fasad_kaca" items={m.glass} />
      <InstLod name="sabuk" items={m.belt} />
      {city === 'jed' && <InstLod name="tenda_haji" items={m.tents} />}
      <PropInst name="loket" items={m.booths} />
      <PropInst name="bangku_tunggu" items={benches} />
      <PropInst name="gerai" items={m.shops} />
      <PropInst name="troli" items={m.trolleys} />
      <Inst items={posts} shadow={false}><cylinderGeometry args={[0.05, 0.08, 1, 8]} /><meshStandardMaterial color="#D4A646" metalness={0.5} roughness={0.4} /></Inst>
      <BeltBags />
      <Palms list={PALMS0} />

      {/* papan petunjuk dwibahasa */}
      <Plaque lines={['Kedatangan', 'القادمون']} position={[0, 4.1, AP.zHall - 0.6]} ry={SOUTH} width={7} />
      <Hung lines={['Imigrasi', 'الجوازات']} z={-24} width={9} />
      <Plaque lines={[`Loket ${AP.counters.indexOf(0) + 1}`]} position={[0, 2.58, AP.zCounter - 1.03]} ry={SOUTH} width={1.2} />
      <Hung lines={['Pengambilan bagasi', 'استلام الأمتعة']} z={-9} width={11} />
      <Hung lines={['Bea cukai', 'الجمارك']} z={AP.zCustoms - 0.4} width={8} />
      <Hung lines={['Pintu keluar · Bus', 'خروج']} z={AP.zFront - 0.5} width={9} />
      <Plaque lines={A.sign} position={[0, 7.2, AP.zFront + 0.4]} width={18} />
      <Plaque lines={['Kartu SIM']} position={[-24.7, 3, 20]} ry={Math.PI / 2} width={4} />
      <Plaque lines={['Penukaran uang']} position={[24.7, 3, 20]} ry={-Math.PI / 2} width={4.6} />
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
