'use client'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { Figures, type FiguresHandle } from './people/Figures'
import { WheelchairPilgrim } from './people/Wheelchair'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { HH } from '../config/haram'
import { MATAF_Y } from '../config/turunMataf'
import { UJUNG, busurSafa } from '../config/ujungSafa'
import { padatMasaa } from './haram/fasadMasaa'
import { MASAA, MASAA_ANGLE, MASAA_AT, MASAA_MID_X, ZAMZAM, fromMasaa, toMasaa } from '../config/world'
import { lodEvery, sidestep } from '../data/haramCrowd'
import { KACA, TONGGAK, hillGlass, wheelPosts } from '../data/haramInterior'
import { WHEEL_LANES, buildSai, saiPose, type SaiPose } from '../data/saiCrowd'
import { playerPos } from '../input/input'
import { HideWhenInside } from './haram/Building'
import { runBox, runsGeo } from './haram/geo'
import { InstLod, MASAA_URL, partsOf } from './haram/InstLod'
import { MasaaPintu } from './haram/MasaaPintu'
import { MasaaUpper, PANTUL_MALAM, ShowIf, groundCeilShown, pantul } from './haram/MasaaUpper'
import { CEIL_H, HILL_OFF, PANTUL, Z_NORTH, Z_SOUTH, fasciaRuns, ceiling, edgeColumns, greenLamps, greenMarks, innerWalls, lowWall, marwahHill, marwahWall, pendants, placed, safaHill, shellBoxes, upperRuns, westBeams } from './haram/masaaModules'
import { Plaque } from './madinah/parts'
import { signTexture, triTexture } from './textures'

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

/** papan lajur tiga bahasa (Arab, Inggris, Indonesia) menempel di plafon, menghadap arah `ry` */
function LanePlaque({ ar, en, id, position, ry = 0 }: { ar: string; en: string; id: string; position: [number, number, number]; ry?: number }) {
  const tex = useMemo(() => triTexture({ ar, en, id, arrow: 'lurus' }), [ar, en, id])
  // dua batang gantung dari tepi atas papan sampai plafon
  const rod = CEIL_H - position[1] - 0.7
  return (
    <group position={position} rotation={[0, ry, 0]}>
      <mesh><planeGeometry args={[5.4, 1.4]} /><meshBasicMaterial map={tex} /></mesh>
      {[-2.2, 2.2].map((x) => <mesh key={x} position={[x, 0.7 + rod / 2, -0.03]}><boxGeometry args={[0.06, rod, 0.06]} /><meshStandardMaterial color="#8a8d92" roughness={0.5} metalness={0.6} /></mesh>)}
    </group>
  )
}

/** tabrakan pembatas rendah sepanjang sumbu z; gambarnya modul `pembatas` */
function LowWall({ z0, z1 }: { z0: number; z1: number }) {
  return <CuboidCollider args={[0.3, 1.6, Math.abs(z1 - z0) / 2]} position={[MASAA.x0 - 0.3, 1.6, (z0 + z1) / 2]} />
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
      const [wx, wz] = fromMasaa(P.x, P.z)
      const every = all ? 1 : lodEvery(Math.hypot(wx - cam.x, wz - cam.z))
      if ((s.frame + i) % every) continue
      M.x = wx; M.z = wz
      sidestep(M, playerPos.x, playerPos.z, false)
      // lari kecil: langkah lebih cepat dan lebih memantul
      const rate = P.jog ? 8.5 : n.look.elder ? 4 : 5, ph = t * rate + n.bob
      f.set(i, M.x, Math.abs(Math.sin(ph)) * (P.jog ? 0.07 : 0.03), M.z, P.ry + MASAA_ANGLE, every === 1 ? ph : 0, P.jog ? 1 : 0)
    }
    f.commit()
  })
  return <Figures ref={fig} count={count} ctx="haram" batas seed={2} looks={looks} />
}

const inMasaa = (wx: number, wz: number) => { const [x, z] = toMasaa(wx, wz); return x > MASAA.x0 - 1 && x < MASAA.x1 + 1 && z > Z_NORTH - 1 && z < Z_SOUTH + 1 }

/** bahan lampu, plafon dan kaca jendela mengikuti waktu (kaca terang oleh langit siang, gelap malam); lampu hijau menyala siang dan malam */
function useMasaaLight(night: boolean) {
  const { materials } = useGLTF(MASAA_URL)
  useEffect(() => {
    const c = materials.plafon as THREE.MeshStandardMaterial, g = materials.lampu_hijau as THREE.MeshStandardMaterial
    c.emissiveMap = c.map; c.emissive.set('#fff3d6'); c.emissiveIntensity = night ? 0.75 : 0.42; c.needsUpdate = true
    g.emissiveIntensity = night ? 1.5 : 1.15
    const w = materials.jendela as THREE.MeshStandardMaterial
    w.emissiveMap = w.map; w.emissive.set('#eaf3ff'); w.emissiveIntensity = night ? 0.04 : 0.85; w.color.set(night ? '#46505f' : '#ffffff'); w.needsUpdate = true
    ;(materials.cahaya as THREE.MeshStandardMaterial).emissiveIntensity = night ? 1.3 : 0.9
    for (const m of PANTUL.map((n) => materials[n] as THREE.MeshStandardMaterial)) { m.emissiveMap = m.map; m.emissive.set('#ffe6c0').multiply(m.color); m.emissiveIntensity = night ? PANTUL_MALAM : 0; m.needsUpdate = true }
  }, [materials, night])
}

const PADAT = padatMasaa()
export function Masaa({ crowd, night = false }: { crowd: number; night?: boolean }) {
  const { nodes } = useGLTF(MASAA_URL)
  useMasaaLight(night)
  const floor = useMemo(() => partsOf(nodes, 'lantai_masaa'), [nodes])
  const g = useMemo(() => {
    // dinding penuh dikelompokkan menurut rentang tingginya (di pintu lantai satu dindingnya terbuka)
    const shell = shellBoxes(), spans = [...new Set(shell.map((b) => `${b.y0}|${b.y1}`))].map((s) => s.split('|').map(Number))
    return {
      shell, shellGeo: spans.map(([y0, y1]) => runsGeo(shell.filter((b) => b.y0 === y0 && b.y1 === y1).map((b) => b.run), y0, y1, 4.5)), fasciaGeo: runsGeo(fasciaRuns(), HH.ceil, CEIL_H, 4.5), upperGeo: runsGeo(upperRuns(), HH.main, HH.masaa, 4.5), cols: edgeColumns(),
      tiang: placed(edgeColumns()), ceil: placed(ceiling()), inner: placed(innerWalls()), mwall: placed(marwahWall()), beams: placed(westBeams()), pend: placed(pendants()), low: placed(lowWall()),
      lamps: placed(greenLamps()), marks: placed(greenMarks()), safa: placed(safaHill()), marwah: placed(marwahHill()),
      posts: wheelPosts(), ujung: busurSafa(14, UJUNG.muka - 0.5).slice(1).map((b, i, l) => runBox([i ? l[i - 1] : busurSafa(14, UJUNG.muka - 0.5)[0], b])), glassHalf: (hillGlass().length / 2) * KACA.w / 2,
    }
  }, [])
  const greenLen = MASAA.greenZ0 - MASAA.greenZ1, greenMid = (MASAA.greenZ0 + MASAA.greenZ1) / 2, laneX = WIDTH / 4 + 1
  return (
    <>
      {/* semua di dalam grup ini memakai kerangka lokal Mas'a yang miring; modul InstLod dan kerumunan sudah dalam koordinat dunia */}
      <group position={[MASAA_AT[0], 0, MASAA_AT[1]]} rotation={[0, MASAA_ANGLE, 0]}>
        <RigidBody type="fixed" colliders={false}>
          <LowWall z0={Z_NORTH} z1={-MASAA.gateZ} />
          <LowWall z0={MASAA.gateZ} z1={Z_SOUTH} />
          {g.shell.map((r, i) => { const b = runBox(r.run), h = (r.y1 - r.y0) / 2; return <CuboidCollider key={i} args={[b.half, h, 0.5]} position={[b.x, r.y0 + h, b.z]} rotation={[0, b.ry, 0]} /> })}
          {/* kaki tiang dan alas batu di muka luarnya (render/haram/MasaaLuar.tsx); tingginya sampai jauh di atas kepala supaya kamera pun tidak masuk ke sela tiang */}
          {PADAT.map(([x0, x1, z0, z1], i) => <CuboidCollider key={`m${i}`} args={[(x1 - x0) / 2, 7, (z1 - z0) / 2]} position={[(x0 + x1) / 2, 7, (z0 + z1) / 2]} />)}
          {/* dinding luar ujung Safa yang membulat (gambarnya modul `ms_kotak` dan `ms_sempit`) */}
          {g.ujung.map((b, i) => <CuboidCollider key={`u${i}`} args={[b.half + 0.1, UJUNG.h / 2, 0.5]} position={[b.x, UJUNG.h / 2, b.z]} rotation={[0, b.ry, 0]} />)}
          <group position={[MASAA_MID_X, 0, 0]}>
            <CuboidCollider args={[WIDTH / 2, 1.6, 0.3]} position={[0, 1.6, Z_SOUTH + 0.3]} />
            <CuboidCollider args={[WIDTH / 2, 1.6, 0.3]} position={[0, 1.6, Z_NORTH - 0.3]} />
            {[MASAA.safaZ + HILL_OFF, MASAA.marwahZ - HILL_OFF].map((z) => <CuboidCollider key={z} args={[WIDTH / 2 - 1, 1.5, 3.5]} position={[0, 1.5, z]} />)}
          </group>
          {g.cols.map(({ p }, i) => <CuboidCollider key={i} args={[0.6, 2, 0.6]} position={[p[0], 2, p[2]]} />)}
          {/* pagar kaca di depan batu Safa dan Marwah, dan tonggak pembatas jalur kursi roda (gambarnya modul interior, data/haramInterior.ts) */}
          {[MASAA.safaZ + KACA.off, MASAA.marwahZ - KACA.off].map((z) => <CuboidCollider key={z} args={[g.glassHalf, KACA.h / 2, 0.08]} position={[MASAA_MID_X, KACA.h / 2, z]} />)}
          {g.posts.map(({ p }, i) => <CylinderCollider key={i} args={[TONGGAK.h / 2, TONGGAK.r]} position={[p[0], TONGGAK.h / 2, p[2]]} />)}
        </RigidBody>

        {/* lantai: dua lajur berpanah (timur ke Marwah, barat ke Safa) dan jalur kursi roda di tengah; semuanya rata, tanpa pagar */}
        {floor.map((m) => <mesh key={m.uuid} geometry={m.geometry} material={m.material} receiveShadow />)}
        {/* papan nama lantai dasar disembunyikan dari lantai satu: letaknya tepat di antara pagar bukaan dan bukit */}
        <ShowIf when={groundCeilShown}>
          <Sign lines={['SAFA', 'الصفا']} position={[MASAA_MID_X, 6.2, MASAA.safaZ + HILL_OFF]} />
          <Sign lines={['MARWAH', 'المروة']} position={[MASAA_MID_X, 6.2, MASAA.marwahZ - HILL_OFF]} />
        </ShowIf>

        {g.shellGeo.map((geo, i) => <mesh key={i} geometry={geo} receiveShadow><meshStandardMaterial color="#f6f3ea" {...pantul(night)} roughness={0.45} side={THREE.DoubleSide} /></mesh>)}
        {/* bidang penutup tepi pelat lantai atas, di belakang modul `ambang` */}
        <mesh geometry={g.fasciaGeo}><meshStandardMaterial color="#f1ede2" {...pantul(night)} roughness={0.5} side={THREE.DoubleSide} /></mesh>
        <HideWhenInside inside={inMasaa}>
          <mesh geometry={g.upperGeo}><meshStandardMaterial color="#f6f3ea" roughness={0.45} side={THREE.DoubleSide} userData={{ sorot: 0.42 }} /></mesh>
          <mesh position={[MASAA_MID_X, HH.masaa, (Z_SOUTH + Z_NORTH) / 2]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[WIDTH + 1, Z_SOUTH - Z_NORTH + 1]} /><meshStandardMaterial color="#d9d3c4" roughness={0.9} /></mesh>
        </HideWhenInside>
        {/* portal dan papan nama gerbang di dinding timur dibuat di render/haram/Gates.tsx */}
        {/* papan arah tiga bahasa: tiap papan menghadap orang yang berjalan di lajurnya (papan jalur kursi roda ada di data/haramInterior.ts) */}
        {[MASAA.safaZ - 14, -100, -200].map((z) => <LanePlaque key={z} ar="إلى المروة" en="To Marwah" id="Ke Marwah" position={[MASAA_MID_X + laneX, 7.4, z]} />)}
        {[MASAA.marwahZ + 14, -200, -100].map((z) => <LanePlaque key={z} ar="إلى الصفا" en="To Safa" id="Ke Safa" position={[MASAA_MID_X - laneX, 7.4, z - 0.1]} ry={Math.PI} />)}

        {/* area lari kecil: deret lampu hijau di plafon, tiang hijau di kedua batasnya, dan pantulan cahaya di lantai */}
        <mesh position={[MASAA_MID_X, 0.036, greenMid]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[WIDTH, greenLen]} /><meshBasicMaterial color="#22c060" transparent opacity={0.18} depthWrite={false} />
        </mesh>
        {/* jamaah berkursi roda di jalur tengah */}
        {WHEEL_LANES.map((l) => <WheelchairPilgrim key={l.x} lane={l} />)}
      </group>
      <RigidBody type="fixed" colliders={false}>
        {/* dua meja Zamzam di pelataran timur */}
        <CuboidCollider args={[4.2, 1.05, 0.5]} position={[ZAMZAM[0] + 0.35, MATAF_Y + 1.05, ZAMZAM[1]]} />
      </RigidBody>
      {[-2.1, 2.05].map((x) => <Plaque key={x} lines={['ZAMZAM', 'زمزم']} position={[ZAMZAM[0] + x, MATAF_Y + 2.605, ZAMZAM[1] - 0.335]} width={2.4} />)}
      <InstLod name="bukit_safa" items={g.safa} />
      <InstLod name="bukit_marwah" items={g.marwah} />
      <InstLod name="tiang_masaa" items={g.tiang} />
      <ShowIf when={groundCeilShown}><InstLod name="plafon" items={g.ceil} /><InstLod name="lampu_hijau" items={g.lamps} /><InstLod name="lampu_masaa" items={g.pend} /><InstLod name="cincin_safa" items={g.safa} /></ShowIf>
      <InstLod name="dinding" items={g.inner} />
      <InstLod name="dinding_marwah" items={g.mwall} />
      <InstLod name="ambang" items={g.beams} />
      <InstLod name="pembatas" items={g.low} />
      <InstLod name="tanda_hijau" items={g.marks} />
      <MasaaUpper night={night} />
      <MasaaPintu night={night} />
      <SaiCrowd count={crowd} />
    </>
  )
}
