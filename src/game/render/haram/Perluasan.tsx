'use client'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody, TrimeshCollider } from '@react-three/rapier'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { GATES, HH, KA_EXT, distPoly, type Pt } from '../../config/haram'
import { gateFrame } from '../../config/haramGates'
import { SLAB_T } from '../../config/haramStairs'
import { BRIDGE, KA_BRIDGES, KA_GATE, KA_TOP, diLuarUtara, domeRect, inKa, kaHoles } from '../../config/perluasan'
import { COURTS, COURT, KA_DOME, KA_Y, courtRect, kaRy, kutub } from '../../config/perluasanDasar'
import {
  JAMBS, KA_WALLS, bridgeWalls, courtWalls, domeWalls, extCrest, kaRails, naveCoffers, naveLamps, raArches, raCoffers, raColumns, raDome, raDoors,
  raGlass, raLamps, raMedal, raWalls, upper, upperLamps,
  lewatGerbang,
} from '../../data/perluasan'
import { playerPos } from '../../input/input'
import { FLOOR } from '../stoneStyle'
import { ShowWhen } from './Decor'
import { atapAbdullah, type AtapAbdullahModName } from './atapAbdullah'
import { KA_TONJOL } from './fasadAbdullah'
import { capGeo, closedRuns, runBox, runsGeo } from './geo'
import { RailWall } from './Inclines'
import { ATAP_ABDULLAH_URL, InstLod, usePerluasanLight } from './InstLod'
import { HaramLift } from './Lift'
import { PerluasanIsi, PerluasanIsiSolids } from './PerluasanIsi'

const STONE = '#f6f3ea', KREM = '#efe6d2', BRONZE = '#8a6a2a', ARCH = 4.5
/** jarak dari gedung saat isinya mulai dimuat, dan saat dilepas lagi */
const NEAR = { on: 70, off: 95 } as const
/** pelat berlubang: gambar sisi atas, dan benda padatnya */
function slab(outer: Pt[], holes: Pt[][], y: number): [Float32Array, Uint32Array] {
  const path = (p: Pt[]) => p.map(([x, z]) => new THREE.Vector2(x, -z)), shape = new THREE.Shape(path(outer))
  for (const h of holes) shape.holes.push(new THREE.Path(path(h)))
  const v = new Float32Array(new THREE.ExtrudeGeometry(shape, { depth: SLAB_T, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y - SLAB_T, 0).toNonIndexed().attributes.position.array)
  return [v, new Uint32Array(v.length / 3).map((_, i) => i)]
}
/** bukaan di atas plafon lantai atas: dua belas halaman dan persegi kubah */
const skyHoles = (): Pt[][] => [domeRect(), ...COURTS.map((c) => courtRect(c))]

/** bagian yang selalu ada: dinding luar berpintu, dua tingkat atap, lantai, plafon, dan semua tabrakannya */
function Shell() {
  const g = useMemo(() => {
    const { runs, gaps } = KA_WALLS, holes = kaHoles(), sky = skyHoles()
    // dinding di bawah dan di atas tiap bukaan
    const fill = gaps.flatMap(({ o, run }) => ([[0, o.y0], [o.y1, HH.ka]] as const).filter(([a, b]) => b - a > 0.1).map(([a, b]) => ({ run, a, b })))
    // dinding belakang halaman dan persegi kubah, sedikit di luar modulnya; ikut menaungi halaman
    const shaft = mergeGeometries([...COURTS.map((c) => runsGeo(closedRuns(courtRect(c, COURT.u + 0.3, COURT.v + 0.3)), KA_Y.ceil2, KA_Y.top, 5)), runsGeo(closedRuns(domeRect(KA_DOME.half + 0.3)), KA_Y.ceil2, KA_Y.top, 5)])!
    return {
      runs, fill, holes, wall: mergeGeometries([runsGeo(runs, 0, HH.ka, ARCH, 3), runsGeo(closedRuns(KA_TOP), KA_Y.step, KA_Y.top, ARCH), ...fill.map((f) => runsGeo([f.run], f.a, f.b, ARCH))])!, shaft,
      roof: mergeGeometries([capGeo(KA_EXT, sky, KA_Y.step), capGeo(KA_TOP, sky, KA_Y.top)])!,
      ground: capGeo(KA_EXT, [], 0.012), top: capGeo(KA_EXT, holes, KA_Y.upper + 0.01), slab: slab(KA_EXT, holes, KA_Y.upper),
      ceil: mergeGeometries([capGeo(KA_EXT, holes, KA_Y.ceil, false), capGeo(KA_EXT, sky, KA_Y.ceil2, false)])!,
      edge: runsGeo(holes.flatMap(closedRuns), KA_Y.ceil, KA_Y.upper, 5),
      crest: extCrest(), cols: raColumns(), rails: kaRails(),
    }
  }, [])
  const H = HH.ka / 2
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <TrimeshCollider args={g.slab} />
        {g.runs.map((r, i) => { const b = runBox(r); return <CuboidCollider key={i} args={[b.half, H, 0.4]} position={[b.x, H, b.z]} rotation={[0, b.ry, 0]} /> })}
        {/* bidang batu fasadnya menonjol dari garis dinding, jadi tabrakannya ikut sampai di sana */}
        {g.runs.map((r, i) => { const b = runBox(r), k = KA_TONJOL / 2, s = inKa(b.x + Math.sin(b.ry) * 0.5, b.z + Math.cos(b.ry) * 0.5) ? -k : k; return <CuboidCollider key={`t${i}`} args={[b.half, 3, k]} position={[b.x + Math.sin(b.ry) * s, 3, b.z + Math.cos(b.ry) * s]} rotation={[0, b.ry, 0]} /> })}
        {g.fill.map((f, i) => { const b = runBox(f.run); return <CuboidCollider key={`f${i}`} args={[b.half, (f.b - f.a) / 2, 0.4]} position={[b.x, (f.a + f.b) / 2, b.z]} rotation={[0, b.ry, 0]} /> })}
        {JAMBS.flatMap((list, l) => list.map(([x, z], i) => <CuboidCollider key={`j${l}${i}`} args={[0.75, 4.6, 0.85]} position={[x, l * KA_Y.upper + 4.6, z]} />))}
        {[0, KA_Y.upper].flatMap((y) => g.cols.map((m, i) => <CuboidCollider key={`${y}${i}`} args={[0.88, 4.6, 0.88]} position={[m.p[0], y + 4.6, m.p[2]]} rotation={[0, m.ry ?? 0, 0]} />))}
        {g.rails.map((r, i) => <RailWall key={`r${i}`} r={r} y={KA_Y.upper} />)}
      </RigidBody>
      <mesh geometry={g.wall}><meshStandardMaterial color={STONE} roughness={0.45} side={THREE.DoubleSide} userData={{ sorot: 0.42 }} /></mesh>
      <mesh geometry={g.shaft} castShadow><meshStandardMaterial color={KREM} roughness={0.6} side={THREE.DoubleSide} userData={{ noBrick: true }} /></mesh>
      <mesh geometry={g.roof} receiveShadow><meshStandardMaterial {...FLOOR} userData={{ lantai: 'saf', sorot: 0.26 }} /></mesh>
      <mesh geometry={g.ground} receiveShadow><meshStandardMaterial {...FLOOR} userData={{ lantai: 'saf', sorot: 0.34 }} /></mesh>
      <mesh geometry={g.top} receiveShadow><meshStandardMaterial {...FLOOR} userData={{ lantai: 'saf', sorot: 0.34 }} /></mesh>
      {/* menghadap ke bawah: dari arah matahari terlihat sisi belakangnya, jadi plafon inilah yang menaungi ruang di bawahnya */}
      <mesh geometry={g.ceil} castShadow><meshStandardMaterial color={KREM} roughness={0.8} emissive={KREM} emissiveIntensity={0.12} userData={{ noBrick: true }} /></mesh>
      <mesh geometry={g.edge} receiveShadow><meshStandardMaterial color={KREM} roughness={0.5} side={THREE.DoubleSide} userData={{ noBrick: true }} /></mesh>
      <InstLod name="mercon" items={g.crest} />
    </>
  )
}

/** tiga jembatan dari lantai atas perluasan ke lantai atas bangunan lama: lantai, dua dinding, atap */
function Bridges() {
  return (
    <RigidBody type="fixed" colliders={false}>
      {KA_BRIDGES.map((b) => {
        const mid = kutub((b.r0 + b.r1) / 2, b.a), L = (b.r1 - b.r0) / 2, ry = kaRy(b.a), W = BRIDGE.half, h = BRIDGE.h, y = KA_Y.upper
        return (
          <group key={b.id} position={[mid[0], y, mid[1]]} rotation={[0, ry, 0]}>
            {/* pelatnya menerus sedikit ke dalam kedua gedung dan 5 mm lebih rendah, supaya tidak sebidang dengan lantainya */}
            <CuboidCollider args={[W, SLAB_T / 2, L + 1.5]} position={[0, -SLAB_T / 2, 0]} />
            <mesh position={[0, -SLAB_T / 2 - 0.005, 0]} receiveShadow castShadow><boxGeometry args={[W * 2 + 0.6, SLAB_T, L * 2 + 1.6]} /><meshStandardMaterial color={STONE} roughness={0.35} /></mesh>
            <mesh position={[0, h + 0.3, 0]} castShadow><boxGeometry args={[W * 2 + 0.8, 0.6, L * 2]} /><meshStandardMaterial color={STONE} roughness={0.5} /></mesh>
            {[-1, 1].map((s) => (
              <group key={s} position={[s * (W + 0.3), h / 2, 0]}>
                <CuboidCollider args={[0.3, h / 2, L]} />
                <mesh castShadow><boxGeometry args={[0.2, h, L * 2]} /><meshStandardMaterial color={STONE} roughness={0.45} /></mesh>
              </group>
            ))}
          </group>
        )
      })}
    </RigidBody>
  )
}

/** Gerbang Raja Abdullah dibagi tiga pintu setinggi 13 m: dua pilar tengah, ambang perunggu di sisi dalam, dan enam daun pintu yang terbuka ke dalam (gambar daunnya ikut modul `ka_gerbang`). Sumbu lokal sama dengan portalnya (+z ke luar) */
function GateLeaves() {
  const f = gateFrame(GATES.find((g) => g.id === 'abdullah')!), { leaf, pier, h, half } = KA_GATE, c = (leaf + pier) / 2
  const bronze = <meshStandardMaterial color={BRONZE} roughness={0.4} metalness={0.7} userData={{ noBrick: true }} />
  return (
    <group position={[f.x, 0, f.z]} rotation={[0, f.ry, 0]}>
      <RigidBody type="fixed" colliders={false}>
        {[-c, c].map((x) => <CuboidCollider key={x} args={[pier / 2, h / 2, 0.6]} position={[x, h / 2, 0]} />)}
        {[-2 * c, 0, 2 * c].flatMap((x) => [-1, 1].map((s) => <CuboidCollider key={`${x}${s}`} args={[0.14, h / 2, leaf / 4]} position={[x + s * (leaf / 2 - 0.16), h / 2, -0.6 - leaf / 4]} />))}
      </RigidBody>
      {[-c, c].map((x) => <mesh key={x} position={[x, h / 2, 0]} castShadow><boxGeometry args={[pier, h, 1.2]} /><meshStandardMaterial color={KREM} roughness={0.4} userData={{ noBrick: true }} /></mesh>)}
      <mesh position={[0, h + 1.5, 0]}><boxGeometry args={[half * 2, 3, 0.5]} />{bronze}</mesh>
    </group>
  )
}

/** isi gedung yang tertutup dinding luarnya, untuk kamera di pelataran utara */
const dinding = (c: THREE.Vector3) => (diLuarUtara(c.x, c.y, c.z) ? (x: number, z: number, r: number) => lewatGerbang(c.x, c.z, [x, z], r) : null)

/** isi gedung dari modul NURBS; hanya terpasang selama pemain di dekatnya. Benda lantai lain disembunyikan, kecuali di sekitar ruang kosong yang memang terlihat dari bawah dan atas */
function Inside({ night }: { night: boolean }) {
  usePerluasanLight(night)
  const g = useMemo(() => {
    const cols = raColumns(), arch = raArches(), coffer = raCoffers(), lamp = raLamps()
    return {
      cols, arch, coffer, lamp, wall: raWalls(0), cols2: upper(cols), arch2: upper(arch), coffer2: upper([...coffer, ...naveCoffers()]), lamp2: upperLamps(lamp), wall2: raWalls(KA_Y.upper),
      nave: naveLamps(), doors: raDoors(), layar: [...courtWalls(), ...domeWalls(), ...bridgeWalls()], glass: raGlass(), dome: raDome(), medal: raMedal(),
    }
  }, [])
  return (
    <>
      <InstLod tutup={dinding} name="ra_tiang" items={g.cols} /><InstLod tutup={dinding} name="ra_lengkung" items={g.arch} />
      <ShowWhen when={(y) => y < 8.6}><InstLod tutup={dinding} name="ra_plafon" items={g.coffer} /><InstLod tutup={dinding} name="ra_lampu" items={g.lamp} /><InstLod tutup={dinding} name="ra_dinding" items={g.wall} /></ShowWhen>
      <InstLod tutup={dinding} name="ra_tiang" items={g.cols2} /><InstLod tutup={dinding} name="ra_lengkung" items={g.arch2} /><InstLod tutup={dinding} name="ra_plafon" items={g.coffer2} />
      <ShowWhen when={(y) => y >= 3}><InstLod tutup={dinding} name="ra_lampu" items={g.lamp2} /><InstLod tutup={dinding} name="ra_dinding" items={g.wall2} /></ShowWhen>
      <InstLod tutup={dinding} name="ra_lampu" items={g.nave} /><InstLod name="ra_pintu" items={g.doors} /><InstLod tutup={dinding} name="ra_layar" items={g.layar} /><InstLod name="ra_kaca" items={g.glass} /><InstLod name="ra_kubah" items={g.dome} /><InstLod name="ra_medali" items={g.medal} />
    </>
  )
}

/** dari dalam gedung bangunan atapnya tidak pernah terlihat */
const dariDalam = (c: THREE.Vector3) => (c.y < KA_Y.top && inKa(c.x, c.z) ? () => false : null)
/** bangunan di atas atap 42 m; hanya gambar, dan mukanya satu sisi, jadi tidak menutup langit dari dalam halaman */
function AtapAbdullah() {
  const { materials } = useGLTF(ATAP_ABDULLAH_URL), g = useMemo(() => Object.entries(atapAbdullah()) as [AtapAbdullahModName, ReturnType<typeof atapAbdullah>['aa_kaca']][], [])
  useEffect(() => { const m = materials.atap_abdullah as THREE.MeshStandardMaterial; if (!m.userData.sorot) { m.userData.sorot = 0.42; m.needsUpdate = true } }, [materials])
  return <>{g.map(([n, items]) => <InstLod key={n} name={n} items={items} tutup={dariDalam} />)}</>
}

/** Perluasan Raja Abdullah (utara): lantai dasar dan lantai atasnya bisa dimasuki. Denah dan sumbernya di config/perluasanDasar.ts dan config/perluasan.ts */
export function HaramPerluasan({ night }: { night: boolean }) {
  const [near, setNear] = useState(false), t = useRef(1)
  useFrame((_, dt) => {
    t.current += dt
    if (t.current < 0.4) return
    t.current = 0
    const { x, z } = playerPos, next = inKa(x, z) || distPoly(x, z, KA_EXT) < (near ? NEAR.off : NEAR.on)
    if (next !== near) setNear(next)
  })
  return (
    <>
      <Shell /><Bridges /><GateLeaves /><PerluasanIsiSolids /><HaramLift id="abdullah" landing />
      <Suspense fallback={null}><AtapAbdullah /></Suspense>
      {near && <Suspense fallback={null}><Inside night={night} /></Suspense>}
      {near && <Suspense fallback={null}><PerluasanIsi /></Suspense>}
    </>
  )
}
