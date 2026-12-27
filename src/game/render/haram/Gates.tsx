'use client'
import { useMemo } from 'react'
import { CuboidCollider } from '@react-three/rapier'
import { GATES, HH, type Gate } from '../../config/haram'
import { GATE_SPECS, gateFrame, gateSpec } from '../../config/haramGates'
import { Plaque } from '../madinah/parts'
import { GATE_COLOR, gateGeometry, type GateMat } from './gateGeo'

const BRONZE = '#8a6a2a'

/** Satu gerbang: portal berlengkung lancip dari render/haram/gateGeo.ts. Sumbu lokal: x sepanjang dinding, +z ke luar bangunan. */
function GatePortal({ g }: { g: Gate }) {
  const spec = gateSpec(g), f = useMemo(() => gateFrame(g), [g])
  const { half, pier, h, front, back, clear, y = 0 } = spec
  const W = half * 2, zc = (front - back) / 2, depth = front + back
  const lf = front - 0.5, lb = back >= 1 ? back - 0.5 : back
  const geo = useMemo(() => gateGeometry(spec), [spec])
  const name = g.no ? `${g.name} · ${g.no}` : g.name, signW = y ? 7.6 : W - 1, signH = (signW * 224) / 512
  return (
    <group position={[f.x, y, f.z]} rotation={[0, f.ry, 0]}>
      {(Object.keys(geo) as GateMat[]).map((k) => <mesh key={k} geometry={geo[k]} castShadow={k === 'marble' || k === 'cream'} receiveShadow><meshStandardMaterial color={GATE_COLOR[k]} roughness={0.5} userData={{ sorot: 0.42 }} /></mesh>)}
      {/* pintu perunggu untuk gerbang yang zonanya belum dibuka */}
      {!spec.open && <mesh position={[0, clear / 2, lf - 2]}><boxGeometry args={[W, clear, 0.4]} /><meshStandardMaterial color={BRONZE} roughness={0.4} metalness={0.7} userData={{ noBrick: true }} /></mesh>}
      {/* papan nama di luar (nama gerbang yang sebenarnya; tidak ada tulisan hiasan) dan penunjuk arah di dalam */}
      <Plaque lines={[name, g.ar]} position={[0, clear + 1.7 + signH / 2, lf + 0.2]} width={signW} />
      {spec.open
        ? g.on === 'masaa'
          ? <Plaque lines={[g.name, g.ar]} position={[0, 5.4, -lb - 0.2]} ry={Math.PI} width={4} />
          : <Plaque lines={y ? ['Jembatan Ajyad · turun', 'جسر أجياد'] : ['Ke Mataf', 'المطاف']} position={[0, y ? clear + 1.2 : 13, -lb - 0.2]} ry={Math.PI} width={y ? 5 : 7} />
        : <Plaque lines={['Belum dibuka di simulasi ini']} position={[0, 3.2, lf - 1.6]} width={Math.min(12, W - 4)} />}
      {/* di ketinggian lantai 2 bukaan gerbang tertutup dinding ambang, jadi diberi tabrakan supaya pemain tidak jatuh keluar */}
      {y > 0 && <>
        <CuboidCollider args={[half, (HH.main - y - clear) / 2, 1]} position={[0, (HH.main - y + clear) / 2, 0]} />
        {/* kaki portal menerus sampai pelataran, di kiri dan kanan ujung jembatan */}
        {[-1, 1].map((s) => <group key={s} position={[s * (half + pier / 2), (h - y) / 2, zc]}><CuboidCollider args={[pier / 2, (h + y) / 2, depth / 2]} /><mesh position={[0, -h / 2, 0]} castShadow receiveShadow><boxGeometry args={[pier, y, depth]} /><meshStandardMaterial color={GATE_COLOR.marble} roughness={0.5} userData={{ sorot: 0.42 }} /></mesh></group>)}
        {/* di dinding lantai dasar di bawahnya, terbaca dari dalam lorong */}
        <Plaque lines={[`Pintu ${g.no} di lantai atas`, `${g.ar} · الدور الأول`]} position={[0, 4 - y, -2.15]} ry={Math.PI} width={5} />
      </>}
      {g.on === 'main' && !y && <CuboidCollider args={[half, (HH.main - HH.ring) / 2, 1]} position={[0, (HH.main + HH.ring) / 2, 0]} />}
      {/* pilarnya padat, supaya pemain dan kamera tidak menembus batu */}
      {g.id in GATE_SPECS && [-1, 1].map((s) => <CuboidCollider key={s} args={[pier / 2, h / 2, depth / 2]} position={[s * (half + pier / 2), h / 2, zc]} />)}
      {!spec.open && <CuboidCollider args={[half, clear / 2, 1]} position={[0, clear / 2, lf - 2]} />}
    </group>
  )
}

/** semua gerbang bernama dan bernomor pada posisi OSM: dinding bangunan utama, dinding timur Mas'a, dan Gerbang Raja Abdullah di perluasan utara */
export function HaramGates() {
  return <>{GATES.map((g) => <GatePortal key={g.id} g={g} />)}</>
}
