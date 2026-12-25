'use client'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import type * as THREE from 'three'
import type { ZoneId } from '../../config/haramZones'
import { zoneSet } from '../../data/haramInterior'
import { equipSet, upperLamps } from '../../data/haramPerlengkapan'
import { playerPos } from '../../input/input'
import { useGame } from '../../state/store'
import { InstLod, PERLENGKAPAN_URL } from './InstLod'

/** putaran kipas (radian); satu nilai untuk semua kipas, dihitung di GPU supaya instance-nya tidak ditulis ulang tiap gambar */
const spin = { value: 0 }
/** satu putaran per 1,4 detik: terlihat berputar tanpa berkedip di 30 FPS */
const SPEED = (2 * Math.PI) / 1.4
function spinning(m: THREE.Material) {
  if (m.userData.spin) return
  m.userData.spin = true; m.userData.noBrick = true
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSpin = spin
    sh.vertexShader = 'uniform float uSpin;\nvec3 putar(vec3 q) { float a = uSpin, c = cos(a), s = sin(a); return vec3(q.x * c + q.z * s, q.y, q.z * c - q.x * s); }\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  objectNormal = putar(objectNormal);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed = putar(transformed);')
  }
  m.customProgramCacheKey = () => 'kipas'
  m.needsUpdate = true
}

/** plafon berceruk satu zona, di lantai dasar atau lantai atas */
function Ceiling({ id, top = false }: { id: ZoneId; top?: boolean }) {
  const g = useMemo(() => { const z = zoneSet(id); return top ? { a: z.up.old, b: z.up.coffers } : { a: z.coffers, b: z.coffers5 } }, [id, top])
  return <>{g.a.length > 0 && <InstLod name="pl_plafon" items={g.a} />}{g.b.length > 0 && <InstLod name="pl_plafon5" items={g.b} />}</>
}
function Zone({ id }: { id: ZoneId }) {
  const g = useMemo(() => equipSet(id), [id])
  return (
    <>
      {g.lamps.length > 0 && <InstLod name="pl_lampu" items={g.lamps} shadow={false} />}
      {g.fans.length > 0 && <InstLod name="pl_kipas" items={g.fans} />}
      {g.racks.length > 0 && <InstLod name="pl_rak" items={g.racks} />}
      {g.carts.length > 0 && <InstLod name="pl_kereta" items={g.carts} />}
      {g.fences.length > 0 && <InstLod name="pl_pagar" items={g.fences} />}
    </>
  )
}

/** lampu gantung cincin di lorong dan lantai atas, kipas plafon, rak mushaf di tiang, kereta wadah Zamzam, dan pagar kuningan di zona sekitar pemain. Isi lantai dasar hanya digambar selama pemain di sana; kaca lampu lebih terang pada malam hari */
export function HaramPerlengkapan({ zones, night = false }: { zones: ZoneId[]; night?: boolean }) {
  const { materials } = useGLTF(PERLENGKAPAN_URL), group = useRef<THREE.Group>(null), upper = useRef<THREE.Group>(null), attic = useRef<THREE.Group>(null), top = useMemo(upperLamps, [])
  useEffect(() => { (materials.nyala as THREE.MeshStandardMaterial).emissiveIntensity = night ? 1.15 : 0.7; (materials.plafon as THREE.MeshStandardMaterial).emissiveIntensity = night ? 1.1 : 0.95 }, [materials, night])
  useMemo(() => spinning(materials.bilah), [materials])
  useFrame((_, dt) => {
    if (group.current) group.current.visible = playerPos.y < 8.6
    if (attic.current) attic.current.visible = playerPos.y >= 8.6
    if (upper.current) upper.current.visible = playerPos.y > 3
    // Sangat ringan: kipas diam
    if (useGame.getState().quality !== 'lite') spin.value = (spin.value + Math.min(dt, 0.1) * SPEED) % (2 * Math.PI)
  })
  return (
    <>
      <group ref={group}>{zones.map((id) => <Zone key={id} id={id} />)}{zones.map((id) => <Ceiling key={`p${id}`} id={id} />)}</group>
      <group ref={attic} visible={false}>{zones.map((id) => <Ceiling key={id} id={id} top />)}</group>
      <group ref={upper}><InstLod name="pl_lampu" items={top} shadow={false} /></group>
    </>
  )
}
