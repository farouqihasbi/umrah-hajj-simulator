'use client'
import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { holesIn } from '../../config/haramStairs'
import * as THREE from 'three'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { GATES, HH, KA_EXT, MAIN_OUTER, MATAF_POLY, MINARETS, RING_OUTER, RING_ROOF, PORTICO, PORTICO_POLY, inMainHall, inPoly, porticoColumns, isMasaaSide, underRoof, wallRuns } from '../../config/haram'
import { MASAA, fromMasaa } from '../../config/world'
import { playerPos } from '../../input/input'
import { hallTileTexture } from '../textures'
import { useCeilingMaterial } from './Decor'
import { capGeo, closedRuns, fahdCapGeo, runBox, runsGeo } from './geo'
import { InstLod, useMasjidLight } from './InstLod'
import { KA_DOME, ROOF_DOMES, arcade, arcadeLamps, extCrest, extFacade, extSkylights, extUpper, groundColumns, mainCrest, mainFacade, minarets, portico, porticoStand, railLamps, roofCrest, roofLamps, roofRail, roofVents, terraceRail, type Mod } from './modules'

const STONE = '#f6f3ea'
const ARCH = 4.5

/** isi (atap, fasad atas) disembunyikan selama pemain berada di bawah atap, supaya kamera orang ketiga tetap melihat ke dalam */
export function HideWhenInside({ inside, insideUpper, children }: { inside: (x: number, z: number) => boolean; /** bila diisi: juga sembunyikan saat pemain di lantai atas dan berada di area ini (atap di atas ruang lantai 2) */ insideUpper?: (x: number, z: number) => boolean; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  // pemain di lantai atas (teras) berdiri di atas atap ini, jadi atap tetap ditampilkan
  useFrame(() => { if (ref.current) ref.current.visible = !(playerPos.y < 5 ? inside(playerPos.x, playerPos.z) : !!insideUpper && insideUpper(playerPos.x, playerPos.z)) })
  return <group ref={ref}>{children}</group>
}

/** letak kubah merah bata (x, z, jari-jari): pendekatan */
const DOMES = ROOF_DOMES.map<Mod>(([x, z, r]) => ({ p: [x, HH.main, z], s: [r, r, r] }))
/** kubah Safa: pusat, garis tengah 29 m dan tinggi puncak 40 m dari OSM (way 136524020) */
const SAFA_AT = fromMasaa(0, MASAA.safaZ - 4)
DOMES.push({ p: [SAFA_AT[0], HH.masaa, SAFA_AT[1]], s: [14.5, 10, 14.5] })
const WHITE_DOME: Mod[] = [{ p: [KA_DOME[0], HH.ka, KA_DOME[1]], s: [26, 26, 26] }]

/** dinding luar bangunan utama (dua lantai, 21 m) dengan bukaan di tiap gerbang, plafon lantai dasar, atap, dan fasad atas yang menghadap Mataf */
export function MasjidilHaramMainBuilding({ night = false }: { night?: boolean }) {
  // sisi timur berbatasan dengan Mas'a dan tidak berdinding
  const runs = useMemo(() => wallRuns(MAIN_OUTER, GATES.filter((g) => g.on === 'main').map((g) => g.pos)).filter((r) => !isMasaaSide(r)), [])
  const wall = useMemo(() => runsGeo(runs, 0, HH.main, ARCH, 2), [runs])
  // fasad yang menghadap Mataf sekarang deret lengkung sungguhan milik lantai 2 (render/haram/Floor2.tsx)
  const ceil = useMemo(() => capGeo(MAIN_OUTER, [MATAF_POLY, ...holesIn('teras'), ...holesIn('lantai2')], HH.ceil, false), [])
  // plafon sayap Raja Fahd: sedikit di bawah plafon bangunan lama, polanya searah kisi 5 m sayap
  const ceilWing = useMemo(() => fahdCapGeo(HH.ceil - 0.03, false), [])
  const roof = useMemo(() => capGeo(MAIN_OUTER, [RING_OUTER], HH.main), [])
  const ringRoof = useMemo(() => capGeo(RING_ROOF, holesIn('teras'), HH.ring), [])
  const bays = useMemo(() => mainFacade(runs), [runs])
  const top = useMemo(() => ({ crest: [...mainCrest(), ...roofCrest()], lamps: roofLamps(), vents: roofVents() }), [])
  const ceilMat = useCeilingMaterial(night)
  const tile = useMemo(hallTileTexture, [])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {runs.map((r, i) => { const b = runBox(r); return <CuboidCollider key={i} args={[b.half, HH.main / 2, 0.6]} position={[b.x, HH.main / 2, b.z]} rotation={[0, b.ry, 0]} /> })}
      </RigidBody>
      <mesh geometry={wall} receiveShadow><meshStandardMaterial color={STONE} roughness={0.45} side={THREE.DoubleSide} /></mesh>
      <InstLod name="fasad" items={bays} />
      {/* plafon berpanel dengan panel lampu (render/haram/Decor.tsx) */}
      <mesh geometry={ceil} material={ceilMat} />
      <mesh geometry={ceilWing} material={ceilMat} />
      {/* atap dan kubahnya juga disembunyikan selama pemain berada di ruang lantai 2, supaya kamera tidak terhalang */}
      <HideWhenInside inside={underRoof} insideUpper={inMainHall}>
        <mesh geometry={roof} receiveShadow><meshStandardMaterial color="#d6d5cc" roughness={0.45} userData={{ studs: true }} /></mesh>
        {/* teras ini lantai atas yang bisa dipijak: pola ubin yang sama dengan ruang shalat, tanpa stud */}
        <mesh geometry={ringRoof} receiveShadow><meshStandardMaterial map={tile} roughness={0.35} /></mesh>
        {/* tiga kubah merah bata berusuk di atap sisi barat dan satu di ujung Safa, seperti pada rujukan; letaknya pendekatan */}
        <InstLod name="kubah" items={DOMES} shadow />
        {/* mercon, tiang lampu dan bak ventilasi di atap */}
        <InstLod name="mercon" items={top.crest} />
        <InstLod name="lampu_atap" items={top.lamps} />
        <InstLod name="ventilasi" items={top.vents} />
      </HideWhenInside>
    </>
  )
}

/** serambi di tepi Mataf: deret lengkung dengan lentera gantung, pagar teras dan pagar tepi atap dengan lampu bola */
export function HaramArches({ night = false }: { night?: boolean }) {
  useMasjidLight(night)
  const g = useMemo(() => { const rail = [...terraceRail(), ...roofRail()]; return { arch: arcade(), lamps: arcadeLamps(), rail, bola: railLamps(rail) } }, [])
  return (
    <>
      <InstLod name="lengkung" items={g.arch} shadow />
      <InstLod name="lentera" items={g.lamps} />
      <HideWhenInside inside={underRoof}>
        <InstLod name="pagar" items={g.rail} />
        <InstLod name="bola" items={g.bola} />
      </HideWhenInside>
    </>
  )
}

const inPortico = (x: number, z: number) => inPoly(x, z, PORTICO_POLY)
/** serambi berkubah kecil di depan deret lengkung; atap dan kubahnya disembunyikan selama pemain berada di bawahnya */
export function HaramPortico() {
  const g = useMemo(() => ({ bays: portico(), cols: porticoStand(), up: capGeo(PORTICO_POLY, [], PORTICO.slab), down: capGeo(PORTICO_POLY, [], PORTICO.slab - 0.02, false) }), [])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {porticoColumns().map(([x, z], i) => <CylinderCollider key={i} args={[2.35, 0.45]} position={[x, 2.35, z]} />)}
      </RigidBody>
      <InstLod name="tiang_serambi" items={g.cols} shadow />
      <HideWhenInside inside={inPortico}>
        <InstLod name="serambi" items={g.bays} shadow />
        <mesh geometry={g.up} receiveShadow><meshStandardMaterial color="#e9e3d4" roughness={0.6} userData={{ noBrick: true }} /></mesh>
        <mesh geometry={g.down}><meshStandardMaterial color="#f1ecdf" roughness={0.7} userData={{ noBrick: true }} /></mesh>
      </HideWhenInside>
    </>
  )
}

/** tiang serambi Mataf dan ruang shalat lantai dasar; satu tabrakan silinder per tiang */
export function HaramColumns() {
  const cols = useMemo(groundColumns, [])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {cols.map(({ p }, i) => <CylinderCollider key={i} args={[4.5, 0.75]} position={[p[0], 4.5, p[2]]} />)}
      </RigidBody>
      <InstLod name="tiang" items={cols} />
    </>
  )
}

/** menara: dua ragam (89 m dan 137,5 m) */
export function HaramMinarets() {
  const g = useMemo(() => ({ low: minarets(false), tall: minarets(true) }), [])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>{MINARETS.map((m) => <CylinderCollider key={`${m.x},${m.z}`} args={[12, (m.h > 100 ? 3.6 : 2.8) + 1.4]} position={[m.x, 12, m.z]} />)}</RigidBody>
      <InstLod name="menara89" items={g.low} shadow />
      <InstLod name="menara137" items={g.tall} />
    </>
  )
}

/** perluasan Raja Abdullah di utara: massa tertutup (interior belum dibuat) */
export function HaramEnvironment() {
  const runs = useMemo(() => closedRuns(KA_EXT), [])
  const wall = useMemo(() => runsGeo(runs, 0, HH.ka, ARCH, 3), [runs])
  const roof = useMemo(() => capGeo(KA_EXT, [], HH.ka), [])
  const g = useMemo(() => ({ low: extFacade(), up: extUpper(), crest: extCrest(), sky: extSkylights() }), [])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {runs.map((r, i) => { const b = runBox(r); return <CuboidCollider key={i} args={[b.half, 10, 0.6]} position={[b.x, 10, b.z]} rotation={[0, b.ry, 0]} /> })}
      </RigidBody>
      <mesh geometry={wall}><meshStandardMaterial color={STONE} roughness={0.45} side={THREE.DoubleSide} /></mesh>
      <InstLod name="fasad" items={g.low} />
      <InstLod name="fasad_krem" items={g.up} />
      <InstLod name="mercon" items={g.crest} />
      <InstLod name="atap_kaca" items={g.sky} />
      <mesh geometry={roof}><meshStandardMaterial color="#e2ddcf" roughness={0.45} userData={{ studs: true }} /></mesh>
      <InstLod name="kubah_putih" items={WHITE_DOME} />
    </>
  )
}

/** lampu sorot Mataf pada malam hari */
export function HaramLighting({ night = false }: { night?: boolean }) {
  if (!night) return null
  return (
    <>
      <pointLight position={[0, 48, 0]} intensity={1100} distance={260} decay={1.6} color="#fff6e6" />
      <pointLight position={[-120, 30, 90]} intensity={500} distance={200} decay={1.6} color="#ffe9c0" />
      <pointLight position={[-90, 30, -110]} intensity={500} distance={200} decay={1.6} color="#ffe9c0" />
    </>
  )
}
