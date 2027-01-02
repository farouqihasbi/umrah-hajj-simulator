import type { Pt } from './haram'
import { UPPER_H } from './fahd'
import { AJYAD, ajyadHeight, diAjyad } from './jembatanAjyad'

/**
 * Jalur kedua Jembatan Ajyad: bercabang ke timur di dekat puncak ramp, melayang di atas pelataran menyusuri dinding tenggara masjid, mengitari ujung Safa, lalu turun ke pelataran timur.
 * Sumber: foto udara dan satelit 2019 (docs/RISET-TANGGA.md F3, F4): letak cabangnya, belokannya, dinding tepinya yang pejal, tiangnya, dan lebarnya (±10 m).
 * PERKIRAAN: tinggi (di sini setinggi lantai atas), tempat dan kemiringan turunnya, letak tiang. Jalurnya disesuaikan dengan denah permainan, yang ujung Safa-nya bergeser dari satelit.
 * Jembatan pendek dari jalur ini ke bangunan masjid ada di config/jembatanPendek.ts.
 *  - sumbu: titik belok jalur, dari ramp ke ujung turunnya; ruas terakhir turun dari 10,5 m ke pelataran sepanjang `turun`
 *  - cabang: jarak sumbu cabang dari gerbang, di bagian mendatar ramp; pejal: bagian ruas turun dari kaki yang kolongnya tertutup
 */
export const JALUR = { lebar: 10, jalan: 9.4, dinding: 1.2, tebal: 0.7, cabang: 8.5, turun: 105, pejal: 0.4, tiang: 3.4, jarakTiang: 15 } as const
const AWAL = diAjyad(AJYAD.jalan / 2, JALUR.cabang), BELOK: Pt[] = [diAjyad(24.5, JALUR.cabang), [97.7, 132.5], [126, 114], [153, 104], [170, 85]]
/** arah ruas terakhir: ke utara di pelataran timur. Di satelit jalurnya terus ke timur laut, tetapi dunia permainan berakhir di x = 200 */
const ARAH: Pt = [0.14 / Math.hypot(0.14, 0.99), -0.99 / Math.hypot(0.14, 0.99)], T = BELOK[BELOK.length - 1]
const maju = (d: number): Pt => [T[0] + ARAH[0] * d, T[1] + ARAH[1] * d]
/** titik mulai turun dan kaki jalur */
export const JALUR_ATAS = maju(8), JALUR_KAKI = maju(8 + JALUR.turun)
export const JALUR_SUMBU: Pt[] = [AWAL, ...BELOK, JALUR_ATAS, JALUR_KAKI]
export const jalurY = (k: number) => (k === JALUR_SUMBU.length - 1 ? 0 : UPPER_H)
/** garis sejajar sumbu pada jarak `d` (positif: sisi kanan arah jalan, menjauhi masjid), dengan sudut yang disambung serong */
export function sejajar(d: number, sumbu: Pt[] = JALUR_SUMBU): Pt[] {
  const arah = sumbu.slice(1).map((q, i): Pt => { const p = sumbu[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l] })
  return sumbu.map((p, i) => {
    const a = arah[Math.max(0, i - 1)], b = arah[Math.min(arah.length - 1, i)], n: Pt = [-(a[1] + b[1]), a[0] + b[0]], l = Math.hypot(...n), k = d / (l / 2)
    return [p[0] + (n[0] / l) * k, p[1] + (n[1] / l) * k]
  })
}
/** bidang tiap ruas selebar 2 × `half`; ruas pertama diperpanjang ke dalam ramp sejauh `masuk` */
export function ruasJalur(half: number, masuk = 0): Pt[][] {
  const s = masuk ? [diAjyad(AJYAD.jalan / 2 - masuk, JALUR.cabang), ...JALUR_SUMBU.slice(1)] : JALUR_SUMBU, a = sejajar(-half, s), b = sejajar(half, s)
  return s.slice(1).map((_, i) => [a[i], a[i + 1], b[i + 1], b[i]])
}
const cache = new Map<number, Pt[][]>()
const bidang = (pad: number) => { let q = cache.get(pad); if (!q) { q = ruasJalur(JALUR.jalan / 2 - pad, 2.5); cache.set(pad, q) } return q }
const didalam = (x: number, z: number, [a, b, c, d]: Pt[]) => { let s = 0; for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) { const v = (q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]); if (Math.abs(v) < 1e-9) continue; if (s && Math.sign(v) !== s) return false; s = Math.sign(v) } return true }
/** kotak pembungkus jalur tanpa jarak tepi, supaya titik yang jauh langsung terjawab */
let batas: [number, number, number, number] | null = null
const kotakLuar = (q: Pt[][]): [number, number, number, number] => { const x = q.flat().map((p) => p[0]), z = q.flat().map((p) => p[1]); return [Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)] }
/** tinggi pijakan di atas jalur, atau null bila titiknya di luar jalur (`pad`: jarak dari dinding tepi) */
export function jalurHeight(x: number, z: number, pad = 0): number | null {
  const r = bidang(pad), [x0, x1, z0, z1] = (batas ??= kotakLuar(bidang(0))); if (x < x0 || x > x1 || z < z0 || z > z1) return null
  const k = r.findIndex((q) => didalam(x, z, q))
  if (k < 0) return null
  return k < r.length - 1 ? UPPER_H : UPPER_H * Math.min(1, Math.max(0, 1 - ((x - JALUR_ATAS[0]) * ARAH[0] + (z - JALUR_ATAS[1]) * ARAH[1]) / JALUR.turun))
}
/** tinggi pijakan di atas ramp Ajyad atau jalurnya; di mulut cabang keduanya menyambung tanpa dinding */
export const jembatanHeight = (x: number, z: number, pad = 0): number | null => ajyadHeight(x, z, pad) ?? jalurHeight(x, z, pad)
/** bagian ruas turun yang kolongnya tertutup */
export const JALUR_PEJAL: Pt[] = (() => { const n: Pt = [-ARAH[1], ARAH[0]], h = JALUR.lebar / 2, p = maju(8 + JALUR.turun * (1 - JALUR.pejal)); return [[p, -1], [JALUR_KAKI, -1], [JALUR_KAKI, 1], [p, 1]].map(([q, s]) => { const [x, z] = q as Pt; return [x + n[0] * h * (s as number), z + n[1] * h * (s as number)] as Pt }) })()
/** tiang penyangga: sepasang tiap ±15 m, beserta arah sumbunya dan tinggi permukaan di atasnya */
export function tiangJalur(): { p: Pt; ry: number; h: number }[] {
  const out: { p: Pt; ry: number; h: number }[] = [], akhir = JALUR_SUMBU.length - 2
  JALUR_SUMBU.slice(1).forEach((b, i) => {
    const a = JALUR_SUMBU[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]), panjang = i === akhir ? len * (1 - JALUR.pejal) : len, n = Math.floor(panjang / JALUR.jarakTiang), u: Pt = [(b[0] - a[0]) / len, (b[1] - a[1]) / len]
    for (let k = 0; k < n; k++) { const t = ((k + 0.5) * panjang) / n, h = i === akhir ? UPPER_H * (1 - t / len) : UPPER_H; for (const s of [-1, 1]) out.push({ p: [a[0] + u[0] * t - u[1] * s * JALUR.tiang, a[1] + u[1] * t + u[0] * s * JALUR.tiang], ry: Math.atan2(u[0], u[1]), h }) }
  })
  return out
}
/** simpul jalan: di samping dan di depan kaki, kaki, puncak ruas turun, tiap belokan, lalu mulut cabang di atas ramp */
export const jalurNav = () => ({ sisi: [maju(8 + JALUR.turun + 4)[0] + ARAH[1] * 11, maju(8 + JALUR.turun + 4)[1] - ARAH[0] * 11] as Pt, cabang: diAjyad(1.2, JALUR.cabang), luar: maju(8 + JALUR.turun + 4), kaki: maju(8 + JALUR.turun + 0.6), puncak: maju(7.7), belok: [...BELOK].reverse() })
