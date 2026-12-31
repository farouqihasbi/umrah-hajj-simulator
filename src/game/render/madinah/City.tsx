'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Figures, type FiguresHandle } from '../people/Figures'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { BAQI, BUS_STOP, CROSSWALKS, HOME, HOME_DOOR, M_WORLD, NAMED, NAMED_SIZE, PLAZA, ROADS, cityBlocks, type Bx, type Pt } from '../../config/madinah'
import { playerPos } from '../../input/input'
import { facadeLights, facadeTexture, roadTexture, zebraTexture } from '../textures'
import { mergeBoxes } from './geometry'
import { Block, Dome, Inst, Palms, Plaque, Sign, type InstItem } from './parts'
import { QubaArea } from './Quba'
import { InstLod, useLayananLight } from '../haram/InstLod'
import { BusAt, Fleet, Prop, PropInst, Solid } from '../transit/Props'
import { dekatLobi, LIFT_MD, LOBI_MD, MEJA_MD, TANAMAN_MD, TIANG_MD, TROLI_MD } from '../../data/lobiJamaah'
import type { Mod } from '../haram/modules'
import { TamuMadinah } from '../hotel/TamuLobi'
import { HOME_H, homeDoor, hotelFacades } from '../transit/layananModules'

const CHUNK = 240
const STREAM_R = 560

// ---------- gedung kota: digabung per bagian (chunk) dan hanya dimuat di sekitar pemain ----------
interface Chunk { key: string; cx: number; cz: number; boxes: Bx[]; named: typeof NAMED }
function makeChunks(): Chunk[] {
  const map = new Map<string, Chunk>()
  const at = (x: number, z: number) => {
    const ix = Math.floor((x - M_WORLD.x0) / CHUNK), iz = Math.floor((z - M_WORLD.z0) / CHUNK), key = `${ix},${iz}`
    let c = map.get(key)
    if (!c) { c = { key, cx: M_WORLD.x0 + (ix + 0.5) * CHUNK, cz: M_WORLD.z0 + (iz + 0.5) * CHUNK, boxes: [], named: [] }; map.set(key, c) }
    return c
  }
  for (const b of cityBlocks()) at(b.x, b.z).boxes.push(b)
  for (const n of NAMED) {
    const [w, d] = NAMED_SIZE[n.kind], c = at(n.x, n.z)
    c.boxes.push({ x: n.x, z: n.z, w, d, h: n.h, color: n.kind === 'hotel' ? '#d6c8a8' : '#f1ece0' })
    c.named.push(n)
  }
  return [...map.values()]
}

function ChunkMesh({ c, wallMat, roofMat }: { c: Chunk; wallMat: THREE.Material; roofMat: THREE.Material }) {
  const geo = useMemo(() => mergeBoxes(c.boxes), [c])
  useEffect(() => () => { geo.walls.dispose(); geo.roofs.dispose() }, [geo])
  return (
    <RigidBody type="fixed" colliders={false}>
      {c.boxes.map((b, i) => <CuboidCollider key={i} args={[b.w / 2, 4, b.d / 2]} position={[b.x, 4, b.z]} />)}
      <mesh geometry={geo.walls} material={wallMat} castShadow receiveShadow />
      <mesh geometry={geo.roofs} material={roofMat} receiveShadow />
      {c.named.map((n) => n.kind === 'hotel'
        ? <Sign key={n.name} lines={[n.name]} position={[n.x, n.h + 4, n.z]} width={Math.min(26, 8 + n.name.length * 0.8)} />
        : <group key={n.name}><Dome at={[n.x, n.z]} y={n.h} r={5} /><Sign lines={[n.name]} position={[n.x, n.h + 9, n.z]} width={12} /></group>)}
    </RigidBody>
  )
}

function Buildings({ night }: { night: boolean }) {
  const chunks = useMemo(makeChunks, [])
  const wallMat = useMemo(() => new THREE.MeshStandardMaterial({ map: facadeTexture(), emissiveMap: facadeLights(), emissive: new THREE.Color('#ffd9a0'), emissiveIntensity: 0, vertexColors: true, roughness: 0.5, userData: { brick: true } }), [])
  const roofMat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), [])
  useEffect(() => { wallMat.emissiveIntensity = night ? 1.1 : 0 }, [night, wallMat])
  const [near, setNear] = useState('')
  const timer = useRef(1)
  useFrame((_, dt) => {
    timer.current += dt
    if (timer.current < 0.5) return
    timer.current = 0
    const keys = chunks.filter((c) => Math.hypot(c.cx - playerPos.x, c.cz - playerPos.z) < STREAM_R).map((c) => c.key).join(';')
    if (keys !== near) setNear(keys)
  })
  const visible = useMemo(() => new Set(near.split(';')), [near])
  return <>{chunks.filter((c) => visible.has(c.key)).map((c) => <ChunkMesh key={c.key} c={c} wallMat={wallMat} roofMat={roofMat} />)}</>
}

// ---------- jalan, trotoar, zebra cross ----------
function Roads() {
  const tex = useMemo(() => ROADS.map((r) => { const t = roadTexture(); const len = r.along === 'x' ? r.r.x1 - r.r.x0 : r.r.z1 - r.r.z0; t.repeat.set(len / 20, 1); return t }), [])
  const zebra = useMemo(() => CROSSWALKS.map((c) => { const t = zebraTexture(); t.repeat.set(1, c.len / 1.6); return t }), [])
  return (
    <>
      {ROADS.map((r, i) => {
        const len = r.along === 'x' ? r.r.x1 - r.r.x0 : r.r.z1 - r.r.z0, wid = r.along === 'x' ? r.r.z1 - r.r.z0 : r.r.x1 - r.r.x0
        const cx = (r.r.x0 + r.r.x1) / 2, cz = (r.r.z0 + r.r.z1) / 2, ry = r.along === 'x' ? 0 : Math.PI / 2
        return (
          <group key={r.name} position={[cx, 0, cz]} rotation={[0, ry, 0]}>
            <mesh position={[0, 0.045 + i * 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[len, wid + 10]} /><meshStandardMaterial color="#b9b2a2" roughness={0.9} /></mesh>
            <mesh position={[0, 0.07 + i * 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[len, wid]} /><meshStandardMaterial map={tex[i]} roughness={0.95} /></mesh>
          </group>
        )
      })}
      {CROSSWALKS.map((c, i) => (
        <mesh key={i} position={[c.x, 0.11, c.z]} rotation={[-Math.PI / 2, 0, c.across === 'x' ? Math.PI / 2 : 0]}>
          <planeGeometry args={[6, c.len]} /><meshStandardMaterial map={zebra[i]} roughness={0.9} />
        </mesh>
      ))}
    </>
  )
}

// ---------- kendaraan (mengikuti rute tetap, tanpa tabrakan) ----------
function Traffic({ count }: { count: number }) {
  const cars = useMemo(() => {
    let s = 5
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    const tones = ['#f3f3ef', '#ffffff', '#d8d8d2', '#5a6a86', '#8a8f96', '#c9b27a']
    return Array.from({ length: count }, (_, i) => {
      const road = ROADS[[0, 0, 1, 1, 2, 3, 5, 6, 6][i % 9]], dir = i % 2 ? 1 : -1, x = road.along === 'x'
      const len = x ? road.r.x1 - road.r.x0 : road.r.z1 - road.r.z0, wid = x ? road.r.z1 - road.r.z0 : road.r.x1 - road.r.x0, bus = i % 5 === 0
      // depan kendaraan menghadap −x sebelum diputar
      return { road, dir, len, lane: dir * wid * 0.25, t: r() * len, v: 7 + r() * 5, bus, p: [0, 0, 0] as [number, number, number], ry: x ? (dir > 0 ? Math.PI : 0) : (dir * Math.PI) / 2, c: bus ? '#ffffff' : tones[Math.floor(r() * tones.length)] }
    })
  }, [count])
  const step = useCallback((dt: number) => cars.forEach((k) => {
    k.t = (k.t + k.dir * k.v * dt + k.len) % k.len
    const r = k.road.r
    if (k.road.along === 'x') { k.p[0] = r.x0 + k.t; k.p[2] = (r.z0 + r.z1) / 2 + k.lane } else { k.p[0] = (r.x0 + r.x1) / 2 - k.lane; k.p[2] = r.z0 + k.t }
  }), [cars])
  return <Fleet list={cars} step={step} />
}

// ---------- pejalan kaki ----------
const PATHS: [number, number, number, number][] = [
  [-300, 174, 300, 174], [-300, 206, 300, 206], [0, 118, 0, 20], [-300, 6, 300, 6], [-200, 36, 200, 36],
  [-90, 100, -90, -30], [240, 150, 240, 20], [-260, 150, 260, 150], [-21, 204, -21, 150], [-220, -100, -220, -380], [230, -100, 230, -380],
]
function Walkers({ count }: { count: number }) {
  const fig = useRef<FiguresHandle>(null)
  const people = useMemo(() => Array.from({ length: count }, (_, i) => {
    const p = PATHS[i % PATHS.length], len = Math.hypot(p[2] - p[0], p[3] - p[1])
    return { p, len, t: Math.random() * len, dir: i % 2 ? 1 : -1, v: 1 + Math.random() * 0.6, off: (Math.random() - 0.5) * 5, bob: Math.random() * 6 }
  }), [count])
  useFrame((state, dt) => {
    const f = fig.current
    if (!f) return
    const time = state.clock.elapsedTime
    people.forEach((p, i) => {
      p.t += p.dir * p.v * dt
      if (p.t > p.len) { p.t = p.len; p.dir = -1 } else if (p.t < 0) { p.t = 0; p.dir = 1 }
      const k = p.t / p.len, ux = (p.p[2] - p.p[0]) / p.len, uz = (p.p[3] - p.p[1]) / p.len, ph = time * 5 + p.bob
      f.set(i, p.p[0] + (p.p[2] - p.p[0]) * k - uz * p.off * p.dir, Math.abs(Math.sin(ph)) * 0.03, p.p[1] + (p.p[3] - p.p[1]) * k + ux * p.off * p.dir, Math.atan2(ux * p.dir, uz * p.dir), ph)
    })
    f.commit()
  })
  return <Figures ref={fig} count={count} ctx="city" seed={4} />
}

// ---------- hotel pemain: menara + lobi yang bisa dimasuki ----------
/** tanpa tekstur batu (render/stoneStyle.ts) */
const POLOS = { noBrick: true }
const LOBI_H = 4.2
const SOFA_LOBI: Mod[] = LOBI_MD.sofa.map(([x, z, ry]) => ({ p: [x, 0, z], ry, s: [0.98, 1, 1] }))
const MEJA_LOBI: Mod[] = MEJA_MD.map(([x, z, w, d]) => ({ p: [x, 0, z], s: [w, 0.45, d] }))
const TANAMAN_LOBI: Mod[] = TANAMAN_MD.map(([x, z], i) => ({ p: [x, 0, z], ry: i * 1.7 }))
const TROLI_LOBI: Mod[] = TROLI_MD.map(([x, z]) => ({ p: [x, 0, z], ry: Math.PI / 2 }))
/** tiang lobi: alas, badan, dan kepala */
const TIANG_LOBI: InstItem[] = TIANG_MD.flatMap(([x, z]) => [{ p: [x, 0.35, z], s: [0.86, 0.7, 0.86], c: '#6b4a2a' }, { p: [x, LOBI_H / 2, z], s: [0.68, LOBI_H, 0.68], c: '#efe4cb' }, { p: [x, LOBI_H - 0.2, z], s: [0.9, 0.24, 0.9], c: '#d4a646' }, { p: [x, 0.74, z], s: [0.8, 0.07, 0.8], c: '#d4a646' }] as InstItem[])
/** permadani di ruang tamu, di depan resepsionis, dan jalur dari pintu */
const PERMADANI: InstItem[] = [[-6, 220, 7, 6.4, '#7a2630'], [-37.6, 220, 7, 6.6, '#7a2630'], [-43.2, 232.5, 4, 6.6, '#0E4F45'], [-17.3, 247.4, 14.4, 4.4, '#7a2630'], [-34, 238, 10, 3.6, '#0E4F45'], [-21, 218.4, 4.6, 12, '#0E4F45'], [1.6, 245.6, 4, 6.4, '#0E4F45']]
  .flatMap(([x, z, w, d, c]) => [{ p: [x, 0.07, z], s: [w, 0.02, d], c: '#c9a45a' }, { p: [x, 0.075, z], s: [(w as number) - 0.4, 0.02, (d as number) - 0.4], c }] as InstItem[])
/** lampu plafon bundar */
const LAMPU_LOBI: InstItem[] = [217, 224, 231, 238, 245].flatMap((z) => [-41, -33.7, -21, -8.2, 0].map((x) => ({ p: [x, LOBI_H - 0.08, z] as [number, number, number] })))
/** meja terima tamu: daun meja dan panel depan */
const RIAS_MEJA: InstItem[] = [{ p: [-34, 1.14, 241], s: [8.3, 0.08, 1.6], c: '#d4a646' }, { p: [-34, 0.55, 240.27], s: [7.6, 0.5, 0.06], c: '#0E4F45' }, { p: [-34, 2.1, 249.7], s: [11, 3.4, 0.1], c: '#4a3320' }, ...[-36.9, -34, -31.1].map((x) => ({ p: [x + 0.55, 1.36, 241.2], s: [0.5, 0.34, 0.04], c: '#14181c' } as InstItem))]
function HomeHotel({ crowd, night }: { crowd: number; night: boolean }) {
  const door = useMemo(homeDoor, []), isi = useRef<THREE.Group>(null)
  // dari luar isi lobi tidak terlihat, jadi hanya digambar bila pemain di dalam atau di depan pintunya
  useFrame(() => { if (isi.current) isi.current.visible = dekatLobi(playerPos.x, playerPos.z) })
  const w = HOME.x1 - HOME.x0, d = HOME.z1 - HOME.z0, cx = (HOME.x0 + HOME.x1) / 2, cz = (HOME.z0 + HOME.z1) / 2, H = LOBI_H
  const dl = HOME_DOOR.x - HOME_DOOR.half - HOME.x0, dr = HOME.x1 - (HOME_DOOR.x + HOME_DOOR.half)
  // lampu plafon tidak menerangi benda (menambah lampu memperlambat seluruh kota), jadi langit-langit dan dinding dibuat sedikit bercahaya
  const wall = <meshStandardMaterial color="#efe6d2" roughness={0.8} emissive="#ffe2b0" emissiveIntensity={night ? 0.2 : 0.04} userData={POLOS} />
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {/* dinding keliling dengan celah pintu di sisi utara */}
        <CuboidCollider args={[dl / 2, 3, 0.4]} position={[HOME.x0 + dl / 2, 3, HOME.z0]} />
        <CuboidCollider args={[dr / 2, 3, 0.4]} position={[HOME.x1 - dr / 2, 3, HOME.z0]} />
        <CuboidCollider args={[w / 2, 3, 0.4]} position={[cx, 3, HOME.z1]} />
        <CuboidCollider args={[0.4, 3, d / 2]} position={[HOME.x0, 3, cz]} />
        <CuboidCollider args={[0.4, 3, d / 2]} position={[HOME.x1, 3, cz]} />
        {/* meja resepsionis dan sofa */}
        <Block x={-34} z={241} w={8} d={1.4} h={1.1} color="#6b4a2a" />
        {LOBI_MD.benda.slice(1).map(([x, z, w, d]) => <Solid key={`${x},${z}`} x={x} z={z} w={w} d={d} />)}
        {[-5.4, -3.6, 3.6, 5.4].map((dx) => <CuboidCollider key={dx} args={[0.42, 2.4, 0.42]} position={[HOME_DOOR.x + dx, 2.4, HOME.z0 - 4.6]} />)}
      </RigidBody>
      {/* menara hotel: dari dalam tidak tergambar, sehingga lobi terlihat */}
      <mesh position={[cx, HOME_H / 2, cz]}><boxGeometry args={[w, HOME_H, d]} /><meshStandardMaterial color="#d2c3a0" roughness={0.75} /></mesh>
      <mesh position={[HOME_DOOR.x, 1.7, HOME.z0 - 0.06]} rotation={[0, Math.PI, 0]}><planeGeometry args={[HOME_DOOR.half * 2, 3.4]} /><meshStandardMaterial color="#2a2118" roughness={0.6} /></mesh>
      <Plaque lines={['HOTEL JAMAAH', 'فندق']} position={[HOME_DOOR.x, 7.6, HOME.z0 - 1.1]} ry={Math.PI} width={10} />
      <InstLod name="hotel_pintu" items={door} shadow />
      <group ref={isi}>
        <PropInst name="prb_sofa" items={SOFA_LOBI} c="#5b87a8" />
        <PropInst name="prb_meja" items={MEJA_LOBI} />
        <PropInst name="prb_tanaman" items={TANAMAN_LOBI} />
        <PropInst name="prb_troli_hotel" items={TROLI_LOBI} />
        {['#b05a4a', '#3f5a72', '#2f6b46'].map((c, i) => <Prop key={c} name="prb_koper" p={[TROLI_MD[i][0], 0.25, TROLI_MD[i][1]]} c={c} />)}
        <Inst items={TIANG_LOBI}><boxGeometry /><meshStandardMaterial roughness={0.6} userData={POLOS} /></Inst>
        <Inst items={PERMADANI} shadow={false}><boxGeometry /><meshStandardMaterial roughness={0.95} userData={POLOS} /></Inst>
        <Inst items={LAMPU_LOBI} shadow={false}><cylinderGeometry args={[0.5, 0.4, 0.14, 18]} /><meshBasicMaterial color="#fff4d2" /></Inst>
        <Inst items={RIAS_MEJA} shadow={false}><boxGeometry /><meshStandardMaterial roughness={0.5} userData={POLOS} /></Inst>
        {LIFT_MD.map((z) => <Prop key={z} name="prb_lift" p={[HOME.x1 - 0.2, 0, z]} ry={-Math.PI / 2} />)}
      </group>
      <TamuMadinah crowd={crowd} />
      {/* interior lobi: bidang menghadap ke dalam */}
      <mesh position={[cx, 0.06, cz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[w, d]} /><meshStandardMaterial color="#e9dcc0" roughness={0.35} /></mesh>
      <mesh position={[cx, H, cz]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[w, d]} /><meshStandardMaterial color="#f6f1e4" roughness={1} emissive="#ffe9c4" emissiveIntensity={night ? 0.32 : 0.12} userData={POLOS} /></mesh>
      <mesh position={[HOME.x0 + dl / 2, H / 2, HOME.z0 + 0.1]}><planeGeometry args={[dl, H]} />{wall}</mesh>
      <mesh position={[HOME.x1 - dr / 2, H / 2, HOME.z0 + 0.1]}><planeGeometry args={[dr, H]} />{wall}</mesh>
      <mesh position={[cx, H / 2, HOME.z1 - 0.1]} rotation={[0, Math.PI, 0]}><planeGeometry args={[w, H]} />{wall}</mesh>
      <mesh position={[HOME.x0 + 0.1, H / 2, cz]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[d, H]} />{wall}</mesh>
      <mesh position={[HOME.x1 - 0.1, H / 2, cz]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[d, H]} />{wall}</mesh>
      {/* panel kayu setinggi pinggang dengan lis emas */}
      {([[HOME.x0 + dl / 2, HOME.z0 + 0.12, 0, dl], [HOME.x1 - dr / 2, HOME.z0 + 0.12, 0, dr], [cx, HOME.z1 - 0.12, Math.PI, w], [HOME.x0 + 0.12, cz, Math.PI / 2, d], [HOME.x1 - 0.12, cz, -Math.PI / 2, d]] as const).map(([x, z, ry, l]) => (
        <group key={`${x},${z}`} position={[x, 0, z]} rotation={[0, ry, 0]}>
          <mesh position={[0, 0.6, 0]}><planeGeometry args={[l, 1.1]} /><meshStandardMaterial color="#7a5634" roughness={0.6} userData={POLOS} /></mesh>
          <mesh position={[0, 1.18, 0.005]}><planeGeometry args={[l, 0.06]} /><meshStandardMaterial color="#d4a646" roughness={0.4} userData={POLOS} /></mesh>
        </group>
      ))}
      <Plaque lines={['RESEPSIONIS']} position={[-34, 2.9, HOME.z1 - 0.4]} ry={Math.PI} width={6} />
      <Plaque lines={['LIFT']} position={[HOME.x1 - 0.25, 3.3, 245.6]} ry={-Math.PI / 2} width={2.4} />
    </>
  )
}

const SHOPS: [number, string][] = [[-81, 'Toko Kurma'], [-128, 'Minimarket'], [-186, 'Rumah Makan Indonesia'], [-232, 'Oleh-oleh & Sajadah'], [50, 'Restoran'], [120, 'Toko Parfum']]

export function City({ night, crowd }: { night: boolean; crowd: number }) {
  const W = { w: M_WORLD.x1 - M_WORLD.x0, d: M_WORLD.z1 - M_WORLD.z0, cx: (M_WORLD.x0 + M_WORLD.x1) / 2, cz: (M_WORLD.z0 + M_WORLD.z1) / 2 }
  useLayananLight(night)
  const hotels = useMemo(hotelFacades, [])
  const lamps = useMemo<Pt[]>(() => {
    const out: Pt[] = []
    for (let x = -520; x <= 640; x += 40) { out.push([x, 177], [x, 203]) }
    for (let z = -400; z <= 420; z += 50) { out.push([-349, z], [333, z]) }
    return out
  }, [])
  const lampPoles = useMemo<InstItem[]>(() => lamps.map(([x, z]) => ({ p: [x, 4.5, z] })), [lamps])
  const lampBulbs = useMemo<InstItem[]>(() => lamps.map(([x, z]) => ({ p: [x, 9.2, z] })), [lamps])
  const palms = useMemo<Pt[]>(() => {
    const out: Pt[] = []
    for (let x = -310; x <= 310; x += 28) if (Math.abs(x) > 12 && Math.abs(x - 240) > 12) out.push([x, 134])
    for (let x = -300; x <= 300; x += 60) out.push([x, 172])
    return out
  }, [])
  const graves = useMemo<InstItem[]>(() => {
    let s = 9
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    return Array.from({ length: 260 }, (): InstItem => ({ p: [BAQI.x0 + 12 + r() * (BAQI.x1 - BAQI.x0 - 24), 0.2, BAQI.z0 + 12 + r() * (BAQI.z1 - BAQI.z0 - 24)] }))
  }, [])
  const bw = BAQI.x1 - BAQI.x0, bd = BAQI.z1 - BAQI.z0, bcx = (BAQI.x0 + BAQI.x1) / 2, bcz = (BAQI.z0 + BAQI.z1) / 2

  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[W.w / 2, 0.5, W.d / 2]} position={[W.cx, -0.5, W.cz]} />
        <CuboidCollider args={[W.w / 2, 10, 1]} position={[W.cx, 10, M_WORLD.z0 - 1]} />
        <CuboidCollider args={[W.w / 2, 10, 1]} position={[W.cx, 10, M_WORLD.z1 + 1]} />
        <CuboidCollider args={[1, 10, W.d / 2]} position={[M_WORLD.x0 - 1, 10, W.cz]} />
        <CuboidCollider args={[1, 10, W.d / 2]} position={[M_WORLD.x1 + 1, 10, W.cz]} />
        <mesh position={[W.cx, 0, W.cz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[W.w + 3000, W.d + 3000]} /><meshStandardMaterial color="#c6baa0" roughness={1} /></mesh>

        {/* Baqi': berdinding, dikunjungi sampai pintunya */}
        <CuboidCollider args={[bw / 2, 3, bd / 2]} position={[bcx, 3, bcz]} />
        <mesh position={[bcx, 0.06, bcz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[bw, bd]} /><meshStandardMaterial color="#b9a680" roughness={1} /></mesh>
        {[[bcx, BAQI.z0, bw, 0.8], [bcx, BAQI.z1, bw, 0.8], [BAQI.x0, bcz, 0.8, bd], [BAQI.x1, bcz, 0.8, bd]].map(([x, z, w, d], i) => (
          <mesh key={i} position={[x, 1.4, z]} castShadow><boxGeometry args={[w, 2.8, d]} /><meshStandardMaterial color="#e6ddc6" roughness={0.8} /></mesh>
        ))}
        <mesh position={[BAQI.x0 - 0.5, 2.4, 6]} castShadow><boxGeometry args={[1.6, 4.8, 12]} /><meshStandardMaterial color="#efe7d4" roughness={0.7} /></mesh>

        {/* halte bus ziarah dan bus yang menunggu */}
        <BusAt x={254} z={172} solid />
        {/* tempat wudhu dan toilet */}
        <Block x={-200} z={165} w={14} d={8} h={4} color="#e9e4d6" />
        <Block x={120} z={170} w={14} d={7} h={4} color="#e9e4d6" />
      </RigidBody>

      <Roads />
      <Buildings night={night} />
      <InstLod name="hotel_petak" items={hotels.petak} />
      <InstLod name="hotel_toko" items={hotels.toko} />
      <InstLod name="hotel_mahkota" items={hotels.mahkota} />
      <HomeHotel crowd={crowd} night={night} />
      <Traffic count={40} />
      <QubaArea night={night} crowd={crowd} />
      <Walkers count={Math.round(crowd * 0.9)} />
      <Palms list={palms} />

      <Inst items={graves} shadow={false}><boxGeometry args={[0.5, 0.4, 0.9]} /><meshStandardMaterial color="#7c6a4b" roughness={1} /></Inst>
      <Inst items={lampPoles}><cylinderGeometry args={[0.12, 0.18, 9, 6]} /><meshStandardMaterial color="#4a4a4e" /></Inst>
      <Inst items={lampBulbs} shadow={false}><sphereGeometry args={[0.45, 6, 4]} /><meshStandardMaterial color="#f3efdc" emissive="#ffe9a0" emissiveIntensity={night ? 2.4 : 0} /></Inst>

      <mesh position={[BUS_STOP[0], 3, BUS_STOP[1] + 4.5]}><boxGeometry args={[9, 0.2, 2.6]} /><meshStandardMaterial color="#3f5a72" /></mesh>
      {[-4, 4].map((dx) => <mesh key={dx} position={[BUS_STOP[0] + dx, 1.5, BUS_STOP[1] + 5.5]}><cylinderGeometry args={[0.08, 0.08, 3, 6]} /><meshStandardMaterial color="#4a4a4e" /></mesh>)}
      <Sign lines={['HALTE BUS ZIARAH', 'Shazah']} position={[BUS_STOP[0], 6, BUS_STOP[1] + 4.5]} width={9} />
      <Sign lines={["BAQI' AL-GHARQAD", 'بقيع الغرقد']} position={[BAQI.x0 + 2, 8, 6]} width={12} />
      <Sign lines={['Wudhu & toilet']} position={[-200, 6, 165]} width={7} />
      <Sign lines={['Wudhu & toilet']} position={[120, 6, 170]} width={7} />
      {SHOPS.map(([x, name]) => (
        <group key={name}>
          <Plaque lines={[name]} position={[x, 4.6, 209.6]} ry={Math.PI} width={Math.min(16, 5 + name.length * 0.55)} />
        </group>
      ))}
      {ROADS.filter((r) => r.verified).map((r) => (
        <Sign key={r.name} lines={[r.name]} position={r.along === 'x' ? [Math.max(r.r.x0 + 60, Math.min(r.r.x1 - 60, 60)), 5, r.r.z1 + 3] : [r.r.x1 + 3, 5, r.r.z1 - 40]} width={12} />
      ))}
      <Sign lines={['MASJID NABAWI', 'المسجد النبوي']} position={[0, 20, PLAZA.z1 - 60]} width={22} />
    </>
  )
}
