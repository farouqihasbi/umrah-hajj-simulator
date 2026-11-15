'use client'
import { Suspense, useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Sky } from '@react-three/drei'
import { Physics } from '@react-three/rapier'
import * as THREE from 'three'
import { playerPos } from '../input/input'
import { QUALITY, isMadinah, useGame } from '../state/store'
import { MadinahWorld } from './madinah/MadinahWorld'
import { Crowd } from './Crowd'
import { Companion } from './haram/Companion'
import { Haram } from './Haram'
import { Kaaba } from './Kaaba'
import { Masaa } from './Masaa'
import { AUTOPILOT, Player } from './Player'
import { installBrickStyle } from './brickStyle'
import { NavTrail } from './NavTrail'

// seluruh dunia memakai gaya balok mainan; dipasang sebelum material pertama dikompilasi
installBrickStyle()

/** tiang cahaya hijau di titik tujuan saat ini */
function GoalMarker() {
  const goal = useGame((s) => s.goal)
  const show = useGame((s) => s.screen === 'playing' && (s.mode !== 'free' || !!s.hnav))
  const slim = useGame((s) => !!s.hnav)
  if (!goal || !show) return null
  // saat navigasi peta aktif jalurnya digambar di lantai, jadi tiang dibuat ramping supaya tidak menutupi pandangan
  return (
    <group position={[goal[0], 0, goal[1]]} scale={slim ? [0.3, 1, 0.3] : [1, 1, 1]}>
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.6, 2, 40]} /><meshBasicMaterial color="#35e06f" /></mesh>
      <mesh position={[0, 9, 0]}><cylinderGeometry args={[1.8, 1.8, 18, 32, 1, true]} /><meshBasicMaterial color="#35e06f" transparent opacity={0.16} side={2} depthWrite={false} /></mesh>
    </group>
  )
}

/** matahari mengikuti pemain supaya bayangan tetap tajam di seluruh dunia */
function Sun({ shadows }: { shadows: boolean }) {
  const ref = useRef<THREE.DirectionalLight>(null)
  useFrame(() => {
    const l = ref.current
    if (!l) return
    l.position.set(playerPos.x - 60, 90, playerPos.z + 45)
    l.target.position.set(playerPos.x, 0, playerPos.z)
    l.target.updateMatrixWorld()
  })
  return (
    <directionalLight
      ref={ref} intensity={2.5} color="#fff3dc" castShadow={shadows}
      shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.05}
      shadow-camera-left={-70} shadow-camera-right={70} shadow-camera-top={70} shadow-camera-bottom={-70} shadow-camera-near={10} shadow-camera-far={260}
    />
  )
}

/** alat ukur `?stats=1`: jumlah draw call dan segitiga per frame ditulis ke atribut <html> dan ke sudut layar */
const STATS = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('stats')
function StatsProbe() {
  const gl = useThree((s) => s.gl)
  const n = useRef(0)
  useFrame(() => {
    // frame-frame awal ditulis semua (uji tanpa layar hanya menggambar beberapa frame), sesudahnya tiap 20 frame
    if (++n.current > 20 && n.current % 20) return
    const r = gl.info.render, el = document.documentElement
    el.dataset.calls = String(r.calls); el.dataset.tris = String(r.triangles)
    let box = document.getElementById('stats')
    if (!box) { box = document.createElement('div'); box.id = 'stats'; box.style.cssText = 'position:fixed;left:8px;bottom:56px;z-index:99;background:#14181c;color:#ffb347;font:700 12px ui-monospace,monospace;padding:4px 8px;border-radius:8px'; document.body.appendChild(box) }
    box.textContent = `draw ${r.calls} · tri ${r.triangles.toLocaleString('id-ID')}`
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

export function GameCanvas() {
  const quality = useGame((s) => s.quality)
  const runId = useGame((s) => s.runId)
  const paused = useGame((s) => s.screen !== 'playing' || s.bookOpen || s.navOpen)
  const q = QUALITY[quality]
  const madinah = useGame((s) => isMadinah(s.mode))
  return (
    <Canvas frameloop={AUTOPILOT ? 'never' : 'always'} shadows={q.shadows} dpr={[1, q.dpr]} camera={{ fov: 50, near: 0.2, far: 1800, position: [30, 14, 60] }} gl={{ antialias: quality !== 'low', powerPreference: 'high-performance' }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1 }}>
      {AUTOPILOT && <AutoAdvance />}
      {STATS && <StatsProbe />}
      {madinah ? (
        <Suspense fallback={null}>
          <MadinahWorld shadows={q.shadows} crowd={q.crowd} />
          <GoalMarker />
        </Suspense>
      ) : (
        <>
          <color attach="background" args={['#9ccbf2']} />
          <fog attach="fog" args={['#d3e6f6', 220, 1500]} />
          <Sky distance={4000} sunPosition={[-120, 160, 90]} turbidity={2.2} rayleigh={0.9} mieCoefficient={0.004} />
          <hemisphereLight args={['#e6f1ff', '#e9dcc0', 1.5]} />
          {/* cahaya pengisi dari arah berlawanan, tanpa bayangan, supaya sisi teduh balok putih tidak kelabu */}
          <directionalLight position={[90, 60, -70]} intensity={0.9} color="#eaf2ff" />
          <Sun shadows={q.shadows} />
          <Suspense fallback={null}>
            <Physics gravity={[0, -20, 0]} paused={paused} timeStep="vary">
              <Haram />
              <Kaaba />
              <Masaa crowd={Math.round(q.crowd / 3)} />
              <Player key={runId} />
            </Physics>
            <Crowd count={q.crowd} shadows={quality === 'high'} />
            <Companion />
            <GoalMarker />
            <NavTrail />
          </Suspense>
        </>
      )}
    </Canvas>
  )
}
