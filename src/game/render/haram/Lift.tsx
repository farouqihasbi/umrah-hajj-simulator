'use client'
import { Suspense, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { LIFT, doorAt, floorY, cabinStands, liftDef, liftIndicator, liftRigs, liftY, type LiftId } from '../../logic/haramLift'
import { VT } from '../../data/haramVertikal'
import { Plaque } from '../madinah/parts'
import { VERTIKAL_URL, partsOf } from './InstLod'

const GOLD = '#D4A646', DARK = '#3a3f44'
/** setengah sisi luar poros, tebal dinding, tinggi bukaan pintu */
const OUT = 1.5, WALL = 0.2, DOOR_H = 2.3
const FLOORS = [0, 1]
/** jarak kamera (m) sampai kabin dan daun pintu masih digambar */
const NEAR = 70

/** satu modul lift yang bergerak (kabin atau daun pintu), hanya digambar dari dekat */
function Part({ name }: { name: 'vt_kabin' | 'vt_daun' }) {
  const { nodes } = useGLTF(VERTIKAL_URL), ref = useRef<THREE.Group>(null), at = useRef(new THREE.Vector3())
  const parts = useMemo(() => partsOf(nodes, `${name}_lod0`), [nodes, name])
  useFrame(({ camera }) => { if (ref.current) ref.current.visible = ref.current.getWorldPosition(at.current).distanceTo(camera.position) < NEAR })
  return <group ref={ref}>{parts.map((m) => <mesh key={m.uuid} geometry={m.geometry} material={m.material} />)}</group>
}

/**
 * Sebuah lift Masjidil Haram (`LIFTS` di logic/haramLift.ts), digambar dalam kerangkanya sendiri dengan +x ke arah pintu: poros berongga dengan dinding di tiga sisi, pintu geser otomatis di tiap lantai,
 * kabin (lantai, plafon berlampu, panel tombol) yang naik turun, dan papan indikator di atas tiap pintu.
 * Keadaan diambil dari `liftRigs` (logic/haramLift.ts) yang dimajukan oleh pengendali pemain.
 * Tabrakan: dinding poros tetap; pintu tiap lantai baru bisa dilewati setelah terbuka lebih dari separuh.
 * `landing`: poros berdiri di luar pelat lantai atas, jadi di dalamnya dipasang pijakan sendiri.
 * Pijakan itu hilang selama kabin bergerak, supaya pemain di dalamnya tidak terdorong keluar.
 */
export function HaramLift({ id = 'barat', landing = false }: { id?: LiftId; landing?: boolean }) {
  const def = liftDef(id), rig = liftRigs[id], lx = 0, lz = 0, UPPER_Y = def.top, H = UPPER_Y + VT.panel
  const cabin = useRef<THREE.Group>(null)
  const panels = useRef<(THREE.Group | null)[]>([])
  // yang memengaruhi tabrakan dan tulisan disimpan sebagai state, dan hanya diubah saat nilainya berganti
  const [view, setView] = useState({ pass0: false, pass1: false, stand: cabinStands(rig.s), ind: liftIndicator(rig.s) })
  useFrame(() => {
    const s = rig.s
    if (cabin.current) cabin.current.position.y = liftY(s, def.top)
    FLOORS.forEach((f) => {
      const d = doorAt(s, f)
      for (const side of [0, 1]) {
        const m = panels.current[f * 2 + side]
        if (!m) continue
        m.position.z = lz + (side ? 1 : -1) * (LIFT.doorHalf / 2 + d * 0.62)
        m.scale.z = 1 - d * 0.7
      }
    })
    const pass0 = doorAt(s, 0) > 0.55, pass1 = doorAt(s, 1) > 0.55, ind = liftIndicator(s), stand = cabinStands(s)
    if (pass0 !== view.pass0 || pass1 !== view.pass1 || ind !== view.ind || stand !== view.stand) setView({ pass0, pass1, ind, stand })
  })
  const jambHalf = (OUT - LIFT.doorHalf) / 2, jambZ = LIFT.doorHalf + jambHalf, ex = lx + OUT - WALL / 2
  return (
    <group position={[def.at[0], 0, def.at[1]]} rotation={[0, Math.atan2(-def.door[1], def.door[0]), 0]}>
      <RigidBody type="fixed" colliders={false}>
        {landing && view.stand && <CuboidCollider args={[OUT - WALL, 0.3, OUT - WALL / 2]} position={[lx + WALL / 2, UPPER_Y - 0.3, lz]} />}
        <CuboidCollider args={[WALL / 2, H / 2, OUT]} position={[lx - OUT + WALL / 2, H / 2, lz]} />
        {[-1, 1].map((k) => <CuboidCollider key={k} args={[OUT, H / 2, WALL / 2]} position={[lx, H / 2, lz + k * (OUT - WALL / 2)]} />)}
        {[-1, 1].map((k) => <CuboidCollider key={`j${k}`} args={[WALL / 2, H / 2, jambHalf]} position={[ex, H / 2, lz + k * jambZ]} />)}
        {!view.pass0 && <CuboidCollider args={[WALL / 2, DOOR_H / 2, LIFT.doorHalf]} position={[ex, DOOR_H / 2, lz]} />}
        {!view.pass1 && <CuboidCollider args={[WALL / 2, DOOR_H / 2, LIFT.doorHalf]} position={[ex, UPPER_Y + DOOR_H / 2, lz]} />}
      </RigidBody>

      {/* dinding, muka pintu dan mahkota porosnya digambar Vertikal.tsx */}
      {FLOORS.map((f) => {
        const y = floorY(f, def.top)
        return (
          <group key={f}>
            {/* dua daun pintu geser */}
            {[0, 1].map((side) => (
              <group key={side} ref={(m) => { panels.current[f * 2 + side] = m }} position={[ex - 0.03, y, lz + (side ? 1 : -1) * (LIFT.doorHalf / 2)]}>
                <group rotation={[0, Math.PI / 2, 0]}><Suspense fallback={null}><Part name="vt_daun" /></Suspense></group>
              </group>
            ))}
            <Plaque lines={[`LIFT  ${view.ind}`]} position={[lx + OUT + 0.02, y + 2.85, lz]} ry={Math.PI / 2} width={1.7} />
            {/* tombol panggil di kusen */}
            <mesh position={[lx + OUT + 0.02, y + 1.2, lz + LIFT.doorHalf + 0.3]}><boxGeometry args={[0.04, 0.34, 0.2]} /><meshStandardMaterial color={DARK} roughness={0.5} userData={{ noBrick: true }} /></mesh>
            <mesh position={[lx + OUT + 0.05, y + 1.2, lz + LIFT.doorHalf + 0.3]}><boxGeometry args={[0.02, 0.1, 0.1]} /><meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={0.5} userData={{ noBrick: true }} /></mesh>
          </group>
        )
      })}

      {/* kabin: lantai, plafon berlampu, pegangan, panel tombol dan indikator di dinding belakang */}
      <group ref={cabin}>
        <group rotation={[0, Math.PI / 2, 0]}><Suspense fallback={null}><Part name="vt_kabin" /></Suspense></group>
        <Plaque lines={[view.ind]} position={[lx - OUT + WALL + 0.07, 2.2, lz]} ry={Math.PI / 2} width={0.9} />
        <mesh position={[lx - OUT + WALL + 0.08, 1.25, lz + 0.75]}><boxGeometry args={[0.04, 0.6, 0.3]} /><meshStandardMaterial color={DARK} roughness={0.5} userData={{ noBrick: true }} /></mesh>
        {FLOORS.map((f) => <mesh key={f} position={[lx - OUT + WALL + 0.11, 1.12 + f * 0.26, lz + 0.75]}><boxGeometry args={[0.02, 0.14, 0.14]} /><meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={0.5} userData={{ noBrick: true }} /></mesh>)}
      </group>
    </group>
  )
}
