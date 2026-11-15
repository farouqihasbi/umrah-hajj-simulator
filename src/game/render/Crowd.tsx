'use client'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MATAF } from '../config/world'
import { Figures, type FiguresHandle } from './people/Figures'

/** Jamaah NPC yang bertawaf berlawanan arah jarum jam: pria berihram dan wanita berhijab (instancing). */
export function Crowd({ count, shadows }: { count: number; shadows: boolean }) {
  const fig = useRef<FiguresHandle>(null)
  const people = useMemo(
    () => Array.from({ length: count }, () => {
      const r = 17 + Math.pow(Math.random(), 0.8) * (MATAF.outer - 19)
      return { r, a: Math.random() * Math.PI * 2, w: (0.9 + Math.random() * 0.5) / r, bob: Math.random() * 6 }
    }),
    [count],
  )
  useFrame((state, dt) => {
    const f = fig.current
    if (!f) return
    const t = state.clock.elapsedTime
    for (let i = 0; i < people.length; i++) {
      const p = people[i]
      p.a += p.w * dt
      const ph = t * 5 + p.bob
      f.set(i, Math.cos(p.a) * p.r, Math.abs(Math.sin(ph)) * 0.03, -Math.sin(p.a) * p.r, Math.atan2(-Math.sin(p.a), -Math.cos(p.a)), ph)
    }
    f.commit()
  })
  return <Figures ref={fig} count={count} ctx="haram" shadows={shadows} />
}
