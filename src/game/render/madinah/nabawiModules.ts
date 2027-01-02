import { inPoly } from '../../config/haram'
import { matSpot } from '../../config/haramPrayer'
import { BIG_GATES, CHAMBER, DOME, ESCALATORS, FENCE_GATES, GATE, GATE_SIGNS, MINARETS, bigGateAt, gateDoors, gateFace, type GateKind, MOSQUE_WALLS, MQ, MUWAJAHAH_Z, NABAWI_WOMEN, NB_BAY, OLD_AXIS, OLD_WALLS, OT_BAY, PLAZA_RING, RAWDAH, SERVICES, SERVICE_H, fenceRuns, solidRuns, type Pt, type Rect, type WallSeg } from '../../config/madinah'
import { along, type Mod, type ModSpec } from '../haram/modules'
import { DOME_BAYS, DOME_SPAN, SLIDING_DOMES } from './domes'

/** Penataan modul Masjid Nabawi dan Masjid Bir Ali (public/assets/buildings/nabawi.glb, tools/blender/build_tahap6_nabawi.py). Data murni, dipakai tampilan dan tabrakan. */
export type NabawiModName = 'nb_eskalator' | 'nb_rak' | 'nb_zamzam' | 'nb_sekat' 
  | 'ba_lengkung' | 'ba_kubah_panjang' | 'ba_ujung' | 'ba_dinding' | 'ba_gerbang' | 'menara_birali' | 'menara_sudut' | 'kubah_birali' | 'ba_teduh' | 'ba_wudhu' | 'ba_kolam'
export const NABAWI_MODULES: Record<NabawiModName, ModSpec> = {
  nb_eskalator: { lod: [30, 80], r: 10.8, cy: 6.3 },
  nb_rak: { lod: [12, 40], r: 1.1, cy: 0.7 }, nb_zamzam: { lod: [10, 30], r: 1, cy: 0.6 },
  nb_sekat: { lod: [9, 32], r: 1.6, cy: 0.95, far: 120 },
 
  ba_lengkung: { lod: [24, 65], r: 7.2, cy: 5.5 }, ba_kubah_panjang: { lod: [24, 65], r: 6.6, cy: 2.5 }, ba_ujung: { lod: [24, 65], r: 4.8, cy: 2.6 }, ba_dinding: { lod: [30, 95], r: 9.4, cy: 8.4 }, ba_gerbang: { lod: [45, 130], r: 11.3, cy: 10 },
  menara_birali: { lod: [80, 220], r: 32.6, cy: 31.9 }, menara_sudut: { lod: [60, 170], r: 13.5, cy: 13 }, kubah_birali: { lod: [14, 45], r: 2.1, cy: 1.2 }, ba_teduh: { lod: [35, 100], r: 9.3, cy: 3.5 }, ba_wudhu: { lod: [35, 100], r: 11.9, cy: 2.5 }, ba_kolam: { lod: [25, 80], r: 4, cy: 1.1 },
}
/** Bagian luar masjid: dinding, gerbang dan menara (public/assets/buildings/nabawi_luar.glb, tools/blender/build_nabawi_luar.py) */
export type NabawiLuarModName = 'nb_dinding' | 'nb_dinding_lama' | 'nb_gerbang' | 'nb_gerbang_lama' | 'nb_gerbang5' | 'nb_gerbang3' | 'nb_gerbang_fahd' | 'nb_pagar' | 'nb_pilar' | 'nb_layanan' | 'kubah_geser' | 'kubah_bingkai' | 'kubah_hijau' | 'kubah_perak' | 'nb_langkan' | 'nb_ombak' | 'nb_rel' | 'nb_tembok' | 'nb_daun_pagar' | 'kubah_timbal_tinggi' | 'payung' | 'payung_tutup' | 'payung_dalam' | 'payung_dalam_tutup' | MinaretKind
export type MinaretKind = 'menara_nb104' | 'menara_nb70' | 'menara_utama' | 'menara_salam'
export const NABAWI_LUAR_MODULES: Record<NabawiLuarModName, ModSpec> = {
  nb_dinding: { lod: [30, 95], r: 7.4, cy: 6.5 }, nb_dinding_lama: { lod: [30, 95], r: 7.4, cy: 6.5 }, nb_gerbang: { lod: [45, 130], r: 10.3, cy: 7.6 }, nb_gerbang_lama: { lod: [45, 130], r: 10.3, cy: 7.6 },
  nb_gerbang5: { lod: [45, 130], r: 24.5, cy: 8.5 }, nb_gerbang3: { lod: [45, 130], r: 19, cy: 8.5 }, nb_gerbang_fahd: { lod: [45, 130], r: 25.5, cy: 10 },
  nb_pagar: { lod: [24, 70], r: 2.6, cy: 1 }, nb_pilar: { lod: [22, 70], r: 3.2, cy: 2.8 }, nb_layanan: { lod: [40, 120], r: 11.6, cy: 3.6 },
  kubah_geser: { lod: [45, 140], r: 13.4, cy: 1.8 }, kubah_bingkai: { lod: [45, 140], r: 12.8, cy: 0.4 }, kubah_hijau: { lod: [80, 220], r: 15.6, cy: 9.2 }, kubah_perak: { lod: [18, 60], r: 1.7, cy: 0.6 }, nb_langkan: { lod: [24, 70], r: 3.3, cy: 0.6, far: 420 }, nb_ombak: { lod: [40, 120], r: 5.4, cy: 0.8 }, nb_rel: { lod: [45, 120], r: 29.5, cy: 0.2, far: 420 }, nb_tembok: { lod: [30, 90], r: 5.8, cy: 1.4, far: 300 }, nb_daun_pagar: { lod: [22, 60], r: 2.2, cy: 1.3 }, kubah_timbal_tinggi: { lod: [18, 60], r: 1.7, cy: 0.7 },
  payung: { lod: [34, 80], r: 19.7, cy: 7 }, payung_tutup: { lod: [36, 110], r: 10.7, cy: 10.5 }, payung_dalam: { lod: [34, 80], r: 19.7, cy: 7 }, payung_dalam_tutup: { lod: [36, 110], r: 10.7, cy: 10.5 },
  menara_nb104: { lod: [60, 170], r: 52.3, cy: 51.8 }, menara_nb70: { lod: [50, 150], r: 35.3, cy: 34.8 }, menara_utama: { lod: [50, 150], r: 35.3, cy: 34.8 }, menara_salam: { lod: [50, 150], r: 35.3, cy: 34.8 },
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
/** setengah lebar bukaan pintu bangunan Utsmani: persegi 4 × 4,6 m, sama dengan modulnya; lebih sempit daripada portal perluasan */
export const OTTOMAN_DOOR = 2
/** modul dinding dibuat setinggi 12 m; diregangkan ke puncak dinding 13 m */
const WALL_SY = MQ.wallH / 12
/** gerbang besar di pintu `g` pada dinding `s`, bila ada */
const bigOn = (s: WallSeg, g: number) => (s.a[1] === s.b[1] ? bigGateAt(g, s.a[1]) : bigGateAt(s.a[0], g))
/** dinding tidak dipasang selebar modul gerbangnya: portal tunggal 10 m, atau muka gerbang besar beserta dua menara pintunya */
const wallGap = (s: WallSeg) => (g: number) => { const b = bigOn(s, g); return b ? gateFace(b.kind) + GATE.tower : PORTAL_HALF }
/** celah tabrakan di garis dinding: bukaan pintu tunggal, atau seluruh muka gerbang besar (pintunya ada di muka gerbang, 6 m di luar) */
const wallOpen = (s: WallSeg) => (g: number) => { const b = bigOn(s, g); return b ? gateFace(b.kind) : isOttoman(s) ? OTTOMAN_DOOR : DOOR_HALF }
/** dinding luar bangunan Utsmani: sisi kiblat dan kedua sisi di selatan perluasan; dindingnya lain dari dinding perluasan */
export const isOttoman = (s: WallSeg) => Math.max(s.a[1], s.b[1]) > MQ.zWing + 1
export const ottomanWalls = (): Mod[] => along(pairs(MOSQUE_WALLS.filter(isOttoman).flatMap((s) => solidRuns(s, wallGap(s)))), 6, 0, WALL_SY, MOSQUE_POLY)
export const nabawiWalls = (): Mod[] => [
  ...along(pairs(MOSQUE_WALLS.filter((s) => !isOttoman(s)).flatMap((s) => solidRuns(s, wallGap(s)))), 6, 0, WALL_SY, MOSQUE_POLY),
  ...along(pairs(OLD_WALLS.flatMap((s) => solidRuns(s, PORTAL_HALF))), 6, 0, WALL_SY, OLD_POLY),
]
/** ruas dinding padat untuk tabrakan */
export const wallSolids = (): { a: Pt; b: Pt }[] => [...MOSQUE_WALLS.flatMap((s) => solidRuns(s, wallOpen(s))), ...OLD_WALLS.flatMap((s) => solidRuns(s, DOOR_HALF))]
const gatesOf = (walls: WallSeg[], poly: Pt[], sy = 1): Mod[] => walls.flatMap((s) => s.gates.filter((g) => !bigOn(s, g)).map((g): Mod => {
  const alongX = s.a[1] === s.b[1], x = alongX ? g : s.a[0], z = alongX ? s.a[1] : g, inP = inPoly(x + (alongX ? 0 : 2), z + (alongX ? 2 : 0), poly)
  return { p: [x, 0, z], ry: alongX ? (inP ? Math.PI : 0) : inP ? -Math.PI / 2 : Math.PI / 2, ...(sy === 1 ? {} : { s: [1, sy, 1] as [number, number, number] }) }
}))
/** portal tunggal setinggi 14 m; pintu bangunan lama berada di bawah langit-langit perluasan, jadi modulnya direndahkan menjadi 12,3 m */
export const nabawiGates = (): Mod[] => [...gatesOf(MOSQUE_WALLS.filter((s) => !isOttoman(s)), MOSQUE_POLY), ...gatesOf(OLD_WALLS, OLD_POLY, 0.88)]
/** pintu luar bangunan Utsmani (Bab as-Salam sampai Bab al-Baqi') */
export const ottomanGates = (): Mod[] => gatesOf(MOSQUE_WALLS.filter(isOttoman), MOSQUE_POLY)
export const nabawiFences = (): Mod[] => along(pairs(fenceRuns()), 4, 0)
/** daun gerbang pagar, dua tiap gerbang, terbuka 90 derajat ke dalam halaman; engselnya di pilar */
export const LEAF_W = 2.6
export function fenceLeaves(): Mod[] {
  return FENCE_GATES.flatMap((g) => {
    const e = ringEdges.reduce((m, c) => (near(g.x, g.z, c) < near(g.x, g.z, m) ? c : m)), L = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]), ux = (e[1][0] - e[0][0]) / L, uz = (e[1][1] - e[0][1]) / L
    const dalam = inPoly(g.x - uz * 2, g.z + ux * 2, PLAZA_RING) ? 1 : -1, nx = -uz * dalam, nz = ux * dalam
    // sumbu +x modul diputar ke arah dalam halaman
    return [-1, 1].map((s): Mod => ({ p: [g.x + ux * s * (g.half - 0.8) + nx * 0.75, 0, g.z + uz * s * (g.half - 0.8) + nz * 0.75], ry: Math.atan2(-nz, nx) }))
  })
}
/** pilar di kedua tepi tiap celah gerbang pagar (ujung ruas pagar yang bukan sudut halaman) */
export function fencePiers(): Mod[] {
  const corner = (p: Pt) => PLAZA_RING.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.3), seen = new Set<string>(), out: Mod[] = []
  for (const r of fenceRuns()) for (const p of [r.a, r.b]) { const k = `${p[0].toFixed(1)},${p[1].toFixed(1)}`; if (!corner(p) && !seen.has(k)) { seen.add(k); out.push(at(p[0], p[1])) } }
  return out
}
/** bangunan layanan halaman, diskala dari modul 15 × 15 m ke tapaknya di peta */
export const serviceMods = (): Mod[] => SERVICES.map((v) => ({ p: [v.x, 0, v.z], s: [v.w / 15, 1, v.d / 15] }))
/** papan nomor: gerbang pagar (menghadap ke luar dan ke dalam) dan bangunan layanan (muka utara dan selatan) */
export interface Label { lines: string[]; p: [number, number, number]; ry: number; w: number }
export function plazaLabels(): Label[] {
  const out: Label[] = []
  for (const g of FENCE_GATES) {
    const e = ringEdges.reduce((m, c) => (near(g.x, g.z, c) < near(g.x, g.z, m) ? c : m)), ang = Math.atan2(e[1][1] - e[0][1], e[1][0] - e[0][0]), nx = -Math.sin(ang), nz = Math.cos(ang)
    const lines = [`Gerbang ${g.n} · Gate ${g.n}`, `بوابة ${g.n.replace('–', ' - ')}`], ux = Math.cos(ang) * (g.half + 0.1), uz = Math.sin(ang) * (g.half + 0.1)
    for (const sd of [1, -1]) out.push({ lines, p: [g.x - ux * sd + nx * sd * 0.72, 3.5, g.z - uz * sd + nz * sd * 0.72], ry: Math.atan2(nx * sd, nz * sd), w: 3.2 })
  }
  for (const v of SERVICES) for (const sd of [1, -1]) out.push({ lines: [`${v.n} · Toilet · Wudu`, 'دورات المياه · وضوء'], p: [v.x, SERVICE_H - 1.35, v.z + sd * (v.d / 2 + 0.45)], ry: sd > 0 ? 0 : Math.PI, w: 5.4 })
  return out
}
/** titik tengah tiap pintu tunggal (dinding luar dan dinding bangunan lama), dengan arah dindingnya */
export const gateSpots = (): { x: number; z: number; alongX: boolean }[] => [...MOSQUE_WALLS, ...OLD_WALLS].flatMap((s) => s.gates.filter((g) => !bigOn(s, g)).map((g) => { const alongX = s.a[1] === s.b[1]; return { x: alongX ? g : s.a[0], z: alongX ? s.a[1] : g, alongX } }))
/** di depan atau di belakang pintu tunggal: selebar bukaan ditambah 1 m, sedalam `deep` m ke dua arah */
export const nearGate = (x: number, z: number, deep = 8) => gateSpots().some((g) => (g.alongX ? Math.abs(x - g.x) < DOOR_HALF + 1 && Math.abs(z - g.z) < deep : Math.abs(z - g.z) < DOOR_HALF + 1 && Math.abs(x - g.x) < deep))

// ---------- gerbang besar: muka gerbang 6 m di luar garis dinding, pintu 3 × 6 m tiap satu petak, dua menara pintu
/** titik pada gerbang `g`: `u` sepanjang dinding dari sumbunya, `d` ke arah luar dari garis dinding */
const gatePt = (g: (typeof BIG_GATES)[number], u: number, d: number): Pt => (g.alongX ? [g.x + u, g.z + g.out * d] : [g.x + g.out * d, g.z + u])
const doorOffsets = (k: GateKind) => Array.from({ length: gateDoors(k) }, (_, i) => (i - (gateDoors(k) - 1) / 2) * GATE.pitch)
export const bigGateMods = (kind: GateKind): Mod[] => BIG_GATES.filter((g) => g.kind === kind).map((g) => ({ p: [g.x, 0, g.z], ry: g.alongX ? (g.out > 0 ? 0 : Math.PI) : g.out > 0 ? Math.PI / 2 : -Math.PI / 2 }))
/** titik tengah tiap pintu gerbang besar, di muka gerbangnya */
export const bigDoors = (): { p: Pt; alongX: boolean }[] => BIG_GATES.flatMap((g) => doorOffsets(g.kind).map((u) => ({ p: gatePt(g, u, GATE.porch), alongX: g.alongX })))
/** tabrakan gerbang besar: ruas padat muka gerbang di antara pintunya, dan dua menara pintu sebagai kotak */
export function bigGateSolids(): { runs: { a: Pt; b: Pt }[]; towers: Rect[] } {
  const runs: { a: Pt; b: Pt }[] = [], towers: Rect[] = []
  for (const g of BIG_GATES) {
    const W = gateFace(g.kind), axis = g.alongX ? g.x : g.z
    runs.push(...solidRuns({ a: gatePt(g, -W, GATE.porch), b: gatePt(g, W, GATE.porch), gates: doorOffsets(g.kind).map((u) => axis + u) }, GATE.doorW / 2))
    for (const sgn of [-1, 1]) {
      const p = gatePt(g, sgn * W, -0.75), q = gatePt(g, sgn * (W + GATE.tower), GATE.towerOut)
      towers.push({ x0: Math.min(p[0], q[0]), x1: Math.max(p[0], q[0]), z0: Math.min(p[1], q[1]), z1: Math.max(p[1], q[1]) })
    }
  }
  return { runs, towers }
}
/** tiang marmer berpasangan di serambi depan tiap gerbang besar: letaknya sama dengan di modulnya (2,5 m dari sumbu pintu, 7,45 m dari garis dinding) */
export const PORCH_PAIR = { u: 2.5, d: 7.45, half: 0.36 } as const
export const porchPairs = (): Pt[] => BIG_GATES.flatMap((g) => doorOffsets(g.kind).flatMap((u) => [-1, 1].map((s) => gatePt(g, u + s * PORCH_PAIR.u, PORCH_PAIR.d))))
/** nomor pintu dari angka emas di muka menara pintu dan portal tunggal */
export interface GateNumber { t: string; p: [number, number, number]; ry: number; h: number }
const arabic = (n: number) => String(n).replace(/\d/g, (d) => String.fromCharCode(0x660 + +d))
/**
 * Nomor pintu berurutan searah jarum jam dari Bab as-Salam (1) sampai Bab al-Baqi' (41), jadi dilihat dari luar nomor kecil ada di kanan.
 * Gerbang berpintu tujuh bernomor tiga: menara kiri nomor terbesar, menara kanan nomor terkecil, masing-masing angka Latin di kiri ceruk dan angka
 * Arab di kanannya; gerbang bernomor satu memakai Latin di menara kiri dan Arab di menara kanan. Tinggi hurufnya PERKIRAAN dari gambar.
 */
export function gateNumbers(): GateNumber[] {
  const out: GateNumber[] = []
  for (const g of BIG_GATES) {
    const m = GATE_SIGNS.find((s) => Math.abs(s.x - g.x) < 0.1 && Math.abs(s.z - g.z) < 0.1)!.text.match(/^(\d+)(?:–(\d+))?/)!, lo = +m[1], hi = +(m[2] ?? m[1]), W = gateFace(g.kind) + GATE.tower / 2
    const ry = g.alongX ? (g.out > 0 ? 0 : Math.PI) : g.out > 0 ? Math.PI / 2 : -Math.PI / 2, flip = g.alongX ? g.out : -g.out
    const put = (t: string, u: number) => { const p = gatePt(g, u * flip, GATE.towerOut + 0.08); out.push({ t, p: [p[0], 5.2, p[1]], ry, h: 0.85 }) }
    if (lo === hi) { put(String(lo), -W - 2.5); put(arabic(lo), W + 2.5) } else for (const [n, c] of [[hi, -W], [lo, W]]) { put(String(n), c - 2.5); put(arabic(n), c + 2.5) }
  }
  // pintu tunggal bernomor satu: Latin di kiri, Arab di kanan, menempel di petak dindingnya (dilihat dari luar)
  for (const g of [...gatesOf(MOSQUE_WALLS, MOSQUE_POLY)]) {
    const sign = GATE_SIGNS.find((s) => Math.abs(s.x - g.p[0]) < 0.1 && Math.abs(s.z - g.p[2]) < 0.1), n = sign?.text.match(/^(\d+) /)?.[1], ry = g.ry ?? 0
    if (n) for (const [t, u] of [[n, -3.85], [arabic(+n), 3.85]] as const) out.push({ t, p: [g.p[0] + Math.cos(ry) * u + Math.sin(ry) * 1.33, 7.7, g.p[2] - Math.sin(ry) * u + Math.cos(ry) * 1.33], ry, h: 0.8 })
  }
  return out
}
/** tiang di garis dinding lama tiap gerbang besar: di antara petak pintunya dan menempel menara pintunya */
export const porchColumns = (): Pt[] => BIG_GATES.flatMap((g) => Array.from({ length: gateDoors(g.kind) + 1 }, (_, i) => gatePt(g, -gateFace(g.kind) + i * GATE.pitch, 0)))
/** lengkung di garis dinding lama, satu per petak pintu */
export const porchArches = (): Mod[] => BIG_GATES.flatMap((g) => doorOffsets(g.kind).map((u): Mod => { const [x, z] = gatePt(g, u, 0); return { p: [x, 0, z], ...(g.alongX ? {} : { ry: Math.PI / 2 }) } }))
/** tapak serambi tiap gerbang besar (untuk atap) dan titik tengah tiap petaknya (untuk langit-langit) */
export const porchRects = (): Rect[] => BIG_GATES.map((g) => { const W = gateFace(g.kind), p = gatePt(g, -W, 0), q = gatePt(g, W, GATE.porch); return { x0: Math.min(p[0], q[0]), x1: Math.max(p[0], q[0]), z0: Math.min(p[1], q[1]), z1: Math.max(p[1], q[1]) } })
const porchBays = (): Pt[] => BIG_GATES.flatMap((g) => doorOffsets(g.kind).map((u) => gatePt(g, u, GATE.porch / 2)))
/** tujuh kubah Gerbang Raja Fahd: satu di atas tiap petak pintu dan tiap menara pintu, yang tengah lebih besar; bentuk dan susunannya ESTIMASI (ada di dalam modulnya) */
export const FAHD_DOMES = 7

// ---------- bangunan eskalator
export const inEscalator = (x: number, z: number, m = 0) => ESCALATORS.some((e) => Math.abs(x - e.c[0]) < e.hx + m && Math.abs(z - e.c[1]) < e.hz + m)
/** modul 15 × 9 m menghadap utara (ke dalam ruang), diskala ke ukuran tiap bangunan */
export const escalatorMods = (): Mod[] => ESCALATORS.map((e) => ({ p: [e.c[0], 0, e.c[1]], ry: Math.PI, s: [e.hx / 7.5, 1, e.hz / 4.5] }))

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
/**
 * Ruang lega 18 × 18 m berplafon datar dengan satu lampu besar di tengahnya, tanpa tiang dan lengkung di dalamnya; di keempat sudutnya empat tiang
 * berkelompok (bentuk dari gambar kiriman pemilik proyek). Letak dan jumlahnya PERKIRAAN: satu di poros Gerbang Raja Fahd dengan dua di sisinya, dan
 * tiga di tiap ruang di antara dua deret kubah. [i, j] = petak tengahnya.
 */
export const LEGA_NB: [number, number][] = [[28, 10], [34, 10], [40, 10], ...[10, 19, 28].flatMap((j): [number, number][] => [[13, j], [55, j]])]
const legaNode = (i: number, j: number) => LEGA_NB.some(([a, b]) => i >= a && i <= a + 1 && j >= b && j <= b + 1)
const sudutLega = (i: number, j: number) => LEGA_NB.some(([a, b]) => (i === a - 1 || i === a + 2) && (j === b - 1 || j === b + 2))
/** jarak bebas tiang dari sumbu menara: dua menara sisi kiblat mengisi tepat satu petak bagian Utsmani, tiang di sudut petaknya tetap ada */
export const minaretClear = (i: number) => (i < 2 ? 2 : 5.5)
const nearMinaret = (x: number, z: number) => MINARETS.some((m, i) => Math.hypot(m[0] - x, m[1] - z) < minaretClear(i))
/** tiang perluasan Raja Fahd beserta nomor kisinya */
export function wingCells(): { p: Pt; i: number; j: number }[] {
  const out: { p: Pt; i: number; j: number }[] = []
  for (let i = 1; i < NB_COLS; i++) for (let j = 1; j < NB_ROWS; j++) {
    const x = gx(i), z = gz(j)
    // tiang di garis kisi yang menempel dinding bangunan lama tetap ada (sebagai tiang tempel); hanya yang di dalamnya dibuang
    if (inOld(x, z, 0.1) || domeNode(i, j) || legaNode(i, j) || nearMinaret(x, z) || nearGate(x, z) || inEscalator(x, z, 0.8)) continue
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
    // di bagian Utsmani pintu jatuh di tengah lorong; hanya garis tiang pertama (2,1 m dari dinding) yang ditiadakan di depannya
    if (inRect(x, z, CHAMBER, -0.1) || nearMinaret(x, z) || nearGate(x, z, 4)) return
    out.push({ p: [x, z], i, j })
  }))
  return out
}
export const ottomanColumns = (): Pt[] => ottomanCells().map((c) => c.p)
/** tiang perluasan Raja Fahd dan perluasan Saudi pertama (modul `nd_tiang`) */
export const saudiColumns = (): Pt[] => [...[...wingCells(), ...oldCells()].map((c) => c.p), ...porchColumns()]
/** simpul bertiang empat: sudut ruang lega, dan sudut dua halaman dalam bila bertiang */
let _simpul: Pt[] | null = null
export const simpulKelompok = (): Pt[] => (_simpul ??= [...wingCells().filter((c) => sudutLega(c.i, c.j)).map((c) => c.p), ...oldCells().filter(({ p: [x, z] }) => COURTS.some((c) => (Math.abs(x - c.x0) < 0.1 || Math.abs(x - c.x1) < 0.1) && (Math.abs(z - c.z0) < 0.1 || Math.abs(z - c.z1) < 0.1))).map((c) => c.p)])
/** empat tiang ramping satu kelompok: jaraknya dari pusat simpul, skala tebalnya terhadap tiang tunggal, dan jari-jari tabrakan kelompoknya */
export const KELOMPOK = { geser: 0.5, tebal: 0.62, r: 1 } as const
/** tiang yang digambar: satu di tiap simpul, atau empat di simpul berkelompok */
export function tiangSaudi(): Mod[] {
  const k = new Set(simpulKelompok().map(String)), g = KELOMPOK.geser, t = KELOMPOK.tebal
  return saudiColumns().flatMap((p): Mod[] => (k.has(String(p)) ? [[-g, -g], [g, -g], [-g, g], [g, g]].map(([a, b]): Mod => ({ p: [p[0] + a, 0, p[1] + b], s: [t, 1, t] })) : [at(p[0], p[1])]))
}
export const nabawiColumns = (): Pt[] => [...saudiColumns(), ...ottomanColumns()]
/** lengkung di antara dua tiang yang bersebelahan di kisinya; modulnya berbentang `span`, diskala ke jarak tiangnya */
function archesOf(cells: { p: Pt; i: number; j: number }[], span: number): Mod[] {
  const out: Mod[] = [], at2 = new Map(cells.map((c) => [`${c.i},${c.j}`, c.p]))
  const sc = (d: number) => (Math.abs(d - span) < 1e-6 ? {} : { s: [d / span, 1, 1] as [number, number, number] })
  for (const { p: [x, z], i, j } of cells) {
    const e = at2.get(`${i + 1},${j}`), s = at2.get(`${i},${j + 1}`)
    if (e) out.push({ p: [(x + e[0]) / 2, 0, z], ...sc(e[0] - x) })
    if (s) out.push({ p: [x, 0, (z + s[1]) / 2], ry: Math.PI / 2, ...sc(s[1] - z) })
  }
  return out
}
export const saudiArches = (): Mod[] => [...archesOf(wingCells(), BAY), ...archesOf(oldCells(), BAY), ...porchArches()]
export const ottomanArches = (): Mod[] => archesOf(ottomanCells(), OT_BAY.z)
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
    out.push({ x, z, w, d, domed: w > 4.5 && d > 4.5 && !inRect(x, z, CHAMBER) && !MINARETS.slice(0, 2).some((m) => Math.abs(m[0] - x) < 1 && Math.abs(m[1] - z) < 1) })
  }
  return out
}
/** petak langit-langit 6 × 6 m bagian Saudi, satu per petak kisi; di bangunan lama diregangkan ke petaknya. Bagian Utsmani: nabawiDalamModules.ts */
export function saudiCeiling(): Mod[] {
  const out: Mod[] = []
  for (let i = 0; i < NB_COLS; i++) for (let j = 0; j < NB_ROWS; j++) if (wingBay(i, j)) out.push(at(gx(i + 0.5), gz(j + 0.5)))
  for (const [x, z] of porchBays()) out.push(at(x, z))
  for (let a = 0; a + 1 < OLD_XS.length; a++) for (let b = 0; b + 1 < OLD_ZS.length; b++) {
    const x = (OLD_XS[a] + OLD_XS[a + 1]) / 2, z = (OLD_ZS[b] + OLD_ZS[b + 1]) / 2
    if (!COURTS.some((c) => inRect(x, z, c))) out.push({ p: [x, 0, z], s: [(OLD_XS[a + 1] - OLD_XS[a]) / BAY, 1, (OLD_ZS[b + 1] - OLD_ZS[b]) / BAY] })
  }
  return out
}
/** bidang atap: tiap baris petak perluasan dipotong di petak kubah dan di bangunan lama, lalu atap bangunan lama di sekeliling dua halamannya */
export function nabawiRoof(): Rect[] {
  const out: Rect[] = [...porchRects()]
  for (let j = 0; j < NB_ROWS; j++) for (let i = 0; i < NB_COLS; i++) {
    if (!wingBay(i, j)) continue
    let e = i; while (e + 1 < NB_COLS && wingBay(e + 1, j)) e++
    out.push({ x0: gx(i), x1: gx(e + 1), z0: gz(j), z1: gz(j + 1) }); i = e
  }
  const x0 = OLD_RX0, x1 = OLD_RX1, z0 = OLD_RZ0, [n, s] = COURTS
  out.push({ x0, x1, z0, z1: n.z0 }, { x0, x1, z0: n.z1, z1: s.z0 }, { x0, x1, z0: s.z1, z1: MQ.zQibla }, ...[n, s].flatMap((c) => [{ x0, x1: c.x0, z0: c.z0, z1: c.z1 }, { x0: c.x1, x1, z0: c.z0, z1: c.z1 }]))
  return out
}
/** lampu gantung di tengah petak, tiap tiga petak ke dua arah; titik gantungnya di langit-langit */
export function nabawiLamps(): Mod[] {
  const out: Mod[] = [], y = MQ.ceil
  for (let i = 1; i < NB_COLS; i += 3) for (let j = 1; j < NB_ROWS; j += 3) if (wingBay(i, j) && !DOME_BAYS.some(([a, b]) => Math.abs(i - a - 1) < 3 && Math.abs(j - b - 1) < 3)) out.push({ ...at(gx(i + 0.5), gz(j + 0.5), y), ...(LEGA_NB.some(([a, b]) => a === i && b === j) ? { s: [1.5, 1.25, 1.5] as [number, number, number] } : {}) })
  for (let a = 2; a + 1 < OLD_XS.length; a += 3) for (let b = 1; b + 1 < OLD_ZS.length; b += 3) { const x = (OLD_XS[a] + OLD_XS[a + 1]) / 2, z = (OLD_ZS[b] + OLD_ZS[b + 1]) / 2; if (!COURTS.some((c) => inRect(x, z, c, 3))) out.push(at(x, z, y)) }
  return out
}
/** tembok rendah di depan dinding timur bangunan Utsmani, di antara dua pintunya (letak dan ukurannya PERKIRAAN dari gambar kiriman pemilik proyek) */
export const LOW_WALL: Rect = { x0: MQ.oldX1 + 0.75, x1: MQ.oldX1 + 3.2, z0: -45.3, z1: -35.7 }
export const lowWalls = (): Mod[] => [{ p: [LOW_WALL.x1 - 0.2, 0, (LOW_WALL.z0 + LOW_WALL.z1) / 2], ry: Math.PI / 2 }]
/** sejauh ini tiap kubah geser bergeser ke utara saat dibuka: satu petak penuh (m) */
export const DOME_SLIDE = 18
export const slidingDomes = (): Mod[] => SLIDING_DOMES.map(([x, z]) => at(x, z, MQ.roof))
/** batas tiap petak kubah */
export const domeCourts = (): Rect[] => DOME_BAYS.map(([i, j]) => ({ x0: gx(i), x1: gx(i + DOME_SPAN), z0: gz(j), z1: gz(j + DOME_SPAN) }))
export const greenDome = (): Mod[] => [at(DOME[0], DOME[1], MQ.wallH)]
/** petak di belakang Mihrab Utsmani dan di balik Bab as-Salam: kubahnya lebih besar (sumber menyebut keduanya sesudah Kubah Hijau) */
const BIG_DOMES: Pt[] = [[RAWDAH.x0 + 1.5 * OT_BAY.x, OT_ZS[OT_ZS.length - 1] - OT_BAY.z / 2], [OT_XS[0] + OT_BAY.x / 2, MUWAJAHAH_Z]]
/** kubah kecil berlapis timah di atap bagian Utsmani: satu di tiap petak penuh; garis tengahnya estimasi */
// ---------- atap: pembagian bidang dan benda di atasnya (bentuk dan lebar jalurnya PERKIRAAN dari gambar kiriman pemilik proyek)
export type RoofKind = 'petak' | 'pinggir' | 'lama' | 'timbal'
/** lebar jalur marmer kebiruan di tepi luar atap, dan di sekeliling bangunan lama (m) */
export const ROOF_EDGE = 10, ROOF_INNER = 6
/** jenis bidang atap di titik (x, z): marmer berpetak, jalur tepi, atap bangunan lama, atau timbal bagian Utsmani */
export function roofKind(x: number, z: number): RoofKind {
  if (x > OLD_RX0 && x < OLD_RX1 && z > OLD_RZ0) return z > MQ.zOttoman ? 'timbal' : 'lama'
  const inner = x > OLD_RX0 - ROOF_INNER && x < OLD_RX1 + ROOF_INNER && z > OLD_RZ0 - ROOF_INNER
  return inner || x < MQ.x0 + ROOF_EDGE || x > MQ.x1 - ROOF_EDGE || z < MQ.zNorth + ROOF_EDGE || z > MQ.zWing - ROOF_EDGE ? 'pinggir' : 'petak'
}
/** atap datar dipotong di batas jenis bidangnya */
export function roofZones(): (Rect & { kind: RoofKind })[] {
  const xs = [MQ.x0 + ROOF_EDGE, OLD_RX0 - ROOF_INNER, OLD_RX0, OLD_RX1, OLD_RX1 + ROOF_INNER, MQ.x1 - ROOF_EDGE], zs = [MQ.zNorth + ROOF_EDGE, OLD_RZ0 - ROOF_INNER, OLD_RZ0, MQ.zWing - ROOF_EDGE, MQ.zOttoman]
  const cut = (a: number, b: number, at: number[]) => { const p = [a, ...at.filter((v) => v > a + 1e-6 && v < b - 1e-6), b]; return p.slice(1).map((v, i) => [p[i], v]) }
  return nabawiRoof().flatMap((r) => cut(r.x0, r.x1, xs).flatMap(([x0, x1]) => cut(r.z0, r.z1, zs).map(([z0, z1]) => ({ x0, x1, z0, z1, kind: roofKind((x0 + x1) / 2, (z0 + z1) / 2) }))))
}
/** langkan putih di batas jalur tepi dan bidang berpetak */
export function roofRails(): Mod[] {
  const a = MQ.x0 + ROOF_EDGE, b = MQ.x1 - ROOF_EDGE, n = MQ.zNorth + ROOF_EDGE, s = MQ.zWing - ROOF_EDGE, w = OLD_RX0 - ROOF_INNER, e = OLD_RX1 + ROOF_INNER, m = OLD_RZ0 - ROOF_INNER
  return along([[[a, n], [b, n]], [[b, n], [b, s]], [[b, s], [e, s]], [[e, s], [e, m]], [[e, m], [w, m]], [[w, m], [w, s]], [[w, s], [a, s]], [[a, s], [a, n]]], 6, 0).map((k) => ({ ...k, p: [k.p[0], MQ.roof, k.p[2]] }))
}
/** atap bergelombang di tepi timur, barat dan utara bangunan lama, selebar 8 m; dilewati di dekat menara */
export function roofWaves(): Mod[] {
  const free = (x: number, z: number) => MINARETS.every((p) => Math.hypot(p[0] - x, p[1] - z) > 8.5), out: Mod[] = []
  for (let z = OLD_RZ0 + 13; z < MQ.zOttoman - 6; z += 6) for (const [x, ry] of [[OLD_RX0 + 5, Math.PI / 2], [OLD_RX1 - 5, Math.PI / 2]]) if (free(x, z)) out.push({ p: [x, MQ.roof, z], ry })
  for (let x = OLD_RX0 + 13; x < OLD_RX1 - 12; x += 6) if (free(x, OLD_RZ0 + 5)) out.push({ p: [x, MQ.roof, OLD_RZ0 + 5] })
  return out
}
export function silverDomes(): Mod[] {
  const big = (b: { x: number; z: number }) => BIG_DOMES.some((p) => Math.hypot(p[0] - b.x, p[1] - b.z) < 1)
  // garis tengahnya berselang besar dan kecil, seperti di gambar; yang terbesar tetap muat di petaknya (5 m)
  const ukuran = [2, 1.5, 2.05, 1.4, 1.65]
  return ottomanBays().filter((b) => b.domed).map((b): Mod => { const k = big(b) ? 3.1 : inRect(b.x, b.z, CHAMBER, 3) ? 1.35 : ukuran[domeKind(b.x, b.z)]; return { p: [b.x, MQ.roof, b.z], s: [k, k, k] } })
}
/** ragam kubah timbal di petak (x, z): 0 sampai 4, berselang ke dua arah */
export const domeKind = (x: number, z: number) => (Math.round(x / OT_BAY.x) * 2 + Math.round(z / OT_BAY.z) * 3 + 500) % 5
/** kubah timbal bertambur berjendela: dua ragam terbesar */
export const tallDome = (d: Mod) => d.s![0] >= 2
/** kubah kecil di antara empat kubah petak, sebagian lonjong; letak dan ukurannya PERKIRAAN dari gambar */
export function smallDomes(): Mod[] {
  const d = silverDomes(), out: Mod[] = []
  for (let i = 1; i < OT_XS.length - 1; i++) for (let j = 1; j < OT_ZS.length - 1; j++) {
    const x = OT_XS[i], z = OT_ZS[j], ruang = Math.min(...d.map((q) => Math.hypot(q.p[0] - x, q.p[2] - z) - q.s![0] * 1.08))
    if (ruang < 0.8 || inRect(x, z, CHAMBER, 3) || MINARETS.some((m) => Math.hypot(m[0] - x, m[1] - z) < 5)) continue
    const k = Math.min(1.35, ruang * 0.9), l = (i + j) % 3 === 0 ? 0.72 : 1
    out.push({ p: [x, MQ.roof, z], s: [k, k * 0.95, k * l] })
  }
  return out
}
/** empat menara lama 70 m (dua yang di sisi kiblat berkaki 4,7 m menurut tapaknya di peta), enam menara perluasan Raja Fahd 104 m */
/** menara per bentuk: barat daya (Bab as-Salam), tenggara (menara utama), dua dari perluasan pertama, enam dari perluasan kedua */
export const minaretKind = (i: number): MinaretKind => (i === 0 ? 'menara_salam' : i === 1 ? 'menara_utama' : i < 4 ? 'menara_nb70' : 'menara_nb104')
export const minaretMods = (kind: MinaretKind): Mod[] => MINARETS.flatMap(([x, z], i): Mod[] => (minaretKind(i) === kind ? [at(x, z)] : []))
/** rak mushaf di sebagian tiang perluasan Raja Fahd dan perluasan Saudi pertama */
export const shelves = (): Mod[] => saudiColumns().filter((p, i) => i % 9 === 0 && !simpulKelompok().some((k) => k[0] === p[0] && k[1] === p[1])).map(([x, z]) => at(x + 1.4, z))
/** dispenser zamzam: dua di tengah petak bagian Utsmani, satu di bangunan lama, lima di tengah petak perluasan */
export const ZAMZAM: Pt[] = [[OT_XS[2] + OT_BAY.x / 2, -55.5], [OT_XS[3] + OT_BAY.x / 2, -55.5], [40, -70], ...([[3, 28], [65, 28], [32, 2], [16, 2], [50, 2]] as [number, number][]).map(([i, j]): Pt => [gx(i + 0.5), gz(j + 0.5)])]

// ---------- payung halaman: 250 buah (jumlah dari sumber), 26 × 26 m, dua ketinggian berselang (14,04 m dan 15,03 m)
export const UMBRELLA_PITCH = 26, UMBRELLA_COUNT = 250
/** poros jalan kaki di halaman yang tidak boleh tertutup tiang payung */
const LANES: [Pt, Pt][] = [[[-90, 100], [-90, -30]], [[0, 118], [0, 20]], [[-300, 6], [80, 6]], [[62, -30.5], [80, -14]], [[80, -14], [197, -4.25]], [[-90, 20], [0, 20]]]
const near = (x: number, z: number, [[ax, az], [bx, bz]]: [Pt, Pt]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.sqrt((x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2) }
const ringEdges: [Pt, Pt][] = PLAZA_RING.map((a, i) => [a, PLAZA_RING[(i + 1) % PLAZA_RING.length]])
const mosqueEdges: [Pt, Pt][] = MOSQUE_POLY.map((a, i) => [a, MOSQUE_POLY[(i + 1) % MOSQUE_POLY.length]])
/** di dalam pagar halaman, paling sedikit `m` meter dari pagar */
export const inPlaza = (x: number, z: number, m = 0) => inPoly(x, z, PLAZA_RING) && ringEdges.every((e) => near(x, z, e) >= m)
/** jarak dari titik di halaman ke dinding masjid (0 bila di dalam bangunan) */
export const mosqueDist = (x: number, z: number) => (inPoly(x, z, MOSQUE_POLY) ? 0 : Math.min(...mosqueEdges.map((e) => near(x, z, e))))
/** tapak bangunan layanan `v` ditambah `m` meter */
export const inService = (x: number, z: number, m = 0) => SERVICES.some((v) => Math.abs(x - v.x) < v.w / 2 + m && Math.abs(z - v.z) < v.d / 2 + m)
/** tajuk payung (setengah lebar 13 m) tidak boleh mengenai muka gerbang besar dan menara pintunya, dan tiangnya tidak boleh berdiri di poros gerbang */
const nearBigGate = (x: number, z: number) => BIG_GATES.some((g) => {
  const u = g.alongX ? x - g.x : z - g.z, d = (g.alongX ? z - g.z : x - g.x) * g.out
  return d > 0 && ((Math.abs(u) < gateFace(g.kind) + GATE.tower + 13.5 && d < GATE.towerOut + 13.5) || (Math.abs(u) < 4 && d < 80))
})
/**
 * Tiang payung di kisi 26 m: di dalam pagar (paling sedikit 9 m dari pagar), 14 m dari dinding masjid, di luar bangunan layanan,
 * poros jalan dan depan gerbang. Dari titik kisi yang lolos diambil 250 yang terdekat ke masjid. Jumlah dari sumber; LETAKNYA perkiraan.
 */
/** satu titik kisi payung: 13 m di timur sumbu Gerbang Raja Fahd */
export const umbrellaOrigin: Pt = [(MQ.x0 + MQ.x1) / 2 + UMBRELLA_PITCH / 2, 1]
export function plazaUmbrellas(): Mod[] {
  // kisi simetris terhadap sumbu Gerbang Raja Fahd: tiang 13 m di kiri dan kanan sumbu
  const [ox, oz] = umbrellaOrigin
  const c: { x: number; z: number; i: number; j: number; d: number }[] = []
  for (let i = -14; i <= 14; i++) for (let j = -22; j <= 6; j++) {
    const x = ox + i * UMBRELLA_PITCH, z = oz + j * UMBRELLA_PITCH
    if (!inPlaza(x, z, 9) || mosqueDist(x, z) < 14 || inService(x, z, 1.6) || nearBigGate(x, z) || LANES.some((l) => near(x, z, l) < 1.8) || FENCE_GATES.some((g) => Math.hypot(x - g.x, z - g.z) < 14)) continue
    c.push({ x, z, i, j, d: mosqueDist(x, z) })
  }
  return c.sort((p, q) => p.d - q.d || p.z - q.z || p.x - q.x).slice(0, UMBRELLA_COUNT).map(({ x, z, i, j }) => ({ p: [x, 0, z], s: [1, (((i + j) % 2) + 2) % 2 ? 15.03 / 14.04 : 1, 1] }))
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

/**
 * Tempat jamaah di petak karpet, bebas dari tiang, halaman dalam, wadah Zamzam dan orang lain: pria di ruang depan (selatan), wanita di dua area di utara (NABAWI_WOMEN).
 * Saf depan lebih penuh daripada saf belakang. Jumlah dan sebarannya PERKIRAAN, jauh di bawah keadaan ramai.
 */
export function nabawiSitters(count: number, female = false): Pt[] {
  let s = female ? 91 : 77
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647), cols = nabawiColumns(), out: Pt[] = []
  while (out.length < count) {
    const a = NABAWI_WOMEN[r() < 0.35 ? 0 : 1]
    const [x, z] = female ? matSpot(MQ.x0, MQ.zWing, Math.max(a.x0 + 4, a.x1 - 90) + r() * Math.min(a.x1 - a.x0 - 8, 86), a.z1 - 3 - r() * 30) : matSpot(MQ.x0, MQ.zWing, -60 + r() * 130, -76 - Math.pow(r(), 1.9) * 42)
    if (Math.abs(x - MQ.oldX0) < 1.6 || Math.abs(x - MQ.oldX1) < 1.6 || [...cols, ...ZAMZAM].some(([b, c]) => Math.hypot(b - x, c - z) < 2.4) || COURTS.some((c) => inRect(x, z, c)) || out.some(([b, c]) => Math.hypot(b - x, c - z) < 1.1)) continue
    out.push([x, z])
  }
  return out
}
