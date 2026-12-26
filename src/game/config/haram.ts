// Denah Masjidil Haram dari OpenStreetMap (© kontributor OpenStreetMap, ODbL), diambil 2026-11-14.
// Titik asal = Ka'bah (21.4225 LU, 39.8262 BT). Satuan meter, +X timur, +Z selatan, 1 unit = 1 m.
// Garis luar disederhanakan (toleransi ±2,5 m). Tinggi bangunan dari tag OSM; yang tidak ada di OSM ditandai perkiraan.
import { MASAA, fromMasaa } from './world'
import { INCLINES, UPPER_H, rect } from './haramStairs'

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
/**
 * Dua kelompok eskalator dalam Perluasan Raja Fahd, di kedua sisi pintu utamanya (Gerbang Raja Fahd).
 *  - Wikipedia Arab "المسجد الحرام": dua kelompok eskalator dalam "على جانبي المدخل الرئيسي للتوسعة" (di kedua sisi pintu utama perluasan).
 *  - Kantor Berita Saudi (SPA 819824): dua bangunan eskalator "وسلمان داخليان" (dan dua eskalator dalam).
 * Sumber hanya menyebut letaknya terhadap pintu utama. UKURAN DI SINI PERKIRAAN, dalam kerangka sayap: tiap kelompok sepasang lajur (naik dan
 * turun) di petak antara deret tiang a = 7,5 dan a = 12,5, kakinya 12 m dari garis asal (sekitar 17 m dari pintu), naik menjauhi pintu
 * dengan kemiringan 30° (kemiringan baku eskalator) sampai lantai atas.
 *  - a: jarak sumbu kelompok dari sumbu gerbang; half: setengah jarak antara dua lajur; lane: lebar lajur; foot: letak kaki sepanjang `b`
 */
export const FAHD_ESC = { a: 10, half: 0.9, lane: 1.5, foot: 12, run: UPPER_H / Math.tan(Math.PI / 6), seconds: 9 } as const
/** jarak titik (x, z) ke sumbu lajur eskalator dalam yang terdekat kurang dari `r` */
export function nearFahdEsc(x: number, z: number, r: number): boolean {
  const [a, b] = toFahd(x, z), da = Math.max(0, Math.abs(Math.abs(a) - FAHD_ESC.a) - FAHD_ESC.half), db = Math.max(0, FAHD_ESC.foot - b, b - FAHD_ESC.foot - FAHD_ESC.run)
  return Math.hypot(da, db) < r
}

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
 * Serambi Utsmani (batu pasir, tiang marmer, kubah putih kecil) di tepi Mataf, di depan deret lengkung, pada enam sisi yang berteras; sisi timur terbuka.
 * Jarak tiang ±4,9 m dan tinggi dinding ±8,5 m DIUKUR DARI FOTO (docs/UKURAN.md, ketelitian ±10%); peta menyebut serambi lama setinggi 9,5 m, cocok dengan
 * puncak merconnya. Lebar 4,6 m (satu petak kubah) PERKIRAAN: serambi aslinya lebih dalam.
 */
export const PORTICO = { depth: 4.6, slab: 8.5, bay: 4.9 } as const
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
/**
 * Batas petak satu sisi serambi sepanjang `L` (m dari ujungnya): di tiap jalan masuk satu lengkung utuh dengan tiang sedikitnya 2,2 m dari tengah jalan,
 * sisanya dibagi rata. Dari semua letak yang mungkin dipilih yang lebar petaknya paling mendekati PORTICO.bay.
 */
function porticoSplit(L: number, doors: number[]): number[] {
  const near = (s: number) => (s < 2.2 ? 0 : L - s < 2.2 ? L : s), H = [2.2, 2.4, 2.6, 2.8, 3]
  let best: number[] = [0, L], score = Infinity
  const visit = (k: number, cuts: number[]) => {
    if (k < doors.length) { for (const l of H) for (const r of H) visit(k + 1, [...cuts, near(doors[k] - l), near(doors[k] + r)]); return }
    const at = [...cuts, L].filter((s, i, all) => !i || s > all[i - 1] + 0.01), out = [0]
    for (const [i, b] of at.entries()) { if (!i) continue; const a = at[i - 1], n = doors.some((d) => d > a && d < b) ? 1 : Math.max(1, Math.round((b - a) / PORTICO.bay)); for (let q = 1; q <= n; q++) out.push(a + ((b - a) * q) / n) }
    const worst = Math.max(...out.slice(1).map((s, i) => Math.abs(Math.log((s - out[i]) / PORTICO.bay))))
    if (worst < score) { score = worst; best = out }
  }
  visit(0, [0])
  return best
}
const PORTICO_COLS: Pt[] = [PORTICO_FRONT[0], ...PORTICO_FRONT.slice(1).flatMap((b, i) => {
  const a = PORTICO_FRONT[i], L = Math.hypot(b[0] - a[0], b[1] - a[1])
  const doors = PORTICO_DOORS.filter((p) => distSeg(p[0], p[1], a, b) < 0.5).map((p) => ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L).sort((p, q) => p - q)
  return porticoSplit(L, doors).slice(1).map((s): Pt => (s === L ? b : [a[0] + ((b[0] - a[0]) * s) / L, a[1] + ((b[1] - a[1]) * s) / L]))
})]
/** tiang depan serambi, satu di tiap batas petak */
export const porticoColumns = (): Pt[] => PORTICO_COLS
/** petak-petak serambi: satu lengkung di antara dua tiang yang berurutan */
export const porticoRuns = (): [Pt, Pt][] => porticoColumns().map((p, i, all): [Pt, Pt] => [p, all[i + 1]]).slice(0, -1)
/** pilar batu di antara tiang-tiang itu: di tiap sudut dan setiap tiga lengkung (foto), beserta arah hadapnya */
export function porticoPiers(): { p: Pt; ry: number }[] {
  const cols = porticoColumns(), corner = (p: Pt) => PORTICO_FRONT.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.01), out: { p: Pt; ry: number }[] = []
  let since = 0
  cols.forEach((p, i) => {
    if (!corner(p) && since < 3) { since++; return }
    since = 1
    const dir = (a: Pt, b: Pt): Pt => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L] }
    const u = dir(cols[Math.max(0, i - 1)], cols[Math.max(1, i)]), v = dir(cols[Math.min(cols.length - 2, i)], cols[Math.min(cols.length - 1, i + 1)])
    out.push({ p, ry: -Math.atan2(u[1] + v[1], u[0] + v[0]) })
  })
  return out
}
/**
 * satu tiang ruang salat: letak, kisi asalnya (0 = bangunan lama, deret sejajar sisi cincin; 1 = kisi 5 m sayap Raja Fahd) dan nomor
 * baris-kolomnya di kisi itu. Tiang bangunan lama juga membawa sisi cincinnya (`k`), tanda tiang sudut (`m`, di garis bagi antara dua
 * sisi) dan tiang tetangganya ke arah deret dan ke arah luar (`nx`).
 */
export interface HallCol { p: Pt; g: 0 | 1; i: number; j: number; k?: number; m?: boolean; nx?: [HallCol | undefined, HallCol | undefined] }
/**
 * Bangunan dua lantai yang mengelilingi Mataf (perluasan Saudi pertama, bagian dalamnya dibangun ulang pada perluasan Mataf).
 * Dari peta (bagian bangunan OSM lewat Overture, tepi dalam bangunan setinggi 21 m = RING_OUTER): sisi-sisinya berarah dua sistem siku yang
 * saling berputar 45° (56,7°/146,7° dan 11,7°/101,5°), sisi timurnya sejajar Mas'a (83,4°), dan panjangnya kelipatan ±15 m:
 * 15,4; 29,6; 44,8 sampai 45,9; 74,7 dan 74,9; 90,7 → 1, 2, 3, 5 dan 6 modul. Foto dari menara jam (Wikimedia Commons,
 * "Great Mosque of Mecca1.jpg") memperlihatkan satu lengkung besar per modul di fasad yang menghadap Mataf.
 *  - module: lebar modul fasad itu (dari peta dan foto)
 *  - row: jarak antarderet dan antartiang di dalam bangunan, setengah modul. PERKIRAAN: belum ada denah yang menyebut jarak tiang dalamnya
 */
export const RING = { module: 15.1, row: 7.55 } as const
/** satu sisi cincin: ujungnya, arah deret `u`, arah keluar `n`, jumlah modul fasad dan jarak tiang sepanjang sisi (setengah modul) */
export interface RingSide { k: number; a: Pt; b: Pt; len: number; u: Pt; n: Pt; bays: number; step: number; ang: number }
export const RING_SIDES: RingSide[] = RING_OUTER.map((a, k, all): RingSide => {
  const b = all[(k + 1) % all.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Pt = [(b[0] - a[0]) / len, (b[1] - a[1]) / len]
  const cx = all.reduce((t, q) => t + q[0], 0) / all.length, cz = all.reduce((t, q) => t + q[1], 0) / all.length
  const out = -u[1] * ((a[0] + b[0]) / 2 - cx) + u[0] * ((a[1] + b[1]) / 2 - cz) > 0, n: Pt = out ? [-u[1], u[0]] : [u[1], -u[0]]
  const bays = Math.max(1, Math.round(len / RING.module))
  return { k, a, b, len, u, n, bays, step: len / (2 * bays), ang: Math.atan2(u[1], u[0]) }
})
/** jarak bertanda titik dari garis sisi `k` (positif = di luar cincin, ke arah dinding luar) */
export const ringDepth = (k: number, x: number, z: number) => { const s = RING_SIDES[k]; return (x - s.a[0]) * s.n[0] + (z - s.a[1]) * s.n[1] }
/** sisi cincin yang menguasai titik ini: batas antarsisi adalah garis bagi sudut di tiap titik sudut cincin */
export function ringSide(x: number, z: number): number {
  let best = 0, d = -Infinity
  for (const s of RING_SIDES) { const v = ringDepth(s.k, x, z); if (v > d) { d = v; best = s.k } }
  return best
}
/** titik di garis bagi antara sisi `k` dan sisi berikutnya, pada deret ke-`j` (tempat dua deret bertemu) */
export function ringMitre(k: number, j: number): Pt {
  const s = RING_SIDES[k], t = RING_SIDES[(k + 1) % RING_SIDES.length], d = j * RING.row, c = 1 + s.n[0] * t.n[0] + s.n[1] * t.n[1]
  return [s.b[0] + (d * (s.n[0] + t.n[0])) / c, s.b[1] + (d * (s.n[1] + t.n[1])) / c]
}
/** benda tinggi di lantai dasar yang tidak boleh ditembus tiang sayap: tangga, ramp, eskalator */
/**
 * Tempat yang harus bebas tiang karena ditempati sarana PENEMPATAN SIMULASI (letak aslinya belum bersumber): [x, z, jari-jari].
 * Lift lantai atas dan lajur di depan pintunya (data/interior.ts, data/haramNav.ts).
 */
export const KEEP_CLEAR: [number, number, number][] = [[-90, 22.5, 3.4], [-86.6, 17.6, 2.4]]
/** lajur jalan penempatan simulasi yang juga harus bebas tiang: lajur ke ramp di sisi barat (lantai dasar) dan lajur barat lantai atas */
export const LANES: { floor: 0 | 1; run: [Pt, Pt]; half: number }[] = [
  { floor: 0, run: [[-166.5, -36.4], [-166.46, -6.47]], half: 1.7 },
  { floor: 1, run: [[-91.5, 26.5], [-130, 26.5]], half: 2.4 },
]
const nearLane = (x: number, z: number, floor: 0 | 1) => LANES.some((l) => l.floor === floor && distSeg(x, z, l.run[0], l.run[1]) < l.half)
/** kaki tangga dan ramp di lantai dasar: tempat orang naik, bebas tiang */
const nearFoot = (x: number, z: number) => INCLINES.some((i) => Math.hypot(x - i.bottom[0], z - i.bottom[1]) < i.width / 2 + 2)
const nearClimb = (x: number, z: number) => INCLINES.some((i) => inPoly(x, z, rect(i, -0.05, 1.05, 1.6))) || nearFahdEsc(x, z, 3)
/** deret terdalam (di serambi lama, ke arah Mataf) dan terluar yang dicoba */
const ROWS: [number, number] = [-3, 13]
/**
 * Tiang bangunan lama sebelum disaring: di tiap sisi cincin, deret ke-j sejajar sisi itu pada jarak j·row, tiang tiap setengah modul
 * dihitung dari titik sudut sisi (jadi tiang deret dalam segaris dengan kaki lengkung fasad). Di garis bagi antara dua sisi berdiri
 * satu tiang sudut per deret; tiang biasa yang terlalu dekat dengannya ditiadakan.
 */
function ringLattice(ok: (x: number, z: number) => boolean): HallCol[] {
  const N = RING_SIDES.length, near = 0.5, reg = new Map<string, HallCol>(), mit = new Map<string, HallCol>()
  const key = (k: number, i: number, j: number) => `${k}:${i}:${j}`
  const at = (s: RingSide, i: number, j: number): Pt => [s.a[0] + s.u[0] * i * s.step + s.n[0] * j * RING.row, s.a[1] + s.u[1] * i * s.step + s.n[1] * j * RING.row]
  const close = (p: Pt, q: Pt, r: number) => Math.hypot(p[0] - q[0], p[1] - q[1]) < r
  for (const s of RING_SIDES) for (let j = ROWS[0]; j <= ROWS[1]; j++) {
    if (j === 0) { for (let i = 0; i < 2 * s.bays; i++) { const p = at(s, i, 0); if (ok(p[0], p[1])) reg.set(key(s.k, i, 0), { p, g: 0, i, j: 0, k: s.k }) } continue }
    const m0 = ringMitre((s.k + N - 1) % N, j), m1 = ringMitre(s.k, j)
    if (ok(m1[0], m1[1])) mit.set(`${s.k}:${j}`, { p: m1, g: 0, i: 0, j, k: s.k, m: true })
    for (let i = -12; i <= 2 * s.bays + 12; i++) {
      const p = at(s, i, j)
      if (ringSide(p[0], p[1]) !== s.k || close(p, m0, near * s.step) || close(p, m1, near * s.step) || !ok(p[0], p[1])) continue
      reg.set(key(s.k, i, j), { p, g: 0, i, j, k: s.k })
    }
  }
  /** tiang di deret `j` sisi `k` yang berdiri di titik q (tiang biasa atau tiang sudut di salah satu ujung sisi) */
  const snap = (k: number, q: Pt, j: number): HallCol | undefined => {
    const s = RING_SIDES[k], i = Math.round(((q[0] - s.a[0]) * s.u[0] + (q[1] - s.a[1]) * s.u[1]) / s.step), c = reg.get(key(k, i, j))
    if (c && close(c.p, q, 0.5)) return c
    if (j === 0) { const v = reg.get(key((k + 1) % N, 0, 0)); return v && close(v.p, q, near * s.step) ? v : undefined }
    return [mit.get(`${k}:${j}`), mit.get(`${(k + N - 1) % N}:${j}`)].find((v) => v && close(v.p, q, near * s.step + 0.5))
  }
  for (const c of reg.values()) {
    const s = RING_SIDES[c.k!], [x, z] = c.p
    c.nx = [snap(s.k, [x + s.u[0] * s.step, z + s.u[1] * s.step], c.j), snap(s.k, [x + s.n[0] * RING.row, z + s.n[1] * RING.row], c.j + 1)]
  }
  for (const c of mit.values()) {
    // dari tiang sudut: ke tiang biasa pertama sisi berikutnya di deret yang sama, dan ke tiang sudut deret berikutnya
    const t = RING_SIDES[(c.k! + 1) % N], al = (c.p[0] - t.a[0]) * t.u[0] + (c.p[1] - t.a[1]) * t.u[1]
    let first: HallCol | undefined
    for (let i = Math.ceil(al / t.step); i <= Math.ceil(al / t.step) + 1 && !first; i++) { const v = reg.get(key(t.k, i, c.j)); if (v && !close(v.p, c.p, 0.1)) first = v }
    c.nx = [first && close(first.p, c.p, 1.5 * t.step) ? first : undefined, mit.get(`${c.k}:${c.j + 1}`)]
  }
  return [...reg.values(), ...mit.values()]
}
let CELLS: HallCol[] | null = null
/**
 * Tiang ruang salat lantai dasar.
 *  - Sayap Raja Fahd: kisi 5 m searah sayap (lihat FAHD), tanpa tiang di lorong tengah, di tangga dan eskalator, dan 2,2 m dari dindingnya.
 *  - Bangunan lama: deret sejajar tiap sisi cincin (lihat RING), berhenti 3 m sebelum batas sayap.
 * Di keduanya tidak ada tiang di lorong gerbang (AISLES), di tepi Mataf, di tangga, ramp dan eskalator.
 */
export function hallCells(): HallCol[] {
  if (CELLS) return CELLS
  const out = ringLattice((x, z) => underRoof(x, z) && !nearAisle(x, z, 5) && distPoly(x, z, MATAF_POLY) >= 4.5 && distPoly(x, z, MAIN_OUTER) >= 3.5
    && !inFahd(x, z) && distPoly(x, z, FAHD_HALL) >= 3 && !nearClimb(x, z) && !nearFoot(x, z) && !nearLane(x, z, 0) && !KEEP_CLEAR.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r))
  const S = FAHD.step
  for (let i = -26; i <= 26; i++) for (let j = -18; j <= 9; j++) {
    const p = fromFahd((i + 0.5) * S, FAHD.row0 + j * S), [x, z] = p
    if (!inFahd(x, z) || distPoly(x, z, FAHD_HALL) < 2.2 || nearAisle(x, z, 5) || nearClimb(x, z)) continue
    out.push({ p, g: 1, i, j })
  }
  return (CELLS = out)
}
/** letak semua tiang ruang salat lantai dasar */
export const hallColumns = (): Pt[] => hallCells().map((c) => c.p)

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
/** kaki lengkung besar lantai atas yang menghadap Mataf: satu per modul fasad, mulai dari tiap titik sudut cincin */
export function ringPiers(): Pt[] {
  return RING_SIDES.flatMap((s) => Array.from({ length: s.bays }, (_, m): Pt => [s.a[0] + (s.u[0] * m * s.len) / s.bays, s.a[1] + (s.u[1] * m * s.len) / s.bays]))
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
let UPPER_OLD: HallCol[] | null = null
/**
 * Tiang lantai atas bangunan lama: menerus dari tiang lantai dasar, tetapi hanya di garis modul fasad (tiap 15 m, deret genap), sesuai
 * lengkung besar selebar satu modul yang terlihat di lantai atas pada foto. Menjauh dari deret lengkung, dinding luar dan sayap Raja Fahd.
 * Tiang sudut ikut bila deretnya genap. PERKIRAAN: jarak tiang dalam lantai atas belum bersumber.
 */
export function upperOldCells(): HallCol[] {
  if (UPPER_OLD) return UPPER_OLD
  const base = hallCells().filter((c) => !c.g && c.j >= 2 && c.j % 2 === 0 && inMainHall(c.p[0], c.p[1]) && distPoly(c.p[0], c.p[1], RING_OUTER) > 5 && distPoly(c.p[0], c.p[1], MAIN_OUTER) > 5 && !nearLane(c.p[0], c.p[1], 1))
  const mit = base.filter((c) => c.m)
  return (UPPER_OLD = base.filter((c) => c.m || (c.i % 2 === 0 && !mit.some((q) => q.j === c.j && Math.hypot(q.p[0] - c.p[0], q.p[1] - c.p[1]) < 0.46 * RING.module))))
}
export const floor2OldColumns = (): Pt[] => upperOldCells().map((c) => c.p)
/** semua tiang lantai 2: garis modul 15 m di bangunan lama, kisi 5 m di sayap Raja Fahd */
export function floor2Columns(): Pt[] {
  return [...floor2OldColumns(), ...upperWingCells().map((c) => c.p)]
}
