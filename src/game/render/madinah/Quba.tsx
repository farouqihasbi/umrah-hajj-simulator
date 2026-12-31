'use client'
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Figures, type FiguresHandle } from '../people/Figures'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { AVENUE, AVENUE_LENGTH, AVENUE_WIDTH, HIJRAH, BALKON, LEMARI, QB, QUBA_BUS, QUBA_CARPET, QUBA_DOOR_F, QUBA_FLOOR, QUBA_GATE, QUBA_PIER, QUBA_PLAZA, QUBA_SCREENS, QUBA_WALL, QUBA_WALLS, guideSpot, qubaFloor, qubaPiers, qubaSitters, qrow, qx, qz, solidRuns, type Pt } from '../../config/madinah'
import { playerPos } from '../../input/input'
import { Character } from '../Character'
import { BusAt, Fleet, type Ride } from '../transit/Props'
import { MUTAWWIF_LOOK } from '../people/look'
import { graniteTexture, marbleTexture } from '../textures'
import { kotakLuar } from '../../config/qubaLuar'
import { QubaDalam, QubaLantai } from './QubaDalam'
import { QubaLuar } from './QubaLuar'
import { InstLod, useQubaLight } from '../haram/InstLod'
import { AreaSign, ScreenColliders, Seated } from './NabawiParts'
import { Block, Inst, Palms, Plaque, Sign, type InstItem } from './parts'
import { KAWAT, LAMP_Y, QUBA_LAMPS, balkonSlabs, qubaDalamMods, qubaMods, qubaSlabs, type QubaModName, type Slab } from './qubaModules'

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
      <Inst items={lampBulbs} shadow={false}><sphereGeometry args={[0.35, 6, 4]} /><meshStandardMaterial color="#f3efdc" emissive="#ffe9a0" emissiveIntensity={night ? 2.4 : 0} /></Inst>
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

/** kotak-kotak dinding dan atap sebagai satu bentuk; UV memakai ukuran sebenarnya (1,6 m per ulangan) supaya butir batunya sama besar di mana-mana */
function slabGeometry(list: Slab[]) {
  const COLOR = { granit: '#ffffff', plester: '#ded9cf', putih: '#f6f4ee' }
  const p: number[] = [], n: number[] = [], u: number[] = [], c: number[] = [], idx: number[] = [], col = new THREE.Color()
  for (const s of list) {
    const x0 = s.x - s.w / 2, x1 = s.x + s.w / 2, z0 = s.z - s.d / 2, z1 = s.z + s.d / 2, { y0, y1 } = s
    col.set(COLOR[s.c])
    const quad = (q: number[][], nx: number, ny: number, nz: number) => { const b = p.length / 3; for (const v of q) { p.push(...v); n.push(nx, ny, nz); u.push((nx ? v[2] : v[0]) / 1.6, (ny ? v[2] : v[1]) / 1.6); c.push(col.r, col.g, col.b) } idx.push(b, b + 1, b + 2, b, b + 2, b + 3) }
    quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], 0, 0, 1); quad([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], 0, 0, -1)
    quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], 1, 0, 0); quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], -1, 0, 0)
    quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], 0, 1, 0); if (y0 > 0) quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], 0, -1, 0)
  }
  const g = new THREE.BufferGeometry()
  for (const [k, a, size] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2], ['color', c, 3]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(a, size))
  g.setIndex(idx); return g
}

const isStone = (s: Slab) => s.c === 'granit'
/** bangunan 1986: kisi tiang, lengkung, kubah berpendentif, dan isi ruangannya (QubaDalam.tsx). Yang menjatuhkan bayangan cukup kulit luarnya (QubaLuar.tsx); isi ruangan memakai cahaya yang sudah dihitung di Blender */
function QubaBuilding({ night }: { night: boolean }) {
  useQubaLight(night)
  const mods = useMemo(qubaMods, [])
  const [stone, plain, balkon] = useMemo(() => { const l = qubaSlabs(); return [slabGeometry(l.filter(isStone)), slabGeometry(l.filter((s) => !isStone(s))), slabGeometry(balkonSlabs())] }, [])
  const granite = useMemo(graniteTexture, [])
  const rods = useMemo<InstItem[]>(() => QUBA_LAMPS.map((l) => ({ p: [qx(l.x), (LAMP_Y + l.top) / 2, qz(l.d)], s: [1, l.top - LAMP_Y, 1] })), [])
  const kawat = useMemo<InstItem[]>(() => KAWAT.d.map((d) => ({ p: [qx(0), KAWAT.y, qz(d)], s: [KAWAT.panjang, 1, 1] })), [])
  return (
    <>
      <mesh geometry={stone} castShadow receiveShadow><meshStandardMaterial map={granite} vertexColors roughness={0.45} userData={{ noBrick: true }} /></mesh>
      <mesh geometry={plain} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.7} userData={{ noBrick: true }} /></mesh>
      {/* langit-langit di bawah balkon ikut terang oleh lampu gantungnya */}
      <mesh geometry={balkon} receiveShadow><meshStandardMaterial vertexColors roughness={0.7} emissive="#ffecd0" emissiveIntensity={night ? 0.2 : 0.26} userData={{ noBrick: true }} /></mesh>
      <Inst items={kawat} shadow={false}><boxGeometry args={[1, 0.014, 0.014]} /><meshStandardMaterial color="#c4c7ca" roughness={0.5} /></Inst>
      {(Object.keys(mods) as QubaModName[]).map((k) => <InstLod key={k} name={k} items={mods[k]} shadow={false} />)}
      <QubaDalam night={night} />
      <Inst items={rods} shadow={false}><cylinderGeometry args={[0.025, 0.025, 1, 5]} /><meshStandardMaterial color="#c9a24a" metalness={0.6} roughness={0.35} /></Inst>
    </>
  )
}

/** tabrakan bangunan dan perabot tetapnya */
function QubaColliders() {
  const piers = useMemo(qubaPiers, []), walls = useMemo(() => QUBA_WALLS.flatMap((s) => solidRuns(s, QUBA_GATE.half)), []), mods = useMemo(qubaMods, []), isi = useMemo(qubaDalamMods, [])
  const wq = qz(QUBA_WALL.qibla - QUBA_WALL.qiblaT / 2), t = QUBA_WALL.t / 2
  return (
    <>
      {walls.map(({ a, b }, i) => <CuboidCollider key={i} args={[Math.abs(b[0] - a[0]) / 2 + t, QUBA_WALL.h / 2, Math.abs(b[1] - a[1]) / 2 + (a[1] === b[1] ? t : 0)]} position={[(a[0] + b[0]) / 2, QUBA_WALL.h / 2, (a[1] + b[1]) / 2]} />)}
      <CuboidCollider args={[QUBA_WALL.x, 4, QUBA_WALL.qiblaT / 2]} position={[640, 4, wq]} />
      {kotakLuar().map(([x, z, w, d], i) => <CuboidCollider key={i} args={[w, 5, d]} position={[x, 5, z]} />)}
      {piers.map(([x, z], i) => <CuboidCollider key={i} args={[QUBA_PIER, 2.5, QUBA_PIER]} position={[x, 2.5, z]} />)}
      {isi.qd_mimbar.map((m, i) => <CuboidCollider key={i} args={[0.75, 1.6, 1.75]} position={[m.p[0], 1.6, m.p[2] - 1.7]} />)}
      {mods.qb_lemari.map((m, i) => <CuboidCollider key={i} args={[1.2, 1.3, 0.3]} position={[m.p[0], 1.3, m.p[2]]} rotation={[0, m.ry ?? 0, 0]} />)}
      {isi.qd_lemari.map((m, i) => { const r = m.ry ?? 0, t = LEMARI.tebal / 2; return <CuboidCollider key={i} args={[LEMARI.lebar / 2, LEMARI.h / 2, t]} position={[m.p[0] + t * Math.sin(r), LEMARI.h / 2, m.p[2] + t * Math.cos(r)]} rotation={[0, r, 0]} /> })}
      {/* lantai balkon: hanya menahan kamera supaya tidak naik ke atasnya */}
      <CuboidCollider args={[BALKON.x, (BALKON.y1 - BALKON.y0) / 2, (BALKON.d1 - BALKON.d0) / 2]} position={[qx(0), (BALKON.y0 + BALKON.y1) / 2, qz((BALKON.d0 + BALKON.d1) / 2)]} />
    </>
  )
}

/** Masjid Quba: ruang shalat beratap di sisi kiblat, halaman dalam, serambi, empat menara, dan lingkungan sekitarnya */
function QubaMosque({ crowd, night }: { crowd: number; night: boolean }) {
  const speed = useRef(0)
  const marble = useMemo(() => { const t = marbleTexture(); t.repeat.set((QUBA_PLAZA.x1 - QUBA_PLAZA.x0) / 3, (QUBA_PLAZA.z1 - QUBA_PLAZA.z0) / 3); return t }, [])
  const C = QB.court
  const cars = useMemo<Ride[]>(() => Array.from({ length: 18 }, (_, i): Ride => ({ p: [712 + (i % 3) * 20, 0, 3044 + Math.floor(i / 3) * 14], ry: i % 2 ? Math.PI : 0, c: ['#f3f3ef', '#8a8f96', '#3a4a66', '#d8d8d2'][i % 4] })), [])
  const benches = useMemo<InstItem[]>(() => [[545, 3050], [545, 3090], [575, 3120], [600, 3012], [680, 3012], [700, 3140]].map(([x, z]) => ({ p: [x, 0.3, z] })), [])
  const men = useMemo(() => qubaSitters(Math.round(crowd * 0.15)), [crowd]), women = useMemo(() => qubaSitters(Math.round(crowd * 0.1), true), [crowd])
  const around = useMemo<Pt[]>(() => [[540, 3000], [540, 3030], [540, 3125], [760, 3000], [760, 3030], [760, 3125], [600, 3150], [680, 3150], [720, 3150], [585, 3000], [695, 3000]], [])
  const loop: Pt[] = [[565, 3070], [565, 3010], [720, 3010], [720, 3148], [565, 3148], [565, 3070]]

  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <QubaColliders />
        <ScreenColliders list={QUBA_SCREENS} />
        {/* rak alas kaki di serambi barat, papan informasi di tepi utara halaman */}
        {[4, 3].map((k) => <Block key={k} x={qx(-25.4)} z={qz(qrow(k))} w={0.8} d={4} h={1.4} color="#6b4a2a" />)}
        <Block x={qx(11.68)} z={C.z0 + 0.1} w={3.6} d={0.3} h={2.3} color="#3f5a72" />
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
      <QubaLantai />
      <mesh position={[735, 0.1, 3085]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[62, 98]} /><meshStandardMaterial color="#4a4d54" roughness={0.95} /></mesh>
      <QubaLuar night={night} />
      <Suspense fallback={null}><QubaBuilding night={night} /></Suspense>
      <pointLight position={[qx(-9), 6, qz(18)]} intensity={night ? 120 : 60} distance={45} decay={1.5} color="#ffe9c0" />
      <pointLight position={[qx(9), 6, qz(18)]} intensity={night ? 120 : 60} distance={45} decay={1.5} color="#ffe9c0" />
      <Fleet list={cars} />
      <Inst items={benches}><boxGeometry args={[2.2, 0.6, 0.7]} /><meshStandardMaterial color="#8a6a48" roughness={0.8} /></Inst>
      <Seated spots={men} y={QUBA_FLOOR.hall} seed={11} female={false} />
      <Seated spots={women} y={QUBA_FLOOR.hall} seed={12} female />
      <group position={[0, QUBA_FLOOR.hall, 0]}><InstLod name="nb_sekat" items={QUBA_SCREENS} shadow /></group>
      <AreaSign women at={QUBA_DOOR_F} />
      {/* di lengkung samping, supaya mihrab terlihat dari halaman lewat lengkung tengahnya */}
      <AreaSign at={[qx(-11.5), C.z1 - 0.6]} />
      <Palms list={around} />
      <PolyWalkers poly={loop} count={Math.round(crowd * 0.2)} />

      <Sign lines={['Rak alas kaki']} position={[qx(-25), 2.2, qz(qrow(3.5))]} width={2.6} />
      <Plaque lines={['Sejarah & keutamaan']} position={[qx(11.68), 1.5, C.z0 + 0.27]} width={3.2} />
      <Sign lines={['MASJID QUBA', 'مسجد قباء']} position={[qx(-17), 6, qz(108)]} width={9} />
      <Sign lines={['Gerbang barat']} position={[QB.x0 - 5, 4.6, QUBA_GATE.z + 6]} width={4.5} />
      <Sign lines={['Gerbang utara']} position={[646, 4.6, QB.z0 - 5]} width={4.5} />
      <Sign lines={['Gerbang timur']} position={[QB.x1 + 5, 4.6, QUBA_GATE.z + 6]} width={4.5} />
      <Sign lines={['Tempat wudhu & toilet']} position={[560, 7, 3018]} width={9} />
      <Sign lines={['Alun-alun Ar-Rihba']} position={[565, 5, 3090]} width={8} />
      <Sign lines={['Parkir']} position={[735, 5, 3040]} width={4} />
      <Sign lines={['HALTE BUS', 'Masjid Quba']} position={[QUBA_BUS[0], 5.5, QUBA_BUS[1] + 3]} width={7} />
      <Sign lines={["Bi'r Aris", 'Sumur Aris']} position={[585, 4, 3150]} width={6} />
      <Sign lines={['Lokasi rumah', 'Kultsum bin Al-Hidm']} position={[612, 4, 3144]} width={8} />
      {/* petugas masjid dan petugas kebersihan */}
      <group position={[qx(-24.2), QUBA_FLOOR.hall, QUBA_GATE.z + 4]} rotation={[0, -Math.PI / 2, 0]}><Character speed={speed} outfit="staff" /></group>
      <group position={[qx(-6), QUBA_FLOOR.court, 3084]}><Character speed={speed} outfit="staff" /></group>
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
      {near && <QubaMosque crowd={crowd} night={night} />}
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
