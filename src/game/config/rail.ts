// Stasiun kereta cepat (satu tata ruang generik dipakai untuk Makkah dan Madinah) dan interior gerbong.
// Satuan meter, +X timur, +Z selatan. Pintu depan stasiun di utara, peron di selatan.
// Tata ruang ini rekonstruksi interpretatif, BUKAN denah stasiun Haramain yang sebenarnya.
export type Pt = [number, number]
/** persegi di lantai: pusat (x, z), lebar (searah x) dan dalam (searah z) */
export type Box = [x: number, z: number, w: number, d: number]

export const ST = {
  /** setengah lebar aula, tinggi langit-langit */
  hx: 26, h: 9,
  /** pelataran depan, dinding depan dan pintu masuk */
  zPlaza: -52, zFront: -40, doorHx: 5,
  /** deret gerbang tiket dan bukaannya */
  zGate: -8, gateHx: 3,
  /** dinding antara ruang tunggu dan peron; pintu peron di x = ±platX */
  zPlat: 14, platX: 12, platDoorHx: 2.5,
  /** tepi peron; rangkaian kereta berdiri di selatannya */
  zEdge: 24,
} as const

/** dinding setinggi langit-langit (dipakai penggambar DAN uji lintasan) */
export const ST_WALLS: Box[] = [
  [-15.5, ST.zFront, 21, 0.5], [15.5, ST.zFront, 21, 0.5],
  [-ST.hx - 0.25, -12.5, 0.5, 79.5], [ST.hx + 0.25, -12.5, 0.5, 79.5],
  [-14.5, ST.zGate, 23, 0.4], [14.5, ST.zGate, 23, 0.4],
  [-20.25, ST.zPlat, 11.5, 0.4], [0, ST.zPlat, 19, 0.4], [20.25, ST.zPlat, 11.5, 0.4],
]
/** perabot dan benda rendah yang punya tabrakan: loket tiket, gerai informasi, bangku ruang tunggu, pagar pemisah peron, rangkaian kereta */
export const ST_COUNTER: Box = [-21, -24, 4, 10]
export const ST_KIOSK: Box = [20, -24, 4, 4]
export const ST_BENCHES: Box[] = [[-16, 2, 5, 0.8], [-16, 8, 5, 0.8], [-7, 2, 5, 0.8], [-7, 8, 5, 0.8], [18, 2, 5, 0.8], [18, 8, 5, 0.8]]
/** gerai kafe di ruang tunggu dan gerai oleh-oleh di aula depan */
export const ST_SHOPS: Box[] = [[-23.4, -3.4, 4, 4], [23.4, -14, 4, 4]]
/** tiang bulat (jari-jari 0,35) dan pot tanaman (jari-jari 0,3): tanpa tabrakan, tetapi tidak boleh ditempati orang */
export const ST_COLUMNS: Pt[] = [-18, -6, 6, 18].flatMap((x) => [-30, -18, 4].map((z): Pt => [x, z]))
export const ST_POTS: Pt[] = [[-6.2, -38.8], [6.2, -38.8], [-4, -9.2], [4, -9.2], [-8.6, 12.8], [8.4, 12.8], [25, -39], [-25, -39]]
export const ST_FENCE: Box = [0, 19, 0.3, 10]
export const ST_TRAIN: Box = [13, ST.zEdge + 1.6, 24.8, 3]
/** tepi peron 1 (rel kosong): penghalang supaya tidak turun ke rel */
export const ST_EDGE: Box = [-13, ST.zEdge + 0.4, 26, 0.6]
export const ST_SOLIDS: Box[] = [...ST_WALLS, ST_COUNTER, ST_KIOSK, ...ST_SHOPS, ...ST_BENCHES, ST_FENCE, ST_TRAIN, ST_EDGE]

export const RAIL_PT = {
  /** titik mulai keberangkatan (pelataran depan stasiun) dan titik akhir kedatangan */
  plaza: [0, -47] as Pt,
  hall: [0, -36] as Pt,
  ticket: [-17.8, -24] as Pt,
  gate: [0, -9.8] as Pt,
  wait: [6, 5] as Pt,
  /** di depan pintu peron 2 (sisi ruang tunggu) dan di peron 2 */
  toPlatform: [ST.platX, 11.5] as Pt, platform: [ST.platX, 19] as Pt,
  /** pintu gerbong di peron 2, dan titik muncul saat turun di stasiun tujuan */
  trainDoor: [ST.platX, 22.4] as Pt, alight: [ST.platX, 21.5] as Pt,
  /** papan peron 1 (arah lain) */
  platform1: [-ST.platX, 19] as Pt,
}

/** interior gerbong; depan kereta menghadap +Z. Pemain masuk dari pintu belakang dan turun lewat pintu depan */
export const TRAIN = {
  hx: 1.5, hz: 10, h: 2.5,
  rows: [-8.2, -7, -5.8, -4.6, -3.4, -2.2, -1, 0.2, 1.4, 2.6, 3.8, 5, 6.2],
  /** kursi pemain: dekat pintu depan, supaya turun tidak perlu melewati banyak baris */
  seat: [1.02, 5] as Pt,
  door: [0.9, 8.2] as Pt,
  spawn: [0, -9] as Pt,
} as const

/** titik pertama pada ruas lurus a→b yang berada di dalam salah satu persegi (ditambah `margin`); null bila ruasnya bebas */
export function segmentHit(a: Pt, b: Pt, boxes: Box[], margin = 0.45): Pt | null {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2))
  for (let k = 0; k <= n; k++) {
    const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[1] + ((b[1] - a[1]) * k) / n
    if (boxes.some(([cx, cz, w, d]) => Math.abs(x - cx) < w / 2 + margin && Math.abs(z - cz) < d / 2 + margin)) return [x, z]
  }
  return null
}
