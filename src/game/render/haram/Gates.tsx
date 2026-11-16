'use client'
import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { CuboidCollider } from '@react-three/rapier'
import { GATES, HH, type Gate } from '../../config/haram'
import { GATE_BAND, GATE_FETCH, GATE_NEAR, gateFrame, gateSpec } from '../../config/haramGates'
import { detailOn } from '../../logic/lod'
import { Plaque } from '../madinah/parts'

// warna portal prosedural; model balok (tools/blender/build_haram_gates.py) memakai warna yang sama supaya pergantian tingkat detail tidak mencolok
const MARBLE = '#8f98a8', CREAM = '#ecdfb8', WHITE = '#fbf9f3', DARK = '#2b2f38', SHADE = '#3a2c1a', BRONZE = '#8a6a2a'

/** bila model gagal dimuat, tidak ada yang ditampilkan di sini dan portal prosedural tetap dipakai */
class Quiet extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? null : this.props.children }
}
function BrickGate({ url, onReady }: { url: string; onReady: () => void }) {
  const gltf = useGLTF(url)
  const scene = useMemo(() => {
    const s = gltf.scene.clone(true)
    s.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      // balok di model ini geometri sungguhan, jadi pola balok dari shader tidak dipakai; bayangan dijatuhkan balok sederhana di bawah
      const mat = (m.material as THREE.MeshStandardMaterial).clone(); mat.userData.noBrick = true
      m.material = mat; m.castShadow = false; m.receiveShadow = true
    })
    return s
  }, [gltf.scene])
  useEffect(() => { onReady() }, [onReady])
  return <primitive object={scene} />
}

/**
 * Satu gerbang: portal prosedural (tampilan jauh dan cadangan), dan untuk empat gerbang utama model balok sungguhan dari dekat.
 * Berkas model baru diunduh ketika kamera mendekat (`GATE_FETCH`), jadi pemain hanya mengunduh gerbang yang didatanginya.
 * Sumbu lokal: x sepanjang dinding, +z ke luar bangunan.
 */
function GatePortal({ g }: { g: Gate }) {
  const spec = gateSpec(g), f = useMemo(() => gateFrame(g), [g])
  const { half, pier, h, front, back, clear } = spec
  const W = half * 2, full = W + pier * 2, zc = (front - back) / 2, depth = front + back
  const lf = front - 0.5, lb = back >= 1 ? back - 0.5 : back, lzc = (lf - lb) / 2, ld = lf + lb
  const simple = useRef<THREE.Group>(null), brick = useRef<THREE.Group>(null), state = useRef({ ready: false, on: false })
  const [fetch, setFetch] = useState(false)
  useFrame(({ camera }) => {
    if (!spec.url) return
    const st = state.current, d = Math.hypot(camera.position.x - f.x, camera.position.z - f.z)
    if (!fetch && d < GATE_FETCH) setFetch(true)
    st.on = st.ready && detailOn(d, st.on, GATE_NEAR, GATE_BAND)
    if (brick.current) brick.current.visible = st.on
    if (simple.current) simple.current.visible = !st.on
  })
  const name = g.no ? `${g.name} · ${g.no}` : g.name, signW = W - 1, signH = (signW * 224) / 512
  return (
    <group position={[f.x, 0, f.z]} rotation={[0, f.ry, 0]}>
      <group ref={simple}>
        {/* dua pilar marmer abu-abu, ambang krem, pinggiran atas bergerigi, dan pita bergaris gelap-terang di atas bukaan */}
        {[-1, 1].map((s) => <mesh key={s} position={[s * (half + pier / 2), h / 2, zc]} castShadow><boxGeometry args={[pier, h, depth]} /><meshStandardMaterial color={MARBLE} roughness={0.6} /></mesh>)}
        <mesh position={[0, (h + clear + 0.9) / 2, lzc]} castShadow><boxGeometry args={[W, h - clear - 0.9, ld]} /><meshStandardMaterial color={CREAM} roughness={0.7} /></mesh>
        <mesh position={[0, h + 0.3, zc]}><boxGeometry args={[full + 0.6, 0.6, depth + 0.6]} /><meshStandardMaterial color={CREAM} roughness={0.6} /></mesh>
        {Array.from({ length: 12 }, (_, k) => <mesh key={`c${k}`} position={[-full / 2 + 1 + k * ((full - 2) / 11), h + 1.3, zc]}><boxGeometry args={[1.1, 1.4, depth + 0.2]} /><meshStandardMaterial color={WHITE} roughness={0.5} /></mesh>)}
        {Array.from({ length: 14 }, (_, k) => <mesh key={`v${k}`} position={[-W / 2 + (k + 0.5) * (W / 14), clear + 0.6, lzc]}><boxGeometry args={[W / 14, 1.2, ld + 0.5]} /><meshStandardMaterial color={k % 2 ? WHITE : DARK} roughness={0.5} userData={{ noBrick: true }} /></mesh>)}
        {[-1, 1].map((s) => <mesh key={`g${s}`} position={[s * (half + pier / 2), h * 0.62, zc]}><boxGeometry args={[1.6, 5, depth + 0.2]} /><meshStandardMaterial color={SHADE} roughness={0.6} userData={{ noBrick: true }} /></mesh>)}
        {!spec.open && <mesh position={[0, clear / 2, lf - 2]}><boxGeometry args={[W, clear, 0.4]} /><meshStandardMaterial color={BRONZE} roughness={0.4} metalness={0.5} /></mesh>}
      </group>
      {spec.url && (
        <group ref={brick} visible={false}>
          {fetch && <Quiet><Suspense fallback={null}><BrickGate url={spec.url} onReady={() => { state.current.ready = true }} /></Suspense></Quiet>}
          {/* pelempar bayangan: tiga balok tak terlihat (dua pilar dan ambang) */}
          {[-1, 1].map((s) => <mesh key={s} position={[s * (half + pier / 2), h / 2, zc]} castShadow><boxGeometry args={[pier, h, depth]} /><meshBasicMaterial colorWrite={false} depthWrite={false} /></mesh>)}
          <mesh position={[0, (h + clear + 0.9) / 2, lzc]} castShadow><boxGeometry args={[W, h - clear - 0.9, ld]} /><meshBasicMaterial colorWrite={false} depthWrite={false} /></mesh>
        </group>
      )}
      {/* papan nama di luar (nama gerbang yang sebenarnya; tidak ada tulisan hiasan) dan penunjuk arah di dalam */}
      <Plaque lines={[name, g.ar]} position={[0, clear + 1.7 + signH / 2, lf + 0.2]} width={signW} />
      {spec.open
        ? g.on === 'masaa'
          ? <Plaque lines={[g.name, g.ar]} position={[0, 5.4, -lb - 0.2]} ry={Math.PI} width={4} />
          : <Plaque lines={['Ke Mataf', 'المطاف']} position={[0, 13, -lb - 0.2]} ry={Math.PI} width={7} />
        : <Plaque lines={['Belum dibuka di simulasi ini']} position={[0, 3.2, lf - 1.6]} width={Math.min(12, W - 4)} />}
      {/* di ketinggian lantai 2 bukaan gerbang tertutup dinding ambang, jadi diberi tabrakan supaya pemain tidak jatuh keluar */}
      {g.on === 'main' && <CuboidCollider args={[half, (HH.main - 9.5) / 2, 1]} position={[0, (HH.main + 9.5) / 2, 0]} />}
      {/* empat gerbang utama: pilarnya padat, supaya pemain dan kamera tidak menembus susunan balok */}
      {spec.url && [-1, 1].map((s) => <CuboidCollider key={s} args={[pier / 2, h / 2, depth / 2]} position={[s * (half + pier / 2), h / 2, zc]} />)}
      {!spec.open && <CuboidCollider args={[half, clear / 2, 1]} position={[0, clear / 2, lf - 2]} />}
    </group>
  )
}

/** semua gerbang bernama dan bernomor pada posisi OSM: dinding bangunan utama, dinding timur Mas'a, dan Gerbang Raja Abdullah di perluasan utara */
export function HaramGates() {
  return <>{GATES.map((g) => <GatePortal key={g.id} g={g} />)}</>
}
