'use client'
import { Suspense, useMemo } from 'react'
import * as THREE from 'three'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { AIR_BASEMEN, BASEMEN_POLY, HALAQAH, RY, basemenTampak, dindingBasemen, halaqah, inRuangBasemen, jalanBasemen, lantaiTangga, pilarPintu, plafonTangga, sisiTangga } from '../../config/basemenFahd'
import { MATAF_Y } from '../../config/fahd'
import type { Pt } from '../../config/haram'
import { BASEMENT_CEIL, BASEMENT_H } from '../../config/lantaiMataf'
import { basemenAir, basemenDinding, basemenPintu, basemenRehal, basemenSaluran, basemenTiang } from '../../data/basemenFahd'
import { KERETA } from '../../data/haramPerlengkapan'
import { hallTileTexture } from '../textures'
import { Plaque } from '../madinah/parts'
import { useCeilingMaterial } from './Decor'
import { capGeo, fahdCapGeo, runBox } from './geo'
import { InstLod } from './InstLod'
import { ShowIf } from './MasaaUpper'

const STONE = '#f6f3ea'
/** bidang tegak di sepanjang ruas: [ujung, ujung, tinggi bawah, tinggi atas] */
function tegakGeo(list: [Pt, Pt, number, number][]) {
  const pos = list.flatMap(([a, b, y0, y1]) => [a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y0, a[1], b[0], y1, b[1], a[0], y1, a[1]])
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.computeVertexNormals()
  return g
}
const lingkaran = ([x, z]: Pt, r: number): Pt[] => Array.from({ length: 32 }, (_, i) => [x + r * Math.cos((i / 16) * Math.PI), z + r * Math.sin((i / 16) * Math.PI)])

/** Basemen sayap Raja Fahd (config/basemenFahd.ts): ruang bertiang di bawah sayap, dua ruang tangga dari pelataran, dan enam pintunya. Tangganya sendiri di Inclines.tsx dan Vertikal.tsx */
export function HaramBasemenFahd({ night }: { night: boolean }) {
  const g = useMemo(() => {
    const sisi = sisiTangga(), plafon = plafonTangga(), pusat = halaqah()
    // dinding ruang tangga, dan muka pelat pelataran di atas tepi plafonnya
    const tegak: [Pt, Pt, number, number][] = [...sisi.map(([a, b]): [Pt, Pt, number, number] => [a, b, MATAF_Y, -0.02]), ...plafon.map((p): [Pt, Pt, number, number] => [p[1], p[2], BASEMENT_CEIL, 0])]
    // bidang polos di belakang petak dinding: menutup sudut, dan ujung ruang yang petaknya terlalu jauh untuk digambar
    const belakang = tegakGeo(dindingBasemen().map(([a, b]) => { const r = runBox([a, b]), n: Pt = [Math.sin(r.ry) * 0.15, Math.cos(r.ry) * 0.15], s = inRuangBasemen(r.x + n[0] * 4, r.z + n[1] * 4) ? -1 : 1; return [[a[0] + n[0] * s, a[1] + n[1] * s], [b[0] + n[0] * s, b[1] + n[1] * s], MATAF_Y, BASEMENT_CEIL] }))
    return {
      batu: tegakGeo(tegak), belakang, sisi: sisi.map(runBox), pilar: pilarPintu().map(runBox), lantai: [BASEMEN_POLY, ...lantaiTangga()].map((p) => fahdCapGeo(MATAF_Y + 0.02, true, p)), plafon: plafon.map((p) => fahdCapGeo(BASEMENT_CEIL, false, p)), langit: fahdCapGeo(BASEMENT_CEIL - 0.01, false, BASEMEN_POLY),
      karpet: pusat.map((p) => capGeo(lingkaran(p, HALAQAH.r), [], MATAF_Y + 0.035)), tepi: pusat.map((p) => capGeo(lingkaran(p, HALAQAH.r - 0.1), [lingkaran(p, HALAQAH.r - 0.18)], MATAF_Y + 0.04)),
      tiang: basemenTiang(), dinding: basemenDinding(), pintu: basemenPintu(), saluran: basemenSaluran(), rehal: basemenRehal(), air: basemenAir(), papan: ([1, -1] as const).map((s) => jalanBasemen(s).halaqah),
    }
  }, [])
  const ubin = useMemo(() => new THREE.MeshStandardMaterial({ map: hallTileTexture(), roughness: 0.3, metalness: 0.03 }), [])
  const ceilMat = useCeilingMaterial(night), H = BASEMENT_H / 2, cy = MATAF_Y + H
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {g.sisi.map((b, i) => <CuboidCollider key={`s${i}`} args={[b.half, -MATAF_Y / 2, 0.1]} position={[b.x, MATAF_Y / 2, b.z]} rotation={[0, b.ry, 0]} />)}
        {g.pilar.map((b, i) => <CuboidCollider key={`p${i}`} args={[b.half, H, 0.3]} position={[b.x, cy, b.z]} rotation={[0, b.ry, 0]} />)}
        {g.dinding.map((m, i) => <CuboidCollider key={`d${i}`} args={[2.45 * (m.s?.[0] ?? 1), H, 0.2]} position={[m.p[0], cy, m.p[2]]} rotation={[0, m.ry ?? 0, 0]} />)}
        {g.tiang.map((m, i) => <CylinderCollider key={`t${i}`} args={[H, 0.6]} position={[m.p[0], cy, m.p[2]]} />)}
        <CuboidCollider args={[KERETA.w / 2, 0.8, KERETA.d / 2]} position={[AIR_BASEMEN.at[0], MATAF_Y + 0.8, AIR_BASEMEN.at[1]]} rotation={[0, AIR_BASEMEN.ry, 0]} />
      </RigidBody>
      <mesh geometry={g.batu} receiveShadow><meshStandardMaterial color={STONE} roughness={0.45} side={THREE.DoubleSide} userData={{ noBrick: true }} /></mesh>
      {g.plafon.map((p, i) => <mesh key={i} geometry={p} material={ceilMat} castShadow />)}
      {/* kulit ruang selalu digambar: dari jauh pun lubang tangga di pelataran memperlihatkannya, dan tanpa ini yang tampak langit */}
      {g.lantai.map((p, i) => <mesh key={i} geometry={p} material={ubin} receiveShadow />)}
      <mesh geometry={g.langit} material={ceilMat} />
      <mesh geometry={g.belakang}><meshStandardMaterial color={STONE} roughness={0.5} side={THREE.DoubleSide} userData={{ noBrick: true }} /></mesh>
      <Suspense fallback={null}><InstLod name="bf_pintu" items={g.pintu} /></Suspense>
      <ShowIf when={basemenTampak}>
        {g.karpet.map((p, i) => <mesh key={i} geometry={p} receiveShadow><meshStandardMaterial color="#2f6b4f" roughness={0.95} userData={{ noBrick: true }} /></mesh>)}
        {g.tepi.map((p, i) => <mesh key={i} geometry={p}><meshStandardMaterial color="#d8b765" roughness={0.9} userData={{ noBrick: true }} /></mesh>)}
        {g.papan.map(([x, z], i) => <group key={i} position={[x, MATAF_Y + 3.1, z]} rotation={[0, RY, 0]}><Plaque lines={['LINGKARAN TAHFIZ', 'حلقات التحفيظ']} position={[0, 0, 0]} width={2.6} /></group>)}
        <Suspense fallback={null}>
          <InstLod name="lm_tiang" items={g.tiang} far={90} /><InstLod name="lm_dinding" items={g.dinding} far={90} /><InstLod name="bf_saluran" items={g.saluran} />
          <InstLod name="bf_rehal" items={g.rehal} /><InstLod name="pl_kereta" items={g.air} />
        </Suspense>
      </ShowIf>
    </>
  )
}
