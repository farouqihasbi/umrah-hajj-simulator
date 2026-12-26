import type { Pt } from './haram'
import { MATAF_Y } from './turunMataf'

/** tinggi lantai atas: 9,80 m menurut Saudipedia (tinggi lantai dasar sayap Raja Fahd); lantai atas dan teras dibuat satu ketinggian */
export const UPPER_H = 9.8
/** tinggi atap bangunan utama yang bisa dipijak: 21 m menurut peta (tinggi bangunan utama, config/haram.ts `HH.main`) */
export const ROOF_H = 21
/** tingkat tempat orang berdiri di bangunan utama: −1 Mataf dan lorongnya, 0 dasar, 1 lantai atas (juga lantai satu Mas'a), 2 atap */
export const levelAt = (y: number): -1 | 0 | 1 | 2 => (y > ROOF_H - 2 ? 2 : y > 3 ? 1 : y > MATAF_Y / 2 ? 0 : -1)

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
export const FAHD = { at: [-218.2, 137.4] as Pt, ang: (55.84 * Math.PI) / 180, step: 5, row0: 78.7, nave: 7.5, domes: [[-20, 86.2], [0, 86.2], [20, 86.2]] as Pt[], domeR: 7.3, depth: 119.6 } as const
const FU: Pt = [Math.cos(FAHD.ang), Math.sin(FAHD.ang)], FV: Pt = [Math.sin(FAHD.ang), -Math.cos(FAHD.ang)]
export const fromFahd = (a: number, b: number): Pt => [FAHD.at[0] + a * FU[0] + b * FV[0], FAHD.at[1] + a * FU[1] + b * FV[1]]
export const toFahd = (x: number, z: number): Pt => { const dx = x - FAHD.at[0], dz = z - FAHD.at[1]; return [dx * FU[0] + dz * FU[1], dx * FV[0] + dz * FV[1]] }

// ---------- sirkulasi tegak di Gerbang Raja Fahd ----------
/**
 * Dua kelompok eskalator dalam Perluasan Raja Fahd, di kedua sisi pintu utamanya (Gerbang Raja Fahd).
 *  - Wikipedia Arab "المسجد الحرام": dua kelompok eskalator dalam "على جانبي المدخل الرئيسي للتوسعة" (di kedua sisi pintu utama perluasan).
 *  - Kantor Berita Saudi (SPA 819824): dua bangunan eskalator "وسلمان داخليان" (dan dua eskalator dalam).
 *  - Peta OpenStreetMap (diambil 2026-12-26, way 948830322–948830338): di sisi selatan lajurnya di b = 10,4 dan 14,7, di sisi utara di
 *    b = 12,1 dan 16,5; keduanya membentang dari a = ±35,5 sampai a = ±51,5, sejajar fasad.
 * Di sini `a` kaki dan sumbu tiap kelompok mengikuti peta (sumbunya tepat di tengah kedua lajur peta). YANG PERKIRAAN: di peta tiap lajur naik setengah
 * lantai lalu berbalik; di permainan sepasang lajur lurus 30° dari lantai dasar sampai lantai atas, jarak antar-lajurnya dirapatkan.
 * Peta juga menggambar lajur 1 → 1,5 → 2 (atap) tepat di atasnya; di permainan sepasang lajur kedua bertumpuk di atas yang pertama (config/haramEscalators.ts `ROOF_ESC`).
 *  - foot: jarak kaki dari sumbu gerbang; b: sumbu kelompok [selatan, utara]; half: setengah jarak antara dua lajur; lane: lebar lajur
 */
export const FAHD_ESC = { foot: 35.2, b: { 1: 12.5, [-1]: 14.3 } as Record<number, number>, half: 0.9, lane: 1.5, run: UPPER_H / Math.tan(Math.PI / 6), seconds: 9 } as const
/** jarak titik (x, z) ke sumbu lajur eskalator dalam yang terdekat kurang dari `r` */
export function nearFahdEsc(x: number, z: number, r: number): boolean {
  const [a, b] = toFahd(x, z), u = Math.abs(a), dv = Math.max(0, Math.abs(b - FAHD_ESC.b[a < 0 ? -1 : 1]) - FAHD_ESC.half), du = Math.max(0, FAHD_ESC.foot - u, u - FAHD_ESC.foot - FAHD_ESC.run)
  return Math.hypot(du, dv) < r
}
/**
 * Lift di Gerbang Raja Fahd. Sumber (Al-Watan 1143806) menyebut lift di Gerbang Raja Fahd ke lantai satu, tanpa titiknya, dan peta OSM juga belum
 * memuatnya. LETAKNYA PERKIRAAN: petak kosong pertama di sisi selatan lorong tengah, dengan pintu menghadap lorong itu.
 */
export const FAHD_LIFT = { a: 10, b: 21.2 } as const
/** titik dekat eskalator dalam atau poros lift Gerbang Raja Fahd: tidak ada tiang di sana */
export const nearFahdClimb = (x: number, z: number, r: number): boolean => { const [a, b] = toFahd(x, z); return nearFahdEsc(x, z, r) || Math.hypot(a - FAHD_LIFT.a, b - FAHD_LIFT.b) < r }
