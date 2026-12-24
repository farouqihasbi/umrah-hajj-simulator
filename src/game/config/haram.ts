// Denah Masjidil Haram dari OpenStreetMap (© kontributor OpenStreetMap, ODbL), diambil 2026-11-14.
// Titik asal = Ka'bah (21.4225 LU, 39.8262 BT). Satuan meter, +X timur, +Z selatan, 1 unit = 1 m.
// Garis luar disederhanakan (toleransi ±2,5 m). Tinggi bangunan dari tag OSM; yang tidak ada di OSM ditandai perkiraan.
import { MASAA, fromMasaa } from './world'
import { INCLINES, rect } from './haramStairs'
import { RIDES } from './mall'

export type Pt = [number, number]

/** pelataran terbuka Mataf (relasi OSM 12792656) */
export const MATAF_POLY: Pt[] = [[55.6, -66.9], [39.7, -91.8], [35.6, -72.5], [-9.6, -82.3], [-72.4, -40.6], [-80.6, 3.2], [-40, 66.4], [4.3, 75.5], [42.4, 49.9], [54.1, 67.2], [66.3, 23.2]]
/** tepi luar serambi Mataf (atap 9,5 m, way OSM 925367096) digabung dengan tepi timur pelataran */
export const RING_OUTER: Pt[] = [[-100.8, -0.3], [-91.9, -44.2], [-83.3, -57], [-20.7, -98.2], [-5.2, -101.1], [39.7, -91.8], [55.6, -66.9], [66.3, 23.2], [54.1, 67.2], [15.8, 92], [1, 95.4], [-43.7, 85.9], [-56.6, 77.4], [-97.6, 14.9]]
/** atap serambi Mataf saja (bentuk C terbuka ke timur) */
export const RING_ROOF: Pt[] = [[35.6, -72.5], [-9.6, -82.3], [-72.4, -40.6], [-80.6, 3.2], [-40, 66.4], [4.3, 75.5], [42.4, 49.9], [54.1, 67.2], [15.8, 92], [1, 95.4], [-43.7, 85.9], [-56.6, 77.4], [-97.6, 14.9], [-100.8, -0.3], [-91.9, -44.2], [-83.3, -57], [-20.7, -98.2], [-5.2, -101.1], [39.7, -91.8]]
/**
 * Garis luar bangunan utama dua lantai (relasi OSM 12795517, termasuk perluasan Raja Fahd di barat).
 * Sisi timurnya (MAIN_EAST) berimpit dengan sisi barat Mas'a, dari ujung Safa ke utara, jadi ikut miring.
 */
const r1 = ([x, z]: Pt): Pt => [Math.round(x * 100) / 100, Math.round(z * 100) / 100]
export const MAIN_EAST: [Pt, Pt] = [r1(fromMasaa(MASAA.x0, MASAA.safaZ + 10.3)), r1(fromMasaa(MASAA.x0, -153))]
/** ruas dinding ini adalah batas terbuka dengan Mas'a */
export const isMasaaSide = ([a, b]: [Pt, Pt]) => a[0] === MAIN_EAST[0][0] && a[1] === MAIN_EAST[0][1] && b[0] === MAIN_EAST[1][0]
export const MAIN_OUTER: Pt[] = [...MAIN_EAST, [75.9, -151.3], [74.9, -158.1], [9.6, -171.8], [-3.6, -179], [-64.9, -166.2], [-129, -124.5], [-165.1, -73.3], [-172, -7.6], [-231.8, 31.3], [-242.8, 82.7], [-228.2, 103.9], [-232.6, 122.1], [-215.2, 152.2], [-204.3, 152.7], [-192.4, 159.6], [-177.7, 182.2], [-126.3, 193], [-63.4, 152.3], [-17, 164.7], [0.3, 158.9], [38.6, 155.4], [45.8, 142.7], [89.2, 117.8], [103.5, 107.5]]
/** perluasan Raja Abdullah di utara (relasi OSM 13020659), disederhanakan ±7 m; di permainan berupa massa tertutup */
export const KA_EXT: Pt[] = [[32, -368], [21, -200], [-46, -196], [-98, -176], [-159, -124], [-193, -58], [-353, -115], [-373, -131], [-363, -157], [-344, -150], [-291, -239], [-305, -251], [-290, -268], [-277, -261], [-231, -291], [-236, -306], [-193, -333], [-180, -325], [-134, -355], [-139, -368], [-114, -377], [-109, -359], [-5, -373], [-5, -394], [24, -393]]

/**
 * tinggi (m). Bangunan utama 21 dari tag OSM. Lantai atas dan teras serambi 9,80: tinggi lantai dasar sayap Raja Fahd menurut Saudipedia
 * (tag OSM untuk serambi 9,5; di permainan kedua lantai dibuat satu ketinggian). Plafon lantai dasar = 9,80 dikurangi pelat 0,6.
 */
/** tinggi satu petak modul dinding luar di masjid.glb (dibuat setinggi satu lantai bangunan utama) */
export const FASAD_H = 10.5
export const HH = { ring: 9.8, main: 21, masaa: 30, ka: 35.5, ceil: 9.2 } as const

/** menara (way OSM man_made=tower, tower:type=minaret). Tinggi: 89 m menara lama, 137,5 m menara perluasan Raja Abdullah */
export const MINARETS: { x: number; z: number; h: number }[] = [
  { x: -227, z: 123, h: 89 }, { x: -209, z: 151, h: 89 }, { x: -165, z: -18, h: 89 }, { x: -157, z: -52, h: 89 },
  { x: -53, z: 150, h: 89 }, { x: -17, z: 157, h: 89 }, { x: 13, z: -164, h: 89 }, { x: 47, z: -157, h: 89 }, { x: 109, z: 98, h: 89 },
  { x: -356, z: -121, h: 137.5 }, { x: -228, z: -296, h: 137.5 }, { x: -186, z: -324, h: 137.5 }, { x: 26, z: -373, h: 137.5 },
]

/**
 * Gerbang: posisi, nama dan nomor dari node `entrance` OSM. Nomor gerbang pernah diubah;
 * angka di sini mengikuti OSM, dan pada 2026-12-23 nomor serta namanya sama dengan peta UmrahCore (docs/UKURAN.md).
 * Papan gerbang di lokasi tetap rujukan terakhir.
 * on: main = menembus dinding bangunan utama; masaa = di dinding timur Mas'a; sign = hanya papan (bangunan belum bisa dimasuki)
 */
export interface Gate { id: string; no: string; name: string; ar: string; pos: Pt; on: 'main' | 'masaa' | 'sign'; major?: boolean }
export const GATES: Gate[] = [
  { id: 'abdulaziz', no: '1', name: 'Gerbang Raja Abdulaziz', ar: 'باب الملك عبدالعزيز', pos: [-37, 161], on: 'main', major: true },
  { id: 'ajyad3', no: '3', name: 'Bab Ajyad', ar: 'باب أجياد', pos: [21, 159], on: 'main' },
  { id: 'ajyad5', no: '5', name: 'Gerbang Ajyad', ar: 'باب أجياد', pos: [68, 132], on: 'main' },
  { id: 'fahd', no: '79', name: 'Gerbang Raja Fahd', ar: 'باب الملك فهد', pos: [-223, 140], on: 'main', major: true },
  { id: 'umrah', no: '40', name: 'Gerbang Umrah', ar: 'باب العمرة', pos: [-169, -37], on: 'main', major: true },
  { id: 'hudaybiyah', no: '39', name: 'Bab Al-Hudaybiyah', ar: 'باب الحديبية', pos: [-151, -94], on: 'main' },
  { id: 'quds', no: '35', name: 'Gerbang Al-Quds', ar: 'باب القدس', pos: [-96, -146], on: 'main' },
  { id: 'fath', no: '30', name: 'Gerbang Al-Fath', ar: 'باب الفتح', pos: [33, -168], on: 'main', major: true },
  { id: 'salam', no: '', name: 'Bab As-Salam', ar: 'باب السلام', pos: fromMasaa(MASAA.x1, -59), on: 'masaa', major: true },
  { id: 'nabi', no: '14', name: 'Gerbang An-Nabi', ar: 'باب النبي', pos: fromMasaa(MASAA.x1, 33), on: 'masaa' },
  { id: 'abdullah', no: '100', name: 'Gerbang Raja Abdullah', ar: 'باب الملك عبدالله', pos: [-214, -320], on: 'sign', major: true },
]
export const GATE_HALF = 7

// ---------- sayap Perluasan Raja Fahd (perluasan Saudi kedua) ----------
/**
 * Garis luar sayap: bagian bangunan OSM "توسعة الملك فهد" lewat Overture Maps rilis 2026-12-16.0, disederhanakan ±1,2 m (21.385 m²;
 * Saudipedia menyebut lantai dasarnya 20.000 m²). Tonjolan di kedua ujungnya adalah dua kompleks eskalator.
 */
export const FAHD_WING: Pt[] = [[-89.4, 168.9], [-63.4, 152.5], [-172, -7.6], [-195.3, 7.6], [-197.7, 3.9], [-192.1, -1.8], [-198.3, -9.6], [-200.9, -10.3], [-217.4, 0.6], [-218, 3.2], [-212.2, 11.7], [-203.1, 7.5], [-200.9, 11.2], [-231.8, 31.4], [-242.8, 82.8], [-228.2, 104], [-230, 114.2], [-228.2, 116.8], [-233.2, 119.6], [-234.1, 124.6], [-212.5, 157.2], [-207.4, 158.1], [-203.1, 154.8], [-201.2, 157.9], [-192.4, 159.8], [-177.7, 182.4], [-126.3, 193.2], [-95.3, 172.8], [-92.6, 177.1], [-98.9, 181.3], [-99.2, 183.8], [-94.7, 191.1], [-91.6, 191.8], [-74.6, 180.9], [-74.1, 177.6], [-78.9, 170.7], [-81.6, 169.9], [-86.5, 173.2]]
/** bagian sayap yang berada di dalam garis luar bangunan permainan (FAHD_WING ∩ MAIN_OUTER, dihitung sekali; 20.566 m²): di sinilah kisi 5 m berlaku */
export const FAHD_HALL: Pt[] = [[-126.3, 193], [-63.5, 152.4], [-172, -7.6], [-231.8, 31.4], [-242.8, 82.7], [-228.2, 103.9], [-230, 114.2], [-228.2, 116.8], [-231.8, 118.8], [-232.6, 122.1], [-215.2, 152.2], [-204.3, 152.7], [-192.4, 159.6], [-177.7, 182.2]]
/**
 * Kerangka sayap. Titik asal di tengah Gerbang Raja Fahd, di antara dua menaranya; `a` sepanjang fasad (sumbu panjang sayap, 55,84° dari
 * timur menurut kotak pembungkus garis luarnya), `b` masuk ke arah Ka'bah. Ruang salatnya disusun pada kisi 5 m (Archnet); tiga kubahnya
 * ada di peta: berderet sejajar fasad, garis tengah ±15 m (tiga modul), berjarak 20 m, yang tengah di sumbu gerbang. Letak kubah di sini
 * dibulatkan ke kisi (selisih dari peta paling besar 2,1 m). Kubah berada di atap, di atas lantai atas; tiang lantai dasar di bawahnya
 * dibiarkan teratur karena belum ada sumber yang menyebut ruang bebas tiang di lantai dasar.
 *  - step: jarak tiang; row0: baris tiang yang dilewati `b = row0 + k·step`
 *  - nave: setengah lebar lorong tengah bebas tiang dari gerbang ke batas dalam sayap (tiga modul, PERKIRAAN: lebar aslinya belum bersumber)
 *  - domes: pusat tiga kubah (a, b); domeR: jari-jari kubah di atap
 *  - depth: jarak batas dalam sayap (bekas fasad barat bangunan lama) dari titik asal
 */
export const FAHD = { at: [-218.2, 137.4] as Pt, ang: (55.84 * Math.PI) / 180, step: 5, row0: 78.7, nave: 7.5, domes: [[-20, 86.2], [0, 86.2], [20, 86.2]] as Pt[], domeR: 7.3, depth: 119.6 } as const
const FU: Pt = [Math.cos(FAHD.ang), Math.sin(FAHD.ang)], FV: Pt = [Math.sin(FAHD.ang), -Math.cos(FAHD.ang)]
export const fromFahd = (a: number, b: number): Pt => [FAHD.at[0] + a * FU[0] + b * FV[0], FAHD.at[1] + a * FU[1] + b * FV[1]]
export const toFahd = (x: number, z: number): Pt => { const dx = x - FAHD.at[0], dz = z - FAHD.at[1]; return [dx * FU[0] + dz * FU[1], dx * FV[0] + dz * FV[1]] }
/** di dalam ruang salat sayap Raja Fahd */
export const inFahd = (x: number, z: number) => inPoly(x, z, FAHD_HALL)
/** ujung lorong tengah sayap, sedikit di luar batas dalamnya */
export const FAHD_NAVE_END: Pt = fromFahd(0, FAHD.depth + 1.4)

// ---------- geometri bantu ----------
export function inPoly(x: number, z: number, poly: Pt[]): boolean {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j]
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside
  }
  return inside
}
export function distSeg(x: number, z: number, a: Pt, b: Pt): number {
  const vx = b[0] - a[0], vz = b[1] - a[1], L = vx * vx + vz * vz || 1e-9
  const t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / L))
  return Math.hypot(x - a[0] - t * vx, z - a[1] - t * vz)
}
export const distPoly = (x: number, z: number, poly: Pt[]) => poly.reduce((m, a, i) => Math.min(m, distSeg(x, z, a, poly[(i + 1) % poly.length])), Infinity)
/** pemain berada di bawah atap bangunan utama (bukan di pelataran Mataf) */
export const underRoof = (x: number, z: number) => inPoly(x, z, MAIN_OUTER) && !inPoly(x, z, MATAF_POLY)

/** lorong bebas tiang dari tiap gerbang ke Mataf, ditambah lorong timur ke Mas'a */
export const AISLES: [Pt, Pt][] = [
  ...GATES.filter((g) => g.on === 'main').flatMap((g): [Pt, Pt][] => {
    const end: Pt = [g.pos[0] * 0.3, g.pos[1] * 0.3]
    // Gerbang Raja Fahd: lorongnya mengikuti sumbu sayap sampai batas sayap, baru berbelok sedikit ke ujung lama di tepi serambi
    return g.id === 'fahd' ? [[g.pos, FAHD_NAVE_END], [FAHD_NAVE_END, end]] : [[g.pos, end]]
  }),
  [[50, 0], [109, 0]],
]
const nearAisle = (x: number, z: number, r: number) => AISLES.some(([a, b]) => distSeg(x, z, a, b) < r)

/** potongan dinding: tiap sisi poligon dikurangi bukaan gerbang (lebar 2*half) */
export function wallRuns(poly: Pt[], openings: Pt[], half = GATE_HALF): [Pt, Pt][] {
  const out: [Pt, Pt][] = []
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len
    // bukaan yang jatuh di sisi ini, sebagai rentang jarak dari a
    const cuts = openings.filter((o) => distSeg(o[0], o[1], a, b) < 8).map((o) => (o[0] - a[0]) * ux + (o[1] - a[1]) * uz).sort((p, q) => p - q)
    let s = 0
    for (const c of cuts) { if (c - half > s + 0.5) out.push([[a[0] + ux * s, a[1] + uz * s], [a[0] + ux * (c - half), a[1] + uz * (c - half)]]); s = Math.max(s, c + half) }
    if (len > s + 0.5) out.push([[a[0] + ux * s, a[1] + uz * s], b])
  })
  return out
}

const BAY = 5.6
/** tiang serambi di sepanjang tepi Mataf: satu tiang tiap ±5,6 m */
export function arcadeColumns(): Pt[] {
  const out: Pt[] = []
  MATAF_POLY.forEach((a, i) => {
    const b = MATAF_POLY[(i + 1) % MATAF_POLY.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / BAY))
    for (let k = 0; k < n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[1] + ((b[1] - a[1]) * k) / n; if (!nearAisle(x, z, 3.2)) out.push([x, z]) }
  })
  return out
}
/**
 * Serambi berkubah kecil (gaya Utsmani) di tepi Mataf, di depan deret lengkung, pada enam sisi yang berteras; sisi timur terbuka.
 * PERKIRAAN: lebar, tinggi dan jarak tiangnya mengikuti kesan rujukan, bukan ukuran lapangan.
 */
export const PORTICO = { depth: 4.6, slab: 7.2 } as const
const PORTICO_BACK: Pt[] = RING_ROOF.slice(0, 7)
/** garis tiang depan: garis belakang digeser `depth` ke arah pelataran, bertemu di sudut */
export const PORTICO_FRONT: Pt[] = PORTICO_BACK.map((p, i, all) => {
  const n = (a: Pt, b: Pt): Pt => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), v: Pt = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; return v[0] * a[0] + v[1] * a[1] > 0 ? [-v[0], -v[1]] : v }
  const u = i ? n(all[i - 1], p) : n(p, all[1]), v = i < all.length - 1 ? n(p, all[i + 1]) : u, k = PORTICO.depth / (1 + u[0] * v[0] + u[1] * v[1])
  return [p[0] + (u[0] + v[0]) * k, p[1] + (u[1] + v[1]) * k]
})
export const PORTICO_POLY: Pt[] = [...PORTICO_BACK, ...[...PORTICO_FRONT].reverse()]
/** titik tempat rute jalan kaki (data/haramNav.ts) menembus serambi; uji jalur NPC gagal bila ada rute baru yang belum tercatat di sini */
export const PORTICO_DOORS: Pt[] = [[14.2, -72.4], [-38.1, -57.9], [-64.6, -40.2], [-72.4, -15.8], [-68.9, 12.9], [-56.4, 32.3], [-15.3, 66.8], [8.8, 66.9], [27.9, 54.1]]
/** ruas-ruas depan serambi: di tiap jalan masuk ruasnya dipotong supaya satu lengkung tepat di tengah jalan dan tidak ada tiang yang menghalangi */
export function porticoRuns(): [Pt, Pt][] {
  const out: [Pt, Pt][] = [], half = 3.3, stub = 1.5
  PORTICO_FRONT.slice(1).forEach((b, i) => {
    const a = PORTICO_FRONT[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L
    const doors = PORTICO_DOORS.filter((p) => distSeg(p[0], p[1], a, b) < 0.5).map((p) => (p[0] - a[0]) * ux + (p[1] - a[1]) * uz).sort((p, q) => p - q)
    const cuts = [0, ...doors.flatMap((s) => [s - half < stub ? 0 : s - half, L - s - half < stub ? L : s + half]), L].filter((s, k, all) => !k || s > all[k - 1] + 0.01)
    const at = (s: number): Pt => (s === 0 ? a : s === L ? b : [a[0] + ux * s, a[1] + uz * s])
    cuts.slice(1).forEach((s, k) => out.push([at(cuts[k]), at(s)]))
  })
  return out
}
/** tiang depan serambi berkubah, satu di tiap batas petak */
export function porticoColumns(): Pt[] {
  const out: Pt[] = [PORTICO_FRONT[0]]
  for (const [a, b] of porticoRuns()) { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / BAY)); for (let k = 1; k <= n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]) }
  return out
}
/** satu tiang ruang salat: letak, kisi asalnya (0 = kisi 9 m bangunan lama, 1 = kisi 5 m sayap Raja Fahd) dan nomor baris-kolomnya di kisi itu */
export interface HallCol { p: Pt; g: 0 | 1; i: number; j: number }
/** kisi tiang bangunan lama: PERKIRAAN (9 m, searah mata angin); tata tiang riwaq Saudi pertama belum bersumber */
export const OLD_GRID = { step: 9, x0: -243, z0: -180 } as const
/** benda tinggi di lantai dasar yang tidak boleh ditembus tiang sayap: tangga, ramp, eskalator */
const nearClimb = (x: number, z: number) => INCLINES.some((i) => inPoly(x, z, rect(i, -0.05, 1.05, 1.6))) || RIDES.some((r) => r.zone === 'makkah' && distSeg(x, z, [r.from[0], r.from[2]], [r.to[0], r.to[2]]) < 3)
let CELLS: HallCol[] | null = null
/**
 * Tiang ruang salat lantai dasar.
 *  - Sayap Raja Fahd: kisi 5 m searah sayap (lihat FAHD), tanpa tiang di lorong tengah, di tangga dan eskalator, dan 2,2 m dari dindingnya.
 *  - Bangunan lama: kisi 9 m searah mata angin (PERKIRAAN), berhenti 3 m sebelum batas sayap.
 * Di kedua kisi tidak ada tiang di lorong gerbang (AISLES) dan di tepi Mataf.
 */
export function hallCells(): HallCol[] {
  if (CELLS) return CELLS
  const out: HallCol[] = [], G = OLD_GRID
  for (let i = 0, x = G.x0; x <= MAIN_EAST[0][0]; x = G.x0 + ++i * G.step) for (let j = 0, z = G.z0; z <= 194; z = G.z0 + ++j * G.step) {
    if (!underRoof(x, z) || nearAisle(x, z, 5) || distPoly(x, z, MATAF_POLY) < 4.5 || distPoly(x, z, MAIN_OUTER) < 3.5) continue
    if (inFahd(x, z) || distPoly(x, z, FAHD_HALL) < 3) continue
    out.push({ p: [x, z], g: 0, i, j })
  }
  const S = FAHD.step
  for (let i = -26; i <= 26; i++) for (let j = -18; j <= 9; j++) {
    const p = fromFahd((i + 0.5) * S, FAHD.row0 + j * S), [x, z] = p
    if (!inFahd(x, z) || distPoly(x, z, FAHD_HALL) < 2.2 || nearAisle(x, z, 5) || nearClimb(x, z)) continue
    out.push({ p, g: 1, i, j })
  }
  return (CELLS = out)
}
/** letak semua tiang ruang salat lantai dasar; dengan `step` diberikan: kisi polos searah mata angin (dipakai lantai 2) */
export function hallColumns(step?: number): Pt[] {
  if (step === undefined) return hallCells().map((c) => c.p)
  const out: Pt[] = []
  for (let x = -243; x <= MAIN_EAST[0][0]; x += step) for (let z = -180; z <= 194; z += step) {
    if (!underRoof(x, z) || nearAisle(x, z, 5) || distPoly(x, z, MATAF_POLY) < 4.5 || distPoly(x, z, MAIN_OUTER) < 3.5) continue
    out.push([x, z])
  }
  return out
}

// ---------- lantai 2 bangunan utama ----------
/** pemain berada di ruang shalat bangunan utama di luar cincin teras (di bawah atap utama) */
export const inMainHall = (x: number, z: number) => inPoly(x, z, MAIN_OUTER) && !inPoly(x, z, RING_OUTER)
/** ruas RING_OUTER yang berbatasan dengan teras (di sana lengkung menjadi jalan masuk); sisanya (sisi timur) menjadi balkon berpagar yang memandang Mataf */
export function ringRuns(): { doors: [Pt, Pt][]; balcony: [Pt, Pt][] } {
  const onTerrace = (p: Pt) => RING_ROOF.some((q) => q[0] === p[0] && q[1] === p[1])
  const doors: [Pt, Pt][] = [], balcony: [Pt, Pt][] = []
  RING_OUTER.forEach((a, i) => { const b = RING_OUTER[(i + 1) % RING_OUTER.length]; (onTerrace(a) && onTerrace(b) ? doors : balcony).push([a, b]) })
  return { doors, balcony }
}
/** bentang lengkung lantai 2 (meter) dan titik kaki lengkung di sepanjang RING_OUTER */
export const F2_BAY = 9
export function ringPiers(): Pt[] {
  const out: Pt[] = []
  RING_OUTER.forEach((a, i) => {
    const b = RING_OUTER[(i + 1) % RING_OUTER.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / F2_BAY))
    for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n])
  })
  return out
}
/** setengah sisi petak kubah sayap Raja Fahd: tiga modul kali tiga modul (15 m), pusatnya di FAHD.domes */
export const DOME_BAY = 1.5 * FAHD.step
/** titik (a, b) di kerangka sayap berada di dalam salah satu petak kubah, dengan kelonggaran `pad` */
export const inDomeBay = (a: number, b: number, pad = 0) => FAHD.domes.some(([da, db]) => Math.abs(a - da) < DOME_BAY + pad && Math.abs(b - db) < DOME_BAY + pad)
/** keempat sudut tiap petak kubah (koordinat dunia): bukaan di plafon lantai atas */
export const domeBays = (): Pt[][] => FAHD.domes.map(([a, b]) => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([u, v]) => fromFahd(a + u * DOME_BAY, b + v * DOME_BAY)))
let UPPER_WING: HallCol[] | null = null
/**
 * Tiang lantai atas sayap Raja Fahd: menerus dari tiang lantai dasar (kisi 5 m yang sama), kecuali empat tiang di dalam tiap petak kubah,
 * supaya ruang di bawah kubah bebas tiang. Tiang di tepi petak kubah tetap ada dan menumpu kubahnya.
 */
export function upperWingCells(): HallCol[] {
  return (UPPER_WING ??= hallCells().filter((c) => { if (!c.g) return false; const [a, b] = toFahd(c.p[0], c.p[1]); return !inDomeBay(a, b, -0.1) && distPoly(c.p[0], c.p[1], RING_OUTER) > 5 }))
}
/** tiang lantai 2 bangunan lama: kisi 18 m, menjauh dari dinding luar, deret lengkung dan sayap Raja Fahd. PERKIRAAN, bukan tata tiang asli */
export function floor2OldColumns(): Pt[] {
  return hallColumns(18).filter(([x, z]) => inMainHall(x, z) && distPoly(x, z, RING_OUTER) > 5 && distPoly(x, z, MAIN_OUTER) > 5 && !inFahd(x, z) && distPoly(x, z, FAHD_HALL) > 3)
}
/** semua tiang lantai 2: kisi 18 m di bangunan lama, kisi 5 m di sayap Raja Fahd */
export function floor2Columns(): Pt[] {
  return [...floor2OldColumns(), ...upperWingCells().map((c) => c.p)]
}
