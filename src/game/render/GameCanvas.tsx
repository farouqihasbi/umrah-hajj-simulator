'use client'
import { langitHaram } from '../config/langit'
import { crowdFor, SEPI, haramAtmos, timeInfo } from '../config/timeOfDay'
import { memo, Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Sky } from '@react-three/drei'
import { perf } from '../logic/perf'
import { isThrifty } from '../logic/device'
import { AutoQuality } from './AutoQuality'
import { HematGambar } from './HematGambar'
import { HematTabrakan } from './HematTabrakan'
import { Irama } from './Irama'
import { setLite } from './hemat'
import { Physics } from '@react-three/rapier'
import * as THREE from 'three'
import { stepsFor } from '../data/madinahMission'
import { playerPos } from '../input/input'
import { QUALITY, isMadinah, isGuided, useGame } from '../state/store'
import { MadinahWorld } from './madinah/MadinahWorld'
import { lantaiKota } from './madinah/nabawiTangga'
import { Crowd } from './Crowd'
import { LINEUP, Lineup } from './people/Lineup'
import { Companion } from './haram/Companion'
import { Haram } from './Haram'
import { MATAF_Y } from '../config/turunMataf'
import { groundY } from '../config/haram'
import { inBasemenFahd } from '../config/basemenFahd'
import { inBasement } from '../config/lantaiMataf'
import { Kaaba } from './Kaaba'
import { Masaa } from './Masaa'
import { HideIfBoth } from './haram/MasaaUpper'
import { dalamPerluasan } from '../config/perluasan'
import { AUTOPILOT, Player } from './Player'
import { SkyLight } from './SkyLight'
import { installStoneStyle, setSorot, sorotFor } from './stoneStyle'
import { NavTrail } from './NavTrail'

// seluruh dunia memakai permukaan batu dan marmer; dipasang sebelum material pertama dikompilasi
installStoneStyle()

/** tiang cahaya hijau di titik tujuan saat ini */
function GoalMarker() {
  const goal = useGame((s) => s.goal)
  const show = useGame((s) => s.screen === 'playing' && (isGuided(s) || !!s.hnav))
  const slim = useGame((s) => !!s.hnav)
  // selama simulasi shalat pemain sudah di tempatnya dan tidak bergeser: tiangnya hanya menutupi gerakannya
  const praying = useGame((s) => s.mission.waited > 0 && stepsFor(s.mode)?.[s.mission.index]?.id === 'shalat')
  // Masjidil Haram: tiang berdiri di lantai tempat tujuannya berada (Mataf dan lorongnya 4,9 m di bawah lantai dasar)
  const y = useGame((s) => (!s.goal ? 0 : s.zone === 'city' ? lantaiKota(...s.goal) : isMadinah(s.mode) && s.zone !== 'makkah' ? 0 : s.savedY < 0 && (inBasement(...s.goal) || inBasemenFahd(...s.goal)) ? MATAF_Y : groundY(...s.goal)))
  if (!goal || !show || praying) return null
  // saat navigasi peta aktif jalurnya digambar di lantai, jadi tiang dibuat ramping supaya tidak menutupi pandangan
  return (
    <group position={[goal[0], y, goal[1]]} scale={slim ? [0.3, 1, 0.3] : [1, 1, 1]}>
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.6, 2, 40]} /><meshBasicMaterial color="#35e06f" /></mesh>
      <mesh position={[0, 9, 0]}><cylinderGeometry args={[1.8, 1.8, 18, 32, 1, true]} /><meshBasicMaterial color="#35e06f" transparent opacity={0.16} side={2} depthWrite={false} /></mesh>
    </group>
  )
}

/** matahari (atau cahaya bulan) mengikuti pemain supaya bayangan tetap tajam di seluruh dunia */
function Sun({ shadows, color, power, offset }: { shadows: boolean; color: string; power: number; offset: [number, number, number] }) {
  const ref = useRef<THREE.DirectionalLight>(null)
  useFrame(() => {
    const l = ref.current
    if (!l) return
    l.position.set(playerPos.x + offset[0], offset[1], playerPos.z + offset[2])
    l.target.position.set(playerPos.x, 0, playerPos.z)
    l.target.updateMatrixWorld()
  })
  return (
    <directionalLight
      ref={ref} intensity={power} color={color} castShadow={shadows}
      shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.14}
      shadow-camera-left={-70} shadow-camera-right={70} shadow-camera-top={70} shadow-camera-bottom={-70} shadow-camera-near={10} shadow-camera-far={260}
    />
  )
}

/** lampu masjid di sekitar pemain saat lampu menyala (Magrib sampai Subuh): menerangi ruang shalat dan halaman tanpa menambah draw call */
function NearLamp({ power }: { power: number }) {
  const ref = useRef<THREE.PointLight>(null)
  // 6,5 m di atas lantai tempat pemain berada, supaya lantai atas dan atap tidak disinari dari bawah;
  // sedikit ke arah kamera, bukan tepat di atas kepala: cahaya yang hanya menyerempet kain membuat busana tampak belang
  useFrame(({ camera: c }) => { ref.current?.position.set(playerPos.x + (c.position.x - playerPos.x) * 0.8, Math.max(0, playerPos.y) + 6.5, playerPos.z + (c.position.z - playerPos.z) * 0.8) })
  return <pointLight ref={ref} intensity={power} distance={70} decay={1.4} color="#ffe2a8" />
}

/** alat ukur `?stats=1`: jumlah draw call dan segitiga per frame ditulis ke atribut <html> dan ke sudut layar */
const STATS = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('stats')
function StatsProbe() {
  const gl = useThree((s) => s.gl), scene = useThree((s) => s.scene)
  const n = useRef(0)
  // alat uji: rincian segitiga per benda dibaca dari luar lewat window.__scene
  useEffect(() => { (window as unknown as { __scene?: THREE.Scene }).__scene = scene }, [scene])
  useFrame(() => {
    // frame-frame awal ditulis semua (uji tanpa layar hanya menggambar beberapa frame), sesudahnya tiap 20 frame
    if (++n.current > 20 && n.current % 20) return
    const r = gl.info.render, el = document.documentElement
    el.dataset.calls = String(r.calls); el.dataset.tris = String(r.triangles)
    let box = document.getElementById('stats')
    if (!box) { box = document.createElement('div'); box.id = 'stats'; box.style.cssText = 'position:fixed;left:8px;bottom:56px;z-index:99;background:#14181c;color:#ffb347;font:700 12px ui-monospace,monospace;padding:4px 8px;border-radius:8px'; document.body.appendChild(box) }
    box.textContent = `${perf.fps === null ? 'FPS: mengukur…' : `FPS ${perf.fps} (terendah ${perf.min})`} · ${useGame.getState().quality} · draw ${r.calls} · tri ${r.triangles.toLocaleString('id-ID')}`
  })
  return null
}

/** Mode uji: majukan frame dengan waktu buatan (1/60 detik) agar hasilnya tidak bergantung pada jam perangkat. */
function AutoAdvance() {
  const advance = useThree((s) => s.advance)
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    // uji otomatis hanya butuh fisika dan logika; menggambar dilewati supaya cepat di mesin tanpa GPU
    gl.render = () => {}
    let t = 0
    const id = setInterval(() => { for (let i = 0; i < 3; i++) advance((t += 1 / 60)) }, 4)
    return () => clearInterval(id)
  }, [advance, gl])
  return null
}

/** dibungkus `memo`: perubahan layar atau HUD di Game tidak menyusun ulang seluruh dunia 3D */
export const GameCanvas = memo(function GameCanvas() {
  const quality = useGame((s) => s.quality)
  const runId = useGame((s) => s.runId)
  const paused = useGame((s) => s.screen !== 'playing' || s.bookOpen || s.navOpen)
  const q = QUALITY[quality], sepi = useGame((s) => s.sepi)
  const madinah = useGame((s) => isMadinah(s.mode))
  const tod = useGame((s) => s.tod), jam = useGame((s) => s.jam)
  const env = !isThrifty(quality) && !AUTOPILOT, cap = useGame((s) => s.cap30) && !AUTOPILOT
  setLite(quality === 'lite')
  setSorot(sorotFor(timeInfo(tod).lamps, tod === 'magrib' || tod === 'subuh'))
  const atmos = useMemo(() => (jam === null ? haramAtmos(tod) : langitHaram(new Date(jam))), [tod, jam]), lamps = timeInfo(tod).lamps
  return (
    <Canvas frameloop={AUTOPILOT || cap ? 'never' : 'always'} shadows={q.shadows} dpr={q.dpr < 1 ? q.dpr : [1, q.dpr]} camera={{ fov: 50, near: 0.2, far: 1800, position: [30, 14, 60] }} gl={{ antialias: !isThrifty(quality), powerPreference: 'high-performance' }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 0.88 }}>
      {AUTOPILOT && <AutoAdvance />}
      {STATS && <StatsProbe />}
      {!AUTOPILOT && <AutoQuality />}
      {!AUTOPILOT && <HematGambar />}
      {cap && <Irama />}
      {madinah ? (
        <Suspense fallback={null}>
          <MadinahWorld shadows={q.shadows} crowd={sepi ? SEPI : q.crowd} />
          <GoalMarker />
        </Suspense>
      ) : (
        <>
          {/* langit, kabut dan cahaya mengikuti waktu yang dipilih (config/timeOfDay.ts) atau jam Arab Saudi (config/langit.ts); Zuhur pilihan sama dengan tampilan semula */}
          <color attach="background" args={[atmos.bg]} />
          <fog attach="fog" args={[atmos.fog, 220, 1500]} />
          {atmos.sky && <Sky distance={4000} sunPosition={atmos.sky} turbidity={2.2} rayleigh={0.9} mieCoefficient={0.004} />}
          <hemisphereLight args={[atmos.hemi[0], atmos.hemi[1], atmos.hemi[2] * (env ? 0.62 : 1)]} />
          {env && <SkyLight sky={atmos.hemi[0]} ground={atmos.hemi[1]} sun={atmos.sun.color} dir={atmos.sun.offset} power={0.5 * Math.min(1, atmos.hemi[2])} />}
          {/* cahaya pengisi dari arah berlawanan, tanpa bayangan, supaya sisi teduh tidak kelabu */}
          <directionalLight position={[90, 60, -70]} intensity={atmos.fill * (env ? 0.45 : 1)} color="#eaf2ff" />
          {lamps && <NearLamp power={tod === 'magrib' ? 45 : 90} />}
          <Sun shadows={q.shadows && atmos.sun.shadow} color={atmos.sun.color} power={atmos.sun.power} offset={atmos.sun.offset} />
          <Suspense fallback={null}>
            <Physics gravity={[0, -20, 0]} paused={paused} timeStep="vary">
              <HematTabrakan />
              <Haram night={lamps} />
              <group position={[0, MATAF_Y, 0]}><Kaaba /></group>
              <HideIfBoth when={dalamPerluasan}><Masaa crowd={crowdFor(Math.round(q.crowd / 3), tod, sepi)} night={lamps} /></HideIfBoth>
              <Player key={runId} />
            </Physics>
            {LINEUP ? <Lineup /> : <Crowd count={crowdFor(q.crowd, tod, sepi)} pray={timeInfo(tod).pray} shadows={quality === 'high' && atmos.sun.shadow} />}
            <Companion />
            <GoalMarker />
            <NavTrail />
          </Suspense>
        </>
      )}
    </Canvas>
  )
})
