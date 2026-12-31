import * as THREE from 'three'
import { BATU, PINTU_ATAS } from '../../config/haramGates'
import { UPPER_H } from '../../config/fahd'
import { KumpulUmum, lancip, type Lembar, type Tingkat, type V2, type V3 } from './kumpul'
import { bertingkat } from './masaaLuarGeo'

/**
 * Sisi melengkung luar Masjidil Haram: muka tiga lengkung dan petak lima jendela dari batu kelabu muda, digambar sendiri dari susunan yang terlihat di gambar acuan F12
 * (docs/RISET-FASAD.md, "Sisi melengkung 2026-12-31"). Kerangka lokal tiap modul: x sepanjang dinding (0 = tengah), y dari tanah, z ke luar dari garis dinding.
 * Ukurannya diukur dari gambar dengan pembanding tinggi muka lengkung 21,5 m: PERKIRAAN. Satu bahan dan satu lembar gambar (`sisiLengkungTexture`) untuk semua modul.
 */
export const SL = {
  /** muka petak dinding, muka lengkung, dan dinding belakang serambinya */ muka: 0.3, lapis: 2.6, kaca: 0.15,
  /** alas granit; pita ukiran bawah; lis sarang tawon; pita geometri; pita ukiran atas */ alas: 0.7, bawah: [6.6, 7.4], lis: [13.3, 14.7], geo: [15.4, 16.8], atas: [19.9, 21], h: 21,
  /** jendela: jarak, bawah, puncak, setengah lebar; panil ukir di bawahnya; bukaan rendah gelap */ jarak: 2.27, jendela: [9.2, 12.4], setengah: 0.74, panil: [7.9, 9.1], rendah: 5.7,
  /** bingkai persegi berundak di sekeliling lengkung, dan lis sarang tawon di dalamnya */ bingkai: 5.75, bingkaiH: 18.4, undak: 0.15, sarang: 16.55,
} as const

/** lembar gambar 2048 × 1024: dua jalur berulang setinggi 192 (100 piksel per meter), lalu gambar satuan */
export const LEMBAR_SL = [2048, 1024] as const, JALUR_SL = 192, PINGGIR_SL = 8
export const ULANG_SL = { batu: 0, ukir: 1 } as const
export const SATUAN_SL = { geo: [0, 384, 512, 140], sulur: [512, 384, 512, 140], sarang: [1024, 384, 512, 140], panil: [1536, 384, 228, 120], putih: [1780, 384, 64, 64], pintu: [0, 540, 228, 484] } as const
type U = keyof typeof ULANG_SL
type S = keyof typeof SATUAN_SL
const W = { polos: '#ffffff', batu: '#dadadb', putih: '#e9e9e9', krem: '#d6d6d7', teduh: '#b0b0b2', gelap: '#14171a', granit: '#17181c', perunggu: '#6d5226', /** warna rata-rata ukiran */ ukiran: '#d2d2d3' } as const
type Warna = keyof typeof W
const LEMBAR: Lembar<U, S, Warna> = { ukuran: LEMBAR_SL, jalur: JALUR_SL, pinggir: PINGGIR_SL, ppm: 100, ulang: ULANG_SL, satuan: SATUAN_SL, warna: W, rata: { ukir: 'ukiran', batu: 'batu' }, putih: 'putih', polos: 'polos' }
class Kumpul extends KumpulUmum<U, S, Warna> {
  constructor(r: Tingkat) { super(r, LEMBAR) }
  /** bidang datar satu warna */
  rata(l: V2[], z: number, w: Warna) { for (const t of THREE.ShapeUtils.triangulateShape(l.map(([x, y]) => new THREE.Vector2(x, y)), [])) this.segitiga(t.map((i): V3 => [l[i][0], l[i][1], z]), [this.polos, this.polos, this.polos], [0, 0, 1], w) }
  /** batu di bidang tegak lurus dinding pada x tetap, menghadap `s` */
  samping(x: number, z0: number, z1: number, y0: number, y1: number, s: 1 | -1) { this.pola('batu', [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], 0, 'polos', (z, y) => [x, y, z], [s, 0, 0]) }
}
const kurang = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]

/**
 * Konsol sarang tawon: deret balok berujung lancip membulat, tiap deret ke atas lebih menonjol (dan bergeser setengah balok bila `geser`). `ke` mengubah (sepanjang, tinggi, tonjolan) menjadi titik;
 * tonjolan deret ke-i `d0 + (i + 1) × dd`
 */
function sarang(q: Kumpul, u0: number, u1: number, v0: number, v1: number, n: number, deret: number, d0: number, dd: number, geser: boolean, ke: (u: number, v: number, d: number) => V3) {
  const du = (u1 - u0) / n, dv = (v1 - v0) / deret, muka = kurang(ke(0, 0, 1), ke(0, 0, 0))
  for (let r = 0; r < deret; r++) for (let i = 0; i < n - (geser && r % 2 ? 1 : 0); i++) {
    const u = u0 + (i + (geser && r % 2 ? 1 : 0.5)) * du, a = du * 0.485, b = v0 + r * dv, t = b + dv * (r === deret - 1 ? 1 : 1.12), d = d0 + (r + 1) * dd, L: V2[] = [[u - a, t], [u + a, t], [u + a, b + dv * 0.38], [u + a * 0.66, b + dv * 0.13], [u, b], [u - a * 0.66, b + dv * 0.13], [u - a, b + dv * 0.38]], c: V2 = [u, b + dv * 0.6]
    for (let k = 2; k < L.length; k++) q.segitiga([L[0], L[k - 1], L[k]].map(([x, y]) => ke(x, y, d)), [q.polos, q.polos, q.polos], muka, 'putih')
    // ceruk teduh di mukanya
    const C = L.map(([x, y]): V2 => [c[0] + (x - c[0]) * 0.62, c[1] + (y - c[1]) * 0.62]); for (let k = 2; k < C.length; k++) q.segitiga([C[0], C[k - 1], C[k]].map(([x, y]) => ke(x, y, d + 0.012)), [q.polos, q.polos, q.polos], muka, 'krem')
    for (let k = 1; k < L.length; k++) { const [p, s] = [L[k], L[(k + 1) % L.length]], m: V2 = [(p[0] + s[0]) / 2, (p[1] + s[1]) / 2]; q.empat([ke(...p, d0), ke(...s, d0), ke(...s, d), ke(...p, d)], kurang(ke(...m, d), ke(...c, d)), k < 6 ? 'teduh' : 'krem') }
  }
}
/** lis sarang tawon mendatar: dekat dari balok sungguhan, jauh dari gambarnya */
function lisSarang(q: Kumpul, x0: number, x1: number, y0: number, y1: number, z: number) {
  const tebal = 0.42
  if (q.r) { q.balok(x0, x1, y0, y1, z, z + tebal * 0.6, 'krem', 'sarang', Math.max(1, Math.round((x1 - x0) / 5.12))); return }
  q.empat([[x0, y0, z + 0.02], [x1, y0, z + 0.02], [x1, y1, z + 0.02], [x0, y1, z + 0.02]], [0, 0, 1], 'teduh')
  sarang(q, x0, x1, y0, y1 - 0.14, Math.max(1, Math.round((x1 - x0) / 0.76)), 2, z, (tebal - 0.06) / 2, true, (u, v, d) => [u, v, d]); q.balok(x0, x1, y1 - 0.14, y1, z, z + tebal, 'putih')
}
const gambarPita = (q: Kumpul, g: 'geo' | 'sulur', x0: number, x1: number, y0: number, y1: number, z: number) => q.balok(x0, x1, y0, y1, z, z + 0.07, 'krem', g, Math.max(1, Math.round((x1 - x0) / ((5.12 * (y1 - y0)) / 1.4))))

/** batas batu lengkung: 13 batu, batu puncaknya tepat di tengah */
const BAGI = [0, 1, 2, 3, 4, 5, 6, 6.5].map((i) => i / 6.5), JARANG = [0, 0.35, 0.7, 1]
/** pintu di dinding belakang tiap petak lengkung: tengahnya dan setengah lebarnya, dalam x petak itu */
export const pintuPetak = (sisi: -1 | 0 | 1): [number, number] => (sisi ? [-sisi * BATU.geser, BATU.samping] : [0, BATU.pintu])

/** satu petak muka batu: pilar, bingkai berundak, lengkung lancip di atas konsol sarang tawon, dan dinding berpintu di belakangnya */
function petakLengkung(q: Kumpul, sisi: -1 | 0 | 1) {
  const { jarak, maju: F, h: H, jari: R, jamba: X, kaki: ys, puncak, pintuH } = BATU, { lapis: L, kaca: K, alas: A, bingkai: B, bingkaiH: T, undak: e, sarang: yc } = SL, w = jarak / 2, bagi = q.r === 2 ? JARANG : BAGI
  const I = lancip(R, puncak - ys, ys, bagi), O = lancip(R + 0.5, puncak - ys + 0.52, ys, bagi), dalam = B - 3 * e, atas = T - 3 * e
  // pilar di kiri dan kanan, lalu bidang di atas bingkai
  for (const s of [-1, 1]) q.kotakPola('batu', s > 0 ? B : -w, s > 0 ? w : -B, A, T, F)
  q.kotakPola('batu', -w, w, T, SL.atas[0], F)
  // bingkai berundak tiga lapis; dari jauh satu lapis
  const lapis = q.r ? 1 : 3, dz = (F - L) / lapis, dx = (3 * e) / lapis
  for (let i = 0; i < lapis; i++) {
    const a = B - i * dx, t = T - i * dx, b = a - dx, u = t - dx, z0 = F - i * dz, z1 = z0 - dz, c: Warna = i % 2 ? 'krem' : 'putih'
    for (const s of [-1, 1]) { q.empat([[s * a, A, z1], [s * a, A, z0], [s * a, t, z0], [s * a, t, z1]], [-s, 0, 0], 'krem'); q.empat([[s * b, A, z1], [s * a, A, z1], [s * a, t, z1], [s * b, u, z1]], [0, 0, 1], c) }
    q.empat([[-a, t, z1], [a, t, z1], [a, t, z0], [-a, t, z0]], [0, -1, 0], 'krem'); q.empat([[-b, u, z1], [b, u, z1], [a, t, z1], [-a, t, z1]], [0, 0, 1], c)
  }
  // bidang ukir di atas lengkung, dan lis sarang tawon di bawah bingkai
  q.berlubang('ukir', [[dalam, ys], [dalam, yc], [-dalam, yc], [-dalam, ys], ...O.slice().reverse()], [], L)
  lisSarang(q, -dalam, dalam, yc, atas, L)
  // batu lengkung berlapis, dan sisi bawahnya beralur tiga
  const alur = q.r === 2 ? [L + 0.05, K] : q.r ? [L + 0.05, 1.5, K] : [L + 0.05, 2.05, 1.93, 1.38, 1.26, 0.71, 0.59, K]
  for (let i = 1; i < I.length; i++) {
    const [p, s, a, b] = [O[i - 1], O[i], I[i - 1], I[i]], m: V3 = [-(p[0] + s[0]) / 2, ys - (p[1] + s[1]) / 2, 0], ke = Math.min(i - 1, I.length - 1 - i)
    q.empat([[p[0], p[1], L + 0.05], [s[0], s[1], L + 0.05], [b[0], b[1], L + 0.05], [a[0], a[1], L + 0.05]], [0, 0, 1], ke % 2 ? 'krem' : 'putih')
    for (let j = 1; j < alur.length; j++) q.empat([[a[0], a[1], alur[j]], [b[0], b[1], alur[j]], [b[0], b[1], alur[j - 1]], [a[0], a[1], alur[j - 1]]], m, j % 2 ? (ke % 2 ? 'krem' : 'putih') : 'teduh')
  }
  // sisi dalam pilar, dengan konsol sarang tawon dua deret di kaki lengkungnya
  for (const s of [-1, 1] as const) {
    q.samping(s * X, K, L, A, ys, s > 0 ? -1 : 1); q.empat([[s * X, A, L], [s * dalam, A, L], [s * dalam, ys, L], [s * X, ys, L]], [0, 0, 1], 'putih')
    if (q.r) { const [a, b] = s > 0 ? [R, X] : [-X, -R]; q.balok(a, b, 7.5, ys, K, L + 0.05, 'krem'); if (q.r === 1) q.empat([[s * R, 7.5, K], [s * R, 7.5, L + 0.05], [s * R, ys, L + 0.05], [s * R, ys, K]], [-s, 0, 0], 'krem') } else {
      sarang(q, K, L, 6.6, ys - 0.12, 3, 2, 0, 0.23, false, (u, v, d) => [s * (X - d), v, u]); const [a, b] = s > 0 ? [R - 0.02, X] : [-X, -R + 0.02]; q.balok(a, b, ys - 0.14, ys + 0.02, K, L + 0.09, 'putih')
      // muka depannya: satu balok per deret, sejajar muka batu lengkung
      for (const [k, d] of [[0, 0.23], [1, 0.46]] as const) { const dv = (ys - 0.12 - 6.6) / 2, v0 = 6.6 + k * dv, [c, g] = s > 0 ? [X - d, X] : [-X, -X + d]; q.balok(c, g, v0 + dv * 0.34, v0 + dv, L - 0.05, L + 0.06, 'krem'); q.segitiga([[c, v0 + dv * 0.34, L + 0.06], [g, v0 + dv * 0.34, L + 0.06], [s > 0 ? g : c, v0, L + 0.06]], [q.polos, q.polos, q.polos], [0, 0, 1], 'krem') }
    }
  }
  // dinding belakang dengan lubang pintu
  const [pc, ph] = pintuPetak(sisi), P0 = pc - ph, P1 = pc + ph, lebar = I.map(([x, y]): V2 => [x * 1.004, y])
  q.berlubang('batu', [[-X, 0], [P0, 0], [P0, pintuH], [P1, pintuH], [P1, 0], [X, 0], [X, ys], ...lebar, [-X, ys]], [], K)
  for (const [a, b] of [[-X, P0], [P1, X]]) q.balok(a, b, 0, A, 0, K + 0.06, 'granit')
  for (const [x, s] of [[P0, 1], [P1, -1]] as const) q.empat([[x, 0, -0.35], [x, 0, K], [x, pintuH, K], [x, pintuH, -0.35]], [s, 0, 0], 'krem')
  q.empat([[P0, pintuH, -0.35], [P1, pintuH, -0.35], [P1, pintuH, K], [P0, pintuH, K]], [0, -1, 0], 'krem')
  // bingkai perunggu di sekeliling pintunya
  if (q.r < 2) { q.balok(P0, P1, pintuH - 0.16, pintuH, -0.1, K + 0.05, 'perunggu'); for (const [a, b] of [[P0, P0 + 0.12], [P1 - 0.12, P1]]) q.balok(a, b, 0, pintuH - 0.16, -0.1, K + 0.05, 'perunggu') }
  // jendela gelap di atas pintu tengah
  if (!sisi) { q.balok(-3.5, 3.5, 8.35, 11.05, K, K + 0.12, 'putih'); q.rata([[-3.25, 8.6], [3.25, 8.6], [3.25, 10.85], [-3.25, 10.85]], K + 0.12 + 0.03 * (q.r + 1), 'gelap'); if (q.r === 0) for (let i = 1; i < 6; i++) { const x = -3.25 + (6.5 * i) / 6; q.balok(x - 0.05, x + 0.05, 8.6, 10.85, K + 0.12, K + 0.2, 'krem') } }
  // alas granit pilar
  for (const s of [-1, 1]) { const [a, b] = s > 0 ? [X, w] : [-w, -X]; q.balok(a, b, 0, A, 0, F + 0.06, 'granit') }
  puncakBatu(q, w)
}
/** pita ukiran, dan penutup di puncak muka batu */
function puncakBatu(q: Kumpul, w: number) { const { maju: F, h: H } = BATU; gambarPita(q, 'sulur', -w, w, SL.atas[0], H - 0.2, F); q.balok(-w, w, H - 0.2, H, -0.4, F + 0.14, 'putih') }
/** pilar penutup di kedua ujung muka batu, dengan sisi tebalnya */
function tepiBatu(q: Kumpul) {
  const w = BATU.tepi / 2, F = BATU.maju; q.kotakPola('batu', -w, w, SL.alas, SL.atas[0], F); for (const s of [-1, 1] as const) q.samping(s * w, 0, F, SL.alas, BATU.h - 0.2, s)
  q.balok(-w, w, 0, SL.alas, 0, F + 0.06, 'granit'); for (const s of [-1, 1]) q.empat([[s * w, 0, 0], [s * w, 0, F + 0.06], [s * w, SL.alas, F + 0.06], [s * w, SL.alas, 0]], [s, 0, 0], 'granit'); puncakBatu(q, w)
}

/** pita geometri dan pita ukiran atas yang menerus di semua petak dinding. `buka`: rentang tinggi yang dilewati (pintu lantai atas) */
function pitaDinding(q: Kumpul, w: number, buka?: [number, number]) {
  const M = SL.muka, boleh = ([a, b]: readonly [number, number]) => !buka || b <= buka[0] || a >= buka[1]
  if (boleh(SL.geo as unknown as [number, number])) gambarPita(q, 'geo', -w, w, SL.geo[0], SL.geo[1], M)
  gambarPita(q, 'sulur', -w, w, SL.atas[0], SL.atas[1], M)
}
function polos(q: Kumpul, lebar: number) { const w = lebar / 2; q.kotakPola('batu', -w, w, SL.alas, SL.h, SL.muka); q.balok(-w, w, 0, SL.alas, 0, SL.muka + 0.08, 'granit'); pitaDinding(q, w) }
/** deret jendela kecil berpuncak undak di atas panil ukir, dan bukaan rendah yang gelap di bawahnya */
function jendela(q: Kumpul, lebar: number, n: number) {
  const w = lebar / 2, p = (n * SL.jarak) / 2, M = SL.muka, K = 0.04, [j0, j1] = SL.jendela, h = SL.setengah, X = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * SL.jarak), J = X.map((x) => bertingkat(x, h, j0, j1, q.r === 2 ? 2 : 0)), a = p - 0.2, luar: V2[] = [[-w, SL.alas], [-a, SL.alas], [-a, SL.rendah], [a, SL.rendah], [a, SL.alas], [w, SL.alas], [w, SL.h], [-w, SL.h]]
  if (q.r) { q.berlubang('batu', luar, [], M); for (const l of J) q.rata(l, M + 0.05 * q.r, 'gelap'); q.gambar('pintu', -a, a, 0, SL.rendah, K, q.r === 2 ? 1 : n); if (q.r === 1) q.gambar('panil', -p, p, SL.panil[0], SL.panil[1], M + 0.06, n) } else {
    q.berlubang('batu', luar, J, M)
    for (const l of J) { const cx = l.reduce((t, [x]) => t + x, 0) / l.length, cy = l.reduce((t, [, y]) => t + y, 0) / l.length; l.forEach((b, i) => { const c = l[(i + 1) % l.length]; q.empat([[b[0], b[1], K], [c[0], c[1], K], [c[0], c[1], M], [b[0], b[1], M]], [cx - (b[0] + c[0]) / 2, cy - (b[1] + c[1]) / 2, 0], 'krem') }) }
    for (const l of J) q.rata(l, K, 'gelap')
    q.gambar('pintu', -a, a, 0, SL.rendah, K, n); for (const s of [-1, 1]) q.empat([[s * a, 0, K], [s * a, 0, M], [s * a, SL.rendah, M], [s * a, SL.rendah, K]], [-s, 0, 0], 'krem'); q.empat([[-a, SL.rendah, K], [a, SL.rendah, K], [a, SL.rendah, M], [-a, SL.rendah, M]], [0, -1, 0], 'krem')
    q.gambar('panil', -p, p, SL.panil[0], SL.panil[1], M + 0.05, n)
    // bingkai panil jendelanya
    for (const [x0, x1, y0, y1] of [[-p - 0.14, -p, 7.76, 12.94], [p, p + 0.14, 7.76, 12.94], [-p, p, 12.8, 12.94], [-p, p, 9.1, 9.18], [-p, p, 7.76, 7.9]]) q.balok(x0, x1, y0, y1, M, M + 0.1, 'putih')
    q.balok(-a - 0.18, a + 0.18, SL.rendah, SL.rendah + 0.2, M, M + 0.16, 'putih')
  }
  gambarPita(q, 'sulur', -p - 0.3, p + 0.3, SL.bawah[0], SL.bawah[1], M); lisSarang(q, -p - 0.3, p + 0.3, SL.lis[0], SL.lis[1], M)
  for (const [x0, x1] of [[-w, -a], [a, w]]) q.balok(x0, x1, 0, SL.alas, 0, M + 0.08, 'granit')
  pitaDinding(q, w)
}
/** lubang jembatan lantai atas, tingginya sama dengan modul `fs_jembatan` */
export const LUBANG_JEMBATAN = [9.9, 15.75] as const
function jembatan(q: Kumpul, lebar: number) {
  const w = lebar / 2, [a, b] = LUBANG_JEMBATAN; q.kotakPola('batu', -w, w, SL.alas, a, SL.muka); q.kotakPola('batu', -w, w, b, SL.h, SL.muka); q.balok(-w, w, 0, SL.alas, 0, SL.muka + 0.08, 'granit'); pitaDinding(q, w, [a, b])
  if (q.r < 2) { q.empat([[-w, b, 0], [w, b, 0], [w, b, SL.muka], [-w, b, SL.muka]], [0, -1, 0], 'krem'); for (const s of [-1, 1]) q.empat([[s * w, a, 0], [s * w, a, SL.muka], [s * w, b, SL.muka], [s * w, b, 0]], [-s, 0, 0], 'krem') }
}
/** Bab Ajyad di lantai atas: tiga pintu di bawah tritisan batu (letak dan ukuran pintunya `PINTU_ATAS`) */
function ajyad(q: Kumpul) {
  const w = PINTU_ATAS.lebar / 2, { half: a, h, tiang, tiangHalf: t } = PINTU_ATAS, y0 = UPPER_H, y1 = y0 + h, M = SL.muka, X: [number, number][] = [[-a, -tiang - t], [-tiang + t, tiang - t], [tiang + t, a]]
  q.berlubang('batu', [[-w, SL.alas], [w, SL.alas], [w, SL.h], [-w, SL.h]], X.map(([p, s]): V2[] => [[p, y0], [s, y0], [s, y1], [p, y1]]), M)
  if (q.r < 2) for (const [p, s] of X) { for (const [x, k] of [[p, 1], [s, -1]] as const) q.empat([[x, y0, -0.2], [x, y0, M], [x, y1, M], [x, y1, -0.2]], [k, 0, 0], 'krem'); q.empat([[p, y1, -0.2], [s, y1, -0.2], [s, y1, M], [p, y1, M]], [0, -1, 0], 'krem'); q.balok(p, s, y1 - 0.14, y1, -0.1, M + 0.04, 'perunggu') }
  // tritisan batu di atas lis sarang tawon
  q.balok(-a - 0.6, a + 0.6, y1 + 0.75, y1 + 1.05, M, 2.2, 'putih'); if (q.r < 2) for (let i = 0; i < 6; i++) { const x = -a - 0.3 + ((2 * a + 0.6) * i) / 5; q.balok(x - 0.14, x + 0.14, y1 + 0.25, y1 + 0.75, M, 1.5, 'krem') }
  q.balok(-w, w, 0, SL.alas, 0, M + 0.08, 'granit'); pitaDinding(q, w, [y0, y1 + 1.05])
}

/** lebar tiap petak dinding (m) */
export const SL_W = { sl_polos: 3, sl_lajur: 1, sl_jendela: 5 * SL.jarak + 1.6, sl_jendela3: 3 * SL.jarak + 1.4, sl_jembatan: 4, sl_ajyad: PINTU_ATAS.lebar } as const
const BENTUK = {
  sl_kiri: (q: Kumpul) => petakLengkung(q, -1), sl_tengah: (q: Kumpul) => petakLengkung(q, 0), sl_kanan: (q: Kumpul) => petakLengkung(q, 1), sl_tepi: tepiBatu,
  sl_polos: (q: Kumpul) => polos(q, SL_W.sl_polos), sl_lajur: (q: Kumpul) => polos(q, SL_W.sl_lajur), sl_jendela: (q: Kumpul) => jendela(q, SL_W.sl_jendela, 5), sl_jendela3: (q: Kumpul) => jendela(q, SL_W.sl_jendela3, 3), sl_jembatan: (q: Kumpul) => jembatan(q, SL_W.sl_jembatan), sl_ajyad: ajyad,
}
export type SlName = keyof typeof BENTUK
export const NAMA_SL = Object.keys(BENTUK) as SlName[]
export function bentukSisi(n: SlName, r: Tingkat): THREE.BufferGeometry { const q = new Kumpul(r); BENTUK[n](q); return q.geometri() }
