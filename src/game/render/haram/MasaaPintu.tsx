'use client'
import { useMemo } from 'react'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { KAKI_15, MEZ15, PAGAR_15, PELAT_15, PINTU_MASAA, PINTU_TIMUR, TIANG_15 } from '../../config/pintuMasaa'
import { MASAA, MASAA_ANGLE, MASAA_AT } from '../../config/world'
import { Plaque } from '../madinah/parts'
import { RailWall } from './Inclines'
import { InstLod } from './InstLod'
import { pantul } from './MasaaUpper'
import { pintuTimurMods, placed } from './masaaModules'
import { PapanNomor, type PapanPintu } from './PintuSayap'

const WHITE = '#fbf9f3', STONE = '#e4dfd2', EMAS = '#b98b3f', X1 = MASAA.x1 + 0.5, T = 0.3
const M = MEZ15, SIDE = M.lebar / 2 + 0.1, TH = Math.atan2(M.y, M.run), L = Math.hypot(M.y, M.run), TENGAH = KAKI_15 - M.run / 2
const PAPAN: PapanPintu[] = PINTU_TIMUR.map((p) => ({ no: p.no, at: p.at, ry: p.ry, landai: false, y: PINTU_MASAA.h + 0.4, z: [0.5, -0.24], k: 1 }))
/** konsol penyangga mezanin: di kedua tepi dan di kedua tiang yang dilaluinya */
const KONSOL = [M.z0 + 0.4, 12, 20, M.z1 - 0.4]

/** Pintu 15 di mezanin: pelat di dalam Mas'a, bordes dan tangga luarnya. Anak tangga dan pagarnya digambar Vertikal.tsx */
function Mezanin15({ night }: { night: boolean }) {
  const batu = <meshStandardMaterial color={STONE} {...pantul(night)} roughness={0.4} />, emas = <meshStandardMaterial color={EMAS} roughness={0.35} metalness={0.5} />
  return (
    <>
      {PELAT_15.map(([a, b, c, d]) => (
        <group key={a} position={[(a + b) / 2, M.y - M.slab / 2, (c + d) / 2]}>
          <CuboidCollider args={[(b - a) / 2, M.slab / 2, (d - c) / 2]} />
          <mesh castShadow receiveShadow><boxGeometry args={[b - a, M.slab, d - c]} />{batu}</mesh>
        </group>
      ))}
      <mesh position={[M.x0 - 0.03, M.y - M.slab / 2, (M.z0 + M.z1) / 2]}><boxGeometry args={[0.06, 0.12, M.z1 - M.z0]} />{emas}</mesh>
      {KONSOL.map((z) => <mesh key={z} position={[(M.x0 + X1) / 2 + 0.3, M.y - M.slab - 0.2, z]}><boxGeometry args={[X1 - M.x0 - 0.6, 0.4, 0.35]} /><meshStandardMaterial color={WHITE} roughness={0.5} /></mesh>)}
      {PAGAR_15.map((r, i) => <RailWall key={i} r={r} y={M.y} />)}
      {TIANG_15.map(([x, z]) => <group key={z} position={[x, (M.y - M.slab) / 2, z]}><CuboidCollider args={[0.23, (M.y - M.slab) / 2, 0.23]} /><mesh castShadow><boxGeometry args={[0.45, M.y - M.slab, 0.45]} /><meshStandardMaterial color={WHITE} roughness={0.5} /></mesh></group>)}
      {/* bidang miring yang dipijak: naik ke arah barat; muka atasnya tepat dari kaki ke bordes */}
      <group position={[TENGAH, M.y / 2, M.z]} rotation={[0, 0, -TH]}>
        <CuboidCollider args={[L / 2, T / 2, M.lebar / 2]} position={[0, -T / 2, 0]} />
        {[-1, 1].map((s) => <CuboidCollider key={s} args={[L / 2 - 0.3, 0.5, 0.1]} position={[0, 0.5, s * (SIDE + 0.05)]} />)}
        <mesh position={[0, -T / 2 - 0.16, 0]} castShadow><boxGeometry args={[L - 0.3, T, M.lebar]} />{batu}</mesh>
      </group>
      {/* kolong tangga yang terlalu rendah untuk dilewati ditutup */}
      <CuboidCollider args={[1.3, 0.4, M.lebar / 2]} position={[KAKI_15 - 3.9, 0.4, M.z]} />
      <mesh position={[KAKI_15 - 3.9, 0.4, M.z]}><boxGeometry args={[2.6, 0.8, M.lebar - 0.1]} /><meshStandardMaterial color={WHITE} roughness={0.5} /></mesh>
      {/* kusen emas dan papan nomor di kedua sisi pintu */}
      {[-1, 1].map((s) => <mesh key={s} position={[X1, M.y + M.h / 2, M.z + s * (M.half + 0.1)]}><boxGeometry args={[1.1, M.h, 0.24]} />{emas}</mesh>)}
      <mesh position={[X1, M.y + M.h + 0.12, M.z]}><boxGeometry args={[1.1, 0.24, 2 * M.half + 0.44]} />{emas}</mesh>
      {[1, -1].map((s) => <Plaque key={s} lines={[`PINTU ${M.no}`, 'باب ١٥']} position={[X1 + s * 0.6, M.y + M.h + 0.85, M.z]} ry={(s * Math.PI) / 2} width={2.6} />)}
      {/* papan bertiang di kaki tangga */}
      <Plaque lines={["TANGGA · MEZANIN MAS'A", 'الميزانين']} position={[KAKI_15 + 0.1, 3.5, M.z]} ry={Math.PI / 2} width={3.2} />
      {[-1, 1].map((s) => <mesh key={s} position={[KAKI_15 + 0.04, 2, M.z + s * 1.66]} castShadow><boxGeometry args={[0.09, 4, 0.09]} />{emas}</mesh>)}
    </>
  )
}

/** pintu bernomor di dinding timur Mas'a dan mezanin Pintu 15 (config/pintuMasaa.ts). Lubang dinding dan tabrakannya ada di `shellBoxes` */
export function MasaaPintu({ night }: { night: boolean }) {
  const mods = useMemo(() => placed(pintuTimurMods()), [])
  return (
    <>
      <group position={[MASAA_AT[0], 0, MASAA_AT[1]]} rotation={[0, MASAA_ANGLE, 0]}><RigidBody type="fixed" colliders={false}><Mezanin15 night={night} /></RigidBody></group>
      <InstLod name="pintu5" items={mods} />
      <PapanNomor daftar={PAPAN} />
    </>
  )
}
