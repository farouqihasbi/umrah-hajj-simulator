'use client'
import { useMemo } from 'react'
import { CuboidCollider, CylinderCollider } from '@react-three/rapier'
import { MIQAT } from '../../data/miqat'
import { timeInfo } from '../../config/timeOfDay'
import { Character } from '../Character'
import { useGame } from '../../state/store'
import { InstLod, useLayananLight, useNabawiLight } from '../haram/InstLod'
import type { Mod } from '../haram/modules'
import { MUTAWWIF_LOOK, TOURLEADER_LOOK, makeLook } from '../people/look'
import { carpetTexture } from '../textures'
import { BusAt, Fleet, Prop, Solid, type Ride } from '../transit/Props'
import * as N from './nabawiModules'
import { Block, Palms, Plaque, Sign } from './parts'

// Masjid Dzul Hulaifah (Bir Ali), miqat penduduk Madinah. Ukuran luar 80 × 80 m, menara 64 m, lima menara dan tiga belas kubah bersumber (docs/UKURAN.md);
// susunan petak lengkung, halaman dalam, letak kubah, area persiapan, tempat wudhu dan parkir bus adalah RANCANGAN INTERPRETATIF.
const STILL = { current: 0 }, CAR: Ride[] = [{ p: [68, 0, 112], ry: Math.PI / 2, c: '#c9ccd1' }, { p: [73, 0, 112], ry: Math.PI / 2, c: '#7a8794' }], TREES = N.BA_PALMS

export function BirAli() {
  const led = useGame((g) => g.mode === 'miqat'), night = timeInfo(useGame((g) => g.tod)).dark
  useNabawiLight(night); useLayananLight(night)
  const m = useMemo(() => ({ arches: N.birAliArches(), piers: N.birAliPiers(), vaults: N.birAliVaults(), ends: N.birAliEnds(), walls: N.birAliWalls(), gate: N.birAliGate(), towers: N.birAliTowers(), domes: N.birAliDomes(), menara: [{ p: [50, 0, -6] }] as Mod[], teduh: [{ p: [-50, 0, 30] }] as Mod[], wudhu: [{ p: [56, 0, 28] }] as Mod[], kolam: [{ p: [N.BA_POOL[0], 0, N.BA_POOL[1]] }] as Mod[] }), [])
  const carpet = useMemo(() => { const t = carpetTexture('#1f6b50', 'rgba(255,240,200,.5)'); t.repeat.set(26, 13); return t }, [])
  const pilgrims = useMemo(() => [makeLook(5, 'haram', { female: false, outfit: 'ihram' }), makeLook(9, 'haram', { female: true }), makeLook(12, 'haram', { female: false, outfit: 'ihram' }), makeLook(17, 'city'), makeLook(23, 'haram', { female: true })], [])
  const C = N.BA.court
  return (
    <>
      {/* ---------- bangunan: dinding, gerbang, petak lengkung, kubah barel, halaman dalam ---------- */}
      {N.BA_WALLS.map(([a, b], i) => <CuboidCollider key={i} args={[Math.max(0.8, Math.abs(b[0] - a[0]) / 2), 6, Math.max(0.8, Math.abs(b[1] - a[1]) / 2)]} position={[(a[0] + b[0]) / 2, 6, (a[1] + b[1]) / 2]} />)}
      {[-1, 1].map((s) => <CuboidCollider key={s} args={[0.6, 6, 1.2]} position={[s * 4.2, 6, N.BA.z1]} />)}
      {m.piers.map(([x, z]) => <CuboidCollider key={`${x},${z}`} args={[0.9, 3, 0.8]} position={[x, 3, z]} />)}
      <InstLod name="ba_dinding" items={m.walls} shadow />
      <InstLod name="ba_gerbang" items={m.gate} shadow />
      <InstLod name="ba_lengkung" items={m.arches} shadow />
      <InstLod name="ba_kubah_panjang" items={m.vaults} />
      <InstLod name="ba_ujung" items={m.ends} />
      <InstLod name="kubah_birali" items={m.domes} />
      <InstLod name="menara_sudut" items={m.towers} shadow />
      <InstLod name="menara_birali" items={m.menara} shadow />
      <CuboidCollider args={[4.4, 6, 4.4]} position={[50, 6, -6]} />
      <mesh position={[0, 0.05, -50]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[80, 80]} /><meshStandardMaterial color="#e4dac4" roughness={0.5} /></mesh>
      <mesh position={[0, 0.08, -70]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[78, 38]} /><meshStandardMaterial map={carpet} roughness={0.9} /></mesh>
      <mesh position={[0, 0.08, (C.z0 + C.z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[C.x1 - C.x0, C.z1 - C.z0]} /><meshStandardMaterial color="#f3eee2" roughness={0.4} /></mesh>
      <Palms list={TREES} />
      <InstLod name="ba_kolam" items={m.kolam} />
      <CylinderCollider args={[1.5, 2.6]} position={[N.BA_POOL[0], 1.5, N.BA_POOL[1]]} />
      <Plaque lines={['RUANG SHALAT']} position={[0, 9.4, C.z0 + 0.95]} width={7} />
      {/* di Madinah kiblat menghadap ke selatan */}
      <Plaque lines={['ARAH KIBLAT']} position={[13.3, 5, N.BA.z1 - 0.95]} ry={Math.PI} width={5} />

      {/* ---------- papan nama dan papan miqat ---------- */}
      <Sign lines={['MASJID DZUL HULAIFAH', 'مسجد ذي الحليفة']} position={[0, 25, -10]} width={22} />
      <Block x={MIQAT.board[0] + 6} z={MIQAT.board[1]} w={5} d={0.5} h={3.4} color="#0E4F45" />
      <Plaque lines={['MIQAT', 'ميقات ذي الحليفة']} position={[MIQAT.board[0] + 6, 2.2, MIQAT.board[1] + 0.27]} width={4.6} />

      {/* ---------- area persiapan ihram (barat pelataran), tempat wudhu dan toilet (timur pelataran) ---------- */}
      <InstLod name="ba_teduh" items={m.teduh} shadow />
      {[26.5, 33.5].map((z) => <group key={z}><Solid x={-51} z={z} w={3} d={0.8} /><Prop name="bangku_tunggu" p={[-51, 0, z]} ry={z > 30 ? Math.PI : 0} /></group>)}
      <Sign lines={['AREA PERSIAPAN IHRAM']} position={[-50, 8.4, 30]} width={11} />
      <Solid x={56} z={28} w={17} d={12} h={4.6} />
      <InstLod name="ba_wudhu" items={m.wudhu} shadow />
      <Sign lines={['TEMPAT WUDHU', 'TOILET']} position={[56, 7, 28]} width={7} />

      {/* ---------- parkir bus dan mobil di dekat jalan ---------- */}
      <mesh position={[54, 0.06, 110]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[58, 26]} /><meshStandardMaterial color="#4a4d54" roughness={0.95} /></mesh>
      {[36, 46, 56].map((x) => <BusAt key={x} x={x} z={110} ry={Math.PI / 2} solid />)}
      <Fleet list={CAR} />
      {CAR.map((c) => <Solid key={c.p[0]} x={c.p[0]} z={c.p[2]} w={2} d={4.5} h={1.5} />)}
      <Sign lines={['PARKIR BUS']} position={[52, 6.5, 98]} width={8} />

      {/* ---------- orang: Tour Leader di parkir, mutawwif di halaman, jamaah ---------- */}
      {/* di misi miqat Tour Leader dan mutawwif digambar bersama rombongan (TourGroup) */}
      {!led && <>
      <group position={[MIQAT.tlPark[0], 0, MIQAT.tlPark[1]]} rotation={[0, Math.PI, 0]}><Character speed={STILL} outfit="staff" look={TOURLEADER_LOOK} hero pose="RaiseFlag" /></group>
      <group position={[MIQAT.mutawwif[0], 0, MIQAT.mutawwif[1]]} rotation={[0, Math.PI / 4, 0]}><Character speed={STILL} outfit="staff" look={MUTAWWIF_LOOK} hero pose="Talk" /></group>
      </>}
      {([[-11, -28.6, 1.2], [-10, -32.5, 0.4], [-46, 29, 1.6], [-48, 32, 1.2], [14, -22, -2]] as const).map(([x, z, ry], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, ry, 0]}><Character speed={STILL} outfit="thobe" look={pilgrims[i]} pose="Wait" /></group>
      ))}
    </>
  )
}
