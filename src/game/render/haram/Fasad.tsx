'use client'
import { Suspense, useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import type * as THREE from 'three'
import { FASAD_URL, InstLod } from './InstLod'
import { fasadMods, gerbangMods, kanopiFasad, type FasadModName } from './fasadModules'

function Loaded() {
  const { materials } = useGLTF(FASAD_URL)
  // malam: batunya disorot lampu dari bawah, sama dengan dinding lain (render/stoneStyle.ts)
  useEffect(() => { for (const m of Object.values(materials) as THREE.MeshStandardMaterial[]) if (!m.userData.sorot) { m.userData.sorot = 0.42; m.needsUpdate = true } }, [materials])
  const g = useMemo(() => ({ dinding: Object.entries(fasadMods()).filter(([, l]) => l.length) as [FasadModName, ReturnType<typeof kanopiFasad>][], kanopi: kanopiFasad(), gerbang: gerbangMods() }), [])
  return <>{g.dinding.map(([n, items]) => <InstLod key={n} name={n} items={items} />)}<InstLod name="fs_kanopi" items={g.kanopi} /><InstLod name="fs_gerbang" items={g.gerbang} shadow /></>
}

/** fasad luar dan portal gerbang bangunan utama (penataan: fasadModules.ts). Diunduh setelah kawasan Haram tampil; sebelum itu dindingnya batu polos. Hanya gambar, tabrakannya di tempat lain */
export function HaramFasad() {
  return <Suspense fallback={null}><Loaded /></Suspense>
}
