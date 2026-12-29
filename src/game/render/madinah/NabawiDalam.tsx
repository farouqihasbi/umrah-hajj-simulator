'use client'
import { Suspense, useMemo, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { playerPos } from '../../input/input'
import { InstLod, useNabawiDalamLight } from '../haram/InstLod'
import { nabawiDalamMods, nearNabawi, type NabawiDalamModName } from './nabawiDalamModules'

type Geser = { current: number }
function Isi({ night, geser }: { night: boolean; geser: Geser }) {
  useNabawiDalamLight(night)
  const mods = useMemo(() => Object.entries(nabawiDalamMods()) as [NabawiDalamModName, ReturnType<typeof nabawiDalamMods>[NabawiDalamModName]][], [])
  return <>{mods.map(([n, items]) => <InstLod key={n} name={n} items={items} geserZ={n === 'nd_kubah_geser' ? geser : undefined} />)}</>
}
/** isi ruang shalat Masjid Nabawi: diunduh saat pemain mendekati masjid, lalu tetap dimuat selama ia di Madinah */
export function NabawiDalam({ night, geser }: { night: boolean; /** pergeseran kubah geser (m), dari useSlidingDomes */ geser: Geser }) {
  const [near, setNear] = useState(() => nearNabawi(playerPos.x, playerPos.z))
  useFrame(() => { if (!near && nearNabawi(playerPos.x, playerPos.z)) setNear(true) })
  return near ? <Suspense fallback={null}><Isi night={night} geser={geser} /></Suspense> : null
}
