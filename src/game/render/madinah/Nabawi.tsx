'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { CHAMBER, DOME, FENCES, FENCE_HALF, GATE_HALF, GATE_SIGNS, MINARETS, MOSQUE_WALLS, MQ, PLAZA, RAWDAH, STRIP, solidRuns, type Pt } from '../../config/madinah'
import { arcadeTexture, carpetTexture, courtyardTexture } from '../textures'
import { HideWhenInside } from '../haram/Building'
import { BRICK_GATE, BrickGate, BrickGateColliders, GateDoors, GreenDome, NabawiInterior, NabawiMinaret, isProtoColumn, NabawiRoof, Umbrellas, inNabawi } from './NabawiParts'
import { Block, Dome, Inst, Sign, type InstItem } from './parts'

const WALL_T = 1.5

function WallRun({ a, b, h, arcade }: { a: Pt; b: Pt; h: number; arcade: boolean }) {
  const alongX = a[1] === b[1]
  const len = alongX ? Math.abs(b[0] - a[0]) : Math.abs(b[1] - a[1])
  const mats = useMemo(() => {
    const plain = new THREE.MeshStandardMaterial({ color: '#ebe4d2', roughness: 0.75 })
    if (!arcade) return plain
    const t = arcadeTexture(); t.repeat.set(Math.max(1, Math.round(len / 5)), 1)
    const face = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 })
    return alongX ? [plain, plain, plain, plain, face, face] : [face, face, plain, plain, plain, plain]
  }, [alongX, len, arcade])
  const w = alongX ? len : WALL_T, d = alongX ? WALL_T : len
  return (
    <group position={[(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2]}>
      <CuboidCollider args={[w / 2, Math.max(h / 2, 1.6), d / 2]} position={[0, Math.max(h / 2, 1.6), 0]} />
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow material={mats}><boxGeometry args={[w, h, d]} /></mesh>
    </group>
  )
}

/** posisi tiang payung: kisi 30 m di halaman, di luar bangunan dan di luar lajur kosong depan dinding kiblat */
export function umbrellaSpots(): Pt[] {
  const out: Pt[] = []
  for (let x = -315; x <= 315; x += 30) for (let z = -399; z <= 111; z += 30) {
    if (x < PLAZA.x0 + 10 || x > PLAZA.x1 - 10) continue
    if (x > MQ.x0 - 14 && x < MQ.x1 + 14 && z > MQ.zNorth - 14 && z < MQ.zWing + 14) continue
    if (x > MQ.x0 - 5 && x < MQ.x1 + 5 && z > MQ.zWing - 1 && z < 14) continue
    out.push([x, z])
  }
  return out
}

export function Nabawi({ night, open, crowd }: { night: boolean; open: boolean; crowd: number }) {
  const marble = useMemo(() => { const t = courtyardTexture(); t.repeat.set((PLAZA.x1 - PLAZA.x0) / 12, (STRIP.z1 - PLAZA.z0) / 12); return t }, [])
  const red = useMemo(() => { const t = carpetTexture('#7a2630', 'rgba(255,220,150,.5)'); t.repeat.set(100, 60); return t }, [])
  const green = useMemo(() => { const t = carpetTexture('#1f8a48', 'rgba(255,240,190,.6)'); t.repeat.set(6, 5); return t }, [])
  const walls = useMemo(() => MOSQUE_WALLS.flatMap((s) => solidRuns(s, GATE_HALF)), [])
  const fences = useMemo(() => FENCES.flatMap((s) => solidRuns(s, FENCE_HALF)), [])
  const lintels = useMemo<InstItem[]>(() => MOSQUE_WALLS.flatMap((s) => {
    const alongX = s.a[1] === s.b[1]
    return s.gates.map((g): InstItem => ({ p: alongX ? [g, MQ.wallH - 2.5, s.a[1]] : [s.a[0], MQ.wallH - 2.5, g], s: alongX ? [GATE_HALF * 2, 5, WALL_T] : [WALL_T, 5, GATE_HALF * 2] }))
  }), [])
  const spots = useMemo(umbrellaSpots, [])
  const poles = useMemo<InstItem[]>(() => spots.map(([x, z]) => ({ p: [x, 7, z] })), [spots])
  // atap bagian lama: deretan kubah kecil keperakan di sekitar Kubah Hijau (lihat foto udara rujukan). Kubah hanya bersisi luar,
  // jadi tidak terlihat dari dalam ruang shalat dan tidak menghalangi kamera. Jumlah dan letak tiap kubah adalah pendekatan.
  const roofDomes = useMemo<InstItem[]>(() => {
    const out: InstItem[] = []
    for (let x = MQ.oldX0 + 6; x <= MQ.oldX1 - 5; x += 7.2) for (let z = MQ.zWing + 4.5; z <= MQ.zQibla - 4; z += 7.2) {
      if (Math.hypot(x - DOME[0], z - DOME[1]) < 12.5 || Math.hypot(x - 17, z - -34) < 7.5) continue
      out.push({ p: [x, MQ.wallH + 1.1, z], s: [2.5, 2.5, 2.5] })
    }
    return out
  }, [])
  const roofDrums = useMemo<InstItem[]>(() => roofDomes.map((d) => ({ p: [d.p[0], MQ.wallH + 0.55, d.p[2]] })), [roofDomes])
  const columns = useMemo<Pt[]>(() => {
    const out: Pt[] = []
    for (let x = MQ.x0 + 9; x < MQ.x1; x += 18) for (let z = MQ.zNorth + 9; z < MQ.zWing - 8; z += 18) out.push([x, z])
    return out
  }, [])
  // tiang di segmen prototipe digambar dari pustaka balok (NabawiInterior); sisanya tiang sederhana
  const colItems = useMemo<InstItem[]>(() => columns.filter((c) => !isProtoColumn(c)).map(([x, z]) => ({ p: [x, 4.5, z] })), [columns])
  const capItems = useMemo<InstItem[]>(() => columns.filter((c) => !isProtoColumn(c)).map(([x, z]) => ({ p: [x, 9.3, z] })), [columns])
  const shelves = useMemo<InstItem[]>(() => columns.filter((_, i) => i % 3 === 0).map(([x, z]) => ({ p: [x + 1.2, 0.7, z] })), [columns])
  const zamzam = useMemo<InstItem[]>(() => [[-30, -52], [-30, -56], [40, -70], [-180, -120], [190, -120], [0, -280], [-100, -280], [100, -280]].map(([x, z]) => ({ p: [x, 0.6, z] })), [])
  const sitters = useMemo<InstItem[]>(() => {
    let s = 77
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    const tones = ['#f4f1e8', '#f4f1e8', '#e9e4d6', '#d8d2c2', '#6b7a8a']
    return Array.from({ length: Math.round(crowd * 0.8) }, (): InstItem => ({ p: [MQ.x0 + 12 + r() * (MQ.x1 - MQ.x0 - 24), 0.45, MQ.zNorth + 12 + r() * (MQ.zWing - MQ.zNorth - 30)], c: tones[Math.floor(r() * tones.length)] }))
  }, [crowd])

  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {walls.map((w, i) => <WallRun key={`w${i}`} a={w.a} b={w.b} h={MQ.wallH} arcade />)}
        {fences.map((w, i) => <WallRun key={`f${i}`} a={w.a} b={w.b} h={1.5} arcade={false} />)}
        {/* dua menara di sisi kiblat memakai ragam lama (yang tenggara, dekat Kubah Hijau, berpuncak hijau seperti pada foto rujukan); sisanya ragam perluasan */}
        {MINARETS.map((m, i) => <NabawiMinaret key={i} at={m} h={i < 2 ? 62 : 78} style={i < 2 ? 'lama' : 'perluasan'} cap={i === 1 ? '#2f8a55' : undefined} />)}
        {/* kamar makam dan Kubah Hijau di atasnya */}
        <Block x={(CHAMBER.x0 + CHAMBER.x1) / 2} z={(CHAMBER.z0 + CHAMBER.z1) / 2} w={CHAMBER.x1 - CHAMBER.x0} d={CHAMBER.z1 - CHAMBER.z0} h={7} color="#2f6b46" />
        <mesh position={[DOME[0], 7.25, (CHAMBER.z0 + CHAMBER.z1) / 2]}><boxGeometry args={[CHAMBER.x1 - CHAMBER.x0 + 0.3, 0.5, CHAMBER.z1 - CHAMBER.z0 + 0.3]} /><meshStandardMaterial color="#d9b23c" metalness={0.5} roughness={0.35} /></mesh>
        <Block x={DOME[0]} z={DOME[1]} w={16} d={16} h={5} y={7.5} color="#ebe4d2" solid={false} />
        <BrickGateColliders />
        {/* mimbar */}
        <Block x={-5} z={-45} w={2} d={3} h={3.4} color="#f3ecd8" />
        {poles.map((p, i) => <CylinderCollider key={`u${i}`} args={[3, 0.6]} position={[p.p[0], 3, p.p[2]]} />)}
        {columns.map(([x, z], i) => <CylinderCollider key={`c${i}`} args={[3, 0.6]} position={[x, 3, z]} />)}
      </RigidBody>
      <GreenDome y={12.5} />
      <NabawiRoof />
      <GateDoors />
      <BrickGate night={night} />
      <NabawiInterior columns={columns} night={night} />
      <HideWhenInside inside={inNabawi}>
      <Dome at={[17, -34]} y={MQ.wallH} r={5} color="#aeb6bd" drum={1.6} />
      <Inst items={roofDrums} shadow={false}><cylinderGeometry args={[2.6, 2.7, 1.1, 14, 1, true]} /><meshStandardMaterial color="#f3eee2" roughness={0.6} /></Inst>
      <Inst items={roofDomes}><sphereGeometry args={[1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#aeb6bd" roughness={0.4} /></Inst>
      </HideWhenInside>

      {/* lantai halaman, karpet ruang shalat, karpet hijau Raudhah */}
      <mesh position={[(PLAZA.x0 + PLAZA.x1) / 2, 0.03, (PLAZA.z0 + STRIP.z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[PLAZA.x1 - PLAZA.x0, STRIP.z1 - PLAZA.z0]} /><meshStandardMaterial map={marble} roughness={0.35} />
      </mesh>
      <mesh position={[(MQ.x0 + MQ.x1) / 2, 0.05, (MQ.zNorth + MQ.zWing) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[MQ.x1 - MQ.x0, MQ.zWing - MQ.zNorth]} /><meshStandardMaterial map={red} roughness={0.9} />
      </mesh>
      <mesh position={[(MQ.oldX0 + MQ.oldX1) / 2, 0.05, (MQ.zWing + MQ.zQibla) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[MQ.oldX1 - MQ.oldX0, MQ.zQibla - MQ.zWing]} /><meshStandardMaterial color="#7a2630" roughness={0.9} />
      </mesh>
      <mesh position={[(RAWDAH.x0 + RAWDAH.x1) / 2, 0.07, (RAWDAH.z0 + RAWDAH.z1) / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[RAWDAH.x1 - RAWDAH.x0, RAWDAH.z1 - RAWDAH.z0]} /><meshStandardMaterial map={green} roughness={0.9} emissive="#0c4a24" emissiveIntensity={0.3} />
      </mesh>

      <Inst items={lintels}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#e6dfcd" roughness={0.7} /></Inst>
      <Inst items={poles}><cylinderGeometry args={[0.45, 0.6, 14, 10]} /><meshStandardMaterial color="#e3ddcf" roughness={0.5} /></Inst>
      <Umbrellas spots={spots} open={open} night={night} />
      <Inst items={colItems}><cylinderGeometry args={[0.5, 0.55, 9, 12]} /><meshStandardMaterial color="#f3eee2" roughness={0.5} /></Inst>
      <Inst items={capItems} shadow={false}><boxGeometry args={[1.5, 0.6, 1.5]} /><meshStandardMaterial color="#d9b23c" metalness={0.5} roughness={0.4} emissive="#ffd98a" emissiveIntensity={night ? 0.6 : 0} /></Inst>
      <Inst items={shelves} shadow={false}><boxGeometry args={[1.2, 1.4, 0.5]} /><meshStandardMaterial color="#6b4a2a" roughness={0.8} /></Inst>
      <Inst items={zamzam} shadow={false}><cylinderGeometry args={[0.45, 0.45, 1.2, 14]} /><meshStandardMaterial color="#9cc4e0" metalness={0.3} roughness={0.3} /></Inst>
      <Inst items={sitters} shadow={false}><coneGeometry args={[0.36, 0.9, 8]} /><meshStandardMaterial roughness={0.9} /></Inst>

      {GATE_SIGNS.map((g) => <Sign key={g.text} lines={[g.text]} position={[g.x, g.x === BRICK_GATE[0] && g.z === BRICK_GATE[1] ? 17 : MQ.wallH + 2.2, g.z]} width={g.text.length > 14 ? 11 : 7} />)}
      <Sign lines={['RAUDHAH', 'الروضة']} position={[10, 6, -37]} width={5} />
      <Sign lines={['Zamzam']} position={[-30, 3.2, -54]} width={3} />
      {[[-240, 126], [-120, 126], [0, 126], [120, 126], [240, 126]].map(([x, z], i) => <Sign key={x} lines={[`Gerbang halaman ${['304', '302', '369', '367', '365'][i]}`]} position={[x, 5, z]} width={8} />)}
    </>
  )
}
