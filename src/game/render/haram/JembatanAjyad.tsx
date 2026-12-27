'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ConvexHullCollider, CuboidCollider } from '@react-three/rapier'
import { UPPER_H } from '../../config/fahd'
import { JALUR } from '../../config/jalurAjyad'
import { AJYAD, AJYAD_BUKA, tinggiAjyad } from '../../config/jembatanAjyad'
import { Plaque } from '../madinah/parts'

type P = [number, number]
/** mulut jalur kedua di dinding tepi timur: jarak dari gerbang */
export const MULUT = [JALUR.cabang - JALUR.jalan / 2, JALUR.cabang + JALUR.jalan / 2] as const
/** profil samping (z, y) dijadikan benda selebar x0..x1 */
function sisi(profil: P[], x0: number, x1: number) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(profil.map(([z, y]) => new THREE.Vector2(-z, y))), { depth: x1 - x0, bevelEnabled: false }).toNonIndexed()
  g.deleteAttribute('uv')
  return g.rotateY(Math.PI / 2).translate(x0, 0, 0)
}
const kotak = (x: number, y: number, z: number, w: number, h: number, d: number) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.deleteAttribute('uv'); return g.translate(x, y, z) }

/**
 * Bentuk Jembatan Ajyad dalam sumbu lokal gerbang (x sepanjang dinding, z menjauhi masjid), dari foto udara 2019 (docs/RISET-TANGGA.md F3): lantai pucat, dinding tepi putih pejal berbibir,
 * badan tertutup di bagian rendah, lalu balok memanjang di atas tiang di bagian tinggi. Tanpa tulisan selain papan nama.
 */
export function bentukAjyad() {
  const { panjang: L, datar: D, masuk: M, lebar: W, jalan, dinding: H, tebal: T, tiang } = AJYAD, w = W / 2, d = jalan / 2, y = tinggiAjyad, B = AJYAD_BUKA
  /** lajur setebal y0..y1 terhadap permukaan jembatan, dari jarak z0 sampai kaki */
  const lajur = (z0: number, y0: number, y1: number): P[] => [[z0, UPPER_H + y0], [D, UPPER_H + y0], [L, y0], [L, y1], [D, UPPER_H + y1], [z0, UPPER_H + y1]]
  // dinding tepi dan baloknya menerus sampai muka dinding masjid (1,7 m di belakang titik gerbang)
  // di sisi timur dindingnya terbuka selebar mulut jalur kedua (config/jalurAjyad.ts)
  const [m0, m1] = MULUT, pendek = (y0: number, y1: number): P[] => [[-1.7, UPPER_H + y0], [m0, UPPER_H + y0], [m0, UPPER_H + y1], [-1.7, UPPER_H + y1]]
  const tepi = [-1, 1].flatMap((s) => {
    const a = s > 0 ? d : -w, b = s > 0 ? w : -d
    return ([[-T, H, 0], [H, H + 0.14, 0.1], [-T - 0.12, -T + 0.12, 0.08]] as const).flatMap(([y0, y1, e]) => (s > 0 ? [lajur(m1, y0, y1), pendek(y0, y1)] : [lajur(-1.7, y0, y1)]).map((q) => sisi(q, a - e, b + e)))
  })
  return {
    lantai: mergeGeometries([sisi([[-M, UPPER_H - T], [D, UPPER_H - T], [L, 0], [L, 0.012], [D, UPPER_H + 0.012], [-M, UPPER_H + 0.012]], -d, d)])!,
    tepi: mergeGeometries([...tepi, ...[-1, 1].map((s) => kotak(s * (w - 0.15), 0.72, L + 0.1, 0.62, 1.44, 0.62))])!,
    badan: mergeGeometries([
      sisi([[B, 0], [L, 0], [L, 0.01], [B, y(B) - T + 0.05]], -w + 0.06, w - 0.06),
      ...[-4.2, 0, 4.2].map((x) => sisi([[-1.7, UPPER_H - T - 0.9], [D, UPPER_H - T - 0.9], [B, y(B) - T - 0.9], [B, y(B) - T], [D, UPPER_H - T], [-1.7, UPPER_H - T]], x - 0.35, x + 0.35)),
      ...tiang.flatMap((z) => { const h = y(z) - T - 0.9; return [kotak(0, h - 0.35, z, W - 1.4, 0.9, 1.1), ...[-4.2, 4.2].map((x) => kotak(x, h / 2, z, 0.9, h, 0.9))] }),
    ])!,
  }
}
export function JembatanAjyad() {
  const g = useMemo(() => {
    const { lebar, panjang: L, tebal: T } = AJYAD, w = lebar / 2, h = tinggiAjyad(AJYAD_BUKA) - T
    return { ...bentukAjyad(), pejal: new Float32Array([-w, w].flatMap((x) => [x, 0, AJYAD_BUKA, x, h, AJYAD_BUKA, x, 0, L])) }
  }, [])
  const { at, ry, panjang: L, jalan, datar: D, masuk: M, lebar: W } = AJYAD
  return (
    <group position={[at[0], 0, at[1]]} rotation={[0, ry, 0]}>
      {/* lantai mendatar di ujung atas; bidang miringnya InclinePart */}
      <CuboidCollider args={[jalan / 2, 0.15, (D + M) / 2]} position={[0, UPPER_H - 0.15, (D - M) / 2]} />
      {([[-1, -M, D], [1, -M, MULUT[0]], [1, MULUT[1], D]] as const).map(([s, a, b]) => <CuboidCollider key={`${s}${a}`} args={[0.15, 0.7, (b - a) / 2]} position={[s * (jalan / 2 + 0.15), UPPER_H + 0.7, (a + b) / 2]} />)}
      <ConvexHullCollider args={[g.pejal]} />
      {AJYAD.tiang.flatMap((z) => [-4.2, 4.2].map((x) => { const h = tinggiAjyad(z) - 1.6; return <CuboidCollider key={`${x}${z}`} args={[0.45, h / 2, 0.45]} position={[x, h / 2, z]} /> }))}
      <mesh geometry={g.lantai} castShadow receiveShadow><meshStandardMaterial color="#ece7dc" roughness={0.5} userData={{ sorot: 0.3 }} /></mesh>
      <mesh geometry={g.tepi} castShadow receiveShadow><meshStandardMaterial color="#fffdf8" roughness={0.6} userData={{ noBrick: true, sorot: 0.42 }} /></mesh>
      <mesh geometry={g.badan} castShadow receiveShadow><meshStandardMaterial color="#dedacf" roughness={0.6} userData={{ sorot: 0.35 }} /></mesh>
      {/* papan nama di kaki: di luar kedua dinding tepi, terbaca oleh orang yang datang dari pelataran */}
      <Plaque lines={['JEMBATAN AJYAD · LANTAI ATAS', 'جسر أجياد']} position={[-W / 2 - 1.75, 2.6, L + 0.4]} width={3.2} />
      {[-0.1, -3.4].map((x) => <mesh key={x} position={[-W / 2 + x, 1.75, L + 0.3]} castShadow><boxGeometry args={[0.1, 3.5, 0.1]} /><meshStandardMaterial color="#b98b3f" roughness={0.35} metalness={0.5} /></mesh>)}
    </group>
  )
}
