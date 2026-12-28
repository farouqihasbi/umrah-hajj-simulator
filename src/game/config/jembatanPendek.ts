import type { Pt } from './haram'
import { UPPER_H } from './fahd'
import { JALUR, JALUR_SUMBU, sejajar } from './jalurAjyad'

/**
 * Jembatan pendek dari jalur timur Jembatan Ajyad (config/jalurAjyad.ts) ke lantai atas masjid, tepat di timur laut Gerbang Ajyad (Pintu 5).
 * Sumber: foto udara 2019 (docs/RISET-TANGGA.md F3): letaknya di samping menara gerbang itu, mendatar, tanpa tiang, dan mulutnya melebar serong di sisi gerbang.
 * PERKIRAAN: lebarnya (di foto kira-kira setengah lebar jalur), ukuran serongnya, dan bentuk serta nama pintunya; di foto dinding masjid di ujungnya masih dibangun.
 *  - at: titik pintu di garis dinding luar; serong: pelebaran mulut di sisi gerbang (x lokal negatif) dan di sisi seberangnya
 *  - masuk: seberapa jauh pijakannya melewati garis dinding
 */
export const PENDEK = { at: [80.93, 122.54] as Pt, lebar: 5.2, jalan: 4.6, serong: { [-1]: 1.8, [1]: 0.8 } as Record<number, number>, masuk: 2.2 } as const
/** arah tegak lurus dinding ke luar (ruas dinding luar dari (45,8; 142,7) ke (89,2; 117,8)); x lokal positif ke timur laut, menjauhi Gerbang Ajyad */
const N: Pt = [0.49764, 0.86738], U: Pt = [0.86738, -0.49764]
export const PENDEK_RY = Math.atan2(N[0], N[1])
/** titik lokal (x sepanjang dinding, z menjauhi masjid) ke dunia, dan sebaliknya */
export const diPendek = (x: number, z: number): Pt => [PENDEK.at[0] + U[0] * x + N[0] * z, PENDEK.at[1] + U[1] * x + N[1] * z]
const dariPendek = (x: number, z: number): Pt => { const a = x - PENDEK.at[0], b = z - PENDEK.at[1]; return [a * U[0] + b * U[1], a * N[0] + b * N[1]] }
/** ruas jalur tempat mulutnya, dan jarak z garis sejajar sumbu jalur (`d` negatif = sisi masjid) pada x lokal */
export const RUAS_MULUT = 1
export function zJalur(x: number, d: number): number {
  const s = sejajar(d), [ax, az] = dariPendek(...s[RUAS_MULUT]), [bx, bz] = dariPendek(...s[RUAS_MULUT + 1])
  return az + ((bz - az) * (x - ax)) / (bx - ax)
}
/** sisi `s` jembatan, dari dinding ke tepi jalur, sebagai garis sejauh `luar` dari tepi pijakannya; ruas terakhirnya serong 45° */
export function tepiPendek(s: 1 | -1, luar = 0, d = -JALUR.jalan / 2): Pt[] {
  const h = PENDEK.jalan / 2 + luar, f = PENDEK.serong[s], x = s * (h + f), z = zJalur(x, d)
  return [[s * h, 0], [s * h, z - f], [x, z]].map(([a, b]) => diPendek(a, b))
}
/** lantai jembatan: segi enam cembung dari dinding sampai tepi jalur */
export const PENDEK_LANTAI: Pt[] = [...tepiPendek(-1), ...tepiPendek(1).reverse()]
/** kedua ujung mulut di tepi jalur: dinding tepi jalur berhenti di sini */
export const mulutPendek = (): [Pt, Pt] => { const d = -(JALUR.lebar + JALUR.jalan) / 4, w = (JALUR.lebar - JALUR.jalan) / 4; return ([-1, 1] as const).map((s) => { const x = s * (PENDEK.jalan / 2 + w + PENDEK.serong[s]); return diPendek(x, zJalur(x, d)) }) as [Pt, Pt] }
/** titik sumbu jalur di garis sejajar sejauh `x` lokal: untuk memotong dinding tepinya tepat di mulut */
export const sumbuDi = (p: Pt): Pt => { const a = JALUR_SUMBU[RUAS_MULUT], b = JALUR_SUMBU[RUAS_MULUT + 1], L = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] }
/** tinggi pijakan di atas jembatan, atau null bila titiknya di luar (`pad`: jarak dari dinding tepi). Diperpanjang 2 m ke dalam jalur, supaya di mulutnya tidak ada dinding semu */
export function pendekHeight(x: number, z: number, pad = 0): number | null {
  const [a, b] = dariPendek(x, z)
  if (b < -PENDEK.masuk || Math.abs(a) > PENDEK.jalan) return null
  const s = a < 0 ? -1 : 1, tepi = zJalur(a, -JALUR.jalan / 2), h = PENDEK.jalan / 2 - pad
  return b <= tepi + 2 && Math.abs(a) <= h + Math.max(0, Math.min(PENDEK.serong[s], PENDEK.serong[s] - (tepi - b))) ? UPPER_H : null
}
/** simpul jalan: di sumbu jalur di depan mulutnya, di dalam pintunya, dan di ruang salat di sela tiang lantai atas */
export const pendekNav = () => ({ mulut: diPendek(0, zJalur(0, 0)), pintu: diPendek(0, -3.4), dalam: diPendek(0, -17) })
