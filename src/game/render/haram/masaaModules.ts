import { FASAD_H, GATES, HH, type Pt } from '../../config/haram'
import { ANNEX, ANNEXES, MASAA_UP, MASAA_UP_CEIL, UP_BOX } from '../../config/masaaUpper'
import { BUKAAN_TIMUR, MEZ15, PINTU_MASAA, PINTU_TIMUR } from '../../config/pintuMasaa'
import { cutRuns } from '../../config/haramEscalators'
import { MATAF_Y } from '../../config/turunMataf'
import { MASAA, MASAA_ANGLE, MASAA_MID_X, ZAMZAM, fromMasaa, toMasaa } from '../../config/world'
import { FACILITIES, facilityY } from '../../data/haramFacilities'
import { FASAD_W, along, type Mod, type ModSpec } from './modules'

/** Penataan modul Mas'a (public/assets/buildings/masaa.glb, tools/blender/build_tahap3.py) dalam KERANGKA LOKAL Mas'a (config/world.ts). Data murni; tabrakan ada di render/Masaa.tsx. */
export type MasaaModName = 'bukit_safa' | 'bukit_marwah' | 'tiang_masaa' | 'plafon' | 'dinding' | 'dinding_marwah' | 'ambang' | 'cincin_safa' | 'lampu_masaa' | 'pembatas' | 'lampu_hijau' | 'tanda_hijau' | 'zamzam'
export const MASAA_MODULES: Record<MasaaModName, ModSpec> = {
  bukit_safa: { lod: [32, 90], r: 19.8, cy: 1.5 }, bukit_marwah: { lod: [32, 90], r: 19.8, cy: 1.2 },
  tiang_masaa: { lod: [22, 120], r: 5.8, cy: 5.6 }, plafon: { lod: [26, 90], r: 20.6, cy: 11.75 }, dinding: { lod: [22, 60], r: 7.2, cy: 5.9 },
  dinding_marwah: { lod: [34, 90], r: 13.5, cy: 5.9 }, ambang: { lod: [20, 56], r: 4.3, cy: 10.45 }, cincin_safa: { lod: [36, 90], r: 11.3, cy: 5.9 }, lampu_masaa: { lod: [12, 30], r: 1, cy: -0.85, far: 110 },
  pembatas: { lod: [14, 40], r: 2.4, cy: 0.7 }, lampu_hijau: { lod: [20, 60], r: 8.6, cy: 11.1 }, tanda_hijau: { lod: [14, 40], r: 3.6, cy: 3.5 }, zamzam: { lod: [9, 26], r: 2.7, cy: 1.6 },
}
/** bahan `masaa.glb` yang menerima pantulan cahaya hangat dari deretan lampu Mas'a ke batu dan lantainya di malam hari (sama dengan interior Perluasan Raja Abdullah); siang mati */
export const PANTUL = ['marmer', 'ornamen', 'batu', 'batu_basah', 'lantai', 'lajur_roda']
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
/** dinding penuh dengan sela selebar satu petak fasad di tiap pintu bernomor (diisi modul `pintu5`) dan di Pintu 15 (dinding polos berkusen) */
const PETAK: Pt[] = [...PINTU_TIMUR.map((p) => p.z), MEZ15.z].map((z) => [X1, z])
export const groundRuns = (): [Pt, Pt][] => cutRuns(shellRuns(), PETAK, PINTU_MASAA.petak)
/** modul pintu bernomor, menghadap ke luar; tingginya dipendekkan ke satu tingkat fasad Mas'a */
export const pintuTimurMods = (): Mod[] => PINTU_TIMUR.map((p) => ({ p: [X1, 0, p.z], ry: Math.PI / 2, s: [1, HH.masaa / 3 / FASAD_H, 1] }))
/** ambang di atas bukaan ke ruang masjid: dari plafon ruang masjid (HH.ceil) sampai plafon Mas'a, di muka dalam dinding lantai atas */
export const fasciaRuns = (): [Pt, Pt][] => [[[MASAA.x0 + 0.5, WEST_END], [MASAA.x0 + 0.5, Z_SOUTH + 0.5]]]
/** dinding barat di atas atap bangunan utama */
export const upperRuns = (): [Pt, Pt][] => [[[X0, WEST_END], [X0, Z_SOUTH + 0.5]]]
const BOX: Pt[] = [[X0, Z_NORTH - 0.5], [X1, Z_NORTH - 0.5], [X1, Z_SOUTH + 0.5], [X0, Z_SOUTH + 0.5]]

/** tiang tepi tiap 8 m; tidak ada tiang di depan bukaan gerbang dan pintu bernomor, dan di celah masuk dari pelataran */
export function edgeColumns(): Mod[] {
  const out: Mod[] = []
  for (let z = Z_NORTH + 6; z < Z_SOUTH - 9; z += BAY_Z) {
    if (Math.abs(z) >= 6) out.push({ p: [MASAA.x0 + 0.9, 0, z] })
    if (!GATE_Z.some((g) => Math.abs(g - z) < 6) && !PINTU_TIMUR.some((p) => Math.abs(p.z - z) < PINTU_MASAA.half + 0.6)) out.push({ p: [MASAA.x1 - 0.9, 0, z] })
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
/**
 * Petak dinding dalam selebar ±8 m. Di dinding memanjang batas petaknya jatuh tepat di as tiang (kisi `edgeColumns`), supaya tiang berdiri di antara jendela, bukan di
 * depannya; sisa yang lebih pendek dari 2,1 m digabung ke petak sebelahnya. Dinding ujung dibagi rata.
 */
function wallBays(runs: [Pt, Pt][], y: number, sy: number): Mod[] {
  const out: Mod[] = [], line = Z_NORTH + 6
  for (const [a, b] of runs) {
    if (a[0] !== b[0]) { out.push(...along([[a, b]], BAY_Z, y, sy, BOX).map((m) => ({ ...m, ry: (m.ry ?? 0) + Math.PI }))); continue }
    const lo = Math.min(a[1], b[1]), hi = Math.max(a[1], b[1]), cut = [lo]
    for (let z = line + Math.ceil((lo + 2.1 - line) / BAY_Z) * BAY_Z; z <= hi - 2.1; z += BAY_Z) cut.push(z)
    cut.push(hi)
    for (let k = 1; k < cut.length; k++) out.push({ p: [a[0], y, (cut[k] + cut[k - 1]) / 2], ry: a[0] > MASAA_MID_X ? -Math.PI / 2 : Math.PI / 2, s: [(cut[k] - cut[k - 1]) / BAY_Z, sy, 1] })
  }
  return out
}
/** di belakang batu Marwah tiga petak tengah dinding ujungnya diganti satu dinding berpintu (modul `dinding_marwah`, 24 m) */
const isMarwahWall = (m: Mod) => m.p[2] < Z_NORTH && Math.abs(m.p[0] - MASAA_MID_X) < 1.5 * BAY_Z
export const innerWalls = (): Mod[] => wallBays(groundRuns(), 0, 1).filter((m) => !isMarwahWall(m))
export function marwahWall(): Mod[] { const w = wallBays(shellRuns(), 0, 1).filter(isMarwahWall), half = Math.max(...w.map((m) => Math.abs(m.p[0] - MASAA_MID_X) + (m.s![0] * BAY_Z) / 2)); return [{ p: [MASAA_MID_X, 0, w[0].p[2]], s: [half / 12, 1, 1] }] }
/** balok sisi barat di atas bukaan ke ruang masjid: satu petak di antara tiap dua tiang, ujungnya menyambung sampai dinding */
export function westBeams(): Mod[] {
  const line = Z_NORTH + 6, cut = [WEST_END]
  for (let z = line + Math.ceil((WEST_END + 3 - line) / BAY_Z) * BAY_Z; z <= Z_SOUTH - 9; z += BAY_Z) cut.push(z)
  cut.push(Z_SOUTH)
  return cut.slice(1).map((z, i) => ({ p: [MASAA.x0 + 0.5, 0, (z + cut[i]) / 2], ry: Math.PI / 2, s: [(z - cut[i]) / BAY_Z, 1, 1] }))
}
/** gelang di atas batu Safa (modul `cincin_safa`, kerangka yang sama dengan `safaHill`): pusatnya `z` m di depan as batu, jari-jari `r` */
export const RING_SAFA = { r: 6.2, z: 1.9 } as const
/** lampu gantung: tiga per petak plafon penuh, di tengah kaset; di atas lari kecil menepi dari rangka lampu hijau, dan tidak ada di dalam gelang Safa */
export function pendants(): Mod[] {
  const zr = MASAA.safaZ + HILL_OFF - RING_SAFA.z
  return ceiling().filter((m) => !m.s).flatMap(({ p: [, , z] }) => {
    const green = z < MASAA.greenZ0 + 1.5 && z > MASAA.greenZ1 - 1.5
    return (green ? [-16, 16] : [-8, 0, 8]).map((x): Mod => ({ p: [MASAA_MID_X + x, CEIL_H + 0.24, z] }))
  }).filter((m) => Math.hypot(m.p[0] - MASAA_MID_X, m.p[2] - zr) > RING_SAFA.r + 0.6)
}
export function outerWalls(): Mod[] {
  const h = HH.masaa / 3, up = HH.masaa - HH.main
  // petak fasad yang menutup pintu lantai satu ke bangunan eskalator dan tangga tidak dipasang
  const atDoor = (m: Mod) => m.p[0] > MASAA.x1 && m.p[1] < MASAA_UP.y + ANNEX.doorH && m.p[1] + h > MASAA_UP.y && ANNEXES.some((k) => Math.abs(m.p[2] - k.door) < FASAD_W / 2 + ANNEX.door)
  return [...[0, 1, 2].flatMap((t) => along(t ? shellRuns() : groundRuns(), FASAD_W, t * h, h / FASAD_H, BOX)).filter((m) => !atDoor(m)), ...along(upperRuns(), FASAD_W, HH.main, up / FASAD_H, BOX)]
}
/**
 * Dinding penuh sebagai kotak (ruas, y0, y1): sama dengan `shellRuns` dari tanah sampai atap, kecuali di dinding timur, yang dibuka selebar pintu lantai satu ke tiap bangunan
 * naik (config/masaaUpper.ts), pintu bernomor, dan Pintu 15 (config/pintuMasaa.ts). Dipakai untuk tabrakan dan untuk gambar dindingnya.
 */
export function shellBoxes(): { run: [Pt, Pt]; y0: number; y1: number }[] {
  const out: { run: [Pt, Pt]; y0: number; y1: number }[] = []
  const holes = [...BUKAAN_TIMUR, ...ANNEXES.map((k): (typeof BUKAAN_TIMUR)[number] => [k.door - ANNEX.door, k.door + ANNEX.door, MASAA_UP.y, MASAA_UP.y + ANNEX.doorH])].sort((p, q) => p[0] - q[0])
  for (const run of shellRuns()) {
    const [a, b] = run, lo = Math.min(a[1], b[1]), hi = Math.max(a[1], b[1])
    let z = lo
    if (a[0] === X1 && b[0] === X1) for (const [z0, z1, y0, y1] of holes) {
      if (z0 <= lo || z1 >= hi) continue
      out.push({ run: [[X1, z], [X1, z0]], y0: 0, y1: HH.masaa }, { run: [[X1, z0], [X1, z1]], y0: y1, y1: HH.masaa })
      if (y0 > 0) out.push({ run: [[X1, z0], [X1, z1]], y0: 0, y1: y0 })
      z = z1
    }
    out.push({ run: z === lo ? run : [[X1, z], [X1, hi]], y0: 0, y1: HH.masaa })
  }
  return out
}

// ---------- lantai satu ----------
/** perbandingan tinggi modul lantai dasar ke lantai satu: tiang sampai bawah balok plafon, dinding sampai plafon */
const UP_COL = (MASAA_UP.h - 0.6) / (CEIL_H - 0.6), UP_WALL = MASAA_UP.h / CEIL_H, UP_DY = MASAA_UP_CEIL - CEIL_H
/** tiang tepi lantai satu: segaris dengan tiang lantai dasar, di kedua sisi sepanjang lintasan */
export function upperEdgeColumns(): Mod[] {
  const out: Mod[] = []
  for (let z = Z_NORTH + 6; z < Z_SOUTH - 9; z += BAY_Z) for (const x of [MASAA.x0 + 0.9, MASAA.x1 - 0.9]) out.push({ p: [x, MASAA_UP.y, z], s: [1, UP_COL, 1] })
  return out
}
export const upperCeiling = (): Mod[] => ceiling().map((m) => ({ ...m, p: [m.p[0], UP_DY, m.p[2]] }))
/** dinding dalam lantai satu: keempat sisi, dengan celah di tiap pintu ke bangunan naik; sisi barat di selatan WEST_END menempel di muka dinding lantai atas masjid */
export function upperWallRuns(): [Pt, Pt][] {
  const out: [Pt, Pt][] = []
  let z = UP_BOX.z0
  for (const d of ANNEXES.map((k) => k.door).sort((p, q) => p - q)) { out.push([[X1, z], [X1, d - ANNEX.door - 0.2]]); z = d + ANNEX.door + 0.2 }
  out.push([[X1, z], [X1, UP_BOX.z1]], [[X0, UP_BOX.z0], [X1, UP_BOX.z0]], [[X0, UP_BOX.z1], [X1, UP_BOX.z1]], [[X0, UP_BOX.z0], [X0, WEST_END]], [[MASAA.x0 + 0.42, WEST_END], [MASAA.x0 + 0.42, UP_BOX.z1]])
  return out
}
export const upperInnerWalls = (): Mod[] => wallBays(upperWallRuns(), MASAA_UP.y, UP_WALL)
export const upperPendants = (): Mod[] => pendants().map((m) => ({ ...m, p: [m.p[0], m.p[1] + UP_DY, m.p[2]] }))
export const upperGreenLamps = (): Mod[] => greenLamps().map((m) => ({ ...m, p: [m.p[0], UP_DY, m.p[2]] }))
export const upperGreenMarks = (): Mod[] => greenMarks().map((m) => ({ ...m, p: [m.p[0], MASAA_UP.y, m.p[2]] }))
/** pembatas rendah antara Mas'a dan ruang masjid, dengan celah masuk sejajar gerbang timur pelataran */
export const lowWall = (): Mod[] => along([[[MASAA.x0 - 0.3, WEST_END], [MASAA.x0 - 0.3, -MASAA.gateZ]], [[MASAA.x0 - 0.3, MASAA.gateZ], [MASAA.x0 - 0.3, Z_SOUTH]]], 4, 0)

/** rangka lampu hijau memanjang di atas area lari kecil: ruas-ruas 5,5 m yang bersambung tepat dari batas ke batas */
export const GREEN_SEG = 5.5
export function greenLamps(): Mod[] {
  const len = MASAA.greenZ0 - MASAA.greenZ1, n = Math.round(len / GREEN_SEG), d = len / n
  return Array.from({ length: n }, (_, i) => ({ p: [MASAA_MID_X, 0, MASAA.greenZ0 - d * (i + 0.5)], s: [1, 1, d / GREEN_SEG] }))
}
export const greenMarks = (): Mod[] => [MASAA.greenZ0, MASAA.greenZ1].flatMap((z) => [MASAA.x0 + 0.4, MASAA.x1 - 0.4].map((x): Mod => ({ p: [x, 0, z] })))
/** bukit berada di belakang titik ujung lintasan; muka depannya menghadap lintasan */
export const HILL_OFF = 5.5
export const safaHill = (): Mod[] => [{ p: [MASAA_MID_X, 0, MASAA.safaZ + HILL_OFF], ry: Math.PI }]
export const marwahHill = (): Mod[] => [{ p: [MASAA_MID_X, 0, MASAA.marwahZ - HILL_OFF] }]

/** semua tempat minum Zamzam: dua meja di pelataran timur, dan tiap titik di data/haramFacilities.ts */
export const zamzamTables = (): Mod[] => [
  { p: [ZAMZAM[0] - 2.1, MATAF_Y, ZAMZAM[1]] }, { p: [ZAMZAM[0] + 2.05, MATAF_Y, ZAMZAM[1]] },
  ...FACILITIES.filter((f) => f.kind === 'zamzam' && !f.drawn).map((f): Mod => ({ p: [f.pos[0], facilityY(f), f.pos[1]], ry: f.ry })),
]
