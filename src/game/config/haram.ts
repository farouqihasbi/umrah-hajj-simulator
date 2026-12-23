// Denah Masjidil Haram dari OpenStreetMap (© kontributor OpenStreetMap, ODbL), diambil 2026-11-14.
// Titik asal = Ka'bah (21.4225 LU, 39.8262 BT). Satuan meter, +X timur, +Z selatan, 1 unit = 1 m.
// Garis luar disederhanakan (toleransi ±2,5 m). Tinggi bangunan dari tag OSM; yang tidak ada di OSM ditandai perkiraan.
import { MASAA, fromMasaa } from './world'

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

/** tinggi (m): serambi dan bangunan utama dari tag OSM; plafon lantai dasar adalah perkiraan */
/** tinggi satu petak modul dinding luar di masjid.glb (dibuat setinggi satu lantai bangunan utama) */
export const FASAD_H = 10.5
export const HH = { ring: 9.5, main: 21, masaa: 30, ka: 35.5, ceil: 9 } as const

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
  ...GATES.filter((g) => g.on === 'main').map((g) => [g.pos, [g.pos[0] * 0.3, g.pos[1] * 0.3]] as [Pt, Pt]),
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
/** tiang ruang shalat: kisi `step` meter di bawah atap, di luar lorong. PERKIRAAN: tata tiang asli (radial di sekitar Mataf) belum direkonstruksi */
export function hallColumns(step = 9): Pt[] {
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
/** tiang lantai 2: kisi 18 m di ruang shalat, menjauh dari dinding luar dan dari deret lengkung. PERKIRAAN, bukan tata tiang asli */
export function floor2Columns(): Pt[] {
  return hallColumns(18).filter(([x, z]) => inMainHall(x, z) && distPoly(x, z, RING_OUTER) > 5 && distPoly(x, z, MAIN_OUTER) > 5)
}
