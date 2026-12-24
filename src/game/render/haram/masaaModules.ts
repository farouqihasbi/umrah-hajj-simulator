import { FASAD_H, GATES, HH, type Pt } from '../../config/haram'
import { MASAA, MASAA_ANGLE, MASAA_MID_X, ZAMZAM, fromMasaa, toMasaa } from '../../config/world'
import { FACILITIES } from '../../data/haramFacilities'
import { FASAD_W, along, type Mod, type ModSpec } from './modules'

/** Penataan modul Mas'a (public/assets/buildings/masaa.glb, tools/blender/build_tahap3.py) dalam KERANGKA LOKAL Mas'a (config/world.ts). Data murni; tabrakan ada di render/Masaa.tsx. */
export type MasaaModName = 'bukit_safa' | 'bukit_marwah' | 'tiang_masaa' | 'plafon' | 'dinding' | 'pembatas' | 'lampu_hijau' | 'tanda_hijau' | 'zamzam'
export const MASAA_MODULES: Record<MasaaModName, ModSpec> = {
  bukit_safa: { lod: [32, 90], r: 19.8, cy: 1.5 }, bukit_marwah: { lod: [32, 90], r: 19.8, cy: 1.2 },
  tiang_masaa: { lod: [16, 45], r: 5.8, cy: 5.6 }, plafon: { lod: [26, 90], r: 20.6, cy: 11.75 }, dinding: { lod: [22, 60], r: 7.2, cy: 5.9 },
  pembatas: { lod: [14, 40], r: 2.4, cy: 0.7 }, lampu_hijau: { lod: [20, 60], r: 18.5, cy: 11.25 }, tanda_hijau: { lod: [14, 40], r: 3.6, cy: 3.5 }, zamzam: { lod: [9, 26], r: 2.7, cy: 1.6 },
}
/** modul dari kerangka lokal Mas'a ke dunia; `InstLod` menghitung jarak dan pandangan dalam koordinat dunia */
export const placed = (mods: Mod[]): Mod[] => mods.map((m) => { const [x, z] = fromMasaa(m.p[0], m.p[2]); return { ...m, p: [x, m.p[1], z], ry: (m.ry ?? 0) + MASAA_ANGLE } })
/** dinding ujung 10 m di belakang titik Safa dan Marwah */
export const Z_SOUTH = MASAA.safaZ + 10, Z_NORTH = MASAA.marwahZ - 10
/** tinggi ruang Mas'a 11,75 m (docs/UKURAN.md); balok plafon turun 0,6 m sampai kepala tiang */
export const CEIL_H = 11.75, BAY_Z = 8
/** batas utara bangunan utama: di utaranya sisi barat Mas'a adalah dinding luar */
export const WEST_END = -153
const X1 = MASAA.x1 + 0.5, X0 = MASAA.x0 - 0.5
const GATE_Z = GATES.filter((g) => g.on === 'masaa').map((g) => toMasaa(...g.pos)[1]).sort((a, b) => a - b)

/** dinding penuh: sisi timur dengan bukaan gerbang, kedua ujung, dan sisi barat di utara bangunan utama */
export function shellRuns(): [Pt, Pt][] {
  const out: [Pt, Pt][] = []
  let z = Z_NORTH - 0.5
  for (const g of GATE_Z) { out.push([[X1, z], [X1, g - 5]]); z = g + 5 }
  out.push([[X1, z], [X1, Z_SOUTH + 0.5]], [[X0, Z_NORTH - 0.5], [X1, Z_NORTH - 0.5]], [[X0, Z_SOUTH + 0.5], [X1, Z_SOUTH + 0.5]], [[X0, Z_NORTH - 0.5], [X0, WEST_END]])
  return out
}
/** pita emas dinding dalam, setinggi kepala tiang (sama dengan modul `dinding`) */
export const BAND: [number, number] = [CEIL_H - 1.3, CEIL_H - 0.85]
/** ambang di atas bukaan ke ruang masjid: dari plafon ruang masjid (HH.ceil) sampai plafon Mas'a, di muka dalam dinding lantai atas */
export const fasciaRuns = (d = 0.5): [Pt, Pt][] => [[[MASAA.x0 + d, WEST_END], [MASAA.x0 + d, Z_SOUTH + 0.5]]]
/** dinding barat di atas atap bangunan utama */
export const upperRuns = (): [Pt, Pt][] => [[[X0, WEST_END], [X0, Z_SOUTH + 0.5]]]
const BOX: Pt[] = [[X0, Z_NORTH - 0.5], [X1, Z_NORTH - 0.5], [X1, Z_SOUTH + 0.5], [X0, Z_SOUTH + 0.5]]

/** tiang tepi tiap 8 m; tidak ada tiang di depan bukaan gerbang dan di celah masuk dari pelataran */
export function edgeColumns(): Mod[] {
  const out: Mod[] = []
  for (let z = Z_NORTH + 6; z < Z_SOUTH - 9; z += BAY_Z) {
    if (Math.abs(z) >= 6) out.push({ p: [MASAA.x0 + 0.9, 0, z] })
    if (!GATE_Z.some((g) => Math.abs(g - z) < 6)) out.push({ p: [MASAA.x1 - 0.9, 0, z] })
  }
  return out
}
/** plafon di antara tiang; petak ujung dipendekkan supaya berhenti tepat di dinding */
export function ceiling(): Mod[] {
  const out: Mod[] = [], first = Z_NORTH + 6
  out.push({ p: [MASAA_MID_X, 0, Z_NORTH + 3], s: [1, 1, 6 / BAY_Z] })
  let z = first
  for (; z + BAY_Z <= Z_SOUTH; z += BAY_Z) out.push({ p: [MASAA_MID_X, 0, z + BAY_Z / 2] })
  if (Z_SOUTH - z > 0.1) out.push({ p: [MASAA_MID_X, 0, (z + Z_SOUTH) / 2], s: [1, 1, (Z_SOUTH - z) / BAY_Z] })
  return out
}
export const innerWalls = (): Mod[] => along(shellRuns(), BAY_Z, 0, 1, BOX).map((m) => ({ ...m, ry: (m.ry ?? 0) + Math.PI }))
export function outerWalls(): Mod[] {
  const h = HH.masaa / 3, up = HH.masaa - HH.main
  return [...[0, 1, 2].flatMap((t) => along(shellRuns(), FASAD_W, t * h, h / FASAD_H, BOX)), ...along(upperRuns(), FASAD_W, HH.main, up / FASAD_H, BOX)]
}
/** pembatas rendah antara Mas'a dan ruang masjid, dengan celah masuk sejajar gerbang timur pelataran */
export const lowWall = (): Mod[] => along([[[MASAA.x0 - 0.3, WEST_END], [MASAA.x0 - 0.3, -MASAA.gateZ]], [[MASAA.x0 - 0.3, MASAA.gateZ], [MASAA.x0 - 0.3, Z_SOUTH]]], 4, 0)

/** deret lampu hijau di plafon, dari batas ke batas area lari kecil */
export function greenLamps(): Mod[] {
  const n = 10, d = (MASAA.greenZ1 - MASAA.greenZ0) / n
  return Array.from({ length: n + 1 }, (_, i) => ({ p: [MASAA_MID_X, 0, MASAA.greenZ0 + d * i] }))
}
export const greenMarks = (): Mod[] => [MASAA.greenZ0, MASAA.greenZ1].flatMap((z) => [MASAA.x0 + 0.4, MASAA.x1 - 0.4].map((x): Mod => ({ p: [x, 0, z] })))
/** bukit berada di belakang titik ujung lintasan; muka depannya menghadap lintasan */
export const HILL_OFF = 5.5
export const safaHill = (): Mod[] => [{ p: [MASAA_MID_X, 0, MASAA.safaZ + HILL_OFF], ry: Math.PI }]
export const marwahHill = (): Mod[] => [{ p: [MASAA_MID_X, 0, MASAA.marwahZ - HILL_OFF] }]

/** semua tempat minum Zamzam: dua meja di pelataran timur, dan tiap titik di data/haramFacilities.ts */
export const zamzamTables = (): Mod[] => [
  { p: [ZAMZAM[0] - 2.1, 0, ZAMZAM[1]] }, { p: [ZAMZAM[0] + 2.05, 0, ZAMZAM[1]] },
  ...FACILITIES.filter((f) => f.kind === 'zamzam' && !f.drawn).map((f): Mod => ({ p: [f.pos[0], 0, f.pos[1]], ry: f.ry })),
]
