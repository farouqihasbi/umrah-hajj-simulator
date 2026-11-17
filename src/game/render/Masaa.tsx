'use client'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard } from '@react-three/drei'
import * as THREE from 'three'
import { Figures, type FiguresHandle } from './people/Figures'
import { WheelchairPilgrim } from './people/Wheelchair'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { GATES, HH } from '../config/haram'
import { MASAA, MASAA_MID_X, ZAMZAM } from '../config/world'
import { lodEvery, sidestep } from '../data/haramCrowd'
import { WHEEL_LANES, buildSai, saiPose, type SaiPose } from '../data/saiCrowd'
import { playerPos } from '../input/input'
import { HideWhenInside } from './haram/Building'
import { runBox, runsGeo } from './haram/geo'
import { Inst, Plaque, type InstItem } from './madinah/parts'
import { arcadeTexture, signTexture } from './textures'

const WALL_END = 10 // jarak dinding ujung di belakang titik Safa/Marwah
const Z_SOUTH = MASAA.safaZ + WALL_END
const Z_NORTH = MASAA.marwahZ - WALL_END
const WIDTH = MASAA.x1 - MASAA.x0

function Sign({ lines, position, width = 7 }: { lines: string[]; position: [number, number, number]; width?: number }) {
  const tex = useMemo(() => signTexture(lines), [lines])
  const h = (width * (lines.length > 1 ? 224 : 128)) / 512
  return (
    <Billboard position={position}>
      <mesh><planeGeometry args={[width, h]} /><meshBasicMaterial map={tex} /></mesh>
    </Billboard>
  )
}

/** dinding pembatas sepanjang sumbu z, dari z0 ke z1 */
function Wall({ x, z0, z1 }: { x: number; z0: number; z1: number }) {
  const len = Math.abs(z1 - z0), mid = (z0 + z1) / 2
  return (
    <group position={[x, 0, mid]}>
      <CuboidCollider args={[0.3, 1.6, len / 2]} position={[0, 1.6, 0]} />
      <mesh position={[0, 0.7, 0]} castShadow receiveShadow><boxGeometry args={[0.6, 1.4, len]} /><meshStandardMaterial color="#ece5d4" roughness={0.6} /></mesh>
      <mesh position={[0, 1.45, 0]}><boxGeometry args={[0.7, 0.1, len]} /><meshStandardMaterial color="#D4A646" metalness={0.4} roughness={0.4} /></mesh>
    </group>
  )
}

function Hill({ z, name, lines }: { z: number; name: 'safa' | 'marwah'; lines: string[] }) {
  const geo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position
    let s = name === 'safa' ? 11 : 29
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < p.count; i++) { const k = 0.82 + r() * 0.36; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k) }
    g.computeVertexNormals()
    return g
  }, [name])
  // bukit berada di belakang titik ujung, menjauhi lintasan
  const off = name === 'safa' ? 5.5 : -5.5
  return (
    <group position={[MASAA_MID_X, 0, z + off]}>
      <CuboidCollider args={[WIDTH / 2 - 1, 1.5, 3.5]} position={[0, 1.5, 0]} />
      <mesh geometry={geo} scale={[WIDTH / 2 - 1.5, 3, 4.2]} position={[0, 0.3, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#8b7a62" roughness={1} flatShading />
      </mesh>
      <Sign lines={lines} position={[0, 6.2, 0]} />
    </group>
  )
}

/**
 * Jamaah yang sedang sa'i (data/saiCrowd.ts): lajur timur menuju Marwah, lajur barat kembali ke Safa, bolak-balik sepanjang waktu.
 * Laki-laki berlari kecil di antara dua lampu hijau (langkah lebih cepat); perempuan tetap berjalan biasa.
 */
function SaiCrowd({ count }: { count: number }) {
  const fig = useRef<FiguresHandle>(null)
  const npcs = useMemo(() => buildSai(count), [count])
  const looks = useMemo(() => npcs.map((n) => n.look), [npcs])
  const st = useRef({ frame: 0, last: null as FiguresHandle | null, warm: 0, pose: { x: 0, z: 0, ry: 0, jog: false, leg: 'marwah' } as SaiPose, move: { x: 0, z: 0, ry: 0, moving: true, y: 0 } })
  useFrame((state) => {
    const f = fig.current, s = st.current
    if (!f) return
    if (s.last !== f) { s.last = f; s.warm = 4 }
    const all = s.warm > 0
    if (all) s.warm--
    s.frame++
    const t = state.clock.elapsedTime, cam = state.camera.position, P = s.pose, M = s.move
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i]
      saiPose(n, t, P)
      const every = all ? 1 : lodEvery(Math.hypot(P.x - cam.x, P.z - cam.z))
      if ((s.frame + i) % every) continue
      M.x = P.x; M.z = P.z
      sidestep(M, playerPos.x, playerPos.z, false)
      // lari kecil: langkah lebih cepat dan lebih memantul
      const rate = P.jog ? 8.5 : 5, ph = t * rate + n.bob
      f.set(i, M.x, Math.abs(Math.sin(ph)) * (P.jog ? 0.07 : 0.03), M.z, P.ry, every === 1 ? ph : 0)
    }
    f.commit()
  })
  return <Figures ref={fig} count={count} ctx="haram" seed={2} looks={looks} />
}

const inMasaa = (x: number, z: number) => x > MASAA.x0 - 1 && x < MASAA.x1 + 1 && z > Z_NORTH - 1 && z < Z_SOUTH + 1
type Run = [[number, number], [number, number]]

export function Masaa({ crowd, night = false }: { crowd: number; night?: boolean }) {
  const len = Z_SOUTH - Z_NORTH, midZ = (Z_SOUTH + Z_NORTH) / 2
  // dinding setinggi bangunan: sisi timur dengan bukaan gerbang, kedua ujung, dan sisi barat di utara bangunan utama
  const { shell, shellGeo, upperGeo, cols } = useMemo(() => {
    const X1 = MASAA.x1 + 0.5, X0 = MASAA.x0 - 0.5, shell: Run[] = []
    let z = Z_NORTH
    for (const g of GATES.filter((q) => q.on === 'masaa').map((q) => q.pos[1]).sort((p, q) => p - q)) { shell.push([[X1, z], [X1, g - 5]]); z = g + 5 }
    shell.push([[X1, z], [X1, Z_SOUTH]], [[X0, Z_NORTH - 0.5], [X1, Z_NORTH - 0.5]], [[X0, Z_SOUTH + 0.5], [X1, Z_SOUTH + 0.5]], [[X0, Z_NORTH], [X0, -153]])
    const cols: InstItem[] = []
    // tiang tepi timur tidak dipasang di depan bukaan gerbang
    const gateZ = GATES.filter((q) => q.on === 'masaa').map((q) => q.pos[1])
    for (let cz = Z_NORTH + 6; cz < Z_SOUTH - 4; cz += 8) {
      cols.push({ p: [MASAA.x0 + 0.9, (HH.ceil + 0.6) / 2, cz] })
      if (!gateZ.some((z) => Math.abs(z - cz) < 6)) cols.push({ p: [MASAA.x1 - 0.9, (HH.ceil + 0.6) / 2, cz] })
    }
    return { shell, shellGeo: runsGeo(shell, 0, HH.masaa, 4.5, 3), upperGeo: runsGeo([[[X0, -153], [X0, Z_SOUTH]]], HH.main, HH.masaa, 4.5, 1), cols }
  }, [])
  const facade = useMemo(() => new THREE.MeshStandardMaterial({ map: arcadeTexture(), roughness: 0.75, side: THREE.DoubleSide }), [])
  const greenLen = MASAA.greenZ0 - MASAA.greenZ1, greenMid = (MASAA.greenZ0 + MASAA.greenZ1) / 2
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {/* dinding barat dengan celah masuk sejajar gerbang timur pelataran */}
        <Wall x={MASAA.x0 - 0.3} z0={Z_NORTH} z1={-MASAA.gateZ} />
        <Wall x={MASAA.x0 - 0.3} z0={MASAA.gateZ} z1={Z_SOUTH} />
        {shell.map((r, i) => { const b = runBox(r); return <CuboidCollider key={i} args={[b.half, HH.masaa / 2, 0.5]} position={[b.x, HH.masaa / 2, b.z]} rotation={[0, b.ry, 0]} /> })}
        <group position={[MASAA_MID_X, 0, 0]}>
          <CuboidCollider args={[WIDTH / 2, 1.6, 0.3]} position={[0, 1.6, Z_SOUTH + 0.3]} />
          <CuboidCollider args={[WIDTH / 2, 1.6, 0.3]} position={[0, 1.6, Z_NORTH - 0.3]} />
        </group>
        <Hill z={MASAA.safaZ} name="safa" lines={['SAFA', 'الصفا']} />
        <Hill z={MASAA.marwahZ} name="marwah" lines={['MARWAH', 'المروة']} />

        {/* tempat minum Zamzam di pelataran timur */}
        <group position={[ZAMZAM[0], 0, ZAMZAM[1]]}>
          <CuboidCollider args={[3.2, 1, 0.7]} position={[0, 1, 0]} />
          <mesh position={[0, 0.55, 0]} castShadow receiveShadow><boxGeometry args={[6.4, 1.1, 1.4]} /><meshStandardMaterial color="#e9e4d6" roughness={0.5} /></mesh>
          {[-2.2, -0.7, 0.8, 2.3].map((x) => (
            <mesh key={x} position={[x, 1.55, 0]} castShadow><cylinderGeometry args={[0.38, 0.38, 0.9, 16]} /><meshStandardMaterial color="#9cc4e0" metalness={0.3} roughness={0.25} /></mesh>
          ))}
          <Sign lines={['ZAMZAM', 'زمزم']} position={[0, 4, 0]} width={5} />
        </group>

        {/* bangunan penutup di utara pelataran (tidak bisa dimasuki) */}
      </RigidBody>

      {/* lantai Mas'a */}
      <mesh position={[MASAA_MID_X, 0.025, midZ]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[WIDTH, len]} /><meshStandardMaterial color="#efe3c8" roughness={0.3} />
      </mesh>
      {/* jalur kursi roda di tengah (cat lantai; aslinya dipisah pagar rendah) */}
      <mesh position={[MASAA_MID_X, 0.03, (MASAA.safaZ + MASAA.marwahZ) / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4, MASAA.safaZ - MASAA.marwahZ]} /><meshStandardMaterial color="#d9cfb4" roughness={0.4} />
      </mesh>
      {[-2, 2].map((x) => (
        <mesh key={x} position={[MASAA_MID_X + x, 0.032, (MASAA.safaZ + MASAA.marwahZ) / 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.2, MASAA.safaZ - MASAA.marwahZ]} /><meshStandardMaterial color="#b9a36a" />
        </mesh>
      ))}
      {/* bangunan Mas'a: dinding timur dan ujung setinggi 30 m, plafon, tiang tepi, atap */}
      <mesh geometry={shellGeo} material={facade} receiveShadow />
      <mesh position={[MASAA_MID_X, HH.ceil + 0.6, midZ]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[WIDTH, len]} /><meshStandardMaterial color="#f4efe2" emissive="#fff3d6" emissiveIntensity={night ? 0.8 : 0.3} /></mesh>
      <Inst items={cols} shadow={false}><cylinderGeometry args={[0.45, 0.5, HH.ceil + 0.6, 10]} /><meshStandardMaterial color="#f3f0e8" roughness={0.3} /></Inst>
      <HideWhenInside inside={inMasaa}>
        <mesh geometry={upperGeo} material={facade} />
        <mesh position={[MASAA_MID_X, HH.masaa, midZ]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[WIDTH + 1, len + 1]} /><meshStandardMaterial color="#d9d3c4" roughness={0.9} /></mesh>
      </HideWhenInside>
      {/* portal dan papan nama gerbang di dinding timur dibuat di render/haram/Gates.tsx */}
      <Plaque lines={['Jalur kursi roda']} position={[MASAA_MID_X, 7.6, MASAA.safaZ - 14]} width={7} />
      {/* area lampu hijau */}
      <mesh position={[MASAA_MID_X, 0.035, greenMid]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[WIDTH, greenLen]} /><meshBasicMaterial color="#22c060" transparent opacity={0.22} />
      </mesh>
      {[MASAA.greenZ0, MASAA.greenZ1].flatMap((z) => [MASAA.x0 + 0.4, MASAA.x1 - 0.4].map((x) => (
        <mesh key={`${x},${z}`} position={[x, 2.4, z]}><boxGeometry args={[0.35, 4.8, 0.35]} /><meshStandardMaterial color="#1fbf5f" emissive="#1fbf5f" emissiveIntensity={1.2} /></mesh>
      )))}
      <SaiCrowd count={crowd} />
      {/* jamaah berkursi roda di jalur tengah */}
      {WHEEL_LANES.map((l) => <WheelchairPilgrim key={l.x} lane={l} />)}
    </>
  )
}
