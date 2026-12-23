'use client'
import { useMemo, useRef } from 'react'
import { PRAY_POSE, prayDrop, type PrayStep } from '../../data/haramPrayer'
import { Character } from '../Character'
import { Chair } from './Wheelchair'
import { Figures, type FiguresHandle } from './Figures'
import { GUARD_VEST, IHRAM, TOURLEADER_LOOK, makeLook, type Look } from './look'
import { useFrame } from '@react-three/fiber'

/** alat uji `?barisan=1`: menggantikan kerumunan dengan contoh tiap jenis jamaah dan tiap gerakannya, untuk diperiksa dan difoto */
export const LINEUP = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('barisan')
const man: Partial<Look> = { female: false, outfit: 'ihram', cloth: IHRAM, age: 1, h: 1, w: 1, sling: false }
const L = {
  ihram: makeLook(3, 'haram', { ...man, hairStyle: 'pendek' }), wanita: makeLook(8, 'haram', { female: true, age: 1, cloth: '#24262e', hijab: '#d8c8b8', hijabStyle: 'panjang' }),
  tua: makeLook(21, 'haram', { ...man, age: 2, hair: '#6b6b6b', hairStyle: 'sedang', cane: true }), nenek: makeLook(30, 'haram', { female: true, age: 2, cloth: '#8a7868', hijab: '#ece6d6', hijabStyle: 'sedang', cane: true }),
  petugas: makeLook(5, 'city', { female: false, age: 1, outfit: 'staff', cloth: '#5b6b4a', cloth2: '#2b2f38', vest: GUARD_VEST, idCard: true, sling: false }), pemandu: TOURLEADER_LOOK,
} satisfies Record<string, Look>
const FRONT: Look[] = [L.ihram, L.wanita, L.tua, L.nenek, L.petugas, L.pemandu]
const MOVE: [Look, number][] = [[L.ihram, 1.25], [L.wanita, 1.05], [L.tua, 0.62], [L.ihram, 5.5], [L.petugas, 1.25]]
const PRAY: [Look, number][] = [[L.ihram, 0.5], [L.ihram, 1.7], [L.ihram, 3.2], [L.ihram, 4.2], [L.wanita, 0.5], [L.wanita, 1.7], [L.wanita, 3.2], [L.wanita, 4.2]]

function Actor({ look, speed, pray }: { look: Look; speed: number; pray?: number }) {
  const v = useRef(speed), p = useRef(pray ?? -1)
  return <Character speed={v} look={look} pray={p} hero />
}
/** kerumunan (instancing) dengan orang yang sama, supaya bisa dibandingkan dengan model tokoh */
function Copies() {
  const fig = useRef<FiguresHandle>(null), steps: PrayStep[] = ['qiyam', 'ruku', 'sujud', 'duduk']
  const looks = useMemo(() => [L.ihram, L.wanita, L.tua, L.nenek, L.petugas, L.ihram, L.ihram, L.ihram, L.ihram, L.ihram], [])
  useFrame(({ clock }) => {
    const f = fig.current, t = clock.elapsedTime
    if (!f) return
    for (let i = 0; i < 5; i++) f.set(i, i * 1.3 - 3.25, 0, 6, 0, t * 5)
    f.set(5, 3.25, 0, 6, 0, t * 8.5, 1)
    steps.forEach((s, k) => { const q = PRAY_POSE[s]; f.set(6 + k, 4.9 + k * 1.3, prayDrop(q.leg, q.knee), 6, 0, 0); f.pose(6 + k, q) })
    f.commit()
  })
  return <Figures ref={fig} count={looks.length} looks={looks} shadows />
}
export function Lineup() {
  const push = useRef(1)
  // letak kamera untuk foto: diisi dari luar, [x, y, z, x tujuan, y tujuan, z tujuan]
  useFrame(({ camera }) => {
    const k = (window as unknown as { __kamera?: number[] }).__kamera
    if (k) { camera.position.set(k[0], k[1], k[2]); camera.lookAt(k[3], k[4], k[5]) }
  })
  return (
    <group position={[0, 0, 36]}>
      {FRONT.map((l, i) => <group key={i} position={[i * 1.3 - 3.25, 0, 3]}><Actor look={l} speed={0} /></group>)}
      {MOVE.map(([l, v], i) => <group key={i} position={[i * 1.3 - 3.25, 0, 0]}><Actor look={l} speed={v} /></group>)}
      {PRAY.map(([l, p], i) => <group key={i} position={[4.9 + (i % 4) * 1.3, 0, i < 4 ? 3 : 0]}><Actor look={l} speed={0} pray={p} /></group>)}
      <group position={[-5.2, 0, 3]}><Chair walk={push} /></group>
      <group position={[-6.8, 0, 3]}><Chair walk={push} rider={L.nenek} alone /></group>
      <Copies />
    </group>
  )
}
