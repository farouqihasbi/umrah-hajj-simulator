'use client'
import { useMemo, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { karpetAtap, lubangAtap, semuaBlok } from '../../data/atapLama'
import { levelAt } from '../../config/fahd'
import { playerPos } from '../../input/input'
import { bendaAtap, karpetGeo } from './atapLamaGeo'

/** karpet saf: rata dengan lantai, jadi hanya terlihat dari atap. Baru disusun saat pemain pertama kali naik, supaya tidak memperlambat awal permainan */
function KarpetSaf() {
  const [atas, setAtas] = useState(false), g = useMemo(() => (atas ? karpetGeo(karpetAtap()) : null), [atas])
  useFrame(() => { const v = levelAt(playerPos.y) === 2; if (v !== atas) setAtas(v) })
  return g && <mesh geometry={g} receiveShadow><meshStandardMaterial vertexColors roughness={0.95} userData={{ noBrick: true, sorot: 0.26 }} /></mesh>
}

/** perlengkapan atap masjid lama: tembok tepi, lubang cahaya, blok mesin, saluran air dan karpet saf (config/atapLama.ts). Tabrakannya di Atap.tsx */
export function AtapLama() {
  const benda = useMemo(() => bendaAtap(lubangAtap(), semuaBlok()), [])
  return (
    <>
      <mesh geometry={benda} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.7} userData={{ noBrick: true, sorot: 0.32 }} /></mesh>
      <KarpetSaf />
    </>
  )
}
