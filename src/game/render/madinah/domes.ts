import { MQ, NB_BAY, type Pt } from '../../config/madinah'

/**
 * Petak kubah geser di atap perluasan Raja Fahd: 27 halaman 18 × 18 m (tiga petak kisi 6 m), ditulis sebagai petak awal
 * [lajur, baris] dihitung dari sudut barat laut bangunan. Jumlah dan ukuran dari sumber (docs/ARSITEKTUR-NABAWI.md).
 * LETAKNYA PERKIRAAN: tiga lajur kali empat baris di tiap sayap dengan jarak antarpusat 54 m, simetris terhadap sumbu
 * Gerbang Raja Fahd, ditambah tiga di antara gerbang itu dan bangunan lama. Dibetulkan bila ada foto udara atau denah.
 */
export const DOME_BAYS: [number, number][] = [
  ...[3, 12, 21, 45, 54, 63].flatMap((i) => [3, 12, 21, 30].map((j): [number, number] => [i, j])),
  ...[27, 33, 39].map((i): [number, number] => [i, 12]),
]
export const DOME_SPAN = 3
/** pusat tiap kubah geser */
export const SLIDING_DOMES: Pt[] = DOME_BAYS.map(([i, j]) => [MQ.x0 + (i + DOME_SPAN / 2) * NB_BAY, MQ.zNorth + (j + DOME_SPAN / 2) * NB_BAY])
