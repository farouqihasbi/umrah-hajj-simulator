'use client'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { CuboidCollider, CylinderCollider } from '@react-three/rapier'
import * as THREE from 'three'
import type { Pt } from '../../config/haram'
import { HAJI, HAJI_BOUNDS, type HajiZone } from '../../data/haji'
import { PRAY_POSE, prayDrop } from '../../data/haramPrayer'
import { JAMARAT, MINA_DALAM, type Rect5 } from '../../data/masyairOsm'
import { timeInfo } from '../../config/timeOfDay'
import { useGame } from '../../state/store'
import { InstLod, MASYAIR_URL } from '../haram/InstLod'
import type { Mod } from '../haram/modules'
import { Plaque, Sign } from '../madinah/parts'
import { deckTexture, groundTexture } from '../textures'
import { Figures, type FiguresHandle } from '../people/Figures'
import * as M from './modules'

/** kotak tabrakan berputar untuk tiap petak tenda */
function RectColliders({ rects, h = 2.5 }: { rects: Rect5[]; h?: number }) {
  return <>{rects.map(([x, z, L, W, ry], i) => <CuboidCollider key={i} args={[L / 2, h, W / 2]} position={[x, h, z]} rotation={[0, ry, 0]} />)}</>
}
/** dinding tabrakan mengikuti garis */
function RingColliders({ poly, h = 6 }: { poly: Pt[]; h?: number }) {
  return <>{poly.map((a, i) => { const b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return <CuboidCollider key={i} args={[L / 2 + 0.3, h, 0.8]} position={[(a[0] + b[0]) / 2, h, (a[1] + b[1]) / 2]} rotation={[0, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0]} /> })}</>
}
function Lamps({ list, zone }: { list: Mod[]; zone: HajiZone }) {
  const b = HAJI_BOUNDS[zone]
  return (
    <>
      <InstLod name="lampu_jalan" items={list} />
      {list.filter(({ p }) => p[0] > b.x0 && p[0] < b.x1 && p[2] > b.z0 && p[2] < b.z1).map(({ p }, i) => <CylinderCollider key={i} args={[3, 0.3]} position={[p[0], 3, p[2]]} />)}
    </>
  )
}
function GroupTent({ at }: { at: Pt }) {
  const items = useMemo(() => M.groupTent(at), [at])
  return (
    <>
      <InstLod name="tenda_arafah" items={items} shadow />
      <CuboidCollider args={[8.1, 3, 4.6]} position={[at[0], 3, at[1] - 9]} />
      <mesh position={[at[0], 3.75, at[1] - 4.3]}><boxGeometry args={[16.3, 0.35, 0.12]} /><meshStandardMaterial color="#D4A646" roughness={0.4} /></mesh>
      <Plaque lines={['TENDA ROMBONGAN']} position={[at[0] + 5.2, 2, at[1] - 4.2]} width={5} />
    </>
  )
}
/** papan batas kawasan di dekat halte, dengan warna yang dipakai di lapangan */
function Board({ name, lines }: { name: 'papan_mina' | 'papan_muzdalifah' | 'papan_arafah'; lines: string[] }) {
  const items = useMemo(M.board, []), [x, z] = M.BOARD_AT
  return <><InstLod name={name} items={items} /><Plaque lines={lines} position={[x, 6.5, z + 0.34]} width={5.6} /><CuboidCollider args={[3.8, 3, 0.3]} position={[x, 3, z]} /></>
}
/** jamaah diam: berdiri dan duduk. Kerumunan memakai model dan tingkat detail yang sama dengan Mataf */
function People({ zone }: { zone: HajiZone }) {
  const quality = useGame((s) => s.quality), n = quality === 'lite' ? 14 : quality === 'low' ? 24 : quality === 'medium' ? 48 : 80
  const list = useMemo(() => M.people(zone, n), [zone, n]), fig = useRef<FiguresHandle>(null), last = useRef<FiguresHandle | null>(null)
  useFrame(() => {
    const f = fig.current
    if (!f || f === last.current) return
    list.forEach(([x, z, ry, step], i) => { const q = step ? PRAY_POSE[step] : null; f.set(i, x, q ? prayDrop(q.leg, q.knee) : 0, z, ry, 0); if (q) f.pose(i, q) })
    f.commit(); last.current = f
  })
  return <Figures ref={fig} count={list.length} ctx="haram" seed={zone.length * 7} />
}
/** masjid dari petak dinding berlengkung, atap datar, kubah dan menara; dilihat dari luar */
function Mosque({ box, h, parts, lines, sign }: { box: M.Box4; h: number; parts: { towers: Mod[]; domes: Mod[] }; lines: string[]; sign: Pt }) {
  const walls = useMemo(() => M.mosqueWalls(box, h), [box, h]), cx = (box.x0 + box.x1) / 2, cz = (box.z0 + box.z1) / 2, w = box.x1 - box.x0, d = box.z1 - box.z0
  return (
    <>
      <CuboidCollider args={[w / 2, h / 2, d / 2]} position={[cx, h / 2, cz]} />
      <InstLod name="dinding_masjid" items={walls} shadow />
      <InstLod name="menara_masyair" items={parts.towers} shadow />
      <InstLod name="kubah_masyair" items={parts.domes} />
      {parts.towers.map(({ p, s }, i) => <CuboidCollider key={i} args={[2.7 * (s?.[0] ?? 1), 5, 2.7 * (s?.[0] ?? 1)]} position={[p[0], 5, p[2]]} />)}
      <mesh position={[cx, h - 0.15, cz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[w, d]} /><meshStandardMaterial color="#e9e3d4" roughness={0.8} /></mesh>
      <Sign lines={lines} position={[sign[0], h + 7, sign[1]]} width={15} />
    </>
  )
}
/** lempeng mendatar mengikuti garis denah, dengan lubang; permukaan atasnya di y */
function slab(poly: Pt[], y: number, thick: number, holes: Pt[] = []): THREE.BufferGeometry {
  const sh = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)))
  for (const [x, z] of holes) sh.holes.push(new THREE.Path().absellipse(x, -z, 12.95, 1.65, 0, Math.PI * 2, true) as THREE.Path)
  const g = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: false, curveSegments: 20 })
  g.rotateX(-Math.PI / 2); g.translate(0, y - thick, 0); return g
}

function Mina() {
  const near = useMemo(M.minaTents, []), far = useMemo(M.minaFar, [])
  return (
    <>
      <InstLod name="tenda" items={near} shadow />
      <InstLod name="tenda" items={far} />
      <RectColliders rects={MINA_DALAM} />
      <GroupTent at={HAJI.tent} />
      <Board name="papan_mina" lines={['MINA', 'منى']} />
    </>
  )
}

const NAMIRAH_SIGN: Pt = [80, -9], HARAM_SIGN: Pt = [-90, -53]
function Arafah() {
  const near = useMemo(M.arafahTents, []), far = useMemo(M.arafahFar, []), hill = useMemo(M.rahmahHill, []), poly = useMemo(M.rahmahPoly, []), parts = useMemo(M.namirah, []), trees = useMemo(M.trees, [])
  return (
    <>
      <InstLod name="jabal_rahmah" items={hill} shadow />
      <RingColliders poly={poly} />
      <Sign lines={['JABAL RAHMAH', 'جبل الرحمة']} position={[M.RAHMAH_AT[0], 84, M.RAHMAH_AT[1]]} width={26} />
      <Mosque box={M.NAMIRAH_BOX} h={M.NAMIRAH_H} parts={parts} lines={['MASJID NAMIRAH', 'مسجد نمرة']} sign={NAMIRAH_SIGN} />
      <InstLod name="tenda_arafah" items={near} shadow />
      <InstLod name="tenda_arafah" items={far} />
      <RectColliders rects={M.ARAFAH_BLOCKS} />
      <GroupTent at={HAJI.wukuf} />
      <InstLod name="pohon" items={trees} shadow />
      {M.TREES.map(([x, z], i) => <CylinderCollider key={i} args={[3, 0.3]} position={[x, 3, z]} />)}
      <Board name="papan_arafah" lines={['ARAFAH', 'عرفات']} />
    </>
  )
}

function Muzdalifah() {
  const mats = useMemo(M.mats, []), peb = useMemo(M.pebbles, []), parts = useMemo(M.haramMosque, [])
  return (
    <>
      <InstLod name="tikar" items={mats} />
      <InstLod name="kerikil" items={peb} />
      <Mosque box={M.HARAM_BOX} h={M.HARAM_H} parts={parts} lines={["MASJID MASY'ARIL HARAM", 'مسجد المشعر الحرام']} sign={HARAM_SIGN} />
      <Board name="papan_muzdalifah" lines={['MUZDALIFAH', 'مزدلفة']} />
    </>
  )
}

function Jamarat({ night }: { night: boolean }) {
  const d = useMemo(() => ({ jumrah: M.jumrahMods(), edges: M.deckEdges(), cols: M.columns(), colPts: [...M.columnPoints(), ...M.armPoints().filter(([x, z]) => x < HAJI_BOUNDS.jamarat.x1 && Math.abs(z) < HAJI_BOUNDS.jamarat.z1)], roofs: M.canopies(), poles: M.canopyPoles(), towers: M.towers(), arms: M.armEdges() }), [])
  const decks = useMemo(() => [...M.DECKS.map((y) => slab(JAMARAT.jembatan, y, 0.8, JAMARAT.jumrah)), ...JAMARAT.lengan.map((p) => slab(p, M.DECKS[1], 1.4))], [])
  const tex = useMemo(deckTexture, [])
  useEffect(() => () => { decks.forEach((g) => g.dispose()); tex.dispose() }, [decks, tex])
  return (
    <>
      <InstLod name="jumrah" items={d.jumrah} shadow />
      {JAMARAT.jumrah.map(([x, z], i) => <CylinderCollider key={i} args={[6, 8.6]} position={[x, 6, z]} />)}
      {JAMARAT.jumrah.flatMap(([x, z], i) => [-1, 1].map((s) => <CylinderCollider key={`${i}${s}`} args={[6, 6.6]} position={[x + s * 10.6, 6, z]} />))}
      <InstLod name="kolom" items={d.cols} />
      {d.colPts.map(([x, z], i) => <CylinderCollider key={i} args={[5, 1.35]} position={[x, 5, z]} />)}
      <InstLod name="tepi" items={d.edges} />
      <InstLod name="tepi" items={d.arms} />
      <InstLod name="kanopi" items={d.roofs} />
      <InstLod name="tiang_kanopi" items={d.poles} />
      <InstLod name="eskalator" items={d.towers} />
      {d.towers.map(({ p, s }, i) => <CylinderCollider key={i} args={[6, 19.6 * s![0]]} position={[p[0], 6, p[2]]} />)}
      {decks.map((g, i) => <mesh key={i} geometry={g} castShadow={i === 0} receiveShadow><meshStandardMaterial map={tex} color="#e2dfd8" emissiveMap={tex} emissive="#fff4e0" emissiveIntensity={night ? 0.3 : 0.2} roughness={0.85} userData={{ noBrick: true }} /></mesh>)}
      {HAJI.pillars.map(([x, z, name, ar]) => <Plaque key={name} lines={[name, ar]} position={[x, 8, z + 1.95]} width={9} />)}
    </>
  )
}

const GROUND: Record<HajiZone, string> = { mina: '#a9a49a', arafah: '#c4b592', muzdalifah: '#b3a07f', jamarat: '#b4b0a7' }
/** kawasan haji. Denah tenda Mina, jembatan Jamarat dan kaki Jabal Rahmah dari peta OSM; tata letak lainnya estimasi (docs/UKURAN.md) */
export function Masyair({ zone }: { zone: HajiZone }) {
  const tod = useGame((s) => s.tod), night = timeInfo(tod).lamps, { materials } = useGLTF(MASYAIR_URL), ground = useMemo(() => groundTexture(zone === 'mina' || zone === 'jamarat'), [zone])
  useEffect(() => () => ground.dispose(), [ground])
  useEffect(() => { (materials.cahaya as THREE.MeshStandardMaterial).emissiveIntensity = night ? 2.2 : 0.5 }, [materials, night])
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[4000, 4000, 24, 24]} /><meshStandardMaterial map={ground} color={GROUND[zone]} roughness={0.95} userData={{ noBrick: true }} /></mesh>
      {/* malam: kawasan disinari lampu sorot; cahaya sebar murah menggantikan puluhan lampu */}
      {night && <hemisphereLight args={['#ffe9c4', '#8a7350', 1.1]} />}
      <InstLod name="gunung" items={M.HILLS[zone]} />
      <Lamps list={M.LAMPS[zone]} zone={zone} />
      {zone === 'mina' ? <Mina /> : zone === 'arafah' ? <Arafah /> : zone === 'muzdalifah' ? <Muzdalifah /> : <Jamarat night={night} />}
      <People zone={zone} />
    </>
  )
}
