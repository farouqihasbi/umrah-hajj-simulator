'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ConvexHullCollider, CuboidCollider } from '@react-three/rapier'
import { UPPER_H } from '../../config/fahd'
import type { Pt } from '../../config/haram'
import { JALUR, JALUR_ATAS, JALUR_KAKI, JALUR_PEJAL, JALUR_SUMBU, jalurY, sejajar, tiangJalur } from '../../config/jalurAjyad'
import { diAjyad } from '../../config/jembatanAjyad'
import { Plaque } from '../madinah/parts'

const N = JALUR_SUMBU.length
/** balok yang mengikuti seluruh jalur di antara jarak `a` dan `b` dari sumbunya, setebal `y0`..`y1` terhadap permukaan jalan */
function lajur(a: number, b: number, y0: number, y1: number): THREE.BufferGeometry {
  const A = sejajar(a), B = sejajar(b), tri: number[] = [], P = (p: Pt, i: number, y: number) => [p[0], Math.max(0, jalurY(i) + y), p[1]]
  const muka = (p: number[], q: number[], r: number[], s: number[]) => tri.push(...p, ...q, ...r, ...p, ...r, ...s)
  for (let i = 0; i < N - 1; i++) {
    const [a0, a1, b0, b1] = [A[i], A[i + 1], B[i], B[i + 1]], j = i + 1
    muka(P(a0, i, y1), P(b0, i, y1), P(b1, j, y1), P(a1, j, y1)); muka(P(a0, i, y0), P(a1, j, y0), P(b1, j, y0), P(b0, i, y0))
    muka(P(a0, i, y0), P(a0, i, y1), P(a1, j, y1), P(a1, j, y0)); muka(P(b0, i, y0), P(b1, j, y0), P(b1, j, y1), P(b0, i, y1))
  }
  muka(P(A[0], 0, y0), P(B[0], 0, y0), P(B[0], 0, y1), P(A[0], 0, y1)); muka(P(A[N - 1], N - 1, y0), P(A[N - 1], N - 1, y1), P(B[N - 1], N - 1, y1), P(B[N - 1], N - 1, y0))
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); g.computeVertexNormals(); return g
}
const kotak = (w: number, h: number, d: number, p: Pt, y: number, ry: number) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.deleteAttribute('uv'); return g.rotateY(ry).translate(p[0], y, p[1]) }

/** bentuk jalur kedua Jembatan Ajyad: lantai pucat, dinding tepi putih pejal, balok memanjang di atas tiang berpasangan, dan badan tertutup di bagian rendahnya. Gayanya sama dengan rampnya */
export function bentukJalur() {
  const { lebar, jalan, dinding: H, tebal: T, tiang } = JALUR, w = lebar / 2, d = jalan / 2, ts = tiangJalur(), ry = Math.atan2(JALUR_KAKI[0] - JALUR_ATAS[0], JALUR_KAKI[1] - JALUR_ATAS[1])
  const h = UPPER_H * JALUR.pejal - T + 0.05, [p, q, r, s] = JALUR_PEJAL, pejal = new THREE.BufferGeometry()
  pejal.setAttribute('position', new THREE.Float32BufferAttribute([[p, h, q, 0, p, 0], [s, h, s, 0, r, 0], [p, h, p, 0, s, 0], [p, h, s, 0, s, h]].flatMap((t) => [0, 2, 4].flatMap((k) => { const [x, z] = t[k] as Pt; return [x, t[k + 1] as number, z] })), 3)); pejal.computeVertexNormals()
  return {
    lantai: lajur(-d, d, -T, 0.012),
    tepi: mergeGeometries([-1, 1].flatMap((k) => { const [a, b] = k > 0 ? [d, w] : [-w, -d]; return [lajur(a, b, -T, H), lajur(a - 0.1, b + 0.1, H, H + 0.14), lajur(a - 0.08, b + 0.08, -T - 0.12, -T + 0.12), kotak(0.62, 1.44, 0.62, sejajar(k * (w - 0.15))[N - 1], 0.72, ry)] }))!,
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
    const d = JALUR.jalan / 2, a = sejajar(-d), b = sejajar(d), a1 = sejajar(-d - 0.3), b1 = sejajar(d + 0.3), hull = (P: Pt[], y0: number, y1: number) => new Float32Array(P.flatMap(([x, z]) => [x, y0, z, x, y1, z]))
    const datar = Array.from({ length: N - 2 }, (_, i) => i), h = UPPER_H * JALUR.pejal - JALUR.tebal
    return {
      ...bentukJalur(), tiang: tiangJalur(),
      padat: [...datar.flatMap((i) => [hull([a[i], a[i + 1], b[i + 1], b[i]], UPPER_H - 0.3, UPPER_H), hull([a[i], a[i + 1], a1[i + 1], a1[i]], UPPER_H, UPPER_H + 1.4), hull([b[i], b[i + 1], b1[i + 1], b1[i]], UPPER_H, UPPER_H + 1.4)]), new Float32Array(JALUR_PEJAL.flatMap(([x, z], k) => (k === 0 || k === 3 ? [x, 0, z, x, h, z] : [x, 0, z])))],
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
