'use client'
import { useMemo } from 'react'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ConvexHullCollider, CuboidCollider } from '@react-three/rapier'
import type { Pt } from '../../config/haram'
import { UPPER_H } from '../../config/fahd'
import { JALUR, JALUR_ATAS, JALUR_KAKI, JALUR_PEJAL, JALUR_SUMBU, jalurY, sejajar, tiangJalur } from '../../config/jalurAjyad'
import { diAjyad } from '../../config/jembatanAjyad'
import { RUAS_MULUT, mulutPendek, sumbuDi } from '../../config/jembatanPendek'
import { Plaque } from '../madinah/parts'
import { badanPejal, cembung as hull, kotak, lajur as lajurDi } from './jalurLayang'

const N = JALUR_SUMBU.length, lajur = (a: number, b: number, y0: number, y1: number) => lajurDi(JALUR_SUMBU, jalurY, a, b, y0, y1)
/** sumbu sebelum dan sesudah mulut jembatan pendek: dinding tepi di sisi masjid terbuka di antaranya */
const [MULUT_A, MULUT_B] = mulutPendek().map(sumbuDi), SEBELUM = [...JALUR_SUMBU.slice(0, RUAS_MULUT + 1), MULUT_A], SESUDAH = [MULUT_B, ...JALUR_SUMBU.slice(RUAS_MULUT + 1)]
const sisiMasjid = (a: number, b: number, y0: number, y1: number) => [lajurDi(SEBELUM, () => UPPER_H, a, b, y0, y1), lajurDi(SESUDAH, (i) => (i === SESUDAH.length - 1 ? 0 : UPPER_H), a, b, y0, y1)]

/** bentuk jalur kedua Jembatan Ajyad: lantai pucat, dinding tepi putih pejal, balok memanjang di atas tiang berpasangan, dan badan tertutup di bagian rendahnya. Gayanya sama dengan rampnya */
export function bentukJalur() {
  const { lebar, jalan, dinding: H, tebal: T, tiang } = JALUR, w = lebar / 2, d = jalan / 2, ts = tiangJalur(), ry = Math.atan2(JALUR_KAKI[0] - JALUR_ATAS[0], JALUR_KAKI[1] - JALUR_ATAS[1])
  const pejal = badanPejal(JALUR_PEJAL, UPPER_H * JALUR.pejal - T + 0.05)
  return {
    lantai: lajur(-d, d, -T, 0.012),
    tepi: mergeGeometries([-1, 1].flatMap((k) => { const [a, b] = k > 0 ? [d, w] : [-w, -d]; const L = k > 0 ? (...q: Parameters<typeof lajur>) => [lajur(...q)] : sisiMasjid; return [...L(a, b, -T, H), ...L(a - 0.1, b + 0.1, H, H + 0.14), ...L(a - 0.08, b + 0.08, -T - 0.12, -T + 0.12), kotak(0.62, 1.44, 0.62, sejajar(k * (w - 0.15))[N - 1], 0.72, ry)] }))!,
    badan: mergeGeometries([
      ...[-tiang, 0, tiang].map((x) => lajur(x - 0.35, x + 0.35, -T - 0.9, -T + 0.01)),
      ...ts.map((t) => kotak(0.9, t.h - T - 0.9, 0.9, t.p, (t.h - T - 0.9) / 2, t.ry)),
      ...ts.filter((_, i) => i % 2 === 0).map((t, i) => { const u = ts[2 * i + 1]; return kotak(lebar - 1.4, 0.9, 1.1, [(t.p[0] + u.p[0]) / 2, (t.p[1] + u.p[1]) / 2], t.h - T - 1.25, t.ry) }), pejal,
    ])!,
  }
}

/** jalur kedua Jembatan Ajyad (config/jalurAjyad.ts). Bidang ruas turunnya dan dinding tepinya sudah padat lewat InclinePart */
export function JalurAjyad() {
  const g = useMemo(() => {
    const d = JALUR.jalan / 2, a = sejajar(-d), b = sejajar(d), b1 = sejajar(d + 0.3)
    // dinding tepi sisi masjid, terbuka di mulut jembatan pendek; ruas turunnya sudah padat lewat InclinePart
    const sisiPadat = (P: Pt[], S = P) => { const m = sejajar(-d, S), l = sejajar(-d - 0.3, S); return P.slice(1).map((_, i) => hull([m[i], m[i + 1], l[i + 1], l[i]], UPPER_H, UPPER_H + 1.4)) }
    const datar = Array.from({ length: N - 2 }, (_, i) => i), h = UPPER_H * JALUR.pejal - JALUR.tebal
    return {
      ...bentukJalur(), tiang: tiangJalur(),
      padat: [...datar.flatMap((i) => [hull([a[i], a[i + 1], b[i + 1], b[i]], UPPER_H - 0.3, UPPER_H), hull([b[i], b[i + 1], b1[i + 1], b1[i]], UPPER_H, UPPER_H + 1.4)]), ...sisiPadat(SEBELUM), ...sisiPadat(SESUDAH.slice(0, -1), SESUDAH), new Float32Array(JALUR_PEJAL.flatMap(([x, z], k) => (k === 0 || k === 3 ? [x, 0, z, x, h, z] : [x, 0, z])))],
    }
  }, [])
  const ry = Math.atan2(JALUR_KAKI[0] - JALUR_ATAS[0], JALUR_KAKI[1] - JALUR_ATAS[1]), kiri = sejajar(JALUR.lebar / 2 + 1.75)[N - 1], ujung = diAjyad(-5.2, JALUR.cabang)
  return (
    <>
      {g.padat.map((v, i) => <ConvexHullCollider key={i} args={[v]} />)}
      {g.tiang.map((t, i) => { const h = t.h - 1.6; return <CuboidCollider key={i} args={[0.45, h / 2, 0.45]} position={[t.p[0], h / 2, t.p[1]]} rotation={[0, t.ry, 0]} /> })}
      <mesh geometry={g.lantai} castShadow receiveShadow><meshStandardMaterial color="#ece7dc" roughness={0.5} userData={{ sorot: 0.3 }} /></mesh>
      <mesh geometry={g.tepi} castShadow receiveShadow><meshStandardMaterial color="#fffdf8" roughness={0.6} userData={{ noBrick: true, sorot: 0.42 }} /></mesh>
      <mesh geometry={g.badan} castShadow receiveShadow><meshStandardMaterial color="#dedacf" roughness={0.6} userData={{ sorot: 0.35 }} /></mesh>
      {/* papan di kaki jalur, dan penunjuk di dinding ramp seberang mulut cabangnya */}
      <group position={[kiri[0], 0, kiri[1]]} rotation={[0, ry, 0]}>
        <Plaque lines={['JEMBATAN AJYAD · LANTAI ATAS', 'جسر أجياد']} position={[0, 2.6, 0.1]} width={3.2} />
        {[-1.65, 1.65].map((x) => <mesh key={x} position={[x, 1.75, 0]} castShadow><boxGeometry args={[0.1, 3.5, 0.1]} /><meshStandardMaterial color="#b98b3f" roughness={0.35} metalness={0.5} /></mesh>)}
      </group>
      <Plaque lines={['Pelataran timur · Safa', 'الساحة الشرقية · الصفا']} position={[ujung[0], UPPER_H + 2.1, ujung[1]]} ry={Math.PI / 2 + 0.091} width={3.4} />
      {[-1.5, 1.5].map((x) => { const p = diAjyad(-5.3, JALUR.cabang + x); return <mesh key={x} position={[p[0], UPPER_H + 1.45, p[1]]}><boxGeometry args={[0.1, 2.9, 0.1]} /><meshStandardMaterial color="#b98b3f" roughness={0.35} metalness={0.5} /></mesh> })}
    </>
  )
}
