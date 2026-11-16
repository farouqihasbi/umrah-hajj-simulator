'use client'
import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { holesIn } from '../../config/haramStairs'
import * as THREE from 'three'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { GATES, GATE_HALF, HH, KA_EXT, MAIN_OUTER, MATAF_POLY, MINARETS, RING_OUTER, RING_ROOF, arcadeColumns, distSeg, hallColumns, inMainHall, inPoly, underRoof, wallRuns, type Gate, type Pt } from '../../config/haram'
import { MASAA } from '../../config/world'
import { playerPos } from '../../input/input'
import { Inst, Plaque, Sign, type InstItem } from '../madinah/parts'
import { arcadeTexture, haramFacadeTexture } from '../textures'
import { alongRuns, archBays, capGeo, closedRuns, railGeo, runBox, runsGeo } from './geo'

const STONE = '#f6f3ea', WHITE = '#fbf9f3', GOLD = '#D4A646', GREEN = '#0E4F45'
// warna mengikuti rujukan visual bangunan: marmer abu-abu kebiruan, batu krem, atap balkon menara hijau tembaga, kubah atap merah bata
const MARBLE = '#8f98a8', CREAM = '#ecdfb8', ROOF_GREEN = '#3d9f7a', DOME_RED = '#b5533c'
const ARCH = 4.5

/** isi (atap, fasad atas) disembunyikan selama pemain berada di bawah atap, supaya kamera orang ketiga tetap melihat ke dalam */
export function HideWhenInside({ inside, insideUpper, children }: { inside: (x: number, z: number) => boolean; /** bila diisi: juga sembunyikan saat pemain di lantai atas dan berada di area ini (atap di atas ruang lantai 2) */ insideUpper?: (x: number, z: number) => boolean; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  // pemain di lantai atas (teras) berdiri di atas atap ini, jadi atap tetap ditampilkan
  useFrame(() => { if (ref.current) ref.current.visible = !(playerPos.y < 5 ? inside(playerPos.x, playerPos.z) : !!insideUpper && insideUpper(playerPos.x, playerPos.z)) })
  return <group ref={ref}>{children}</group>
}

function useFacade(tiers: number, exterior = false) {
  return useMemo(() => { const t = exterior ? haramFacadeTexture() : arcadeTexture(); const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, side: THREE.DoubleSide }); m.userData.brick = true; return m }, [tiers]) // eslint-disable-line react-hooks/exhaustive-deps
}

/** dinding luar bangunan utama (dua lantai, 21 m) dengan bukaan di tiap gerbang, plafon lantai dasar, atap, dan fasad atas yang menghadap Mataf */
export function MasjidilHaramMainBuilding({ night = false }: { night?: boolean }) {
  const runs = useMemo(() => {
    const r = wallRuns(MAIN_OUTER, GATES.filter((g) => g.on === 'main').map((g) => g.pos))
    // sisi timur berbatasan dengan Mas'a: hanya potongan di selatan ujung Safa yang berdinding
    return [...r.filter(([a, b]) => !(a[0] === MASAA.x0 && b[0] === MASAA.x0)), [[MASAA.x0, 105.6], [MASAA.x0, MASAA.safaZ + 10.3]] as [Pt, Pt]]
  }, [])
  const wall = useMemo(() => runsGeo(runs, 0, HH.main, ARCH, 2), [runs])
  // fasad yang menghadap Mataf sekarang deret lengkung sungguhan milik lantai 2 (render/haram/Floor2.tsx)
  const ceil = useMemo(() => capGeo(MAIN_OUTER, [MATAF_POLY, ...holesIn('teras'), ...holesIn('lantai2')], HH.ceil, false), [])
  const roof = useMemo(() => capGeo(MAIN_OUTER, [RING_OUTER], HH.main), [])
  const ringRoof = useMemo(() => capGeo(RING_ROOF, holesIn('teras'), HH.ring), [])
  const facade = useFacade(2), outer = useFacade(2, true)
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {runs.map((r, i) => { const b = runBox(r); return <CuboidCollider key={i} args={[b.half, HH.main / 2, 0.6]} position={[b.x, HH.main / 2, b.z]} rotation={[0, b.ry, 0]} /> })}
      </RigidBody>
      <mesh geometry={wall} material={outer} receiveShadow />
      <mesh geometry={ceil}><meshStandardMaterial color="#f4efe2" emissive="#fff3d6" emissiveIntensity={night ? 0.75 : 0.3} roughness={0.9} /></mesh>
      {/* atap dan kubahnya juga disembunyikan selama pemain berada di ruang lantai 2, supaya kamera tidak terhalang */}
      <HideWhenInside inside={underRoof} insideUpper={inMainHall}>
        <mesh geometry={roof} receiveShadow><meshStandardMaterial color="#f1ede3" roughness={0.45} userData={{ studs: true }} /></mesh>
        {/* teras ini lantai atas yang bisa dipijak: ubin halus, tanpa stud */}
        <mesh geometry={ringRoof} receiveShadow><meshStandardMaterial color="#f6f3ea" roughness={0.35} /></mesh>
        {/* tiga kubah merah bata berusuk di atap sisi barat dan satu di ujung Safa, seperti pada rujukan; letaknya pendekatan */}
        {([[-178, 52, 8], [-189, 70, 8], [-200, 88, 8], [112, 58, 12]] as const).map(([x, z, r]) => (
          <group key={x} position={[x, x > 0 ? HH.masaa : HH.main, z]}>
            <mesh position={[0, r * 0.14, 0]}><cylinderGeometry args={[r * 1.02, r * 1.06, r * 0.28, 16]} /><meshStandardMaterial color={CREAM} roughness={0.6} /></mesh>
            <mesh position={[0, r * 0.28, 0]} castShadow><sphereGeometry args={[r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={DOME_RED} roughness={0.5} flatShading userData={{ noBrick: true }} /></mesh>
            <mesh position={[0, r * 1.32, 0]}><sphereGeometry args={[r * 0.08, 8, 6]} /><meshStandardMaterial color="#d9b23c" roughness={0.3} /></mesh>
          </group>
        ))}
      </HideWhenInside>
    </>
  )
}

/**
 * Serambi di tepi Mataf, dibangun dari bentuk sungguhan seperti susunan balok: dinding putih berlubang lengkung,
 * bingkai lengkung emas, pita emas di atasnya, lentera gantung di tiap lengkung, lalu pagar atap dengan tiang dan lampu.
 * Pagar atap lantai dua (tepi atas fasad yang menghadap Mataf) ikut dibuat di sini.
 */
export function HaramArches({ night = false }: { night?: boolean }) {
  const g = useMemo(() => {
    const runs = closedRuns(MATAF_POLY), top = closedRuns(RING_OUTER)
    const bays = archBays(runs, HH.ring, 5.6)
    const posts = [...alongRuns(runs, 5.6).map(([x, z]) => [x, HH.ring, z]), ...alongRuns(top, 9).map(([x, z]) => [x, HH.main, z])]
    return {
      ...bays,
      band: railGeo(runs, HH.ring - 0.7, HH.ring - 0.15, 1.7),
      rail: railGeo(runs, HH.ring, HH.ring + 0.9, 0.5),
      railTop: railGeo(top, HH.main, HH.main + 1, 0.6),
      bandTop: railGeo(top, HH.main - 0.6, HH.main - 0.1, 0.9),
      post: posts.map<InstItem>(([x, y, z]) => ({ p: [x, y + 0.75, z] })),
      lamp: posts.filter((_, i) => i % 2 === 0).map<InstItem>(([x, y, z]) => ({ p: [x, y + 1.95, z] })),
      lantern: bays.lanterns.map<InstItem>((p) => ({ p })),
      chain: bays.lanterns.map<InstItem>(([x, y, z]) => ({ p: [x, y + 0.95, z] })),
    }
  }, [])
  return (
    <>
      <mesh geometry={g.wall} castShadow receiveShadow><meshStandardMaterial color={WHITE} roughness={0.4} /></mesh>
      <mesh geometry={g.ring}><meshStandardMaterial color={GOLD} metalness={0.35} roughness={0.35} /></mesh>
      <mesh geometry={g.band}><meshStandardMaterial color={GOLD} metalness={0.35} roughness={0.35} /></mesh>
      <Inst items={g.lantern} shadow={false}><boxGeometry args={[0.6, 0.9, 0.6]} /><meshStandardMaterial color="#fff3cf" emissive="#ffc861" emissiveIntensity={night ? 1.6 : 0.9} userData={{ noBrick: true }} /></Inst>
      <Inst items={g.chain} shadow={false}><boxGeometry args={[0.8, 0.2, 0.8]} /><meshStandardMaterial color={GOLD} metalness={0.4} roughness={0.35} userData={{ noBrick: true }} /></Inst>
      <HideWhenInside inside={underRoof}>
        <mesh geometry={g.rail}><meshStandardMaterial color={WHITE} roughness={0.4} /></mesh>
        <mesh geometry={g.railTop}><meshStandardMaterial color={WHITE} roughness={0.4} /></mesh>
        <mesh geometry={g.bandTop}><meshStandardMaterial color={GOLD} metalness={0.35} roughness={0.35} /></mesh>
        <Inst items={g.post} shadow={false}><boxGeometry args={[0.8, 1.5, 0.8]} /><meshStandardMaterial color={WHITE} roughness={0.4} /></Inst>
        <Inst items={g.lamp} shadow={false}><sphereGeometry args={[0.5, 12, 8]} /><meshStandardMaterial color="#fff6dc" emissive="#ffd98a" emissiveIntensity={night ? 1.8 : 0.7} userData={{ noBrick: true }} /></Inst>
      </HideWhenInside>
    </>
  )
}

/** tiang: serambi Mataf dan ruang shalat lantai dasar; tiga draw call (alas, batang, kapital) dan satu tabrakan silinder per tiang */
export function HaramColumns() {
  const cols = useMemo(() => [...arcadeColumns(), ...hallColumns()], [])
  const base = useMemo<InstItem[]>(() => cols.map(([x, z]) => ({ p: [x, 0.45, z] })), [cols])
  const shaft = useMemo<InstItem[]>(() => cols.map(([x, z]) => ({ p: [x, 4.4, z] })), [cols])
  const cap = useMemo<InstItem[]>(() => cols.map(([x, z]) => ({ p: [x, 8.45, z] })), [cols])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {cols.map(([x, z], i) => <CylinderCollider key={i} args={[4.5, 0.75]} position={[x, 4.5, z]} />)}
      </RigidBody>
      <Inst items={base} shadow={false}><boxGeometry args={[1.5, 0.9, 1.5]} /><meshStandardMaterial color="#eeeae0" roughness={0.45} /></Inst>
      <Inst items={shaft} shadow={false}><cylinderGeometry args={[0.5, 0.56, 7, 12]} /><meshStandardMaterial color={WHITE} roughness={0.3} /></Inst>
      <Inst items={cap} shadow={false}><boxGeometry args={[1.6, 1.1, 1.6]} /><meshStandardMaterial color={GOLD} roughness={0.4} metalness={0.3} /></Inst>
    </>
  )
}

function GatePortal({ g }: { g: Gate }) {
  const { ry, sign } = useMemo(() => {
    // sisi dinding terdekat menentukan arah portal; `sign` = sisi yang menghadap ke luar
    let best = 0, bd = Infinity
    MAIN_OUTER.forEach((a, i) => { const d = distSeg(g.pos[0], g.pos[1], a, MAIN_OUTER[(i + 1) % MAIN_OUTER.length]); if (d < bd) { bd = d; best = i } })
    const a = MAIN_OUTER[best], b = MAIN_OUTER[(best + 1) % MAIN_OUTER.length], ang = Math.atan2(b[1] - a[1], b[0] - a[0]), ry = -ang
    const nx = Math.sin(ry), nz = Math.cos(ry)
    return { ry, sign: inPoly(g.pos[0] + nx * 4, g.pos[1] + nz * 4, MAIN_OUTER) ? -1 : 1 }
  }, [g])
  const H = g.major ? 30 : 25, W = GATE_HALF * 2
  return (
    <group position={[g.pos[0], 0, g.pos[1]]} rotation={[0, ry, 0]}>
      {/* dua pilar marmer abu-abu, ambang krem, pinggiran atas bergerigi, dan lengkung bergaris gelap-terang di atas bukaan (mengikuti rujukan) */}
      {[-1, 1].map((s) => <mesh key={s} position={[s * (GATE_HALF + 2.5), H / 2, 0]} castShadow><boxGeometry args={[5, H, 6]} /><meshStandardMaterial color={MARBLE} roughness={0.6} /></mesh>)}
      <mesh position={[0, (H + 11) / 2, 0]} castShadow><boxGeometry args={[W, H - 11, 5]} /><meshStandardMaterial color={CREAM} roughness={0.7} /></mesh>
      <mesh position={[0, H + 0.3, 0]}><boxGeometry args={[W + 10.6, 0.6, 6.6]} /><meshStandardMaterial color={CREAM} roughness={0.6} /></mesh>
      {Array.from({ length: 12 }, (_, k) => <mesh key={`c${k}`} position={[-(W + 10) / 2 + 1 + k * ((W + 8) / 11), H + 1.3, 0]}><boxGeometry args={[1.1, 1.4, 6.2]} /><meshStandardMaterial color={WHITE} roughness={0.5} /></mesh>)}
      {Array.from({ length: 14 }, (_, k) => <mesh key={`v${k}`} position={[-W / 2 + 0.5 + k * (W / 14) + (W / 28 - 0.5), 10.7, 0]}><boxGeometry args={[W / 14, 1.2, 5.5]} /><meshStandardMaterial color={k % 2 ? '#fbf9f3' : '#2b2f38'} roughness={0.5} userData={{ noBrick: true }} /></mesh>)}
      {[-1, 1].map((s) => <mesh key={`g${s}`} position={[s * (GATE_HALF + 2.5), H * 0.62, 0]}><boxGeometry args={[1.6, 5, 6.2]} /><meshStandardMaterial color="#3a2c1a" roughness={0.6} userData={{ noBrick: true }} /></mesh>)}
      <Plaque lines={[g.no ? `${g.name} · ${g.no}` : g.name, g.ar]} position={[0, 16, sign * 2.6]} ry={sign > 0 ? 0 : Math.PI} width={W - 1} />
      {/* di ketinggian lantai 2 bukaan gerbang tertutup dinding ambang, jadi diberi tabrakan supaya pemain tidak jatuh keluar */}
      <CuboidCollider args={[GATE_HALF, (HH.main - 9.5) / 2, 1]} position={[0, (HH.main + 9.5) / 2, 0]} />
      <Plaque lines={['Ke Mataf', 'المطاف']} position={[0, 13, -sign * 2.6]} ry={sign > 0 ? Math.PI : 0} width={7} />
    </group>
  )
}
/** gerbang bernama dan bernomor pada posisi OSM */
export function HaramGates() {
  return (
    <>
      {GATES.filter((g) => g.on === 'main').map((g) => <GatePortal key={g.id} g={g} />)}
      {GATES.filter((g) => g.on === 'sign').map((g) => <Sign key={g.id} lines={[`${g.name} · ${g.no}`, g.ar]} position={[g.pos[0], 42, g.pos[1]]} width={26} />)}
    </>
  )
}

/** menara: dua ragam (89 m dan 137,5 m) dengan alas persegi, batang segi delapan, balkon, dan puncak emas */
function Minaret({ x, z, h, night }: { x: number; z: number; h: number; night: boolean }) {
  const tall = h > 100, r = tall ? 3.6 : 2.8, balc = tall ? [0.42, 0.62, 0.8] : [0.55, 0.78]
  return (
    <group position={[x, 0, z]}>
      <CylinderCollider args={[12, r + 1.4]} position={[0, 12, 0]} />
      <mesh position={[0, 12, 0]} castShadow receiveShadow><boxGeometry args={[r * 2.6, 24, r * 2.6]} /><meshStandardMaterial color={MARBLE} roughness={0.6} /></mesh>
      <mesh position={[0, 24 + (h * 0.86 - 24) / 2, 0]} castShadow><cylinderGeometry args={[r * 0.7, r, h * 0.86 - 24, 8]} /><meshStandardMaterial color={CREAM} roughness={0.5} flatShading /></mesh>
      {balc.map((f, i) => (
        <group key={f} position={[0, h * f, 0]}>
          <mesh castShadow><cylinderGeometry args={[r * 1.5 - i * 0.3, r * 1.05 - i * 0.2, 1.6, 8]} /><meshStandardMaterial color={CREAM} roughness={0.45} flatShading /></mesh>
          {/* atap balkon hijau tembaga */}
          <mesh position={[0, 3.4, 0]} castShadow><cylinderGeometry args={[r * 0.8 - i * 0.2, r * 1.75 - i * 0.3, 2.2, 8]} /><meshStandardMaterial color={ROOF_GREEN} roughness={0.45} flatShading userData={{ noBrick: true }} /></mesh>
          <mesh position={[0, 1.4, 0]}><cylinderGeometry args={[r * 1.5 - i * 0.3, r * 1.5 - i * 0.3, 1.2, 8, 1, true]} /><meshStandardMaterial color="#f6f2e6" side={THREE.DoubleSide} emissive="#ffe9b0" emissiveIntensity={night ? 0.9 : 0} /></mesh>
        </group>
      ))}
      <mesh position={[0, h * 0.9, 0]} castShadow><cylinderGeometry args={[r * 0.5, r * 0.62, h * 0.08, 8]} /><meshStandardMaterial color="#f6f2e6" emissive="#fff1c8" emissiveIntensity={night ? 1.2 : 0} flatShading /></mesh>
      <mesh position={[0, h * 0.955, 0]} castShadow><sphereGeometry args={[r * 0.55, 14, 10]} /><meshStandardMaterial color="#d9b23c" metalness={0.7} roughness={0.3} /></mesh>
      <mesh position={[0, h * 0.985, 0]}><coneGeometry args={[r * 0.2, h * 0.04, 8]} /><meshStandardMaterial color="#d9b23c" metalness={0.7} roughness={0.3} /></mesh>
      <mesh position={[0, h + 0.6, 0]} rotation={[0, 0, Math.PI * 0.78]}><torusGeometry args={[1, 0.2, 6, 16, Math.PI * 1.45]} /><meshStandardMaterial color="#e7c860" metalness={0.7} roughness={0.3} /></mesh>
    </group>
  )
}
export function HaramMinarets({ night = false }: { night?: boolean }) {
  return <RigidBody type="fixed" colliders={false}>{MINARETS.map((m) => <Minaret key={`${m.x},${m.z}`} {...m} night={night} />)}</RigidBody>
}

/** perluasan Raja Abdullah di utara: massa tertutup (interior belum dibuat) */
export function HaramEnvironment() {
  const runs = useMemo(() => closedRuns(KA_EXT), [])
  const wall = useMemo(() => runsGeo(runs, 0, HH.ka, ARCH, 3), [runs])
  const roof = useMemo(() => capGeo(KA_EXT, [], HH.ka), [])
  const facade = useFacade(3, true)
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {runs.map((r, i) => { const b = runBox(r); return <CuboidCollider key={i} args={[b.half, 10, 0.6]} position={[b.x, 10, b.z]} rotation={[0, b.ry, 0]} /> })}
      </RigidBody>
      <mesh geometry={wall} material={facade} />
      <mesh geometry={roof}><meshStandardMaterial color="#f1ede3" roughness={0.45} userData={{ studs: true }} /></mesh>
      <mesh position={[-190, HH.ka, -210]}><sphereGeometry args={[26, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#e9e4d6" roughness={0.5} /></mesh>
    </>
  )
}

/** lampu sorot Mataf pada malam hari */
export function HaramLighting({ night = false }: { night?: boolean }) {
  if (!night) return null
  return (
    <>
      <pointLight position={[0, 48, 0]} intensity={1100} distance={260} decay={1.6} color="#fff6e6" />
      <pointLight position={[-120, 30, 90]} intensity={500} distance={200} decay={1.6} color="#ffe9c0" />
      <pointLight position={[-90, 30, -110]} intensity={500} distance={200} decay={1.6} color="#ffe9c0" />
    </>
  )
}
