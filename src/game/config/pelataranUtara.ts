import type { Pt } from './haram'
import { JEMBATAN, POROS, UNDAK, type PadatUtara } from './kompleksUtara'
import { kaRy, kutub, terhadap } from './perluasanDasar'
import { WORLD } from './world'

/**
 * Isi pelataran di antara Perluasan Raja Abdullah dan teras berundak (config/kompleksUtara.ts): bangunan toilet, tiang lampu, dan batas jalan pemain.
 *  - TOILET DARI PETA (OpenStreetMap lewat Overture 2026-12-16): sebelas bangunan setinggi 2,5 m; letak, tapak, dan pria atau wanita dari namanya. Ruangnya di bawah tanah.
 *    Arah pintu masuk dan bentuknya PERKIRAAN; bagian dalamnya belum dibuat.
 *  - LAMPU: di satelit 2019 (F4) terlihat tiang lampu tiap ±30–40 m; letaknya di sini DIRATAKAN ke tiga baris. Tinggi PERKIRAAN.
 */
export interface Toilet { a: number; r: number; /** setengah lebar dan setengah panjang ke arah jari-jari */ hw: number; hd: number; wanita: boolean; /** pintu di ujung yang menghadap Ka'bah (-1) atau yang menjauh (1) */ pintu: 1 | -1 }
const t = (a: number, r0: number, r1: number, hw: number, wanita: boolean): Toilet => ({ a, r: (r0 + r1) / 2, hw, hd: (r1 - r0) / 2, wanita, pintu: r0 < 430 ? 1 : -1 })
export const TOILET_UTARA: Toilet[] = [
  t(17.95, 401, 422, 6.7, false), t(12.1, 402, 423, 5.6, true), t(-12.15, 400, 421, 6.7, false), t(-18.05, 400, 422, 6.7, false), t(-32.15, 400, 421, 6.7, true),
  t(-2.8, 443, 464, 6.8, false), t(2.7, 443, 464, 6.8, true), t(22.25, 443, 465, 6.6, false), t(27.65, 444, 465, 6.6, false), t(-22.6, 444, 462, 5.4, false), t(-28.15, 441, 460, 5.8, true),
]
export const TOILET_H = 2.5
export const LAMPU_UTARA = { h: 14, baris: [{ r: 438, a: [-25, -20, -6, 6, 20, 25] }, { r: 474, a: [-30, -25, -19.5, -9, -4.4, 4.4, 9, 19.5, 25, 30] }, { r: 408, a: [-26, -6.5, 6.5, 24, 30] }] } as const
export const lampuUtara = (): Pt[] => LAMPU_UTARA.baris.flatMap((b) => b.a.map((a) => kutub(b.r, a)))
const kotak = (a: number, r: number, s: number, hw: number, hd: number, h: number): PadatUtara => { const [x, z] = kutub(r, a, s); return { x, z, ry: kaRy(a), hw, hd, h } }
export const padatPelataran = (): PadatUtara[] => [...TOILET_UTARA.map((q) => kotak(q.a, q.r, 0, q.hw, q.hd, 6)), ...lampuUtara().map(([x, z]): PadatUtara => ({ x, z, ry: 0, hw: 0.45, hd: 0.45, h: 8 }))]
/** titik di depan pintu sebuah bangunan toilet, `d` meter dari mukanya */
export const depanToilet = (q: Toilet, d: number): Pt => kutub(q.r + q.pintu * (q.hd + d), q.a)

/** lajur jalan melintang: di antara dua baris bangunan toilet dan di tengah petak pilar jembatan */
export const LAJUR_R = JEMBATAN.r0 + JEMBATAN.pilar + 3.5 * ((JEMBATAN.r1 - JEMBATAN.r0 - 2 * JEMBATAN.pilar) / JEMBATAN.n) + 0.4
export const LAJUR_A = [0, 9, 13, 17.2, 24.5, 30] as const
export const TERAS_R = 480

// ---------- batas jalan pemain ----------
/**
 * Kotak dunia (`WORLD`) memotong pelataran ini di utara dan barat, jadi dindingnya dibuka di kedua tempat itu dan lantainya disambung sampai kaki teras. Di luar dua jembatan
 * tepi dipasang batas baru. Semua batas ini tak terlihat, sama seperti batas dunia yang lain.
 */
const TEPI = JEMBATAN.half + 1.5
/** potongan garis tepi (sisi luar jembatan tepi, dari dekat gedung sampai teras) */
export const batasTepi = (): [Pt, Pt][] => [[-1, POROS[0]], [1, POROS[3]]].map(([s, a]) => [kutub(JEMBATAN.r0 + 24, a, s * TEPI), kutub(UNDAK.r0 + 2, a, s * TEPI)])
/** letak garis tepi memotong z = minZ dan x = minX */
const potong = (i: 0 | 1, sumbu: 0 | 1, nilai: number) => { const [p, q] = batasTepi()[i], k = (nilai - p[sumbu]) / (q[sumbu] - p[sumbu]); return p[1 - sumbu] + (q[1 - sumbu] - p[1 - sumbu]) * k }
export interface Tembok { x: number; z: number; hx: number; hz: number }
/** letak ujung bukaan di dinding utara (x) dan barat (z); ujung satunya jatuh di dalam bangunan teras */
export const BUKA = { utara: [-300, potong(0, 1, WORLD.minZ)], barat: [-340, potong(1, 0, WORLD.minX)] } as const
export const tembokDunia = (): Tembok[] => {
  const W = WORLD, H = (a: number, b: number, z: number): Tembok => ({ x: (a + b) / 2, z, hx: (b - a) / 2, hz: 1 }), V = (a: number, b: number, x: number): Tembok => ({ x, z: (a + b) / 2, hx: 1, hz: (b - a) / 2 })
  return [H(W.minX, BUKA.utara[0], W.minZ - 1), H(BUKA.utara[1], W.maxX, W.minZ - 1), H(W.minX, W.maxX, W.maxZ + 1), V(W.minZ, BUKA.barat[0], W.minX - 1), V(BUKA.barat[1], W.maxZ, W.minX - 1), V(W.minZ, W.maxZ, W.maxX + 1)]
}
/** sambungan lantai di luar kotak dunia: [x0, x1, z0, z1] */
export const LANTAI_SAMBUNG = [[-420, 60, -520, WORLD.minZ], [-490, WORLD.minX, WORLD.minZ, -110]] as const
/** bagian poligon di luar kotak dunia: di utara garis minZ, dan di barat garis minX (selatan minZ) */
export function diLuarDunia(P: Pt[]): Pt[][] {
  const iris = (Q: Pt[], f: (p: Pt) => number) => Q.flatMap((p, i): Pt[] => { const q = Q[(i + 1) % Q.length], a = f(p), b = f(q), out: Pt[] = a >= 0 ? [p] : []; if (a * b < 0) { const k = a / (a - b); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]) } return out })
  return [iris(P, (p) => WORLD.minZ - p[1]), iris(iris(P, (p) => p[1] - WORLD.minZ), (p) => WORLD.minX - p[0])].filter((q) => q.length > 2)
}
/** pemain di pelataran utara: di luar gedung perluasan, sampai kaki teras */
export const diPelataranUtara = (x: number, z: number) => { const r = Math.hypot(x, z); return r > 384 && r < UNDAK.r0 + 6 && terhadap(0, x, z).r > 300 }
