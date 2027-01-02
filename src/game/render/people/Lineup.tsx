'use client'
import { useMemo, useRef } from 'react'
import { PRAY_POSE, type PrayStep } from '../../data/haramPrayer'
import { Character, type Act } from '../Character'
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
  tas: makeLook(9, 'city', { female: true, age: 1, cloth: '#24262e', hijab: '#d8c8b8', hijabStyle: 'sedang', handbag: true, backpack: false, sling: false }),
  sepuh: makeLook(30, 'city', { female: true, age: 2, cloth: '#8a7868', hijab: '#ece6d6', hijabStyle: 'sedang', handbag: true, cane: false, backpack: false, sling: false }),
  gamis: makeLook(12, 'city', { ...man, outfit: 'gamis', cloth: '#ece6d6' }),
} satisfies Record<string, Look>
const FRONT: Look[] = [L.ihram, L.wanita, L.tua, L.nenek, L.petugas, L.pemandu]
const MOVE: [Look, number][] = [[L.ihram, 1.25], [L.wanita, 1.05], [L.tua, 0.62], [L.ihram, 5.5], [L.petugas, 1.25]]
/** laju pemain: jalan cepat 3,2 m/dtk, lalu berlari kecil 4,6 */
const FAST: [Look, number][] = [[L.ihram, 3.2], [L.wanita, 3.2], [L.gamis, 3.2], [L.petugas, 3.2], [L.ihram, 4.6], [L.petugas, 4.6]]
/** detik klip shalat (data/salat.ts): bersedekap, rukuk, sujud, duduk */
const PRAY = [L.ihram, L.wanita, L.gamis].flatMap((l) => [2.2, 5.3, 9.8, 11.8].map((t): [Look, number] => [l, t]))

function Actor({ look, speed, pray, idtiba }: { look: Look; speed: number; pray?: number; idtiba?: boolean }) {
  const v = useRef(speed), p = useRef(pray ?? -1)
  return <Character speed={v} look={look} pray={p} hero idtiba={idtiba} />
}
/** kerumunan (instancing) dengan orang yang sama, supaya bisa dibandingkan dengan model tokoh */
function Copies() {
  const fig = useRef<FiguresHandle>(null), steps: PrayStep[] = ['qiyam', 'ruku', 'sujud', 'duduk']
  const looks = useMemo(() => [L.ihram, L.wanita, L.tua, L.nenek, L.petugas, L.ihram, L.ihram, L.ihram, L.ihram, L.ihram, L.wanita, L.gamis, L.tua, L.nenek], [])
  useFrame(({ clock }) => {
    const f = fig.current, t = clock.elapsedTime
    if (!f) return
    // berjalan sungguhan dari z = 6 ke 11 lalu mulai lagi: langkahnya dihitung dari perpindahannya
    for (let i = 0; i < 5; i++) f.set(i, i * 1.3 - 3.25, 0, 6 + ((t * (0.7 + i * 0.12)) % 5), 0, 1)
    f.set(5, 3.25, 0, 6 + ((t * 1.8) % 5), 0, 1, 1)
    steps.forEach((s, k) => { f.set(6 + k, 4.9 + k * 1.3, 0, 6, Math.PI, 0); f.pose(6 + k, PRAY_POSE[s]) })
    ;[10, 11].forEach((i) => { f.set(i, 4.9 + (i - 6) * 1.3, 0, 6, Math.PI, 0); f.pose(i, PRAY_POSE.qiyam) })   // sedekap pada abaya dan gamis
    ;[12, 13].forEach((i, k) => f.set(i, -5.2 - k * 1.3, 0, 6, 0, 0))   // berdiri bertongkat
    f.commit()
  })
  return <Figures ref={fig} count={looks.length} looks={looks} shadows />
}
/** tangan yang menggenggam: bendera, koper (berdiri dan berjalan), tas belanja, gelas */
function Holding() {
  const still = useRef(0), walk = useRef(1.2), drink = useRef<Act | null>('Drink')
  return (
    <>
      <Character speed={still} look={L.pemandu} pose="RaiseFlag" hero />
      <group position={[1.3, 0, 0]}><Character speed={still} look={L.gamis} luggage hero /></group>
      <group position={[2.6, 0, 0]}><Character speed={walk} look={L.gamis} luggage hero /></group>
      <group position={[3.9, 0, 0]}><Character speed={walk} look={L.wanita} bag hero /></group>
      <group position={[5.2, 0, 0]}><Character speed={still} look={L.ihram} act={drink} hero /></group>
      <group position={[6.5, 0, 0]}><Character speed={still} look={L.tas} hero /></group>
      <group position={[7.8, 0, 0]}><Character speed={walk} look={L.tas} hero /></group>
      <group position={[9.1, 0, 0]}><Character speed={still} look={L.sepuh} hero /></group>
    </>
  )
}
export function Lineup() {
  const push = useRef(1)
  return (
    <group position={[0, 0, 36]}>
      {FRONT.map((l, i) => <group key={i} position={[i * 1.3 - 3.25, 0, 3]}><Actor look={l} speed={0} /></group>)}
      {MOVE.map(([l, v], i) => <group key={i} position={[i * 1.3 - 3.25, 0, 0]}><Actor look={l} speed={v} /></group>)}
      {FAST.map(([l, v], i) => <group key={i} position={[i * 1.3 - 3.25, 0, -6]}><Actor look={l} speed={v} /></group>)}
      {/* yang shalat menghadap Ka'bah (utara dari barisan ini) */}
      {PRAY.map(([l, p], i) => <group key={i} position={[4.9 + (i % 4) * 1.3, 0, 3 - Math.floor(i / 4) * 3]} rotation-y={Math.PI}><Actor look={l} speed={0} pray={p} /></group>)}
      {/* idtiba' (bahu kanan terbuka): dari depan, dari belakang, dan berjalan */}
      {[0, Math.PI, 0].map((r, i) => <group key={i} position={[11.6 + i * 1.3, 0, 3]} rotation-y={r}><Actor look={L.ihram} speed={i === 2 ? 1.25 : 0} idtiba /></group>)}
      <group position={[-5.2, 0, 3]}><Chair walk={push} /></group>
      <group position={[-6.8, 0, 3]}><Chair walk={push} rider={L.nenek} alone /></group>
      <group position={[-3.25, 0, -3]}><Holding /></group>
      <Copies />
    </group>
  )
}
