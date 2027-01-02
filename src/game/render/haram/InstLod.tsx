'use client'
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { useGame } from '../../state/store'
import { fitMaterial, fitTexture } from '../hemat'
import { ABRAJ_MODULES, type AbrajModName } from '../abrajModules'
import { MASYAIR_MODULES, type MasyairModName } from '../masyair/modules'
import { assetUrl } from '../../config/build'
import { LAYANAN_MODULES, type LayananModName } from '../transit/layananModules'
import { NABAWI_LUAR_MODULES, NABAWI_MODULES, type NabawiLuarModName, type NabawiModName } from '../madinah/nabawiModules'
import { NABAWI_DALAM_MODULES, type NabawiDalamModName } from '../madinah/nabawiDalamModules'
import { QUBA_DALAM_MODULES, QUBA_MODULES, type QubaModName } from '../madinah/qubaModules'
import type { QdName } from '../madinah/qubaDalamGeo'
import { INTERIOR_MODULES, type InteriorModName } from './interiorModules'
import { PERLENGKAPAN_MODULES, type PerlengkapanModName } from './perlengkapanModules'
import { ATAP_MODULES, type AtapModName } from './atapModules'
import { ATAP_ABDULLAH_MODULES, type AtapAbdullahModName } from './atapAbdullah'
import { LANTAI_MATAF_MODULES, type LantaiMatafModName } from './lantaiMatafModules'
import { PERLUASAN_MODULES, type PerluasanModName } from './perluasanModules'
import { VERTIKAL_MODULES, type VertikalModName } from './vertikalModules'
import { FASAD_MODULES, type FasadModName } from './fasadModules'
import { MASAA_MODULES, type MasaaModName } from './masaaModules'
import { MODULES, type Mod, type ModName, type ModSpec } from './modules'

export const MASJID_URL = assetUrl('/assets/buildings/masjid.glb'), MASAA_URL = assetUrl('/assets/buildings/masaa.glb'), MASYAIR_URL = assetUrl('/assets/buildings/masyair.glb'), NABAWI_URL = assetUrl('/assets/buildings/nabawi.glb'), LAYANAN_URL = assetUrl('/assets/buildings/layanan.glb')
/** interior Masjidil Haram: TIDAK dimuat di awal; baru diunduh saat pemain mendekati bangunan (render/haram/Interior.tsx) */
export const INTERIOR_URL = assetUrl('/assets/buildings/interior_haram.glb')
/** lampu gantung, kipas, rak mushaf, kereta wadah Zamzam dan pagar: diunduh bersama interior, tetapi interior tidak menunggunya */
export const PERLENGKAPAN_URL = assetUrl('/assets/buildings/perlengkapan_haram.glb')
/** lift, tangga dan eskalator Masjidil Haram: diunduh setelah kawasan Haram tampil, tidak menahan muatan awal (render/haram/Vertikal.tsx) */
export const VERTIKAL_URL = assetUrl('/assets/buildings/vertikal_haram.glb')
/** fasad luar dan portal gerbang bangunan utama: diunduh setelah kawasan Haram tampil (render/haram/Fasad.tsx) */
export const FASAD_URL = assetUrl('/assets/buildings/fasad_haram.glb')
/** penaungan, kereta golf dan loket di atap Masjidil Haram: diunduh setelah kawasan Haram tampil (render/haram/Atap.tsx) */
export const ATAP_URL = assetUrl('/assets/buildings/atap_haram.glb')
/** bangunan di atas atap Perluasan Raja Abdullah: diunduh setelah kawasan Haram tampil (render/haram/Perluasan.tsx) */
export const ATAP_ABDULLAH_URL = assetUrl('/assets/buildings/atap_abdullah.glb')
/** tiang, deret lengkung dan dinding lorong lantai Mataf: diunduh setelah kawasan Haram tampil (render/haram/LantaiMataf.tsx) */
export const LANTAI_MATAF_URL = assetUrl('/assets/buildings/lantai_mataf.glb')
/** interior Perluasan Raja Abdullah: baru diunduh saat pemain mendekati gedungnya (render/haram/Perluasan.tsx) */
export const PERLUASAN_URL = assetUrl('/assets/buildings/abdullah.glb')
/** interior dan atap Masjid Quba: baru diunduh saat pemain mendekati kawasannya (render/madinah/Quba.tsx) */
export const QUBA_URL = assetUrl('/assets/buildings/quba.glb')
/** dinding, gerbang dan menara luar Masjid Nabawi (tools/blender/build_nabawi_luar.py) */
export const NABAWI_LUAR_URL = assetUrl('/assets/buildings/nabawi_luar.glb')
/** interior Masjid Nabawi: baru diunduh saat pemain mendekati masjidnya (render/madinah/NabawiDalam.tsx) */
export const NABAWI_DALAM_URL = assetUrl('/assets/buildings/nabawi_dalam.glb')
/** Abraj Al-Bait: tidak menahan muatan awal; dimuat setelah kawasan Haram tampil (render/Abraj.tsx) */
export const ABRAJ_URL = assetUrl('/assets/buildings/abraj.glb')
export type AnyMod = AtapAbdullahModName | FasadModName | AbrajModName | ModName | MasaaModName | MasyairModName | NabawiModName | NabawiLuarModName | LayananModName | InteriorModName | PerlengkapanModName | VertikalModName | AtapModName | LantaiMatafModName | PerluasanModName | QubaModName | QdName | NabawiDalamModName
const ALL: Record<AnyMod, ModSpec> = { ...ATAP_ABDULLAH_MODULES, ...ABRAJ_MODULES, ...FASAD_MODULES, ...MODULES, ...MASAA_MODULES, ...MASYAIR_MODULES, ...NABAWI_MODULES, ...NABAWI_LUAR_MODULES, ...LAYANAN_MODULES, ...INTERIOR_MODULES, ...PERLENGKAPAN_MODULES, ...VERTIKAL_MODULES, ...ATAP_MODULES, ...LANTAI_MATAF_MODULES, ...PERLUASAN_MODULES, ...QUBA_MODULES, ...QUBA_DALAM_MODULES, ...NABAWI_DALAM_MODULES }
const urlOf = (name: AnyMod) => (name in NABAWI_LUAR_MODULES ? NABAWI_LUAR_URL : name in ATAP_ABDULLAH_MODULES ? ATAP_ABDULLAH_URL : name in FASAD_MODULES ? FASAD_URL : name in PERLUASAN_MODULES ? PERLUASAN_URL : name in LANTAI_MATAF_MODULES ? LANTAI_MATAF_URL : name in ATAP_MODULES ? ATAP_URL : name in VERTIKAL_MODULES ? VERTIKAL_URL : name in QUBA_MODULES || name in QUBA_DALAM_MODULES ? QUBA_URL : name in NABAWI_DALAM_MODULES ? NABAWI_DALAM_URL : name in ABRAJ_MODULES ? ABRAJ_URL : name in INTERIOR_MODULES ? INTERIOR_URL : name in PERLENGKAPAN_MODULES ? PERLENGKAPAN_URL : name in NABAWI_MODULES ? NABAWI_URL : name in LAYANAN_MODULES ? LAYANAN_URL : name in MASYAIR_MODULES ? MASYAIR_URL : name in MASAA_MODULES ? MASAA_URL : MASJID_URL)
/** bahan tembus pandang dan lampu tidak menjatuhkan bayangan */
const NO_CAST = new Set(['kaca', 'lampu_hijau'])
const FACTOR = { lite: 0.4, low: 0.6, medium: 1, high: 1.4 } as const
/** benda yang menjatuhkan bayangan tetap digambar di sekitar kamera walaupun di luar pandangan */
const SHADOW_NEAR = 60
/** lewat jarak ini (ditambah dua kali jari-jari bendanya) bayangan tidak sampai ke petak bayangan 140 × 140 m di sekitar pemain, juga saat matahari rendah; bendanya tidak digambar lagi di peta bayangan */
export const SHADOW_FAR = 160

/** mesh-mesh satu simpul model (satu per bahan) */
export function partsOf(nodes: Record<string, THREE.Object3D>, name: string) {
  const out: THREE.Mesh[] = []
  nodes[name].traverse((o) => { if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh) })
  for (const m of out) {
    const mat = m.material as THREE.MeshStandardMaterial
    if (mat.name !== 'marmer' && mat.name !== 'ab_batu') mat.userData.noBrick = true
    for (const t of [mat.map, mat.normalMap, mat.roughnessMap, mat.metalnessMap, mat.emissiveMap]) fitTexture(t)
    fitMaterial(mat, useGame.getState().quality === 'lite')
  }
  return out
}

/** terang lampu modul (bahan `cahaya` dipakai bersama semua modul) */
export function useMasjidLight(night: boolean) {
  const { materials } = useGLTF(MASJID_URL)
  useEffect(() => { for (const n of ['ornamen', 'marmer', 'pasir']) { const m = materials[n] as THREE.MeshStandardMaterial; if (!m.userData.sorot) { m.userData.sorot = 0.42; m.needsUpdate = true } } }, [materials])
  useEffect(() => { (materials.cahaya as THREE.MeshStandardMaterial).emissiveIntensity = night ? 1.7 : 0.8 }, [materials, night])
}

/** malam di Abraj Al-Bait: jendela, kaca dan muka jam menyala; siang mati */
export function useAbrajLight(night: boolean) {
  const { materials } = useGLTF(ABRAJ_URL)
  useEffect(() => {
    for (const m of Object.values(materials) as THREE.MeshStandardMaterial[]) {
      // batu polos ikut disorot lampu lembut supaya tidak hitam di samping dinding bertekstur
      if (m.name === 'ab_batu' || m.name === 'ab_tenda') m.emissive.set(m.name === 'ab_batu' ? '#3a3122' : '#4a4a46')
      if (m.emissiveMap || m.name.startsWith('ab_') && m.name !== 'ab_emas') m.emissiveIntensity = !night ? 0 : m.name === 'ab_kaca' ? 0.45 : m.name === 't_jam_muka' ? 0.95 : 1
    }
  }, [materials, night])
}

/** kubah dan benda dalam Masjid Nabawi, dan Bir Ali: malam disorot lampu hangat (lampunya sendiri ada di `useNabawiLuarLight`) */
export function useNabawiLight(night: boolean) {
  const { materials } = useGLTF(NABAWI_URL)
  useEffect(() => {
    // malam: bangunan disorot lampu dari bawah, didekati dengan pancaran tipis berwarna hangat
    const m = materials.nabawi as THREE.MeshStandardMaterial
    m.emissiveMap = m.map; m.emissive.set('#ffe0ae'); m.emissiveIntensity = night ? 0.3 : 0; m.needsUpdate = true
  }, [materials, night])
}
/** dinding, gerbang dan menara luar Masjid Nabawi: malam disorot lampu putih hangat dari bawah */
export function useNabawiLuarLight(night: boolean) {
  const { materials } = useGLTF(NABAWI_LUAR_URL)
  useEffect(() => {
    const { cahaya, nb_luar: m } = materials as Record<string, THREE.MeshStandardMaterial>
    cahaya.emissiveIntensity = night ? 1.7 : 0.7; m.emissiveMap = m.map; m.emissive.set('#fff0d8'); m.emissiveIntensity = night ? 0.42 : 0.12; m.needsUpdate = true
  }, [materials, night])
}
/** Masjid Quba: jendela kubah yang menyala, bayangan kubahnya, dan pantulan lampu di malam hari */
export function useQubaLight(night: boolean) {
  const { materials } = useGLTF(QUBA_URL)
  useEffect(() => {
    const { cahaya, quba } = materials as Record<string, THREE.MeshStandardMaterial>
    cahaya.emissiveIntensity = night ? 1.7 : 0.9
    // kubahnya terbuka di bawah: tanpa DoubleSide matahari menembus sisi depannya
    quba.shadowSide = THREE.DoubleSide
    // malam: pantulan lampu di sisi yang membelakangi cahaya, seperti Masjid Nabawi
    quba.emissiveMap = quba.map; quba.emissive.set('#ffe0ae'); quba.emissiveIntensity = night ? 0.18 : 0; quba.needsUpdate = true
  }, [materials, night])
}
/** interior Masjid Nabawi: lampu, dan pantulan cahaya hangat dari ribuan lampunya (ruangnya terang siang dan malam) */
export function useNabawiDalamLight(night: boolean) {
  const { materials } = useGLTF(NABAWI_DALAM_URL)
  useEffect(() => {
    const { cahaya, dalam, raudhah, jendela } = materials as Record<string, THREE.MeshStandardMaterial>
    cahaya.emissiveIntensity = night ? 1.7 : 1.1
    // jendela kisi di bawah kubah geser: siang terang oleh langit, malam redup
    jendela.emissiveMap = jendela.map; jendela.emissive.set(night ? '#ffe6c0' : '#f2f7ff'); jendela.emissiveIntensity = night ? 0.25 : 0.95; jendela.needsUpdate = true
    // kubah dan plafonnya satu sisi: tanpa DoubleSide matahari menembus dari atas
    for (const m of [dalam, raudhah]) { m.shadowSide = THREE.DoubleSide; m.emissiveMap = m.map; m.emissive.set('#ffe6c0'); m.emissiveIntensity = night ? 0.3 : 0.12; m.needsUpdate = true }
  }, [materials, night])
}
/** interior Perluasan Raja Abdullah: lampu, dan pantulan cahaya hangat ke seluruh permukaannya */
export function usePerluasanLight(night: boolean) {
  const { materials } = useGLTF(PERLUASAN_URL)
  useEffect(() => {
    const { cahaya, abdullah } = materials as Record<string, THREE.MeshStandardMaterial>
    cahaya.emissiveIntensity = night ? 1.7 : 1.1
    abdullah.emissiveMap = abdullah.map; abdullah.emissive.set('#ffe6c0'); abdullah.emissiveIntensity = night ? 0.3 : 0.14; abdullah.needsUpdate = true
  }, [materials, night])
}
export function useLayananLight(night: boolean) {
  const { materials } = useGLTF(LAYANAN_URL)
  useEffect(() => {
    (materials.cahaya as THREE.MeshStandardMaterial).emissiveIntensity = night ? 1.6 : 0.8
    const w = materials.jendela_hotel as THREE.MeshStandardMaterial
    w.emissiveMap = w.map; w.emissive.set('#ffd9a0'); w.emissiveIntensity = night ? 2.4 : 0; w.needsUpdate = true
  }, [materials, night])
}

let _bata: THREE.MeshStandardMaterial | null = null
/** bata jingga serambi Utsmani menurut gambar acuan (F12); satu salinan bahan `pasir` yang dirona, tetap disorot lampu di malam hari */
function bataJingga(m: THREE.MeshStandardMaterial) {
  if (m.name !== 'pasir') return m
  if (!_bata) { _bata = m.clone(); _bata.color.setRGB(1.5, 1.2, 1.07); _bata.userData = { ...m.userData, sorot: 0.42 } }
  return _bata
}
/**
 * Banyak modul yang sama dengan tiga tingkat detail PER BENDA: setiap kali kamera bergerak, tiap benda dimasukkan ke tingkat menurut
 * jaraknya dan yang di luar pandangan tidak digambar. Satu panggilan gambar per bahan per tingkat yang terpakai.
 */
export function InstLod({ name, items, bentuk, shadow = false, far: farProp, tutup, geserZ, bata = false, ringkas }: { /** selagi benar, bentuk terinci tidak dipakai walau dekat (misalnya bila hanya punggungnya yang terlihat) */ ringkas?: (x: number, y: number, z: number) => boolean; name: AnyMod; items: Mod[]; /** bentuk yang digambar lewat kode, satu daftar mesh per tingkat; menggantikan isi berkas modelnya */ bentuk?: THREE.Mesh[][]; shadow?: boolean; /** batas jarak gambar khusus pemakaian ini (menggantikan `far` modulnya) */ far?: number; /** pergeseran seluruh benda ke arah z (m) yang boleh berubah tiap bingkai, misalnya kubah geser */ geserZ?: { current: number }; /** bahan `pasir` dirona menjadi bata jingga (serambi Utsmani) */ bata?: boolean; /** dipanggil sekali tiap kamera bergerak; hasilnya memutuskan benda berjari-jari r di (x, z) terlihat atau tertutup dinding. null = tidak ada yang tertutup */ tutup?: (c: THREE.Vector3) => ((x: number, z: number, r: number) => boolean) | null }) {
  const { nodes } = useGLTF(urlOf(name))
  const quality = useGame((s) => s.quality)
  const g = useMemo(() => {
    const spec = ALL[name], M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3()
    const mats = new Float32Array(items.length * 16), balls = new Float32Array(items.length * 4)
    items.forEach((it, i) => {
      const s = it.s ?? [1, 1, 1]
      M.compose(P.set(...it.p), q.setFromAxisAngle(Y, it.ry ?? 0), S.set(...s)); if (it.k) M.elements[9] += it.k * s[2]; M.toArray(mats, i * 16)
      balls.set([it.p[0], it.p[1] + spec.cy * s[1], it.p[2], spec.r * Math.max(...s) + 1], i * 4)
    })
    const levels = [0, 1, 2].map((l) => (bentuk?.[l] ?? partsOf(nodes, `${name}_lod${l}`)).map((m) => {
      const im = new THREE.InstancedMesh(m.geometry, bata ? bataJingga(m.material as THREE.MeshStandardMaterial) : m.material, items.length)
      im.name = `${name}:${l}` // untuk rincian beban (tools/browser-test/haram/rincian.js)
      im.castShadow = shadow && !NO_CAST.has((m.material as THREE.Material).name); im.receiveShadow = true; im.frustumCulled = false; im.visible = false; im.matrixAutoUpdate = false
      return im
    }))
    const group = new THREE.Group(); group.matrixAutoUpdate = false; levels.flat().forEach((im) => group.add(im))
    return { mats, balls, levels, group, dz: 0, last: new THREE.Matrix4().makeScale(0, 0, 0) }
  }, [nodes, name, items, bentuk, shadow, bata])
  useEffect(() => () => { g.levels.flat().forEach((im) => im.dispose()) }, [g])
  const tmp = useMemo(() => ({ f: new THREE.Frustum(), m: new THREE.Matrix4(), s: new THREE.Sphere(), q: '' }), [])
  useFrame(({ camera }) => {
    camera.updateMatrixWorld()
    tmp.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    const dz = geserZ?.current ?? 0
    if (tmp.q === quality && dz === g.dz && tmp.m.elements.every((v, i) => Math.abs(v - g.last.elements[i]) < 1e-4)) return
    if (dz !== g.dz) { g.dz = dz; g.group.position.z = dz; g.group.updateMatrix() }
    tmp.q = quality; g.last.copy(tmp.m); tmp.f.setFromProjectionMatrix(tmp.m)
    const c = camera.position, k = FACTOR[quality], scale = items[0]?.s?.[1] ?? 1
    // kubah diperbesar lewat skala, jadi jarak pergantiannya ikut membesar
    const [d1, d2] = ALL[name].lod.map((d) => d * k * (name.startsWith('kubah') ? scale : 1)), n = [0, 0, 0], dekat = [Infinity, Infinity, Infinity], far = farProp ?? ALL[name].far ?? Infinity, seen = tutup?.(c), min = ringkas?.(c.x, c.y, c.z) ? 1 : 0
    for (let i = 0; i < items.length; i++) {
      const o = i * 4, x = g.balls[o], y = g.balls[o + 1], z = g.balls[o + 2] + dz
      const d = Math.hypot(x - c.x, name.startsWith('menara') ? 0 : y - c.y, z - c.z)
      if (d > far || (seen && !seen(x, z, g.balls[o + 3]))) continue
      if (!(shadow && d < SHADOW_NEAR) && !tmp.f.intersectsSphere(tmp.s.set(tmp.s.center.set(x, y, z), g.balls[o + 3]))) continue
      const l = Math.max(min, d < d1 ? 0 : d < d2 ? 1 : 2), at = n[l]++ * 16
      dekat[l] = Math.min(dekat[l], d - 2 * g.balls[o + 3])
      for (const im of g.levels[l]) for (let e = 0; e < 16; e++) im.instanceMatrix.array[at + e] = g.mats[i * 16 + e]
    }
    g.levels.forEach((ims, l) => ims.forEach((im) => {
      im.count = n[l]; im.visible = n[l] > 0
      if (shadow) im.castShadow = dekat[l] < SHADOW_FAR && !NO_CAST.has((im.material as THREE.Material).name)
      if (n[l]) { im.instanceMatrix.clearUpdateRanges(); im.instanceMatrix.addUpdateRange(0, n[l] * 16); im.instanceMatrix.needsUpdate = true }
    }))
  })
  return <primitive object={g.group} />
}
