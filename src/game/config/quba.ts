import type { Pt, Rect, WallSeg } from './madinah'

/**
 * Ukuran Masjid Quba bangunan 1986, satu-satunya sumber untuk tampilan, tabrakan, orang duduk, rute, dan bake cahaya di Blender.
 * Letak tiang dibaca dari gambar denah yang diskalakan dengan tapak OpenStreetMap; angka dan tingkat keyakinannya: docs/UKURAN.md.
 * `d` = jarak (m) dari muka luar dinding selatan (kiblat) ke utara, `x` = jarak dari sumbu tengah.
 */
const CX = 640, SOUTH = 3135
export const qx = (x: number) => CX + x, qz = (d: number) => SOUTH - d
/** jarak antartiang kisi kecil, dan setengah lebar badan tiang */
export const QUBA_BAY = 5.84, QUBA_PIER = 0.48
/** baris tiang kisi kecil, 0 = tepi utara ruang kubah besar, 1 = tepi selatan halaman, 6 = tepi utara halaman, 10 = dinding utara */
export const qrow = (k: number) => 33.84 + QUBA_BAY * k
/** petak kubah besar: tengahnya, setengah bentang bersih, dan baris tiang di sekelilingnya. Dua lajur kelompok empat tiang ada di x ±(5,93 dan 8,45) */
export const QUBA_BIG = { x: [-14.38, 0, 14.38], d: [11.01, 25.39], half: 5.45, cluster: [5.93, 8.45], rows: [16.94, 19.46, 31.32, 33.84], side: [5.08, 11.01, 16.94, 19.46, 25.39, 31.32, 33.84] } as const
/** garis tiang kisi kecil di sisi timur; sisi barat cerminannya. Yang terakhir menempel di dinding luar */
export const QUBA_LINES = [2.92, 8.76, 14.6, 20.44, 26.28] as const
/** dinding luar dan dinding kiblat: garis tengah, tebal, tinggi, dan tinggi lapisan granit di dalam. Muka luarnya: config/qubaLuar.ts */
export const QUBA_WALL = { x: 26.3, north: 92.24, south: 0.4, t: 0.8, h: 10.75, dado: 3.95, qibla: 5.2, qiblaT: 0.9 } as const
const [c0, c1] = [qz(qrow(6)), qz(qrow(1))]
export const QB = { x0: qx(-26.7), x1: qx(26.7), z0: qz(92.64), z1: SOUTH, hallZ: c1, wallH: QUBA_WALL.h, court: { x0: qx(-14.6), x1: qx(14.6), z0: c0, z1: c1 } as Rect } as const
/** pintu barat dan timur di tengah petak tiang antara baris 5 dan 6, pintu utara di sumbu tengah; `half` setengah lebar daun pintunya */
export const QUBA_GATE = { z: qz(qrow(5.5)), x: CX, half: 1.4 } as const
const [wx0, wx1, wn, ws] = [qx(-QUBA_WALL.x), qx(QUBA_WALL.x), qz(QUBA_WALL.north), qz(QUBA_WALL.south)]
export const QUBA_WALLS: WallSeg[] = [
  { a: [wx0, wn], b: [wx1, wn], gates: [QUBA_GATE.x] },
  { a: [wx0, ws], b: [wx1, ws], gates: [] },
  { a: [wx0, wn], b: [wx0, ws], gates: [QUBA_GATE.z] },
  { a: [wx1, wn], b: [wx1, ws], gates: [QUBA_GATE.z] },
]
const both = (xs: readonly number[]) => xs.flatMap((x) => [-x, x])
/** semua tiang, termasuk yang setengah tertanam di dinding */
export function qubaPiers(): Pt[] {
  const out: Pt[] = [], add = (xs: readonly number[], d: number) => { for (const x of both(xs)) out.push([qx(x), qz(d)]) }
  for (const d of QUBA_BIG.side) add(QUBA_LINES.slice(3), d)
  for (const d of [QUBA_BIG.side[0], ...QUBA_BIG.rows]) add(QUBA_BIG.cluster, d)
  // tepi selatan halaman: pasangan tiang di kiri kanan lengkung besar, seperti di ruang kubah
  add([...QUBA_BIG.cluster, ...QUBA_LINES.slice(2)], qrow(1))
  for (let k = 2; k <= 10; k++) add(k < 6 ? QUBA_LINES.slice(2) : QUBA_LINES, qrow(k))
  return out
}

/** sumbu pasangan tiang di kiri kanan lajur tengah */
export const QUBA_PASANG = (QUBA_BIG.cluster[0] + QUBA_BIG.cluster[1]) / 2
/** lemari kayu tinggi di sela pasangan tiang [x, d, arah hadap]: dua di muka halaman, enam belas di keempat sisi kelompok tiang; ukurannya PERKIRAAN dari gambar kiriman pemilik */
export const LEMARI = { lebar: 1.52, h: 3.3, tebal: 0.46 } as const
export const LEMARI_TINGGI: [number, number, number][] = [-1, 1].flatMap((s) => [
  [s * QUBA_PASANG, qrow(1) + 0.02, Math.PI] as [number, number, number], [s * QUBA_PASANG, qrow(1) - 0.02, 0] as [number, number, number],
  ...[[QUBA_BIG.rows[0], QUBA_BIG.rows[1]], [QUBA_BIG.rows[2], QUBA_BIG.rows[3]]].flatMap(([a, b]): [number, number, number][] => [
    [s * QUBA_PASANG, a, 0], [s * QUBA_PASANG, b, Math.PI], [s * QUBA_BIG.cluster[0], (a + b) / 2, -s * Math.PI / 2], [s * QUBA_BIG.cluster[1], (a + b) / 2, s * Math.PI / 2],
  ]),
])
/** balkon kayu di sisi utara, satu petak di belakang tepi halaman; hanya dilihat, tangganya belum ada. Tinggi lantainya tepat di atas kepala tiang (PERKIRAAN) */
export const BALKON = { d0: qrow(7) - 0.3, d1: qrow(10) - 0.4, x: 25.9, y0: 4.93, y1: 5.3, pagar: 1.25 } as const
