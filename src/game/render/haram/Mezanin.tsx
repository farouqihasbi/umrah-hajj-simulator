'use client'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { FAHD, MEZ, fromFahd } from '../../config/fahd'
import { FAHD_RISES } from '../../config/haramStairs'
import { MEZ15 } from '../../config/pintuMasaa'
import { fromMasaa } from '../../config/world'
import { Plaque } from '../madinah/parts'
import { ShowIf } from './MasaaUpper'
import { mezaninFahd, mezaninMasaa } from './mezaninGeo'
import { serambiGerbangTexture } from './serambiGerbangTex'

/** digambar selama pemain sedekat ini (m) dan di lantai yang bisa melihatnya */
const DEKAT = 85, LANTAI = 12.4, P15 = fromMasaa(MEZ15.x0, MEZ15.z)
/** satu bahan bergambar untuk seluruh mezanin; lampunya selalu terang */
function useBahan() {
  const b = useMemo(() => { const gambar = serambiGerbangTexture(), badan = new THREE.MeshStandardMaterial({ map: gambar, roughness: 0.5 }), lampu = new THREE.MeshBasicMaterial({ color: '#fff1d2' }); badan.name = 'mezanin'; badan.userData = { noBrick: true, sorot: 0.5 }; return { gambar, badan, lampu } }, [])
  useEffect(() => () => { b.gambar.dispose(); b.badan.dispose(); b.lampu.dispose() }, [b])
  return b
}
/** papan nama di balok tepi, menghadap ruang salat */
const papan = (s: 1 | -1, y: number): [number, number, number] => { const [x, z] = fromFahd(s * 31.05, MEZ.back[s] + 0.16); return [x, y - 0.42, z] }
/** mezanin bawah dan atas di kedua sisi Gerbang Raja Fahd (bentuk: mezaninGeo.ts). Hanya gambar; lantai dan tabrakannya di Inclines.tsx */
export function MezaninFahd() {
  const b = useBahan(), g = useMemo(() => FAHD_RISES.map((r) => ([1, -1] as const).map((s) => mezaninFahd(s, r.h0, r.mid))), [])
  useEffect(() => () => { for (const m of g.flat()) { m.badan.dispose(); m.lampu.dispose() } }, [g])
  return <>{g.map((sisi, i) => <ShowIf key={i} when={(x, y, z) => Math.hypot(x - FAHD.at[0], z - FAHD.at[1]) < DEKAT && (i ? y > LANTAI - 4 : y < LANTAI && y > -1)}>{sisi.map((m, k) => <group key={k}><mesh geometry={m.badan} material={b.badan} receiveShadow /><mesh geometry={m.lampu} material={b.lampu} /><Plaque lines={[i ? 'MEZANIN ATAS' : `MEZANIN · PINTU ${MEZ.no[k ? -1 : 1]}`, 'الميزانين']} position={papan(k ? -1 : 1, FAHD_RISES[i].mid)} ry={Math.PI - FAHD.ang} width={1.75} /></group>)}</ShowIf>)}</>
}
/** mezanin Pintu 15 Mas'a, dalam kerangka Mas'a */
export function MezaninMasaa() {
  const b = useBahan(), g = useMemo(mezaninMasaa, [])
  useEffect(() => () => { g.badan.dispose(); g.lampu.dispose() }, [g])
  return <ShowIf when={(x, y, z) => Math.hypot(x - P15[0], z - P15[1]) < DEKAT && y < LANTAI - 1}><mesh geometry={g.badan} material={b.badan} receiveShadow /><mesh geometry={g.lampu} material={b.lampu} /></ShowIf>
}
