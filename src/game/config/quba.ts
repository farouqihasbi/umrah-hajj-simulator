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
/** dinding luar dan dinding kiblat: garis tengah, tebal, tinggi, dan tinggi lapisan granit di dalam dan batu kelabu di luar */
export const QUBA_WALL = { x: 26.3, north: 92.24, south: 0.4, t: 0.8, h: 10.75, dado: 3.95, base: 6.9, qibla: 5.2, qiblaT: 0.9 } as const
const [c0, c1] = [qz(qrow(6)), qz(qrow(1))]
export const QB = { x0: qx(-26.7), x1: qx(26.7), z0: qz(92.64), z1: SOUTH, hallZ: c1, wallH: QUBA_WALL.h, court: { x0: qx(-14.6), x1: qx(14.6), z0: c0, z1: c1 } as Rect } as const
/** pintu barat dan timur di tengah petak tiang antara baris 5 dan 6, pintu utara di sumbu tengah; setengah lebar bukaan mengikuti lengkungnya */
export const QUBA_GATE = { z: qz(qrow(5.5)), x: CX, half: 2.4 } as const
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
  for (let k = 1; k <= 10; k++) add(k > 1 && k < 6 ? QUBA_LINES.slice(2) : QUBA_LINES, qrow(k))
  return out
}
