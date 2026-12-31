'use client'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { UJUNG, UJUNG_Z } from '../../config/ujungSafa'
import { MASAA_ANGLE, MASAA_MID_X, fromMasaa } from '../../config/world'
import { InstLod } from './InstLod'
import { fasadMasaa, garisAtapSafa, type MsModName } from './fasadMasaa'
import { NAMA_BENTUK, bentukAtapSafa, bentukKubahSafa, bentukMasaa, type Tingkat } from './masaaLuarGeo'
import { masaaLuarTexture } from './masaaLuarTex'
import { placed } from './masaaModules'

const TINGKAT: Tingkat[] = [0, 1, 2]

/** muka luar Mas'a, ujung Safa dan ujung Marwah (penataan: fasadMasaa.ts, bentuk: masaaLuarGeo.ts). Hanya gambar; tabrakannya di render/Masaa.tsx */
export function MasaaLuar() {
  const g = useMemo(() => {
    const gambar = masaaLuarTexture(), bahan = new THREE.MeshStandardMaterial({ map: gambar, vertexColors: true, roughness: 0.62, shadowSide: THREE.DoubleSide }); bahan.name = 'masaa_luar'; bahan.userData = { noBrick: true, sorot: 0.42 }
    const mesh = (b: THREE.BufferGeometry) => [new THREE.Mesh(b, bahan)], letak = fasadMasaa()
    const bentuk = { ...Object.fromEntries(NAMA_BENTUK.map((n) => [n, TINGKAT.map((r) => mesh(bentukMasaa(n, r)))])), ms_kubah: TINGKAT.map((r) => mesh(bentukKubahSafa(UJUNG, r))) } as Partial<Record<MsModName, THREE.Mesh[][]>>
    return { gambar, bahan, bentuk, atap: bentukAtapSafa(garisAtapSafa()), isi: (Object.entries(letak) as [MsModName, (typeof letak)[MsModName]][]).filter(([, l]) => l.length).map(([n, l]) => [n, placed(l)] as const) }
  }, [])
  useEffect(() => () => { g.gambar.dispose(); g.bahan.dispose(); g.atap.dispose(); for (const l of Object.values(g.bentuk)) for (const m of l!.flat()) m.geometry.dispose() }, [g])
  const [x, z] = fromMasaa(MASAA_MID_X, UJUNG_Z)
  return <>{g.isi.map(([n, items]) => <InstLod key={n} name={n} items={items} bentuk={g.bentuk[n]} />)}<mesh geometry={g.atap} material={g.bahan} position={[x, 0, z]} rotation={[0, MASAA_ANGLE, 0]} /></>
}
