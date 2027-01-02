'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { playerPos } from '../../input/input'
import { useGame } from '../../state/store'
import type { Duduk } from '../../config/lorongBawah'
import { UPPER_H } from '../../config/fahd'
import { ATAS_SAF, atasTampak, jamaahAtas, perGerbang } from '../../data/jamaahAtas'
import { ATAP_SAF, atapTampak, jamaahAtap } from '../../data/jamaahAtap'
import { ROOF_Y } from '../../config/atap'
import { dasarTampak, jamaahDasar } from '../../data/jamaahDasar'
import { PRAY_POSE } from '../../data/haramPrayer'
import { makeLook } from '../people/look'
import { setWorshippers } from '../../logic/prayBarrier'
import { Figures, type FiguresHandle } from '../people/Figures'
import { ShowIf } from './MasaaUpper'

/** jamaah tanpa nama yang duduk diam di lantai setinggi `y` */
export function JamaahDuduk({ orang, y, benih = 9100 }: { orang: Duduk[]; y: number; benih?: number }) {
  const looks = useMemo(() => orang.map((o, i) => makeLook(benih + i * 13, 'haram', { female: o.wanita })), [orang, benih]), fig = useRef<FiguresHandle>(null), last = useRef<FiguresHandle | null>(null)
  useFrame(() => {
    const f = fig.current
    if (!f || f === last.current) return
    orang.forEach((o, i) => { f.set(i, o.x, y, o.z, o.ry, 0); f.pose(i, PRAY_POSE.duduk) }); f.commit(); last.current = f
  })
  return <Figures ref={fig} count={orang.length} ctx="haram" looks={looks} batas />
}
/** jamaah yang duduk di ruang salat lantai dasar di sekitar gerbang besar (data/jamaahDasar.ts) */
export function JamaahLantaiDasar() {
  const quality = useGame((s) => s.quality), orang = useMemo(() => jamaahDasar({ lite: 16, low: 32, medium: 72, high: 112 }[quality]), [quality])
  // pemain didorong pelan memutar, tidak menembus mereka (logic/prayBarrier.ts)
  useEffect(() => { setWorshippers('dasar', orang); return () => setWorshippers('dasar', []) }, [orang])
  return <ShowIf when={dasarTampak}><JamaahDuduk key={orang.length} orang={orang} y={0} benih={9800} /></ShowIf>
}
/** jamaah yang duduk di ruang salat lantai atas di sekitar gerbang besar (data/jamaahAtas.ts) */
export function JamaahLantaiAtas() {
  const quality = useGame((s) => s.quality), orang = useMemo(() => jamaahAtas({ lite: 16, low: 32, medium: 72, high: 112 }[quality]), [quality])
  useEffect(() => { setWorshippers('atas', orang.map((o) => ({ ...o, lantai: 1 }))); return () => setWorshippers('atas', []) }, [orang])
  // per gerbang, supaya yang di gerbang lain dan tertutup puluhan tiang tidak ikut digambar
  const kelompok = useMemo(() => perGerbang(orang), [orang])
  return <>{kelompok.map(({ at, isi }, i) => <ShowIf key={`${i}-${isi.length}`} when={(x, y, z) => Math.hypot(x - at[0], z - at[1]) < ATAS_SAF.tampak && atasTampak(x, y, z)}><JamaahDuduk orang={isi} y={UPPER_H} benih={12400 + i * 2000} /></ShowIf>)}</>
}
/** jamaah yang duduk di karpet saf atap (data/jamaahAtap.ts). Baru disusun saat pemain pertama kali naik, sama dengan karpetnya */
export function JamaahAtap() {
  const [atas, setAtas] = useState(false); useFrame(() => { if (!atas && atapTampak(0, playerPos.y)) setAtas(true) })
  return atas && <DiAtap />
}
function DiAtap() {
  const quality = useGame((s) => s.quality), kelompok = useMemo(() => jamaahAtap({ lite: 12, low: 30, medium: 60, high: 96 }[quality]), [quality])
  useEffect(() => { setWorshippers('atap', kelompok.flatMap((k) => k.isi.map((o) => ({ ...o, lantai: 2 })))); return () => setWorshippers('atap', []) }, [kelompok])
  return <>{kelompok.map(({ at, isi }, i) => <ShowIf key={`${i}-${isi.length}`} when={(x, y, z) => atapTampak(x, y) && Math.hypot(x - at[0], z - at[1]) < ATAP_SAF.tampak}><JamaahDuduk orang={isi} y={ROOF_Y} benih={21400 + i * 2000} /></ShowIf>)}</>
}
