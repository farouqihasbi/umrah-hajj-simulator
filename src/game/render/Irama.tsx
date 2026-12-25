'use client'
import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { frameDue } from '../logic/device'

/** batas 30 gambar per detik: dunia dimajukan sendiri dengan selisih waktu sebenarnya, jadi kecepatan berjalan tidak berubah */
export function Irama() {
  const advance = useThree((s) => s.advance), clock = useThree((s) => s.clock)
  useEffect(() => {
    let id = 0, last = performance.now()
    const t0 = last, base = clock.elapsedTime
    const loop = (now: number) => {
      id = requestAnimationFrame(loop)
      if (!frameDue(now, last)) return
      last = now; advance(base + (now - t0) / 1000)
    }
    id = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(id)
  }, [advance, clock])
  return null
}
