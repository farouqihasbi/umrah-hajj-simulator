'use client'
import { useFrame } from '@react-three/fiber'
import { useEffect } from 'react'
import { lowerQuality, newMeter, perf, tick } from '../logic/perf'
import { QUALITY, useGame } from '../state/store'

/** mengukur FPS selama bermain dan menurunkan kualitas satu tingkat bila di bawah target, kecuali pemain memilih kualitasnya sendiri */
export function AutoQuality() {
  const quality = useGame((s) => s.quality), runId = useGame((s) => s.runId), zone = useGame((s) => s.zone), cap = useGame((s) => s.cap30)
  // tempat atau kualitas baru: pemanasan dan pengukuran dimulai lagi
  useEffect(() => { Object.assign(perf, newMeter()) }, [quality, runId, zone, cap])
  useFrame((_, dt) => {
    const g = useGame.getState()
    if (g.screen !== 'playing' || document.hidden) return
    if (!tick(perf, dt, g.cap30) || !g.qualityAuto) return
    const q = lowerQuality(g.quality)
    if (q) useGame.setState({ quality: q, ...(g.card ? {} : { card: { title: 'Gambar disesuaikan', body: `Kualitas grafis diturunkan ke "${QUALITY[q].label}" supaya gerakannya lancar di perangkat ini. Bisa diubah lagi di menu jeda.` } }) })
  })
  return null
}
