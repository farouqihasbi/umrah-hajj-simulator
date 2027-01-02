'use client'
import { Suspense, useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { holesIn } from '../../config/haramStairs'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { FAHD_HALL, HH, MAIN_OUTER, MATAF_POLY, RING_OUTER, RING_ROOF, PORTICO, PORTICO_POLY, inMainHall, inPoly, porticoColumns, underRoof } from '../../config/haram'
import { PINTU, PINTU_DINDING } from '../../config/pintuFahd'
import { ESC, ESC_DOORS, ESC_DOOR_FILL, MEZ_DOORS, MEZ_DOOR_FILL, cutRuns, doorRuns, innerWells, onEscUpper, roofWells } from '../../config/haramEscalators'
import { dibalikPerluasan, lewatPintu } from '../../config/perluasan'
import { BATU, MAIN_TAKIK, ambangBatu, dindingBawah, dindingLuar, takikSerambi } from '../../config/haramGates'
import { FAHD, UPPER_H, levelAt } from '../../config/fahd'
import { RUANG, diRuangAtas } from '../../config/ruangDasar'
import { MENARA } from '../../config/menaraHaram'
import { playerPos } from '../../input/input'
import { FLOOR } from '../stoneStyle'
import { useCeilingMaterial } from './Decor'
import { capGeo, closedRuns, fahdCapGeo, runBox, runsGeo } from './geo'
import { AtapLama } from './AtapLama'
import { DindingMataf } from './DindingMataf'
import { InstLod, useMasjidLight } from './InstLod'
import { PagarCincin } from './PuncakGerbang'
import { ROOF_DOMES, escCrest, groundColumns, roundColumns, squareColumns, wingRound, wingSquare, portico, porticoPillars, porticoStand, railLamps, roofLamps, roofRail, type Mod } from './modules'

const STONE = '#f6f3ea'
const ARCH = 4.5

/** pemain di lantai dasar di bawah atap. Lorong lantai Mataf tidak termasuk: plafonnya sendiri menahan kamera, jadi gedung di seberang tetap utuh */
export const hallBelow = (x: number, z: number) => levelAt(playerPos.y) === 0 && underRoof(x, z)
/** isi (atap, fasad atas) disembunyikan selama pemain berada di bawah atap, supaya kamera orang ketiga tetap melihat ke dalam */
export function HideWhenInside({ inside, insideUpper, onRoof = false, children }: { inside: (x: number, z: number) => boolean; /** bila diisi: juga sembunyikan saat pemain di lantai atas dan berada di area ini (atap di atas ruang lantai 2) */ insideUpper?: (x: number, z: number) => boolean; onRoof?: boolean; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  // di atap tidak ada yang menutupi pemain; `onRoof` menyembunyikan benda yang di sana tertutup pelat atap
  // pemain di lantai atas (teras) berdiri di atas atap ini, jadi atap tetap ditampilkan
  useFrame(() => { if (ref.current) ref.current.visible = !(levelAt(playerPos.y) === 2 ? onRoof : levelAt(playerPos.y) < 1 ? inside(playerPos.x, playerPos.z) : !!insideUpper && insideUpper(playerPos.x, playerPos.z)) })
  return <group ref={ref} matrixAutoUpdate={false}>{children}</group>
}

/** tiga kubah tembaga cokelat di atap sayap Raja Fahd (model: fasad_haram.glb). Dinding lehernya sejajar gerbang */
const DOMES = ROOF_DOMES.map<Mod>(([x, z]) => ({ p: [x, HH.main, z], ry: -FAHD.ang }))

/** pemain di lantai atas berada di dalam ruangan: ruang salat lantai 2, atau bordes, galeri dan jembatan bangunan eskalator */
const upperIndoors = (x: number, z: number) => inMainHall(x, z) || onEscUpper(x, z)

const never = () => false

/** dinding luar bangunan utama (dua lantai, 21 m) dengan bukaan di tiap gerbang, plafon lantai dasar, atap, dan fasad atas yang menghadap Mataf */
export function MasjidilHaramMainBuilding({ night = false }: { night?: boolean }) {
  // sisi timur berbatasan dengan Mas'a dan tidak berdinding
  // di kedua dinding ujung sayap Raja Fahd ada pintu lantai atas ke jembatan bangunan eskalator, dan di kiri-kanan Gerbang Raja Fahd ada pintu mezanin (config/haramEscalators.ts)
  const runs = useMemo(() => cutRuns(dindingLuar(), [...ESC_DOORS, ...MEZ_DOORS], ESC.door), [])
  // pintu bernomor sayap Raja Fahd: lubang selebar bukaannya, tertutup lagi di atas ambang
  const dasar = useMemo(() => cutRuns(runs, PINTU_DINDING.map((p) => p.at), PINTU.half), [runs])
  const wall = useMemo(() => runsGeo(dasar, 0, HH.main, ARCH, 2), [dasar])
  // bagian dinding di garis pintu yang tetap tertutup: di bawah lantai atas dan ambang di atas pintu
  const fill = useMemo(() => { const list = ([[ESC_DOORS, ESC_DOOR_FILL], [MEZ_DOORS, MEZ_DOOR_FILL]] as const).flatMap(([doors, ys]) => ys.map(([y0, y1]) => ({ runs: doorRuns(doors), y0, y1 }))).concat({ runs: doorRuns(PINTU_DINDING.map((p) => p.at), PINTU.half), y0: PINTU.h, y1: HH.main }, { runs: dindingBawah(), y0: 0, y1: HH.ring }, { runs: ambangBatu(), y0: BATU.pintuH, y1: HH.main }); return { list, geo: mergeGeometries(list.map(({ runs, y0, y1 }) => runsGeo(runs, y0, y1, ARCH, 1)))! } }, [])
  // fasad yang menghadap Mataf sekarang deret lengkung sungguhan milik lantai 2 (render/haram/Floor2.tsx)
  const ceil = useMemo(() => capGeo(MAIN_TAKIK, [MATAF_POLY, ...holesIn('lantai2'), ...innerWells()], HH.ceil, false), [])
  // plafon sayap Raja Fahd: sedikit di bawah plafon bangunan lama, polanya searah kisi 5 m sayap
  // di antara pelat (HH.ceil) dan panel `ih_plafon5` (HH.ceil - 0,03): setinggi panelnya, keduanya berebut tampil
  const ceilWing = useMemo(() => fahdCapGeo(HH.ceil - 0.012, false, takikSerambi(FAHD_HALL)), [])
  const roof = useMemo(() => capGeo(MAIN_OUTER, [RING_OUTER, ...roofWells()], HH.main), [])
  const ringRoof = useMemo(() => capGeo(RING_ROOF, [], HH.ring), [])
  const top = useMemo(() => ({ crest: escCrest(), lamps: roofLamps() }), [])
  const ceilMat = useCeilingMaterial(night)
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {dasar.map((r, i) => { const b = runBox(r); return <CuboidCollider key={i} args={[b.half, HH.main / 2, 0.6]} position={[b.x, HH.main / 2, b.z]} rotation={[0, b.ry, 0]} /> })}
        {fill.list.flatMap(({ runs, y0, y1 }, j) => runs.map((r, i) => { const b = runBox(r); return <CuboidCollider key={`d${i}${j}`} args={[b.half, (y1 - y0) / 2, 0.6]} position={[b.x, (y0 + y1) / 2, b.z]} rotation={[0, b.ry, 0]} /> }))}
      </RigidBody>
      <mesh geometry={wall} receiveShadow><meshStandardMaterial color={STONE} roughness={0.45} side={THREE.DoubleSide} userData={{ sorot: 0.42 }} /></mesh>
      <mesh geometry={fill.geo} receiveShadow><meshStandardMaterial color={STONE} roughness={0.45} side={THREE.DoubleSide} userData={{ sorot: 0.42 }} /></mesh>
      {/* plafon berpanel dengan panel lampu (render/haram/Decor.tsx) */}
      <mesh geometry={ceil} material={ceilMat} />
      <mesh geometry={ceilWing} material={ceilMat} />
      {/* atap dan kubahnya juga disembunyikan selama pemain berada di ruang lantai 2, supaya kamera tidak terhalang */}
      <HideWhenInside inside={hallBelow} insideUpper={upperIndoors}>
        <mesh geometry={roof} receiveShadow><meshStandardMaterial {...FLOOR} userData={{ lantai: 'saf', sorot: 0.26 }} /></mesh>
        {/* teras ini lantai atas yang bisa dipijak; garis safnya melanjutkan lingkaran di pelataran */}
        <mesh geometry={ringRoof} receiveShadow><meshStandardMaterial {...FLOOR} userData={{ lantai: 'saf', sorot: 0.26 }} /></mesh>
        {/* diunduh bersama fasad; kubah ujung Safa dan Marwah ada di Fasad.tsx */}
        <Suspense fallback={null}><InstLod name="fs_kubah" items={DOMES} shadow /></Suspense>
        {/* mercon rumah tangga atap bangunan eskalator, tiang lampu, lalu perlengkapan atap (config/atapLama.ts) */}
        <InstLod name="mercon" items={top.crest} />
        <InstLod name="lampu_atap" items={top.lamps} />
        <AtapLama />
      </HideWhenInside>
    </>
  )
}

/** dari ruang salat lantai atas serambi Mataf tertutup tepi lantainya (config/ruangDasar.ts); dari dalam atau belakang Perluasan Raja Abdullah, serambi Mataf hanya terlihat lewat pintu-pintu sisi Ka'bah dan jembatannya */
const dariUtara = (c: THREE.Vector3) => (diRuangAtas(c.x, c.y, c.z, RUANG.serambi) && c.y < UPPER_H + 4 ? () => false : dibalikPerluasan(c.x, c.y, c.z) ? (x: number, z: number, r: number) => lewatPintu(c.x, c.z, [x, z], r + 1) : null)

/** serambi di tepi Mataf: dinding lengkung besar beserta pagar dan lampu terasnya, dan pagar tepi atap dengan lampu bola */
export function HaramArches({ night = false }: { night?: boolean }) {
  useMasjidLight(night)
  const g = useMemo(() => { const rail = roofRail(); return { bola: railLamps(rail) } }, [])
  return (
    <>
      <DindingMataf night={night} />
      <HideWhenInside inside={hallBelow}>
        <PagarCincin />
        <InstLod name="bola" items={g.bola} />
      </HideWhenInside>
    </>
  )
}

const inPortico = (x: number, z: number) => inPoly(x, z, PORTICO_POLY)
/** serambi Utsmani di depan deret lengkung; atap dan kubahnya disembunyikan selama pemain berada di bawahnya */
export function HaramPortico() {
  const g = useMemo(() => ({ bays: portico(), cols: porticoStand(), pilar: porticoPillars(), up: capGeo(PORTICO_POLY, [], PORTICO.slab), down: capGeo(PORTICO_POLY, [], PORTICO.slab - 0.02, false) }), [])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {porticoColumns().map(([x, z], i) => <CylinderCollider key={i} args={[2.35, 0.5]} position={[x, 2.35, z]} />)}
      </RigidBody>
      <InstLod name="tiang_serambi" items={g.cols} shadow tutup={dariUtara} />
      <InstLod name="pilar_serambi" items={g.pilar} bata shadow tutup={dariUtara} />
      <InstLod name="serambi" items={g.bays} bata shadow tutup={dariUtara} />
      <HideWhenInside inside={inPortico}>
        <InstLod name="kubah_serambi" items={g.bays} shadow tutup={dariUtara} />
        <mesh geometry={g.up} receiveShadow><meshStandardMaterial color="#e9e3d4" roughness={0.6} userData={{ noBrick: true }} /></mesh>
        <mesh geometry={g.down}><meshStandardMaterial color="#f1ecdf" roughness={0.7} userData={{ noBrick: true }} /></mesh>
      </HideWhenInside>
    </>
  )
}

/** tiang serambi Mataf dan ruang shalat lantai dasar; satu tabrakan silinder per tiang */
export function HaramColumns() {
  const g = useMemo(() => ({ all: groundColumns(), round: roundColumns(), square: squareColumns(), round5: wingRound(), square5: wingSquare() }), [])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {g.all.map(({ p }, i) => <CylinderCollider key={i} args={[4.5, 0.75]} position={[p[0], 4.5, p[2]]} />)}
      </RigidBody>
      {/* tertutup pelat lantai bagi pemain yang berada di ruang lantai 2 atau di atap */}
      <HideWhenInside inside={never} insideUpper={upperIndoors} onRoof>
        {/* sejauh lengkung lorong (`ih_lorong`): lewat jarak itu lengkung dan plafon di atas tiang juga tidak digambar */}
        <InstLod name="tiang" items={g.round} far={130} />
        <InstLod name="tiang_kotak" items={g.square} far={130} />
        <InstLod name="tiang5" items={g.round5} far={130} />
        <InstLod name="tiang5_kotak" items={g.square5} far={130} />
      </HideWhenInside>
    </>
  )
}

/** tabrakan menara (gambarnya di Fasad.tsx): di atap, dan sampai tanah untuk yang beralas */
export function HaramMinarets() {
  return <RigidBody type="fixed" colliders={false}>{MENARA.map((m) => { const y0 = m.alas ? 0 : m.atap, h = (m.atap + 6 - y0) / 2; return <CuboidCollider key={`${m.x},${m.z}`} args={[m.w, h, m.w]} position={[m.x, y0 + h, m.z]} rotation={[0, m.ry, 0]} /> })}</RigidBody>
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
