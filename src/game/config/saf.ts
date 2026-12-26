import { kaabaToWorld } from './world'

/**
 * Garis saf di lantai marmer Masjidil Haram: lingkaran mengelilingi Ka'bah, satu lembar marmer sedalam satu saf, dan pita marmer cokelat
 * tipis di antara dua saf. Jarak dan pusatnya diukur dari foto udara 2026, ukuran lembar dan pita dari foto lantai 2025 (docs/UKURAN.md).
 * Digambar oleh render/stoneStyle.ts; jamaah yang shalat di pelataran berdiri menurut ukuran yang sama (data/haramCrowd.ts).
 */
export const SAF = {
  /** pusat lingkaran saf (dunia): 1,45 m dari pusat Ka'bah ke arah Hijr Ismail */ centre: kaabaToWorld(0, -1.45),
  /** jari-jari pita terdalam dan jarak antarpita */ first: 9.47, pitch: 1.24,
  /** lebar pita cokelat, dan lebar satu lembar marmer di sepanjang saf */ strip: 0.05, slab: 0.58,
  /** satu sambungan lebar tiap `wide` lembar; jumlah lembar per lingkaran tetap selama `group` saf supaya sambungannya lurus menuju Ka'bah */ wide: 6, group: 5,
} as const

/** jarak titik berdiri dari pita di belakangnya, supaya badan saat sujud muat di satu saf */
export const SAF_STAND = 0.2
/** titik berdiri di saf terdekat dari (x, z), pada garis yang sama dari pusat saf */
export function safStand(x: number, z: number): [number, number] {
  const [cx, cz] = SAF.centre, r = Math.hypot(x - cx, z - cz) || 1
  const k = Math.max(0, Math.floor((r - SAF.first) / SAF.pitch)), s = (SAF.first + (k + 1) * SAF.pitch - SAF_STAND) / r
  return [cx + (x - cx) * s, cz + (z - cz) * s]
}
