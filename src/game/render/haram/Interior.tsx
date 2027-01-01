'use client'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import * as THREE from 'three'
import { levelAt } from '../../config/fahd'
import { DECOR } from '../../data/haramDecor'
import { activeZones, sameZones, type ZoneId } from '../../config/haramZones'
import { LORONG, SEKAT, SIGN, aisleArches, hillGlass, prayerScreens, wheelPosts, zoneSet, type HangSign } from '../../data/haramInterior'
import { KERETA, PAGAR, brassFences, zamzamCarts } from '../../data/haramPerlengkapan'
import { playerPos } from '../../input/input'
import { useGame } from '../../state/store'
import { triTexture, papanPolosTexture } from '../textures'
import { HaramHallFloor } from './Decor'
import { INTERIOR_URL, InstLod, partsOf } from './InstLod'
import { ALAS, lantaiKilap, setKilapMalam } from './lantaiKilap'
import { placed } from './masaaModules'
import { HaramPerlengkapan } from './Perlengkapan'
import { HaramPrayerZones } from './PrayerZones'

/** tulisan papan gantung: satu bidang per muka, tepat di depan rangka `ih_papan` */
export function SignFaces({ s }: { s: HangSign }) {
  const tex = useMemo(() => [s.front, s.back].map((t) => (t ? triTexture(t) : null)), [s]), polos = papanPolosTexture()
  useEffect(() => () => tex.forEach((t) => t?.dispose()), [tex])
  return (
    <group position={s.p} rotation={[0, s.ry, 0]}>
      {/* muka tanpa tulisan tetap berbingkai dan berhias bintang, supaya tidak tampak seperti papan kosong */}
      {tex.map((t, i) => (
        <mesh key={i} position={[0, SIGN.h / 2, i ? -0.068 : 0.068]} rotation={[0, i ? Math.PI : 0, 0]}>
          <planeGeometry args={[SIGN.w - 0.16, SIGN.h - 0.1]} /><meshBasicMaterial map={t ?? polos} />
        </mesh>
      ))}
    </group>
  )
}

/** isi satu zona: lengkungan riwaq, balok, kepala tiang, plafon berpanel, lengkung lorong, sekat area wanita, papan tiga bahasa */
function Zone({ id }: { id: ZoneId }) {
  const g = useMemo(() => {
    const z = zoneSet(id)
    return { ...z, frames: z.signs.map((s) => ({ p: s.p, ry: s.ry })), glass: id === 'masaa' ? placed(hillGlass()) : [], posts: id === 'masaa' ? placed(wheelPosts()) : [] }
  }, [id])
  return (
    <>
      {g.arches.length > 0 && <InstLod name="ih_riwaq" items={g.arches} />}
      {g.arches5.length > 0 && <InstLod name="ih_riwaq5" items={g.arches5} />}
      {g.beams.length > 0 && <InstLod name="ih_balok" items={g.beams} />}
      {g.capitals.length > 0 && <InstLod name="ih_kepala" items={g.capitals} />}
      {g.capitals5.length > 0 && <InstLod name="ih_kepala5" items={g.capitals5} />}
      {g.coffers.length > 0 && <InstLod name="ih_plafon" items={g.coffers} />}
      {g.coffers5.length > 0 && <InstLod name="ih_plafon5" items={g.coffers5} />}
      {g.aisle.length > 0 && <InstLod name="ih_lorong" items={g.aisle} />}
      {g.screens.length > 0 && <InstLod name="ih_sekat" items={g.screens} />}
      {g.frames.length > 0 && <InstLod name="ih_papan" items={g.frames} />}
      {g.glass.length > 0 && <InstLod name="ih_kaca" items={g.glass} />}
      {g.posts.length > 0 && <InstLod name="ih_tonggak" items={g.posts} />}
      {g.signs.map((s) => <SignFaces key={s.id} s={s} />)}
    </>
  )
}

/** lantai atas sayap Raja Fahd di satu zona: lengkungan kisi 5 m, kapital, plafon berpanel, dan sisi dalam kubah */
function UpperZone({ id }: { id: ZoneId }) {
  const g = useMemo(() => zoneSet(id).up, [id])
  return (
    <>
      {g.arches.length > 0 && <InstLod name="ih_riwaq5a" items={g.arches} />}
      {g.capitals.length > 0 && <InstLod name="ih_kapital" items={g.capitals} />}
      {g.coffers.length > 0 && <InstLod name="ih_plafon5" items={g.coffers} />}
      {g.domes.length > 0 && <InstLod name="ih_kubah" items={g.domes} />}
    </>
  )
}

/** interior yang sudah terunduh: lantai memakai bahan ber-bake, lalu tiap zona di sekitar pemain dipasang */
function Loaded({ zones, night }: { zones: ZoneId[]; night: boolean }) {
  const { nodes, materials } = useGLTF(INTERIOR_URL)
  const mats = useMemo(() => {
    const lantai = (nama: string, petak: number) => {
      const m = partsOf(nodes, nama)[0].material as THREE.MeshStandardMaterial
      for (const t of [m.map, m.normalMap, m.roughnessMap, m.metalnessMap]) if (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / petak, 1 / petak); t.needsUpdate = true }
      // lantai permainan tidak membawa warna titik (cahaya lantai sudah ada di teksturnya)
      m.vertexColors = false; m.needsUpdate = true
      return m
    }
    // UV lantai bangunan lama adalah koordinat dunia dan teksturnya memuat dua petak tiang; UV lantai sayap berulang tiap 9 satuan per petak (geo.ts `fahdCapGeo`)
    return { floor: lantai('ih_lantai', 2 * DECOR.grid), wing: lantai('ih_lantai5', 9) }
  }, [nodes])
  // lantai marmer memantulkan lampu dan tiang, kecuali di kualitas Sangat ringan
  const quality = useGame((s) => s.quality), kilap = useMemo(() => ({ floor: lantaiKilap(mats.floor, quality), wing: lantaiKilap(mats.wing, quality, ALAS.sayap) }), [mats, quality])
  useEffect(() => () => { for (const k of ['floor', 'wing'] as const) if (kilap[k] !== mats[k]) kilap[k].dispose() }, [kilap, mats])
  useEffect(() => setKilapMalam(night), [night])
  // panel plafon dan bola lampu berpendar; lebih terang pada malam hari
  useEffect(() => {
    (materials.panel as THREE.MeshStandardMaterial).emissiveIntensity = night ? 1.25 : 0.8
    ;(materials.cahaya as THREE.MeshStandardMaterial).emissiveIntensity = night ? 1.9 : 1.1
  }, [materials, night])
  const ground = useRef<THREE.Group>(null), upper = useRef<THREE.Group>(null)
  // interior lantai dasar tidak digambar saat pemain berada di lantai atas atau atap, dan sebaliknya
  useFrame(() => { const up = playerPos.y >= 8.6; if (ground.current) ground.current.visible = !up; if (upper.current) upper.current.visible = up && levelAt(playerPos.y) < 2 })
  return (
    <>
      <HaramHallFloor baked={kilap} />
      <HaramPrayerZones woven />
      <group ref={ground}>{zones.map((id) => <Zone key={id} id={id} />)}</group>
      <group ref={upper} visible={false}>{zones.map((id) => <UpperZone key={id} id={id} />)}</group>
    </>
  )
}

/**
 * Interior Masjidil Haram, dimuat per zona (config/haramZones.ts). Selama pemain jauh dari bangunan, berkas interior tidak diunduh dan
 * lantai serta karpet digambar sederhana; begitu mendekat, berkas diunduh sekali, lalu hanya zona di sekitar pemain yang dipasang.
 */
export function HaramInterior({ night = false }: { night?: boolean }) {
  const [zones, setZones] = useState<ZoneId[]>([])
  const st = useRef({ zones, t: 1 })
  useFrame((_, dt) => {
    const s = st.current
    s.t += dt
    if (s.t < 0.4) return
    s.t = 0
    const next = activeZones(playerPos.x, playerPos.z, s.zones)
    if (!sameZones(next, s.zones)) { s.zones = next; setZones(next) }
  })
  const plain = <><HaramHallFloor /><HaramPrayerZones /></>
  return (
    <>
      <Suspense fallback={plain}>{zones.length ? <Loaded zones={zones} night={night} /> : plain}</Suspense>
      <Suspense fallback={null}>{zones.length > 0 && <HaramPerlengkapan zones={zones} night={night} />}</Suspense>
    </>
  )
}

/** tabrakan benda interior di bangunan utama: sekat area wanita, kereta wadah Zamzam, pagar kuningan, dan pilar lengkung lorong. Selalu ada, walaupun gambarnya baru dipasang saat zonanya dimuat */
export function HaramInteriorSolids() {
  const g = useMemo(() => ({ screens: prayerScreens(), aisle: aisleArches(), carts: zamzamCarts(), fences: brassFences() }), [])
  return (
    <RigidBody type="fixed" colliders={false}>
      {g.screens.map(({ p, ry = 0 }, i) => <CuboidCollider key={i} args={[SEKAT.w / 2, SEKAT.h / 2, SEKAT.d / 2 + 0.06]} position={[p[0], SEKAT.h / 2, p[2]]} rotation={[0, ry, 0]} />)}
      {g.fences.map(({ p, ry = 0 }, i) => <CuboidCollider key={`g${i}`} args={[PAGAR.w / 2, PAGAR.h / 2, 0.06]} position={[p[0], PAGAR.h / 2, p[2]]} rotation={[0, ry, 0]} />)}
      {g.carts.map(({ p, ry = 0 }, i) => <CuboidCollider key={`k${i}`} args={[KERETA.w / 2, KERETA.h / 2, KERETA.d / 2]} position={[p[0], KERETA.h / 2, p[2]]} rotation={[0, ry, 0]} />)}
      {g.aisle.flatMap(({ piers, ry = 0 }, i) => piers.map(([x, z], k) => <CuboidCollider key={`${i}-${k}`} args={[LORONG.pier / 2 + 0.14, 2.4, LORONG.depth / 2 + 0.2]} position={[x, 2.4, z]} rotation={[0, ry, 0]} />))}
    </RigidBody>
  )
}
