'use client'
import { useEffect, useMemo, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { QB } from '../../config/madinah'
import { MENARA } from '../../config/qubaLuar'
import { atapQuba, kubahBesar, menaraQuba, sisiQuba } from './qubaLuarGeo'
import { qubaBatuTexture, qubaLuarTexture } from './qubaLuarTex'

const SISI = ['barat', 'timur', 'utara', 'selatan'] as const
/** lewat jarak ini dari tengah masjid dipakai bentuk ringan (mahkota tanpa lubang, kubah bersegi lebih sedikit) */
const JAUH = 130, SELA = 12

/** di bawah atap yang terlihat hampir hanya bagian dalam, jadi bentuk ringan cukup */
const dalam = (x: number, z: number, r: { x0: number; x1: number; z0: number; z1: number }) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1
export const bawahAtap = (x: number, y: number, z: number) => y < 10 && dalam(x, z, QB) && !dalam(x, z, QB.court)

/** muka luar, atap, kubah dan empat menara Masjid Quba; tabrakannya di Quba.tsx */
export function QubaLuar({ night }: { night: boolean }) {
  const [rinci, setRinci] = useState(true)
  useFrame(({ camera }) => {
    const { x, y, z } = camera.position, d = Math.hypot(x - 640, y, z - 3090), r = !bawahAtap(x, y, z) && d < (rinci ? JAUH + SELA : JAUH)
    if (r !== rinci) setRinci(r)
  })
  const g = useMemo(() => { const buat = (r: boolean) => ({ sisi: SISI.map((s) => sisiQuba(s, r)), kubah: kubahBesar(r), atap: atapQuba(r), menara: menaraQuba(r) }); return { dekat: buat(true), jauh: buat(false) } }, [])
  const m = useMemo(() => {
    const gambar = qubaLuarTexture(), batu = qubaBatuTexture(), opsi = { vertexColors: true, roughness: 0.75, shadowSide: THREE.DoubleSide }
    const bahan = (map: THREE.Texture, sorot: number) => { const b = new THREE.MeshStandardMaterial({ ...opsi, map }); b.userData = { noBrick: true, sorot }; return b }
    return { gambar, batu, hias: bahan(gambar, 0.4), dinding: bahan(batu, 0.3), nyala: bahan(gambar, 0.4) }
  }, [])
  useEffect(() => { m.nyala.emissive.set(night ? '#ffb765' : '#000000'); m.nyala.emissiveMap = m.gambar; m.nyala.emissiveIntensity = 0.9; m.nyala.needsUpdate = true }, [m, night])
  useEffect(() => () => {
    for (const b of [m.gambar, m.batu, m.hias, m.dinding, m.nyala]) b.dispose()
    for (const t of [g.dekat, g.jauh]) { for (const s of t.sisi) { s.gambar.dispose(); s.batu.dispose() } for (const k of [t.kubah, t.menara]) { k.gambar.dispose(); k.nyala.dispose() } t.atap.dispose() }
  }, [g, m])
  const t = rinci ? g.dekat : g.jauh
  return (
    <>
      {t.sisi.map((s, i) => <group key={i}><mesh geometry={s.batu} material={m.dinding} castShadow receiveShadow /><mesh geometry={s.gambar} material={m.hias} castShadow receiveShadow /></group>)}
      <mesh geometry={t.atap} material={m.hias} castShadow receiveShadow />
      <mesh geometry={t.kubah.gambar} material={m.hias} castShadow receiveShadow /><mesh geometry={t.kubah.nyala} material={m.nyala} />
      {MENARA.map(([x, z], i) => <group key={i} position={[x, 0, z]}><mesh geometry={t.menara.gambar} material={m.hias} castShadow receiveShadow /><mesh geometry={t.menara.nyala} material={m.nyala} /></group>)}
    </>
  )
}
