'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { SEPI, timeInfo } from '../../config/timeOfDay'
import { crowdPose, lodEvery, sidestep, type CrowdPose } from '../../data/haramCrowd'
import { PRAY_POSE, prayPose, type PrayPose } from '../../data/haramPrayer'
import { TAMPIL, ambang, dekatPelataran, pelataranNabawi, tampilan, tinggiPelataran, type Kelas } from '../../data/pelataranNabawi'
import { playerPos } from '../../input/input'
import { setWorshippers } from '../../logic/prayBarrier'
import { QUALITY, useGame } from '../../state/store'
import { Figures, type FiguresHandle } from '../people/Figures'
import { carpetTexture } from '../textures'

/** sajadah di bawah orang yang bersaf dan sedang digambar: satu panggilan gambar; warnanya tetap menurut orangnya */
const SAJADAH = { w: 0.68, d: 1.16, warna: ['#7a2630', '#0E4F45', '#2c4a78', '#6b4a2a', '#8a6a2c', '#4a2f5a'].map((c) => new THREE.Color(c)) }
function useSajadah(n: number) {
  const m = useMemo(() => {
    const g = new THREE.PlaneGeometry(SAJADAH.w, SAJADAH.d), tex = carpetTexture('#ffffff', 'rgba(60,45,20,.75)', 1, 1); g.rotateX(-Math.PI / 2); tex.repeat.set(1, 1)
    const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, userData: { noBrick: true } }), n)
    im.setColorAt(0, SAJADAH.warna[0]); im.frustumCulled = false; im.receiveShadow = true; im.count = 0; return im
  }, [n])
  useEffect(() => () => { const a = m.material as THREE.MeshStandardMaterial; m.geometry.dispose(); a.map?.dispose(); a.dispose(); m.dispose() }, [m])
  return m
}

/** penghuni diperiksa sebagian tiap frame: satu putaran penuh selama ini (frame) */
const PUTARAN = 24
/** orang yang duduk sedekat ini (m) mendorong pemain pelan memutar (logic/prayBarrier.ts) */
const DORONG = 12
function Orang({ ramai }: { ramai: number }) {
  const quality = useGame((s) => s.quality), T = TAMPIL[quality]
  const P = useMemo(pelataranNabawi, []), giliran = useMemo(() => tampilan(T.n), [T]), looks = useMemo(() => giliran.map((g) => g.look), [giliran])
  const fig = useRef<FiguresHandle>(null), sajadah = useSajadah(T.n), M = useMemo(() => new THREE.Matrix4(), [])
  // orang → nomor gambar (-1 = tidak digambar), nomor gambar yang sedang kosong per kelas, dan orang yang sedang digambar
  const st = useMemo(() => {
    const kosong: Record<Kelas, number[]> = { petugas: [], wanita: [], pria: [] }; giliran.forEach((g, i) => kosong[g.kelas].push(i))
    return { di: new Int16Array(P.length).fill(-1), kosong, hidup: new Set<number>(), mulai: 0, frame: 0, last: null as FiguresHandle | null, warm: 0, pose: { x: 0, z: 0, ry: 0, moving: false, y: 0 } as CrowdPose, sikap: { step: 'qiyam', bend: 0, leg: 0, arm: 0, knee: 0, fold: 0 } as PrayPose, dorong: '' }
  }, [P, giliran])
  useEffect(() => () => setWorshippers('pelataranNabawi', []), [])
  useFrame((state) => {
    const f = fig.current
    if (!f) return
    if (st.last !== f) { st.last = f; st.warm = 3; giliran.forEach((_, i) => f.set(i, 0, -60, 0, 0, 0)) }
    const semua = st.warm > 0
    if (semua) st.warm--
    st.frame++
    const t = state.clock.elapsedTime, px = playerPos.x, pz = playerPos.z, cam = state.camera.position, Q = st.pose
    const taruh = (k: number, i: number, tiap: number) => {
      const w = P[k]
      // fase dan naik-turun langkahnya dihitung Figures dari perpindahan orangnya; argumen terakhir hanya berarti berjalan atau diam
      f.set(i, Q.x, Q.moving ? tinggiPelataran(Q.x, Q.z) : 0, Q.z, Q.ry, Q.moving && tiap === 1 ? 1 : 0)
      f.pose(i, w.salat ? prayPose(w.salat, t, st.sikap) : w.duduk ? PRAY_POSE.duduk : PRAY_POSE.itidal)
    }
    // siapa yang digambar: pelan-pelan bergiliran; begitu dipasang atau pemain berpindah jauh, sekaligus
    let alas = semua
    const n = semua ? P.length : Math.ceil(P.length / PUTARAN)
    for (let a = 0; a < n; a++) {
      const k = st.mulai = (st.mulai + 1) % P.length, w = P[k], ada = st.di[k]
      crowdPose(w.npc, t, Q)
      const d = Math.hypot(Q.x - px, Q.z - pz), batas = ambang(d, T.r0, T.jauh, w.kelas === 'petugas' ? 1 : ramai)
      if (ada < 0) {
        if (w.u >= batas) continue
        const i = st.kosong[w.kelas].pop(); if (i === undefined) continue
        st.di[k] = i; st.hidup.add(k); taruh(k, i, 1); alas ||= !!w.alas
      } else if (w.u >= batas * 1.15) { f.set(ada, 0, -60, 0, 0, 0); st.di[k] = -1; st.hidup.delete(k); st.kosong[w.kelas].push(ada); alas ||= !!w.alas }
    }
    if (alas) {
      let c = 0
      for (const k of st.hidup) if (P[k].alas) { const [x, z] = P[k].npc.stand!.pos; sajadah.setMatrixAt(c, M.makeTranslation(x, 0.02, z + 0.3)); sajadah.setColorAt(c++, SAJADAH.warna[(k * 7) % SAJADAH.warna.length]) }
      sajadah.count = c; sajadah.instanceMatrix.needsUpdate = true; if (sajadah.instanceColor) sajadah.instanceColor.needsUpdate = true
    }
    for (const k of st.hidup) {
      const w = P[k]
      if (!semua && !w.npc.path && !w.salat) continue            // yang duduk dan berdiri cukup ditaruh sekali
      crowdPose(w.npc, t, Q)
      const tiap = semua ? 1 : lodEvery(Math.hypot(Q.x - cam.x, Q.z - cam.z))
      if ((st.frame + k) % tiap) continue
      if (Q.moving) sidestep(Q, px, pz, false)
      taruh(k, st.di[k], tiap)
    }
    f.commit()
    if (st.frame % 20 === 0) {
      const L: { x: number; z: number; ry: number }[] = []; let kunci = ''
      for (const k of st.hidup) { const w = P[k]; if (!w.duduk) continue; const { pos: [x, z], ry } = w.npc.stand!; if (Math.hypot(x - px, z - pz) < DORONG) { L.push({ x, z, ry }); kunci += `${k},` } }
      if (kunci !== st.dorong) { st.dorong = kunci; setWorshippers('pelataranNabawi', L) }
    }
  })
  return <><Figures key={T.n} ref={fig} count={T.n} ctx="city" looks={looks} shadows={quality === 'high'} /><primitive object={sajadah} /></>
}
/** jamaah pelataran Masjid Nabawi (data/pelataranNabawi.ts): terpasang selama pemain di pelataran atau di sekitarnya */
export function JamaahPelataran() {
  const [dekat, setDekat] = useState(false), ramai = useGame((s) => timeInfo(s.tod).crowd * (s.sepi ? Math.min(1, SEPI / QUALITY[s.quality].crowd) : 1))
  useFrame(() => { const v = dekatPelataran(playerPos.x, playerPos.z); if (v !== dekat) setDekat(v) })
  return dekat ? <Orang ramai={ramai} /> : null
}
