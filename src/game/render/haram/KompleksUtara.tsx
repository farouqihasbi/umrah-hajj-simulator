'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { MAIN_OUTER, inPoly } from '../../config/haram'
import { DINDING_TENGAH, UNDAK, padatUtara } from '../../config/kompleksUtara'
import { inKa } from '../../config/perluasan'
import { kaRy, kutub } from '../../config/perluasanDasar'
import { diMasaa } from '../../config/ruangDasar'
import { isThrifty } from '../../logic/device'
import { useGame } from '../../state/store'
import { Plaque } from '../madinah/parts'
import { ShowIf } from './MasaaUpper'
import { bagianUtara } from './kompleksUtaraGeo'
import { bentukMenaraUtara } from './menaraUtaraGeo'

/** dari dalam masjid lama, dari atapnya, dari dalam Mas'a, dari dalam perluasan, dan dari pelataran selatan kompleks ini tertutup gedung perluasan */
export const utaraTampak = (x: number, y: number, z: number) => !(z > 150 || inPoly(x, z, MAIN_OUTER) || diMasaa(x, y, z) || (y < 34 && inKa(x, z)))

/** papan di dinding tengah lantai dasar (tulisannya di F11 sama; lambang kementerian tidak dipasang) */
const PAPAN_RS = kutub(UNDAK.r0 - DINDING_TENGAH.maju - 0.3, 0)

/** kompleks bertingkat di utara Perluasan Raja Abdullah (config/kompleksUtara.ts); belum bisa dimasuki */
export function KompleksUtara({ night }: { night: boolean }) {
  const hemat = useGame((s) => isThrifty(s.quality)), padat = useMemo(padatUtara, [])
  // kualitas rendah memakai bentuk yang lebih sederhana: tanpa kedalaman bukaan dan lis
  const bagian = useMemo(() => bagianUtara(hemat).map((b) => ({ badan: b.badan.geometri(), kaca: b.kaca.geometri() })), [hemat])
  // kedua menara jauh lebih tinggi daripada gedung di depannya, jadi tetap terlihat dari atap dan Mataf; di sana cukup bentuk ringannya
  const menara = useMemo(() => (hemat ? [true] : [false, true]).map((ringan) => { const b = bentukMenaraUtara(ringan); return { badan: b.badan.geometri(), kaca: b.kaca.geometri() } }), [hemat])
  const bahan = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, userData: { sorot: 0.34 } }), [])
  const kaca = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.1, emissive: new THREE.Color('#ffcf8a'), emissiveIntensity: night ? 0.13 : 0, userData: { noBrick: true } }), [night])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {padat.map((p, i) => <CuboidCollider key={i} args={[p.hw, p.h / 2, p.hd]} position={[p.x, p.h / 2, p.z]} rotation={[0, p.ry, 0]} />)}
      </RigidBody>
      <ShowIf when={utaraTampak}>
        {bagian.map((b, i) => <group key={i}><mesh geometry={b.badan} material={bahan} castShadow={i < 4} receiveShadow /><mesh geometry={b.kaca} material={kaca} /></group>)}
        <Plaque lines={['RS DARURAT AL-HARAM', 'مستشفى الحرم للطوارئ']} position={[PAPAN_RS[0], 7.8, PAPAN_RS[1]]} ry={kaRy(0)} width={4.6} />
      </ShowIf>
      {menara.map((m, i) => <ShowIf key={`${hemat}${i}`} when={hemat ? () => true : i === 0 ? utaraTampak : (x, y, z) => !utaraTampak(x, y, z)}><mesh geometry={m.badan} material={bahan} /><mesh geometry={m.kaca} material={kaca} /></ShowIf>)}
    </>
  )
}
