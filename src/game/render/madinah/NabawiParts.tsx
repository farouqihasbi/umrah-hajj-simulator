'use client'
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { matSpot } from '../../config/haramPrayer'
import { MQ } from '../../config/madinah'
import { playerPos } from '../../input/input'
import { PRAY_POSE } from '../../data/haramPrayer'
import { InstLod, NABAWI_URL, partsOf } from '../haram/InstLod'
import type { Mod } from '../haram/modules'
import { Figures, type FiguresHandle } from '../people/Figures'
import { COURTS, nabawiColumns, nabawiRoof } from './nabawiModules'

// Bagian Masjid Nabawi yang bergerak atau bergantung pada letak pemain. Penataan modul: nabawiModules.ts; tingkat keyakinan: data/nabawiRef.ts.

/** pemain berada di dalam bangunan masjid (perluasan Raja Fahd beserta bangunan lama di tengahnya, atau ujung selatan bangunan lama) */
export const inNabawi = (x: number, z: number) => (x > MQ.x0 && x < MQ.x1 && z > MQ.zNorth && z < MQ.zWing) || (x > MQ.oldX0 && x < MQ.oldX1 && z >= MQ.zWing && z < MQ.zQibla)

/** `roof`: disembunyikan hanya bila pemain di dalam dan kamera naik di atas atap. `room`: isi ruang shalat, digambar bila pemain di dalam atau dekat bangunan, atau kamera di atas atap */
export function NabawiGroup({ kind, children }: { kind: 'roof' | 'room'; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ camera: c }) => {
    if (!ref.current) return
    const { x, z } = playerPos
    ref.current.visible = kind === 'roof' ? !(inNabawi(x, z) && c.position.y > MQ.wallH - 0.3) : c.position.y > MQ.wallH || (c.position.x > MQ.x0 - 26 && c.position.x < MQ.x1 + 26 && c.position.z > MQ.zNorth - 26 && c.position.z < MQ.zQibla + 14)
  })
  return <group ref={ref}>{children}</group>
}

/** bidang atap datar; langit-langitnya modul nb_plafon, dan dari jauh (modul itu tidak digambar lagi) sisi bawah bidang inilah yang terlihat */
export function NabawiRoof() {
  const geo = useMemo(() => {
    const p: number[] = [], i: number[] = []
    for (const r of nabawiRoof()) { const b = p.length / 3; p.push(r.x0, 0, r.z1, r.x1, 0, r.z1, r.x1, 0, r.z0, r.x0, 0, r.z0); i.push(b, b + 1, b + 2, b, b + 2, b + 3) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(i); g.computeVertexNormals(); return g
  }, [])
  return <mesh geometry={geo} position={[0, MQ.roof, 0]} receiveShadow><meshStandardMaterial color="#ece6d8" roughness={0.6} side={THREE.DoubleSide} userData={{ noBrick: true }} /></mesh>
}

/**
 * Payung halaman yang membuka dan menutup sekitar 7 detik saat waktu permainan berganti. Terbuka atau tertutup penuh: dua model berbeda dengan tiga tingkat detail.
 * Selama bergerak: kanopi payung terbuka yang dilipat bersama. Jadwal buka-tutupnya skenario permainan.
 */
export function Umbrellas({ list, open }: { list: Mod[]; open: boolean }) {
  const [state, setState] = useState<'buka' | 'tutup' | 'gerak'>(open ? 'buka' : 'tutup')
  const { nodes } = useGLTF(NABAWI_URL), k = useRef(open ? 1 : 0)
  const g = useMemo(() => {
    const group = new THREE.Group(), ims = partsOf(nodes, 'payung_lod1').map((m) => { const im = new THREE.InstancedMesh(m.geometry, m.material, list.length); im.frustumCulled = false; group.add(im); return im })
    return { group, ims, M: new THREE.Matrix4(), q: new THREE.Quaternion(), P: new THREE.Vector3(), S: new THREE.Vector3() }
  }, [nodes, list])
  useFrame((_, dt) => {
    const target = open ? 1 : 0
    if (k.current === target) { const s = open ? 'buka' : 'tutup'; if (state !== s) setState(s); return }
    if (state !== 'gerak') setState('gerak')
    k.current = target > k.current ? Math.min(target, k.current + dt / 7) : Math.max(target, k.current - dt / 7)
    const e = k.current * k.current * (3 - 2 * k.current), w = 0.1 + 0.9 * e, h = 1.45 - 0.45 * e
    list.forEach((u, i) => { const s = u.s ?? [1, 1, 1]; g.M.compose(g.P.set(...u.p), g.q, g.S.set(s[0] * w, s[1] * h, s[2] * w)); g.ims.forEach((im) => im.setMatrixAt(i, g.M)) })
    g.ims.forEach((im) => { im.instanceMatrix.needsUpdate = true })
  })
  return state === 'gerak' ? <primitive object={g.group} /> : <InstLod name={state === 'buka' ? 'payung' : 'payung_tutup'} items={list} shadow />
}

/** tinggi karpet merah yang digambar (m) */
export const CARPET_Y = 0.05
/** jamaah yang duduk menghadap kiblat (selatan) di petak karpetnya, di luar tiang dan halaman dalam */
export function Sitters({ count }: { count: number }) {
  const spots = useMemo(() => {
    let s = 77
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647), cols = nabawiColumns(), out: [number, number][] = []
    while (out.length < count) {
      const [x, z] = matSpot(MQ.x0, MQ.zWing, -60 + r() * 130, -118 + r() * 42)
      if (Math.abs(x - MQ.oldX0) < 1.6 || Math.abs(x - MQ.oldX1) < 1.6 || cols.some(([a, b]) => Math.hypot(a - x, b - z) < 2.4) || COURTS.some((c) => x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) || out.some(([a, b]) => Math.hypot(a - x, b - z) < 1.1)) continue
      out.push([x, z])
    }
    return out
  }, [count])
  return <Seated spots={spots} y={CARPET_Y} seed={6} />
}
/** orang yang duduk diam menghadap kiblat (selatan) di titik-titik `spots`, di lantai setinggi `y` */
export function Seated({ spots, y, seed }: { spots: [number, number][]; y: number; seed: number }) {
  const fig = useRef<FiguresHandle>(null), last = useRef<FiguresHandle | null>(null)
  useFrame(() => {
    const f = fig.current
    if (!f || f === last.current) return
    spots.forEach(([x, z], i) => { f.set(i, x, y, z, 0, 0); f.pose(i, PRAY_POSE.duduk) })
    f.commit(); last.current = f
  })
  return <Figures ref={fig} count={spots.length} ctx="city" seed={seed} />
}
