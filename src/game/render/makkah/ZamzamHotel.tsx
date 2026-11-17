'use client'
import { useMemo } from 'react'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { HOTELS } from '../../data/hotels'
import { ROOM_BEDS } from '../../logic/hotel'
import { useGame } from '../../state/store'
import { Character } from '../Character'
import { AutoDoor, Bathroom, Bed, Bx, Cart, CeilingLamp, Chair, DiningSet, FloorLamp, Glass, LiftDoor, LuggageRack, Nightstand, Pane, Plant, Sofa, Suitcase, Table, WallClock } from '../hotel/Furniture'
import { Block, Plaque } from '../madinah/parts'
import { TOURLEADER_LOOK, makeLook } from '../people/look'
import { haramViewTexture } from '../textures'

// Interior hotel Tower Zamzam: RANCANGAN INTERPRETATIF untuk latihan (lobi, resepsionis, lift, restoran, kamar),
// bukan denah hotel yang sebenarnya. Bentuk luar menara ada di render/Abraj.tsx.
const STILL = { current: 0 }
const GREEN = '#0E4F45', GOLD = '#D4A646', WOOD = '#6b4a2a'
/** seragam petugas hotel: kemeja dan celana polos tanpa logo; wajah tetap polos seperti semua karakter */
const staff = (seed: number, cloth: string, female = false) => makeLook(seed, 'city', female
  ? { female: true, outfit: 'abaya', cloth, hijab: '#f4f1e8', idCard: true, sling: false }
  : { female: false, outfit: 'koko', cloth, cloth2: '#1b1d22', idCard: true, sling: false, beard: 0 })

/** tabrakan tak terlihat untuk perabot */
const Solid = ({ x, z, w, d, h = 1.5 }: { x: number; z: number; w: number; d: number; h?: number }) => <CuboidCollider args={[w / 2, h, d / 2]} position={[x, h, z]} />

function Shell({ w, d, h, floor }: { w: number; d: number; h: number; floor: string }) {
  const wall = <meshStandardMaterial color="#f1e9d6" roughness={0.85} />
  return (
    <>
      <CuboidCollider args={[w / 2, 0.5, d / 2]} position={[0, -0.5, 0]} />
      <CuboidCollider args={[w / 2, 3, 0.3]} position={[0, 3, -d / 2 - 0.3]} />
      <CuboidCollider args={[w / 2, 3, 0.3]} position={[0, 3, d / 2 + 0.3]} />
      <CuboidCollider args={[0.3, 3, d / 2]} position={[-w / 2 - 0.3, 3, 0]} />
      <CuboidCollider args={[0.3, 3, d / 2]} position={[w / 2 + 0.3, 3, 0]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[w, d]} /><meshStandardMaterial color={floor} roughness={0.4} /></mesh>
      <mesh position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[w, d]} /><meshStandardMaterial color="#f6f1e4" /></mesh>
      <mesh position={[0, h / 2, -d / 2]}><planeGeometry args={[w, h]} />{wall}</mesh>
      <mesh position={[0, h / 2, d / 2]} rotation={[0, Math.PI, 0]}><planeGeometry args={[w, h]} />{wall}</mesh>
      <mesh position={[-w / 2, h / 2, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[d, h]} />{wall}</mesh>
      <mesh position={[w / 2, h / 2, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[d, h]} />{wall}</mesh>
    </>
  )
}
const Door = ({ at, ry, w = 3 }: { at: [number, number, number]; ry: number; w?: number }) => (
  <mesh position={at} rotation={[0, ry, 0]}><planeGeometry args={[w, 2.8]} /><meshStandardMaterial color="#8a8f96" roughness={0.35} /></mesh>
)

/** lobi hotel: resepsionis, penitipan koper, ruang tunggu dan titik kumpul rombongan, restoran, lift ke lantai kamar */
export function ZLobby({ group = false }: { group?: boolean }) {
  const tod = useGame((s) => s.tod)
  const W = 30, D = 18, H = 4.4
  const looks = useMemo(() => ({
    front1: staff(3, '#2b2f38'), front2: staff(8, '#1f2a3a', true), bell: staff(14, '#6b2630'), clean: staff(21, '#2f6b63'), waiter: staff(27, '#f1f1ee'),
    guests: [makeLook(41, 'city'), makeLook(52, 'city'), makeLook(63, 'city'), makeLook(74, 'city'), makeLook(85, 'city')],
  }), [])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <Shell w={W} d={D} h={H} floor="#e9dcc0" />
        {/* meja resepsionis */}
        <Block x={0} z={-7} w={8} d={1.4} h={1.1} color={WOOD} shadow={false} />
        {/* penitipan koper (barat laut) */}
        <Block x={-11.5} z={-7.2} w={5} d={1.1} h={1} color="#8a6a48" shadow={false} />
        {/* konter restoran (tenggara) */}
        <Block x={11} z={6.5} w={6} d={1.2} h={1.1} color="#8a6a48" shadow={false} />
        {/* ruang tunggu */}
        <Solid x={-8} z={6.4} w={2.6} d={1} />
        <Solid x={-11.2} z={4} w={1} d={2.6} />
        <Solid x={-8} z={4} w={1.3} d={0.9} h={0.3} />
        {/* meja makan restoran hotel */}
        {[8, 11, 13.6].map((x) => <Solid key={x} x={x} z={1.2} w={1.1} d={1.1} h={0.5} />)}
        <Solid x={-8.4} z={-5.6} w={1.1} d={0.6} h={0.7} />
        <Solid x={4.6} z={7.6} w={1.1} d={0.6} h={0.7} />
      </RigidBody>

      {/* ---------- resepsionis ---------- */}
      <Bx p={[0, 1.14, -7]} s={[8.3, 0.08, 1.6]} c={GOLD} r={0.35} />
      <Bx p={[0, 0.55, -6.28]} s={[7.6, 0.5, 0.06]} c={GREEN} />
      <Bx p={[0, 1.7, -8.92]} s={[10, 3.2, 0.1]} c="#4a3320" />
      {[-2.2, 2.2].map((x) => <group key={x}><Bx p={[x, 1.36, -7.2]} s={[0.5, 0.34, 0.04]} c="#14181c" /><Bx p={[x, 1.2, -7.2]} s={[0.1, 0.1, 0.1]} c="#3a3d44" /></group>)}
      <mesh position={[0.9, 1.24, -6.6]}><sphereGeometry args={[0.07, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={GOLD} roughness={0.35} /></mesh>
      <Plaque lines={['RESEPSIONIS', 'Check-in · Check-out']} position={[0, 3.2, -8.85]} width={6} />
      <WallClock p={[5.8, 3.1, -8.85]} tod={tod} />
      <Plaque lines={['INFO HOTEL (contoh)', 'Sarapan 05.30–09.30']} position={[-5.8, 3.1, -8.85]} width={3.6} />
      <group position={[-1.6, 0, -8]}><Character speed={STILL} outfit="thobe" look={looks.front1} /></group>
      <group position={[1.6, 0, -8]}><Character speed={STILL} outfit="thobe" look={looks.front2} /></group>

      {/* ---------- lift kamar (dinding timur) ---------- */}
      <Plaque lines={['LIFT KAMAR', 'kartu akses']} position={[W / 2 - 0.05, 3.5, -6]} ry={-Math.PI / 2} width={4} />
      <LiftDoor p={[W / 2 - 0.06, 0, -7.3]} ry={-Math.PI / 2} />
      <LiftDoor p={[W / 2 - 0.06, 0, -4.7]} ry={-Math.PI / 2} />
      <Bx p={[W / 2 - 1.2, 0.012, -6]} s={[2.2, 0.02, 5]} c={GREEN} />

      {/* ---------- penitipan koper dan petugas bagasi ---------- */}
      <Plaque lines={['PENITIPAN KOPER']} position={[-11.5, 3.2, -8.85]} width={4.6} />
      {[0, 1].map((row) => <Bx key={row} p={[-11.5, 1.5 + row * 0.9, -8.6]} s={[5, 0.06, 0.6]} c={WOOD} />)}
      {['#3f5a72', '#7a2630', '#2f6b46', '#c9a227', '#5a5d64'].map((c, i) => <Suitcase key={c} at={[-13.4 + i * 0.95, -8.6]} y={1.53} c={c} />)}
      {['#8a8f96', '#3f5a72', '#6b3f1c'].map((c, i) => <Suitcase key={c} at={[-12.8 + i * 1.2, -8.6]} y={2.43} c={c} />)}
      <group position={[-11.5, 0, -8.1]}><Character speed={STILL} outfit="thobe" look={looks.bell} /></group>
      <Cart at={[-8.4, -5.6]} load={['#3f5a72', '#7a2630', '#2f6b46']} />

      {/* ---------- ruang tunggu dan titik kumpul rombongan ---------- */}
      <Bx p={[-9, 0.012, 4.6]} s={[7, 0.02, 5]} c="#7a2630" r={0.9} />
      <Sofa at={[-8, 6.4]} ry={Math.PI} />
      <Sofa at={[-11.2, 4]} ry={Math.PI / 2} />
      <Table at={[-8, 4]} w={1.3} d={0.9} />
      <FloorLamp at={[-11.4, 6.6]} />
      <Plant at={[-13.9, 7.9]} />
      <Plant at={[-13.9, -2.2]} s={0.9} />
      <Plaque lines={['TITIK KUMPUL ROMBONGAN']} position={[-W / 2 + 0.05, 3.2, 5]} ry={Math.PI / 2} width={5.4} />
      {/* Tour Leader diam hanya bila rombongan beridentitas tidak sedang digambar (kalau digambar, Tour Leader yang sama sudah ada di antaranya) */}
      {!group && <group position={[-6, 0, 3.2]} rotation={[0, -Math.PI / 2, 0]}><Character speed={STILL} outfit="staff" look={TOURLEADER_LOOK} pose="RaiseFlag" /></group>}
      {([[-7.4, 2.6, 1.2], [-8.6, 2.3, 0.6], [-9.6, 2.9, 1.9], [-5.2, 4.6, -1.8]] as const).map(([x, z, ry], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, ry, 0]}><Character speed={STILL} outfit="thobe" look={looks.guests[i]} pose={i === 0 ? 'Talk' : 'Wait'} /></group>
      ))}

      {/* ---------- restoran hotel ---------- */}
      <Plaque lines={['RESTORAN HOTEL']} position={[11, 3.2, D / 2 - 0.05]} ry={Math.PI} width={6} />
      <Bx p={[11, 1.14, 6.5]} s={[6.2, 0.08, 1.4]} c={GOLD} r={0.35} />
      {['#d9a441', '#c9762c', '#efe0b8', '#b9542c'].map((c, i) => <Bx key={c} p={[9.2 + i * 1.2, 1.28, 6.5]} s={[0.8, 0.18, 0.6]} c={c} />)}
      <Glass p={[11, 1.6, 6.05]} s={[5.6, 0.7, 0.04]} />
      {[8, 11, 13.6].map((x) => <DiningSet key={x} at={[x, 1.2]} />)}
      <group position={[11, 0, 7.6]} rotation={[0, Math.PI, 0]}><Character speed={STILL} outfit="thobe" look={looks.waiter} /></group>
      <group position={[13.6, 0, 2.6]} rotation={[0, Math.PI, 0]}><Character speed={STILL} outfit="thobe" look={looks.guests[4]} pose="Wait" /></group>

      {/* ---------- petugas kebersihan ---------- */}
      <Cart at={[4.6, 7.6]} c="#2f6b63" />
      <group position={[5.9, 0, 7.4]} rotation={[0, Math.PI, 0]}><Character speed={STILL} outfit="thobe" look={looks.clean} /></group>

      {/* ---------- pintu ---------- */}
      <Plaque lines={['ABRAJ AL-BAIT MALL']} position={[-W / 2 + 0.05, 3.3, 0]} ry={Math.PI / 2} width={7} />
      <Door at={[-W / 2 + 0.04, 1.4, 0]} ry={Math.PI / 2} w={4} />
      <Plaque lines={['Pintu keluar']} position={[0, 3.5, D / 2 - 0.05]} ry={Math.PI} width={5} />
      <AutoDoor at={[0, D / 2 - 0.12]} />

      {[[-8, -3], [0, 0], [8, -3], [-8, 4.5], [8, 4]].map(([x, z]) => <CeilingLamp key={`${x}${z}`} p={[x, H - 0.1, z]} />)}
      <pointLight position={[0, 3.8, 0]} intensity={70} distance={34} decay={1.4} color="#fff1d6" />
      <pointLight position={[0, 3.4, -6]} intensity={22} distance={14} decay={1.4} color="#ffe2a8" />
    </>
  )
}

/** kamar hotel: tempat tidur sesuai tipe kamar, lemari, meja, televisi, AC, cermin, rak koper, kamar mandi, jendela ke arah Masjidil Haram */
export function ZRoom({ night }: { night: boolean }) {
  const W = 10, D = 8, H = 3
  const view = useMemo(() => haramViewTexture(night), [night])
  const type = useGame((s) => (s.stay?.hotel === 'zamzam' ? s.stay.type : HOTELS.zamzam.type))
  const stored = useGame((s) => !s.luggage)
  const on = useGame((s) => s.roomLight)
  const beds = Array.from({ length: ROOM_BEDS[type] }, (_, i) => -3.3 + i * 1.3)
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <Shell w={W} d={D} h={H} floor="#8a6a48" />
        {/* tempat tidur, lemari, meja, konsol TV, rak koper, sekat kamar mandi */}
        <Solid x={-3.95} z={(beds[0] + beds[beds.length - 1]) / 2} w={2.1} d={beds.length * 1.3 - 0.3} h={0.5} />
        <Block x={4.4} z={-2.6} w={0.8} d={2.2} h={2.2} color={WOOD} shadow={false} />
        <Solid x={1} z={-3.65} w={1.8} d={0.6} h={0.5} />
        <Solid x={4.7} z={-0.3} w={0.5} d={1.4} h={0.5} />
        <Solid x={-3.6} z={3.2} w={1.3} d={0.7} h={0.5} />
        <Solid x={-0.6} z={3.3} w={0.1} d={1.4} />
        <Solid x={2.6} z={3.3} w={0.1} d={1.4} />
        <Solid x={0.45} z={2.6} w={2.1} d={0.1} />
      </RigidBody>

      {beds.map((z) => <Bed key={z} at={[-3.95, z]} />)}
      <Nightstand at={[-4.7, beds[beds.length - 1] + 0.85]} on={on} />
      <Bx p={[-3.6, 0.012, -1.3]} s={[2.8, 0.02, 5.6]} c="#7a2630" r={0.9} />

      {/* lemari pakaian: dua daun pintu dengan gagang */}
      {[-0.55, 0.55].map((k) => <group key={k}><Bx p={[3.98, 1.1, -2.6 + k]} s={[0.04, 2, 1]} c="#7a5632" /><Bx p={[3.94, 1.1, -2.6 + k * 0.16]} s={[0.04, 0.3, 0.05]} c={GOLD} r={0.35} /></group>)}
      <Plaque lines={['Lemari pakaian']} position={[W / 2 - 0.05, 2.6, -2.6]} ry={-Math.PI / 2} width={2} />

      {/* meja tulis dan kursi di bawah jendela */}
      <Bx p={[1, 0.72, -3.65]} s={[1.8, 0.08, 0.6]} c={WOOD} r={0.4} />
      {[-0.8, 0.8].map((x) => <Bx key={x} p={[1 + x, 0.34, -3.65]} s={[0.08, 0.68, 0.5]} c="#3a2a1a" />)}
      <Bx p={[1.5, 0.78, -3.65]} s={[0.36, 0.03, 0.26]} c="#fafcfb" />
      <Chair at={[1, -3]} ry={Math.PI} />

      {/* televisi dekoratif dan konsol */}
      <Bx p={[4.7, 0.25, -0.3]} s={[0.5, 0.5, 1.4]} c={WOOD} />
      <Bx p={[4.92, 1.5, -0.3]} s={[0.06, 0.72, 1.24]} c="#14181c" r={0.3} />
      <Bx p={[4.88, 1.5, -0.3]} s={[0.02, 0.62, 1.12]} c="#22303c" r={0.2} />

      {/* AC, cermin, saklar */}
      <Bx p={[-4.86, 2.6, -1.3]} s={[0.25, 0.32, 1.4]} c="#fafcfb" r={0.4} />
      <Bx p={[-4.72, 2.48, -1.3]} s={[0.03, 0.04, 1.2]} c="#c9ccd1" />
      <Bx p={[-1.9, 1.5, 3.95]} s={[0.9, 1.6, 0.06]} c={GOLD} r={0.35} />
      <mesh position={[-1.9, 1.5, 3.91]} rotation={[0, Math.PI, 0]}><planeGeometry args={[0.76, 1.46]} /><meshBasicMaterial color="#cfe3ee" /></mesh>
      <Bx p={[4.96, 1.25, 0.85]} s={[0.04, 0.16, 0.1]} c="#fafcfb" />

      {/* rak koper; koper pemain muncul di sini setelah diletakkan */}
      <LuggageRack at={[-3.6, 3.2]} />
      {stored && <Suitcase at={[-3.6, 3.2]} y={0.62} flat c="#3f5a72" />}
      <Plaque lines={['Rak koper']} position={[-W / 2 + 0.05, 1.7, 3.2]} ry={Math.PI / 2} width={1.5} />

      {/* kamar mandi: sekat setengah dinding dengan kaca di atasnya supaya isinya terlihat */}
      <Bathroom at={[-0.6, 2.6]} w={3.2} d={1.4} />
      {/* sekat hanya terlihat dari sisi kamar, supaya kamera di belakang pemain tidak terhalang */}
      <Pane p={[-0.6, 0.55, 3.3]} s={[1.4, 1.1]} ry={-Math.PI / 2} />
      <Pane p={[2.6, 0.55, 3.3]} s={[1.4, 1.1]} ry={Math.PI / 2} />
      <Pane p={[0.45, 0.55, 2.6]} s={[2.1, 1.1]} ry={Math.PI} />
      <Pane p={[-0.6, 1.65, 3.3]} s={[1.4, 1.1]} ry={-Math.PI / 2} c="#9cc4e0" o={0.25} />
      <Pane p={[2.6, 1.65, 3.3]} s={[1.4, 1.1]} ry={Math.PI / 2} c="#9cc4e0" o={0.25} />
      <Pane p={[0.45, 1.65, 2.6]} s={[2.1, 1.1]} ry={Math.PI} c="#9cc4e0" o={0.25} />
      <Plaque lines={['Kamar mandi']} position={[0.45, 2.42, 2.55]} ry={Math.PI} width={1.6} />

      {/* jendela ke arah Masjidil Haram */}
      <mesh position={[1, 1.9, -D / 2 + 0.03]}><planeGeometry args={[5, 1.6]} /><meshBasicMaterial map={view} /></mesh>
      <Bx p={[1, 1.06, -3.94]} s={[5.2, 0.08, 0.12]} c="#fafcfb" />
      {[-1.5, 3.5].map((x) => <Bx key={x} p={[x, 1.6, -3.9]} s={[0.5, 2.4, 0.08]} c={GREEN} r={0.9} />)}
      <Plaque lines={['Jendela ke arah Masjidil Haram']} position={[1, 2.86, -D / 2 + 0.04]} width={3.4} />

      {/* pintu kamar ke koridor */}
      <Plaque lines={['PINTU KAMAR']} position={[W / 2 - 0.05, 2.6, 2]} ry={-Math.PI / 2} width={1.9} />
      <mesh position={[W / 2 - 0.04, 1.1, 2]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[1.2, 2.2]} /><meshStandardMaterial color="#b98a4e" roughness={0.5} /></mesh>

      <CeilingLamp p={[0, H - 0.08, 0]} on={on} r={0.4} />
      <pointLight position={[0, 2.6, 0]} intensity={on ? 20 : 2} distance={14} color="#fff1d6" />
    </>
  )
}
