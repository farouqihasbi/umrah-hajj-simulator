'use client'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { buildCrowd, crowdPose, worshippersOf, lodEvery, sidestep, type CrowdPose } from '../data/haramCrowd'
import { PRAY_POSE, PRAY_SHARE, prayPose, type PrayPose, type PrayStep } from '../data/haramPrayer'

/** alat uji: ?shalat=ruku|sujud|duduk|qiyam membekukan semua jamaah zona shalat pada satu gerakan (untuk tangkapan layar) */
const FORCE_PRAY = (typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('shalat') : null) as PrayStep | null
import { MAIN_OUTER, inPoly, underRoof } from '../config/haram'
import { RUANG, diLuarBangunan, diRuangDasar, matafTertutup } from '../config/ruangDasar'
import { dibalikPerluasan, lewatPintu } from '../config/perluasan'
import { WHEEL_MIN_CROWD } from '../data/haramUpper'
import { UPPER_H, levelAt } from '../config/fahd'
import { playerPos } from '../input/input'
import { setWorshippers } from '../logic/prayBarrier'
import { HaramWheelchair } from './people/Wheelchair'
import { Figures, type FiguresHandle } from './people/Figures'

/**
 * Kerumunan Masjidil Haram (data/haramCrowd.ts): jamaah tawaf berlawanan arah jarum jam, lanjut usia, rombongan, jamaah berdiri,
 * pengunjung gerbang, petugas, dan jamaah di zona shalat (gerakan shalat lewat sikap badan per orang). Semua digambar dengan instancing yang sama, jadi jumlah draw call tidak bergantung pada peran.
 */
export function Crowd({ count, shadows, pray = PRAY_SHARE }: { count: number; shadows: boolean; /** bagian jamaah di zona shalat */ pray?: number }) {
  const fig = useRef<FiguresHandle>(null)
  const npcs = useMemo(() => buildCrowd(count, 7, pray), [count, pray])
  const looks = useMemo(() => npcs.map((n) => n.look), [npcs])
  // penghalang lembut untuk pemain di sekitar jamaah yang sedang di saf (logic/prayBarrier.ts)
  useEffect(() => {
    setWorshippers('utama', worshippersOf(npcs))
    return () => setWorshippers('utama', [])
  }, [npcs])
  const st = useRef({ frame: 0, last: null as FiguresHandle | null, warm: 0, tutup: false, jauh: false, atas: false, pose: { x: 0, z: 0, ry: 0, moving: false, y: 0 } as CrowdPose, pray: { step: 'qiyam', bend: 0, leg: 0, arm: 0, knee: 0, fold: 0 } as PrayPose })
  useFrame((state) => {
    const f = fig.current, s = st.current
    if (!f) return
    // gambar pertama (atau setelah model selesai dimuat): semua orang ditempatkan dulu, baru sesudahnya yang jauh diperbarui lebih jarang
    if (s.last !== f) { s.last = f; s.warm = 4 }
    const all = s.warm > 0
    if (all) s.warm--
    s.frame++
    const t = state.clock.elapsedTime, cam = state.camera.position, P = s.pose
    // lantai atas disembunyikan selama pemain di lantai dasar di bawah atap (render/haram/Building.tsx: HideWhenInside); orangnya ikut disembunyikan.
    // dari atap, orang di bawah pelatnya tertutup dan tidak perlu digambar
    const hideUp = levelAt(playerPos.y) === 0 && underRoof(playerPos.x, playerPos.z), roof = levelAt(playerPos.y) === 2
    // pemain dan kameranya di dalam atau di balik Perluasan Raja Abdullah: dari orang di bangunan utama hanya yang segaris dengan pintu gedung itu yang digambar
    const tutup = dibalikPerluasan(playerPos.x, playerPos.y, playerPos.z) && dibalikPerluasan(cam.x, cam.y, cam.z)
    // dari ruang salat yang jauh dari tepi Mataf dan dari pelataran, orang di lantai Mataf tertutup tepi lantainya (config/ruangDasar.ts)
    const tertutup = (p: { x: number; y: number; z: number }) => diRuangDasar(p.x, p.y, p.z, RUANG.mataf) || diLuarBangunan(p.x, p.y, p.z, RUANG.mataf), jauh = tertutup(playerPos) && tertutup(cam)
    // dari ruang salat lantai atas: orang di lantai Mataf tertutup tepi lantainya, dan orang di lantai dasar tertutup lantai kecuali di dekat lubang tangga
    const atas = matafTertutup(playerPos.x, playerPos.y, playerPos.z) && matafTertutup(cam.x, cam.y, cam.z)
    if (tutup !== s.tutup || jauh !== s.jauh || atas !== s.atas) { s.tutup = tutup; s.jauh = jauh; s.atas = atas; s.warm = 1 }
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i]
      crowdPose(n, t, P)
      const every = all ? 1 : lodEvery(Math.hypot(P.x - cam.x, P.z - cam.z))
      if ((s.frame + i) % every) continue
      if (((jauh || atas) && P.y < -1) || (atas && P.y < UPPER_H - 2 && Math.hypot(P.x - cam.x, P.z - cam.z) > RUANG.bawah)) { f.set(i, P.x, -60, P.z, P.ry, 0); continue }
      if (tutup && inPoly(P.x, P.z, MAIN_OUTER) && !lewatPintu(cam.x, cam.z, [P.x, P.z])) { f.set(i, P.x, -60, P.z, P.ry, 0); continue }
      if (n.pray) {
        const q = prayPose(n.pray, t, s.pray), k = FORCE_PRAY && PRAY_POSE[FORCE_PRAY]
        f.set(i, P.x, P.y, P.z, P.ry, 0); f.pose(i, k || q); continue
      }
      if (P.hidden || (hideUp && P.y > 9) || (roof && underRoof(P.x, P.z))) { f.set(i, P.x, -60, P.z, P.ry, 0); continue }
      if (P.moving && Math.abs(P.y - playerPos.y) < 2) sidestep(P, playerPos.x, playerPos.z, !!n.ring)
      // orang yang jauh atau berdiri: tanpa ayunan langkah
      const rate = n.role === 'lansia' ? 3.6 : 5, ph = P.moving && every === 1 ? t * rate + n.bob : 0
      f.set(i, P.x, P.y + (P.moving ? Math.abs(Math.sin(t * rate + n.bob)) * 0.03 : 0), P.z, P.ry, ph)
    }
    f.commit()
  })
  return <><Figures ref={fig} count={count} ctx="haram" batas shadows={shadows} looks={looks} />{count >= WHEEL_MIN_CROWD && <HaramWheelchair />}</>
}
