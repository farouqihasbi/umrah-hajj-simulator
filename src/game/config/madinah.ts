// Tata letak kawasan Masjid Nabawi, Madinah. Satuan meter; +X = timur, +Z = selatan.
// Posisi Kubah Hijau, Raudhah, gerbang bernomor, menara, batas halaman, Baqi', jalan dan hotel
// diambil dari OpenStreetMap (titik acuan 24.4672 LU, 39.6111 BT). Denah bangunan masjid mengikuti garis luar
// peta dan sumber tertulis di docs/ARSITEKTUR-NABAWI.md; tonjolan gerbang masih disederhanakan. Ini BUKAN
// rekonstruksi 1:1 yang sudah divalidasi.
export type Pt = [number, number]
export interface Rect { x0: number; x1: number; z0: number; z1: number }

/** dunia membentang dari utara Masjid Nabawi sampai selatan Masjid Quba */
export const M_WORLD: Rect = { x0: -600, x1: 820, z0: -640, z1: 3260 }
/** halaman berpayung di sekeliling masjid */
export const PLAZA: Rect = { x0: -330, x1: 328, z0: -418, z1: 126 }
/** pelataran antara pagar selatan halaman dan jalan */
export const STRIP: Rect = { x0: -330, x1: 328, z0: 126, z1: 180 }
export const BAQI: Rect = { x0: 372, x1: 700, z0: -110, z1: 195 }

/**
 * Denah bangunan masjid (docs/ARSITEKTUR-NABAWI.md). Perluasan Raja Fahd: x0…x1 (69 petak 6 m) dan zNorth…zWing (37 petak),
 * mengelilingi bangunan lama di barat, utara dan timur. Bangunan lama: oldX0…oldX1 (94,9 m) dari dinding utaranya `oldNorth`
 * sampai dinding kiblat `zQibla` (175,4 m); `zOttoman` batas antara perluasan Saudi pertama (128 m) dan bagian Utsmani.
 * `wallH` puncak dinding luar, `roof` permukaan atap (puncak kubah geser 16,65 m dikurangi 3,55 m), `ceil` tinggi ruang, `spring` awal lengkung di atas lantai.
 */
export const MQ = { x0: -201.2, x1: 212.8, zNorth: -293.3, zWing: -71.3, oldX0: -44.3, oldX1: 50.6, zQibla: -14.6, oldNorth: -190, zOttoman: -62, wallH: 13, roof: 13.1, ceil: 12.55, spring: 5.6 } as const
/** jarak tiang perluasan Raja Fahd */
export const NB_BAY = 6
/** pusat Kubah Hijau di peta (OpenStreetMap) */
export const DOME: Pt = [35.1, -40.5]
/**
 * Petak tiang bagian Utsmani, diturunkan dari sumber: pagar kamar makam 16 × 15 m (tiga petak ke tiap arah) dan Raudhah
 * 26,5 m dari mimbar sampai kamar (lima petak 5,33 m; 22 m yang terlihat = empat petak) selebar 15 m (tiga petak 5 m).
 * `ceil`: tinggi langit-langit datar di bawah kubah-kubah kecilnya; ESTIMASI.
 */
export const OT_BAY = { x: 16 / 3, z: 5, ceil: 10.4 } as const
/** pagar kamar makam (maqsurah) 16 × 15 m, berpusat di Kubah Hijau; hanya dilihat dari luar */
export const CHAMBER: Rect = { x0: DOME[0] - 8, x1: DOME[0] + 8, z0: DOME[1] - 7.5, z1: DOME[1] + 7.5 }
/** Raudhah yang terlihat: empat petak di barat pagar kamar makam, selebar pagar itu */
export const RAWDAH: Rect = { x0: CHAMBER.x0 - 4 * OT_BAY.x, x1: CHAMBER.x0, z0: CHAMBER.z0, z1: CHAMBER.z1 }
/** mimbar di ujung barat Raudhah, di sisi kiblatnya */
export const MIMBAR: Pt = [RAWDAH.x0 + OT_BAY.x / 2, RAWDAH.z1 - 2.2]
/** lorong di depan sisi selatan pagar kamar makam (Muwajahah), tempat jamaah lewat dari Bab as-Salam */
export const MUWAJAHAH_Z = CHAMBER.z1 + OT_BAY.z / 2
/** tengah lorong bagian Utsmani: lajur ke-k di timur (k negatif: di barat) sisi barat pagar kamar makam, dan baris ke-k di selatan sisi selatannya */
export const otAisleX = (k: number) => CHAMBER.x0 + (k + 0.5) * OT_BAY.x, otAisleZ = (k: number) => CHAMBER.z1 + (k + 0.5) * OT_BAY.z

export interface WallSeg { a: Pt; b: Pt; gates: number[] }
/** dinding masjid; `gates` = posisi pintu sepanjang sumbu dinding */
/** lorong antara deret muka bagian Utsmani dan baris tiang pertamanya: Bab ar-Rahmah di barat dan Bab an-Nisa di timur berhadapan di sini */
export const RAHMAH_Z = (MQ.zOttoman + CHAMBER.z1 - 5 * OT_BAY.z) / 2
/**
 * Sumbu gerbang jatuh di tengah petak, supaya orang yang masuk berjalan di antara dua deret tiang. Letaknya mengikuti
 * tonjolan gerbang dan titik pintu di garis luar peta (OpenStreetMap). Pintu bagian Utsmani dipaskan ke tengah lorong:
 * titik di peta z −26,6 (as-Salam), −40,7 (Abu Bakar), −60,7 (ar-Rahmah), −27,7 (al-Baqi'), −59,7 (an-Nisa); di permainan
 * −30,5; −40,5; −60; −30,5; −60. Bab Jibril tidak punya titik di peta: letaknya PERKIRAAN.
 */
export const MOSQUE_WALLS: WallSeg[] = [
  { a: [MQ.x0, MQ.zWing], b: [MQ.oldX0, MQ.zWing], gates: [-120.2, -54.2] },
  { a: [MQ.oldX0, MQ.zWing], b: [MQ.oldX0, MQ.zQibla], gates: [MUWAJAHAH_Z, MUWAJAHAH_Z - 2 * OT_BAY.z, RAHMAH_Z] },
  { a: [MQ.oldX0, MQ.zQibla], b: [MQ.oldX1, MQ.zQibla], gates: [] },
  { a: [MQ.oldX1, MQ.zQibla], b: [MQ.oldX1, MQ.zWing], gates: [MUWAJAHAH_Z, MUWAJAHAH_Z - 4 * OT_BAY.z, RAHMAH_Z] },
  { a: [MQ.oldX1, MQ.zWing], b: [MQ.x1, MQ.zWing], gates: [65.8, 137.8] },
  { a: [MQ.x1, MQ.zWing], b: [MQ.x1, MQ.zNorth], gates: [-116.3, -188.3, -254.3] },
  { a: [MQ.x1, MQ.zNorth], b: [MQ.x0, MQ.zNorth], gates: [131.8, 65.8, 5.8, -54.2, -120.2] },
  { a: [MQ.x0, MQ.zNorth], b: [MQ.x0, MQ.zWing], gates: [-254.3, -188.3, -116.3] },
]
/** sumbu tengah bangunan lama */
export const OLD_AXIS = (MQ.oldX0 + MQ.oldX1) / 2
/**
 * Dinding bangunan lama yang sekarang berada di dalam perluasan Raja Fahd, dengan pintunya: Bab al-Malik Saud (barat) dan
 * Bab al-Malik Abdulaziz (timur), serta tiga pintu utara (Umar, Abdul Majid, Utsman). Nama pintunya dari sumber; letak
 * tepatnya di sepanjang dinding PERKIRAAN (di antara dua halaman dalam, dan di sumbu serta 30 m dari sumbu).
 */
export const OLD_WALLS: WallSeg[] = [
  { a: [MQ.oldX0, MQ.oldNorth], b: [MQ.oldX0, MQ.zWing], gates: [-119.9] },
  { a: [MQ.oldX0, MQ.oldNorth], b: [MQ.oldX1, MQ.oldNorth], gates: [OLD_AXIS - 30, OLD_AXIS, OLD_AXIS + 30] },
  { a: [MQ.oldX1, MQ.oldNorth], b: [MQ.oldX1, MQ.zWing], gates: [-119.9] },
]
export const GATE_HALF = 4

export interface GateSign { text: string; x: number; z: number; women?: boolean }
export const GATE_SIGNS: GateSign[] = [
  { text: '1 · As-Salam', x: MQ.oldX0, z: MUWAJAHAH_Z },
  { text: '2 · Abu Bakar', x: MQ.oldX0, z: MUWAJAHAH_Z - 2 * OT_BAY.z },
  { text: "41 · Al-Baqi'", x: MQ.oldX1, z: MUWAJAHAH_Z },
  { text: '3 · Ar-Rahmah', x: MQ.oldX0, z: RAHMAH_Z },
  { text: '39 · An-Nisa', x: MQ.oldX1, z: RAHMAH_Z, women: true },
  { text: '4 · Al-Hijrah', x: -54.2, z: MQ.zWing },
  { text: '40 · Jibril', x: MQ.oldX1, z: MUWAJAHAH_Z - 4 * OT_BAY.z },
  { text: '5 · Quba', x: -120.2, z: MQ.zWing },
  { text: '37 · Makkah', x: 137.8, z: MQ.zWing },
  { text: '38 · Bilal', x: 65.8, z: MQ.zWing },
  { text: '7–9 · Raja Saud', x: MQ.x0, z: -116.3 },
  { text: '10–11 · Al-Aqiq', x: MQ.x0, z: -188.3 },
  { text: '12–14 · pintu wanita', x: MQ.x0, z: -254.3, women: true },
  { text: '33–35 · Raja Abdul Aziz', x: MQ.x1, z: -116.3 },
  { text: '31–32 · Abu Dzar', x: MQ.x1, z: -188.3 },
  { text: '28–30 · pintu wanita', x: MQ.x1, z: -254.3, women: true },
  { text: '20–22 · Raja Fahd', x: 5.8, z: MQ.zNorth },
  { text: '19 · Badr', x: -54.2, z: MQ.zNorth },
  { text: '23 · Uhud · pintu wanita', x: 65.8, z: MQ.zNorth, women: true },
  { text: '16–18 · Umar', x: -120.2, z: MQ.zNorth },
  { text: '24–26 · pintu wanita', x: 131.8, z: MQ.zNorth, women: true },
]
/** sepuluh menara (OpenStreetMap): dua di sisi kiblat, dua dari perluasan pertama (70 m), enam dari perluasan kedua (104 m). Dua yang pertama digeser beberapa meter ke luar supaya jalur Gerbang 41 tetap bebas */
/**
 * Gerbang besar: balok gerbang yang menonjol dari dinding, diapit dua menara pintu. `utama` dan `fahd` berpintu lima
 * berjajar ditambah satu pintu samping di tiap menara pintunya (tujuh gerbang utama di utara, timur dan barat);
 * `tiga` berpintu tiga (dua gerbang di sisi selatan perluasan). `out` = arah luar pada sumbu tegak lurus dinding.
 */
export type GateKind = 'utama' | 'fahd' | 'tiga'
export interface BigGate { x: number; z: number; alongX: boolean; out: 1 | -1; kind: GateKind; name: string }
/** jarak antarpintu (satu petak), ukuran daun pintu dari sumber (3 × 6 m), dalam tonjolan, lebar dan tonjolan menara pintu */
export const GATE = { pitch: NB_BAY, doorW: 3, doorH: 6, porch: 6, tower: 6, towerOut: 9, top: 14, towerTop: 16.5 } as const
export const BIG_GATES: BigGate[] = [
  { x: 5.8, z: MQ.zNorth, alongX: true, out: -1, kind: 'fahd', name: 'Raja Fahd' },
  { x: 131.8, z: MQ.zNorth, alongX: true, out: -1, kind: 'utama', name: 'utara-timur' },
  { x: -120.2, z: MQ.zNorth, alongX: true, out: -1, kind: 'utama', name: 'Umar' },
  { x: MQ.x0, z: -116.3, alongX: false, out: -1, kind: 'utama', name: 'Raja Saud' },
  { x: MQ.x0, z: -254.3, alongX: false, out: -1, kind: 'utama', name: 'barat-utara' },
  { x: MQ.x1, z: -116.3, alongX: false, out: 1, kind: 'utama', name: 'Raja Abdul Aziz' },
  { x: MQ.x1, z: -254.3, alongX: false, out: 1, kind: 'utama', name: 'timur-utara' },
  { x: -120.2, z: MQ.zWing, alongX: true, out: 1, kind: 'tiga', name: 'Quba' },
  { x: 137.8, z: MQ.zWing, alongX: true, out: 1, kind: 'tiga', name: 'Makkah' },
]
export const gateDoors = (k: GateKind) => (k === 'tiga' ? 3 : 5)
/** setengah lebar muka gerbang (di antara dua menara pintunya) */
export const gateFace = (k: GateKind) => (gateDoors(k) * GATE.pitch) / 2
export const bigGateAt = (x: number, z: number) => BIG_GATES.find((g) => Math.abs(g.x - x) < 0.01 && Math.abs(g.z - z) < 0.01)

/**
 * Bangunan eskalator ke atap, di letak peta (OpenStreetMap), menempel sisi dalam dinding: pusat dan setengah ukurannya.
 * Atap belum bisa didatangi di permainan. Yang barat daya tidak bernama di peta; ukurannya disamakan dengan yang tenggara.
 */
export const ESCALATORS: { c: Pt; hx: number; hz: number }[] = [
  { c: [-189.4, -180.2], hx: 7.5, hz: 4.5 }, { c: [201.3, -177.9], hx: 7.5, hz: 4.5 },
  { c: [-170.5, -77.7], hx: 11, hz: 4 }, { c: [178, -75.7], hx: 11, hz: 4 },
]

/**
 * Sepuluh menara di letak peta. Dua yang pertama (Bab as-Salam di barat daya dan menara utama di tenggara) berdiri di dalam
 * bagian Utsmani, tepat di selatan lorong Muwajahah; dipaskan ke petak tiangnya (selisih dari peta 1,7 m dan 0,8 m).
 * Empat menara lama setinggi 70 m, enam menara perluasan Raja Fahd 104 m.
 */
export const MINARETS: Pt[] = [[CHAMBER.x0 - 11.5 * OT_BAY.x, CHAMBER.z1 + 1.5 * OT_BAY.z], [CHAMBER.x0 + 3.5 * OT_BAY.x, CHAMBER.z1 + 1.5 * OT_BAY.z], [-40, -190], [49, -190], [-187.5, -86.5], [199.5, -84.5], [-186.5, -280], [199.5, -281.5], [-26.5, -292.5], [38, -291.5]]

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
export function solidRuns(seg: WallSeg, half: number | ((g: number) => number)): { a: Pt; b: Pt }[] {
  const hf = typeof half === 'number' ? () => half : half
  const alongX = seg.a[1] === seg.b[1]
  const s = alongX ? seg.a[0] : seg.a[1], e = alongX ? seg.b[0] : seg.b[1]
  const lo = Math.min(s, e), hi = Math.max(s, e), fixed = alongX ? seg.a[1] : seg.a[0]
  const gaps = seg.gates.map((g) => [Math.max(lo, g - hf(g)), Math.min(hi, g + hf(g))]).sort((p, q) => p[0] - q[0])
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
