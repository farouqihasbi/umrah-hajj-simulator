import type { Pt } from '../../config/haram'
import { MENARA_UTARA, menaraUtara } from '../../config/kompleksUtara'
import { kutub } from '../../config/perluasanDasar'
import { type Bagian, type V3, type Warna, baru } from './kompleksUtaraGeo'

/**
 * Dua menara besar di kompleks utara (config/kompleksUtara.ts `MENARA_UTARA`), digambar sendiri mengikuti bentuk di gambar rujukan pemilik (F11):
 * alas persegi batu abu-abu, sudutnya dipotong menjadi segi delapan, dua balkon beratap genteng hijau, batang berteralis, lalu kubah dan pucuk emas. Ketinggian dalam meter dari tanah.
 */
export const TINGKAT = { alas: 150, potong: 163, balkon1: 172, atap1: 204, batang: 214, balkon2: 322, atap2: 340, leher: 349, kubah: 356, pucuk: 379 } as const
/** pinggir segi delapan beraturan: potongan sudut untuk setengah lebar 1 */
const SEGI8 = 2 - Math.SQRT2

type Denah = Pt[]
/** persegi setengah lebar `h` yang sudutnya dipotong `c`; delapan titik, muka ke-0 menghadap +x */
const potong = (h: number, c = h * SEGI8): Denah => [[h, -h + c], [h, h - c], [h - c, h], [-h + c, h], [-h, h - c], [-h, -h + c], [-h + c, -h], [h - c, -h]]
const bulat = (r: number, n: number): Denah => Array.from({ length: n }, (_, i) => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n)])

function menara(b: Bagian, a: number, sisi: 1 | -1, ringan: boolean) {
  const M = MENARA_UTARA, H = M.half, T = TINGKAT
  const p = ([x, z]: Pt, y: number): V3 => { const [X, Z] = kutub(M.r + z, a, sisi * M.s + x); return [X, y, Z] }
  const O = p([0, 0], 0), luar = (v: V3): V3 => [v[0] - O[0], 0, v[2] - O[2]]
  const tengah = (q: V3, r: V3): V3 => [(q[0] + r[0]) / 2, 0, (q[2] + r[2]) / 2]
  /** selubung di antara dua denah pada dua ketinggian */
  const selubung = (A: Denah, y0: number, B: Denah, y1: number, c: Warna | ((i: number) => Warna)) => A.forEach((_, i) => {
    const j = (i + 1) % A.length, P = p(A[i], y0), Q = p(A[j], y0), n = luar(tengah(P, Q))
    b.badan.muka(P, Q, p(B[j], y1), p(B[i], y1), n, typeof c === 'string' ? c : c(i))
  })
  /** cincin datar di antara denah luar dan dalam */
  const cincin = (A: Denah, B: Denah, y: number, c: Warna, naik: boolean) => A.forEach((_, i) => { const j = (i + 1) % A.length; b.badan.muka(p(A[i], y), p(A[j], y), p(B[j], y), p(B[i], y), [0, naik ? 1 : -1, 0], c) })
  /** bidang di muka ke-i sebuah denah: `t` dari tengah muka (m), `d` keluar dari muka */
  const tempel = (A: Denah, i: number, t0: number, t1: number, y0: number, y1: number, d: number, c: Warna, kaca = false, lancip = 0) => {
    const [q, r] = [A[i], A[(i + 1) % A.length]], L = Math.hypot(r[0] - q[0], r[1] - q[1]), u: Pt = [(r[0] - q[0]) / L, (r[1] - q[1]) / L], n: Pt = [u[1], -u[0]]
    const at = (t: number, y: number) => p([(q[0] + r[0]) / 2 + u[0] * t + n[0] * d, (q[1] + r[1]) / 2 + u[1] * t + n[1] * d], y), N = luar(p([n[0], n[1]], 0)), g = kaca ? b.kaca : b.badan
    g.muka(at(t0, y0), at(t1, y0), at(t1, y1), at(t0, y1), N, c)
    if (lancip) { const x = at((t0 + t1) / 2, y1 + lancip); g.muka(at(t0, y1), at(t1, y1), x, x, N, c) }
  }

  // alas batu: susunan papan marmer yang warnanya berganti-ganti
  const alas = potong(H, 0.01), segi = potong(H), baris = ringan ? 1 : 25
  if (ringan) selubung(alas, 0, alas, T.alas, 'batu')
  else for (let y = 0; y < baris; y++) for (const i of [0, 2, 4, 6]) for (let k = 0; k < 5; k++) {
    const w = (2 * H) / 5, y0 = (T.alas * y) / baris, acak = (y * 7 + k * 5 + i * 3 + y * k) % 11
    tempel(alas, i, -H + k * w, -H + (k + 1) * w, y0, y0 + T.alas / baris, 0, acak < 3 ? 'batuMuda' : acak < 6 ? 'batuTua' : 'batu')
  }
  selubung(alas, T.alas, segi, T.potong, (i) => (i % 2 ? 'batuMuda' : 'batu'))
  // jendela langsing bersusun; yang paling bawah lebih tinggi seperti pintu
  for (const i of [0, 2, 4, 6]) for (const [y0, y1, w] of [[10, 34, 3], [54, 68, 1.8], [86, 100, 1.8], [118, 132, 1.8]]) {
    tempel(alas, i, -w - 1.1, w + 1.1, y0 - 1, y1 + 1, 0.3, 'terang', false, w + 1.6); tempel(alas, i, -w, w, y0, y1, 0.6, 'kaca', true, w)
  }

  /** balkon: penyangga melebar, pagar, bilik berpintu kayu, tiang sudut, balok, dan atap genteng */
  const balkon = (bawah: number, lantai: number, atap: number, puncak: number, dari: number, lebar: number, bilik: number, cucuran: number, ujung: number) => {
    const L = potong(lebar), D = potong(lebar - 0.9), I = potong(bilik), s = (atap - lantai) / 32, tepi = potong(lebar - 0.3), balokDalam = potong(lebar - 2.6)
    const m = (lantai - bawah) / 3
    selubung(potong(dari), bawah, potong(dari + (lebar - dari) * 0.3), bawah + m, 'krem'); selubung(potong(dari + (lebar - dari) * 0.3), bawah + m, potong(lebar - 0.6), lantai - m * 0.7, 'selang'); selubung(potong(lebar - 0.6), lantai - m * 0.7, L, lantai, 'krem')
    selubung(L, lantai, L, lantai + 4 * s, 'krem'); selubung(D, lantai + 4 * s, D, lantai + s, 'krem'); cincin(L, D, lantai + 4 * s, 'terang', true); cincin(D, I, lantai + s, 'lantai', true)
    if (!ringan) for (let i = 0; i < 8; i++) for (const k of [-1, 0, 1]) { const w = lebar * 0.2; tempel(L, i, k * w - w * 0.38, k * w + w * 0.38, lantai + 1.1 * s, lantai + 3 * s, 0.2, 'gelap') }
    selubung(I, lantai + s, I, atap, 'mawar')
    for (const i of [0, 2, 4, 6]) tempel(I, i, -1.6 * s, 1.6 * s, lantai + s, lantai + 10 * s, 0.25, 'kayu')
    for (const [x, z] of potong(lebar - 1.6)) { const q = 0.95 * s, S = (k: number): Denah => [[x + q * k, z - q * k], [x + q * k, z + q * k], [x - q * k, z + q * k], [x - q * k, z - q * k]], K = S(1), c = p([x, z], 0)
      K.forEach((_, i) => { const P = p(K[i], lantai + s), Q = p(K[(i + 1) % 4], lantai + s), t = tengah(P, Q); b.badan.muka(P, Q, p(K[(i + 1) % 4], atap - 6 * s), p(K[i], atap - 6 * s), [t[0] - c[0], 0, t[2] - c[2]], 'batuMuda') }) }
    selubung(tepi, atap - 6 * s, tepi, atap, 'krem'); cincin(tepi, balokDalam, atap - 6 * s, 'gelap', false)
    if (!ringan) for (let i = 0; i < 8; i++) tempel(tepi, i, -lebar * 0.34, lebar * 0.34, atap - 4.6 * s, atap - 1.6 * s, 0.2, 'selang')
    const C = potong(cucuran), U = potong(ujung)
    cincin(C, tepi, atap, 'terang', false); selubung(C, atap, C, atap + 0.8 * s, 'terang')
    if (ringan) selubung(C, atap + 0.8 * s, U, puncak, (i) => (i % 2 ? 'genteng' : 'gentengTua'))
    else for (let k = 0; k < 8; k++) { const f = (t: number) => potong(cucuran + (ujung - cucuran) * t), g = (t: number) => atap + 0.8 * s + (puncak - atap - 0.8 * s) * t; selubung(f(k / 8), g(k / 8), f((k + 1) / 8), g((k + 1) / 8), k % 2 ? 'genteng' : 'gentengTua') }
  }
  balkon(T.potong, T.balkon1, T.atap1, T.batang, H, 22, 14, 28, 13.6)

  // batang segi delapan: pita ukir di bawah, teralis gelap berpasangan di tiap muka, lalu bukaan kecil berlengkung
  const pita = potong(13.8), batang = potong(13), pundak = T.balkon2 - 10
  selubung(pita, T.batang - 2, pita, 224, 'krem'); cincin(pita, batang, 224, 'terang', true); selubung(batang, 224, batang, pundak, 'krem')
  for (let i = 0; i < 8; i++) {
    for (const k of [-1, 1]) { tempel(batang, i, k * 2.5 - 1.55, k * 2.5 + 1.55, 229, 292, 0.3, 'teralis'); tempel(batang, i, k * 2.5 - 1.2, k * 2.5 + 1.2, 298, 303, 0.3, 'teralis', false, 1.8) }
    if (!ringan) {
      tempel(pita, i, -4.6, 4.6, 214.5, 221.5, 0.25, 'selang')
      for (const k of [-1, 1]) for (let y = 235; y < 292; y += 7) tempel(batang, i, k * 2.5 - 1.55, k * 2.5 + 1.55, y, y + 0.7, 0.5, 'emas')
      for (const t of [-5, 0, 5]) tempel(batang, i, t - 0.35, t + 0.35, 226, 306, 0.55, 'terang')
    }
  }
  balkon(pundak, T.balkon2, T.atap2, T.leher, 13, 17.5, 10, 21.5, 6.4)

  // leher, kubah bergalur dan pucuk emas
  const n = ringan ? 8 : 16, putar = (P: readonly (readonly [number, number])[], m: number, c: Warna | ((i: number) => Warna)) => { for (let i = 1; i < P.length; i++) selubung(bulat(P[i - 1][1], m), P[i - 1][0], bulat(P[i][1], m), P[i][0], c) }
  selubung(potong(6.2), T.leher - 2, potong(6.2), T.kubah, 'krem')
  putar([[T.kubah - 1, 7], [T.kubah + 1, 7.2], [T.kubah + 5, 8.3], [T.kubah + 11, 7.6], [T.kubah + 17, 4.6], [T.pucuk - 2, 2], [T.pucuk, 1.4]], n, (i) => (i % 2 ? 'terang' : 'krem'))
  putar([[T.pucuk, 1.2], [383, 2.1], [386, 0.8], [388.5, 1.6], [391, 0.5], [396, 0.35]], ringan ? 4 : 8, 'emas')
  // bulan sabit, terbuka ke atas
  const m = ringan ? 4 : 10, pusat = M.h - 2.4
  for (let i = 0; i < m; i++) {
    const titik = (t: number, dalam: boolean): V3 => { const e = -Math.PI * 1.5 + (t - 0.5) * Math.PI * 1.5 + Math.PI, r = dalam ? 2.4 - 0.9 * Math.sin(Math.PI * t) : 2.4; return p([r * Math.cos(e), 0], pusat + r * Math.sin(e)) }
    const [t0, t1] = [i / m, (i + 1) / m]
    for (const k of [-1, 1]) { const N = luar(p([0, k], 0)); b.badan.muka(titik(t0, false), titik(t1, false), titik(t1, true), titik(t0, true), N, 'emas') }
  }
}

/** kedua menara dalam satu geometri; `ringan` untuk kualitas rendah dan untuk dilihat dari jauh */
export function bentukMenaraUtara(ringan = false): Bagian { const b = baru(); for (const m of menaraUtara()) menara(b, m.a, m.sisi, ringan); return b }
