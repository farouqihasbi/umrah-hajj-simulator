import type { Pt } from './haram'
import { UPPER_H } from './fahd'

/**
 * Jembatan Ajyad: ramp di sebelah timur Gerbang Raja Abdulaziz, dari pelataran selatan ke Bab Ajyad (Pintu 3) di lantai atas. Sumber: docs/RISET-TANGGA.md.
 *  - panjang 88 m dan lebar 12 m, dari pelataran ke lantai satu (makkahnews.sa/441831, okaz.com.sa/article/1000259, 2015)
 *  - Pintu 3 di (22; 158) di lantai satu (OpenStreetMap, `level=1`)
 *  - arah, dinding tepi pejal, ujung bawah yang tertutup dan ruang terbuka di bawah ujung atasnya dari foto udara (Saudipics.com, 2019) dan satelit (KARI, 2019)
 * PERKIRAAN: arah persisnya (di sini tegak lurus dinding di Pintu 3; galat letak dari satelit ±15 m), tinggi dinding tepi, tebal lantai, letak tiang, dan ukuran pintunya. Tinggi lantai atas mengikuti
 * permainan, jadi kemiringannya 1:7. Jalur kedua yang bercabang ke timur ada di config/jalurAjyad.ts.
 *  - at, ry: letak gerbang dan arah hadapnya, sama dengan `gateFrame` (haramGates.test.ts memeriksanya)
 *  - datar: bagian mendatar di ujung atas, tempat jalur kedua bercabang (PERKIRAAN); masuk: seberapa jauh lantainya masuk ke garis dinding; jalan: lebar yang dipijak
 *  - pejal: bagian panjang ramp dari kaki yang kolongnya tertutup dinding; tiang: jarak dari gerbang tiap baris tiang
 */
export const AJYAD = { at: [21, 159] as Pt, ry: Math.atan2(3.5, 38.3), panjang: 88, lebar: 12, datar: 14, masuk: 2.4, jalan: 11.4, dinding: 1.2, tebal: 0.7, pejal: 0.4, tiang: [16, 30, 44], half: 7 } as const
/** titik lokal jembatan (x sepanjang dinding, z menjauhi masjid) menjadi titik dunia */
export const diAjyad = (x: number, z: number): Pt => [AJYAD.at[0] + x * Math.cos(AJYAD.ry) + z * Math.sin(AJYAD.ry), AJYAD.at[1] - x * Math.sin(AJYAD.ry) + z * Math.cos(AJYAD.ry)]
export const dariAjyad = (x: number, z: number): Pt => { const dx = x - AJYAD.at[0], dz = z - AJYAD.at[1]; return [dx * Math.cos(AJYAD.ry) - dz * Math.sin(AJYAD.ry), dx * Math.sin(AJYAD.ry) + dz * Math.cos(AJYAD.ry)] }
/** tinggi permukaan jembatan pada jarak `z` dari gerbang */
export const tinggiAjyad = (z: number) => UPPER_H * Math.min(1, (AJYAD.panjang - z) / (AJYAD.panjang - AJYAD.datar))
/** jarak dari gerbang tempat kolongnya mulai terbuka */
export const AJYAD_BUKA = AJYAD.panjang - (AJYAD.panjang - AJYAD.datar) * AJYAD.pejal
const persegi = (h: number, z0: number, z1: number): Pt[] => [diAjyad(-h, z0), diAjyad(h, z0), diAjyad(h, z1), diAjyad(-h, z1)]
/** lantai mendatar di ujung atas, dan bagian yang kolongnya tertutup */
export const AJYAD_DATAR = persegi(AJYAD.jalan / 2, -AJYAD.masuk, AJYAD.datar), AJYAD_PEJAL = persegi(AJYAD.lebar / 2, AJYAD_BUKA, AJYAD.panjang)
/** letak tiang penyangga */
export const tiangAjyad = (): Pt[] => AJYAD.tiang.flatMap((z) => [-1, 1].map((s) => diAjyad(s * 4.2, z)))
/** tinggi pijakan di atas jembatan, atau null bila titiknya di luar jembatan (`pad`: jarak dari dinding tepi) */
export function ajyadHeight(x: number, z: number, pad = 0): number | null {
  const [lx, lz] = dariAjyad(x, z)
  return Math.abs(lx) > AJYAD.jalan / 2 - pad || lz < -AJYAD.masuk || lz > AJYAD.panjang ? null : tinggiAjyad(lz)
}
/** simpul jalan: di samping kaki, pelataran di depan kaki, kaki, puncak, dan di dalam pintu */
export const ajyadNav = () => ({ sisi: diAjyad(-11, AJYAD.panjang + 4), luar: diAjyad(0, AJYAD.panjang + 4), kaki: diAjyad(0, AJYAD.panjang + 0.6), puncak: diAjyad(0, AJYAD.datar - 0.3), dalam: diAjyad(0, -7) })
