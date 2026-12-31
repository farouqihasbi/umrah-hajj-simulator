'use client'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { QB, QUBA_CARPET, QUBA_FLOOR, qx, qz, qrow } from '../../config/madinah'
import { InstLod } from '../haram/InstLod'
import type { Tingkat } from '../haram/kumpul'
import { NAMA_QD, bentukQuba, dindingKiblat, type QdName } from './qubaDalamGeo'
import { JALUR_TENGAH, halamanQuba, jalurQuba, karpetQuba, qubaDalamTexture } from './qubaDalamTex'
import { DINDING_KIBLAT, qubaDalamMods } from './qubaModules'

const TINGKAT: Tingkat[] = [0, 1, 2]
/** isi ruang dalam Masjid Quba yang digambar lewat kode: dinding mihrab, mimbar, lampu, lemari, balkon, hiasan kubah (bentuk: qubaDalamGeo.ts, letak: qubaModules.ts; tabrakannya di Quba.tsx) */
export function QubaDalam({ night }: { night: boolean }) {
  const mods = useMemo(qubaDalamMods, [])
  const g = useMemo(() => {
    const gambar = qubaDalamTexture(), bahan = new THREE.MeshStandardMaterial({ map: gambar, vertexColors: true, roughness: 0.62, emissiveMap: gambar }), nyala = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, emissive: '#fff0cf' })
    for (const b of [bahan, nyala]) b.userData = { noBrick: true }
    const dinding = dindingKiblat(DINDING_KIBLAT.sisi).gambar
    const bentuk = Object.fromEntries(NAMA_QD.map((n) => [n, TINGKAT.map((r) => { const d = bentukQuba(n, r); return [new THREE.Mesh(d.gambar, bahan), ...(d.nyala ? [new THREE.Mesh(d.nyala, nyala)] : [])] })])) as unknown as Record<QdName, THREE.Mesh[][]>
    return { gambar, bahan, nyala, dinding, bentuk }
  }, [])
  // siang pantulan lantai yang terang, malam pantulan lampu gantung; sama lembutnya dengan bagian yang cahayanya dihitung di Blender
  useEffect(() => { g.bahan.emissive.set(night ? '#ffe0ae' : '#fff6e8'); g.bahan.emissiveIntensity = night ? 0.2 : 0.14; g.nyala.emissiveIntensity = night ? 1.5 : 0.85 }, [g, night])
  useEffect(() => () => { for (const b of [g.gambar, g.bahan, g.nyala, g.dinding]) b.dispose(); for (const l of Object.values(g.bentuk)) for (const m of l.flat()) m.geometry.dispose() }, [g])
  return (
    <>
      <mesh geometry={g.dinding} material={g.bahan} position={DINDING_KIBLAT.p} rotation={[0, Math.PI, 0]} receiveShadow />
      {NAMA_QD.map((n) => <InstLod key={n} name={n} items={mods[n]} bentuk={g.bentuk[n]} />)}
    </>
  )
}

/** karpet merah ruang shalat dengan jalur tengahnya, dan lantai marmer hitam putih di halaman */
export function QubaLantai() {
  const C = QB.court, K = QUBA_CARPET, z0 = qz(qrow(1) - 0.7), z1 = K.z1
  const t = useMemo(() => ({ karpet: karpetQuba(K.x1 - K.x0, K.z1 - K.z0), jalur: jalurQuba(z1 - z0), halaman: halamanQuba() }), [K, z0, z1])
  useEffect(() => () => { for (const x of Object.values(t)) x.dispose() }, [t])
  return (
    <>
      <mesh position={[(K.x0 + K.x1) / 2, QUBA_FLOOR.hall, (K.z0 + K.z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[K.x1 - K.x0, K.z1 - K.z0]} /><meshStandardMaterial map={t.karpet} roughness={0.95} /></mesh>
      <mesh position={[qx(0), QUBA_FLOOR.hall + 0.006, (z0 + z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[JALUR_TENGAH, z1 - z0]} /><meshStandardMaterial map={t.jalur} roughness={0.95} /></mesh>
      {/* gambar halaman: tepi atasnya sisi selatan */}
      <mesh position={[(C.x0 + C.x1) / 2, QUBA_FLOOR.court, (C.z0 + C.z1) / 2]} rotation={[-Math.PI / 2, 0, Math.PI]} receiveShadow><planeGeometry args={[C.x1 - C.x0, C.z1 - C.z0]} /><meshStandardMaterial map={t.halaman} roughness={0.28} emissiveMap={t.halaman} emissive="#ffe9c8" emissiveIntensity={0.06} /></mesh>
    </>
  )
}
