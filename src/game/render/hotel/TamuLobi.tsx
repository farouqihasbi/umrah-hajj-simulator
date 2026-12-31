'use client'
import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { dekatLobi, jumlahJalanMd, jumlahJalanMk, jumlahTamuMd, jumlahTamuMk, LOBI_MD, LOBI_MK, PEMIMPIN_MD, tamuMadinah, tamuMakkah } from '../../data/lobiJamaah'
import { playerPos } from '../../input/input'
import { Character } from '../Character'
import { makeLook } from '../people/look'
import { OrangBerjalan, OrangDiam, type Petugas } from '../transit/Penumpang'

// Tamu dan petugas hotel di lobi, sebagai satu kerumunan per lobi (letaknya dari data/lobiJamaah.ts).
/** seragam petugas hotel: kemeja dan celana polos tanpa logo; wajah tetap polos seperti semua karakter */
export const staff = (seed: number, cloth: string, female = false) => makeLook(seed, 'city', female
  ? { female: true, outfit: 'abaya', cloth, hijab: '#f4f1e8', idCard: true, sling: false }
  : { female: false, outfit: 'koko', cloth, cloth2: '#1b1d22', idCard: true, sling: false, beard: 0 })
const S = Math.PI
/** dua resepsionis, petugas bagasi, petugas kebersihan, pelayan restoran */
const PETUGAS_MK: Petugas[] = [
  { x: -1.6, z: -8, ry: 0, look: staff(3, '#2b2f38') }, { x: 1.6, z: -8, ry: 0, look: staff(8, '#1f2a3a', true) }, { x: -11.5, z: -8.1, ry: 0, look: staff(14, '#6b2630') },
  { x: 5.9, z: 7.4, ry: S, look: staff(21, '#2f6b63') }, { x: 11, z: 7.6, ry: S, look: staff(27, '#f1f1ee') },
]
export function TamuMakkah({ crowd, group }: { crowd: number; group: boolean }) {
  const n = jumlahTamuMk(crowd), orang = useMemo(() => tamuMakkah(n, !group), [n, group])
  return <><OrangDiam orang={orang} petugas={PETUGAS_MK} /><OrangBerjalan jumlah={jumlahJalanMk(crowd)} daftar={LOBI_MK.jalur} /></>
}

/** tiga resepsionis dan petugas bagasi */
const PETUGAS_MD: Petugas[] = [
  { x: -36.9, z: 243, ry: S, look: staff(33, '#2b2f38') }, { x: -34, z: 243, ry: S, look: staff(38, '#1f2a3a', true) }, { x: -31.1, z: 243, ry: S, look: staff(44, '#2b2f38') },
  { x: -28.3, z: 240.6, ry: 0.5, look: staff(51, '#6b2630') },
]
const DIAM = { current: 0 }, PEMANDU = makeLook(612, 'staff', { female: false })
export function TamuMadinah({ crowd }: { crowd: number }) {
  const n = jumlahTamuMd(crowd), orang = useMemo(() => tamuMadinah(n), [n]), grup = useRef<THREE.Group>(null)
  // dipasang saat pemain mendekati hotel, dan hanya digambar bila pemain di dalam atau di depan pintunya
  const [pasang, setPasang] = useState(() => dekatLobi(playerPos.x, playerPos.z, 40))
  useFrame(() => {
    const p = dekatLobi(playerPos.x, playerPos.z, pasang ? 60 : 40)
    if (p !== pasang) setPasang(p)
    if (grup.current) grup.current.visible = dekatLobi(playerPos.x, playerPos.z)
  })
  if (!pasang) return null
  return (
    <group ref={grup}>
      {/* kota di luarnya ikut digambar: bayangan koper dan orang berjalan dihemat */}
      <OrangDiam orang={orang} petugas={PETUGAS_MD} bayangKoper={false} />
      <OrangBerjalan jumlah={jumlahJalanMd(crowd)} daftar={LOBI_MD.jalur} berbayang={false} />
      <group position={[PEMIMPIN_MD[0], 0, PEMIMPIN_MD[1]]}><Character speed={DIAM} outfit="staff" look={PEMANDU} pose="RaiseFlag" /></group>
    </group>
  )
}
