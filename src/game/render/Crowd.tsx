'use client'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { buildCrowd, crowdPose, lodEvery, sidestep, type CrowdPose } from '../data/haramCrowd'
import { playerPos } from '../input/input'
import { Figures, type FiguresHandle } from './people/Figures'

/**
 * Kerumunan Masjidil Haram (data/haramCrowd.ts): jamaah tawaf berlawanan arah jarum jam, lanjut usia, rombongan, jamaah berdiri,
 * pengunjung gerbang, dan petugas. Semua digambar dengan instancing yang sama, jadi jumlah draw call tidak bergantung pada peran.
 */
export function Crowd({ count, shadows }: { count: number; shadows: boolean }) {
  const fig = useRef<FiguresHandle>(null)
  const npcs = useMemo(() => buildCrowd(count), [count])
  const looks = useMemo(() => npcs.map((n) => n.look), [npcs])
  const st = useRef({ frame: 0, last: null as FiguresHandle | null, warm: 0, pose: { x: 0, z: 0, ry: 0, moving: false } as CrowdPose })
  useFrame((state) => {
    const f = fig.current, s = st.current
    if (!f) return
    // gambar pertama (atau setelah model selesai dimuat): semua orang ditempatkan dulu, baru sesudahnya yang jauh diperbarui lebih jarang
    if (s.last !== f) { s.last = f; s.warm = 4 }
    const all = s.warm > 0
    if (all) s.warm--
    s.frame++
    const t = state.clock.elapsedTime, cam = state.camera.position, P = s.pose
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i]
      crowdPose(n, t, P)
      const every = all ? 1 : lodEvery(Math.hypot(P.x - cam.x, P.z - cam.z))
      if ((s.frame + i) % every) continue
      if (P.moving) sidestep(P, playerPos.x, playerPos.z, !!n.ring)
      // orang yang jauh atau berdiri: tanpa ayunan langkah
      const ph = P.moving && every === 1 ? t * 5 + n.bob : 0
      f.set(i, P.x, P.moving ? Math.abs(Math.sin(t * 5 + n.bob)) * 0.03 : 0, P.z, P.ry, ph)
    }
    f.commit()
  })
  return <Figures ref={fig} count={count} ctx="haram" shadows={shadows} looks={looks} />
}
