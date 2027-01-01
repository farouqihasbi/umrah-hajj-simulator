'use client'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { InstLod } from './InstLod'
import { gerbangMods } from './fasadModules'
import { serambiGerbang } from './serambiGerbangGeo'
import { serambiGerbangTexture } from './serambiGerbangTex'

/** serambi empat gerbang besar: marmer putih, pintu hijau, kaca kerawang, langit-langit berukir, dan dinding belakangnya (bentuk: serambiGerbangGeo.ts). Hanya gambar; tabrakannya di Gates.tsx */
export function SerambiGerbang() {
  const g = useMemo(() => {
    const gambar = serambiGerbangTexture(), bahan = new THREE.MeshStandardMaterial({ map: gambar, roughness: 0.5 }); bahan.name = 'serambi_gerbang'; bahan.userData = { noBrick: true, sorot: 0.5 }
    return { gambar, bahan, items: gerbangMods(), bentuk: ([0, 1, 2] as const).map((l) => [new THREE.Mesh(serambiGerbang(l), bahan)]) }
  }, [])
  useEffect(() => () => { g.gambar.dispose(); g.bahan.dispose(); for (const m of g.bentuk.flat()) m.geometry.dispose() }, [g])
  return <InstLod name="sg_serambi" items={g.items} bentuk={g.bentuk} />
}
