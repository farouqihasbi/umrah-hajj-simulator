'use client'
import { Component, Suspense, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CuboidCollider, CylinderCollider } from '@react-three/rapier'
import { DOME, GATE_HALF, MOSQUE_WALLS, MQ, type Pt } from '../../config/madinah'
import { HideWhenInside } from '../haram/Building'
import { SLIDING_DOMES } from './domes'
import { Inst, type InstItem } from './parts'

// Bagian arsitektur Masjid Nabawi bergaya balok. Tingkat keyakinan tiap bagian terhadap bangunan asli dicatat di data/nabawiRef.ts
// (VERIFIED / APPROXIMATED / INTERPRETATIVE); ukuran di berkas ini adalah ukuran permainan, bukan ukuran bangunan sebenarnya.
const IVORY = '#f3eee2', WARM = '#fbf8ee', BEIGE = '#e6dcc4', GOLD = '#d2b46a', GREEN = '#2f7d4f', GREY = '#aeb6bd', STONE = '#6f747c'

/** pemain berada di dalam bangunan masjid (ruang shalat utara atau bagian lama) */
export const inNabawi = (x: number, z: number) => (x > MQ.x0 && x < MQ.x1 && z > MQ.zNorth && z < MQ.zWing) || (x > MQ.oldX0 && x < MQ.oldX1 && z >= MQ.zWing && z < MQ.zQibla)

/** bila berkas model gagal dimuat, tampilkan cadangan (atau tidak menampilkan apa-apa) tanpa menjatuhkan permainan */
class Quiet extends Component<{ children: ReactNode; fallback?: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback ?? null : this.props.children }
}

// ---------- pustaka balok (tools/blender/build_brick_library.py; metadata di data/bricklib.json) ----------
export const COLUMN_URL = '/assets/buildings/brick_column.glb', ARCH_URL = '/assets/buildings/brick_arch.glb'
/** segmen koridor prototipe di belakang gerbang 38: dua belas tiang terdekat memakai tiang balok sungguhan */
export const isProtoColumn = ([x, z]: Pt) => Math.abs(x - 84) < 20 && z > MQ.zWing - 66
/** gambar satu komponen GLB di banyak tempat dengan instancing: satu draw call per bahan */
export function InstancedGlb({ url, items, shadow = false }: { url: string; items: InstItem[]; shadow?: boolean }) {
  const gltf = useGLTF(url)
  const parts = useMemo(() => {
    gltf.scene.updateMatrixWorld(true)
    const out: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = []
    gltf.scene.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const geo = m.geometry.clone(); geo.applyMatrix4(m.matrixWorld)
      // balok di komponen ini geometri sungguhan, jadi pola balok dari shader tidak digambar di atasnya
      const mat = (m.material as THREE.MeshStandardMaterial).clone(); mat.userData.noBrick = true
      out.push({ geo, mat })
    })
    return out
  }, [gltf.scene])
  return <>{parts.map((q, i) => <Inst key={i} items={items} shadow={shadow}><primitive object={q.geo} attach="geometry" /><primitive object={q.mat} attach="material" /></Inst>)}</>
}

// ---------- Kubah Hijau ----------
/** profil kubah sedikit meruncing di puncak; dipakai untuk permukaan kubah dan rusuknya */
function domeProfile(r: number, k = 1): THREE.Vector2[] {
  return Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * (Math.PI / 2); return new THREE.Vector2(Math.max(0.001, r * k * Math.cos(a) * (1 - 0.1 * Math.sin(a) ** 6)), r * 1.12 * Math.sin(a) + (i === 14 ? r * 0.06 : 0)) })
}
/**
 * Kubah Hijau: alas persegi bergerigi, tambur berjendela dengan pita emas, permukaan kubah bersegmen, 16 rusuk, dan mustaka emas dengan bulan sabit.
 * Bentuk lengkungnya dibuat dari geometri putar khusus, bukan dari balok kotak.
 */
export function GreenDome({ y }: { y: number }) {
  const R = 7.6
  const surf = useMemo(() => new THREE.LatheGeometry(domeProfile(R), 32), [])
  const rib = useMemo(() => new THREE.LatheGeometry(domeProfile(R, 1.035), 1, -0.035, 0.07), [])
  const ribs = useMemo<InstItem[]>(() => Array.from({ length: 16 }, (_, k) => ({ p: [DOME[0], y + 4.2, DOME[1]], ry: (k / 16) * Math.PI * 2 })), [y])
  const windows = useMemo<InstItem[]>(() => Array.from({ length: 16 }, (_, k) => { const a = ((k + 0.5) / 16) * Math.PI * 2; return { p: [DOME[0] + Math.sin(a) * (R + 0.06), y + 2.3, DOME[1] + Math.cos(a) * (R + 0.06)], ry: a } }), [y])
  const merlons = useMemo<InstItem[]>(() => {
    const out: InstItem[] = []
    for (let k = -4; k <= 4; k++) for (const s of [-1, 1]) { out.push({ p: [DOME[0] + k * 1.9, y + 0.55, DOME[1] + s * 8.3] }); out.push({ p: [DOME[0] + s * 8.3, y + 0.55, DOME[1] + k * 1.9] }) }
    return out
  }, [y])
  return (
    <group>
      {/* alas persegi dengan pinggiran bergerigi dan empat menara sudut kecil */}
      <mesh position={[DOME[0], y - 0.2, DOME[1]]}><boxGeometry args={[17.4, 0.5, 17.4]} /><meshStandardMaterial color={BEIGE} roughness={0.6} /></mesh>
      <Inst items={merlons} shadow={false}><boxGeometry args={[1.1, 1.1, 0.6]} /><meshStandardMaterial color={WARM} roughness={0.5} /></Inst>
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => (
        <group key={`${sx}${sz}`} position={[DOME[0] + sx * 8.3, y, DOME[1] + sz * 8.3]}>
          <mesh position={[0, 1, 0]}><cylinderGeometry args={[0.7, 0.8, 2, 8]} /><meshStandardMaterial color={WARM} roughness={0.5} flatShading /></mesh>
          <mesh position={[0, 2.5, 0]}><coneGeometry args={[0.8, 1.2, 8]} /><meshStandardMaterial color={GREEN} roughness={0.5} flatShading /></mesh>
        </group>
      ))}
      {/* tambur: dinding putih, jendela lengkung gelap, pita emas di atas dan bawah */}
      <mesh position={[DOME[0], y + 2.1, DOME[1]]} castShadow><cylinderGeometry args={[R, R + 0.15, 4.2, 32]} /><meshStandardMaterial color={WARM} roughness={0.55} /></mesh>
      <Inst items={windows} shadow={false}><boxGeometry args={[1.2, 2.2, 0.12]} /><meshStandardMaterial color="#1f3a2c" roughness={0.4} userData={{ noBrick: true }} /></Inst>
      {[0.25, 3.95].map((h) => <mesh key={h} position={[DOME[0], y + h, DOME[1]]}><cylinderGeometry args={[R + 0.3, R + 0.3, 0.45, 32]} /><meshStandardMaterial color={GOLD} roughness={0.35} /></mesh>)}
      {/* permukaan kubah dan rusuk */}
      <mesh geometry={surf} position={[DOME[0], y + 4.2, DOME[1]]} castShadow><meshStandardMaterial color={GREEN} roughness={0.42} flatShading userData={{ noBrick: true }} /></mesh>
      <Inst items={ribs} shadow={false}><primitive object={rib} attach="geometry" /><meshStandardMaterial color="#2a6f46" roughness={0.4} side={THREE.DoubleSide} userData={{ noBrick: true }} /></Inst>
      {/* mustaka: tiga bulatan emas dan bulan sabit */}
      {[[0.75, 0.2], [0.5, 1.2], [0.32, 1.95]].map(([r, h]) => <mesh key={h} position={[DOME[0], y + 4.2 + R * 1.18 + h, DOME[1]]}><sphereGeometry args={[r, 12, 8]} /><meshStandardMaterial color={GOLD} roughness={0.3} /></mesh>)}
      <mesh position={[DOME[0], y + 4.2 + R * 1.18 + 3.1, DOME[1]]} rotation={[0, 0, Math.PI * 0.78]}><torusGeometry args={[0.7, 0.13, 6, 16, Math.PI * 1.45]} /><meshStandardMaterial color={GOLD} roughness={0.3} /></mesh>
    </group>
  )
}

// ---------- menara ----------
export interface MinaretSpec { at: Pt; h: number; /** ragam lama (dekat bagian lama masjid) atau ragam perluasan */ style: 'lama' | 'perluasan'; cap?: string }
/**
 * Menara bertingkat dari satu pembangkit berparameter: alas persegi, batang segi delapan, balkon berpagar, batang bulat, sangkar atas,
 * mahkota, dan mustaka. Ragam `lama` lebih pendek dengan puncak kerucut; ragam `perluasan` lebih tinggi dengan tiga balkon dan mahkota bulat.
 */
export function NabawiMinaret({ at, h, style, cap }: MinaretSpec) {
  const old = style === 'lama', r = old ? 2.3 : 2.1
  const baseH = h * (old ? 0.2 : 0.24), octTop = h * 0.5, cylTop = h * (old ? 0.74 : 0.7), cageTop = h * 0.86
  const balconies = old ? [octTop, cylTop] : [octTop, cylTop, cageTop]
  const bands = [0.3, 0.38, 0.46, 0.57, 0.64].map((f) => h * f)
  const mat = (c: string, flat = false) => <meshStandardMaterial color={c} roughness={0.5} flatShading={flat} />
  return (
    <group position={[at[0], 0, at[1]]}>
      <CylinderCollider args={[6, r + 0.9]} position={[0, 6, 0]} />
      {/* alas persegi dengan pita emas dan sudut berpinggul */}
      <mesh position={[0, baseH / 2, 0]} castShadow receiveShadow><boxGeometry args={[r * 2.5, baseH, r * 2.5]} />{mat(BEIGE)}</mesh>
      <mesh position={[0, baseH + 0.25, 0]}><boxGeometry args={[r * 2.8, 0.5, r * 2.8]} />{mat(GOLD)}</mesh>
      <mesh position={[0, baseH + 1.1, 0]}><cylinderGeometry args={[r * 1.05, r * 1.75, 1.6, 4]} />{mat(IVORY, true)}</mesh>
      {/* batang segi delapan dan batang bulat, dengan pita batu gelap */}
      <mesh position={[0, (baseH + octTop) / 2 + 0.8, 0]} castShadow><cylinderGeometry args={[r * 0.9, r, octTop - baseH - 1.6, 8]} />{mat(IVORY, true)}</mesh>
      <mesh position={[0, (octTop + cylTop) / 2, 0]} castShadow><cylinderGeometry args={[r * 0.66, r * 0.74, cylTop - octTop, 16]} />{mat(WARM)}</mesh>
      {bands.map((y) => <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[(y < octTop ? r * 0.96 : r * 0.72) + 0.06, (y < octTop ? r * 0.96 : r * 0.72) + 0.06, 0.5, y < octTop ? 8 : 16]} /><meshStandardMaterial color={STONE} roughness={0.5} flatShading={y < octTop} userData={{ noBrick: true }} /></mesh>)}
      {/* balkon: pelat melebar, pagar berkisi, dan atap kecil */}
      {balconies.map((y, i) => { const br = r * (1.55 - i * 0.22); return (
        <group key={y} position={[0, y, 0]}>
          <mesh castShadow><cylinderGeometry args={[br, br * 0.7, 1.3, i ? 16 : 8]} />{mat(BEIGE, !i)}</mesh>
          <mesh position={[0, 1.25, 0]}><cylinderGeometry args={[br, br, 1.2, i ? 16 : 8, 1, true]} /><meshStandardMaterial color={WARM} roughness={0.5} side={THREE.DoubleSide} /></mesh>
          <mesh position={[0, 1.9, 0]}><cylinderGeometry args={[br + 0.08, br + 0.08, 0.18, i ? 16 : 8]} />{mat(GOLD)}</mesh>
        </group>
      ) })}
      {/* sangkar atas (tiang-tiang ramping) dan mahkota */}
      <mesh position={[0, (cylTop + cageTop) / 2 + 0.9, 0]} castShadow><cylinderGeometry args={[r * 0.44, r * 0.52, cageTop - cylTop - 1.8, 12]} />{mat(IVORY)}</mesh>
      {old ? (
        <mesh position={[0, cageTop + (h - cageTop) / 2 + 0.6, 0]} castShadow><coneGeometry args={[r * 0.62, h - cageTop, 12]} /><meshStandardMaterial color={cap ?? GREY} roughness={0.45} flatShading userData={{ noBrick: true }} /></mesh>
      ) : (
        <>
          <mesh position={[0, cageTop + (h - cageTop) * 0.36, 0]} castShadow><cylinderGeometry args={[r * 0.34, r * 0.4, (h - cageTop) * 0.5, 12]} />{mat(WARM)}</mesh>
          <mesh position={[0, cageTop + (h - cageTop) * 0.72, 0]} scale={[1, 1.35, 1]} castShadow><sphereGeometry args={[r * 0.46, 14, 10]} /><meshStandardMaterial color={cap ?? GOLD} roughness={0.35} userData={{ noBrick: true }} /></mesh>
        </>
      )}
      <mesh position={[0, h + 1.2, 0]}><cylinderGeometry args={[0.1, 0.16, 2.4, 6]} />{mat(GOLD)}</mesh>
      <mesh position={[0, h + 2.9, 0]} rotation={[0, 0, Math.PI * 0.78]}><torusGeometry args={[0.75, 0.15, 6, 16, Math.PI * 1.45]} />{mat(GOLD)}</mesh>
    </group>
  )
}

// ---------- payung halaman ----------
/** geometri kanopi: corong persegi (puncak di bawah, seperti payung aslinya yang mengalirkan air ke tiang) dengan empat rusuk rangka berwarna emas sampanye */
function canopyGeometry() {
  const cone = new THREE.ConeGeometry(18, 4.5, 4, 1, true); cone.rotateX(Math.PI)
  const paint = (g: THREE.BufferGeometry, c: string) => { const col = new THREE.Color(c), n = g.getAttribute('position').count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g }
  const parts = [paint(cone, WARM)]
  const apex = new THREE.Vector3(0, -2.25, 0)
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2, corner = new THREE.Vector3(Math.sin(a) * 18, 2.25, Math.cos(a) * 18), dir = corner.clone().sub(apex)
    const rib = new THREE.BoxGeometry(dir.length(), 0.35, 0.5)
    rib.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir.clone().normalize()))
    rib.translate((apex.x + corner.x) / 2, (apex.y + corner.y) / 2 - 0.2, (apex.z + corner.z) / 2)
    parts.push(paint(rib, GOLD))
  }
  // bingkai tepi kanopi
  for (let k = 0; k < 4; k++) {
    const a0 = (k / 4) * Math.PI * 2, a1 = ((k + 1) / 4) * Math.PI * 2
    const p0 = new THREE.Vector3(Math.sin(a0) * 18, 2.25, Math.cos(a0) * 18), p1 = new THREE.Vector3(Math.sin(a1) * 18, 2.25, Math.cos(a1) * 18), d = p1.clone().sub(p0)
    const edge = new THREE.BoxGeometry(d.length(), 0.3, 0.3)
    edge.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.clone().normalize()))
    edge.translate((p0.x + p1.x) / 2, 2.25, (p0.z + p1.z) / 2)
    parts.push(paint(edge, GOLD))
  }
  return mergeGeometries(parts.map((g) => g.toNonIndexed()))!
}
/**
 * Payung halaman: tiang dengan alas dan kepala tiang, lampu melingkar di tiang, dan kanopi berangka yang membuka dan menutup
 * dengan animasi (sekitar 7 detik) saat waktu permainan berganti. Semua payung digambar dengan instancing dan satu perhitungan gerak bersama.
 * Keadaan terbuka/tertutup adalah skenario simulasi, bukan jadwal pengoperasian payung yang sebenarnya.
 */
export function Umbrellas({ spots, open, night }: { spots: Pt[]; open: boolean; night: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(canopyGeometry, [])
  const k = useRef(open ? 1 : 0), dirty = useRef(true)
  const T = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 4, 0)), p: new THREE.Vector3(), s: new THREE.Vector3() }), [])
  useLayoutEffect(() => { dirty.current = true }, [spots])
  useFrame((_, dt) => {
    const target = open ? 1 : 0, mesh = ref.current
    if (!mesh || (k.current === target && !dirty.current)) return
    k.current = target > k.current ? Math.min(target, k.current + dt / 7) : Math.max(target, k.current - dt / 7)
    dirty.current = false
    // halus di awal dan akhir gerakan; tertutup = kanopi terlipat ramping di sekitar tiang
    const e = k.current * k.current * (3 - 2 * k.current), xz = 0.09 + 0.91 * e
    T.s.set(xz, 3.2 - 2.2 * e, xz)
    for (let i = 0; i < spots.length; i++) { T.p.set(spots[i][0], 21 - 6 * e, spots[i][1]); T.m.compose(T.p, T.q, T.s); mesh.setMatrixAt(i, T.m) }
    mesh.instanceMatrix.needsUpdate = true
  })
  const at = (y: number) => spots.map(([x, z]): InstItem => ({ p: [x, y, z] }))
  const base = useMemo(() => at(0.5), [spots]) // eslint-disable-line react-hooks/exhaustive-deps
  const head = useMemo(() => at(13.7), [spots]) // eslint-disable-line react-hooks/exhaustive-deps
  const lamp = useMemo(() => at(9.4), [spots]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <instancedMesh ref={ref} args={[geo, undefined, spots.length]} castShadow receiveShadow frustumCulled={false}>
        <meshStandardMaterial vertexColors roughness={0.6} side={THREE.DoubleSide} userData={{ noBrick: true }} />
      </instancedMesh>
      <Inst items={base} shadow={false}><boxGeometry args={[2.2, 1, 2.2]} /><meshStandardMaterial color={BEIGE} roughness={0.5} /></Inst>
      <Inst items={head} shadow={false}><cylinderGeometry args={[1.1, 0.5, 1, 8]} /><meshStandardMaterial color={GOLD} roughness={0.35} flatShading /></Inst>
      <Inst items={lamp} shadow={false}><cylinderGeometry args={[0.85, 0.85, 0.7, 12]} /><meshStandardMaterial color="#fff6dc" emissive="#ffd98a" emissiveIntensity={night ? 1.6 : 0.15} userData={{ noBrick: true }} /></Inst>
    </>
  )
}

// ---------- atap dan kubah geser ----------
/** atap datar ruang shalat dengan 27 kubah beralas persegi. Atap disembunyikan selama pemain berada di dalam masjid supaya kamera tetap melihat ke dalam */
export function NabawiRoof() {
  const bases = useMemo<InstItem[]>(() => SLIDING_DOMES.map(([x, z]) => ({ p: [x, MQ.wallH + 1, z] })), [])
  const domes = useMemo<InstItem[]>(() => SLIDING_DOMES.map(([x, z]) => ({ p: [x, MQ.wallH + 2, z], s: [8, 6.4, 8] })), [])
  const tips = useMemo<InstItem[]>(() => SLIDING_DOMES.map(([x, z]) => ({ p: [x, MQ.wallH + 8.8, z] })), [])
  const slab = (x0: number, x1: number, z0: number, z1: number) => (
    <mesh position={[(x0 + x1) / 2, MQ.wallH - 0.02, (z0 + z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[x1 - x0, z1 - z0]} /><meshStandardMaterial color={IVORY} roughness={0.5} userData={{ studs: true }} /></mesh>
  )
  return (
    <HideWhenInside inside={inNabawi}>
      {slab(MQ.x0, MQ.x1, MQ.zNorth, MQ.zWing)}
      {slab(MQ.oldX0, MQ.oldX1, MQ.zWing, MQ.zQibla)}
      <Inst items={bases}><boxGeometry args={[18, 2, 18]} /><meshStandardMaterial color={BEIGE} roughness={0.55} /></Inst>
      <Inst items={domes}><sphereGeometry args={[1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={WARM} roughness={0.4} /></Inst>
      <Inst items={tips} shadow={false}><sphereGeometry args={[0.5, 8, 6]} /><meshStandardMaterial color={GOLD} roughness={0.3} /></Inst>
    </HideWhenInside>
  )
}

// ---------- gerbang ----------
/** daun pintu kayu berhias emas yang terbuka ke dalam di tiap gerbang, dengan bingkai emas di sekeliling bukaan */
export function GateDoors() {
  const { leaves, studs, trims, jambs } = useMemo(() => {
    const leaves: InstItem[] = [], studs: InstItem[] = [], trims: InstItem[] = [], jambs: InstItem[] = []
    const H = MQ.wallH - 5, W = GATE_HALF * 0.95
    for (const s of MOSQUE_WALLS) {
      const alongX = s.a[1] === s.b[1]
      for (const g of s.gates) {
        const cx = alongX ? g : s.a[0], cz = alongX ? s.a[1] : g
        // arah ke dalam masjid dari gerbang ini
        const nx = alongX ? 0 : (inNabawi(cx + 4, cz) ? 1 : -1), nz = alongX ? (inNabawi(cx, cz + 4) ? 1 : -1) : 0
        for (const side of [-1, 1]) {
          const jx = cx + (alongX ? side * GATE_HALF : 0), jz = cz + (alongX ? 0 : side * GATE_HALF)
          // daun pintu terbuka tegak lurus dinding, menjorok ke dalam
          leaves.push({ p: [jx + nx * (W / 2 + 0.6), H / 2, jz + nz * (W / 2 + 0.6)], s: alongX ? [0.3, H, W] : [W, H, 0.3] })
          for (const hy of [0.25, 0.5, 0.75]) studs.push({ p: [jx + nx * (W / 2 + 0.6), H * hy, jz + nz * (W / 2 + 0.6)], s: alongX ? [0.42, 0.7, W * 0.7] : [W * 0.7, 0.7, 0.42] })
          jambs.push({ p: [jx, H / 2, jz], s: alongX ? [0.7, H, 2] : [2, H, 0.7] })
        }
        trims.push({ p: [cx, H + 0.3, cz], s: alongX ? [GATE_HALF * 2 + 0.7, 0.6, 2] : [2, 0.6, GATE_HALF * 2 + 0.7] })
      }
    }
    return { leaves, studs, trims, jambs }
  }, [])
  return (
    <>
      <Inst items={leaves}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#5a3d22" roughness={0.6} /></Inst>
      <Inst items={studs} shadow={false}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color={GOLD} roughness={0.35} userData={{ noBrick: true }} /></Inst>
      <Inst items={jambs} shadow={false}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color={GOLD} roughness={0.35} /></Inst>
      <Inst items={trims} shadow={false}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color={GOLD} roughness={0.35} /></Inst>
    </>
  )
}

// ---------- interior ruang shalat ----------
/** satu lengkung antar-tiang dari 15 batu lengkung berselang gelap-terang (ciri lengkung Masjid Nabawi); bentang 18 m antar-sumbu tiang */
function archGeometry() {
  const A = 8.3, B = 1.9, N = 15, parts: THREE.BufferGeometry[] = []
  const pt = (t: number) => new THREE.Vector2(A * Math.cos(t), B * Math.sin(t))
  for (let k = 0; k < N; k++) {
    const p0 = pt((k / N) * Math.PI), p1 = pt(((k + 1) / N) * Math.PI), d = p1.clone().sub(p0)
    const g = new THREE.BoxGeometry(d.length() + 0.04, 0.7, 0.9)
    g.rotateZ(Math.atan2(d.y, d.x)); g.translate((p0.x + p1.x) / 2, (p0.y + p1.y) / 2, 0)
    const col = new THREE.Color(k % 2 ? '#f3eee2' : '#6f747c'), n = g.getAttribute('position').count, a = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) col.toArray(a, i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g.toNonIndexed())
  }
  return mergeGeometries(parts)!
}
/**
 * Interior ruang shalat: lengkung bergaris antar-tiang ke dua arah, lampu gantung di puncak lengkung (menyala lebih terang malam hari),
 * serta alas tiang dengan kisi kuningan. Susunan ini rancangan permainan di atas kisi tiang 18 m, bukan denah interior asli.
 */
export function NabawiInterior({ columns, night }: { columns: Pt[]; night: boolean }) {
  const arch = useMemo(archGeometry, [])
  const { arches, brickArches, lamps, chains, bases, grilles } = useMemo(() => {
    const key = new Set(columns.map(([x, z]) => `${x},${z}`)), Y = 9.6
    // lengkung dari pustaka balok hanya di segmen prototipe; di luar itu lengkung sederhana supaya beban gambar terkendali
    const arches: InstItem[] = [], brickArches: InstItem[] = [], lamps: InstItem[] = [], chains: InstItem[] = []
    columns.forEach(([x, z], i) => {
      const here = isProtoColumn([x, z])
      if (key.has(`${x + 18},${z}`)) { (here && isProtoColumn([x + 18, z]) ? brickArches : arches).push({ p: [x + 9, Y, z] }); if (i % 2 === 0) { lamps.push({ p: [x + 9, 7.6, z] }); chains.push({ p: [x + 9, 9.1, z] }) } }
      if (key.has(`${x},${z + 18}`)) (here && isProtoColumn([x, z + 18]) ? brickArches : arches).push({ p: [x, Y, z + 9], ry: Math.PI / 2 })
    })
    const plain = columns.filter((c) => !isProtoColumn(c))
    return { arches, brickArches, lamps, chains, bases: plain.map(([x, z]): InstItem => ({ p: [x, 0.6, z] })), grilles: plain.map(([x, z]): InstItem => ({ p: [x, 1.35, z] })) }
  }, [columns])
  const boxArches = <Inst items={arches} shadow={false}><primitive object={arch} attach="geometry" /><meshStandardMaterial vertexColors roughness={0.5} userData={{ noBrick: true }} /></Inst>
  const proto = useMemo<InstItem[]>(() => columns.filter(isProtoColumn).map(([x, z]) => ({ p: [x, 0, z] })), [columns])
  return (
    <>
      {boxArches}
      <Quiet><Suspense fallback={null}><InstancedGlb url={ARCH_URL} items={brickArches} /></Suspense></Quiet>
      {/* segmen prototipe: tiang dari balok sungguhan (pustaka balok) */}
      <Quiet><Suspense fallback={null}><InstancedGlb url={COLUMN_URL} items={proto} shadow /></Suspense></Quiet>
      <Inst items={chains} shadow={false}><cylinderGeometry args={[0.04, 0.04, 2.2, 6]} /><meshStandardMaterial color={GOLD} roughness={0.35} /></Inst>
      <Inst items={lamps} shadow={false}><cylinderGeometry args={[1.1, 0.7, 0.8, 12]} /><meshStandardMaterial color="#fff3cf" emissive="#ffc861" emissiveIntensity={night ? 1.8 : 0.6} userData={{ noBrick: true }} /></Inst>
      <Inst items={bases} shadow={false}><boxGeometry args={[1.7, 1.2, 1.7]} /><meshStandardMaterial color={IVORY} roughness={0.45} /></Inst>
      <Inst items={grilles} shadow={false}><boxGeometry args={[1.5, 0.3, 1.5]} /><meshStandardMaterial color={GOLD} roughness={0.35} userData={{ noBrick: true }} /></Inst>
    </>
  )
}

// ---------- prototipe gerbang dari balok sungguhan (Blender) ----------
/** gerbang yang memakai prototipe balok: gerbang 38 (Bilal) di dinding selatan, menghadap halaman */
export const BRICK_GATE: Pt = [85, MQ.zWing]
const GATE_URL = '/assets/buildings/nabawi_gate.glb'
function GateModel({ night }: { night: boolean }) {
  const gltf = useGLTF(GATE_URL)
  const scene = useMemo(() => {
    const s = gltf.scene.clone(true)
    s.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      // balok di model ini geometri sungguhan, jadi pola balok dari shader tidak dipakai
      const mat = (m.material as THREE.MeshStandardMaterial).clone(); mat.userData.noBrick = true
      if (mat.name === 'lamp') { mat.emissive.set('#ffd98a'); mat.emissiveIntensity = night ? 1.8 : 0.5 }
      m.material = mat; m.castShadow = true; m.receiveShadow = true
    })
    return s
  }, [gltf.scene, night])
  return <primitive object={scene} position={[BRICK_GATE[0], 0, BRICK_GATE[1]]} />
}
/**
 * Prototipe satu gerbang yang tersusun dari balok sungguhan (tools/blender/build_nabawi_gate.py): tiap balok berpinggul, stud di sisi atas.
 * Bila berkas gagal dimuat, gerbang lama (dinding berpola balok) tetap tampil. Tabrakan pilar dipasang oleh `BrickGateColliders`.
 */
export function BrickGate({ night }: { night: boolean }) {
  return <Quiet><Suspense fallback={null}><GateModel night={night} /></Suspense></Quiet>
}
/** tabrakan dua pilar prototipe gerbang; dipasang di dalam RigidBody bangunan */
export function BrickGateColliders() {
  return <>{[-5.6, 5.6].map((dx) => <CuboidCollider key={dx} args={[1.6, 6, 1.2]} position={[BRICK_GATE[0] + dx, 6, BRICK_GATE[1]]} />)}</>
}
useGLTF.preload(GATE_URL); useGLTF.preload(COLUMN_URL); useGLTF.preload(ARCH_URL)
