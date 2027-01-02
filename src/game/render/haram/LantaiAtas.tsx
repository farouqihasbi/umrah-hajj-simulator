'use client'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { InstLod } from './InstLod'
import { arcade2, type Mod } from './modules'
import { kepalaTiangAtas, pelapisDinding, pilarSudut, relungModul, saluranTeras } from './lantaiAtasGeo'
import { lantaiAtasTexture } from './lantaiAtasTex'
import { serambiGerbangTexture } from './serambiGerbangTex'

const TINGKAT = [0, 1, 2] as const
const bergambar = (gambar: THREE.Texture, nama: string, sorot: number) => { const m = new THREE.MeshStandardMaterial({ map: gambar, roughness: 0.55 }); m.name = nama; m.userData = { noBrick: true, sorot }; return m }

/** deret relung di atas teras dan di tepi ruang salat lantai atas, dengan pilar di tiap sudutnya (bentuk: lantaiAtasGeo.ts; letak dan tabrakan: config/lantaiAtas.ts dan Floor2.tsx) */
export function DeretRelung() {
  const g = useMemo(() => { const gambar = lantaiAtasTexture(), bahan = bergambar(gambar, 'relung_atas', 0.42); return { gambar, bahan, items: arcade2(), bentuk: TINGKAT.map((l) => [new THREE.Mesh(relungModul(l), bahan)]), sudut: pilarSudut(), saluran: saluranTeras() } }, [])
  useEffect(() => () => { g.gambar.dispose(); g.bahan.dispose(); g.sudut.dispose(); g.saluran.dispose(); for (const m of g.bentuk.flat()) m.geometry.dispose() }, [g])
  return <><InstLod name="lengkung2" items={g.items} bentuk={g.bentuk} shadow /><mesh geometry={g.sudut} material={g.bahan} castShadow receiveShadow /><mesh geometry={g.saluran} receiveShadow><meshStandardMaterial color="#3c3a38" roughness={0.7} userData={{ noBrick: true }} /></mesh></>
}
/** dinding dalam, punggung gerbang, dan kepala tiang ruang salat lantai atas; gambarnya sama dengan serambi gerbang di lantai dasar */
export function PelapisLantaiAtas({ tiang }: { tiang: Mod[] }) {
  const g = useMemo(() => { const gambar = serambiGerbangTexture(), bahan = bergambar(gambar, 'pelapis_atas', 0.5); return { gambar, bahan, dinding: pelapisDinding(), kepala: TINGKAT.map((l) => [new THREE.Mesh(kepalaTiangAtas(l), bahan)]) } }, [])
  useEffect(() => () => { g.gambar.dispose(); g.bahan.dispose(); for (const d of g.dinding) d.dispose(); for (const m of g.kepala.flat()) m.geometry.dispose() }, [g])
  return <>{g.dinding.map((d, i) => <mesh key={i} geometry={d} material={g.bahan} receiveShadow />)}<InstLod name="tiang2" items={tiang} bentuk={g.kepala} far={130} /></>
}
