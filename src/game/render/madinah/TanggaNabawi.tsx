'use client'
import { useMemo, type ReactNode } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { BORDES, LANDAI, LANTAI_NB, MAMPAT, balokTangga } from './nabawiTangga'

const POLOS = { noBrick: true }
/** menaikkan isi bangunan ke lantainya (nabawiTangga.ts) */
export const Naik = ({ children }: { children: ReactNode }) => <group position={[0, LANTAI_NB, 0]} scale={[1, MAMPAT, 1]}>{children}</group>

const kotak = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)
/** baji landai: u = 0 setinggi lantai sampai u = panjang setinggi pelataran, di sepanjang +x */
function baji() {
  const s = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(LANDAI.panjang, 0), new THREE.Vector2(0, LANTAI_NB)])
  return new THREE.ExtrudeGeometry(s, { depth: LANDAI.lebar, bevelEnabled: false }).translate(0, 0, -LANDAI.lebar / 2).toNonIndexed()
}
/** pagar emas di kedua sisi landai: tiang tiap 0,9 m, dua batang, dan kisi silang di antaranya */
function pagar() {
  const out: THREE.BufferGeometry[] = [], L = LANDAI.panjang, n = 6, miring = Math.atan2(LANTAI_NB, L), p = Math.hypot(L, LANTAI_NB)
  for (const z of [-1, 1].map((s) => (s * LANDAI.lebar) / 2)) {
    for (let i = 0; i <= n; i++) { const x = (L * i) / n, y = LANTAI_NB * (1 - i / n); out.push(kotak(0.06, 0.95, 0.06, x, y + 0.47, z)) }
    for (const y of [0.2, 0.9]) out.push(new THREE.BoxGeometry(p, 0.05, 0.05).rotateZ(-miring).translate(L / 2, LANTAI_NB / 2 + y, z))
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = (L * (i + 0.5)) / n, y = LANTAI_NB * (1 - (i + 0.5) / n); out.push(new THREE.BoxGeometry(Math.hypot(L / n, 0.7), 0.025, 0.025).rotateZ(s * Math.atan2(0.7, L / n)).translate(x, y + 0.55, z)) }
  }
  return mergeGeometries(out)!
}
/** bordes, anak tangga granit, dan jalur landai berpagar di depan gerbang-gerbang Masjid Nabawi; semuanya tiga gambar */
export function TanggaNabawi({ night }: { night: boolean }) {
  const g = useMemo(() => {
    const batu = balokTangga().map(([x, z, w, d, h]) => kotak(w, h, d, x, h / 2, z).toNonIndexed()), emas: THREE.BufferGeometry[] = [], B = baji(), P = pagar()
    for (const { landai: l } of BORDES) if (l) {
      const ry = -Math.atan2(l.ke[1] - l.dari[1], l.ke[0] - l.dari[0]), M = new THREE.Matrix4().makeRotationY(ry).setPosition(l.dari[0], 0, l.dari[1])
      batu.push(B.clone().applyMatrix4(M)); emas.push(P.clone().applyMatrix4(M))
    }
    // pelat marmer putih di atas bordes, menyisakan bibir granit selebar satu pijakan
    const marmer = BORDES.map(({ r }) => new THREE.PlaneGeometry(r.x1 - r.x0 - 0.7, r.z1 - r.z0 - 0.7).rotateX(-Math.PI / 2).translate((r.x0 + r.x1) / 2, LANTAI_NB + 0.006, (r.z0 + r.z1) / 2))
    return { batu: mergeGeometries(batu)!, marmer: mergeGeometries(marmer)!, emas: mergeGeometries(emas)! }
  }, [])
  return (
    <>
      <mesh geometry={g.batu} receiveShadow><meshStandardMaterial color="#84888c" roughness={0.6} emissive="#fff0d8" emissiveIntensity={night ? 0.12 : 0} userData={POLOS} /></mesh>
      <mesh geometry={g.marmer} receiveShadow><meshStandardMaterial color="#e9e4d8" roughness={0.35} emissive="#fff0d8" emissiveIntensity={night ? 0.2 : 0} userData={POLOS} /></mesh>
      <mesh geometry={g.emas} castShadow><meshStandardMaterial color="#c9a24a" roughness={0.35} metalness={0.3} emissive="#fff0d8" emissiveIntensity={night ? 0.2 : 0} userData={POLOS} /></mesh>
    </>
  )
}
