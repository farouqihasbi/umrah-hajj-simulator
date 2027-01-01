'use client'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGame } from '../../state/store'
import type { Duduk } from '../../config/lorongBawah'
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
