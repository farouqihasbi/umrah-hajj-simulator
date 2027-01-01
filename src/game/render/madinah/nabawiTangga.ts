import { BIG_GATES, GATE, MQ, gateFace, qubaFloor, type Pt, type Rect } from '../../config/madinah'
import { OTTOMAN_DOOR, gateSpots } from './nabawiModules'

/**
 * Lantai Masjid Nabawi tiga anak tangga di atas pelataran, dengan tangga granit di depan tiap gerbang (bentuk dari gambar kiriman
 * pemilik proyek; tinggi anak tangga, lebar pijakan dan letak jalur landai PERKIRAAN). Tanah tempat badan pemain berpijak tetap datar:
 * orang digambar setinggi lantainya (`lantaiKota`), seperti di Masjid Quba, jadi rute misi dan tabrakan tidak berubah.
 */
export const ANAK_TANGGA = { banyak: 3, tinggi: 0.15, pijak: 0.38 } as const
export const LANTAI_NB = ANAK_TANGGA.banyak * ANAK_TANGGA.tinggi
/** isi bangunan dinaikkan setinggi lantainya dan dimampatkan sedikit ke atas, supaya plafon, lis gerbang dan kubahnya tetap bertemu atap yang tidak bergeser */
export const MAMPAT = (MQ.ceil - LANTAI_NB) / MQ.ceil
/** lebar mendatar anak tangga di luar bordes */
const LARI = (ANAK_TANGGA.banyak - 1) * ANAK_TANGGA.pijak

/** jalur landai di sisi kanan bordes (dilihat dari luar), sejajar dinding; `dari` = ujung atasnya, `ke` = ujung bawahnya */
export interface Landai { dari: Pt; ke: Pt; lebar: number }
export interface Bordes { id: string; r: Rect; /** arah luar: sumbu dan tandanya */ alongX: boolean; out: 1 | -1; landai?: Landai }
/** landai 1 banding 12 */
export const LANDAI = { panjang: LANTAI_NB * 12, lebar: 1.8 } as const

const petak = (x: number, z: number, alongX: boolean, out: 1 | -1, u: number, d: number): Rect => (alongX
  ? { x0: x - u, x1: x + u, z0: Math.min(z, z + out * d), z1: Math.max(z, z + out * d) }
  : { x0: Math.min(x, x + out * d), x1: Math.max(x, x + out * d), z0: z - u, z1: z + u })
/** bordes di depan gerbang besar (selebar muka gerbang dan kedua menara pintunya) dan di depan tiap pintu tunggal di dinding luar */
export const BORDES: Bordes[] = [
  ...BIG_GATES.map((g): Bordes => {
    const u = gateFace(g.kind) + GATE.tower + 0.7, d = GATE.towerOut + 1.2, tengah = d - 0.3 - LANDAI.lebar / 2
    const di = (a: number): Pt => (g.alongX ? [g.x + a, g.z + g.out * tengah] : [g.x + g.out * tengah, g.z + a])
    return { id: g.name, r: petak(g.x, g.z, g.alongX, g.out, u, d), alongX: g.alongX, out: g.out, landai: { dari: di(u), ke: di(u + LANDAI.panjang), lebar: LANDAI.lebar } }
  }),
  ...gateSpots().filter((g) => Math.abs(g.x - MQ.x0) < 0.1 || Math.abs(g.x - MQ.x1) < 0.1 || Math.abs(g.z - MQ.zNorth) < 0.1 || Math.abs(g.z - MQ.zWing) < 0.1 || (g.z > MQ.zWing + 1)).map((g): Bordes => {
    const utsmani = g.z > MQ.zWing + 1, out: 1 | -1 = g.alongX ? (Math.abs(g.z - MQ.zNorth) < 0.1 ? -1 : 1) : g.x < (MQ.x0 + MQ.x1) / 2 ? -1 : 1
    return { id: `${g.x},${g.z}`, r: petak(g.x, g.z, g.alongX, out, utsmani ? OTTOMAN_DOOR + 1.2 : 5.4, utsmani ? 2.7 : 3), alongX: g.alongX, out }
  }),
]
const didalam = (x: number, z: number) => (x > MQ.x0 && x < MQ.x1 && z > MQ.zNorth && z < MQ.zWing) || (x > MQ.oldX0 && x < MQ.oldX1 && z >= MQ.zWing && z < MQ.zQibla)
/** jarak mendatar ke tepi bordes; 0 di atasnya */
const keBordes = (b: Bordes, x: number, z: number) => Math.max(b.r.x0 - x, x - b.r.x1, b.r.z0 - z, z - b.r.z1, 0)
/** tinggi jalur landai di titik itu, atau 0 di luarnya */
function diLandai({ dari, ke, lebar }: Landai, x: number, z: number) {
  const dx = ke[0] - dari[0], dz = ke[1] - dari[1], L = Math.hypot(dx, dz), t = ((x - dari[0]) * dx + (z - dari[1]) * dz) / L, s = Math.abs((x - dari[0]) * dz - (z - dari[1]) * dx) / L
  return s > lebar / 2 || t < 0 || t > L ? 0 : LANTAI_NB * (1 - t / L)
}
/** tinggi lantai masjid, bordes, anak tangga atau jalur landai di titik ini (m); 0 di pelataran */
export function lantaiNabawi(x: number, z: number): number {
  if (x < MQ.x0 - 20 || x > MQ.x1 + 20 || z < MQ.zNorth - 20 || z > MQ.zQibla + 20) return 0
  if (didalam(x, z)) return LANTAI_NB
  let h = 0
  for (const b of BORDES) {
    const d = keBordes(b, x, z)
    if (d < LARI) h = Math.max(h, LANTAI_NB - Math.ceil(d / ANAK_TANGGA.pijak) * ANAK_TANGGA.tinggi)
    if (b.landai && d < LANDAI.panjang + 1) h = Math.max(h, diLandai(b.landai, x, z))
  }
  return h
}
/** tinggi lantai yang digambar di kawasan kota Madinah: Masjid Nabawi di utara, Masjid Quba di selatan */
export const lantaiKota = (x: number, z: number) => (z > 1600 ? qubaFloor(x, z) : lantaiNabawi(x, z))

/** balok bertumpuk untuk digambar: [x, z, lebar, dalam, puncak]; yang terbawah paling lebar */
export const balokTangga = (): [number, number, number, number, number][] => BORDES.flatMap(({ r }) => Array.from({ length: ANAK_TANGGA.banyak }, (_, k): [number, number, number, number, number] => {
  const m = (ANAK_TANGGA.banyak - 1 - k) * ANAK_TANGGA.pijak
  return [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, r.x1 - r.x0 + 2 * m, r.z1 - r.z0 + 2 * m, (k + 1) * ANAK_TANGGA.tinggi]
}))
