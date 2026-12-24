'use client'
import { useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { FAHD, fromFahd } from '../../config/haram'
import { ESC, ESC_BLOCKS, ESC_DOORS, escBlockAt, escFoot, escTop, type EscBlock } from '../../config/haramEscalators'
import { UPPER_H } from '../../config/haramStairs'
import { playerPos } from '../../input/input'
import { triTexture } from '../textures'

const STONE = '#f6f3ea', WHITE = '#fbf9f3', FLOOR = '#e4dfd2', DARK = '#3a3d44', GOLD = '#D4A646'
/** arah hadap kerangka lokal blok: +z lokal = arah `b` (naik ke puncak eskalator), +x lokal = arah `a` berkurang */
const YAW = Math.PI - FAHD.ang
const SLAB = 0.6, RAIL = 1.1, TH = Math.PI / 6
/** tinggi bukaan pintu masuk lantai dasar, tinggi leher di atas lantai atas, dan tebal bidang miring */
const PORTAL = 6.5, NECK_H = ESC.doorH + 0.6, T = 0.4
/** jumlah ulangan tekstur anak tangga sepanjang eskalator (satu anak tangga ±0,4 m) */
export const ESC_STEPS = 48
const STEPS = ESC_STEPS
/** jarak pemain ke blok (m) sampai isi blok masih digambar */
const FAR = 150

/** ukuran satu blok dalam kerangka lokalnya (titik asal di sudut muka dalam–depan; x = −side·d, z = b − b0) */
function dims(k: EscBlock) {
  const W = k.width, L = k.b1 - k.b0, zFoot = escFoot(k) - k.b0, zTop = escTop(k) - k.b0, zAxis = ESC.axis - k.b0, neck = (k.a0 - k.wall) * k.side
  return { W, L, zFoot, zTop, zAxis, neck, core: ESC.gallery + 0.1, n0: zAxis - ESC.door - 0.4, n1: zAxis + ESC.door + 0.4, open0: ESC.gallery + 0.15, open1: W - 0.5 }
}

/** bidang tegak dari (d0, z0) ke (d1, z1) setinggi y0..y1 yang menghadap ke titik (td, tz) */
function wall(k: EscBlock, d0: number, z0: number, d1: number, z1: number, y0: number, y1: number, td: number, tz: number): THREE.BufferGeometry {
  const x0 = -k.side * d0, x1 = -k.side * d1, tx = -k.side * td
  // normal segitiga (p0, p1, p2) dengan p2 di atas p1: (−dz, 0, dx)·(y1 − y0)
  const nx = -(z1 - z0), nz = x1 - x0, flip = nx * (tx - x0) + nz * (tz - z0) < 0
  const [ax, az, bx, bz] = flip ? [x1, z1, x0, z0] : [x0, z0, x1, z1]
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y1, az], 3))
  g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals()
  return g
}
/** bidang datar d0..d1 × z0..z1 pada tinggi y, menghadap atas atau bawah */
function flat(k: EscBlock, d0: number, d1: number, z0: number, z1: number, y: number, up: boolean): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(Math.abs(d1 - d0), Math.abs(z1 - z0)).rotateX(up ? -Math.PI / 2 : Math.PI / 2).translate(-k.side * (d0 + d1) / 2, y, (z0 + z1) / 2)
  g.deleteAttribute('uv')
  return g
}
/** balok d0..d1 × y0..y1 × z0..z1 */
function box(k: EscBlock, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(Math.abs(d1 - d0), y1 - y0, z1 - z0).translate(-k.side * (d0 + d1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  g.deleteAttribute('uv')
  return g
}
const merged = (parts: THREE.BufferGeometry[]) => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)))!

/** kulit luar: hanya terlihat dari luar (satu sisi), disembunyikan selama pemain berada di dalam blok supaya kamera tetap melihat ke dalam */
function shellGeo(k: EscBlock) {
  const { W, L, neck, n0, n1, open0, open1 } = dims(k), H = ESC.h, far = 1e4, yb = UPPER_H - SLAB, yt = UPPER_H + NECK_H
  return merged([
    // muka depan dengan bukaan pintu masuk
    wall(k, 0, 0, open0, 0, 0, H, 0, -far), wall(k, open1, 0, W, 0, 0, H, 0, -far), wall(k, open0, 0, open1, 0, PORTAL, H, 0, -far),
    wall(k, 0, L, W, L, 0, H, 0, far), wall(k, W, 0, W, L, 0, H, far, 0),
    // muka dalam (menghadap sayap), terpotong leher jembatan
    wall(k, 0, 0, 0, n0, 0, H, -far, 0), wall(k, 0, n1, 0, L, 0, H, -far, 0), wall(k, 0, n0, 0, n1, 0, yb, -far, 0), wall(k, 0, n0, 0, n1, yt, H, -far, 0),
    flat(k, 0, W, 0, L, H, true),
    // leher: dua sisi, bawah dan atap
    wall(k, -neck, n0, 0, n0, yb, yt, 0, -far), wall(k, -neck, n1, 0, n1, yb, yt, 0, far), flat(k, -neck, 0, n0, n1, yb, false), flat(k, -neck, 0, n0, n1, yt, true),
    // birai atap
    box(k, -0.25, W + 0.25, H, H + 0.5, -0.25, 0.1), box(k, -0.25, W + 0.25, H, H + 0.5, L - 0.1, L + 0.25), box(k, -0.25, 0.1, H, H + 0.5, 0.1, L - 0.1), box(k, W - 0.1, W + 0.25, H, H + 0.5, 0.1, L - 0.1),
    // ambang pintu masuk
    box(k, open0 - 0.3, open1 + 0.3, PORTAL, PORTAL + 0.45, -0.3, 0.05),
  ])
}

/** kulit dalam: bidang yang menghadap ke dalam, selalu digambar */
function innerGeo(k: EscBlock) {
  const { W, L, zTop, zAxis, neck, core, n0, n1, open0, open1 } = dims(k), H = ESC.h, e = 0.02, mid = W / 2, yt = UPPER_H + ESC.doorH
  return merged([
    wall(k, open1, e, W, e, 0, H, mid, L), wall(k, open0, e, open1, e, PORTAL, H, mid, L), wall(k, core, e, open0, e, 0, H, mid, L),
    wall(k, core, L - e, W, L - e, 0, H, mid, 0), wall(k, 0, L - e, core, L - e, UPPER_H, H, mid, 0), wall(k, W - e, 0, W - e, L, 0, H, 0, zAxis),
    // inti tertutup di sisi dalam: dinding setinggi bangunan sampai ujung galeri, lalu dinding di bawah galeri
    wall(k, core, 0, core, n0, 0, H, W, zAxis), wall(k, core, n0, core, zTop, 0, UPPER_H - SLAB, W, zAxis), wall(k, 0, n0, core, n0, UPPER_H, H, 0, L),
    // muka dalam di lantai atas, dengan pintu jembatan
    wall(k, e, n1 - 0.4, e, L, UPPER_H, H, W, zAxis), wall(k, e, n0 + 0.4, e, n1 - 0.4, yt, H, W, zAxis), wall(k, e, n0, e, n0 + 0.4, UPPER_H, H, W, zAxis),
    // leher jembatan: dua sisi dan plafon
    wall(k, -neck - 0.6, n0 + 0.4, 0, n0 + 0.4, UPPER_H, yt, 0, zAxis), wall(k, -neck - 0.6, n1 - 0.4, 0, n1 - 0.4, UPPER_H, yt, 0, zAxis), flat(k, -neck - 0.6, 0, n0, n1, yt, false),
    // plafon
    flat(k, 0, W, 0, L, H - 0.3, false),
  ])
}

/** lantai atas (bordes, galeri, jembatan) dan pagar galeri */
function floorGeo(k: EscBlock) {
  const { W, L, zTop, neck, core, n0, n1 } = dims(k)
  return merged([
    box(k, 0, W, UPPER_H - SLAB, UPPER_H, zTop, L), box(k, 0, core, UPPER_H - SLAB, UPPER_H, n0, zTop), box(k, -neck - 0.6, 0, UPPER_H - SLAB, UPPER_H, n0, n1),
    box(k, core - 0.08, core + 0.08, UPPER_H, UPPER_H + RAIL, n0, zTop),
  ])
}

/** badan eskalator: dek miring gelap dan dinding kaca tiap lajur, dalam kerangka kaki eskalator (z naik sepanjang bidang miring) */
function trussGeo(k: EscBlock) {
  const { W, core } = dims(k), len = Math.hypot(ESC.run, UPPER_H), d0 = core + 0.1, d1 = W - 0.3
  const deck = new THREE.BoxGeometry(d1 - d0, T, len).translate(-k.side * (d0 + d1) / 2, -T / 2 - 0.02, len / 2)
  const glass = ESC.lanes.flatMap((d) => [-1, 1].map((s) => new THREE.BoxGeometry(0.08, 0.95, len).translate(-k.side * (d + s * (ESC.lane / 2 + 0.04)), 0.475, len / 2)))
  const rails = ESC.lanes.flatMap((d) => [-1, 1].map((s) => new THREE.BoxGeometry(0.12, 0.08, len).translate(-k.side * (d + s * (ESC.lane / 2 + 0.04)), 0.99, len / 2)))
  for (const g of [deck, ...glass, ...rails]) g.deleteAttribute('uv')
  return { deck: merged([deck, ...rails]), glass: merged(glass), len }
}
/** bidang anak tangga lajur `lanes` (UV memanjang supaya tekstur anak tangga bisa digerakkan) */
function stepsGeo(k: EscBlock, lanes: readonly number[], len: number) {
  return mergeGeometries(lanes.map((d) => new THREE.PlaneGeometry(ESC.lane - 0.3, len).rotateX(-Math.PI / 2).translate(-k.side * d, 0.01, len / 2)))!
}

export function stepTexture() {
  const c = document.createElement('canvas'); c.width = 16; c.height = 32
  const g = c.getContext('2d')!
  g.fillStyle = '#5a5d64'; g.fillRect(0, 0, 16, 32); g.fillStyle = '#c9ccd1'; g.fillRect(0, 0, 16, 5)
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, STEPS); t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function EscSign({ t, position, ry, width }: { t: Parameters<typeof triTexture>[0]; position: [number, number, number]; ry: number; width: number }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const tex = useMemo(() => triTexture(t), [t.ar, t.en, t.id, t.arrow])
  return <mesh position={position} rotation={[0, ry, 0]}><planeGeometry args={[width, (width * 200) / 768]} /><meshBasicMaterial map={tex} /></mesh>
}

/** anak-anaknya hanya digambar selama pemain berada dalam jarak FAR dari titik `at` */
function InRange({ at, children }: { at: [number, number]; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => { if (ref.current) ref.current.visible = Math.hypot(playerPos.x - at[0], playerPos.z - at[1]) < FAR })
  return <group ref={ref}>{children}</group>
}

function Block({ k, up, down }: { k: EscBlock; up: THREE.Texture; down: THREE.Texture }) {
  const d = dims(k), origin = fromFahd(k.a0, k.b0), outer = useRef<THREE.Group>(null), inside = useRef<THREE.Group>(null)
  const mid = useMemo(() => fromFahd(k.a0 + (k.side * k.width) / 2, (k.b0 + k.b1) / 2), [k])
  const g = useMemo(() => {
    const truss = trussGeo(k)
    return { shell: shellGeo(k), inner: innerGeo(k), floor: floorGeo(k), ...truss, up: stepsGeo(k, ESC.lanes.slice(0, ESC.up), truss.len), down: stepsGeo(k, ESC.lanes.slice(ESC.up), truss.len) }
  }, [k])
  useFrame(() => {
    if (outer.current) outer.current.visible = escBlockAt(playerPos.x, playerPos.z, 0.6) !== k
    // isi blok (kulit dalam, lantai atas, eskalator, papan) tidak digambar dari jauh
    if (inside.current) inside.current.visible = Math.hypot(playerPos.x - mid[0], playerPos.z - mid[1]) < FAR
  })
  const x = (dd: number) => -k.side * dd
  /** penghalang kotak d0..d1 × y0..y1 × z0..z1 */
  const solid = (key: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) =>
    <CuboidCollider key={key} args={[Math.abs(d1 - d0) / 2, (y1 - y0) / 2, (z1 - z0) / 2]} position={[x((d0 + d1) / 2), (y0 + y1) / 2, (z0 + z1) / 2]} />
  const top = UPPER_H + 3, ys = UPPER_H - SLAB, slopeW = d.W - 0.3 - (d.core + 0.1)
  return (
    <RigidBody type="fixed" colliders={false} position={[origin[0], 0, origin[1]]} rotation={[0, YAW, 0]}>
      {/* dinding luar: muka depan (dua kaki pintu masuk), belakang, sisi luar, sisi dalam dengan pintu jembatan di lantai atas */}
      {solid('f0', 0, d.open0, 0, top, -0.15, 0.15)}{solid('f1', d.open1, d.W, 0, top, -0.15, 0.15)}
      {solid('bk', 0, d.W, 0, top, d.L - 0.15, d.L + 0.15)}{solid('os', d.W - 0.15, d.W + 0.15, 0, top, 0, d.L)}
      {solid('i0', -0.15, 0.15, 0, top, 0, d.zAxis - ESC.door)}{solid('i1', -0.15, 0.15, 0, top, d.zAxis + ESC.door, d.L)}{solid('i2', -0.15, 0.15, 0, ys, d.zAxis - ESC.door, d.zAxis + ESC.door)}
      {/* inti tertutup, pagar galeri dan ujung galeri */}
      {solid('core', d.core - 0.1, d.core + 0.1, 0, UPPER_H + RAIL, 0, d.zTop)}{solid('ge', 0, d.core, UPPER_H, top, d.n0 - 0.2, d.n0)}
      {/* pelat lantai atas: bordes, galeri dan jembatan; dinding sisi jembatan */}
      {solid('s0', 0, d.W, ys, UPPER_H, d.zTop, d.L)}{solid('s1', 0, d.core, ys, UPPER_H, d.n0, d.zTop)}{solid('s2', -d.neck - 0.6, 0, ys, UPPER_H, d.n0, d.n1)}
      {solid('n0', -d.neck, 0, UPPER_H, top, d.n0, d.n0 + 0.4)}{solid('n1', -d.neck, 0, UPPER_H, top, d.n1 - 0.4, d.n1)}
      {/* bidang miring eskalator: permukaan atasnya tepat dari kaki (0) ke puncak (lantai atas) */}
      <group position={[0, 0, d.zFoot]}>
        <CuboidCollider args={[slopeW / 2, T / 2, g.len / 2]} position={[x(d.core + 0.1 + slopeW / 2), UPPER_H / 2 - (T / 2) * Math.cos(TH), ESC.run / 2 + (T / 2) * Math.sin(TH)]} rotation={[-TH, 0, 0]} />
        <group ref={inside} rotation={[-TH, 0, 0]}>
          <mesh geometry={g.deck} castShadow><meshStandardMaterial color={DARK} roughness={0.6} /></mesh>
          <mesh geometry={g.glass}><meshStandardMaterial color="#9cc4e0" transparent opacity={0.4} depthWrite={false} /></mesh>
          <mesh geometry={g.up}><meshStandardMaterial map={up} roughness={0.5} /></mesh>
          <mesh geometry={g.down}><meshStandardMaterial map={down} roughness={0.5} /></mesh>
        </group>
      </group>
      <group ref={outer}>
        <mesh geometry={g.shell} castShadow receiveShadow><meshStandardMaterial color={STONE} roughness={0.45} /></mesh>
        {/* papan nama di atas pintu masuk, menghadap pelataran */}
        <EscSign t={{ ar: 'سلالم كهربائية', en: 'ESCALATORS', id: 'ESKALATOR' }} position={[x((d.open0 + d.open1) / 2), PORTAL + 1.6, -0.12]} ry={Math.PI} width={6.9} />
      </group>
      <InRange at={mid}>
      <mesh geometry={g.inner}><meshStandardMaterial color={WHITE} roughness={0.55} /></mesh>
      <mesh geometry={g.floor} receiveShadow><meshStandardMaterial color={FLOOR} roughness={0.4} /></mesh>
      <mesh position={[x(d.core), UPPER_H + RAIL + 0.04, (d.n0 + d.zTop) / 2]}><boxGeometry args={[0.2, 0.08, d.zTop - d.n0]} /><meshStandardMaterial color={GOLD} roughness={0.35} metalness={0.4} /></mesh>
      {/* penunjuk arah tiga bahasa: naik di lantai dasar, turun di bordes, dan arah ke ruang salat di ujung galeri */}
      <EscSign t={{ ar: 'صعود', en: 'UP', id: 'NAIK', arrow: 'lurus' }} position={[x((ESC.lanes[0] + ESC.lanes[1]) / 2), 4.4, d.zFoot + 2.2]} ry={Math.PI} width={3.4} />
      <EscSign t={{ ar: 'نزول', en: 'DOWN', id: 'TURUN', arrow: 'lurus' }} position={[x((ESC.lanes[2] + ESC.lanes[3]) / 2), UPPER_H + 3.4, d.zTop - 1.2]} ry={0} width={3.4} />
      <EscSign t={{ ar: 'مصلى الدور الأول', en: 'FIRST FLOOR PRAYER HALL', id: 'RUANG SALAT LANTAI ATAS', arrow: k.side > 0 ? 'kanan' : 'kiri' }} position={[x(ESC.gallery / 2), UPPER_H + 3.4, d.n0 + 0.06]} ry={0} width={3.6} />
      </InRange>
    </RigidBody>
  )
}

/**
 * Dua bangunan eskalator Perluasan Raja Fahd (config/haramEscalators.ts): berdiri di luar kedua dinding ujung sayap, masuk dari pelataran,
 * empat lajur eskalator naik ke lantai atas, lalu galeri dan jembatan ke ruang salat lantai atas di sumbu tiga kubah.
 * Tapak dan tinggi dari peta; susunan di dalamnya perkiraan.
 */
export function HaramEscalatorBlocks() {
  const tex = useMemo(() => ({ up: stepTexture(), down: stepTexture() }), [])
  // anak tangga bergerak secepat pemain terbawa: seluruh panjang eskalator dalam ESC.seconds
  useFrame((_, dt) => { const v = (dt * STEPS) / ESC.seconds; tex.up.offset.y += v; tex.down.offset.y -= v })
  return (
    <>
      {ESC_BLOCKS.map((k) => <Block key={k.id} k={k} up={tex.up} down={tex.down} />)}
      {/* papan di dalam ruang salat lantai atas, di atas tiap pintu jembatan */}
      {ESC_BLOCKS.map((k, i) => {
        const p = ESC_DOORS[i], inward = fromFahd(k.wall - k.side * 0.7, ESC.axis)
        return <EscSign key={k.id} t={{ ar: 'سلالم كهربائية · خروج', en: 'ESCALATORS · EXIT', id: 'ESKALATOR · KELUAR' }} position={[inward[0], UPPER_H + ESC.doorH + 0.9, inward[1]]} ry={Math.atan2(inward[0] - p[0], inward[1] - p[1])} width={4.2} />
      })}
    </>
  )
}
