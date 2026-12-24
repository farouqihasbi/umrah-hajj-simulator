import { inPoly } from '../../config/haram'
import { CHAMBER, DOME, FENCES, FENCE_HALF, MIMBAR, MINARETS, MOSQUE_WALLS, MQ, MUWAJAHAH_Z, NB_BAY, OLD_AXIS, OLD_WALLS, OT_BAY, PLAZA, RAWDAH, solidRuns, type Pt, type Rect, type WallSeg } from '../../config/madinah'
import { MIHRABS } from '../../data/nabawiOld'
import { along, type Mod, type ModSpec } from '../haram/modules'
import { DOME_BAYS, DOME_SPAN, SLIDING_DOMES } from './domes'

/** Penataan modul Masjid Nabawi dan Masjid Bir Ali (public/assets/buildings/nabawi.glb, tools/blender/build_tahap6_nabawi.py). Data murni, dipakai tampilan dan tabrakan. */
export type NabawiModName = 'nb_dinding' | 'nb_gerbang' | 'nb_tiang' | 'nb_lengkung' | 'nb_plafon' | 'nb_lampu' | 'nb_pagar' | 'nb_rak' | 'nb_zamzam' | 'nb_mimbar' | 'nb_hujrah' | 'nb_tiang_lama' | 'nb_plafon_kubah' | 'nb_mihrab' | 'kubah_geser' | 'kubah_hijau' | 'kubah_perak'
  | 'menara_nb104' | 'menara_nb70' | 'menara_nb60' | 'payung' | 'payung_tutup' | 'ba_lengkung' | 'ba_kubah_panjang' | 'ba_ujung' | 'ba_dinding' | 'ba_gerbang' | 'menara_birali' | 'menara_sudut' | 'kubah_birali' | 'ba_teduh' | 'ba_wudhu' | 'ba_kolam'
export const NABAWI_MODULES: Record<NabawiModName, ModSpec> = {
  nb_dinding: { lod: [30, 95], r: 7.4, cy: 6.5 }, nb_gerbang: { lod: [45, 130], r: 10.3, cy: 7.6 }, nb_tiang: { lod: [14, 40], r: 3.2, cy: 2.8, far: 150 }, nb_lengkung: { lod: [14, 36], r: 4.9, cy: 9.05, far: 110 },
  nb_plafon: { lod: [16, 40], r: 4.4, cy: 12.5, far: 110 }, nb_lampu: { lod: [18, 45], r: 3.4, cy: 9.5 }, nb_pagar: { lod: [24, 70], r: 2.5, cy: 1 }, nb_rak: { lod: [12, 40], r: 1.1, cy: 0.7 }, nb_zamzam: { lod: [10, 30], r: 1, cy: 0.6 },
  nb_mimbar: { lod: [20, 60], r: 3.6, cy: 2.9 }, nb_hujrah: { lod: [30, 90], r: 12.2, cy: 3.5 }, nb_tiang_lama: { lod: [12, 34], r: 3.1, cy: 2.8, far: 120 }, nb_plafon_kubah: { lod: [14, 36], r: 4.6, cy: 11.3, far: 90 }, nb_mihrab: { lod: [16, 45], r: 3.4, cy: 2.5 }, kubah_geser: { lod: [55, 170], r: 13.6, cy: 2.2 }, kubah_hijau: { lod: [90, 260], r: 16.4, cy: 9.2 }, kubah_perak: { lod: [18, 60], r: 1.8, cy: 0.9 },
  menara_nb104: { lod: [90, 260], r: 52.3, cy: 51.8 }, menara_nb70: { lod: [80, 220], r: 35.3, cy: 34.8 }, menara_nb60: { lod: [80, 220], r: 30.4, cy: 29.8 }, payung: { lod: [40, 110], r: 19.7, cy: 7 }, payung_tutup: { lod: [40, 120], r: 10.7, cy: 10.5 },
  ba_lengkung: { lod: [24, 65], r: 7.2, cy: 5.5 }, ba_kubah_panjang: { lod: [24, 65], r: 6.6, cy: 2.5 }, ba_ujung: { lod: [24, 65], r: 4.8, cy: 2.6 }, ba_dinding: { lod: [30, 95], r: 9.4, cy: 8.4 }, ba_gerbang: { lod: [45, 130], r: 11.3, cy: 10 },
  menara_birali: { lod: [80, 220], r: 32.6, cy: 31.9 }, menara_sudut: { lod: [60, 170], r: 13.5, cy: 13 }, kubah_birali: { lod: [14, 45], r: 2.1, cy: 1.2 }, ba_teduh: { lod: [35, 100], r: 9.3, cy: 3.5 }, ba_wudhu: { lod: [35, 100], r: 11.9, cy: 2.5 }, ba_kolam: { lod: [25, 80], r: 4, cy: 1.1 },
}
const at = (x: number, z: number, y = 0): Mod => ({ p: [x, y, z] })
const inRect = (x: number, z: number, r: Rect, m = 0) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m
const pairs = (runs: { a: Pt; b: Pt }[]): [Pt, Pt][] => runs.map((r) => [r.a, r.b])

// ---------- dinding dan gerbang
export const MOSQUE_POLY: Pt[] = MOSQUE_WALLS.map((s) => s.a)
/** bangunan lama (perluasan Saudi pertama dan bagian Utsmani) sebagai badan tersendiri */
export const OLD_POLY: Pt[] = [[MQ.oldX0, MQ.oldNorth], [MQ.oldX1, MQ.oldNorth], [MQ.oldX1, MQ.zQibla], [MQ.oldX0, MQ.zQibla]]
/** setengah lebar bukaan pintu (bersih) dan setengah lebar modul gerbang */
export const DOOR_HALF = 3.6, PORTAL_HALF = 5
/** modul dinding dibuat setinggi 12 m; diregangkan ke puncak dinding 13 m */
const WALL_SY = MQ.wallH / 12
export const nabawiWalls = (): Mod[] => [
  ...along(pairs(MOSQUE_WALLS.flatMap((s) => solidRuns(s, PORTAL_HALF))), 6, 0, WALL_SY, MOSQUE_POLY),
  ...along(pairs(OLD_WALLS.flatMap((s) => solidRuns(s, PORTAL_HALF))), 6, 0, WALL_SY, OLD_POLY),
]
const gatesOf = (walls: WallSeg[], poly: Pt[], sy = 1): Mod[] => walls.flatMap((s) => s.gates.map((g): Mod => {
  const alongX = s.a[1] === s.b[1], x = alongX ? g : s.a[0], z = alongX ? s.a[1] : g, inP = inPoly(x + (alongX ? 0 : 2), z + (alongX ? 2 : 0), poly)
  return { p: [x, 0, z], ry: alongX ? (inP ? Math.PI : 0) : inP ? -Math.PI / 2 : Math.PI / 2, ...(sy === 1 ? {} : { s: [1, sy, 1] as [number, number, number] }) }
}))
/** gerbang luar setinggi 14 m; pintu bangunan lama berada di bawah langit-langit perluasan, jadi modulnya direndahkan menjadi 12,3 m */
export const nabawiGates = (): Mod[] => [...gatesOf(MOSQUE_WALLS, MOSQUE_POLY), ...gatesOf(OLD_WALLS, OLD_POLY, 0.88)]
export const nabawiFences = (): Mod[] => along(pairs(FENCES.flatMap((s) => solidRuns(s, FENCE_HALF))), 4, 0)
/** titik tengah tiap pintu (dinding luar dan dinding bangunan lama), dengan arah dindingnya */
export const gateSpots = (): { x: number; z: number; alongX: boolean }[] => [...MOSQUE_WALLS, ...OLD_WALLS].flatMap((s) => s.gates.map((g) => { const alongX = s.a[1] === s.b[1]; return { x: alongX ? g : s.a[0], z: alongX ? s.a[1] : g, alongX } }))
/** di depan atau di belakang pintu: selebar bukaan ditambah 1 m, sedalam 8 m ke dua arah */
export const nearGate = (x: number, z: number) => gateSpots().some((g) => (g.alongX ? Math.abs(x - g.x) < DOOR_HALF + 1 && Math.abs(z - g.z) < 8 : Math.abs(z - g.z) < DOOR_HALF + 1 && Math.abs(x - g.x) < 8))

// ---------- perluasan Raja Fahd: kisi tiang 6 m, 27 petak kubah 18 × 18 m yang bebas tiang di tengahnya
export const BAY = NB_BAY
/** jumlah petak kisi dari barat ke timur dan dari utara ke selatan */
export const NB_COLS = Math.round((MQ.x1 - MQ.x0) / BAY), NB_ROWS = Math.round((MQ.zWing - MQ.zNorth) / BAY)
export const gx = (i: number) => MQ.x0 + i * BAY, gz = (j: number) => MQ.zNorth + j * BAY
/** titik berada di badan bangunan lama (dengan kelonggaran `m` ke luar dindingnya) */
export const inOld = (x: number, z: number, m = 0) => x > MQ.oldX0 - m && x < MQ.oldX1 + m && z > MQ.oldNorth - m && z < MQ.zQibla + m
/** petak kisi [i, j] termasuk petak kubah geser */
export const domeBay = (i: number, j: number) => DOME_BAYS.some(([a, b]) => i >= a && i < a + DOME_SPAN && j >= b && j < b + DOME_SPAN)
/** titik kisi [i, j] tepat di dalam petak kubah (bukan di tepinya) */
const domeNode = (i: number, j: number) => DOME_BAYS.some(([a, b]) => i > a && i < a + DOME_SPAN && j > b && j < b + DOME_SPAN)
const nearMinaret = (x: number, z: number) => MINARETS.some((m) => Math.hypot(m[0] - x, m[1] - z) < 5.5)
/** tiang perluasan Raja Fahd beserta nomor kisinya */
export function wingCells(): { p: Pt; i: number; j: number }[] {
  const out: { p: Pt; i: number; j: number }[] = []
  for (let i = 1; i < NB_COLS; i++) for (let j = 1; j < NB_ROWS; j++) {
    const x = gx(i), z = gz(j)
    // tiang di garis kisi yang menempel dinding bangunan lama tetap ada (sebagai tiang tempel); hanya yang di dalamnya dibuang
    if (inOld(x, z, 0.1) || domeNode(i, j) || nearMinaret(x, z) || nearGate(x, z)) continue
    out.push({ p: [x, z], i, j })
  }
  return out
}

// ---------- bangunan lama, bagian perluasan Saudi pertama (128 × 91 m): kisi ±6 m pada sumbunya sendiri, dua halaman terbuka.
// Jarak tiangnya PERKIRAAN: 16 garis kali 20 baris di luar dua halaman memberi 230 tiang; sumber menyebut 232 tiang lepas.
/** garis tiang: 16 garis utara-selatan simetris terhadap sumbunya; 21 petak barat-timur dari dinding utara sampai batas bagian Utsmani, yang baris terakhirnya deret muka bagian Utsmani */
export const OLD_ROWS = 21, OLD_STEP_Z = (MQ.zOttoman - MQ.oldNorth) / OLD_ROWS
export const oldX = (k: number) => OLD_AXIS - 45 + k * BAY, oldZ = (k: number) => MQ.oldNorth + k * OLD_STEP_Z
/** dua halaman dalam (OpenStreetMap: x −22,5…31,3, z −167,2…−130,1 dan x −21,5…30,3, z −112,9…−75,4), dipaskan ke garis tiang; selisih paling besar 2,4 m */
export const COURTS: Rect[] = [{ x0: oldX(3), x1: oldX(12), z0: oldZ(4), z1: oldZ(10) }, { x0: oldX(3), x1: oldX(12), z0: oldZ(13), z1: oldZ(19) }]
export function oldCells(): { p: Pt; i: number; j: number }[] {
  const out: { p: Pt; i: number; j: number }[] = []
  for (let i = 0; i < 16; i++) for (let j = 1; j < OLD_ROWS; j++) {
    const x = oldX(i), z = oldZ(j)
    if (COURTS.some((c) => inRect(x, z, c, -0.1)) || nearMinaret(x, z) || nearGate(x, z)) continue
    out.push({ p: [x, z], i, j })
  }
  return out
}
// ---------- bagian Utsmani (pemugaran Sultan Abdul Majid), selatan `zOttoman`: deret tiang rapat sejajar dinding kiblat.
// Petaknya 5,33 × 5 m (config OT_BAY), berpangkal di pagar kamar makam; tiap petak penuh beratap kubah kecil.
/** garis tiang utara-selatan: 18 garis, 13 di barat sisi barat pagar kamar makam dan 4 di timurnya */
export const OT_XS = Array.from({ length: 18 }, (_, k) => CHAMBER.x0 + (k - 13) * OT_BAY.x)
/** baris tiang barat-timur: deret muka di batas bagian Saudi, lalu sembilan baris berjarak 5 m sampai 3,4 m dari dinding kiblat */
export const OT_ZS = [MQ.zOttoman, ...Array.from({ length: 9 }, (_, k) => CHAMBER.z1 + (k - 5) * OT_BAY.z)]
export function ottomanCells(): { p: Pt; i: number; j: number }[] {
  const out: { p: Pt; i: number; j: number }[] = []
  OT_XS.forEach((x, i) => OT_ZS.forEach((z, j) => {
    // tiang di garis pagar kamar makam tetap ada (kisi pagarnya terpasang di antara tiang); yang di dalamnya tidak digambar
    if (inRect(x, z, CHAMBER, -0.1) || nearMinaret(x, z) || nearGate(x, z)) return
    out.push({ p: [x, z], i, j })
  }))
  return out
}
export const ottomanColumns = (): Pt[] => ottomanCells().map((c) => c.p)
/** tiang perluasan Raja Fahd dan perluasan Saudi pertama (modul `nb_tiang`) */
export const saudiColumns = (): Pt[] => [...wingCells(), ...oldCells()].map((c) => c.p)
export const nabawiColumns = (): Pt[] => [...saudiColumns(), ...ottomanColumns()]
/** lengkung di antara dua tiang yang bersebelahan di kisinya; modul berbentang 6 m, di bangunan lama diskala ke jarak tiangnya */
export function nabawiArches(): Mod[] {
  const out: Mod[] = []
  const sc = (d: number) => (Math.abs(d - BAY) < 1e-6 ? {} : { s: [d / BAY, 1, 1] as [number, number, number] })
  const link = (cells: { p: Pt; i: number; j: number }[]) => {
    const at2 = new Map(cells.map((c) => [`${c.i},${c.j}`, c.p]))
    for (const { p: [x, z], i, j } of cells) {
      const e = at2.get(`${i + 1},${j}`), s = at2.get(`${i},${j + 1}`)
      if (e) out.push({ p: [(x + e[0]) / 2, 0, z], ...sc(e[0] - x) })
      if (s) out.push({ p: [x, 0, (z + s[1]) / 2], ry: Math.PI / 2, ...sc(s[1] - z) })
    }
  }
  link(wingCells()); link(oldCells()); link(ottomanCells())
  return out
}
/** petak kisi perluasan [i, j] yang beratap: di luar bangunan lama dan bukan petak kubah */
const wingBay = (i: number, j: number) => !domeBay(i, j) && !(gx(i + 0.5) > MQ.oldX0 && gx(i + 0.5) < MQ.oldX1 && gz(j + 0.5) > MQ.oldNorth)
/** tepi bangunan lama dibulatkan ke luar ke garis kisi perluasan, supaya atap dan langit-langit keduanya bertemu tanpa celah */
const OLD_RX0 = gx(Math.floor((MQ.oldX0 - MQ.x0) / BAY)), OLD_RX1 = gx(Math.ceil((MQ.oldX1 - MQ.x0) / BAY)), OLD_RZ0 = gz(Math.floor((MQ.oldNorth - MQ.zNorth) / BAY))
/** batas petak bagian Saudi pertama dari barat ke timur (dua petak tepi lebih sempit) dan dari utara sampai batas bagian Utsmani */
const OLD_XS = [OLD_RX0, ...Array.from({ length: 16 }, (_, k) => oldX(k)), OLD_RX1]
const OLD_ZS = [OLD_RZ0, ...Array.from({ length: OLD_ROWS }, (_, k) => oldZ(k + 1))]
/** batas petak bagian Utsmani: garis tiangnya ditambah dinding barat, timur dan kiblat */
const OT_EX = [OLD_RX0, ...OT_XS, OLD_RX1], OT_EZ = [...OT_ZS, MQ.zQibla]
/** petak bagian Utsmani: `domed` bila kedua sisinya paling sedikit 4,5 m dan tidak di bawah Kubah Hijau */
export function ottomanBays(): { x: number; z: number; w: number; d: number; domed: boolean }[] {
  const out: { x: number; z: number; w: number; d: number; domed: boolean }[] = []
  for (let a = 0; a + 1 < OT_EX.length; a++) for (let b = 0; b + 1 < OT_EZ.length; b++) {
    const w = OT_EX[a + 1] - OT_EX[a], d = OT_EZ[b + 1] - OT_EZ[b], x = OT_EX[a] + w / 2, z = OT_EZ[b] + d / 2
    out.push({ x, z, w, d, domed: w > 4.5 && d > 4.5 && !inRect(x, z, CHAMBER) })
  }
  return out
}
/** langit-langit berkubah kecil di tiap petak penuh bagian Utsmani (modul 6 × 6 m diskala ke petaknya) */
export const ottomanDomeCeilings = (): Mod[] => ottomanBays().filter((b) => b.domed).map((b) => ({ p: [b.x, 0, b.z], s: [b.w / BAY, 1, b.d / BAY] }))
/** petak langit-langit 6 × 6 m, satu per petak kisi; di bangunan lama diregangkan ke petaknya */
export function nabawiCeiling(): Mod[] {
  const out: Mod[] = []
  for (let i = 0; i < NB_COLS; i++) for (let j = 0; j < NB_ROWS; j++) if (wingBay(i, j)) out.push(at(gx(i + 0.5), gz(j + 0.5)))
  for (let a = 0; a + 1 < OLD_XS.length; a++) for (let b = 0; b + 1 < OLD_ZS.length; b++) {
    const x = (OLD_XS[a] + OLD_XS[a + 1]) / 2, z = (OLD_ZS[b] + OLD_ZS[b + 1]) / 2
    if (!COURTS.some((c) => inRect(x, z, c))) out.push({ p: [x, 0, z], s: [(OLD_XS[a + 1] - OLD_XS[a]) / BAY, 1, (OLD_ZS[b + 1] - OLD_ZS[b]) / BAY] })
  }
  // bagian Utsmani: petak sempit di tepi dan petak di bawah Kubah Hijau berlangit-langit datar setinggi OT_BAY.ceil
  for (const b of ottomanBays()) if (!b.domed) out.push({ p: [b.x, OT_BAY.ceil - MQ.ceil, b.z], s: [b.w / BAY, 1, b.d / BAY] })
  return out
}
/** bidang atap: tiap baris petak perluasan dipotong di petak kubah dan di bangunan lama, lalu atap bangunan lama di sekeliling dua halamannya */
export function nabawiRoof(): Rect[] {
  const out: Rect[] = []
  for (let j = 0; j < NB_ROWS; j++) for (let i = 0; i < NB_COLS; i++) {
    if (!wingBay(i, j)) continue
    let e = i; while (e + 1 < NB_COLS && wingBay(e + 1, j)) e++
    out.push({ x0: gx(i), x1: gx(e + 1), z0: gz(j), z1: gz(j + 1) }); i = e
  }
  const x0 = OLD_RX0, x1 = OLD_RX1, z0 = OLD_RZ0, [n, s] = COURTS
  out.push({ x0, x1, z0, z1: n.z0 }, { x0, x1, z0: n.z1, z1: s.z0 }, { x0, x1, z0: s.z1, z1: MQ.zQibla }, ...[n, s].flatMap((c) => [{ x0, x1: c.x0, z0: c.z0, z1: c.z1 }, { x0: c.x1, x1, z0: c.z0, z1: c.z1 }]))
  return out
}
/** lampu gantung di tengah petak, tiap tiga petak ke dua arah; modulnya dibuat untuk plafon 11,95 m, dinaikkan ke plafon 12,55 m */
export function nabawiLamps(): Mod[] {
  const out: Mod[] = [], y = MQ.ceil - 11.95
  for (let i = 1; i < NB_COLS; i += 3) for (let j = 1; j < NB_ROWS; j += 3) if (wingBay(i, j) && !DOME_BAYS.some(([a, b]) => Math.abs(i - a - 1) < 3 && Math.abs(j - b - 1) < 3)) out.push(at(gx(i + 0.5), gz(j + 0.5), y))
  for (let a = 2; a + 1 < OLD_XS.length; a += 3) for (let b = 1; b + 1 < OLD_ZS.length; b += 3) { const x = (OLD_XS[a] + OLD_XS[a + 1]) / 2, z = (OLD_ZS[b] + OLD_ZS[b + 1]) / 2; if (!COURTS.some((c) => inRect(x, z, c, 3))) out.push(at(x, z, y)) }
  return out
}
export const slidingDomes = (): Mod[] => SLIDING_DOMES.map(([x, z]) => at(x, z, MQ.roof))
/** batas tiap petak kubah */
export const domeCourts = (): Rect[] => DOME_BAYS.map(([i, j]) => ({ x0: gx(i), x1: gx(i + DOME_SPAN), z0: gz(j), z1: gz(j + DOME_SPAN) }))
export const greenDome = (): Mod[] => [at(DOME[0], DOME[1], MQ.wallH)]
/** petak di belakang Mihrab Utsmani dan di balik Bab as-Salam: kubahnya lebih besar (sumber menyebut keduanya sesudah Kubah Hijau) */
const BIG_DOMES: Pt[] = [[RAWDAH.x0 + 1.5 * OT_BAY.x, OT_ZS[OT_ZS.length - 1] - OT_BAY.z / 2], [OT_XS[0] + OT_BAY.x / 2, MUWAJAHAH_Z]]
/** kubah kecil berlapis timah di atap bagian Utsmani: satu di tiap petak penuh; garis tengahnya estimasi */
export function silverDomes(): Mod[] {
  const big = (b: { x: number; z: number }) => BIG_DOMES.some((p) => Math.hypot(p[0] - b.x, p[1] - b.z) < 1)
  return ottomanBays().filter((b) => b.domed).map((b): Mod => ({ p: [b.x, MQ.roof, b.z], s: big(b) ? [3.1, 3.1, 3.1] : [2, 2, 2] }))
}
export const minaretMods = (kind: 'menara_nb104' | 'menara_nb70' | 'menara_nb60'): Mod[] => MINARETS.filter((_, i) => (i < 2 ? 'menara_nb60' : i < 4 ? 'menara_nb70' : 'menara_nb104') === kind).map(([x, z]) => at(x, z))
export const chamberMod = (): Mod[] => [at((CHAMBER.x0 + CHAMBER.x1) / 2, (CHAMBER.z0 + CHAMBER.z1) / 2)]
export { MIMBAR }
/** rak mushaf di sebagian tiang perluasan Raja Fahd dan perluasan Saudi pertama */
export const shelves = (): Mod[] => saudiColumns().filter((_, i) => i % 9 === 0).map(([x, z]) => at(x + 1.4, z))
/** mihrab berdiri sendiri: ceruknya menghadap utara, ke arah jamaah */
export const mihrabMods = (): Mod[] => MIHRABS.map((m) => ({ p: [m.p[0], 0, m.p[1]], ry: Math.PI }))
/** dispenser zamzam: dua di tengah petak bagian Utsmani, satu di bangunan lama, lima di tengah petak perluasan */
export const ZAMZAM: Pt[] = [[OT_XS[2] + OT_BAY.x / 2, -55.5], [OT_XS[3] + OT_BAY.x / 2, -55.5], [40, -70], ...([[3, 28], [65, 28], [32, 2], [16, 2], [50, 2]] as [number, number][]).map(([i, j]): Pt => [gx(i + 0.5), gz(j + 0.5)])]

// ---------- payung halaman: 26 × 26 m, dua ketinggian berselang (14,04 m dan 15,03 m)
/** poros jalan kaki di halaman yang tidak boleh tertutup tiang payung */
const LANES: [Pt, Pt][] = [[[-90, 100], [-90, -30]], [[0, 118], [0, 20]], [[240, 150], [240, 6]], [[-300, 6], [364, 6]], [[-90, 36], [0, 36]]]
const near = (x: number, z: number, [[ax, az], [bx, bz]]: [Pt, Pt]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t) }
export function plazaUmbrellas(): Mod[] {
  const out: Mod[] = []
  for (let i = -11; i < 11; i++) for (let j = 0; j < 20; j++) {
    const x = 13 + i * 26, z = 97 - j * 26
    if (z < PLAZA.z0 + 13 || (x > MQ.x0 - 14 && x < MQ.x1 + 8 && z > MQ.zNorth - 14 && z < 14) || LANES.some((l) => near(x, z, l) < 1.8)) continue
    out.push({ p: [x, 0, z], s: [1, (i + j) % 2 ? 15.03 / 14.04 : 1, 1] })
  }
  return out
}
/** enam payung di tiap halaman dalam (12 seluruhnya, jumlah dari sumber), diperkecil supaya pas; ukurannya estimasi */
export const courtUmbrellas = (): Mod[] => COURTS.flatMap((c) => [0, 1, 2].flatMap((i) => [0, 1].map((j): Mod => ({ p: [c.x0 + ((i + 0.5) * (c.x1 - c.x0)) / 3, 0, c.z0 + ((j + 0.5) * (c.z1 - c.z0)) / 2], s: [0.69, 0.8, 0.69] }))))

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
