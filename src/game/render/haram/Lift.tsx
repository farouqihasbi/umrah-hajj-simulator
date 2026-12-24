'use client'
import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { LIFT, doorAt, floorY, cabinStands, liftDef, liftIndicator, liftRigs, liftY, type LiftId } from '../../logic/haramLift'
import { Plaque } from '../madinah/parts'

const WHITE = '#fbf9f3', GOLD = '#D4A646', STEEL = '#aeb3b8', DARK = '#3a3f44'
/** setengah sisi luar poros, tebal dinding, tinggi bukaan pintu, tinggi dalam kabin */
const OUT = 1.5, WALL = 0.2, DOOR_H = 2.3, CABIN_H = 2.7
const FLOORS = [0, 1]

/**
 * Sebuah lift Masjidil Haram (`LIFTS` di logic/haramLift.ts), digambar dalam kerangkanya sendiri dengan +x ke arah pintu: poros berongga dengan dinding di tiga sisi, pintu geser otomatis di tiap lantai,
 * kabin (lantai, plafon berlampu, panel tombol) yang naik turun, dan papan indikator di atas tiap pintu.
 * Keadaan diambil dari `liftRigs` (logic/haramLift.ts) yang dimajukan oleh pengendali pemain.
 * Tabrakan: dinding poros tetap; pintu tiap lantai baru bisa dilewati setelah terbuka lebih dari separuh.
 * `landing`: poros berdiri di luar pelat lantai atas, jadi di dalamnya dipasang pijakan sendiri.
 * Pijakan itu hilang selama kabin bergerak, supaya pemain di dalamnya tidak terdorong keluar.
 */
export function HaramLift({ id = 'barat', landing = false }: { id?: LiftId; landing?: boolean }) {
  const def = liftDef(id), rig = liftRigs[id], lx = 0, lz = 0, UPPER_Y = def.top, H = UPPER_Y + 3.2
  const cabin = useRef<THREE.Group>(null)
  const panels = useRef<(THREE.Mesh | null)[]>([])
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

      {/* dinding poros: barat, utara, selatan, dan kusen di sisi pintu (timur) */}
      <mesh position={[lx - OUT + WALL / 2, H / 2, lz]} castShadow><boxGeometry args={[WALL, H, OUT * 2]} /><meshStandardMaterial color={WHITE} roughness={0.45} /></mesh>
      {[-1, 1].map((k) => <mesh key={k} position={[lx, H / 2, lz + k * (OUT - WALL / 2)]} castShadow><boxGeometry args={[OUT * 2, H, WALL]} /><meshStandardMaterial color={WHITE} roughness={0.45} /></mesh>)}
      {[-1, 1].map((k) => <mesh key={`j${k}`} position={[ex, H / 2, lz + k * jambZ]}><boxGeometry args={[WALL, H, jambHalf * 2]} /><meshStandardMaterial color={WHITE} roughness={0.45} /></mesh>)}
      <mesh position={[lx, H + 0.2, lz]}><boxGeometry args={[OUT * 2 + 0.3, 0.4, OUT * 2 + 0.3]} /><meshStandardMaterial color={GOLD} roughness={0.4} /></mesh>

      {FLOORS.map((f) => {
        const y = floorY(f, def.top), top = f === 0 ? UPPER_Y - 0.6 : H
        return (
          <group key={f}>
            {/* dinding di atas bukaan pintu */}
            <mesh position={[ex, (y + DOOR_H + top) / 2, lz]}><boxGeometry args={[WALL, top - y - DOOR_H, LIFT.doorHalf * 2]} /><meshStandardMaterial color={WHITE} roughness={0.45} /></mesh>
            <mesh position={[ex + 0.02, y + DOOR_H + 0.06, lz]}><boxGeometry args={[WALL, 0.12, LIFT.doorHalf * 2 + 0.3]} /><meshStandardMaterial color={GOLD} roughness={0.4} /></mesh>
            {/* dua daun pintu geser */}
            {[0, 1].map((side) => (
              <mesh key={side} ref={(m) => { panels.current[f * 2 + side] = m }} position={[ex - 0.03, y + DOOR_H / 2, lz + (side ? 1 : -1) * (LIFT.doorHalf / 2)]}>
                <boxGeometry args={[0.08, DOOR_H, LIFT.doorHalf]} /><meshStandardMaterial color={STEEL} roughness={0.35} metalness={0.4} userData={{ noBrick: true }} />
              </mesh>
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
        <mesh position={[lx, 0.03, lz]}><boxGeometry args={[OUT * 2 - WALL * 2, 0.05, OUT * 2 - WALL * 2]} /><meshStandardMaterial color="#c9c2b2" roughness={0.6} /></mesh>
        <mesh position={[lx, CABIN_H, lz]}><boxGeometry args={[OUT * 2 - WALL * 2, 0.1, OUT * 2 - WALL * 2]} /><meshStandardMaterial color={WHITE} roughness={0.5} /></mesh>
        <mesh position={[lx, CABIN_H - 0.07, lz]}><boxGeometry args={[1.5, 0.04, 1.5]} /><meshStandardMaterial color="#fff6dc" emissive="#fff1c4" emissiveIntensity={1.1} userData={{ noBrick: true }} /></mesh>
        {[-1, 1].map((k) => <mesh key={k} position={[lx, 1.0, lz + k * (OUT - WALL - 0.08)]}><boxGeometry args={[2.0, 0.06, 0.06]} /><meshStandardMaterial color={STEEL} roughness={0.3} metalness={0.5} userData={{ noBrick: true }} /></mesh>)}
        <Plaque lines={[view.ind]} position={[lx - OUT + WALL + 0.02, 2.2, lz]} ry={Math.PI / 2} width={0.9} />
        <mesh position={[lx - OUT + WALL + 0.03, 1.25, lz + 0.75]}><boxGeometry args={[0.04, 0.6, 0.3]} /><meshStandardMaterial color={DARK} roughness={0.5} userData={{ noBrick: true }} /></mesh>
        {FLOORS.map((f) => <mesh key={f} position={[lx - OUT + WALL + 0.06, 1.12 + f * 0.26, lz + 0.75]}><boxGeometry args={[0.02, 0.14, 0.14]} /><meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={0.5} userData={{ noBrick: true }} /></mesh>)}
      </group>
    </group>
  )
}
