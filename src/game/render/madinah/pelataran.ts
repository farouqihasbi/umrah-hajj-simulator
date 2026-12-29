import { MQ, PLAZA, STRIP, NB_BAY, type Pt } from '../../config/madinah'
import { UMBRELLA_PITCH, umbrellaOrigin } from './nabawiModules'

/**
 * Lantai pelataran Masjid Nabawi: granit abu-abu kebiruan berpetak dengan motif merah dan hitam, dan marmer putih di sekeliling bangunan.
 * Bentuk dan warnanya dari gambar kiriman pemilik proyek (docs/ARSITEKTUR-NABAWI.md, langkah 6); lebar marmer dan ukuran petak PERKIRAAN.
 */
export const MARBLE_EDGE = 16
const W = 27 * NB_BAY
/** tepi marmer putih, searah jarum jam dari barat laut: 16 m di luar dinding perluasan, lebih lebar di dua halaman di kanan-kiri bangunan Utsmani; di tenggara mengikuti pagar yang menyerong dekat dinding */
export const MARBLE_RING: Pt[] = [
  [MQ.x0 - MARBLE_EDGE, MQ.zNorth - MARBLE_EDGE], [MQ.x1 + MARBLE_EDGE, MQ.zNorth - MARBLE_EDGE], [MQ.x1 + MARBLE_EDGE, -95], [213.6, -70.9], [210.9, -66.9], [195, -66.9], [195, MQ.zWing + MARBLE_EDGE], [W, MQ.zWing + MARBLE_EDGE],
  [W, MQ.zQibla + MARBLE_EDGE], [-W, MQ.zQibla + MARBLE_EDGE], [-W, MQ.zWing + MARBLE_EDGE], [MQ.x0 - MARBLE_EDGE, MQ.zWing + MARBLE_EDGE],
]
/** tepi seluruh lantai: halaman di dalam pagar dan jalur di selatannya */
export const FLOOR_RING: Pt[] = [[PLAZA.x0, PLAZA.z0], [PLAZA.x1, PLAZA.z0], [PLAZA.x1, STRIP.z1], [PLAZA.x0, STRIP.z1]]
/** satu ubin gambar = 3 × 3 petak payung, sudut petaknya tepat di tiang payung */
export const FLOOR_TILE = 3 * UMBRELLA_PITCH
/** motif petak lantai menurut barisnya: K = ketupat merah berbujur sangkar hitam, S = silang merah, P = bingkai polos, H = segi enam. Urutannya dari gambar kiriman pemilik proyek */
export const FLOOR_MOTIFS = ['KKS', 'PPP', 'KHK'] as const
export const floorUv = (x: number, z: number): Pt => [(x - umbrellaOrigin[0]) / FLOOR_TILE, -(z - umbrellaOrigin[1]) / FLOOR_TILE]

/**
 * Payung melipat: titik kanopi terbuka (x, y, z) dipindah ke tempatnya saat bukaannya `e` (1 = terbuka, 0 = terlipat). Lengannya terangkat ke atas dan merapat ke
 * tiang, seperti payung aslinya; tiang dan lampu di bawah 10,2 m tidak bergerak. Lintasannya PERKIRAAN.
 */
export function foldUmbrella(x: number, y: number, z: number, e: number): [number, number, number] {
  const r = Math.hypot(x, z), top = 1 - e
  if (y < 10.2 || (r < 0.75 && y < 14.05)) return [x, y, z]
  // mustaka dan pucuk kerucut naik di sepanjang tiangnya
  if (r < 0.75) return [x, y + 5.15 * top, z]
  const f = Math.min(1.35, Math.max(Math.abs(x), Math.abs(z)) / 13), lipit = 1 + 0.12 * Math.cos(8 * Math.atan2(z, x)), R = (0.5 + 0.45 * Math.min(1, f)) * lipit, Y = 10.45 + 8.9 * Math.min(1, f)
  // jari-jarinya mengecil mengikuti cosinus sudut angkat, jadi ujungnya naik dulu sebelum merapat
  const a = (top * Math.PI) / 2, c = Math.cos(a), k = (R + (r - R) * c) / r
  return [x * k, y + (Y - y) * Math.sin(a), z * k]
}
