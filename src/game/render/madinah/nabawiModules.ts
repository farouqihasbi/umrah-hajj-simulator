import { inPoly } from '../../config/haram'
import { CHAMBER, DOME, FENCES, FENCE_HALF, MINARETS, MOSQUE_WALLS, MQ, PLAZA, solidRuns, type Pt, type Rect } from '../../config/madinah'
import { along, type Mod, type ModSpec } from '../haram/modules'
import { SLIDING_DOMES } from './domes'

/** Penataan modul Masjid Nabawi dan Masjid Bir Ali (public/assets/buildings/nabawi.glb, tools/blender/build_tahap6_nabawi.py). Data murni, dipakai tampilan dan tabrakan. */
export type NabawiModName = 'nb_dinding' | 'nb_gerbang' | 'nb_tiang' | 'nb_lengkung' | 'nb_plafon' | 'nb_lampu' | 'nb_pagar' | 'nb_rak' | 'nb_zamzam' | 'nb_mimbar' | 'nb_hujrah' | 'kubah_geser' | 'kubah_hijau' | 'kubah_perak'
  | 'menara_nb104' | 'menara_nb70' | 'menara_nb60' | 'payung' | 'payung_tutup' | 'ba_lengkung' | 'ba_kubah_panjang' | 'ba_ujung' | 'ba_dinding' | 'ba_gerbang' | 'menara_birali' | 'menara_sudut' | 'kubah_birali' | 'ba_teduh' | 'ba_wudhu' | 'ba_kolam'
export const NABAWI_MODULES: Record<NabawiModName, ModSpec> = {
  nb_dinding: { lod: [30, 95], r: 7.4, cy: 6.5 }, nb_gerbang: { lod: [45, 130], r: 10.3, cy: 7.6 }, nb_tiang: { lod: [16, 45], r: 3.4, cy: 3.1 }, nb_lengkung: { lod: [22, 58], r: 9.6, cy: 9.1 },
  nb_plafon: { lod: [20, 50], r: 12.8, cy: 12.1 }, nb_lampu: { lod: [18, 45], r: 3.4, cy: 9.5 }, nb_pagar: { lod: [24, 70], r: 2.5, cy: 1 }, nb_rak: { lod: [12, 40], r: 1.1, cy: 0.7 }, nb_zamzam: { lod: [10, 30], r: 1, cy: 0.6 },
  nb_mimbar: { lod: [20, 60], r: 3.6, cy: 2.9 }, nb_hujrah: { lod: [30, 90], r: 17.9, cy: 3.5 }, kubah_geser: { lod: [55, 170], r: 14.5, cy: 6.3 }, kubah_hijau: { lod: [90, 260], r: 16.4, cy: 9.2 }, kubah_perak: { lod: [18, 60], r: 1.8, cy: 0.9 },
  menara_nb104: { lod: [90, 260], r: 52.3, cy: 51.8 }, menara_nb70: { lod: [80, 220], r: 35.3, cy: 34.8 }, menara_nb60: { lod: [80, 220], r: 30.4, cy: 29.8 }, payung: { lod: [40, 110], r: 19.7, cy: 7 }, payung_tutup: { lod: [40, 120], r: 10.7, cy: 10.5 },
  ba_lengkung: { lod: [24, 65], r: 7.2, cy: 5.5 }, ba_kubah_panjang: { lod: [24, 65], r: 6.6, cy: 2.5 }, ba_ujung: { lod: [24, 65], r: 4.8, cy: 2.6 }, ba_dinding: { lod: [30, 95], r: 9.4, cy: 8.4 }, ba_gerbang: { lod: [45, 130], r: 11.3, cy: 10 },
  menara_birali: { lod: [80, 220], r: 32.6, cy: 31.9 }, menara_sudut: { lod: [60, 170], r: 13.5, cy: 13 }, kubah_birali: { lod: [14, 45], r: 2.1, cy: 1.2 }, ba_teduh: { lod: [35, 100], r: 9.3, cy: 3.5 }, ba_wudhu: { lod: [35, 100], r: 11.9, cy: 2.5 }, ba_kolam: { lod: [25, 80], r: 4, cy: 1.1 },
}
const at = (x: number, z: number, y = 0): Mod => ({ p: [x, y, z] })
const inRect = (x: number, z: number, r: Rect, m = 0) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m
const pairs = (runs: { a: Pt; b: Pt }[]): [Pt, Pt][] => runs.map((r) => [r.a, r.b])

// ---------- dinding dan gerbang
export const MOSQUE_POLY: Pt[] = MOSQUE_WALLS.map((s) => s.a)
/** setengah lebar bukaan pintu (bersih) dan setengah lebar modul gerbang */
export const DOOR_HALF = 3.6, PORTAL_HALF = 5
export const nabawiWalls = (): Mod[] => along(pairs(MOSQUE_WALLS.flatMap((s) => solidRuns(s, PORTAL_HALF))), 6, 0, 1, MOSQUE_POLY)
export const nabawiGates = (): Mod[] => MOSQUE_WALLS.flatMap((s) => s.gates.map((g): Mod => {
  const alongX = s.a[1] === s.b[1], x = alongX ? g : s.a[0], z = alongX ? s.a[1] : g, inP = inPoly(x + (alongX ? 0 : 2), z + (alongX ? 2 : 0), MOSQUE_POLY)
  return { p: [x, 0, z], ry: alongX ? (inP ? Math.PI : 0) : inP ? -Math.PI / 2 : Math.PI / 2 }
}))
export const nabawiFences = (): Mod[] => along(pairs(FENCES.flatMap((s) => solidRuns(s, FENCE_HALF))), 4, 0)

// ---------- ruang shalat: kisi tiang 18 m, dua halaman dalam yang terbuka ke langit, petak langit-langit
export const GRID = 18
/** dua halaman dalam (OpenStreetMap: x −22…31, z −167…−130 dan −113…−75), dipaskan ke kisi 18 m */
export const COURTS: Rect[] = [{ x0: -24, x1: 30, z0: -160, z1: -124 }, { x0: -24, x1: 30, z0: -106, z1: -70 }]
const axis = (a: number, b: number) => { const o: number[] = []; for (let v = a; v < b; v += GRID) o.push(v); return o }
const CX = axis(MQ.x0 + 9, MQ.x1), CZ = axis(MQ.zNorth + 9, MQ.zWing - 8)
export const nabawiColumns = (): Pt[] => CX.flatMap((x) => CZ.map((z): Pt => [x, z])).filter(([x, z]) => !COURTS.some((c) => inRect(x, z, c)) && !MINARETS.some((m) => Math.hypot(m[0] - x, m[1] - z) < 5.5))
export function nabawiArches(): Mod[] {
  const cols = nabawiColumns(), key = new Set(cols.map(String)), out: Mod[] = []
  for (const [x, z] of cols) {
    if (key.has(String([x + GRID, z]))) out.push(at(x + 9, z))
    if (key.has(String([x, z + GRID]))) out.push({ ...at(x, z + 9), ry: Math.PI / 2 })
  }
  return out
}
/** petak langit-langit; petak tepi (selebar 9 m) memakai modul yang dipersempit, bagian lama lima × dua petak */
export function nabawiCeiling(): Mod[] {
  const out: Mod[] = [], cells = (lo: number, hi: number, ax: number[]) => [[lo, ax[0]], ...ax.slice(1).map((v, i) => [ax[i], v]), [ax[ax.length - 1], hi]]
  for (const [x0, x1] of cells(MQ.x0, MQ.x1, CX)) for (const [z0, z1] of cells(MQ.zNorth, MQ.zWing, CZ)) {
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2
    if (COURTS.some((c) => inRect(x, z, c)) || SLIDING_DOMES.some(([a, b]) => Math.abs(a - x) < 9 && Math.abs(b - z) < 9)) continue
    out.push({ p: [x, 0, z], s: [(x1 - x0) / GRID, 1, (z1 - z0) / GRID] })
  }
  const w = (MQ.oldX1 - MQ.oldX0) / 5, d = (MQ.zQibla - MQ.zWing) / 2
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) out.push({ p: [MQ.oldX0 + (i + 0.5) * w, 0, MQ.zWing + (j + 0.5) * d], s: [w / GRID, 1, d / GRID] })
  return out
}
/** bidang atap: persegi panjang di sekeliling dua halaman dalam, lalu atap bagian lama */
export function nabawiRoof(): Rect[] {
  const [n, s] = COURTS, x0 = MQ.x0, x1 = MQ.x1
  return [{ x0, x1, z0: MQ.zNorth, z1: n.z0 }, { x0, x1, z0: n.z1, z1: s.z0 }, { x0, x1, z0: s.z1, z1: MQ.zWing }, ...[n, s].flatMap((c) => [{ x0, x1: c.x0, z0: c.z0, z1: c.z1 }, { x0: c.x1, x1, z0: c.z0, z1: c.z1 }]), { x0: MQ.oldX0, x1: MQ.oldX1, z0: MQ.zWing, z1: MQ.zQibla }]
}
export const nabawiLamps = (): Mod[] => nabawiArches().filter((m, i) => !m.ry && i % 2 === 0)
export const slidingDomes = (): Mod[] => SLIDING_DOMES.map(([x, z]) => at(x, z, MQ.wallH))
export const greenDome = (): Mod[] => [at(DOME[0], DOME[1], MQ.wallH)]
/** kubah kecil keperakan di atap bagian lama dan satu kubah lebih besar di atas mihrab lama; jumlah dan letaknya estimasi */
export function silverDomes(): Mod[] {
  const out: Mod[] = [{ p: [17, MQ.wallH, -34], s: [5, 5, 5] }]
  for (let x = MQ.oldX0 + 6; x <= MQ.oldX1 - 5; x += 7.2) for (let z = MQ.zWing + 4.5; z <= MQ.zQibla - 4; z += 7.2) {
    if (Math.hypot(x - DOME[0], z - DOME[1]) < 12.8 || Math.hypot(x - 17, z + 34) < 8) continue
    out.push({ p: [x, MQ.wallH, z], s: [2.5, 2.5, 2.5] })
  }
  return out
}
export const minaretMods = (kind: 'menara_nb104' | 'menara_nb70' | 'menara_nb60'): Mod[] => MINARETS.filter((_, i) => (i < 2 ? 'menara_nb60' : i < 4 ? 'menara_nb70' : 'menara_nb104') === kind).map(([x, z]) => at(x, z))
export const chamberMod = (): Mod[] => [at((CHAMBER.x0 + CHAMBER.x1) / 2, (CHAMBER.z0 + CHAMBER.z1) / 2)]
export const MIMBAR: Pt = [-5, -45]
export const shelves = (): Mod[] => nabawiColumns().filter((_, i) => i % 3 === 0).map(([x, z]) => at(x + 1.7, z))
export const ZAMZAM: Pt[] = [[-30, -52], [-30, -56], [40, -70], [-180, -120], [190, -120], [0, -280], [-100, -280], [100, -280]]

// ---------- payung halaman: 26 × 26 m, dua ketinggian berselang (14,04 m dan 15,03 m)
/** poros jalan kaki di halaman yang tidak boleh tertutup tiang payung */
const LANES: [Pt, Pt][] = [[[-90, 100], [-90, -30]], [[0, 118], [0, 20]], [[240, 150], [240, 6]], [[-300, 6], [364, 6]], [[-90, 36], [0, 36]]]
const near = (x: number, z: number, [[ax, az], [bx, bz]]: [Pt, Pt]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t) }
export function plazaUmbrellas(): Mod[] {
  const out: Mod[] = []
  for (let i = -11; i < 11; i++) for (let j = 0; j < 20; j++) {
    const x = 13 + i * 26, z = 97 - j * 26
    if (z < PLAZA.z0 + 13 || (x > MQ.x0 - 14 && x < MQ.x1 + 14 && z > MQ.zNorth - 14 && z < 14) || LANES.some((l) => near(x, z, l) < 1.8)) continue
    out.push({ p: [x, 0, z], s: [1, (i + j) % 2 ? 15.03 / 14.04 : 1, 1] })
  }
  return out
}
/** enam payung di tiap halaman dalam, diperkecil supaya pas dengan petak 18 m; ukurannya estimasi */
export const courtUmbrellas = (): Mod[] => COURTS.flatMap((c) => [0, 1, 2].flatMap((i) => [0, 1].map((j): Mod => ({ p: [c.x0 + 9 + i * GRID, 0, c.z0 + 9 + j * GRID], s: [0.69, 0.8, 0.69] }))))

// ---------- Masjid Bir Ali: 80 × 80 m, sembilan petak lengkung, kubah barel, halaman dalam
export const BA = { hx: 40, z0: -90, z1: -10, bay: 80 / 9, row: 8, vaultY: 11, court: { x0: -200 / 9, x1: 200 / 9, z0: -50, z1: -26 } as Rect } as const
const baX = Array.from({ length: 9 }, (_, i) => -BA.hx + (i + 0.5) * BA.bay), baZ = Array.from({ length: 10 }, (_, j) => BA.z0 + (j + 0.5) * BA.row)
const baRows = Array.from({ length: 9 }, (_, j) => BA.z0 + (j + 1) * BA.row)
const innerCourt = (x: number, z: number) => x > BA.court.x0 && x < BA.court.x1 && z > BA.court.z0 + 0.1 && z < BA.court.z1 - 0.1
export const birAliArches = (): Mod[] => baRows.flatMap((z) => baX.filter((x) => !innerCourt(x, z)).map((x) => at(x, z)))
export const birAliPiers = (): Pt[] => { const seen = new Map<string, Pt>(); for (const { p } of birAliArches()) for (const s of [-1, 1]) { const x = Math.round((p[0] + (s * BA.bay) / 2) * 100) / 100; if (Math.abs(x) < 39) seen.set(`${x},${p[2]}`, [x, p[2]]) } return [...seen.values()] }
export const birAliVaults = (): Mod[] => baZ.flatMap((z) => baX.filter((x) => !innerCourt(x, z)).map((x) => at(x, z, BA.vaultY)))
/** penutup ujung kubah barel yang menghadap halaman dalam */
export const birAliEnds = (): Mod[] => baZ.filter((z) => innerCourt(0, z)).flatMap((z): Mod[] => [{ ...at(BA.court.x0, z, BA.vaultY), ry: Math.PI / 2 }, { ...at(BA.court.x1, z, BA.vaultY), ry: -Math.PI / 2 }])
const baPoly: Pt[] = [[-BA.hx, BA.z0], [BA.hx, BA.z0], [BA.hx, BA.z1], [-BA.hx, BA.z1]]
export const BA_WALLS: [Pt, Pt][] = [[[-BA.hx, BA.z0], [BA.hx, BA.z0]], [[BA.hx, BA.z0], [BA.hx, BA.z1]], [[-BA.hx, BA.z0], [-BA.hx, BA.z1]], [[-BA.hx, BA.z1], [-4.8, BA.z1]], [[4.8, BA.z1], [BA.hx, BA.z1]]]
export const birAliWalls = (): Mod[] => along(BA_WALLS, 8, 0, 1, baPoly)
export const birAliGate = (): Mod[] => [at(0, BA.z1)]
export const birAliTowers = (): Mod[] => [-1, 1].flatMap((s) => [BA.z0, BA.z1].map((z) => at(s * BA.hx, z)))
/** 13 kubah (jumlah dari Wikipedia); letak dan ukurannya estimasi */
export const birAliDomes = (): Mod[] => ([[0, -70, 5], ...[-1, 1].flatMap((s) => [[17.8, -70, 3.4], [26.7, -22, 3], [26.7, -54, 3], [35.6, -14, 3], [35.6, -86, 3], [17.8, -86, 3]].map(([x, z, r]) => [s * x, z, r]))]).map(([x, z, r]) => ({ p: [x, 14.4, z], s: [r, r, r] }))
export const BA_PALMS: Pt[] = [[-17, -30], [17, -30], [-17, -46], [17, -46], [-9, -43], [9, -43]], BA_POOL: Pt = [0, -39]
