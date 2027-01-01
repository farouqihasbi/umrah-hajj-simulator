'use client'
import { Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CuboidCollider, CylinderCollider, RigidBody, TrimeshCollider } from '@react-three/rapier'
import { MAIN_OUTER, MATAF_POLY, distPoly, type Pt } from '../../config/haram'
import { inBasemenFahd } from '../../config/basemenFahd'
import { SLAB_T } from '../../config/haramStairs'
import { BASEMENT_CEIL, BASEMENT_H, WORLD_RECT, groundHoles, hallHoles, inBasement, inCorridor } from '../../config/lantaiMataf'
import { jamaahLorong, type Duduk } from '../../config/lorongBawah'
import { MATAF_Y } from '../../config/turunMataf'
import { WORLD } from '../../config/world'
import { lorongColumns, wallBays, wellSides } from '../../data/lantaiMataf'
import { PRAY_POSE } from '../../data/haramPrayer'
import { useGame } from '../../state/store'
import { Figures, type FiguresHandle } from '../people/Figures'
import { makeLook } from '../people/look'
import { FLOOR } from '../stoneStyle'
import { dindingLorongTexture, langitMatafTexture, lorongTexture } from '../textures'
import { capGeo, closedRuns, runBox } from './geo'
import { ShowIf } from './MasaaUpper'
import { InstLod } from './InstLod'
import { belakangLorong, langitLorong, tiangLorong } from './lorongBawahGeo'
import type { Mod } from './modules'

const STONE = '#f6f3ea'

/** lantai dasar seluruh kawasan: pelat berlubang (pelataran Mataf, jalan turun, poros lift). Gambar dan tabrakannya dari daftar lubang yang sama */
function GroundSlab() {
  const g = useMemo(() => {
    const path = (p: Pt[]) => p.map(([x, z]) => new THREE.Vector2(x, -z)), shape = new THREE.Shape(path(WORLD_RECT)), holes = groundHoles()
    for (const h of holes) shape.holes.push(new THREE.Path(path(h)))
    const v = new Float32Array(new THREE.ExtrudeGeometry(shape, { depth: SLAB_T, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -SLAB_T, 0).toNonIndexed().attributes.position.array)
    return { top: capGeo(WORLD_RECT, holes, 0), slab: [v, new Uint32Array(v.length / 3).map((_, i) => i)] as [Float32Array, Uint32Array] }
  }, [])
  return (
    <>
      <TrimeshCollider args={g.slab} />
      {/* alas lantai Mataf, sekaligus penahan di bawah seluruh kawasan */}
      <CuboidCollider args={[(WORLD.maxX - WORLD.minX) / 2, 0.5, (WORLD.maxZ - WORLD.minZ) / 2]} position={[(WORLD.minX + WORLD.maxX) / 2, MATAF_Y - 0.5, (WORLD.minZ + WORLD.maxZ) / 2]} />
      <mesh geometry={g.top} receiveShadow><meshStandardMaterial {...FLOOR} userData={{ lantai: 'pelataran', sorot: 0.26 }} /></mesh>
    </>
  )
}

/** isi lorong Mataf digambar bila pemain di bawah, atau cukup dekat untuk melihatnya lewat tepi Mataf dan lubang tangga; dari sayap yang jauh lantainya menutupi semuanya */
export const lorongTampak = (x: number, y: number, z: number) => (y < -1 && !inBasemenFahd(x, z)) || Math.hypot(x, z) < 150
const tiangLorongLod = () => { const bahan = new THREE.MeshStandardMaterial({ map: lorongTexture(), emissiveMap: lorongTexture(), emissive: '#fff4e2', emissiveIntensity: 0.12, roughness: 0.45, userData: { noBrick: true } }); return ([0, 1, 2] as const).map((l) => [new THREE.Mesh(tiangLorong(l), bahan)]) }
/** tiang, balok dan kotak kerawang, dinding, dan jamaah yang duduk di lorong (config/lorongBawah.ts) */
function IsiLorong({ night, cols, bays }: { night: boolean; cols: Mod[]; bays: Mod[] }) {
  const quality = useGame((s) => s.quality)
  const g = useMemo(() => ({ tiang: tiangLorongLod(), langit: langitLorong(), belakang: belakangLorong(), peta: langitMatafTexture(), pancar: langitMatafTexture(true), dinding: dindingLorongTexture() }), [])
  useEffect(() => () => { for (const b of [...g.langit, g.belakang, ...g.tiang.flat().map((m) => m.geometry)]) b.dispose(); for (const t of [g.peta, g.pancar, g.dinding]) t.dispose() }, [g])
  const langit = useMemo(() => new THREE.MeshStandardMaterial({ map: g.peta, emissiveMap: g.pancar, emissive: '#fff0d4', roughness: 0.85, userData: { noBrick: true } }), [g])
  langit.emissiveIntensity = night ? 0.95 : 0.6
  const duduk = useMemo(() => jamaahLorong(quality === 'lite' ? 16 : quality === 'low' ? 28 : quality === 'medium' ? 60 : 76), [quality])
  return (
    <>
      <mesh geometry={g.belakang}><meshStandardMaterial map={g.dinding} emissiveMap={g.dinding} emissive="#fff0d4" emissiveIntensity={night ? 0.25 : 0.12} roughness={0.7} side={THREE.DoubleSide} userData={{ noBrick: true }} /></mesh>
      <InstLod name="lm_tiang" items={cols} bentuk={g.tiang} />
      {/* balok dan kotaknya hanya terlihat dari bawah langit-langit itu sendiri; dari pelataran cukup bidang polosnya */}
      <ShowIf when={dekatLorong}>{g.langit.map((b, i) => <mesh key={i} geometry={b} material={langit} />)}</ShowIf>
      <Suspense fallback={null}><InstLod name="lm_dinding" items={bays} /></Suspense>
      <JamaahDuduk orang={duduk} />
    </>
  )
}
/** pemain di lantai Mataf, di dalam lorong atau paling jauh 18 m dari tepinya */
const dekatLorong = (x: number, y: number, z: number) => y < -1 && inBasement(x, z) && (inCorridor(x, z) || distPoly(x, z, MATAF_POLY) < 18)
function JamaahDuduk({ orang }: { orang: Duduk[] }) {
  const looks = useMemo(() => orang.map((o, i) => makeLook(9100 + i * 13, 'haram', { female: o.wanita })), [orang]), fig = useRef<FiguresHandle>(null), last = useRef<FiguresHandle | null>(null)
  useFrame(() => {
    const f = fig.current
    if (!f || f === last.current) return
    orang.forEach((o, i) => { f.set(i, o.x, MATAF_Y, o.z, o.ry, 0); f.pose(i, PRAY_POSE.duduk) }); f.commit(); last.current = f
  })
  return <Figures ref={fig} count={orang.length} ctx="haram" looks={looks} batas />
}
/** lorong beratap di sekeliling Mataf (−1): plafon, dinding luar, dinding jalan turun, dan tiang. Tepi Matafnya di DindingMataf.tsx */
function Corridor({ night }: { night: boolean }) {
  const g = useMemo(() => {
    // plafonnya sampai batas bangunan: sebagian lubang tangga melewati dinding lorong, dan lubang harus utuh di dalam bidangnya
    const sides = wellSides(), pos = sides.flatMap(({ a, b, y0, ya, yb }) => [a[0], y0, a[1], b[0], y0, b[1], b[0], yb, b[1], a[0], y0, a[1], b[0], yb, b[1], a[0], ya, a[1]])
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); geo.computeVertexNormals()
    const rim = closedRuns(MATAF_POLY)
    return {
      geo, ceil: capGeo(MAIN_OUTER, hallHoles(), BASEMENT_CEIL, false), rim: rim.map(runBox),
      full: sides.filter((s) => s.ya > -0.1).map(({ a, b }) => runBox([a, b])), cols: lorongColumns(), bays: wallBays(),
    }
  }, [])
  const ceilMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e9dfca', roughness: 0.9, emissive: '#fff0d4', userData: { noBrick: true } }), []), H = BASEMENT_H / 2, cy = MATAF_Y + H
  ceilMat.emissiveIntensity = night ? 0.34 : 0.3
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {g.full.map((b, i) => <CuboidCollider key={`w${i}`} args={[b.half, -MATAF_Y / 2, 0.1]} position={[b.x, MATAF_Y / 2, b.z]} rotation={[0, b.ry, 0]} />)}
        {g.bays.map((m, i) => <CuboidCollider key={`d${i}`} args={[2.45 * (m.s?.[0] ?? 1), H, 0.2]} position={[m.p[0], cy, m.p[2]]} rotation={[0, m.ry ?? 0, 0]} />)}
        {g.cols.map((m, i) => <CylinderCollider key={`t${i}`} args={[H, 0.6]} position={[m.p[0], cy, m.p[2]]} />)}
        {g.rim.map((b, i) => <CuboidCollider key={`r${i}`} args={[b.half, 0.6, 0.3]} position={[b.x, 0.6, b.z]} rotation={[0, b.ry, 0]} />)}
      </RigidBody>
      {/* menghadap ke bawah, jadi dari arah matahari terlihat sisi belakangnya: inilah yang menaungi lorong */}
      <mesh geometry={g.ceil} material={ceilMat} castShadow />
      <mesh geometry={g.geo} receiveShadow><meshStandardMaterial color={STONE} roughness={0.45} side={THREE.DoubleSide} userData={{ noBrick: true }} /></mesh>
      <ShowIf when={lorongTampak}><IsiLorong night={night} cols={g.cols} bays={g.bays} /></ShowIf>
    </>
  )
}

/** Lantai dasar yang berlubang dan lantai Mataf di bawahnya (config/lantaiMataf.ts). Pelataran, Ka'bah dan serambinya digambar komponen lain setinggi MATAF_Y */
export function HaramLantaiMataf({ night }: { night: boolean }) {
  return <><RigidBody type="fixed" colliders={false}><GroundSlab /></RigidBody><Corridor night={night} /></>
}
