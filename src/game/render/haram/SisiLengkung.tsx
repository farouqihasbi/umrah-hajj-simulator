'use client'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { InstLod } from './InstLod'
import { gerbangBatuMods, type FasadModName } from './fasadModules'
import type { Tingkat } from './kumpul'
import type { Mod } from './modules'
import { NAMA_SL, bentukSisi, type SlName } from './sisiLengkungGeo'
import { sisiLengkungTexture } from './sisiLengkungTex'

const TINGKAT: Tingkat[] = [0, 1, 2]
const BERBAYANG = new Set<FasadModName>(['sl_kiri', 'sl_tengah', 'sl_kanan', 'sl_tepi'])

/** sisi melengkung luar Masjidil Haram dari batu kelabu muda: muka tiga lengkung dan petak jendelanya (penataan: fasadModules.ts, bentuk: sisiLengkungGeo.ts). Hanya gambar; tabrakannya di Gates.tsx dan Building.tsx */
export function SisiLengkung({ dinding }: { dinding: [FasadModName, Mod[]][] }) {
  const g = useMemo(() => {
    const gambar = sisiLengkungTexture(), bahan = new THREE.MeshStandardMaterial({ map: gambar, vertexColors: true, roughness: 0.68 }); bahan.name = 'sisi_lengkung'; bahan.userData = { noBrick: true, sorot: 0.42 }
    return { gambar, bahan, bentuk: Object.fromEntries(NAMA_SL.map((n) => [n, TINGKAT.map((r) => [new THREE.Mesh(bentukSisi(n, r), bahan)])])) as unknown as Record<SlName, THREE.Mesh[][]> }
  }, [])
  useEffect(() => () => { g.gambar.dispose(); g.bahan.dispose(); for (const l of Object.values(g.bentuk)) for (const m of l.flat()) m.geometry.dispose() }, [g])
  const isi = useMemo(() => [...dinding, ...(Object.entries(gerbangBatuMods()) as [SlName, Mod[]][])].filter(([, l]) => l.length) as [SlName, Mod[]][], [dinding])
  return <>{isi.map(([n, items]) => <InstLod key={n} name={n} items={items} bentuk={g.bentuk[n]} shadow={BERBAYANG.has(n)} />)}</>
}
