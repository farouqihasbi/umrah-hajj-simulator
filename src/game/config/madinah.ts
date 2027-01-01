// Tata letak kawasan Masjid Nabawi, Madinah. Satuan meter; +X = timur, +Z = selatan.
// Posisi Kubah Hijau, Raudhah, gerbang bernomor, menara, batas halaman, Baqi', jalan dan hotel
// diambil dari OpenStreetMap (titik acuan 24.4672 LU, 39.6111 BT). Denah bangunan masjid mengikuti garis luar
// peta dan sumber tertulis di docs/ARSITEKTUR-NABAWI.md; tonjolan gerbang masih disederhanakan. Ini BUKAN
// rekonstruksi 1:1 yang sudah divalidasi.
import { QB, QUBA_GATE, QUBA_LINES, QUBA_WALL, qubaPiers, qx, qz } from './quba'
export * from './quba'
import { matSpot } from './haramPrayer'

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
/** punggung mimbar di ujung barat Raudhah, di garis kiblatnya; badannya memanjang ke utara sampai pintu dan anak tangganya (ukuran tapak PERKIRAAN) */
export const MIMBAR: Pt = [RAWDAH.x0 + OT_BAY.x / 2, RAWDAH.z1 - 0.1], MIMBAR_BOX: Rect = { x0: MIMBAR[0] - 0.95, x1: MIMBAR[0] + 0.95, z0: MIMBAR[1] - 4.15, z1: MIMBAR[1] }
/** rak mushaf kuningan di garis kiblat Raudhah (3,7 × 0,5 m, setinggi 1,7 m; letak dan ukuran PERKIRAAN dari gambar acuan): satu di barat mimbar, satu di bawah gapura timur. Menahan pemain */
export const RAUDHAH_SHELVES: Rect[] = [-0.5, 3.5].map((k) => ({ x0: RAWDAH.x0 + k * OT_BAY.x - 1.85, x1: RAWDAH.x0 + k * OT_BAY.x + 1.85, z0: RAWDAH.z1 - 0.25, z1: RAWDAH.z1 + 0.25 }))
/** rak mushaf kayu di baris tiang selatan Raudhah, di belakang Mihrab Nabawi dan gapura barat (letak PERKIRAAN dari gambar acuan). Menahan pemain; lorong Muwajahah di utaranya tetap terbuka */
export const RAUDHAH_WOOD_SHELVES: Rect[] = [1.5, 2.5].map((k) => ({ x0: RAWDAH.x0 + k * OT_BAY.x - 1.85, x1: RAWDAH.x0 + k * OT_BAY.x + 1.85, z0: RAWDAH.z1 + OT_BAY.z - 0.25, z1: RAWDAH.z1 + OT_BAY.z + 0.25 }))
/** mukabbariyah (panggung muazin) di petak barat laut Raudhah, di utara mimbar; tapak 4,2 × 3,4 m PERKIRAAN. Orang bisa lewat di bawahnya */
export const MUKABBARIYAH: Pt = [MIMBAR[0], RAWDAH.z0 + OT_BAY.z / 2]
/** rak mushaf kuningan di sisi utara pagar kamar makam, satu di tiap petak di antara tiangnya (dari gambar acuan 8; ukuran PERKIRAAN). Menahan pemain */
export const CHAMBER_SHELVES: Rect[] = [0.5, 1.5, 2.5].map((k) => ({ x0: CHAMBER.x0 + k * OT_BAY.x - 1.85, x1: CHAMBER.x0 + k * OT_BAY.x + 1.85, z0: CHAMBER.z0 - 0.8, z1: CHAMBER.z0 - 0.3 }))
/** Dakkat al-Aghawat: pelataran rendah berpagar di utara pagar kamar makam, satu baris petak darinya; tapak 14,4 × 3,8 m PERKIRAAN */
export const DAKKA: Pt = [DOME[0], CHAMBER.z0 - 1.5 * OT_BAY.z], DAKKA_BOX: Rect = { x0: DAKKA[0] - 7.2, x1: DAKKA[0] + 7.2, z0: DAKKA[1] - 1.9, z1: DAKKA[1] + 1.9 }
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

/**
 * Garis pagar halaman dari OpenStreetMap, disederhanakan menjadi 13 titik (searah jarum jam dari sudut barat daya).
 * Sisi utara menjorok 26,6 m ke dalam di depan Jl. Raja Fahd. Di tenggara pagar menjorok ke x = 197: di timurnya
 * jalan pejalan kaki menuju Baqi', bukan halaman masjid.
 */
export const PLAZA_RING: Pt[] = [[-330, 126], [-330, -418], [-18, -418], [-18, -391.4], [34, -391.4], [34, -418], [328, -418], [328, -119.3], [311.7, -110.3], [240.1, -110.3], [211.1, -66.5], [197, -66.5], [197, 126]]
/** gerbang pagar halaman: nomor dan letak dari OpenStreetMap (nomor 306 tidak ada di peta); `half` = setengah lebar celah, ESTIMASI */
export interface FenceGate { n: string; x: number; z: number; half: number }
const fg = (n: string, x: number, z: number, count = 1, half = 5 + 3 * (count - 1)): FenceGate => ({ n, x, z, half })
export const FENCE_GATES: FenceGate[] = [
  // selatan
  fg('309', -307.4, 126), fg('308', -262.4, 126), fg('307', -212, 126), fg('305', -173.7, 126), fg('304', -133.1, 126), fg('301–303', -56.6, 126, 3), fg('369', -3.4, 126), fg('368', 28.5, 126), fg('367', 79.1, 126), fg('366', 106.6, 126), fg('365', 156.9, 126),
  // barat
  fg('310–311', -330, 84.6, 2), fg('312–313', -330, 37.7, 2), fg('314–316', -330, -20.8, 3), fg('317', -330, -73.5), fg('318', -330, -110.5), fg('319', -330, -141.7), fg('320', -330, -189.5), fg('321', -330, -223.9), fg('322', -330, -257.6), fg('323', -330, -301.3), fg('324', -330, -335.2), fg('325', -330, -362), fg('326–327', -330, -405.3, 2),
  // utara; lima gerbang 332–336 di lekuk depan Jl. Raja Fahd (dua yang di ujung digeser 5 m dari sudut lekuk)
  fg('328', -278.3, -418), fg('329', -192.1, -418), fg('330', -127.2, -418), fg('331', -73.3, -418),
  fg('332', -13.5, -391.4, 1, 4.5), fg('333', -5.9, -391.4, 1, 4.5), fg('334', 6.6, -391.4, 1, 4.5), fg('335', 19.8, -391.4, 1, 4.5), fg('336', 29.5, -391.4, 1, 4.5),
  fg('337', 68.1, -418), fg('338', 133.4, -418), fg('339', 202.2, -418), fg('340–341', 252.8, -418, 2), fg('342–343', 289.1, -418, 2),
  // timur dan tenggara
  fg('344–345', 328, -386, 2), fg('346–347', 328, -265.3, 2), fg('348–349', 328, -168.9, 2), fg('350–351', 328, -133.2, 2), fg('352–354', 292.3, -110.3, 3),
  fg('355–356', 231.45, -97.24, 2), fg('357–358', 221.2, -81.75, 2), fg('359–360', 197, -6.4, 2), fg('361–362', 197, 36.5, 2), fg('363–364', 197, 83.9, 2),
]
/** ruas pagar padat di antara gerbang-gerbangnya; ruas boleh miring */
export function fenceRuns(): { a: Pt; b: Pt }[] {
  const out: { a: Pt; b: Pt }[] = []
  PLAZA_RING.forEach((a, i) => {
    const b = PLAZA_RING[(i + 1) % PLAZA_RING.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len
    const gaps = FENCE_GATES.map((g) => ({ s: (g.x - a[0]) * ux + (g.z - a[1]) * uz, d: Math.abs((g.x - a[0]) * -uz + (g.z - a[1]) * ux), h: g.half }))
      .filter((g) => g.d < 1 && g.s >= 0 && g.s <= len).map((g) => [Math.max(0, g.s - g.h), Math.min(len, g.s + g.h)]).sort((p, q) => p[0] - q[0])
    const mk = (p: number, q: number) => out.push({ a: [a[0] + ux * p, a[1] + uz * p], b: [a[0] + ux * q, a[1] + uz * q] })
    let cur = 0
    for (const [g0, g1] of gaps) { if (g0 - cur > 0.5) mk(cur, g0); cur = Math.max(cur, g1) }
    if (len - cur > 0.5) mk(cur, len)
  })
  return out
}
/**
 * Bangunan layanan halaman (toilet dan tempat wudu) bernomor 201–236: nomor, pusat dan tapak dari OpenStreetMap.
 * Tinggi dan bentuknya estimasi (lihat modul `nb_layanan`).
 */
export interface Service { n: number; x: number; z: number; w: number; d: number }
export const SERVICES: Service[] = ([
  [201, 153.4, 39.5, 14.6, 15.3], [202, 155, 109, 14.3, 12.6], [203, 54.5, 40.4, 13.5, 14.6], [204, 54.9, 108.1, 15.2, 13.3], [205, -47.2, 38.1, 14.5, 15.3], [206, -47.7, 107.4, 14.9, 13.4],
  [207, -147.6, 38.1, 14.6, 15.3], [208, -145.5, 108.1, 16, 14.1], [209, -246.8, 38.6, 14.6, 15.3], [210, -246.4, 107.9, 14.8, 15.1], [211, -247.2, -2.3, 14.6, 15.4], [212, -315.9, -0.8, 15.1, 13.5],
  [213, -245.9, -98.8, 13.2, 12.5], [214, -313.7, -100.4, 16.1, 14.5], [215, -244.5, -203.8, 14.7, 12.5], [216, -312.1, -201, 17.8, 16.5], [217, -247.1, -301.7, 14.1, 15.2], [218, -312.4, -300.5, 15.2, 14.1],
  [219, -312.6, -347.6, 16.3, 13.1], [220, -313.2, -401.8, 14.4, 15.5], [221, -247.7, -346.8, 14.2, 14.5], [222, -247, -401.1, 14.5, 14.3], [223, -140, -346.7, 14.4, 13.7], [224, -141.1, -401.3, 14.2, 13.5],
  [225, -30.8, -348.2, 14.4, 15.7], [226, -31, -400.1, 15.7, 15.6], [227, 45.6, -348.6, 15, 14.7], [228, 47.3, -400, 16, 15.2], [229, 159.5, -348.8, 16.4, 14.4], [230, 160.7, -398.3, 17.2, 16.8],
  [231, 256.2, -348.4, 15.5, 15.3], [232, 311.5, -348.1, 14.4, 14.3], [233, 253.5, -226, 15.1, 13.6], [234, 314.2, -227.2, 12.8, 12.3], [235, 255.3, -149.4, 12.5, 11], [236, 314.5, -149, 13, 13.2],
] as [number, number, number, number, number][]).map(([n, x, z, w, d]) => ({ n, x, z, w, d }))
/** tinggi bangunan layanan (estimasi) */
export const SERVICE_H = 7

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

/** Masjid Quba: alun-alun Ar-Rihba di baratnya dan halte bus dari OpenStreetMap. Ukuran bangunannya: config/quba.ts */
export const QUBA_PLAZA: Rect = { x0: 530, x1: 770, z0: 2988, z1: 3158 }
export const QUBA_BUS: Pt = [555, 3147]
/** dari ujung Quba Avenue lewat gerbang barat ke halaman dalam */
export const QUBA_ENTRY: Pt[] = [[565, 3070], [600, QUBA_GATE.z], [qx(-20.44), QUBA_GATE.z], [640, QUBA_GATE.z]]
/** karpet ruang shalat Quba, dan tempat pemain shalat: tepat di salah satu petaknya */
export const QUBA_CARPET: Rect = { x0: QB.x0 + 0.9, x1: QB.x1 - 0.9, z0: QB.z0 + 0.9, z1: qz(QUBA_WALL.qibla + 0.4) }
export const QUBA_PRAY: Pt = matSpot(QUBA_CARPET.x0, QUBA_CARPET.z1, 640.6, 3112)

// ---------- area shalat pria dan wanita. Letaknya penataan simulasi: di lokasi, area dan jalurnya diatur petugas dan bisa berubah ----------
/** sekat kayu berkisi (modul nb_sekat): lebar, tinggi tiang, tinggi puncak, tebal tabrakan (m) */
export const SEKAT_NB = { w: 2.4, h: 1.65, top: 1.9, d: 0.2 } as const
export interface Screen { p: [number, number, number]; ry: number }
/** deret sekat dari a ke b (sejajar sumbu), rapat dari ujung ke ujung; dua sekat di sekitar tiap jarak `doors` (m dari a) dikosongkan sebagai jalan masuk */
export function screenLine(a: Pt, b: Pt, doors: number[] = []): Screen[] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(len / SEKAT_NB.w), step = len / n, ry = a[1] === b[1] ? 0 : Math.PI / 2
  const open = doors.map((d) => Math.round(d / step) * step)
  return Array.from({ length: n }, (_, i) => (i + 0.5) * step).filter((d) => !open.some((o) => Math.abs(d - o) < step))
    .map((d): Screen => ({ p: [a[0] + ((b[0] - a[0]) * d) / len, 0, a[1] + ((b[1] - a[1]) * d) / len], ry }))
}
/** Quba: pria di ruang shalat selatan; wanita di ruang beratap di utara halaman, dikelilingi sekat dan terbagi dua oleh lorong dari pintu utara ke halaman (docs/UKURAN.md) */
export const QUBA_WOMEN: Rect = { x0: QB.x0, x1: QB.x1, z0: QB.z0, z1: QB.court.z0 - 0.92 }
/** lorong umum pintu utara: batas barat dan timurnya, di belakang deret tiang yang mengapitnya */
export const QUBA_PASSAGE = [qx(-QUBA_LINES[0] - 0.92), qx(QUBA_LINES[0] + 0.92)] as const
/** deret sekat selatan, barat dan timur lorong; jalan masuknya di petak tiang kedua dari lorong, tepat di tepi panel */
const QUBA_SOUTH: [Pt, Pt][] = [[[QB.x0 + 0.85, QUBA_WOMEN.z1], [QUBA_PASSAGE[0], QUBA_WOMEN.z1]], [[QUBA_PASSAGE[1], QUBA_WOMEN.z1], [QB.x1 - 0.85, QUBA_WOMEN.z1]]]
const quSouthDoor = ([a, b]: [Pt, Pt], x: number) => { const step = (b[0] - a[0]) / Math.floor((b[0] - a[0]) / SEKAT_NB.w); return Math.round((x - a[0]) / step) * step }
/** jalan masuk ke area wanita dari halaman dalam */
export const QUBA_DOOR_F: Pt = [QUBA_SOUTH[0][0][0] + quSouthDoor(QUBA_SOUTH[0], qx(-11.68)), QUBA_WOMEN.z1]
export const QUBA_SCREENS: Screen[] = [
  ...QUBA_SOUTH.flatMap((s, i) => screenLine(s[0], s[1], [quSouthDoor(s, qx(i ? 11.68 : -11.68))])),
  ...QUBA_PASSAGE.flatMap((x) => screenLine([x, QB.z0 + 0.9], [x, QUBA_WOMEN.z1 - 0.2])),
]
export const QUBA_PRAY_F: Pt = matSpot(QUBA_CARPET.x0, QUBA_CARPET.z1, 622.4, 3057)
/** tempat pembimbing (laki-laki) di dekat pemain; ia menunggu di halaman selama pemain berada di area wanita */
export const guideSpot = (x: number, z: number): Pt => (z < QUBA_WOMEN.z1 + 1 && z > QUBA_WOMEN.z0 && x > QUBA_WOMEN.x0 && x < QUBA_WOMEN.x1 ? [632, 3072] : [x + 1.6, z + 1.8])
/** Nabawi: dua area wanita di barat laut dan timur laut, di balik pintu-pintu wanita; garis sekat di tengah antara dua deret tiang */
export const NABAWI_WOMEN: Rect[] = [{ x0: MQ.x0, x1: -144.2, z0: MQ.zNorth, z1: -236.3 }, { x0: 59.8, x1: MQ.x1, z0: MQ.zNorth, z1: -236.3 }]
/** sekat selatan tiap area; jalan masuknya di tengah */
const NABAWI_SOUTH = NABAWI_WOMEN.map((r): [Pt, Pt] => (r.x0 === MQ.x0 ? [[r.x0 + 0.8, r.z1], [r.x1, r.z1]] : [[r.x0, r.z1], [r.x1 - 0.8, r.z1]]))
/** tengah celah sekat: tepi panel yang paling dekat ke tengah deretnya */
export const NABAWI_DOORS_F: Pt[] = NABAWI_SOUTH.map(([a, b]) => { const n = Math.floor((b[0] - a[0]) / SEKAT_NB.w); return [a[0] + ((b[0] - a[0]) * Math.round(n / 2)) / n, a[1]] })
export const NABAWI_SCREENS = NABAWI_WOMEN.flatMap((r, i) => {
  const [a, b] = NABAWI_SOUTH[i], side = r.x0 === MQ.x0 ? r.x1 : r.x0
  return [...screenLine(a, b, [NABAWI_DOORS_F[i][0] - a[0]]), ...screenLine([side, r.z0 + 0.8], [side, r.z1 - 0.3])]
})
/** jamaah yang duduk di ruang shalat Quba: satu orang satu petak karpet, bebas dari tiang, sekat, jalur masuk pemain, dan tempat shalatnya */
export function qubaSitters(count: number, female = false): Pt[] {
  let s = female ? 47 : 31
  const [z0, dz] = female ? [QUBA_CARPET.z0 + 2, 18] : [QB.court.z1 + 7, 24.5], me = female ? QUBA_PRAY_F : QUBA_PRAY, piers = qubaPiers()
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647), out: Pt[] = []
  while (out.length < count) {
    const [x, z] = matSpot(QUBA_CARPET.x0, QUBA_CARPET.z1, QB.x0 + 3 + r() * (QB.x1 - QB.x0 - 6), z0 + r() * dz)
    if (female && x > QUBA_PASSAGE[0] - 1.5 && x < QUBA_PASSAGE[1] + 1.5) continue
    if (piers.some(([a, b]) => Math.hypot(a - x, b - z) < 1.6) || (Math.abs(x - me[0]) < 3 && (female ? Math.abs(z - me[1]) < 4 : z < me[1] + 4)) || out.some(([a, b]) => Math.hypot(a - x, b - z) < 1.1)) continue
    out.push([x, z])
  }
  return out
}

export const rectOf = (x: number, z: number, w: number, d: number): Rect => ({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 })
export const grow = (r: Rect, m: number): Rect => ({ x0: r.x0 - m, x1: r.x1 + m, z0: r.z0 - m, z1: r.z1 + m })
/** tinggi lantai yang digambar di kawasan Quba (m). Tanah tempat badan pemain berpijak di seluruh kota tetap 0, jadi orang di sini digambar
 *  setinggi lantainya; tanpa itu telapak tangan dan dahinya terbenam di karpet saat sujud */
export const QUBA_FLOOR = { court: 0.13, hall: 0.11, plaza: 0.08 } as const
export const qubaFloor = (x: number, z: number) => {
  const on = (r: Rect) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1
  return on(QB.court) ? QUBA_FLOOR.court : on(QB) ? QUBA_FLOOR.hall : on(QUBA_PLAZA) ? QUBA_FLOOR.plaza : 0
}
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
