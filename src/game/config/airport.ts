// Aula kedatangan bandara (satu tata ruang generik dipakai untuk Jeddah dan Madinah).
// Satuan meter, +X timur, +Z selatan. Penumpang berjalan dari utara (pintu pesawat) ke selatan (bus).
// Tata ruang ini rekonstruksi interpretatif, BUKAN denah resmi terminal mana pun.
export type Pt = [number, number]

export const AP = {
  /** setengah lebar aula */
  hx: 30,
  /** tinggi bersih di bawah kolom palem (m) */
  h: 18,
  /** lorong dari pintu pesawat */
  gateHx: 6, zGate: -60,
  /** awal aula imigrasi */
  zHall: -42,
  /** deret loket imigrasi dan palangnya */
  zCounter: -19.5,
  counters: [-21, -14, -7, 0, 7, 14, 21],
  /** sabuk bagasi */
  belt: { x: 0, z: 1, w: 24, d: 10 },
  /** dinding bea cukai dan bukaannya */
  zCustoms: 14, customsHx: 4,
  /** dinding depan dan pintu keluar */
  zFront: 30, doorHx: 5,
  /** batas area luar (trotoar dan jalur bus) */
  zEnd: 46,
  bus: { x: 8, z: 38.5, w: 12, d: 2.6 },
} as const

export const AP_SPAWN: Pt = [0, -56]
/** lajur pemain: di antara loket x=0 dan x=7 */
export const AP_LANE_X = 3.5
export const AP_QUEUE: Pt = [AP_LANE_X, -27]
export const AP_LANE: Pt = [AP_LANE_X, -21.6]
export const AP_CLAIM: Pt = [0, -6.5]
export const AP_GUIDE: Pt = [-8, 22]
export const AP_BUS_DOOR: Pt = [4, 35.6]

/** interior bus rombongan; depan bus menghadap +Z */
export const BUS = {
  hx: 1.3, hz: 6, h: 2.4,
  rows: [-5, -3.8, -2.6, -1.4, -0.2, 1, 2.2, 3.4],
  seat: [0.87, 1] as Pt,
  door: [0.8, 4.7] as Pt,
  spawn: [0, -4.6] as Pt,
} as const
