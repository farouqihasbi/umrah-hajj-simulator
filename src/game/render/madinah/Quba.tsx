'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Figures, type FiguresHandle } from '../people/Figures'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { AVENUE, AVENUE_LENGTH, AVENUE_WIDTH, GATE_HALF, HIJRAH, QB, QUBA_BUS, QUBA_CARPET, QUBA_DOOR_F, QUBA_FLOOR, QUBA_PLAZA, QUBA_SCREENS, QUBA_WALLS, guideSpot, qubaFloor, qubaSitters, solidRuns, type Pt } from '../../config/madinah'
import { playerPos } from '../../input/input'
import { Character } from '../Character'
import { BusAt, Fleet, type Ride } from '../transit/Props'
import { MUTAWWIF_LOOK } from '../people/look'
import { arcadeTexture, carpetTexture, marbleTexture } from '../textures'
import { InstLod } from '../haram/InstLod'
import { AreaSign, ScreenColliders, Seated } from './NabawiParts'
import { Block, Dome, Inst, Minaret, Palms, Plaque, Sign, type InstItem } from './parts'

/** titik-titik di sepanjang garis, tiap `step` meter, digeser `off` meter ke samping */
function along(poly: Pt[], step: number, off: number, start = 0): Pt[] {
  const out: Pt[] = []
  let carry = start
  for (let i = 1; i < poly.length; i++) {
    const [ax, az] = poly[i - 1], [bx, bz] = poly[i], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len
    for (let d = carry; d < len; d += step) out.push([ax + ux * d - uz * off, az + uz * d + ux * off])
    carry = (carry - len) % step
    if (carry < 0) carry += step
  }
  return out
}

function Strip({ poly, width, color, y }: { poly: Pt[]; width: number; color: string; y: number }) {
  return (
    <>
      {poly.slice(1).map(([bx, bz], i) => {
        const [ax, az] = poly[i], len = Math.hypot(bx - ax, bz - az)
        return (
          <group key={i} position={[(ax + bx) / 2, y, (az + bz) / 2]} rotation={[0, Math.atan2(-(bz - az), bx - ax), 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[len + width * 0.5, width]} /><meshStandardMaterial color={color} roughness={0.8} /></mesh>
          </group>
        )
      })}
    </>
  )
}

/** pejalan kaki yang menyusuri jalur bolak-balik */
export function PolyWalkers({ poly, count, y = 0 }: { poly: Pt[]; count: number; y?: number }) {
  const fig = useRef<FiguresHandle>(null)
  const segs = useMemo(() => { let acc = 0; return poly.slice(1).map(([bx, bz], i) => { const [ax, az] = poly[i], len = Math.hypot(bx - ax, bz - az), s = { ax, az, ux: (bx - ax) / len, uz: (bz - az) / len, len, at: acc }; acc += len; return s }) }, [poly])
  const total = segs.length ? segs[segs.length - 1].at + segs[segs.length - 1].len : 1
  const people = useMemo(() => Array.from({ length: count }, (_, i) => ({ t: Math.random() * total, dir: i % 2 ? 1 : -1, v: 1 + Math.random() * 0.6, off: 1.5 + Math.random() * 5, bob: Math.random() * 6 })), [count, total])
  useFrame((state, dt) => {
    const f = fig.current
    if (!f) return
    const time = state.clock.elapsedTime
    people.forEach((p, i) => {
      p.t += p.dir * p.v * dt
      if (p.t > total) { p.t = total; p.dir = -1 } else if (p.t < 0) { p.t = 0; p.dir = 1 }
      let s = segs[0]
      for (const q of segs) if (p.t >= q.at) s = q
      const d = p.t - s.at, o = p.off * p.dir, ph = time * 5 + p.bob
      f.set(i, s.ax + s.ux * d - s.uz * o, y + Math.abs(Math.sin(ph)) * 0.03, s.az + s.uz * d + s.ux * o, Math.atan2(s.ux * p.dir, s.uz * p.dir), ph)
    })
    f.commit()
  })
  return <Figures ref={fig} count={count} ctx="city" seed={3} />
}

const KM = (m: number) => (m / 1000).toFixed(1).replace('.', ',')

/** Quba Avenue: jalur pedestrian dengan pohon, lampu, bangku dan penunjuk jarak */
function Avenue({ night, crowd }: { night: boolean; crowd: number }) {
  const H = AVENUE_WIDTH / 2
  const trees = useMemo(() => [...along(AVENUE, 36, H + 3, 10), ...along(AVENUE, 36, -H - 3, 28)], [H])
  const lamps = useMemo(() => [...along(AVENUE, 45, H + 1), ...along(AVENUE, 45, -H - 1, 22)], [H])
  const lampPoles = useMemo<InstItem[]>(() => lamps.map(([x, z]) => ({ p: [x, 3, z] })), [lamps])
  const lampBulbs = useMemo<InstItem[]>(() => lamps.map(([x, z]) => ({ p: [x, 6.2, z] })), [lamps])
  const benches = useMemo<InstItem[]>(() => [...along(AVENUE, 140, H - 1.5, 60), ...along(AVENUE, 140, -H + 1.5, 130)].map(([x, z]) => ({ p: [x, 0.3, z] })), [H])
  const marks = useMemo(() => along(AVENUE, 500, H + 2, 250).map((p, i) => ({ p, left: AVENUE_LENGTH - (250 + i * 500) })), [H])
  const kiosks = useMemo(() => along(AVENUE, 420, -H - 4, 180), [H])
  const names = ['Kafe', 'Toko suvenir', 'Tempat istirahat', 'Kurma & teh', 'Minimarket', 'Jus buah', 'Toko suvenir', 'Kafe']
  return (
    <>
      <Strip poly={AVENUE} width={AVENUE_WIDTH} color="#e3dccb" y={0.1} />
      <Strip poly={AVENUE} width={3} color="#b98e6a" y={0.12} />
      <Palms list={trees} />
      <Inst items={lampPoles}><cylinderGeometry args={[0.09, 0.13, 6, 6]} /><meshStandardMaterial color="#4a4a4e" /></Inst>
      <Inst items={lampBulbs} shadow={false}><sphereGeometry args={[0.35, 10, 8]} /><meshStandardMaterial color="#f3efdc" emissive="#ffe9a0" emissiveIntensity={night ? 2.4 : 0} /></Inst>
      <Inst items={benches}><boxGeometry args={[2.2, 0.6, 0.7]} /><meshStandardMaterial color="#8a6a48" roughness={0.8} /></Inst>
      {marks.map((m, i) => <Sign key={i} lines={[`Masjid Quba ${KM(m.left)} km`]} position={[m.p[0], 4, m.p[1]]} width={8} />)}
      {kiosks.map(([x, z], i) => (
        <group key={i}>
          <mesh position={[x, 1.5, z]} castShadow><boxGeometry args={[5, 3, 4]} /><meshStandardMaterial color="#d9c9a6" roughness={0.8} /></mesh>
          <mesh position={[x, 3.15, z]}><boxGeometry args={[6, 0.3, 5]} /><meshStandardMaterial color="#2f6b46" /></mesh>
          <Sign lines={[names[i % names.length]]} position={[x, 4.6, z]} width={6} />
        </group>
      ))}
      <Sign lines={['QUBA AVENUE', 'جادة قباء']} position={[AVENUE[1][0], 7, AVENUE[1][1]]} width={12} />
      <PolyWalkers poly={AVENUE} count={Math.round(crowd * 0.6)} />
      {/* Jalan Al-Hijrah: jalan layang yang melintas di atas jalur pedestrian */}
      {HIJRAH.slice(1).map(([bx, bz], i) => {
        const [ax, az] = HIJRAH[i], len = Math.hypot(bx - ax, bz - az)
        return (
          <group key={i} position={[(ax + bx) / 2, 7, (az + bz) / 2]} rotation={[0, Math.atan2(-(bz - az), bx - ax), 0]}>
            <mesh castShadow receiveShadow><boxGeometry args={[len + 10, 1.2, 22]} /><meshStandardMaterial color="#8d9096" roughness={0.9} /></mesh>
            {[-0.35, -0.12, 0.12, 0.35].map((f) => <mesh key={f} position={[len * f, -3.6, 9]}><cylinderGeometry args={[1, 1, 6.4, 10]} /><meshStandardMaterial color="#a5a8ae" /></mesh>)}
          </group>
        )
      })}
      <Sign lines={['Jl. Al-Hijrah']} position={[470, 12, 3018]} width={9} />
    </>
  )
}

/** pembimbing yang mengikuti pemain (tanpa tabrakan) */
export function Guide() {
  const ref = useRef<THREE.Group>(null), speed = useRef(0)
  useFrame((_, dt) => {
    const g = ref.current
    if (!g) return
    const [tx, tz] = guideSpot(playerPos.x, playerPos.z), dx = tx - g.position.x, dz = tz - g.position.z, d = Math.hypot(dx, dz)
    g.position.y = qubaFloor(g.position.x, g.position.z)
    if (d > 40) { g.position.x = tx; g.position.z = tz; speed.current = 0; return }
    const step = Math.min(d, 7 * dt)
    if (d > 0.4) { g.position.x += (dx / d) * step; g.position.z += (dz / d) * step; g.rotation.y = Math.atan2(dx, dz); speed.current = 3 } else speed.current = 0
  })
  return <group ref={ref} position={[playerPos.x + 1.6, 0, playerPos.z + 1.8]}><Character speed={speed} outfit="staff" look={MUTAWWIF_LOOK} hero pose="Talk" /></group>
}

function QubaWall({ a, b }: { a: Pt; b: Pt }) {
  const alongX = a[1] === b[1], len = alongX ? Math.abs(b[0] - a[0]) : Math.abs(b[1] - a[1]), T = 1.2
  const mats = useMemo(() => {
    const plain = new THREE.MeshStandardMaterial({ color: '#f7f4ec', roughness: 0.7 })
    const t = arcadeTexture(); t.repeat.set(Math.max(1, Math.round(len / 5)), 1)
    const face = new THREE.MeshStandardMaterial({ map: t, color: '#ffffff', roughness: 0.7 })
    return alongX ? [plain, plain, plain, plain, face, face] : [face, face, plain, plain, plain, plain]
  }, [alongX, len])
  const w = alongX ? len : T, d = alongX ? T : len
  return (
    <group position={[(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2]}>
      <CuboidCollider args={[w / 2, QB.wallH / 2, d / 2]} position={[0, QB.wallH / 2, 0]} />
      <mesh position={[0, QB.wallH / 2, 0]} castShadow receiveShadow material={mats}><boxGeometry args={[w, QB.wallH, d]} /></mesh>
    </group>
  )
}

/** Masjid Quba: ruang shalat beratap di sisi kiblat, halaman dalam, serambi, empat menara, dan lingkungan sekitarnya */
function QubaMosque({ crowd }: { crowd: number }) {
  const speed = useRef(0)
  const marble = useMemo(() => { const t = marbleTexture(); t.repeat.set((QUBA_PLAZA.x1 - QUBA_PLAZA.x0) / 3, (QUBA_PLAZA.z1 - QUBA_PLAZA.z0) / 3); return t }, [])
  const carpet = useMemo(() => { const t = carpetTexture('#2f6f5e', 'rgba(255,240,200,.55)', QUBA_CARPET.x1 - QUBA_CARPET.x0, QUBA_CARPET.z1 - QUBA_CARPET.z0); return t }, [])
  const walls = useMemo(() => QUBA_WALLS.flatMap((s) => solidRuns(s, GATE_HALF)), [])
  const C = QB.court
  const columns = useMemo<Pt[]>(() => {
    const out: Pt[] = []
    for (let x = QB.x0 + 10; x < QB.x1; x += 10) for (let z = QB.z0 + 10; z < QB.z1; z += 10) {
      if (x > C.x0 && x < C.x1 && z > C.z0 && z < C.z1) continue
      out.push([x, z])
    }
    return out
  }, [C])
  const colItems = useMemo<InstItem[]>(() => columns.map(([x, z]) => ({ p: [x, QB.wallH / 2, z] })), [columns])
  // atap: empat bidang mengelilingi halaman dalam
  const roofs: [number, number, number, number][] = [
    [(QB.x0 + QB.x1) / 2, (QB.z0 + C.z0) / 2, QB.x1 - QB.x0, C.z0 - QB.z0],
    [(QB.x0 + QB.x1) / 2, (C.z1 + QB.z1) / 2, QB.x1 - QB.x0, QB.z1 - C.z1],
    [(QB.x0 + C.x0) / 2, (C.z0 + C.z1) / 2, C.x0 - QB.x0, C.z1 - C.z0],
    [(C.x1 + QB.x1) / 2, (C.z0 + C.z1) / 2, QB.x1 - C.x1, C.z1 - C.z0],
  ]
  const chandeliers = useMemo<InstItem[]>(() => [615, 635, 655, 675].flatMap((x) => [3100, 3120].map((z): InstItem => ({ p: [x - 10, 6.4, z] }))), [])
  const cars = useMemo<Ride[]>(() => Array.from({ length: 18 }, (_, i): Ride => ({ p: [712 + (i % 3) * 20, 0, 3044 + Math.floor(i / 3) * 14], ry: i % 2 ? Math.PI : 0, c: ['#f3f3ef', '#8a8f96', '#3a4a66', '#d8d8d2'][i % 4] })), [])
  const benches = useMemo<InstItem[]>(() => [[545, 3050], [545, 3090], [575, 3120], [600, 3012], [680, 3012], [700, 3140]].map(([x, z]) => ({ p: [x, 0.3, z] })), [])
  const men = useMemo(() => qubaSitters(Math.round(crowd * 0.15)), [crowd]), women = useMemo(() => qubaSitters(Math.round(crowd * 0.1), true), [crowd])
  const around = useMemo<Pt[]>(() => [[540, 3000], [540, 3030], [540, 3125], [760, 3000], [760, 3030], [760, 3125], [600, 3150], [680, 3150], [720, 3150], [585, 3000], [695, 3000]], [])
  const loop: Pt[] = [[565, 3070], [565, 3010], [720, 3010], [720, 3148], [565, 3148], [565, 3070]]

  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {walls.map((w, i) => <QubaWall key={i} a={w.a} b={w.b} />)}
        {columns.map(([x, z], i) => <CylinderCollider key={i} args={[3, 0.5]} position={[x, 3, z]} />)}
        {[[QB.x0 - 2, QB.z0 - 2], [QB.x1 + 2, QB.z0 - 2], [QB.x0 - 2, QB.z1 + 2], [QB.x1 + 2, QB.z1 + 2]].map(([x, z]) => <Minaret key={`${x}${z}`} at={[x, z]} h={48} cap="#f1ece0" />)}
        <ScreenColliders list={QUBA_SCREENS} />
        {/* mimbar, rak alas kaki, papan informasi */}
        <Block x={648} z={3131} w={2} d={3.4} h={3.2} color="#e9dcc0" />
        <Block x={594} z={3060} w={1.2} d={5} h={1.6} color="#6b4a2a" />
        <Block x={594} z={3080} w={1.2} d={5} h={1.6} color="#6b4a2a" />
        <Block x={640} z={3048.6} w={5} d={0.5} h={2.6} color="#3f5a72" />
        {/* tempat wudhu dan toilet, toko, bus yang menunggu */}
        <Block x={560} z={3018} w={30} d={14} h={5} color="#f1ece0" />
        {[[612, 'Toko suvenir'], [640, 'Restoran'], [668, 'Kafe & kurma']].map(([x, name]) => (
          <group key={name as string}>
            <Block x={x as number} z={2996} w={26} d={12} h={6} color="#e3d8c2" />
            <Plaque lines={[name as string]} position={[x as number, 4.4, 3002.1]} width={10} />
          </group>
        ))}
        <BusAt x={QUBA_BUS[0] + 17} z={QUBA_BUS[1] + 6} solid />
      </RigidBody>

      {/* alun-alun, halaman dalam, karpet ruang shalat, lahan parkir */}
      <mesh position={[(QUBA_PLAZA.x0 + QUBA_PLAZA.x1) / 2, QUBA_FLOOR.plaza, (QUBA_PLAZA.z0 + QUBA_PLAZA.z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[QUBA_PLAZA.x1 - QUBA_PLAZA.x0, QUBA_PLAZA.z1 - QUBA_PLAZA.z0]} /><meshStandardMaterial map={marble} roughness={0.35} />
      </mesh>
      <mesh position={[(QB.x0 + QB.x1) / 2, QUBA_FLOOR.hall, (QB.z0 + QB.z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[QUBA_CARPET.x1 - QUBA_CARPET.x0, QUBA_CARPET.z1 - QUBA_CARPET.z0]} /><meshStandardMaterial map={carpet} roughness={0.9} />
      </mesh>
      <mesh position={[(C.x0 + C.x1) / 2, QUBA_FLOOR.court, (C.z0 + C.z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[C.x1 - C.x0, C.z1 - C.z0]} /><meshStandardMaterial color="#f4f0e6" roughness={0.3} />
      </mesh>
      <mesh position={[735, 0.1, 3085]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[62, 98]} /><meshStandardMaterial color="#4a4d54" roughness={0.95} /></mesh>
      {roofs.map(([x, z, w, d], i) => <mesh key={i} position={[x, QB.wallH + 0.2, z]} castShadow receiveShadow><boxGeometry args={[w, 0.4, d]} /><meshStandardMaterial color="#f3efe4" roughness={0.8} /></mesh>)}

      {/* kubah putih: enam besar di atas ruang shalat, deret kecil di atas serambi */}
      {[615, 640, 665].flatMap((x) => [3102, 3122].map((z) => <Dome key={`${x}${z}`} at={[x, z]} y={QB.wallH + 0.4} r={9} drum={1.6} />))}
      {[600, 620, 640, 660, 680].map((x) => <Dome key={x} at={[x, 3036]} y={QB.wallH + 0.4} r={4} drum={0.8} />)}
      {[3057, 3077].flatMap((z) => [601, 679].map((x) => <Dome key={`${x}${z}`} at={[x, z]} y={QB.wallH + 0.4} r={4} drum={0.8} />))}

      <Inst items={colItems}><cylinderGeometry args={[0.45, 0.5, QB.wallH, 12]} /><meshStandardMaterial color="#f7f4ec" roughness={0.5} /></Inst>
      <Inst items={chandeliers} shadow={false}><torusGeometry args={[1.6, 0.16, 8, 24]} /><meshStandardMaterial color="#d9b23c" metalness={0.6} roughness={0.3} emissive="#ffd98a" emissiveIntensity={1.2} /></Inst>
      <pointLight position={[625, 6, 3110]} intensity={90} distance={45} decay={1.5} color="#ffe9c0" />
      <pointLight position={[660, 6, 3110]} intensity={90} distance={45} decay={1.5} color="#ffe9c0" />
      <Fleet list={cars} />
      <Inst items={benches}><boxGeometry args={[2.2, 0.6, 0.7]} /><meshStandardMaterial color="#8a6a48" roughness={0.8} /></Inst>
      <Seated spots={men} y={QUBA_FLOOR.hall} seed={11} female={false} />
      <Seated spots={women} y={QUBA_FLOOR.hall} seed={12} female />
      <group position={[0, QUBA_FLOOR.hall, 0]}><InstLod name="nb_sekat" items={QUBA_SCREENS} shadow /></group>
      <AreaSign women at={QUBA_DOOR_F} />
      <AreaSign at={[640, C.z1 + 0.4]} />
      <Palms list={around} />
      <PolyWalkers poly={loop} count={Math.round(crowd * 0.2)} />

      {/* mihrab di dinding kiblat */}
      <mesh position={[640, 2.6, QB.z1 - 0.7]} rotation={[0, Math.PI, 0]}><planeGeometry args={[3.2, 5.2]} /><meshStandardMaterial color="#D4A646" metalness={0.5} roughness={0.35} emissive="#7a5a10" emissiveIntensity={0.4} /></mesh>
      <mesh position={[640, 2.2, QB.z1 - 0.72]} rotation={[0, Math.PI, 0]}><planeGeometry args={[2.2, 4.2]} /><meshStandardMaterial color="#f7f4ec" /></mesh>
      <Sign lines={['Mihrab']} position={[640, 6.6, QB.z1 - 2]} width={3} />
      <Sign lines={['Mimbar']} position={[648, 4.6, 3131]} width={3} />
      <Sign lines={['Rak alas kaki']} position={[594, 3.2, 3070]} width={4} />
      <Sign lines={['Sejarah & keutamaan']} position={[640, 4, 3049.5]} width={6} />
      <Sign lines={['MASJID QUBA', 'مسجد قباء']} position={[640, 26, 3080]} width={22} />
      <Sign lines={['Gerbang barat']} position={[QB.x0, 11, 3070]} width={6} />
      <Sign lines={['Gerbang utara']} position={[640, 11, QB.z0]} width={6} />
      <Sign lines={['Gerbang timur']} position={[QB.x1, 11, 3070]} width={6} />
      <Sign lines={['Tempat wudhu & toilet']} position={[560, 7, 3018]} width={9} />
      <Sign lines={['Alun-alun Ar-Rihba']} position={[565, 5, 3090]} width={8} />
      <Sign lines={['Parkir']} position={[735, 5, 3040]} width={4} />
      <Sign lines={['HALTE BUS', 'Masjid Quba']} position={[QUBA_BUS[0], 5.5, QUBA_BUS[1] + 3]} width={7} />
      <Sign lines={["Bi'r Aris", 'Sumur Aris']} position={[585, 4, 3150]} width={6} />
      <Sign lines={['Lokasi rumah', 'Kultsum bin Al-Hidm']} position={[612, 4, 3144]} width={8} />
      {/* petugas masjid dan petugas kebersihan */}
      <group position={[598, QUBA_FLOOR.hall, 3066]} rotation={[0, -Math.PI / 2, 0]}><Character speed={speed} outfit="staff" /></group>
      <group position={[630, QUBA_FLOOR.court, 3052]}><Character speed={speed} outfit="staff" /></group>
    </>
  )
}

const NEAR_QUBA = 700
/** kawasan selatan: Quba Avenue selalu ada; Masjid Quba dimuat saat pemain mendekat */
export function QubaArea({ night, crowd }: { night: boolean; crowd: number }) {
  const [near, setNear] = useStateNear()
  useFrame(() => setNear(Math.hypot(640 - playerPos.x, 3080 - playerPos.z) < NEAR_QUBA))
  return (
    <>
      <Avenue night={night} crowd={crowd} />
      {near && <QubaMosque crowd={crowd} />}
    </>
  )
}

/** state boolean yang hanya memicu render ulang saat nilainya berubah */
function useStateNear(): [boolean, (v: boolean) => void] {
  const [v, set] = useState(false)
  const cur = useRef(false)
  const update = useCallback((n: boolean) => { if (n !== cur.current) { cur.current = n; set(n) } }, [])
  return [v, update]
}
