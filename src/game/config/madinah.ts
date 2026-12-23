// Tata letak kawasan Masjid Nabawi, Madinah. Satuan meter; +X = timur, +Z = selatan.
// Posisi Kubah Hijau, Raudhah, gerbang bernomor, menara, batas halaman, Baqi', jalan dan hotel
// diambil dari OpenStreetMap (titik acuan 24.4672 LU, 39.6111 BT). Bentuk bangunan disederhanakan
// menjadi persegi; ini BUKAN rekonstruksi 1:1 yang sudah divalidasi.
export type Pt = [number, number]
export interface Rect { x0: number; x1: number; z0: number; z1: number }

/** dunia membentang dari utara Masjid Nabawi sampai selatan Masjid Quba */
export const M_WORLD: Rect = { x0: -600, x1: 820, z0: -640, z1: 3260 }
/** halaman berpayung di sekeliling masjid */
export const PLAZA: Rect = { x0: -330, x1: 328, z0: -418, z1: 126 }
/** pelataran antara pagar selatan halaman dan jalan */
export const STRIP: Rect = { x0: -330, x1: 328, z0: 126, z1: 180 }
export const BAQI: Rect = { x0: 372, x1: 700, z0: -110, z1: 195 }

/** denah bangunan masjid: sayap perluasan (lebar) + bagian lama di selatan (dinding kiblat) */
export const MQ = { x0: -195, x1: 205, zNorth: -295, zWing: -60, oldX0: -44, oldX1: 50, zQibla: -20, wallH: 12 } as const
export const DOME: Pt = [35, -41]
export const RAWDAH: Rect = { x0: -2, x1: 22, z0: -48, z1: -26 }
/** kamar makam (hujrah) */
export const CHAMBER: Rect = { x0: 25, x1: 47, z0: -54, z1: -28 }

export interface WallSeg { a: Pt; b: Pt; gates: number[] }
/** dinding masjid; `gates` = posisi pintu sepanjang sumbu dinding */
export const MOSQUE_WALLS: WallSeg[] = [
  { a: [MQ.x0, MQ.zWing], b: [MQ.oldX0, MQ.zWing], gates: [-120] },
  { a: [MQ.oldX0, MQ.zWing], b: [MQ.oldX0, MQ.zQibla], gates: [-30, -42] },
  { a: [MQ.oldX0, MQ.zQibla], b: [MQ.oldX1, MQ.zQibla], gates: [] },
  { a: [MQ.oldX1, MQ.zQibla], b: [MQ.oldX1, MQ.zWing], gates: [-24, -50] },
  { a: [MQ.oldX1, MQ.zWing], b: [MQ.x1, MQ.zWing], gates: [85, 139] },
  { a: [MQ.x1, MQ.zWing], b: [MQ.x1, MQ.zNorth], gates: [-119, -185, -249] },
  { a: [MQ.x1, MQ.zNorth], b: [MQ.x0, MQ.zNorth], gates: [129, 66, 6, -57, -110] },
  { a: [MQ.x0, MQ.zNorth], b: [MQ.x0, MQ.zWing], gates: [-252, -188, -118] },
]
export const GATE_HALF = 4

export interface GateSign { text: string; x: number; z: number; women?: boolean }
export const GATE_SIGNS: GateSign[] = [
  { text: '1 · As-Salam', x: -44, z: -30 },
  { text: '2 · Abu Bakar', x: -44, z: -42 },
  { text: "41 · Al-Baqi'", x: 50, z: -24 },
  { text: '40 · Jibril', x: 50, z: -50 },
  { text: '5 · Quba', x: -120, z: -60 },
  { text: '37 · Makkah', x: 139, z: -60 },
  { text: '38 · Bilal', x: 85, z: -60 },
  { text: '7–9 · Raja Saud', x: -195, z: -118 },
  { text: '10–11 · Al-Aqiq', x: -195, z: -188 },
  { text: '12–14 · pintu wanita', x: -195, z: -252, women: true },
  { text: '33–35 · Raja Abdul Aziz', x: 205, z: -119 },
  { text: '31–32 · Abu Dzar', x: 205, z: -185 },
  { text: '28–30 · pintu wanita', x: 205, z: -249, women: true },
  { text: '20–22 · Raja Fahd', x: 6, z: -295 },
  { text: '19 · Badr', x: -57, z: -295 },
  { text: '23 · Uhud · pintu wanita', x: 66, z: -295, women: true },
  { text: '16–18 · Umar', x: -110, z: -295 },
  { text: '24–26 · pintu wanita', x: 129, z: -295, women: true },
]
/** sepuluh menara (OpenStreetMap): dua di sisi kiblat, dua dari perluasan pertama (70 m), enam dari perluasan kedua (104 m). Dua yang pertama digeser beberapa meter ke luar supaya jalur Gerbang 41 tetap bebas */
export const MINARETS: Pt[] = [[-41, -16.5], [53.5, -16.5], [-40, -190], [49, -190], [-187.5, -86.5], [199.5, -84.5], [-186.5, -280], [199.5, -281.5], [-26.5, -292.5], [38, -291.5]]

/** pagar halaman; `gates` = posisi celah */
export const FENCES: WallSeg[] = [
  { a: [PLAZA.x0, PLAZA.z1], b: [PLAZA.x1, PLAZA.z1], gates: [-240, -120, 0, 120, 240] },
  { a: [PLAZA.x0, PLAZA.z0], b: [PLAZA.x1, PLAZA.z0], gates: [-150, 0, 150] },
  { a: [PLAZA.x0, PLAZA.z0], b: [PLAZA.x0, PLAZA.z1], gates: [-300, -150, 6] },
  { a: [PLAZA.x1, PLAZA.z0], b: [PLAZA.x1, PLAZA.z1], gates: [-300, -150, 6] },
]
export const FENCE_HALF = 7

export interface Road { name: string; r: Rect; along: 'x' | 'z'; verified: boolean }
export const ROADS: Road[] = [
  { name: 'Jl. Abdulaziz bin Saleh', r: { x0: -560, x1: 680, z0: 180, z1: 200 }, along: 'x', verified: true },
  { name: 'Lingkar Pertama (Jl. Raja Faisal)', r: { x0: -600, x1: 720, z0: 440, z1: 462 }, along: 'x', verified: true },
  { name: 'Jalan sisi barat', r: { x0: -372, x1: -352, z0: -600, z1: 462 }, along: 'z', verified: false },
  { name: "Jalan sisi timur (Baqi')", r: { x0: 336, x1: 356, z0: -600, z1: 462 }, along: 'z', verified: false },
  { name: 'Jalan sisi utara', r: { x0: -600, x1: 720, z0: -436, z1: -422 }, along: 'x', verified: false },
  { name: 'Jl. Raja Fahd', r: { x0: -5, x1: 15, z0: -640, z1: -436 }, along: 'z', verified: true },
  { name: 'Jalan depan Masjid Quba', r: { x0: 430, x1: 820, z0: 3160, z1: 3176 }, along: 'x', verified: false },
]
/** zebra cross: [x, z, panjang menyeberang, 'x' bila menyeberang searah x] */
export const CROSSWALKS: { x: number; z: number; len: number; across: 'x' | 'z' }[] = [
  { x: -21, z: 190, len: 20, across: 'z' }, { x: 240, z: 190, len: 20, across: 'z' },
  { x: 346, z: 6, len: 20, across: 'x' }, { x: 0, z: -429, len: 14, across: 'z' },
]

/** hotel tempat pemain menginap (fiktif, diletakkan di deret hotel selatan) */
export const HOME: Rect = { x0: -46, x1: 4, z0: 212, z1: 250 }
export const HOME_DOOR = { x: -21, half: 3 }
export const BUS_STOP: Pt = [240, 163]

export interface Named { name: string; x: number; z: number; h: number; kind: 'hotel' | 'masjid' }
/** hotel dan masjid nyata di sekitar Masjid Nabawi, pada posisi OpenStreetMap */
export const NAMED: Named[] = [
  { name: 'Manazeli Madinah', x: -81, z: 226, h: 46, kind: 'hotel' },
  { name: 'Mysk Touch Al Balad', x: -128, z: 224, h: 40, kind: 'hotel' },
  { name: 'Nusk Al-Eiman', x: -186, z: 224, h: 44, kind: 'hotel' },
  { name: 'Golden Tulip Al-Shakreen', x: -232, z: 226, h: 50, kind: 'hotel' },
  { name: 'ZamZam Pullman Madinah', x: 50, z: 303, h: 62, kind: 'hotel' },
  { name: 'Crowne Plaza Madinah', x: -100, z: 368, h: 58, kind: 'hotel' },
  { name: 'New Madinah Hotel', x: 66, z: 386, h: 40, kind: 'hotel' },
  { name: 'View Al-Madinah', x: 191, z: 322, h: 44, kind: 'hotel' },
  { name: 'Sky View', x: 285, z: 269, h: 42, kind: 'hotel' },
  { name: 'Rotana Al-Mesk', x: -185, z: 324, h: 48, kind: 'hotel' },
  { name: 'Bara Taiba', x: -246, z: 299, h: 40, kind: 'hotel' },
  { name: 'Gulnar Taiba', x: 308, z: 228, h: 40, kind: 'hotel' },
  { name: 'Dar Al-Taqwa', x: 76, z: -458, h: 56, kind: 'hotel' },
  { name: 'Dar Al Iman InterContinental', x: -236, z: -462, h: 60, kind: 'hotel' },
  { name: 'Taiba Front', x: -159, z: -460, h: 56, kind: 'hotel' },
  { name: 'Madinah Hilton', x: -31, z: -543, h: 64, kind: 'hotel' },
  { name: 'Sofitel Shahd Al Madinah', x: 39, z: -545, h: 62, kind: 'hotel' },
  { name: 'Golden Tulip Al Zahbi', x: 148, z: -472, h: 50, kind: 'hotel' },
  { name: 'The Biltmore Al-Madinah', x: 231, z: -470, h: 52, kind: 'hotel' },
  { name: 'Dallah Taiba', x: 105, z: -551, h: 54, kind: 'hotel' },
  { name: 'Grand Plaza Al-Madinah', x: 188, z: -548, h: 52, kind: 'hotel' },
  { name: 'Al-Aqeeq Al-Madinah', x: -167, z: -551, h: 50, kind: 'hotel' },
  { name: 'Al-Manakha Rotana', x: -448, z: 297, h: 54, kind: 'hotel' },
  { name: 'Manazel Al-Sadiq', x: -528, z: 18, h: 40, kind: 'hotel' },
  { name: 'Al-Andalus Dar Al-Salam', x: -530, z: 120, h: 42, kind: 'hotel' },
  { name: 'Elaf Taiba', x: -422, z: -464, h: 50, kind: 'hotel' },
  { name: 'Al-Mokhtara Plaza', x: 472, z: 232, h: 40, kind: 'hotel' },
  { name: 'Masjid Al-Ghamamah', x: -420, z: 154, h: 9, kind: 'masjid' },
  { name: 'Masjid Abu Bakar', x: -480, z: 113, h: 8, kind: 'masjid' },
  { name: 'Masjid Ali bin Abi Thalib', x: -481, z: 23, h: 8, kind: 'masjid' },
]
export const NAMED_SIZE = { hotel: [34, 28] as Pt, masjid: [24, 20] as Pt }

// ---------- Quba Avenue dan Masjid Quba (posisi dari OpenStreetMap) ----------
/** jalur pedestrian Quba Avenue, dari sudut barat daya halaman Masjid Nabawi ke alun-alun Masjid Quba */
export const AVENUE: Pt[] = [
  [-340, 184], [-375, 223], [-397, 265], [-399, 360], [-394, 527], [-379, 604], [-360, 661], [-318, 789], [-296, 873], [-268, 996],
  [-249, 1065], [-257, 1126], [-246, 1218], [-194, 1328], [-116, 1487], [-33, 1654], [152, 1996], [221, 2114], [263, 2202], [317, 2340],
  [355, 2439], [429, 2628], [498, 2820], [493, 2909], [498, 2987], [520, 3040],
]
export const AVENUE_WIDTH = 16
export const polyLength = (p: Pt[]) => p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0)
/** panjang jalur di peta ini (m), dihitung dari garis OpenStreetMap di atas */
export const AVENUE_LENGTH = Math.round(polyLength(AVENUE))
export function distToPoly(x: number, z: number, poly: Pt[]): number {
  let best = Infinity
  for (let i = 1; i < poly.length; i++) {
    const [ax, az] = poly[i - 1], [bx, bz] = poly[i], dx = bx - ax, dz = bz - az
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t))
  }
  return best
}
/** Jalan Al-Hijrah: jalan layang yang dilintasi jalur pedestrian di utara Masjid Quba */
export const HIJRAH: Pt[] = [[-600, 3268], [450, 3022], [820, 2938]]

/**
 * Masjid Quba. Titik pusat, alun-alun Ar-Rihba di baratnya dan halte bus dari OpenStreetMap.
 * Denah (ruang shalat di sisi kiblat/selatan, halaman dalam, empat menara) mengikuti bentuk umum
 * bangunan tahun 1986 secara sederhana; ukurannya perkiraan dan tidak mencerminkan proyek perluasan.
 */
export const QB = { x0: 590, x1: 690, z0: 3025, z1: 3135, hallZ: 3088, wallH: 9, court: { x0: 612, x1: 668, z0: 3047, z1: 3088 } as Rect } as const
export const QUBA_PLAZA: Rect = { x0: 530, x1: 770, z0: 2988, z1: 3158 }
export const QUBA_WALLS: WallSeg[] = [
  { a: [QB.x0, QB.z0], b: [QB.x1, QB.z0], gates: [640] },
  { a: [QB.x0, QB.z1], b: [QB.x1, QB.z1], gates: [] },
  { a: [QB.x0, QB.z0], b: [QB.x0, QB.z1], gates: [3070] },
  { a: [QB.x1, QB.z0], b: [QB.x1, QB.z1], gates: [3070] },
]
export const QUBA_BUS: Pt = [555, 3147]
/** dari ujung Quba Avenue lewat gerbang barat ke halaman dalam */
export const QUBA_ENTRY: Pt[] = [[565, 3070], [586, 3070], [606, 3070], [640, 3070]]
export const QUBA_PRAY: Pt = [645, 3110]

export const rectOf = (x: number, z: number, w: number, d: number): Rect => ({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 })
export const grow = (r: Rect, m: number): Rect => ({ x0: r.x0 - m, x1: r.x1 + m, z0: r.z0 - m, z1: r.z1 + m })
export const hits = (a: Rect, b: Rect) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0

/** pecah satu dinding menjadi ruas-ruas padat di antara celah pintu */
export function solidRuns(seg: WallSeg, half: number): { a: Pt; b: Pt }[] {
  const alongX = seg.a[1] === seg.b[1]
  const s = alongX ? seg.a[0] : seg.a[1], e = alongX ? seg.b[0] : seg.b[1]
  const lo = Math.min(s, e), hi = Math.max(s, e), fixed = alongX ? seg.a[1] : seg.a[0]
  const gaps = seg.gates.map((g) => [Math.max(lo, g - half), Math.min(hi, g + half)]).sort((p, q) => p[0] - q[0])
  const out: { a: Pt; b: Pt }[] = []
  let cur = lo
  for (const [g0, g1] of gaps) { if (g0 - cur > 0.5) out.push(mk(cur, g0)); cur = Math.max(cur, g1) }
  if (hi - cur > 0.5) out.push(mk(cur, hi))
  return out
  function mk(p: number, q: number): { a: Pt; b: Pt } { return alongX ? { a: [p, fixed], b: [q, fixed] } : { a: [fixed, p], b: [fixed, q] } }
}

export interface Bx { x: number; z: number; w: number; d: number; h: number; color: string }
/** bangunan kota prosedural: satu per petak, kecuali petak yang menyentuh jalan, halaman, Baqi', atau bangunan bernama */
export function cityBlocks(): Bx[] {
  let s = 20261114
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const avoid: Rect[] = [PLAZA, STRIP, BAQI, grow(HOME, 4), { x0: 214, x1: 268, z0: 126, z1: 180 }, QUBA_PLAZA,
    ...ROADS.map((r) => grow(r.r, 7)), ...NAMED.map((n) => grow(rectOf(n.x, n.z, ...NAMED_SIZE[n.kind]), 5))]
  const tones = ['#d9cfbb', '#cfc4ad', '#e2d9c6', '#c6bba6', '#d4c9b8', '#bfb6a6']
  const out: Bx[] = []
  const CELL = 46
  for (let cx = M_WORLD.x0 + CELL / 2; cx < M_WORLD.x1; cx += CELL) {
    for (let cz = M_WORLD.z0 + CELL / 2; cz < M_WORLD.z1; cz += CELL) {
      const w = 28 + rnd() * 10, d = 28 + rnd() * 10, r = rectOf(cx, cz, w, d)
      const tall = rnd()
      if (avoid.some((a) => hits(grow(r, 2), a))) continue
      if (distToPoly(cx, cz, AVENUE) < 34 || distToPoly(cx, cz, HIJRAH) < 34) continue
      const nearMosque = cx > PLAZA.x0 - 260 && cx < PLAZA.x1 + 260 && cz > PLAZA.z0 - 260 && cz < PLAZA.z1 + 340
      // di luar pusat kota bangunan lebih rendah dan lebih jarang
      if (!nearMosque && rnd() < 0.22) continue
      out.push({ x: cx, z: cz, w, d, h: nearMosque ? 26 + tall * 34 : 10 + tall * 18, color: tones[Math.floor(rnd() * tones.length)] })
    }
  }
  return out
}
