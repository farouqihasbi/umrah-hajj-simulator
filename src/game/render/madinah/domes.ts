import { MQ, NB_BAY, type Pt } from '../../config/madinah'

/**
 * Petak kubah geser di atap perluasan Raja Fahd: 27 halaman 18 × 18 m (tiga petak kisi 6 m), ditulis sebagai petak awal
 * [lajur, baris] dihitung dari sudut barat laut bangunan. Jumlah dan ukuran dari sumber (docs/ARSITEKTUR-NABAWI.md).
 * Letaknya dari 27 petak yang tergambar di OpenStreetMap, dipaskan ke kisi tiang (selisih paling besar 5,4 m): tiga lajur
 * kali empat baris di tiap sayap, berjarak satu petak 6 m, dan tiga di belakang Gerbang Raja Fahd. Petak tengah tiap
 * kelompok berada di sumbu gerbang utamanya.
 */
export const DOME_BAYS: [number, number][] = [
  ...[8, 12, 16, 50, 54, 58].flatMap((i) => [5, 14, 23, 31].map((j): [number, number] => [i, j])),
  ...[29, 33, 37].map((i): [number, number] => [i, 5]),
]
/** pusat 27 petak kubah di OpenStreetMap (untuk uji) */
export const DOME_MAP: Pt[] = [[-145.2, -252], [-120.5, -252.5], [-95.6, -252.3], [-19.8, -251.7], [4.2, -251.7], [28.5, -251.9], [103.2, -252.1], [129, -252], [153.9, -251.6], [-145.9, -202.6], [-121.3, -203], [-96.3, -202.6], [103.3, -202.1], [128.6, -201.5], [153.8, -201],
  [-146.6, -147.7], [-121.8, -148], [-96.5, -147.8], [103.6, -145.4], [128.7, -145.3], [154, -144.6], [-146.2, -97.4], [-121.2, -97.1], [-96, -97], [103.5, -95.1], [129, -94.6], [154.5, -94.1]]
export const DOME_SPAN = 3
/** pusat tiap kubah geser */
export const SLIDING_DOMES: Pt[] = DOME_BAYS.map(([i, j]) => [MQ.x0 + (i + DOME_SPAN / 2) * NB_BAY, MQ.zNorth + (j + DOME_SPAN / 2) * NB_BAY])
