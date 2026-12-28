import type { Pt } from './haram'
import { MEZ_Y, UPPER_H, fromFahd } from './fahd'
import { jembatanHeight, sejajar } from './jalurAjyad'
import { pendekHeight } from './jembatanPendek'

/**
 * Ramp Syubaikah (Jembatan Syubaikah, dekat Pintu 66): dari pelataran barat naik ke lantai atas, menekuk sekali, menyusuri sisi luar bangunan eskalator utara, mengitari ujungnya, lalu masuk ke dinding ujung
 * sayap Raja Fahd. Sumber: satelit 2019 (docs/RISET-TANGGA.md F4). Letaknya diukur TERHADAP bangunan eskalator itu, karena letak mutlak di satelit bergeser ±45 m dari peta.
 * Semua titik dalam kerangka sayap (`fromFahd`): `a` makin negatif makin jauh dari dinding ujung utara, `b` ke arah Ka'bah.
 *  - panjang ±165 m, lebar 6 m (satelit 5 sampai 6 m)
 *  - PERKIRAAN: ketinggiannya; di sini dua ruas miring 1:12 dengan bordes setinggi mezanin di belokan, tinggi dinding tepi, letak tiang, dan pintunya di lantai atas
 *  - DISESUAIKAN: belokan ruas bawah 55° (di satelit ±33°), supaya kakinya tidak jatuh di hotel di sebelah barat
 *  - b: sumbu pintu, di tengah sela dua baris tiang lantai atas; luar: sumbu ruas atas; naik: panjang datar tiap ruas miring; bordes: jarak datar di kiri-kanan titik belok
 *  - pejal: bagian ruas bawah dari kaki yang kolongnya tertutup; masuk: seberapa jauh pijakannya melewati garis dinding
 */
export const SYUB = { lebar: 6, jalan: 5.4, dinding: 1.2, tebal: 0.6, b: 106.2, dindingA: -94.4, luar: -123, naik: 63, bordes: 4, belok: (55 * Math.PI) / 180, pejal: 0.6, masuk: 2.2, tiang: 2.1 } as const
const S = SYUB, sa = -Math.sin(S.belok), sb = -Math.cos(S.belok), B2 = S.b - 2 * S.bordes - S.naik
/** titik di ruas bawah sejauh `d` dari titik beloknya, `s` ke samping */
const bawah = (d: number, s = 0): Pt => fromFahd(S.luar + sa * d - sb * s, B2 + sb * d + sa * s)
/** sumbu dari pintu ke kaki, dan tinggi permukaan di tiap titiknya */
export const SYUB_SUMBU: Pt[] = [fromFahd(S.dindingA, S.b), fromFahd(S.luar, S.b), fromFahd(S.luar, S.b - S.bordes), fromFahd(S.luar, B2 + S.bordes), fromFahd(S.luar, B2), bawah(S.bordes), bawah(S.bordes + S.naik)]
export const SYUB_Y = [UPPER_H, UPPER_H, UPPER_H, MEZ_Y, MEZ_Y, MEZ_Y, 0] as const
/** kedua ruas miring, untuk config/haramStairs.ts */
export const SYUB_RUAS = [
  { id: 'syubaikah_1', h0: 0, h1: MEZ_Y, bottom: SYUB_SUMBU[6], top: SYUB_SUMBU[5] },
  { id: 'syubaikah_2', h0: MEZ_Y, h1: UPPER_H, bottom: SYUB_SUMBU[3], top: SYUB_SUMBU[2] },
] as const
/** bagian mendatar: nomor ruas sumbunya */
export const SYUB_DATAR = [0, 1, 3, 4] as const

const didalam = (x: number, z: number, q: Pt[]) => { let s = 0; for (let i = 0; i < 4; i++) { const p = q[i], r = q[(i + 1) % 4], v = (r[0] - p[0]) * (z - p[1]) - (r[1] - p[1]) * (x - p[0]); if (Math.abs(v) < 1e-9) continue; if (s && Math.sign(v) !== s) return false; s = Math.sign(v) } return true }
const PIJAK: Pt[] = [fromFahd(S.dindingA + S.masuk, S.b), ...SYUB_SUMBU.slice(1)], cache = new Map<number, Pt[][]>()
const bidang = (pad: number) => { let q = cache.get(pad); if (!q) { const h = S.jalan / 2 - pad, a = sejajar(-h, PIJAK), b = sejajar(h, PIJAK); q = PIJAK.slice(1).map((_, i) => [a[i], a[i + 1], b[i + 1], b[i]]); cache.set(pad, q) } return q }
/** tinggi pijakan di atas ramp, atau null bila titiknya di luar ramp (`pad`: jarak dari dinding tepi) */
export function syubaikahHeight(x: number, z: number, pad = 0): number | null {
  const i = bidang(pad).findIndex((q) => didalam(x, z, q))
  if (i < 0) return null
  const [p, r] = [SYUB_SUMBU[i], SYUB_SUMBU[i + 1]], L = (r[0] - p[0]) ** 2 + (r[1] - p[1]) ** 2, t = Math.min(1, Math.max(0, ((x - p[0]) * (r[0] - p[0]) + (z - p[1]) * (r[1] - p[1])) / L))
  return SYUB_Y[i] + (SYUB_Y[i + 1] - SYUB_Y[i]) * t
}
/** tinggi pijakan di atas semua jembatan luar: Ajyad, jalur timurnya, jembatan pendeknya ke masjid, dan Syubaikah */
export const layangHeight = (x: number, z: number, pad = 0): number | null => jembatanHeight(x, z, pad) ?? pendekHeight(x, z, pad) ?? syubaikahHeight(x, z, pad)
/** bagian ruas bawah yang kolongnya tertutup, dari ujung tingginya ke kaki */
export const SYUB_PEJAL: Pt[] = (() => { const h = S.lebar / 2, d0 = S.bordes + S.naik * (1 - S.pejal), d1 = S.bordes + S.naik; return [bawah(d0, -h), bawah(d1, -h), bawah(d1, h), bawah(d0, h)] })()
/** tiang penyangga berpasangan: letak, arah, dan tinggi permukaan di atasnya. Tidak ada tiang di jalan pejalan kaki dari Pintu 64 dan 65, dan di titik kereta listrik */
export function tiangSyub(): { p: Pt; ry: number; h: number }[] {
  const out: { p: Pt; ry: number; h: number }[] = [], arah = (p: Pt, q: Pt) => Math.atan2(q[0] - p[0], q[1] - p[1]), h = (p: Pt) => syubaikahHeight(...p)!
  // dirapatkan, supaya jalan dari sudut bangunan eskalator ke Pintu 65 tetap lapang
  for (const s of [-1, 1]) out.push({ p: fromFahd(-111, S.b + s * 0.9), ry: arah(SYUB_SUMBU[0], SYUB_SUMBU[1]), h: UPPER_H })
  for (const b of [S.b - 1.6, 90, 77, 62, 48, 35]) for (const s of [-1, 1]) { const m = fromFahd(S.luar, b); out.push({ p: fromFahd(S.luar + s * S.tiang, b), ry: arah(SYUB_SUMBU[2], SYUB_SUMBU[3]), h: h(m) }) }
  for (const d of [7, 19]) for (const s of [-1, 1]) out.push({ p: bawah(d, s * S.tiang), ry: arah(SYUB_SUMBU[5], SYUB_SUMBU[6]), h: h(bawah(d)) })
  return out
}
/** simpul jalan: ke pelataran barat lewat kolong ramp dan sisi utaranya, di depan kaki, kaki, bordes belok, puncak, di dalam pintu, dan lajur ke poros lantai atas */
export const syubNav = () => ({
  kolong: fromFahd(-131.5, 84), utara: bawah(S.bordes + 14, -9), sisi: bawah(S.bordes + S.naik + 4.5, -7), luar: bawah(S.bordes + S.naik + 4.5), kaki: bawah(S.bordes + S.naik + 0.6),
  belok: fromFahd(S.luar, B2), puncak: fromFahd(S.luar, S.b - S.bordes + 0.3), sudut: fromFahd(S.luar, S.b), pintu: fromFahd(S.dindingA + 3.4, S.b), lajur: fromFahd(-40, S.b),
})
