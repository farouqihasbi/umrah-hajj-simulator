'use client'
import { useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CuboidCollider, RigidBody, TrimeshCollider } from '@react-three/rapier'
import { GATES, HH, type Pt } from '../../config/haram'
import { ANNEX, ANNEXES, ANNEX_DECK, ANNEX_LIFT, MASAA_UP, MASAA_UP_CEIL, UP_BOX, annexEnd, annexMouth, annexRails, annexTop, annexZ, holeRails, navFloor, upHoles, type MasaaAnnex } from '../../config/masaaUpper'
import { MASAA, MASAA_ANGLE, MASAA_AT, MASAA_MID_X, toMasaa } from '../../config/world'
import { playerPos } from '../../input/input'
import { Plaque } from '../madinah/parts'
import { marbleTexture } from '../textures'
import { ESC_STEPS, EscSign, stepTexture } from './EscalatorBlocks'
import { capGeo, runBox } from './geo'
import { InstLod } from './InstLod'
import { HaramLift } from './Lift'
import { placed, upperCeiling, upperEdgeColumns, upperGreenLamps, upperGreenMarks, upperInnerWalls, upperPendants } from './masaaModules'

const WHITE = '#fbf9f3', CREAM = '#f1ede2', DARK = '#3a3d44', GOLD = '#c9a24a', STEEL = '#8d9299', MARBLE = '#e8e2d2'
const WIDTH = MASAA.x1 - MASAA.x0, TH = Math.PI / 6, T = 0.4
const RECT: Pt[] = [[UP_BOX.x0, UP_BOX.z0], [UP_BOX.x1, UP_BOX.z0], [UP_BOX.x1, UP_BOX.z1], [UP_BOX.x0, UP_BOX.z1]]
const inBox = (x: number, z: number, pad = 1) => x > UP_BOX.x0 - pad && x < UP_BOX.x1 + pad && z > UP_BOX.z0 - pad && z < UP_BOX.z1 + pad
/** jarak (m) dari bangunan naik sampai isi lantai satu ikut digambar, supaya pintunya tidak tampak kosong dari pelataran timur */
const NEAR = 45

/** anak-anaknya hanya digambar selama `when(x, y, z)` posisi pemain terpenuhi */
export function ShowIf({ when, children }: { when: (x: number, y: number, z: number) => boolean; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => { if (ref.current) ref.current.visible = when(playerPos.x, playerPos.y, playerPos.z) })
  return <group ref={ref}>{children}</group>
}
/** isi lantai satu digambar bila pemain di atasnya, sedang naik di dalam Mas'a, atau berada di dalam atau di dekat sebuah bangunan naik */
export function upperShown(wx: number, y: number, wz: number): boolean {
  const [x, z] = toMasaa(wx, wz)
  if (y > 4 && inBox(x, z)) return true
  return x > ANNEX.x0 - 0.5 && x < ANNEX.x1 + NEAR && ANNEXES.some((k) => { const [a, b] = annexZ(k); return z > a - NEAR && z < b + NEAR })
}
/** lift sebuah bangunan naik hanya digambar bila pemain di dekat bangunannya */
const liftShown = (k: MasaaAnnex) => (wx: number, _y: number, wz: number) => { const [x, z] = toMasaa(wx, wz), [a, b] = annexZ(k); return x > ANNEX.x0 - 25 && x < ANNEX.x1 + NEAR && z > a - NEAR && z < b + NEAR }
/** plafon, lampu hijau dan papan nama bukit lantai dasar disembunyikan selama pemain di lantai satu, supaya bukit terlihat lewat bukaan bundar */
export const groundCeilShown = (wx: number, y: number, wz: number) => !(navFloor(y) === 2 && inBox(...toMasaa(wx, wz)))

function build() {
  const holes = upHoles()
  const shape = new THREE.Shape(RECT.map(([x, z]) => new THREE.Vector2(x, -z)))
  for (const h of holes) shape.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))))
  const slabGeo = new THREE.ExtrudeGeometry(shape, { depth: MASAA_UP.slab, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2).translate(0, MASAA_UP.y - MASAA_UP.slab, 0).toNonIndexed()
  const v = new Float32Array(slabGeo.attributes.position.array), idx = new Uint32Array(v.length / 3).map((_, i) => i)
  // pagar kaca bundar dengan pegangan emas di sekeliling tiap bukaan
  const glass: THREE.BufferGeometry[] = [], rail: THREE.BufferGeometry[] = []
  for (const h of [MASAA_UP.safa, MASAA_UP.marwah]) {
    glass.push(new THREE.CylinderGeometry(h.r + 0.15, h.r + 0.15, MASAA_UP.rail, 48, 1, true).translate(MASAA_MID_X, MASAA_UP.y + MASAA_UP.rail / 2, h.z))
    rail.push(new THREE.TorusGeometry(h.r + 0.15, 0.06, 6, 48).rotateX(Math.PI / 2).translate(MASAA_MID_X, MASAA_UP.y + MASAA_UP.rail, h.z))
  }
  const greenLen = MASAA.greenZ0 - MASAA.greenZ1
  return {
    slab: [v, idx] as [Float32Array, Uint32Array], slabGeo, top: capGeo(RECT, holes, MASAA_UP.y + 0.012),
    glass: mergeGeometries(glass)!, rail: mergeGeometries(rail)!, rails: holeRails().map(runBox), cols: upperEdgeColumns(),
    gateZ: GATES.filter((q) => q.on === 'masaa').map((q) => toMasaa(...q.pos)[1]),
    tiang: placed(upperEdgeColumns()), ceil: placed(upperCeiling()), walls: placed(upperInnerWalls()), lamps: placed(upperGreenLamps()), marks: placed(upperGreenMarks()), pend: placed(upperPendants()),
    greenLen, greenMid: (MASAA.greenZ0 + MASAA.greenZ1) / 2,
  }
}

/** bidang miring sebuah bangunan naik dalam kerangkanya sendiri: +z = arah naik, lajur naik di x negatif */
function deckGeo() {
  const len = Math.hypot(ANNEX.run, MASAA_UP.y), edge = ANNEX.lane / 2 + 0.04
  const noUv = (g: THREE.BufferGeometry) => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g }
  const sides = [-ANNEX.half, ANNEX.half].flatMap((x) => [-1, 1].map((s) => x + s * edge))
  const steps = (x: number) => new THREE.PlaneGeometry(ANNEX.lane - 0.3, len).rotateX(-Math.PI / 2).translate(x, 0.01, len / 2)
  return {
    len,
    deck: mergeGeometries([new THREE.BoxGeometry(ANNEX_DECK, T, len).translate(0, -T / 2 - 0.02, len / 2), ...sides.map((x) => new THREE.BoxGeometry(0.12, 0.08, len).translate(x, 0.99, len / 2))].map(noUv))!,
    glass: mergeGeometries(sides.map((x) => noUv(new THREE.BoxGeometry(0.08, 0.95, len).translate(x, 0.475, len / 2))))!,
    up: steps(-ANNEX.half), down: steps(ANNEX.half),
  }
}

/**
 * Satu bangunan naik di luar dinding timur Mas'a: ruang depan di lantai dasar, bidang miring 30° (eskalator sepasang lajur, atau tangga),
 * bordes di puncak, dan pintu ke lantai satu Mas'a. Liftnya digambar `MasaaUpper`. Letaknya dari titik gerbang di sumber; bentuk dan ukurannya perkiraan.
 */
function Annex({ k, up, down }: { k: MasaaAnnex; up: THREE.Texture; down: THREE.Texture }) {
  const m = useMemo(deckGeo, [])
  const [za, zb] = annexZ(k), zm = (za + zb) / 2, len = zb - za, top = annexTop(k), end = annexEnd(k), mouth = annexMouth(k), d = k.dir
  const w = ANNEX.x1 - ANNEX.x0, xm = (ANNEX.x0 + ANNEX.x1) / 2, h = ANNEX.h, t = ANNEX.wallT, landMid = (top + end) / 2
  const stairs = k.kind === 'tangga', rails = annexRails(), y = MASAA_UP.y
  const mat = <meshStandardMaterial color={CREAM} roughness={0.5} />
  return (
    <>
      {/* dinding timur, dinding ujung, dua pilar muka masuk */}
      <CuboidCollider args={[t / 2, h / 2, len / 2]} position={[ANNEX.x1 - t / 2, h / 2, zm]} />
      <CuboidCollider args={[w / 2, h / 2, t / 2]} position={[xm, h / 2, end - d * t / 2]} />
      {[ANNEX.x0 + 0.6, ANNEX.x1 - 0.6].map((x) => <CuboidCollider key={x} args={[0.6, h / 2, t / 2]} position={[x, h / 2, mouth + d * t / 2]} />)}
      {/* bordes puncak (menyambung ke pelat lantai satu lewat ambang pintu) dan pagarnya di kiri-kanan bidang miring */}
      <CuboidCollider args={[(w + 0.6) / 2, MASAA_UP.slab / 2, ANNEX.land / 2]} position={[xm - 0.3, y - MASAA_UP.slab / 2, landMid]} />
      {rails.map(([p, q]) => <CuboidCollider key={p} args={[(q - p) / 2, 0.6, 0.1]} position={[(p + q) / 2, y + 0.6, top]} />)}
      <mesh position={[ANNEX.x1 - t / 2, h / 2, zm]}><boxGeometry args={[t, h, len]} />{mat}</mesh>
      <mesh position={[xm, h / 2, end - d * t / 2]}><boxGeometry args={[w, h, t]} />{mat}</mesh>
      {[ANNEX.x0 + 0.6, ANNEX.x1 - 0.6].map((x) => <mesh key={x} position={[x, h / 2, mouth + d * t / 2]}><boxGeometry args={[1.2, h, t]} />{mat}</mesh>)}
      <mesh position={[xm, (h + ANNEX.mouthH) / 2, mouth + d * t / 2]}><boxGeometry args={[w, h - ANNEX.mouthH, t]} />{mat}</mesh>
      <mesh position={[xm, ANNEX.mouthH + 0.2, mouth - d * 0.02]}><boxGeometry args={[w, 0.4, t + 0.1]} /><meshStandardMaterial color={GOLD} roughness={0.4} metalness={0.35} /></mesh>
      <mesh position={[xm, h + 0.15, zm]}><boxGeometry args={[w + 0.4, 0.3, len + 0.4]} /><meshStandardMaterial color="#d9d3c4" roughness={0.9} /></mesh>
      <mesh position={[xm - 0.3, y - MASAA_UP.slab / 2, landMid]}><boxGeometry args={[w + 0.6, MASAA_UP.slab, ANNEX.land]} /><meshStandardMaterial color={MARBLE} roughness={0.35} /></mesh>
      {rails.map(([p, q]) => (
        <group key={p} position={[(p + q) / 2, y + 0.5, top]}>
          <mesh><boxGeometry args={[q - p, 1, 0.2]} /><meshStandardMaterial color={WHITE} roughness={0.45} /></mesh>
          <mesh position={[0, 0.55, 0]}><boxGeometry args={[q - p, 0.1, 0.24]} /><meshStandardMaterial color={GOLD} roughness={0.35} metalness={0.4} /></mesh>
        </group>
      ))}
      {/* kusen emas pintu ke lantai satu, dan papan nama di atasnya dari sisi bordes */}
      {[-1, 1].map((s) => <mesh key={s} position={[ANNEX.x0, y + ANNEX.doorH / 2, k.door + s * (ANNEX.door + 0.1)]}><boxGeometry args={[1.1, ANNEX.doorH, 0.2]} /><meshStandardMaterial color={GOLD} roughness={0.4} metalness={0.35} /></mesh>)}
      <mesh position={[ANNEX.x0, y + ANNEX.doorH + 0.1, k.door]}><boxGeometry args={[1.1, 0.2, 2 * ANNEX.door + 0.4]} /><meshStandardMaterial color={GOLD} roughness={0.4} metalness={0.35} /></mesh>
      <Plaque lines={["MAS'A · LANTAI SATU", 'المسعى · الدور الأول']} position={[ANNEX.x0 + 0.58, y + ANNEX.doorH + 1.1, k.door]} ry={Math.PI / 2} width={4.2} />
      <Plaque lines={[k.name, k.ar]} position={[xm, ANNEX.mouthH + 1.9, mouth - d * 0.08]} ry={d > 0 ? Math.PI : 0} width={7} />
      <Plaque lines={stairs ? ['TANGGA KE LANTAI DASAR', 'درج إلى الدور الأرضي'] : ['ESKALATOR KE LANTAI DASAR', 'سلم كهربائي إلى الدور الأرضي']} position={[MASAA.x1 - 0.62, y + ANNEX.doorH + 1.1, k.door]} ry={-Math.PI / 2} width={4.2} />
      {/* penunjuk ke lift: lajur di sisi timur bidang miring */}
      <EscSign t={{ ar: 'المصعد', en: 'ELEVATOR', id: 'LIFT', arrow: 'lurus' }} position={[ANNEX_LIFT.x, 4.2, k.foot + d * 2.2]} ry={d > 0 ? Math.PI : 0} width={1.7} />
      <group position={[ANNEX.mid, 0, k.foot]} rotation={[0, d > 0 ? 0 : Math.PI, 0]}>
        {/* bidang miring yang bisa dipijak: muka atasnya tepat dari kaki (0) sampai bordes (lantai satu) */}
        <CuboidCollider args={[ANNEX_DECK / 2, T / 2, m.len / 2]} position={[0, y / 2 - (T / 2) * Math.cos(TH), ANNEX.run / 2 + (T / 2) * Math.sin(TH)]} rotation={[-TH, 0, 0]} />
        <group rotation={[-TH, 0, 0]}>
          <mesh geometry={m.deck}><meshStandardMaterial color={stairs ? MARBLE : DARK} roughness={0.6} /></mesh>
          <mesh geometry={m.glass}><meshStandardMaterial color="#9cc4e0" transparent opacity={0.4} depthWrite={false} /></mesh>
          <mesh geometry={m.up}><meshStandardMaterial map={up} color={stairs ? '#efe9da' : '#ffffff'} roughness={0.5} /></mesh>
          <mesh geometry={m.down}><meshStandardMaterial map={down} color={stairs ? '#efe9da' : '#ffffff'} roughness={0.5} /></mesh>
        </group>
        {!stairs && <mesh position={[0, 0.015, -0.7]}><boxGeometry args={[ANNEX_DECK, 0.03, 1.4]} /><meshStandardMaterial color={STEEL} roughness={0.4} metalness={0.5} /></mesh>}
        {!stairs && <mesh position={[0, y + 0.015, ANNEX.run + 0.7]}><boxGeometry args={[ANNEX_DECK, 0.03, 1.4]} /><meshStandardMaterial color={STEEL} roughness={0.4} metalness={0.5} /></mesh>}
        {/* penunjuk arah tiga bahasa: naik di lantai dasar, turun di bordes */}
        <EscSign t={{ ar: 'صعود', en: 'UP', id: 'NAIK', arrow: 'lurus' }} position={[stairs ? 0 : -ANNEX.half, 4.2, 2.2]} ry={Math.PI} width={1.7} />
        <EscSign t={{ ar: 'نزول', en: 'DOWN', id: 'TURUN', arrow: 'lurus' }} position={[stairs ? 0 : ANNEX.half, y + 3.4, ANNEX.run - 1.2]} ry={0} width={1.7} />
      </group>
    </>
  )
}

/**
 * Lantai satu Mas'a (config/masaaUpper.ts): pelat yang bisa dipijak di atas lintasan lantai dasar, dengan bukaan bundar berpagar di atas
 * bukit Safa dan Marwah; tiang, dinding, plafon dan lampu hijaunya memakai modul lantai dasar yang dipendekkan ke tinggi ruang 8,5 m.
 * Dicapai lewat eskalator Gerbang 16 Al-Arqam dan tangga Marwah di luar dinding timur, atau lewat lift di dalam
 * kedua bangunan itu. Belum ada jamaah lain dan jalur khusus kursi roda di sini.
 */
export function MasaaUpper() {
  const g = useMemo(build, [])
  const tile = useMemo(() => { const t = marbleTexture(); t.repeat.set(1 / 2, 1 / 2); return t }, [])
  const tex = useMemo(() => ({ up: stepTexture(), down: stepTexture(), still: stepTexture() }), [])
  useFrame((_, dt) => { const s = (dt * ESC_STEPS) / ANNEX.seconds; tex.up.offset.y += s; tex.down.offset.y -= s })
  const y = MASAA_UP.y, laneX = WIDTH / 4 + 1, signY = y + 6.6
  return (
    <>
      <group position={[MASAA_AT[0], 0, MASAA_AT[1]]} rotation={[0, MASAA_ANGLE, 0]}>
        <RigidBody type="fixed" colliders={false}>
          <TrimeshCollider args={g.slab} />
          {g.rails.map((b, i) => <CuboidCollider key={`r${i}`} args={[b.half, MASAA_UP.rail / 2 + 0.2, 0.1]} position={[b.x, y + MASAA_UP.rail / 2 + 0.2, b.z]} rotation={[0, b.ry, 0]} />)}
          {g.cols.map(({ p }, i) => <CuboidCollider key={`c${i}`} args={[0.6, 2, 0.6]} position={[p[0], y + 2, p[2]]} />)}
          {/* di ketinggian lantai satu bukaan gerbang timur tertutup batu portal, jadi diberi tabrakan supaya pemain tidak jatuh keluar */}
          {g.gateZ.map((z) => <CuboidCollider key={`g${z}`} args={[0.5, (HH.masaa - y + 1) / 2, 5]} position={[UP_BOX.x1, (HH.masaa + y - 1) / 2, z]} />)}
          {ANNEXES.map((k) => <Annex key={k.id} k={k} up={k.kind === 'tangga' ? tex.still : tex.up} down={k.kind === 'tangga' ? tex.still : tex.down} />)}
        </RigidBody>
        <ShowIf when={upperShown}>
          <mesh geometry={g.slabGeo}><meshStandardMaterial color={WHITE} roughness={0.6} /></mesh>
          <mesh geometry={g.top}><meshStandardMaterial map={tile} roughness={0.35} /></mesh>
          <mesh geometry={g.glass}><meshStandardMaterial color="#9cc4e0" transparent opacity={0.35} depthWrite={false} side={THREE.DoubleSide} /></mesh>
          <mesh geometry={g.rail}><meshStandardMaterial color={GOLD} roughness={0.35} metalness={0.4} /></mesh>
          {/* dua garis pemisah arah dan pantulan hijau area lari kecil */}
          {[-1.6, 1.6].map((x) => <mesh key={x} position={[MASAA_MID_X + x, y + 0.02, (MASAA.safaZ + MASAA.marwahZ) / 2]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.25, MASAA.safaZ - MASAA.marwahZ - 36]} /><meshBasicMaterial color="#9aa39c" /></mesh>)}
          <mesh position={[MASAA_MID_X, y + 0.03, g.greenMid]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[WIDTH, g.greenLen]} /><meshBasicMaterial color="#22c060" transparent opacity={0.18} depthWrite={false} /></mesh>
          {/* bidang penutup di atas plafon berpanel, supaya tidak tembus ke atap */}
          <mesh position={[MASAA_MID_X, MASAA_UP_CEIL + 0.4, (UP_BOX.z0 + UP_BOX.z1) / 2]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[WIDTH + 1, UP_BOX.z1 - UP_BOX.z0]} /><meshStandardMaterial color={CREAM} roughness={0.8} /></mesh>
          <Plaque lines={['SAFA', 'الصفا']} position={[MASAA_MID_X, y + 5, UP_BOX.z1 - 0.75]} ry={Math.PI} width={7} />
          <Plaque lines={['MARWAH', 'المروة']} position={[MASAA_MID_X, y + 5, UP_BOX.z0 + 0.75]} width={7} />
          {[MASAA.safaZ - 24, -100, -200].map((z) => <EscSign key={z} t={{ ar: 'إلى المروة', en: 'To Marwah', id: 'Ke Marwah', arrow: 'lurus' }} position={[MASAA_MID_X + laneX, signY, z]} ry={0} width={5.4} />)}
          {[MASAA.marwahZ + 24, -200, -100].map((z) => <EscSign key={z} t={{ ar: 'إلى الصفا', en: 'To Safa', id: 'Ke Safa', arrow: 'lurus' }} position={[MASAA_MID_X - laneX, signY, z - 0.1]} ry={Math.PI} width={5.4} />)}
        </ShowIf>
      </group>
      {ANNEXES.map((k) => <ShowIf key={k.id} when={liftShown(k)}><HaramLift id={k.id} landing /></ShowIf>)}
      <ShowIf when={upperShown}>
        <InstLod name="tiang_masaa" items={g.tiang} />
        <InstLod name="plafon" items={g.ceil} />
        <InstLod name="dinding" items={g.walls} />
        <InstLod name="lampu_hijau" items={g.lamps} />
        <InstLod name="lampu_masaa" items={g.pend} />
        <InstLod name="tanda_hijau" items={g.marks} />
      </ShowIf>
    </>
  )
}
