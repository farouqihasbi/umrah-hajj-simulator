'use client'
import { useMemo } from 'react'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ConvexHullCollider } from '@react-three/rapier'
import { UPPER_H } from '../../config/fahd'
import { ESC, PENDEK_DOOR } from '../../config/haramEscalators'
import { JALUR } from '../../config/jalurAjyad'
import { PENDEK, PENDEK_LANTAI, PENDEK_RY, diPendek, tepiPendek, zJalur } from '../../config/jembatanPendek'
import { Plaque } from '../madinah/parts'
import { BINGKAI, bingkaiPintu, cembung, kotak, lajur, pelat } from './jalurLayang'

const W = (PENDEK.lebar - PENDEK.jalan) / 2
/** bentuk jembatan pendek: lantai, dinding tepi pejal bermulut serong, dua balok memanjang tanpa tiang, dan bingkai pintunya. Gayanya mengikuti jalurnya */
export function bentukPendek() {
  const { dinding: H, tebal: T } = JALUR, L = zJalur(0, -JALUR.jalan / 2)
  return {
    lantai: pelat(PENDEK_LANTAI, UPPER_H - T, UPPER_H + 0.012),
    tepi: mergeGeometries([
      ...([-1, 1] as const).flatMap((s) => { const p = tepiPendek(s, W / 2, -(JALUR.jalan + JALUR.lebar) / 4), di = (a: number, b: number, y0: number, y1: number) => lajur(p, () => UPPER_H, a, b, y0, y1); return [di(-W / 2, W / 2, -T, H), di(-W / 2 - 0.1, W / 2 + 0.1, H, H + 0.14), di(-W / 2 - 0.08, W / 2 + 0.08, -T - 0.12, -T + 0.12)] }),
      ...bingkaiPintu((a, b) => diPendek(b, a), ESC.door, ESC.doorH, UPPER_H, PENDEK_RY),
    ])!,
    badan: mergeGeometries([-1, 1].map((s) => kotak(0.7, 0.8, L, diPendek(s * 1.5, L / 2), UPPER_H - T - 0.39, PENDEK_RY)))!,
  }
}

/** jembatan pendek dari jalur timur Jembatan Ajyad ke lantai atas masjid (config/jembatanPendek.ts) */
export function JembatanPendek() {
  const g = useMemo(() => ({
    ...bentukPendek(),
    padat: [cembung(PENDEK_LANTAI, UPPER_H - 0.3, UPPER_H), ...([-1, 1] as const).flatMap((s) => { const a = tepiPendek(s), b = tepiPendek(s, 0.3); return [0, 1].map((i) => cembung([a[i], a[i + 1], b[i + 1], b[i]], UPPER_H, UPPER_H + 1.4)) })],
  }), [])
  const luar = diPendek(0, BINGKAI.maju + 0.06), dalam = diPendek(0, -0.7)
  return (
    <>
      {g.padat.map((v, i) => <ConvexHullCollider key={i} args={[v]} />)}
      <mesh geometry={g.lantai} castShadow receiveShadow><meshStandardMaterial color="#ece7dc" roughness={0.5} userData={{ sorot: 0.3 }} /></mesh>
      <mesh geometry={g.tepi} castShadow receiveShadow><meshStandardMaterial color="#fffdf8" roughness={0.6} userData={{ noBrick: true, sorot: 0.42 }} /></mesh>
      <mesh geometry={g.badan} castShadow receiveShadow><meshStandardMaterial color="#dedacf" roughness={0.6} userData={{ sorot: 0.35 }} /></mesh>
      <Plaque lines={['Lantai atas', 'الدور الأول']} position={[luar[0], UPPER_H + 4.75, luar[1]]} ry={PENDEK_RY} width={2.6} />
      <Plaque lines={['Jembatan Ajyad · keluar', 'جسر أجياد · خروج']} position={[dalam[0], UPPER_H + ESC.doorH + 0.9, dalam[1]]} ry={PENDEK_RY + Math.PI} width={3.6} />
      <mesh position={[PENDEK_DOOR[0], UPPER_H + 0.006, PENDEK_DOOR[1]]} rotation={[0, PENDEK_RY, 0]}><boxGeometry args={[2 * ESC.door, 0.03, 0.9]} /><meshStandardMaterial color="#8c8577" roughness={0.5} /></mesh>
    </>
  )
}
