import type { Pt } from './haram'
import { MATAF_Y } from './turunMataf'

export { MATAF_Y }

/**
 * Tinggi lantai atas. Lantai dasar bangunan lama (perluasan Saudi pertama) setinggi 10,5 m (Dunia al-Watan 133780; kingsaud.org menulis "sekitar 12 m"), sayap Raja Fahd
 * 9,80 m (Saudipedia, Darul Uloom Deoband). Di permainan seluruh lantai atas dan teras satu ketinggian, jadi dipakai angka bangunan lama; keputusan pemilik proyek 2026-12-26.
 */
export const UPPER_H = 10.5
/** tinggi atap bangunan utama yang bisa dipijak: 21 m menurut peta (tinggi bangunan utama, config/haram.ts `HH.main`) */
export const ROOF_H = 21
/** tingkat tempat orang berdiri di bangunan utama: −1 Mataf dan lorongnya, 0 dasar (termasuk mezanin di Gerbang Raja Fahd), 1 lantai atas (juga lantai satu Mas'a), 2 atap */
export const levelAt = (y: number): -1 | 0 | 1 | 2 => (y > ROOF_H - 2 ? 2 : y > UPPER_H - 2 ? 1 : y > MATAF_Y / 2 ? 0 : -1)

/**
 * Kerangka sayap. Titik asal di tengah Gerbang Raja Fahd, di antara dua menaranya; `a` sepanjang fasad (sumbu panjang sayap, 55,84° dari
 * timur menurut kotak pembungkus garis luarnya), `b` masuk ke arah Ka'bah. Ruang salatnya disusun pada kisi 5 m (Archnet); tiga kubahnya
 * ada di peta: berderet sejajar fasad, garis tengah ±15 m (tiga modul), berjarak 20 m, yang tengah di sumbu gerbang. Letak kubah di sini
 * dibulatkan ke kisi (selisih dari peta paling besar 2,1 m). Kubah berada di atap, di atas lantai atas; tiang lantai dasar di bawahnya
 * dibiarkan teratur karena belum ada sumber yang menyebut ruang bebas tiang di lantai dasar.
 *  - step: jarak tiang; row0: baris tiang yang dilewati `b = row0 + k·step`
 *  - nave: setengah lebar lorong tengah bebas tiang dari gerbang ke batas dalam sayap (tiga modul, PERKIRAAN: lebar aslinya belum bersumber)
 *  - domes: pusat tiga kubah (a, b); domeR: jari-jari kubah di atap
 *  - depth: jarak batas dalam sayap (bekas fasad barat bangunan lama) dari titik asal
 */
/** kubah di atap sayap: jari-jari alas segi delapan dan lehernya (PERKIRAAN dari render F11), tinggi puncaknya dari atap (33 m di peta), dan jumlah lengkung lehernya (24, dihitung dari foto udara 2019; di sisi dalam 32 menurut Archnet). Sama dengan `KUBAH_ATAP` di tools/blender/build_fasad_haram.py */
export const KUBAH_ATAP = { alas: 8.4, leher: 7.0, puncak: 12, jendela: 24 } as const
export const FAHD = { at: [-218.2, 137.4] as Pt, ang: (55.84 * Math.PI) / 180, step: 5, row0: 78.7, nave: 7.5, domes: [[-20, 86.2], [0, 86.2], [20, 86.2]] as Pt[], domeR: 7.3, depth: 119.6 } as const
const FU: Pt = [Math.cos(FAHD.ang), Math.sin(FAHD.ang)], FV: Pt = [Math.sin(FAHD.ang), -Math.cos(FAHD.ang)]
export const fromFahd = (a: number, b: number): Pt => [FAHD.at[0] + a * FU[0] + b * FV[0], FAHD.at[1] + a * FU[1] + b * FV[1]]
export const toFahd = (x: number, z: number): Pt => { const dx = x - FAHD.at[0], dz = z - FAHD.at[1]; return [dx * FU[0] + dz * FU[1], dx * FV[0] + dz * FV[1]] }

// ---------- sirkulasi tegak di Gerbang Raja Fahd ----------
/**
 * Dua kelompok eskalator dalam Perluasan Raja Fahd, di kedua sisi pintu utamanya (Gerbang Raja Fahd).
 *  - Wikipedia Arab "المسجد الحرام": dua kelompok eskalator dalam "على جانبي المدخل الرئيسي للتوسعة" (di kedua sisi pintu utama perluasan).
 *  - Kantor Berita Saudi (SPA 819824): dua bangunan eskalator "وسلمان داخليان" (dan dua eskalator dalam).
 *  - Peta OpenStreetMap (diambil 2026-12-26, way 948830322–948830338, masing-masing `lanes=2`): tiap kelompok naik setengah lantai KE ARAH gerbang sampai mezanin
 *    (a = ±35), lalu berbalik dan naik menjauhi gerbang ke lantai atas; susunan yang sama bertumpuk dari lantai atas ke atap. Sumbu ruasnya di selatan b = 15,1 dan 10,8,
 *    di utara b = 16,7 dan 12,4.
 * Sumbu dan ujung di mezanin mengikuti peta (selisih paling besar 0,2 m). Panjangnya dari kemiringan baku 30°, jadi kakinya di a = ±44; di peta ±50.
 *  - edge: jarak tepi mezanin dari sumbu gerbang; b: sumbu [ruas pertama, ruas kedua] tiap sisi; half: setengah jarak antara lajur naik dan turun; lane: lebar lajur; rise: tinggi satu ruas
 */
export const FAHD_ESC = { edge: 35, b: { 1: [15.1, 10.8], [-1]: [16.5, 12.4] } as Record<number, readonly [number, number]>, half: 0.8, lane: 1.3, rise: UPPER_H / 2, run: UPPER_H / 2 / Math.tan(Math.PI / 6), seconds: 4.5 } as const
/** jarak titik (x, z) ke sumbu lajur eskalator dalam yang terdekat kurang dari `r`; di depan kakinya 3 m ikut dihitung (tempat orang berbelok) */
export function nearFahdEsc(x: number, z: number, r: number): boolean {
  const [a, b] = toFahd(x, z), u = Math.abs(a), du = Math.max(0, FAHD_ESC.edge - u, u - FAHD_ESC.edge - FAHD_ESC.run - 3)
  return FAHD_ESC.b[a < 0 ? -1 : 1].some((c) => Math.hypot(du, Math.max(0, Math.abs(b - c) - FAHD_ESC.half)) < r)
}
// ---------- mezanin di kedua sisi Gerbang Raja Fahd ----------
/**
 * Lantai antara setengah tinggi (`level=0.5` di peta) di selatan dan utara Gerbang Raja Fahd, dan yang sama di antara lantai atas dan atap (`level=1.5`). Di sini tangga dan
 * eskalator berbalik. Mezanin bawah punya pintu keluar: Pintu 80 di selatan dan Pintu 78 di utara (node 6286957781 dan 8783651802, `level=0.5`), yang dari pelataran dicapai lewat tangga luar
 * berpegangan (way 671342218 dan 948830408; penunjuknya di peta bertulisan "سلم الملك فهد رقم 80").
 * TINGGINYA PERKIRAAN: tepat di tengah dua lantai, karena belum ada sumber yang menyebut angkanya. Lebarnya mengikuti ujung tangga, ujung eskalator, dan dinding di peta.
 *  - u0..u1: rentang jarak dari sumbu gerbang; wall: dinding sayap [u, b] di sisi luar (dua sudut lalu satu titik di dinding berikutnya); back: tepi dalam
 */
export const MEZ_Y = UPPER_H / 2, MEZ2_Y = (UPPER_H + ROOF_H) / 2
type UB = readonly [number, number]
export const MEZ = { u0: 27.1, u1: FAHD_ESC.edge, wall: { 1: [[20.47, 2.91], [32.86, 8.88], [59.81, 8.36]], [-1]: [[20.75, -3.32], [33.34, 10.54], [59.08, 10.36]] } as Record<number, readonly UB[]>, back: { 1: 16.8, [-1]: 18.15 } as Record<number, number>, pintu: 29.8, doorH: 3.6, no: { 1: '80', [-1]: '78' } as Record<number, string> } as const
/** garis dinding sayap di sisi luar mezanin pada jarak `u` dari sumbu gerbang */
export const mezWall = (s: number, u: number) => { const w = MEZ.wall[s], [p, q] = u < w[1][0] ? [w[0], w[1]] : [w[1], w[2]]; return p[1] + ((q[1] - p[1]) * (u - p[0])) / (q[0] - p[0]) }
/** dua bidang cembung lantai mezanin sisi `s`, dan pagarnya (tepi yang tidak bertemu dinding, tangga, atau eskalator; di selatan tangganya merapat ke dinding) */
export function mezanin(s: 1 | -1): { polys: Pt[][]; rails: [Pt, Pt][]; posts: Pt[] } {
  const at = (u: number, b: number) => fromFahd(s * u, b), { u0, u1 } = MEZ, k = MEZ.wall[s][1][0], b9 = MEZ.back[s], [c1, c2] = FAHD_ESC.b[s], w = FAHD_ESC.half + FAHD_ESC.lane / 2 + 0.2, e = u1 - 0.1
  const st = FAHD_STAIR, h = st.width / 2 + 0.1
  return {
    polys: [[at(u0, mezWall(s, u0)), at(k, mezWall(s, k)), at(k, b9), at(u0, b9)], [at(k, mezWall(s, k)), at(u1, mezWall(s, u1)), at(u1, b9), at(k, b9)]],
    rails: [...(s < 0 ? [[at(u0, mezWall(s, u0) + 0.7), at(u0, st.b1 - h)] as [Pt, Pt]] : []), [at(u0, st.b1 + h), at(u0, st.b2 - h)], [at(u0, st.b2 + h), at(u0, b9 - 0.1)], [at(u0, b9 - 0.1), at(e, b9 - 0.1)], [at(e, c1 - w), at(e, c2 + w)]],
    posts: [at(u0 + 0.5, b9 - 0.4), at(31.4, b9 - 0.4), at(31.4, mezWall(s, 31.4) + 1)],
  }
}
/** titik di dalam lantai mezanin (dengan kelonggaran `pad`) */
export function inMezanin(x: number, z: number, pad = 0): boolean {
  const [a, b] = toFahd(x, z), s = a < 0 ? -1 : 1, u = Math.abs(a)
  return u > MEZ.u0 - pad && u < MEZ.u1 + pad && b > mezWall(s, u) - pad && b < MEZ.back[s] + pad
}
/**
 * Tangga luar dari pelataran ke Pintu 78 dan 80. Denahnya dari peta (way 671342218 dan 948830408): ruas pendek dari pelataran ke arah dinding, bordes belok, ruas sejajar fasad menjauhi
 * gerbang, lalu bordes. Bentuknya dari foto (docs/RISET-TANGGA.md F1, F2): badan pejal berlapis marmer abu-abu yang menempel di dinding, bordes panjang, dan tembok batu putih berpanel.
 * Di foto bordesnya sekitar 3 m; di sini 5,25 m supaya sama dengan mezanin di dalam, jadi ruas tangganya lebih panjang daripada aslinya.
 *  - sisi: `b` sumbu ruas panjang, `u0` kakinya, `ujung` tepi bordes yang jauh dari gerbang (di peta garisnya berakhir di u = 34,6 dan 32,1). Digeser ke luar dari peta karena dinding sayap di
 *    permainan memotong garis petanya: 1,3 m di selatan, 4,3 m di utara. `belok`: tinggi bordes belok
 *  - miring: naik per meter mendatar, sama untuk kedua ruas (30°, tangga umum); lebar PERKIRAAN
 *  - inner: ujung lantai bordes atas di sisi gerbang; sela: jarak lantai itu dari pagar ruas panjang, supaya pagarnya tidak menembus lantai
 */
export const LUAR = { sisi: { 1: { b: 1.5, u0: 24.4, ujung: 35.4, belok: 1.05 }, [-1]: { b: -0.8, u0: 27.8, ujung: 35.6, belok: 2.1 } } as Record<number, { b: number; u0: number; ujung: number; belok: number }>, miring: Math.tan(Math.PI / 6), width: 2.6, inner: 27.6, sela: 0.35 } as const
/** ukuran turunan tangga luar sisi `s`: tepi luar dan dalam ruas panjang, tinggi bordes belok, dan sumbu serta kaki ruas pendek */
export function tanggaLuar(s: 1 | -1) {
  const { b, u0, ujung, belok: h } = LUAR.sisi[s], tepi = LUAR.width / 2 + 0.1, u1 = u0 + (MEZ_Y - h) / LUAR.miring
  return { b, u0, u1, ujung, lo: b - tepi, hi: b + tepi, h, u: u0 - tepi, kaki: b - tepi - h / LUAR.miring }
}
/** bordes belok: persegi pejal di antara kedua ruas, dan pagar di dua sisinya yang terbuka */
export function bordesBelok(s: 1 | -1): { poly: Pt[]; rails: [Pt, Pt][]; h: number } {
  const { u0, lo, hi, h } = tanggaLuar(s), a = u0 - (hi - lo), at = (u: number, b: number) => fromFahd(s * u, b)
  return { poly: [at(a, lo), at(u0, lo), at(u0, hi), at(a, hi)], rails: [[at(a, lo), at(a, hi)], [at(a, hi), at(u0, hi)]], h }
}
/**
 * Dua tangga luar dari pelataran turun ke enam pintu basemen sayap (config/basemenFahd.ts): Pintu 75–77 di utara gerbang, 81–83 di selatan. Garisnya dari peta
 * (way 948830313 dan 948830311, `level=0;-1`): lurus ke arah fasad di u = 40, kaki dan puncaknya `b`. Letak pintu di peta u = 37,6 sampai 42,4, berjarak ±2,4 m.
 * Lebar tangga dan ukuran pintu PERKIRAAN: selebar tiga pintunya.
 */
export const BASEMEN = { u: 40, width: 6.6, b: { 1: [6.97, -2.54], [-1]: [8.56, -1.61] } as Record<number, readonly [number, number]>, jarak: 2.4, half: 0.95, h: 3.0 } as const
export const tanggaBasemen = (s: 1 | -1) => ({ id: s > 0 ? 'basemen_s' : 'basemen_u', bottom: fromFahd(s * BASEMEN.u, BASEMEN.b[s][0]), top: fromFahd(s * BASEMEN.u, BASEMEN.b[s][1]) } as const)
/** bordes di puncak tangga luar sampai ke pintu: dua bidang cembung dan pagarnya; pejal sampai pelataran, jadi tanpa tiang */
export function bordesLuar(s: 1 | -1): { polys: Pt[][]; rails: [Pt, Pt][]; posts: Pt[] } {
  const at = (u: number, b: number) => fromFahd(s * u, b), { lo, hi: tepi, u1: t, ujung: e } = tanggaLuar(s), hi = tepi + LUAR.sela, k = MEZ.wall[s][1][0], i = LUAR.inner
  return {
    polys: [[at(t, lo), at(e, lo), at(e, hi), at(t, hi)], [at(i, hi), at(e, hi), at(e, mezWall(s, e)), at(k, mezWall(s, k)), at(i, mezWall(s, i))]],
    rails: [[at(i, mezWall(s, i) - 0.7), at(i, hi)], [at(i, hi), at(t, hi)], [at(t, lo), at(e, lo)], [at(e, lo), at(e, mezWall(s, e) - 0.7)]],
    posts: [],
  }
}
/** titik di bordes tangga luar */
export function inBordesLuar(x: number, z: number, pad = 0): boolean {
  const [a, b] = toFahd(x, z), s = a < 0 ? -1 : 1, u = Math.abs(a), { lo, hi: tepi, u1: t, ujung } = tanggaLuar(s), hi = tepi + LUAR.sela
  return u < ujung + pad && ((u > t - pad && b > lo - pad && b <= hi) || (u > LUAR.inner - pad && b > hi - pad && b < mezWall(s, u) + pad))
}
/**
 * Lantai navigasi di kawasan tangga dan eskalator Gerbang Raja Fahd: di sini ada lantai antara, jadi orang di tengah tangga dihitung di lantai yang terdekat (nomor lantai config/masaaUpper.ts `FLOOR_Y`).
 * null bila titiknya di luar kawasan itu.
 */
export function climbFloor(x: number, z: number, y: number): 0 | 1 | 3 | 5 | 6 | null {
  const [a, b] = toFahd(x, z), u = Math.abs(a)
  if (u < 13 || u > FAHD_ESC.edge + FAHD_ESC.run + 1 || b < -1.5 || b > 18.5 || y < -1) return null
  return ([[0, 0], [MEZ_Y, 5], [UPPER_H, 1], [MEZ2_Y, 6], [ROOF_H, 3]] as const).reduce((p, q) => (Math.abs(q[0] - y) < Math.abs(p[0] - y) ? q : p))[1]
}
/**
 * Ruang tangga Raja Fahd dalam kerangka sayap: `a0` kaki dan `a1` tepi mezanin (jarak dari sumbu gerbang), `b1` dan `b2` sumbu ruas pertama dan kedua.
 * Di peta: a 15,4 sampai 27,1; ruas pertama b 7,1–7,9, ruas kedua b 12,4–13,7. Tinggi satu ruas 5,25 m, jadi kemiringannya 24,2°.
 */
export const FAHD_STAIR = { a0: 15.4, a1: 27.1, b1: 8, b2: 12.6, width: 3.2 } as const
/**
 * Lift di Gerbang Raja Fahd. Sumber (Al-Watan 1143806) menyebut lift di Gerbang Raja Fahd ke lantai satu, tanpa titiknya, dan peta OSM juga belum
 * memuatnya. LETAKNYA PERKIRAAN: petak kosong pertama di sisi selatan lorong tengah, dengan pintu menghadap lorong itu.
 */
export const FAHD_LIFT = { a: 10, b: 21.2 } as const
/** titik dekat eskalator dalam atau poros lift Gerbang Raja Fahd: tidak ada tiang di sana */
export const nearFahdClimb = (x: number, z: number, r: number): boolean => { const [a, b] = toFahd(x, z); return nearFahdEsc(x, z, r) || inMezanin(x, z, 0.5) || Math.hypot(a - FAHD_LIFT.a, b - FAHD_LIFT.b) < r }
