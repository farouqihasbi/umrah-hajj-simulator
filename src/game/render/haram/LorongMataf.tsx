'use client'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { LORONG_MATAF as L, pilarDalam, pilarLorong } from '../../config/lorongMataf'
import { levelAt } from '../../config/fahd'
import { useGame } from '../../state/store'
import { lorongTexture, terrazzoTexture } from '../textures'
import { ShowWhen } from './Decor'
import { lantaiKilap } from './lantaiKilap'
import { KELOMPOK_LORONG, lorongDatar, lorongKelompok } from './lorongMatafGeo'

/** lorong lantai dasar di belakang dinding Mataf: pilar lebar, langit-langit petak bintang, dan lantai marmer bergaris hitam (config/lorongMataf.ts) */
export function LorongMataf({ night = false }: { night?: boolean }) {
  const quality = useGame((s) => s.quality)
  const g = useMemo(() => ({ kelompok: KELOMPOK_LORONG.map(lorongKelompok), datar: lorongDatar(), pilar: [...pilarLorong(), ...pilarDalam()], gambar: lorongTexture(), teraso: terrazzoTexture() }), [])
  useEffect(() => () => { g.gambar.dispose(); g.teraso.dispose(); for (const b of [...g.kelompok, g.datar]) for (const v of Object.values(b)) v.dispose() }, [g])
  const lantai = useMemo(() => new THREE.MeshStandardMaterial({ map: g.teraso, roughness: 0.22, metalness: 0.02, userData: { noBrick: true } }), [g]), kilap = useMemo(() => lantaiKilap(lantai, quality), [lantai, quality])
  useEffect(() => () => { if (kilap !== lantai) kilap.dispose() }, [kilap, lantai])
  // langit-langitnya disinari lampu yang tersembunyi di celah bingkai, didekati dengan pancaran lembut dari gambarnya sendiri
  const langit = useMemo(() => new THREE.MeshStandardMaterial({ map: g.gambar, emissiveMap: g.gambar, emissive: '#fff7ea', roughness: 0.85, userData: { noBrick: true } }), [g]), polos = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ecdfc8', emissive: '#ecdfc8', roughness: 0.9, userData: { noBrick: true } }), [])
  langit.emissiveIntensity = night ? 0.62 : 0.4; polos.emissiveIntensity = night ? 0.5 : 0.32
  useEffect(() => () => { lantai.dispose(); langit.dispose(); polos.dispose() }, [lantai, langit, polos])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {g.pilar.map((p, i) => <CuboidCollider key={i} args={[p.hw + 0.06, L.bawah / 2, p.hd + 0.06]} position={[p.x, L.bawah / 2, p.z]} rotation={[0, p.ry, 0]} />)}
      </RigidBody>
      {/* tertutup lantai teras bagi pemain di atap; dari teras seberang masih terlihat lewat bukaan dinding Mataf */}
      <ShowWhen when={(y) => levelAt(y) < 2}>
        {g.kelompok.map((b, i) => (
          <group key={i}>
            <mesh geometry={b.badan} receiveShadow><meshStandardMaterial map={g.gambar} emissiveMap={g.gambar} emissive="#fff4e2" emissiveIntensity={night ? 0.2 : 0.1} roughness={0.6} userData={{ noBrick: true }} /></mesh>
            <mesh geometry={b.kaca}><meshStandardMaterial map={g.gambar} transparent opacity={0.5} depthWrite={false} roughness={0.15} userData={{ noBrick: true }} /></mesh>
            <ShowWhen when={(y) => y > -2}><mesh geometry={b.langit} material={langit} /></ShowWhen>
            <ShowWhen when={(y) => y <= -2}><mesh geometry={b.jauh} material={langit} /></ShowWhen>
          </group>
        ))}
        <mesh geometry={g.datar.polos} material={polos} />
        <mesh geometry={g.datar.bibir} material={langit} />
        <mesh geometry={g.datar.lantai} material={kilap} receiveShadow />
        {/* dari lantai Mataf garisnya tersembunyi di balik lantai dasar */}
        <ShowWhen when={(y) => y > -2}><mesh geometry={g.datar.garis} receiveShadow><meshStandardMaterial color="#1d1c1c" roughness={0.5} envMapIntensity={0.3} userData={{ noBrick: true }} /></mesh></ShowWhen>
      </ShowWhen>
    </>
  )
}
