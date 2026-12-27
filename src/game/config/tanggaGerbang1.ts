import type { Pt } from './haram'

/**
 * Tangga luar di kiri Gerbang Raja Abdulaziz (Gerbang 1, dilihat dari pelataran), di sudut antara gerbang dan dinding sayap Raja Fahd. Sumber: docs/RISET-TANGGA.md, foto F5 dan F6
 * (papan "King Abdul Aziz Gate No. (1)" terbaca di F5).
 *  - Dari foto: tiga ruas berbelok (A sejajar dinding ke kiri, B ke arah dinding, C sejajar dinding ke kiri), tembok batu berpanel, badan marmer abu-abu, pintu di kiri atas, bukaan gelap di bawah bordes.
 *  - PERKIRAAN: tinggi bordes atas (sekitar 3 m, dibandingkan dengan lengkung gerbang), tinggi kedua bordes belok, lebar, kemiringan (30°) dan letak persisnya di ruas dinding itu.
 *  - Nomor pintunya dan ruang di baliknya belum diketahui, jadi pintunya tertutup di simulasi ini.
 * Kerangka: `s` sepanjang dinding dari sudut sayap ke arah gerbang, `d` menjauhi dinding. `h` atas sedikit di bawah 3 m, supaya tetap dihitung lantai dasar (config/masaaUpper.ts `navFloor`).
 */
export const G1 = { sudut: [-63.4, 152.3] as Pt, ujung: [-17, 164.7] as Pt, d0: 0.7, lebar: 2, miring: Math.tan(Math.PI / 6), h1: 0.9, h2: 1.5, h3: 2.9, s0: 3.2, bordes: 3, belok: 2.2, lebih: 1.2 } as const
const L = Math.hypot(G1.ujung[0] - G1.sudut[0], G1.ujung[1] - G1.sudut[1]), U: Pt = [(G1.ujung[0] - G1.sudut[0]) / L, (G1.ujung[1] - G1.sudut[1]) / L]
export const diG1 = (s: number, d: number): Pt => [G1.sudut[0] + U[0] * s - U[1] * d, G1.sudut[1] + U[1] * s + U[0] * d]
/** batas-batas turunannya: bordes atas s0..s1, ruas C s1..s2, belokan s2..s3, ruas A s3..s4; tepi luar lajur dalam d1, tepi dalam dan luar lajur luar d2..d3 */
export const g1 = (() => {
  const t = G1.lebar + 0.2, s1 = G1.s0 + G1.bordes, s2 = s1 + (G1.h3 - G1.h2) / G1.miring, s3 = s2 + G1.belok, s4 = s3 + G1.h1 / G1.miring, d1 = G1.d0 + t, d2 = d1 + (G1.h2 - G1.h1) / G1.miring
  return { s1, s2, s3, s4, d1, d2, d3: d2 + t }
})()
export interface RuasG1 { id: 'g1_a' | 'g1_b' | 'g1_c'; bottom: Pt; top: Pt; h0: number; h1: number }
export const RUAS_G1: RuasG1[] = (() => {
  const { s1, s2, s3, s4, d1, d2, d3 } = g1, a = (d2 + d3) / 2, b = (s2 + s3) / 2, c = (G1.d0 + d1) / 2
  return [
    { id: 'g1_a', bottom: diG1(s4, a), top: diG1(s3, a), h0: 0, h1: G1.h1 },
    { id: 'g1_b', bottom: diG1(b, d2), top: diG1(b, d1), h0: G1.h1, h1: G1.h2 },
    { id: 'g1_c', bottom: diG1(s2, c), top: diG1(s1, c), h0: G1.h2, h1: G1.h3 },
  ]
})()
/** bordes pejal: poligonnya, tingginya, dan tembok di sisi yang terbuka */
export const BORDES_G1: { poly: Pt[]; h: number; rails: [Pt, Pt][] }[] = (() => {
  const { s1, s2, s3, d1, d2, d3 } = g1, kiri = s2 - G1.lebih, p = (a: number, b: number, c: number, d: number): Pt[] => [diG1(a, c), diG1(b, c), diG1(b, d), diG1(a, d)]
  return [
    { poly: p(kiri, s3, d2, d3), h: G1.h1, rails: [[diG1(kiri, d3), diG1(s3, d3)], [diG1(kiri, d2), diG1(kiri, d3)], [diG1(kiri, d2), diG1(s2, d2)]] },
    { poly: p(s2, s3, 0, d1), h: G1.h2, rails: [[diG1(s3, G1.d0), diG1(s3, d1)]] },
    { poly: p(G1.s0, s1, 0, d1), h: G1.h3, rails: [[diG1(G1.s0, G1.d0), diG1(G1.s0, d1)], [diG1(G1.s0, d1), diG1(s1, d1)]] },
  ]
})()
/** pintu di bordes atas, dan bukaan gelap di muka badannya; `ry` menghadapkan +z ke pelataran */
export const PINTU_G1 = { at: diG1(G1.s0 + G1.bordes / 2, G1.d0), w: 1.9, h: 2.7, ry: Math.atan2(-U[1], U[0]) } as const
export const BUKAAN_G1 = { at: diG1(G1.s0 + G1.bordes / 2, g1.d1 + 0.12), w: 2.1, h: 2.05 } as const
