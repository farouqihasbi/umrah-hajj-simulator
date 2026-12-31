'use client'
import { useMemo, useRef } from 'react'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { RAIL_PT, ST, ST_BENCHES, ST_COLUMNS, ST_COUNTER, ST_EDGE, ST_FENCE, ST_KIOSK, ST_POTS, ST_SHOPS, ST_TRAIN, ST_WALLS, type Box } from '../../config/rail'
import { jumlahDiam, jumlahJalan } from '../../data/bandaraJamaah'
import { RAIL } from '../../data/rail'
import { BANGKU_STASIUN, JALUR_STASIUN, LOKET_Z, penumpangStasiun, PINTU_LAIN, ROMBONGAN, SKALA_BANGKU } from '../../data/stasiunJamaah'
import { timeInfo } from '../../config/timeOfDay'
import { useGame } from '../../state/store'
import { Character } from '../Character'
import { Block, Inst, Palms, Plaque, Sign, type InstItem } from '../madinah/parts'
import { GUIDE_LOOK, makeLook } from '../people/look'
import { InstLod } from '../haram/InstLod'
import type { Mod } from '../haram/modules'
import { badanKereta } from './keretaGeo'
import { OrangBerjalan, OrangDiam, type Petugas } from './Penumpang'
import { PropInst, Solid } from './Props'

const PALMS0: [number, number][] = [[-18, -47], [18, -47], ...[-40, -22, -5, 12, 29, 44].map((x): [number, number] => [x, 38]), ...[-40, 40].flatMap((x) => [-30, -8, 14].map((z): [number, number] => [x, z]))]

const { hx: HX, h: H } = ST
const SOUTH = Math.PI // papan yang dibaca orang yang berjalan ke selatan (menuju peron)
/** dinding luar dan dinding peron: kaca berbingkai; dinding samping kaca di atas setinggi ini */
const KACA_DARI = 4.4, FASAD_H = 20

/** dinding setinggi langit-langit dengan tabrakan; `h` = tinggi bagian yang tidak tembus pandang (0 = seluruhnya kaca) */
function Wall({ box, h = H }: { box: Box; h?: number }) {
  const [x, z, w, d] = box
  return (
    <group position={[x, 0, z]}>
      <CuboidCollider args={[w / 2, H / 2, d / 2]} position={[0, H / 2, 0]} />
      {h > 0 && <mesh receiveShadow position={[0, h / 2, 0]}><boxGeometry args={[w, h, d]} /><meshStandardMaterial color="#f1ebdd" emissive="#efe3cb" emissiveIntensity={0.32} roughness={0.8} userData={{ noBrick: true }} /></mesh>}
    </group>
  )
}
const kacaPenuh = ([x, z, w]: Box): Mod[] => { const n = Math.round(w / 5); return Array.from({ length: n }, (_, i) => ({ p: [x - w / 2 + (w / n) * (i + 0.5), 0, z], s: [w / n / 5, H / FASAD_H, 1] })) }
const atasPintu = (x: number, z: number, w: number): Mod[] => { const n = Math.round(w / 5); return Array.from({ length: n }, (_, i) => ({ p: [x - w / 2 + (w / n) * (i + 0.5), KACA_DARI, z], s: [w / n / 5, (H - KACA_DARI) / FASAD_H, 1] })) }
const berkaca = ([, z, w]: Box) => (z === ST.zFront || z === ST.zPlat) && w > 5

/** lis hijau di kaki dinding dan lis emas di atasnya, di semua dinding yang tidak seluruhnya kaca */
const lis = (y: number, h: number): InstItem[] => ST_WALLS.filter((b) => !berkaca(b)).map(([x, z, w, d]) => ({ p: [x, y, z], s: [w + 0.05, h, d + 0.05] }))
const LIS_HIJAU = lis(0.35, 0.7), LIS_EMAS = [...lis(0.74, 0.06), ...lis(KACA_DARI - 0.1, 0.1)]

const PETUGAS: Petugas[] = [
  ...LOKET_Z.map((z, i): Petugas => ({ x: ST_COUNTER[0] + 1.15, z, ry: Math.PI / 2, look: makeLook(1200 + i * 13, 'staff', { female: false }) })),
  { x: -4.2, z: -10.3, ry: SOUTH, look: makeLook(1261, 'staff', { female: false }) }, { x: 4.4, z: -6, ry: 0, look: makeLook(1274, 'staff', { female: false }) },
  { x: ST.platX + 2.1, z: 21.9, ry: SOUTH, look: makeLook(1287, 'staff', { female: false }) },
  ...[...ST_SHOPS, ST_KIOSK].map(([x, z], i): Petugas => ({ x: x - Math.sign(x) * 0.5, z, ry: (-Math.sign(x) * Math.PI) / 2, look: makeLook(1300 + i * 13, 'staff', { female: false }) })),
]
/** pintu gerbong di sisi peron, dan jendela di antaranya */
const PINTU = [RAIL_PT.trainDoor[0], ...PINTU_LAIN]
const [TX, TZ, TW, TD] = ST_TRAIN, SISI = TZ - TD / 2
const JENDELA = Array.from({ length: 10 }, (_, i) => 6.1 + i * 2.05).filter((x) => PINTU.every((p) => Math.abs(p - x) > 1.35))

/**
 * Stasiun kereta cepat (Expansion Pack modul 2): satu tata ruang generik untuk stasiun Makkah (`stmk`, keberangkatan) dan
 * stasiun Madinah (`stmd`, kedatangan). Aula depan dengan loket tiket → gerbang tiket → ruang tunggu → dua peron; kereta
 * berdiri di peron 2. Dinding dan perabot diambil dari `config/rail.ts`, data yang sama dengan uji lintasan.
 * Rancangan interpretatif, bukan denah stasiun Haramain yang sebenarnya.
 */
export function Station({ city, crowd }: { city: 'stmk' | 'stmd'; crowd: number }) {
  const still = useRef(0), gelap = useGame((s) => timeInfo(s.tod).lamps)
  const A = city === 'stmk' ? RAIL.from : RAIL.to
  const posts = useMemo<InstItem[]>(() => [-2.9, 2.9].flatMap((x) => [-9.4, -6.6].map((z) => ({ p: [x, 0.55, z] as [number, number, number] }))), [])
  const m = useMemo(() => ({
    kaca: [...ST_WALLS.filter(berkaca).flatMap(kacaPenuh), ...atasPintu(0, ST.zFront, ST.doorHx * 2), ...[-1, 1].flatMap((s) => atasPintu(s * ST.platX, ST.zPlat, ST.platDoorHx * 2)),
      ...[-1, 1].flatMap((s) => Array.from({ length: 13 }, (_, i): Mod => ({ p: [s * (HX + 0.25), KACA_DARI, ST.zFront + 2.46 + i * 4.923], ry: Math.PI / 2, s: [4.923 / 5, (H - KACA_DARI) / FASAD_H, 1] })))],
    bangku: BANGKU_STASIUN.map(([x, z]): Mod => ({ p: [x, 0, z], s: [SKALA_BANGKU, 1, 1] })),
    loket: LOKET_Z.map((z): Mod => ({ p: [ST_COUNTER[0] + 1, 0, z], ry: -Math.PI / 2 })),
    gerai: [...ST_SHOPS, ST_KIOSK].map(([x, z]): Mod => ({ p: [x, 0, z], ry: (-Math.sign(x) * Math.PI) / 2, s: [0.8, 1, 0.8] })),
    pot: ST_POTS.map(([x, z], i): Mod => ({ p: [x, 0, z], ry: i * 1.3, s: [1.15, 1.15, 1.15] })),
    troli: Array.from({ length: 6 }, (_, i): Mod => ({ p: [-24.6 + i * 0.7, 0, -37.6], ry: Math.PI })),
    tiang: ST_COLUMNS.map(([x, z]): InstItem => ({ p: [x, H / 2, z] })), cincin: ST_COLUMNS.flatMap(([x, z]): InstItem[] => [{ p: [x, 0.25, z] }, { p: [x, H - 0.3, z] }]),
    lampu: [-19, -9.5, 0, 9.5, 19].flatMap((x) => Array.from({ length: 11 }, (_, i): InstItem => ({ p: [x, H - 0.04, -37 + i * 5.9] }))),
    lampuPeron: [-18, -6, 6, 18].map((x): InstItem => ({ p: [x, 5.4, 19] })),
    jendela: JENDELA.map((x): InstItem => ({ p: [x, 2.25, SISI - 0.01] })), pintu: PINTU.map((x): InstItem => ({ p: [x, 1.55, SISI - 0.02] })), pintuKaca: PINTU.flatMap((x) => [-0.31, 0.31].map((d): InstItem => ({ p: [x + d, 2.05, SISI - 0.05] }))),
    bukit: Array.from({ length: 16 }, (_, i): InstItem => { const a = (i / 16) * Math.PI * 2, d = 230 + (i % 4) * 45, k = 38 + ((i * 7) % 5) * 13; return { p: [Math.cos(a) * d, -4, Math.sin(a) * d], s: [k * 1.5, k * 0.55, k * 1.3], c: ['#b79f76', '#a88f68', '#c2ab84'][i % 3] } }),
  }), [])
  const kereta = useMemo(() => badanKereta(TX - TW / 2, TX + TW / 2), [])
  const n = jumlahDiam(crowd), orang = useMemo(() => penumpangStasiun(n), [n])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[40, 0.5, 46]} position={[0, -0.5, -12]} />
        {ST_WALLS.map((b, i) => <Wall key={i} box={b} h={berkaca(b) ? 0 : b[2] < 1 ? KACA_DARI : H} />)}
        {/* batas pelataran depan dan batas belakang rel */}
        <CuboidCollider args={[HX + 1, H / 2, 0.5]} position={[0, H / 2, ST.zPlaza - 0.5]} />
        <CuboidCollider args={[HX + 1, H / 2, 0.5]} position={[0, H / 2, ST.zEdge + 4]} />
        <CuboidCollider args={[ST_EDGE[2] / 2, 1.2, ST_EDGE[3] / 2]} position={[ST_EDGE[0], 1.2, ST_EDGE[1]]} />
        {[ST_COUNTER, ST_KIOSK, ...ST_SHOPS, ...ST_BENCHES, ST_TRAIN].map(([x, z, w, d]) => <Solid key={`${x},${z}`} x={x} z={z} w={w} d={d} />)}
        <Block x={ST_FENCE[0]} z={ST_FENCE[1]} w={ST_FENCE[2]} d={ST_FENCE[3]} h={1.2} color="#c9ccd1" shadow={false} />
      </RigidBody>
      {/* rangkaian kereta di peron 2: badan berhidung, strip hijau dan emas, jendela, pintu */}
      <mesh geometry={kereta} position={[0, 0, TZ]} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.32} metalness={0.15} userData={{ noBrick: true }} /></mesh>
      {([[1.12, 0.3, '#0E4F45'], [1.34, 0.07, '#D4A646'], [2.92, 0.05, '#D4A646']] as const).map(([y, h, c]) => <mesh key={y} position={[TX + 2.3, y, y > 2.5 ? SISI + 0.06 : SISI - 0.005]}><boxGeometry args={[TW - 4.6, h, 0.05]} /><meshStandardMaterial color={c} roughness={0.5} userData={{ noBrick: true }} /></mesh>)}
      <Inst items={m.jendela} shadow={false}><boxGeometry args={[1.65, 0.85, 0.05]} /><meshStandardMaterial color="#1b2730" metalness={0.5} roughness={0.15} userData={{ noBrick: true }} /></Inst>
      <Inst items={m.pintu} shadow={false}><boxGeometry args={[1.36, 2.3, 0.05]} /><meshStandardMaterial color="#c9ccd1" metalness={0.4} roughness={0.35} userData={{ noBrick: true }} /></Inst>
      <Inst items={m.pintuKaca} shadow={false}><boxGeometry args={[0.46, 0.95, 0.04]} /><meshStandardMaterial color="#1b2730" metalness={0.5} roughness={0.15} userData={{ noBrick: true }} /></Inst>
      <Plaque lines={[`Gerbong ${RAIL.ticket.car}`]} position={[RAIL_PT.trainDoor[0], 3.05, SISI - 0.12]} ry={SOUTH} width={1.5} />

      {/* gurun di sekeliling, lantai aula, pelataran, peron, garis kuning, bantalan rel peron 1, langit-langit */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]}><planeGeometry args={[1400, 1400]} /><meshStandardMaterial color="#c9b48a" roughness={1} userData={{ noBrick: true }} /></mesh>
      <Inst items={m.bukit} shadow={false}><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial roughness={1} flatShading userData={{ noBrick: true }} /></Inst>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -8]} receiveShadow><planeGeometry args={[HX * 2, 64]} /><meshStandardMaterial color="#cfc9ba" roughness={0.45} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, (ST.zPlaza + ST.zFront) / 2]} receiveShadow><planeGeometry args={[HX * 2 + 20, ST.zFront - ST.zPlaza]} /><meshStandardMaterial color="#b9b3a6" roughness={0.85} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, ST.zEdge - 0.7]}><planeGeometry args={[HX * 2, 0.35]} /><meshStandardMaterial color="#e0b020" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, ST.zEdge + 2]}><planeGeometry args={[HX * 2, 4]} /><meshStandardMaterial color="#5a5148" roughness={1} /></mesh>
      {[1.1, 2.5].map((dz) => <mesh key={dz} position={[-HX / 2, 0.08, ST.zEdge + dz]}><boxGeometry args={[HX, 0.12, 0.12]} /><meshStandardMaterial color="#8a8f96" metalness={0.6} roughness={0.4} /></mesh>)}
      <mesh position={[0, H, -13]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[HX * 2, 54]} /><meshStandardMaterial color="#f6f4ee" emissive="#fff6e0" emissiveIntensity={0.3} userData={{ noBrick: true }} /></mesh>
      <mesh position={[0, 5.6, 19]}><boxGeometry args={[HX * 2, 0.25, 10]} /><meshStandardMaterial color="#e6e2d8" userData={{ noBrick: true }} /></mesh>
      <Inst items={m.tiang}><cylinderGeometry args={[0.35, 0.35, H, 16]} /><meshStandardMaterial color="#f1ede4" roughness={0.45} userData={{ noBrick: true }} /></Inst>
      <Inst items={m.cincin} shadow={false}><cylinderGeometry args={[0.39, 0.39, 0.16, 16]} /><meshStandardMaterial color="#D4A646" metalness={0.6} roughness={0.35} userData={{ noBrick: true }} /></Inst>
      <Inst items={m.lampu} shadow={false}><boxGeometry args={[3.4, 0.05, 0.4]} /><meshStandardMaterial color="#fff6e0" emissive="#fff1d6" emissiveIntensity={1.1} userData={{ noBrick: true }} /></Inst>
      <Inst items={m.lampuPeron} shadow={false}><boxGeometry args={[2.4, 0.12, 0.5]} /><meshStandardMaterial color="#fff6e0" emissive="#fff1d6" emissiveIntensity={1.2} userData={{ noBrick: true }} /></Inst>
      <Inst items={LIS_HIJAU} shadow={false}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#0E4F45" roughness={0.6} userData={{ noBrick: true }} /></Inst>
      <Inst items={LIS_EMAS} shadow={false}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#D4A646" metalness={0.5} roughness={0.4} userData={{ noBrick: true }} /></Inst>
      <InstLod name="fasad_kaca" items={m.kaca} />
      <PropInst name="bangku_tunggu" items={m.bangku} />
      <PropInst name="loket" items={m.loket} />
      <PropInst name="gerai" items={m.gerai} />
      <PropInst name="prb_tanaman" items={m.pot} />
      <PropInst name="troli" items={m.troli} />
      <Inst items={posts} shadow={false}><boxGeometry args={[0.25, 1.1, 0.9]} /><meshStandardMaterial color="#55585e" metalness={0.4} roughness={0.4} /></Inst>
      <Palms list={PALMS0} />

      {/* papan petunjuk dwibahasa */}
      <Plaque lines={A.sign} position={[0, 7.4, ST.zFront - 0.4]} ry={SOUTH} width={16} />
      <Plaque lines={['Tiket', 'التذاكر']} position={[-18.4, 4, -24]} ry={Math.PI / 2} width={5} />
      <Plaque lines={['Informasi']} position={[17.7, 3.1, -24]} ry={-Math.PI / 2} width={3.6} />
      <Plaque lines={['Gerbang tiket', 'بوابات التذاكر']} position={[0, 6, ST.zGate - 0.4]} ry={SOUTH} width={9} />
      <Plaque lines={['Ruang tunggu', 'صالة الانتظار']} position={[0, 6, 2]} ry={SOUTH} width={9} />
      <Plaque lines={['Peron 1', 'arah Jeddah']} position={[-ST.platX, 4.6, ST.zPlat - 0.4]} ry={SOUTH} width={4.4} />
      <Plaque lines={['Peron 2', 'arah Madinah']} position={[ST.platX, 4.6, ST.zPlat - 0.4]} ry={SOUTH} width={4.4} />
      <Plaque lines={['Pintu keluar', 'خروج']} position={[0, 6, ST.zGate + 0.4]} width={8} />
      <Plaque lines={['Pintu keluar', 'خروج']} position={[0, 6, ST.zFront + 0.5]} width={8} />
      <Plaque lines={['Kafe']} position={[-21.1, 3.1, ST_SHOPS[0][1]]} ry={Math.PI / 2} width={2.6} />
      <Plaque lines={['Oleh-oleh']} position={[21.1, 3.1, ST_SHOPS[1][1]]} ry={-Math.PI / 2} width={3.2} />
      <Sign lines={['ROMBONGAN UMRAH', 'titik kumpul']} position={[ROMBONGAN[0], 3.5, ROMBONGAN[1]]} width={3.6} />

      {/* lampu ruangan: terang pada malam hari, redup pada siang hari */}
      {[-27, -2].map((z) => <pointLight key={z} position={[0, 7.5, z]} intensity={gelap ? 90 : 22} distance={60} decay={1.35} color="#fff4dc" />)}
      {/* pemimpin rombongan dengan benderanya; orang lain dan petugas satu kerumunan (letaknya data/stasiunJamaah.ts) */}
      <group position={[ROMBONGAN[0], 0, ROMBONGAN[1]]} rotation={[0, SOUTH, 0]}><Character speed={still} outfit="staff" look={GUIDE_LOOK} hero pose="RaiseFlag" /></group>
      <OrangDiam orang={orang} petugas={PETUGAS} />
      <OrangBerjalan jumlah={jumlahJalan(crowd)} daftar={JALUR_STASIUN} />
    </>
  )
}
