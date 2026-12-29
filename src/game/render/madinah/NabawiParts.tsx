'use client'
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider } from '@react-three/rapier'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { MQ, SEKAT_NB, type Screen } from '../../config/madinah'
import { playerPos } from '../../input/input'
import { PRAY_POSE } from '../../data/haramPrayer'
import { InstLod, NABAWI_LUAR_URL, partsOf } from '../haram/InstLod'
import type { Mod } from '../haram/modules'
import { Figures, type FiguresHandle } from '../people/Figures'
import { makeLook } from '../people/look'
import { nabawiSitters, roofZones, type RoofKind } from './nabawiModules'
import { roofGridTexture, roofSlabTexture } from '../textures'
import { Plaque } from './parts'

// Bagian Masjid Nabawi yang bergerak atau bergantung pada letak pemain. Penataan modul: nabawiModules.ts; tingkat keyakinan: data/nabawiRef.ts.

/** pemain berada di dalam bangunan masjid (perluasan Raja Fahd beserta bangunan lama di tengahnya, atau ujung selatan bangunan lama) */
export const inNabawi = (x: number, z: number) => (x > MQ.x0 && x < MQ.x1 && z > MQ.zNorth && z < MQ.zWing) || (x > MQ.oldX0 && x < MQ.oldX1 && z >= MQ.zWing && z < MQ.zQibla)

/** `rooftop`: benda di atas atap, tidak digambar selagi kamera di bawah atap. `roof`: disembunyikan hanya bila pemain di dalam dan kamera naik di atas atap. `room`: isi ruang shalat, digambar bila pemain di dalam atau dekat bangunan, atau kamera di atas atap */
export function NabawiGroup({ kind, children }: { kind: 'roof' | 'rooftop' | 'room'; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ camera: c }) => {
    if (!ref.current) return
    const { x, z } = playerPos
    ref.current.visible = kind === 'rooftop' ? !inNabawi(c.position.x, c.position.z) || c.position.y > MQ.wallH : kind === 'roof' ? !(inNabawi(x, z) && c.position.y > MQ.wallH - 0.3) : c.position.y > MQ.wallH || (c.position.x > MQ.x0 - 26 && c.position.x < MQ.x1 + 26 && c.position.z > MQ.zNorth - 26 && c.position.z < MQ.zQibla + 14)
  })
  return <group ref={ref}>{children}</group>
}

/** bidang atap datar; langit-langitnya modul nb_plafon, dan dari jauh (modul itu tidak digambar lagi) sisi bawah bidang inilah yang terlihat */
export function NabawiRoof({ night }: { night: boolean }) {
  const parts = useMemo(() => {
    const maps = { petak: roofGridTexture(), pinggir: roofSlabTexture([200, 212, 224], 34), lama: roofSlabTexture([232, 236, 239], 12), timbal: roofSlabTexture([112, 118, 126], 14) }
    return (Object.keys(maps) as RoofKind[]).map((kind) => {
      const p: number[] = [], uv: number[] = [], i: number[] = [], k = kind === 'petak' ? 12 : 6
      for (const r of roofZones()) if (r.kind === kind) { const b = p.length / 3; for (const [x, z] of [[r.x0, r.z1], [r.x1, r.z1], [r.x1, r.z0], [r.x0, r.z0]]) { p.push(x, 0, z); uv.push((x - MQ.x0) / k, -(z - MQ.zNorth) / k) } i.push(b, b + 1, b + 2, b, b + 2, b + 3) }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(i); g.computeVertexNormals(); return { kind, g, map: maps[kind] }
    })
  }, [])
  return <group position={[0, MQ.roof, 0]}>{parts.map(({ kind, g, map }) => <mesh key={kind} geometry={g} receiveShadow><meshStandardMaterial map={map} roughness={0.55} side={THREE.DoubleSide} emissiveMap={map} emissive="#ffe6c4" emissiveIntensity={night ? 0.14 : 0} userData={{ noBrick: true }} /></mesh>)}</group>
}

/**
 * Payung halaman yang membuka dan menutup sekitar 7 detik saat waktu permainan berganti. Terbuka atau tertutup penuh: dua model berbeda dengan tiga tingkat detail.
 * Selama bergerak: kanopi payung terbuka yang dilipat bersama. Jadwal buka-tutupnya skenario permainan.
 */
export function Umbrellas({ list, open, name = 'payung' }: { list: Mod[]; open: boolean; /** `payung_dalam`: bertiang marmer putih, di dua halaman dalam */ name?: 'payung' | 'payung_dalam' }) {
  const [state, setState] = useState<'buka' | 'tutup' | 'gerak'>(open ? 'buka' : 'tutup')
  const { nodes } = useGLTF(NABAWI_LUAR_URL), k = useRef(open ? 1 : 0)
  const g = useMemo(() => {
    const group = new THREE.Group(), ims = partsOf(nodes, `${name}_lod1`).map((m) => { const im = new THREE.InstancedMesh(m.geometry, m.material, list.length); im.frustumCulled = false; group.add(im); return im })
    return { group, ims, M: new THREE.Matrix4(), q: new THREE.Quaternion(), P: new THREE.Vector3(), S: new THREE.Vector3() }
  }, [nodes, list, name])
  useFrame((_, dt) => {
    const target = open ? 1 : 0
    if (k.current === target) { const s = open ? 'buka' : 'tutup'; if (state !== s) setState(s); return }
    if (state !== 'gerak') setState('gerak')
    k.current = target > k.current ? Math.min(target, k.current + dt / 7) : Math.max(target, k.current - dt / 7)
    const e = k.current * k.current * (3 - 2 * k.current), w = 0.1 + 0.9 * e, h = 1.45 - 0.45 * e
    list.forEach((u, i) => { const s = u.s ?? [1, 1, 1]; g.M.compose(g.P.set(...u.p), g.q, g.S.set(s[0] * w, s[1] * h, s[2] * w)); g.ims.forEach((im) => im.setMatrixAt(i, g.M)) })
    g.ims.forEach((im) => { im.instanceMatrix.needsUpdate = true })
  })
  return state === 'gerak' ? <primitive object={g.group} /> : <InstLod name={state === 'buka' ? name : `${name}_tutup`} items={list} shadow />
}

/** tinggi karpet merah yang digambar (m) */
export const CARPET_Y = 0.05
/** jamaah yang duduk menghadap kiblat (selatan) di petak karpetnya: pria di ruang depan, wanita di dua area di utara */
export function Sitters({ count }: { count: number }) {
  const [men, women] = useMemo(() => { const w = Math.round(count * 0.4); return [nabawiSitters(count - w), nabawiSitters(w, true)] }, [count])
  return <><Seated spots={men} y={CARPET_Y} seed={6} female={false} /><Seated spots={women} y={CARPET_Y} seed={7} female /></>
}
/** orang yang duduk diam menghadap kiblat (selatan) di titik-titik `spots`, di lantai setinggi `y`; semuanya wanita atau semuanya pria */
export function Seated({ spots, y, seed, female }: { spots: [number, number][]; y: number; seed: number; female: boolean }) {
  const fig = useRef<FiguresHandle>(null), last = useRef<FiguresHandle | null>(null)
  const looks = useMemo(() => spots.map((_, i) => makeLook(seed * 1000 + i * 13 + 5, 'city', { female })), [spots, seed, female])
  useFrame(() => {
    const f = fig.current
    if (!f || f === last.current) return
    spots.forEach(([x, z], i) => { f.set(i, x, y, z, 0, 0); f.pose(i, PRAY_POSE.duduk) })
    f.commit(); last.current = f
  })
  return <Figures ref={fig} count={spots.length} ctx="city" seed={seed} looks={looks} />
}

/** tabrakan deret sekat area wanita; dipasang di dalam RigidBody bangunannya */
export const ScreenColliders = ({ list }: { list: Screen[] }) => <>{list.map(({ p, ry }, i) => <CuboidCollider key={i} args={[SEKAT_NB.w / 2, SEKAT_NB.top / 2, SEKAT_NB.d / 2]} position={[p[0], SEKAT_NB.top / 2, p[2]]} rotation={[0, ry, 0]} />)}</>
/** papan area shalat, terbaca dari utara dan selatan */
export const AreaSign = ({ at, women = false }: { at: [number, number]; women?: boolean }) => <>{[0, Math.PI].map((ry) => <Plaque key={ry} lines={women ? ['Area Shalat Wanita', 'مصلى النساء'] : ['Area Shalat Pria', 'مصلى الرجال']} position={[at[0], women ? 2.9 : 4.6, at[1] + (ry ? -0.03 : 0.03)]} ry={ry} width={women ? 3.6 : 5} />)}</>
