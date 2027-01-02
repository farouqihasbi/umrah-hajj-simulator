'use client'
import { useMemo } from 'react'
import { holesIn } from '../../config/haramStairs'
import { innerWells, roofWells } from '../../config/haramEscalators'
import { levelAt } from '../../config/fahd'
import { diLuarBangunan } from '../../config/ruangDasar'
import { playerPos } from '../../input/input'
import * as THREE from 'three'
import { CuboidCollider, CylinderCollider, RigidBody, TrimeshCollider } from '@react-three/rapier'
import { MAIN_TAKIK } from '../../config/haramGates'
import { HH, MAIN_EAST, RING_OUTER, domeBays, floor2OldColumns, ringPiers, ringRuns, upperWingCells } from '../../config/haram'
import { UPPER_Y } from '../../data/interior'
import { Plaque } from '../madinah/parts'
import { DECOR } from '../../data/haramDecor'
import { SAF_GAP, SLOT_GAP } from '../../config/haramPrayer'
import { KARPET } from '../../data/haramKarpet'
import { carpetTexture } from '../textures'
import { RELUNG, relungAtas } from '../../config/lantaiAtas'
import { DeretRelung, PelapisLantaiAtas } from './LantaiAtas'
import { HideWhenInside, hallBelow } from './Building'
import { ShowWhen, useCeilingMaterial } from './Decor'
import { capGeo, runBox } from './geo'
import { InstLod } from './InstLod'
import { WING_COL2, balconyRail, upperColumns, upperWingColumns } from './modules'

/**
 * Karpet lantai 2: petaknya melingkar dengan Ka'bah (titik 0, 0) sebagai pusat, dihitung per titik gambar karena lantainya satu bidang besar.
 * Tiap saf berisi petak dengan jumlah bulat. Turunan dihitung dari posisi, supaya batas saf dan sudut tidak bergaris (mipmap).
 */
function ringCarpet() {
  const m = new THREE.MeshStandardMaterial({ map: carpetTexture(KARPET.polos, 'rgba(255,236,170,.55)', SLOT_GAP, SAF_GAP), roughness: 0.9 })
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec2 vFloor;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vFloor = position.xz;')
    sh.fragmentShader = 'varying vec2 vFloor;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
  {
    vec2 p = vFloor, px = dFdx(p), py = dFdy(p);
    float r = length(p), row = floor(r / ${SAF_GAP.toFixed(2)}), n = floor(6.2831853 * (row + .5) * ${(SAF_GAP / SLOT_GAP).toFixed(5)}), k = n / 6.2831853;
    vec2 uvR = vec2(atan(-p.y, p.x) * k, r / ${SAF_GAP.toFixed(2)}), side = vec2(p.y, -p.x) * k / (r * r), out1 = p / (r * ${SAF_GAP.toFixed(2)});
    diffuseColor *= textureGrad(map, uvR, vec2(dot(px, side), dot(px, out1)), vec2(dot(py, side), dot(py, out1)));
  }`)
  }
  m.customProgramCacheKey = () => 'karpet-melingkar'
  return m
}

const STONE = '#d9d6cf'

/**
 * Lantai 2 bangunan utama Masjidil Haram: pelat lantai yang bisa dipijak di seluruh bangunan (di luar cincin teras), deret lengkung
 * sungguhan di sepanjang sisi yang menghadap Mataf (jalan masuk dari teras; di sisi timur menjadi balkon berpagar), tiang, dan karpet.
 * Di sayap Raja Fahd tiangnya mengikuti kisi 5 m lantai dasar (config/haram.ts `upperWingCells`), dengan tiga petak kubah yang terbuka ke atas.
 * Di bangunan lama tata ruang, kisi tiang dan warna karpet adalah rancangan permainan (interpretatif), bukan denah lantai atas yang sebenarnya.
 * Plafon berpanel hanya menghadap ke bawah (satu sisi), jadi kamera yang berada di atasnya tetap melihat ke dalam; atap di atasnya
 * tetap disembunyikan selama pemain berada di ruang ini.
 */
const tertutup = (x: number, z: number) => hallBelow(x, z) || diLuarBangunan(x, playerPos.y, z)
export function HaramFloor2({ night = false }: { night?: boolean }) {
  const g = useMemo(() => {
    const shape = new THREE.Shape(MAIN_TAKIK.map(([x, z]) => new THREE.Vector2(x, -z)))
    shape.holes.push(new THREE.Path(RING_OUTER.map(([x, z]) => new THREE.Vector2(x, -z))))
    // lubang tempat ramp dan eskalator dalam muncul di lantai 2
    for (const h of [...holesIn('lantai2'), ...innerWells()]) shape.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))))
    const slabGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, UPPER_Y - 0.6, 0).toNonIndexed()
    const v = new Float32Array(slabGeo.attributes.position.array), idx = new Uint32Array(v.length / 3).map((_, i) => i)
    const { balcony } = ringRuns()
    const cols = floor2OldColumns(), wing = upperWingCells().map((c) => c.p)
    return {
      slab: [v, idx] as [Float32Array, Uint32Array],
      top: capGeo(MAIN_TAKIK, [RING_OUTER, ...holesIn('lantai2'), ...innerWells()], UPPER_Y + 0.01),
      columns: upperColumns(), wingColumns: upperWingColumns(), rail: balconyRail(),
      piers: ringPiers(), tutup: relungAtas.tutup.map((t) => runBox([t.a, t.b])), balcony: balcony.map(runBox),
      cols, wing,
      // plafon terbuka di tiga petak kubah sayap Raja Fahd; sisi dalam kubahnya digambar bersama interior (render/haram/Interior.tsx)
      ceil: capGeo(MAIN_TAKIK, [RING_OUTER, ...domeBays(), ...roofWells()], DECOR.ceil2, false),
    }
  }, [])
  const ceilMat = useCeilingMaterial(night)
  const carpet = useMemo(ringCarpet, [])
  const east = runBox(MAIN_EAST)
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <TrimeshCollider args={g.slab} />
        {/* kaki lengkung dan tiang: tabrakan silinder sederhana */}
        {g.piers.map(([x, z], i) => <CylinderCollider key={`p${i}`} args={[3, 1]} position={[x, UPPER_Y + 3, z]} />)}
        {/* pilaster dan petak berjendela di deret relung (config/lantaiAtas.ts) */}
        {relungAtas.pilaster.map(({ p: [x, z], ry }, i) => <CuboidCollider key={`l${i}`} args={[RELUNG.pilaster, 2, RELUNG.dalam]} position={[x, UPPER_Y + 2, z]} rotation={[0, ry, 0]} />)}
        {g.tutup.map((b, i) => <CuboidCollider key={`t${i}`} args={[b.half, 2, 0.32]} position={[b.x, UPPER_Y + 2, b.z]} rotation={[0, b.ry, 0]} />)}
        {g.cols.map(([x, z], i) => <CylinderCollider key={`c${i}`} args={[3, 0.8]} position={[x, UPPER_Y + 3, z]} />)}
        {g.wing.map(([x, z], i) => <CylinderCollider key={`w${i}`} args={[3, WING_COL2 + 0.12]} position={[x, UPPER_Y + 3, z]} />)}
        {/* pagar balkon di sisi timur dan dinding penutup ke arah Mas'a */}
        {g.balcony.map((b, i) => <CuboidCollider key={`b${i}`} args={[b.half, 1.1, 0.3]} position={[b.x, UPPER_Y + 1.1, b.z]} rotation={[0, b.ry, 0]} />)}
        <CuboidCollider args={[east.half, (HH.main - UPPER_Y) / 2, 0.4]} position={[east.x, (HH.main + UPPER_Y) / 2, east.z]} rotation={[0, east.ry, 0]} />
      </RigidBody>
      {/* semua tampilan lantai 2 disembunyikan saat pemain di lantai dasar di bawah atap, supaya kamera tetap melihat ke dalam, dan saat di pelataran di balik dindingnya */}
      <HideWhenInside inside={tertutup}>
        <mesh geometry={g.top} material={carpet} receiveShadow />
        <DeretRelung />
        <InstLod name="pagar" items={g.rail} />
        {/* tiangnya tertutup pelat atap bagi pemain yang berdiri di atap */}
        <ShowWhen when={(y) => levelAt(y) < 2}><InstLod name="tiang2" items={g.columns} far={130} /></ShowWhen>
        {/* pelapis dinding dalam dan kepala tiang: hanya terlihat dari lantai atas dan teras */}
        <ShowWhen when={(y) => y >= 8.6 && levelAt(y) < 2}><PelapisLantaiAtas tiang={g.columns} /></ShowWhen>
        {/* tiang lantai atas sayap tertutup dinding dan atap dari luar, jadi hanya digambar selama pemain berada di lantai atas atau teras */}
        <ShowWhen when={(y) => y >= 8.6 && levelAt(y) < 2}><InstLod name="tiang2" items={g.wingColumns} far={130} /></ShowWhen>
        <mesh position={[east.x, (HH.main + UPPER_Y) / 2, east.z]} rotation={[0, east.ry, 0]}><boxGeometry args={[east.half * 2, HH.main - UPPER_Y, 0.8]} /><meshStandardMaterial color={STONE} roughness={0.5} /></mesh>
        <mesh geometry={g.ceil} material={ceilMat} />
        <Plaque lines={['LANTAI 2 · RUANG SHALAT']} position={[-103.5, UPPER_Y + 4.2, 7]} ry={-Math.PI / 2 - 0.2} width={8} />
      </HideWhenInside>
    </>
  )
}
