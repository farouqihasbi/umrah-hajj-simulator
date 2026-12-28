'use client'
import { useMemo } from 'react'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ConvexHullCollider, CuboidCollider } from '@react-three/rapier'
import { MEZ_Y, UPPER_H, fromFahd } from '../../config/fahd'
import { ESC, SYUB_DOOR } from '../../config/haramEscalators'
import { sejajar } from '../../config/jalurAjyad'
import { SYUB, SYUB_DATAR, SYUB_PEJAL, SYUB_SUMBU, SYUB_Y, tiangSyub } from '../../config/rampSyubaikah'
import { Plaque } from '../madinah/parts'
import { badanPejal, cembung, kotak, lajur as lajurDi } from './jalurLayang'

const N = SYUB_SUMBU.length, lajur = (a: number, b: number, y0: number, y1: number) => lajurDi(SYUB_SUMBU, (i) => SYUB_Y[i], a, b, y0, y1)
/** arah menjauhi dinding ujung sayap, dan arah turun ruas bawahnya */
const LUAR = (() => { const o = fromFahd(0, 0), p = fromFahd(-1, 0); return Math.atan2(p[0] - o[0], p[1] - o[1]) })(), TURUN = Math.atan2(SYUB_SUMBU[6][0] - SYUB_SUMBU[5][0], SYUB_SUMBU[6][1] - SYUB_SUMBU[5][1])
/** bingkai pintu lantai atas: dua tiang tepi dan ambang di depan bukaan dinding selebar 2 × `ESC.door` */
const BINGKAI = { tebal: 0.7, maju: 0.75, atas: 5.3 } as const

/** bentuk ramp Syubaikah: lantai pucat, dinding tepi putih pejal, balok di atas tiang berpasangan, badan tertutup di bagian rendahnya. Gayanya sama dengan Jembatan Ajyad */
export function bentukSyub() {
  const { lebar, jalan, dinding: H, tebal: T, tiang } = SYUB, w = lebar / 2, d = jalan / 2, ts = tiangSyub(), B = BINGKAI, diPintu = (a: number, b: number) => fromFahd(SYUB.dindingA - a, SYUB.b + b), t = ESC.door + B.tebal / 2
  return {
    lantai: lajur(-d, d, -T, 0.012),
    tepi: mergeGeometries([
      ...[-1, 1].flatMap((k) => { const [a, b] = k > 0 ? [d, w] : [-w, -d]; return [lajur(a, b, -T, H), lajur(a - 0.1, b + 0.1, H, H + 0.14), lajur(a - 0.08, b + 0.08, -T - 0.12, -T + 0.12), kotak(0.6, 1.44, 0.6, sejajar(k * (w - 0.15), SYUB_SUMBU)[N - 1], 0.72, TURUN)] }),
      ...[-1, 1].map((k) => kotak(B.tebal, B.atas, B.maju, diPintu(B.maju / 2, k * t), UPPER_H + B.atas / 2, LUAR)), kotak(2 * ESC.door + 2 * B.tebal, B.atas - ESC.doorH + 0.5, B.maju, diPintu(B.maju / 2, 0), UPPER_H + (B.atas + ESC.doorH - 0.5) / 2 + 0.25, LUAR),
    ])!,
    badan: mergeGeometries([
      ...[-tiang, tiang].map((x) => lajur(x - 0.3, x + 0.3, -T - 0.7, -T + 0.01)),
      ...ts.map((q) => kotak(0.8, q.h - T - 0.7, 0.8, q.p, (q.h - T - 0.7) / 2, q.ry)),
      ...ts.filter((_, i) => i % 2 === 0).map((q, i) => { const u = ts[2 * i + 1]; return kotak(lebar - 0.8, 0.7, 0.9, [(q.p[0] + u.p[0]) / 2, (q.p[1] + u.p[1]) / 2], q.h - T - 0.95, q.ry) }),
      badanPejal(SYUB_PEJAL, MEZ_Y * SYUB.pejal - T + 0.05),
    ])!,
  }
}

/** ramp Syubaikah (config/rampSyubaikah.ts). Kedua bidang miring dan dinding tepinya sudah padat lewat InclinePart */
export function RampSyubaikah() {
  const g = useMemo(() => {
    const d = SYUB.jalan / 2, a = sejajar(-d, SYUB_SUMBU), b = sejajar(d, SYUB_SUMBU), a1 = sejajar(-d - 0.3, SYUB_SUMBU), b1 = sejajar(d + 0.3, SYUB_SUMBU), h = MEZ_Y * SYUB.pejal - SYUB.tebal
    return {
      ...bentukSyub(), tiang: tiangSyub(),
      padat: [...SYUB_DATAR.flatMap((i) => { const y = SYUB_Y[i]; return [cembung([a[i], a[i + 1], b[i + 1], b[i]], y - 0.3, y), cembung([a[i], a[i + 1], a1[i + 1], a1[i]], y, y + 1.4), cembung([b[i], b[i + 1], b1[i + 1], b1[i]], y, y + 1.4)] }),
        new Float32Array(SYUB_PEJAL.flatMap(([x, z], k) => (k === 0 || k === 3 ? [x, 0, z, x, h, z] : [x, 0, z])))],
    }
  }, [])
  const papan = sejajar(-SYUB.lebar / 2 - 1.75, SYUB_SUMBU)[N - 1], dalam = fromFahd(SYUB.dindingA + 0.7, SYUB.b), luar = fromFahd(SYUB.dindingA - BINGKAI.maju - 0.06, SYUB.b)
  return (
    <>
      {g.padat.map((v, i) => <ConvexHullCollider key={i} args={[v]} />)}
      {g.tiang.map((t, i) => { const h = t.h - 1.3; return <CuboidCollider key={i} args={[0.4, h / 2, 0.4]} position={[t.p[0], h / 2, t.p[1]]} rotation={[0, t.ry, 0]} /> })}
      <mesh geometry={g.lantai} castShadow receiveShadow><meshStandardMaterial color="#ece7dc" roughness={0.5} userData={{ sorot: 0.3 }} /></mesh>
      <mesh geometry={g.tepi} castShadow receiveShadow><meshStandardMaterial color="#fffdf8" roughness={0.6} userData={{ noBrick: true, sorot: 0.42 }} /></mesh>
      <mesh geometry={g.badan} castShadow receiveShadow><meshStandardMaterial color="#dedacf" roughness={0.6} userData={{ sorot: 0.35 }} /></mesh>
      {/* papan di kaki ramp, di atas pintunya, dan di dalam ruang salat lantai atas */}
      <group position={[papan[0], 0, papan[1]]} rotation={[0, TURUN, 0]}>
        <Plaque lines={['RAMP SYUBAIKAH · LANTAI ATAS', 'جسر الشبيكة']} position={[0, 2.6, 0.1]} width={3.2} />
        {[-1.65, 1.65].map((x) => <mesh key={x} position={[x, 1.75, 0]} castShadow><boxGeometry args={[0.1, 3.5, 0.1]} /><meshStandardMaterial color="#b98b3f" roughness={0.35} metalness={0.5} /></mesh>)}
      </group>
      <Plaque lines={['Lantai atas', 'الدور الأول']} position={[luar[0], UPPER_H + 4.75, luar[1]]} ry={LUAR} width={2.6} />
      <Plaque lines={['Ramp Syubaikah · keluar', 'جسر الشبيكة · خروج']} position={[dalam[0], UPPER_H + ESC.doorH + 0.9, dalam[1]]} ry={LUAR + Math.PI} width={3.6} />
      {/* bagian bawah bukaan dinding di balik pintunya sudah tertutup; ini ambang di lantainya */}
      <mesh position={[SYUB_DOOR[0], UPPER_H + 0.006, SYUB_DOOR[1]]} rotation={[0, LUAR, 0]}><boxGeometry args={[2 * ESC.door, 0.03, 0.9]} /><meshStandardMaterial color="#8c8577" roughness={0.5} /></mesh>
    </>
  )
}
