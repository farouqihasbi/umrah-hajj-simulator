// Ukuran dunia dalam METER. Sumbu: +X = timur, +Z = selatan, +Y = atas.
// Angka di bawah adalah pendekatan dari referensi umum dan OpenStreetMap,
// BUKAN rekonstruksi 1:1 yang sudah divalidasi.

export const KAABA = {
  /** panjang dinding tenggara/barat laut (sumbu x lokal) */
  sizeX: 10.2,
  /** panjang dinding timur laut/barat daya (sumbu z lokal) */
  sizeZ: 11.7,
  height: 13.1,
  /** putaran terhadap Y agar sudut-sudutnya menghadap arah mata angin; +x lokal = timur laut (dinding pintu) */
  yaw: Math.PI / 4,
} as const

/** ubah titik lokal Ka'bah (x,z) ke koordinat dunia */
export function kaabaToWorld(lx: number, lz: number): [number, number] {
  const c = Math.cos(KAABA.yaw), s = Math.sin(KAABA.yaw)
  return [lx * c + lz * s, -lx * s + lz * c]
}

/** sudut Hajar Aswad = sudut (+x,+z) lokal, jatuh di arah timur */
export const BLACK_STONE = kaabaToWorld(KAABA.sizeX / 2, KAABA.sizeZ / 2)
/** Rukun Yamani = sudut (-x,+z) lokal, jatuh di arah selatan */
export const YAMANI = kaabaToWorld(-KAABA.sizeX / 2, KAABA.sizeZ / 2)

/** sudut matematis (berlawanan jarum jam dilihat dari atas, 0 = timur) */
export const mathAngle = (x: number, z: number) => Math.atan2(-z, x)
export const START_ANGLE = mathAngle(BLACK_STONE[0], BLACK_STONE[1])

/**
 * Hijir Ismail: dinding setengah lingkaran lonjong di sisi barat laut, tinggi ±1,3 m dan tebal ±1,5 m,
 * dengan celah ±2,3 m di kedua ujungnya. depth = jarak dinding Ka'bah ke sisi dalam dinding terjauh (±8,4 m). Angka dari literatur umum, perlu divalidasi.
 */
export const HIJR = { halfWidth: 5, depth: 8.44, gap: 2.3, wallHeight: 1.3, wallThickness: 1.5 } as const
export const MAQAM: [number, number] = [11, -9]

export const MATAF = {
  /** jarak terdekat ke pusat yang masih dihitung (di luar Ka'bah dan Hijr) */
  inner: 8.5,
  /** tepi luar area tawaf yang dihitung; tepi pelataran terdekat menurut OSM berjarak 63 m dari Ka'bah */
  outer: 60,
} as const


export const PLAYER = { walk: 3.2, sprint: 6.4, height: 1.7, radius: 0.3 } as const
export const SPAWN: [number, number] = [14, 40]

// ---------- Fase 2: Mas'a, Zamzam, rute ----------
/** batas dunia yang bisa dijelajahi */
export const WORLD = { minX: -270, maxX: 200, minZ: -345, maxZ: 330 } as const

/**
 * Kompleks Abraj Al-Bait di selatan Masjidil Haram. Letak tiap menara dari OpenStreetMap;
 * tinggi menara dari tag `height` OSM; ukuran podium dan lebar menara adalah perkiraan.
 */
export const ABRAJ = { x0: -240, x1: 110, z0: 320, z1: 510, h: 55, mallDoor: -70, hotelDoor: -140 } as const
export const ABRAJ_TOWERS: { name: string; x: number; z: number; w: number; h: number }[] = [
  { name: 'Menara Safa', x: -135, z: 352, w: 46, h: 232 },
  { name: 'Menara Marwah', x: -14, z: 356, w: 46, h: 232 },
  { name: 'Menara Qibla', x: -207, z: 449, w: 46, h: 232 },
  { name: 'Menara ZamZam', x: -137, z: 447, w: 50, h: 279 },
  { name: 'Menara Hajar', x: 7, z: 461, w: 50, h: 279 },
  { name: 'Menara Maqam', x: 77, z: 455, w: 46, h: 232 },
]
/** badan menara sampai dasar jam; dengan blok jam (70 m) dan puncak (131 m) totalnya ±601 m seperti tag OSM */
export const CLOCK_TOWER = { x: -69, z: 478, w: 60, h: 400 } as const

/**
 * Mas'a: lintasan sa'i di timur Ka'bah, Safa di selatan dan Marwah di utara.
 * KERANGKA LOKAL: x melintang (0 = sumbu Mas'a, + ke timur), z sepanjang lintasan (+ ke Safa). Kerangka ini diputar MASAA_ANGLE dan
 * digeser ke MASAA_AT; pakai `fromMasaa` / `toMasaa` untuk berpindah dari dan ke koordinat dunia.
 * Letak, arah dan lebar dari OpenStreetMap (relasi 12790673 "المسعى", kubah Safa way 136524020 dan Marwah way 136524024, lewat Overture Maps
 * 2026-12-16): sumbunya miring 6,6 derajat terhadap utara Ka'bah dan melewati pusat kedua kubah. Titik Safa dan Marwah berjarak 373 m;
 * panjang lintasan yang biasa dikutip 394,5 m. Letak lampu hijau (±75 m dari Safa, panjang ±55 m) adalah perkiraan.
 */
export const MASAA = {
  x0: -20, x1: 20,
  safaZ: 77, marwahZ: -296,
  greenZ0: 2, greenZ1: -53,
  /** celah masuk di dinding barat, sejajar gerbang timur pelataran */
  gateZ: 8,
  realLength: 394,
} as const
export const MASAA_MID_X = (MASAA.x0 + MASAA.x1) / 2
/** putaran kerangka Mas'a terhadap sumbu y (rad) dan letak titik asalnya di dunia */
export const MASAA_ANGLE = (6.6 * Math.PI) / 180
export const MASAA_AT: [number, number] = [126.5, 0]
const MC = Math.cos(MASAA_ANGLE), MS = Math.sin(MASAA_ANGLE)
export const fromMasaa = (x: number, z: number): [number, number] => [MASAA_AT[0] + x * MC + z * MS, MASAA_AT[1] - x * MS + z * MC]
export const toMasaa = (x: number, z: number): [number, number] => { const dx = x - MASAA_AT[0], dz = z - MASAA_AT[1]; return [dx * MC - dz * MS, dx * MS + dz * MC] }

const maqamLen = Math.hypot(MAQAM[0], MAQAM[1])
/** titik berdiri di belakang Maqam Ibrahim (Maqam berada di antara pemain dan Ka'bah) */
export const MAQAM_PRAY: [number, number] = [MAQAM[0] * (1 + 5 / maqamLen), MAQAM[1] * (1 + 5 / maqamLen)]

export const ZAMZAM: [number, number] = [50, 16]
export const ZAMZAM_STAND: [number, number] = [50, 21]

/** rute dari pelataran ke Bukit Safa: lorong timur di bawah bangunan, celah Mas'a, lalu ke selatan */
export const ROUTE_TO_SAFA: [number, number][] = [[58, 19], [58, 0], [72, 0], [102, 0], [113, 0], fromMasaa(MASAA_MID_X, MASAA.safaZ - 4)]
