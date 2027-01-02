'use client'
import { useMemo } from 'react'
import { CuboidCollider } from '@react-three/rapier'
import { GATES, HH, type Gate } from '../../config/haram'
import { UPPER_H } from '../../config/fahd'
import { BADAN_GERBANG, BATU, GATE_SPECS, GERBANG_ABDULLAH, GERBANG_TIGA, PINTU_ATAS, gateFrame, gateSpec, jarakDinding, padatBatu, padatGerbang } from '../../config/haramGates'
import { Plaque } from '../madinah/parts'
import { SERAMBI } from './serambiGerbangGeo'

const BRONZE = '#8a6a2a'

/** Papan nama dan benda padat satu gerbang; gambarnya di Fasad.tsx. Sumbu lokal: x sepanjang dinding, +z ke luar bangunan. */
function GatePortal({ g }: { g: Gate }) {
  const spec = gateSpec(g), f = useMemo(() => gateFrame(g), [g])
  const { half, pier, h, front, back, clear } = spec
  const W = half * 2, zc = (front - back) / 2, depth = front + back
  const lf = front - 0.5, lb = back >= 1 ? back - 0.5 : back
  const padat = spec.batu ? padatBatu(g) : padatGerbang(spec), ky = h / GERBANG_TIGA.h
  const name = g.no ? `${g.name} · ${g.no}` : g.name, signW = W - 1, signH = (signW * 224) / 512
  return (
    <group position={[f.x, 0, f.z]} rotation={[0, f.ry, 0]}>
      {/* pintu perunggu untuk gerbang yang zonanya belum dibuka */}
      {!spec.open && <mesh position={[0, clear / 2, lf - 2]}><boxGeometry args={[W, clear, 0.4]} /><meshStandardMaterial color={BRONZE} roughness={0.4} metalness={0.7} userData={{ noBrick: true }} /></mesh>}
      {/* papan nama di luar (nama gerbang yang sebenarnya; tidak ada tulisan hiasan) dan penunjuk arah di dalam; di gerbang tiga lengkung penunjuknya papan gantung (data/haramInterior.ts) */}
      {spec.batu
        // di antara ambang pintu tengah dan jendela di atasnya
        ? <><Plaque lines={[name, g.ar]} position={[0, BATU.pintuH + 1.45, 0.42]} width={4.4} /><Plaque lines={[`Keluar · Pintu ${g.no}`, 'خروج']} position={[0, BATU.pintuH + 1.45, -0.2]} ry={Math.PI} width={4.4} /></>
        : spec.tiga
        ? <><Plaque lines={[name, g.ar]} position={[0, 6.49 * ky, SERAMBI.depan + 0.05]} width={3.6} />
          {/* nomor di kedua pilar, angka Latin dan Arab; di foto F10 hanya terlihat di Gerbang Raja Fahd */}
          {g.id === 'fahd' && ['79', '٧٩'].map((no, i) => <Plaque key={no} lines={[no]} position={[(i ? 1 : -1) * (half + pier + BADAN_GERBANG.tepi) / 2, 11.3 * ky, front + 0.03]} width={2.2} />)}</>
        : g.on === 'utara'
          ? <Plaque lines={[name, g.ar]} position={[0, 15.2, GERBANG_ABDULLAH.dindingZ + 0.4]} width={5.6} />
          : <Plaque lines={[name, g.ar]} position={[0, clear + 1.7 + signH / 2, front + 0.12]} width={signW} />}
      {spec.tiga || spec.batu ? null : spec.open
        ? g.on === 'masaa'
          ? <Plaque lines={[g.name, g.ar]} position={[0, 5.4, -lb - 0.2]} ry={Math.PI} width={4} />
          : null
        : <Plaque lines={['Belum dibuka di simulasi ini']} position={[0, 3.2, lf - 1.6]} width={Math.min(12, W - 4)} />}
      {spec.tiga && <CuboidCollider args={[half, (HH.main - HH.ring) / 2, 0.4]} position={[0, (HH.main + HH.ring) / 2, GERBANG_TIGA.dindingZ - 0.4]} />}
      {/* pilarnya padat, supaya pemain dan kamera tidak menembus batu */}
      {padat.map(([px, pz, a, b], i) => <CuboidCollider key={i} args={[a, h / 2, b]} position={[px, h / 2, pz]} />)}
      {!spec.tiga && g.id in GATE_SPECS && [-1, 1].map((s) => <CuboidCollider key={s} args={[pier / 2, h / 2, depth / 2]} position={[s * (half + pier / 2), h / 2, zc]} />)}
      {!spec.open && <CuboidCollider args={[half, clear / 2, 1]} position={[0, clear / 2, lf - 2]} />}
    </group>
  )
}

/** Bab Ajyad di ujung Jembatan Ajyad: tiga pintu lantai atas di dinding yang menerus (gambarnya di Fasad.tsx). Dinding di bawahnya tertutup (Building.tsx) */
function PintuAtas({ g }: { g: Gate }) {
  const f = useMemo(() => gateFrame(g), [g]), z = -jarakDinding(g), { half, h, tiang, tiangHalf, lebar } = PINTU_ATAS, y0 = UPPER_H, atas = HH.main - y0
  return (
    <group position={[f.x, 0, f.z]} rotation={[0, f.ry, 0]}>
      {[-1, 1].map((s) => <group key={s}>
        <CuboidCollider args={[(lebar / 2 - half) / 2, atas / 2, 0.45]} position={[s * (half + lebar / 2) / 2, y0 + atas / 2, z]} />
        <CuboidCollider args={[tiangHalf, h / 2, 0.3]} position={[s * tiang, y0 + h / 2, z]} />
      </group>)}
      <CuboidCollider args={[half, (atas - h) / 2, 0.45]} position={[0, y0 + (h + atas) / 2, z]} />
      {/* berdiri di bibir tritisan, supaya dari bawahnya tidak tertutup tritisan itu sendiri */}
      <Plaque lines={[`${g.name} · ${g.no}`, g.ar]} position={[0, y0 + h + 1.3, z + 2.3]} width={3.9} />
      <Plaque lines={['Jembatan Ajyad · turun', 'جسر أجياد']} position={[0, y0 + h + 1.2, z - 0.4]} ry={Math.PI} width={4.4} />
      {/* di dinding lantai dasar di bawahnya, terbaca dari dalam lorong */}
      <Plaque lines={[`Pintu ${g.no} di lantai atas`, `${g.ar} · الدور الأول`]} position={[0, 4, z - 0.17]} ry={Math.PI} width={5} />
    </group>
  )
}

/** semua gerbang bernama dan bernomor pada posisi OSM: dinding bangunan utama, dinding timur Mas'a, dan Gerbang Raja Abdullah di perluasan utara */
export function HaramGates() {
  return <>{GATES.map((g) => g.atas ? <PintuAtas key={g.id} g={g} /> : <GatePortal key={g.id} g={g} />)}</>
}
