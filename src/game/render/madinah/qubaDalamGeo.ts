import * as THREE from 'three'
import { BALKON, LEMARI, QUBA_BAY, QUBA_PIER } from '../../config/quba'
import { KumpulUmum, lancip, sarangTawon, type Lembar, type Tingkat, type V2, type V3 } from '../haram/kumpul'

/**
 * Isi ruang dalam Masjid Quba menurut gambar kiriman pemilik proyek (17 gambar, 2026-12-31; dilihat saja, tidak disimpan): dinding kiblat bermihrab, mimbar, lampu dua lingkaran berkipas,
 * lemari kayu di sela tiang, pagar balkon, dan hiasan dalam kubah. Digambar sendiri; ukurannya diskala dari gambar dengan pembanding tiang dan lengkung di config/quba.ts: PERKIRAAN.
 * Kerangka lokal: x sepanjang dinding, y dari lantai, z ke arah jamaah.
 */
export const LEMBAR_QD = [2048, 2048] as const
export const ULANG_QD = { marmer: 0, kayu: 1 } as const
export const SATUAN_QD = {
  putih: [0, 384, 64, 64], pita: [192, 384, 512, 64], medali: [704, 384, 256, 256], medali2: [960, 384, 256, 256], ukir: [1216, 384, 512, 96], 
  panjang: [0, 640, 1000, 116], panjang2: [1000, 640, 860, 110], pendek: [0, 760, 330, 110], lemari: [340, 760, 256, 560], pintu: [600, 760, 200, 560], balkon: [800, 760, 700, 180], 
  kubah: [1024, 1024, 1024, 1024],
} as const
type U = keyof typeof ULANG_QD
type S = keyof typeof SATUAN_QD
const W = { polos: '#ffffff', putih: '#efece5', krem: '#ddd8ce', teduh: '#b9b3a8', plester: '#e9e4da', marmer: '#d3cabb', /** batu bingkai mihrab, sisi dalam undakannya, dan ceruknya */ bingkai: '#e2dacb', undak: '#a79f90', ceruk: '#cbc3b5', ceruk2: '#b5ad9f', pelipit: '#b98682', emas: '#b98f3c', kayu: '#9a5a26', kayuTua: '#6b3a17', gelap: '#1b1511', perunggu: '#2e2922', kaca: '#fff6e0', kipas: '#5b3a22', ukiran: '#cfc6b8' } as const
type Warna = keyof typeof W
const LEMBAR: Lembar<U, S, Warna> = { ukuran: LEMBAR_QD, jalur: 192, pinggir: 8, ppm: 110, ulang: ULANG_QD, satuan: SATUAN_QD, warna: W, rata: { marmer: 'marmer', kayu: 'kayu' }, putih: 'putih', polos: 'polos' }
const uvSat = (k: S, u: number, v: number): V2 => { const [x, y, w, h] = SATUAN_QD[k]; return [(x + 1 + u * (w - 2)) / LEMBAR_QD[0], 1 - (y + 1 + (1 - v) * (h - 2)) / LEMBAR_QD[1]] }

class Kumpul extends KumpulUmum<U, S, Warna> {
  constructor(r: Tingkat) { super(r, LEMBAR) }
  /** kotak penuh kecuali sisi belakang; `sisi` false = tanpa sisi samping */
  kotak(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, w: Warna, muka?: U | S, atas = true, bawah = true, warna: Warna = 'polos') {
    if (!muka) this.empat([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], w); else if (muka in ULANG_QD) this.kotakPola(muka as U, x0, x1, y0, y1, z1, warna); else this.gambar(muka as S, x0, x1, y0, y1, z1)
    for (const [x, s] of [[x0, -1], [x1, 1]] as const) this.empat([[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], [s, 0, 0], w)
    if (atas) this.empat([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], w); if (bawah && y0 > 0.01) this.empat([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], w)
  }
  /** bidang rata berbentuk bebas, tegak lurus z */
  rata(l: V2[], z: number, w: Warna, n: 1 | -1 = 1) { for (const t of THREE.ShapeUtils.triangulateShape(l.map(([x, y]) => new THREE.Vector2(x, y)), [])) this.segitiga(t.map((i): V3 => [l[i][0], l[i][1], z]), [this.polos, this.polos, this.polos], [0, 0, n], w) }
  /** bidang rata berbentuk bebas bergambar satuan `g` */
  lukis(g: S, l: V2[], kotak: [number, number, number, number], z: number) { const [x0, x1, y0, y1] = kotak; for (const t of THREE.ShapeUtils.triangulateShape(l.map(([x, y]) => new THREE.Vector2(x, y)), [])) this.segitiga(t.map((i): V3 => [l[i][0], l[i][1], z]), t.map((i) => uvSat(g, (l[i][0] - x0) / (x1 - x0), (l[i][1] - y0) / (y1 - y0))), [0, 0, 1]) }
  /** badan putar mengelilingi sumbu tegak di (cx, cz); `rusuk` membuat alur tegak */
  putar(cx: number, cz: number, p: V2[], n: number, w: Warna | ((i: number) => Warna), rusuk = 0, dalam = false) {
    const P = (r: number, y: number, i: number): V3 => { const a = (i / n) * 2 * Math.PI, k = r * (1 - rusuk * (i % 2)); return [cx + k * Math.cos(a), y, cz + k * Math.sin(a)] }
    for (let j = 1; j < p.length; j++) for (let i = 0; i < n; i++) {
      const [r0, y0] = p[j - 1], [r1, y1] = p[j], s = dalam ? -1 : 1, g = (i2: number): V3 => { const a = (i2 / n) * 2 * Math.PI; return [s * Math.cos(a) * (y1 - y0), s * (r0 - r1), s * Math.sin(a) * (y1 - y0)] }, L = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l] }
      this.empat([P(r0, y0, i), P(r0, y0, i + 1), P(r1, y1, i + 1), P(r1, y1, i)], g(i + 0.5), typeof w === 'string' ? w : w(j), undefined, rusuk ? undefined : [L(g(i)), L(g(i + 1)), L(g(i + 1)), L(g(i))])
    }
  }
  /** mahkota gerigi berbentuk daun sepanjang garis dari a ke b (x, z) menghadap n */
  gerigi(a: V2, b: V2, y: number, t: number, jarak: number, n: V3, w: Warna) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(2, Math.round(l / jarak)), D: V2[] = [[-0.5, 0], [0.5, 0], [0.5, 0.3], [0.28, 0.42], [0.4, 0.66], [0, 1], [-0.4, 0.66], [-0.28, 0.42], [-0.5, 0.3]]
    const at = (u: number, v: number): V3 => [a[0] + ((b[0] - a[0]) * u) / m, y + v * t, a[1] + ((b[1] - a[1]) * u) / m], balik: V3 = [-n[0], 0, -n[2]]
    if (this.r === 2) return
    for (let i = 0; i < m; i++) { const L = D.map(([x, v]) => at(i + 0.5 + x, v)), c = at(i + 0.5, 0.35); for (let k = 0; k < L.length; k++) for (const q of [n, balik]) this.segitiga([c, L[k], L[(k + 1) % L.length]], [this.polos, this.polos, this.polos], q, w) }
  }
}
type Dua = { gambar: THREE.BufferGeometry; nyala?: THREE.BufferGeometry }
const BAGI = [0, 0.16, 0.32, 0.48, 0.64, 0.8, 0.9, 1], JARANG = [0, 0.35, 0.7, 1]
/** garis lengkung sampai ke lantai: kaki kanan, lengkung, kaki kiri */
const pintu = (c: number, r: number, ys: number, puncak: number, bagi = BAGI): V2[] => [[r, 0] as V2, ...lancip(r, puncak - ys, ys, bagi), [-r, 0] as V2].map(([x, y]) => [x + c, y])
/** sisi dalam sebuah bukaan, dari z0 (muka) ke z1 (belakang) */
function tebal(q: Kumpul, l: V2[], c: V2, z0: number, z1: number, w: Warna) { for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]]; q.empat([[...a, z0], [...b, z0], [...b, z1], [...a, z1]], [c[0] - (a[0] + b[0]) / 2, c[1] - (a[1] + b[1]) / 2, 0], w) } }

export const QD = {
  /** dinding kiblat di bawah lengkung tengah: setengah lebar dan tinggi */ dinding: 5.45, dindingH: 12,
  /** mihrab: setengah lebar bingkai luar, bukaan bingkai, relung, awal dan puncak lengkungnya */ bingkai: 2.35, buka: 1.95, bukaH: 6.35, relung: 0.95, awal: 3.55, puncak: 4.95,
  /** relung buta di kiri kanan mihrab */ buta: { x: 3.85, r: 0.82, awal: 2.95, puncak: 4.05, r2: 0.55, awal2: 1.75, puncak2: 2.4 },
  /** mimbar: setengah lebar, panjang, tinggi lantai atas, tinggi atap */ mimbar: { half: 0.75, panjang: 3.5, lantai: 3.1, atap: 5.2, h: 7.6 },
  lampu: { gantung: -5.6, atas: -8.35, bawah: -9.25, r: [1.22, 1.85], tabung: 0.72 },
} as const

/** bidang kaligrafi hijau berbingkai emas; kosong bertanda sampai berkasnya diperiksa pemilik proyek */
function bidang(q: Kumpul, g: S, c: number, y0: number, w: number, h: number, ujung = false) {
  q.kotak(c - w / 2 - 0.05, c + w / 2 + 0.05, y0 - 0.05, y0 + h + 0.05, 0.02, 0.09, 'emas'); q.gambar(g, c - w / 2, c + w / 2, y0, y0 + h, 0.1)
  if (ujung) for (const s of [-1, 1]) { const x = c + s * (w / 2 + 0.05); q.rata(([[0, 0], [0.12, h * 0.12], [0.1, h * 0.32], [0.26, h * 0.5], [0.1, h * 0.68], [0.12, h * 0.88], [0, h]] as V2[]).map(([a, b]): V2 => [x + s * a, y0 + b]), 0.07, 'emas') }
}
function medali(q: Kumpul, g: 'medali' | 'medali2', c: number, y: number, r: number) {
  const n = 24, L = (k: number) => Array.from({ length: n }, (_, i): V2 => [c + k * Math.cos((i / n) * 2 * Math.PI), y + k * Math.sin((i / n) * 2 * Math.PI)]), a = L(r), b = L(r + 0.08)
  q.lukis(g, a, [c - r, c + r, y - r, y + r], 0.08); for (let i = 0; i < n; i++) { const j = (i + 1) % n; q.empat([[...a[i], 0.1], [...a[j], 0.1], [...b[j], 0.1], [...b[i], 0.1]], [0, 0, 1], 'emas'); q.empat([[...b[i], 0.02], [...b[j], 0.02], [...b[j], 0.1], [...b[i], 0.1]], [b[i][0] - c, b[i][1] - y, 0], 'emas') }
}

/** dinding kiblat di bawah lengkung tengah: mihrab berbingkai bertingkat, dua relung buta, sembilan bidang kaligrafi, dan bidang di kedua lengkung samping (`sisi` = jarak tengahnya) */
export function dindingKiblat(sisi: number): Dua {
  const q = new Kumpul(0), { dinding: D, dindingH: H, bingkai: B, buka: O, bukaH: T, buta: N } = QD
  const relung = (c: number) => pintu(c, N.r, N.awal, N.puncak).reverse()
  q.rata([[-D, 0], ...relung(-N.x), [-O, 0], [-O, T], [O, T], [O, 0], ...relung(N.x), [D, 0], [D, H], [-D, H]], 0, 'plester')
  for (const s of [-1, 1]) {
    const c = s * N.x, a = pintu(c, N.r, N.awal, N.puncak), b = pintu(c, N.r2, N.awal2, N.puncak2); tebal(q, a, [c, 1.8], 0, -0.16, 'ceruk')
    q.rata([...a, ...[...b].reverse()], -0.16, 'krem'); tebal(q, b, [c, 1], -0.16, -0.42, 'ceruk2'); q.rata(b, -0.42, 'ceruk')
  }
  // bingkai marmer: satu lapis menonjol, tiga lapis masuk
  const pasang = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => { for (const s of [-1, 1]) q.kotak(s > 0 ? x0 : -x1, s > 0 ? x1 : -x0, 0, y0, z0, z1, 'undak', 'marmer', false, true, 'bingkai'); q.kotak(-x1, x1, y0, y1, z0, z1, 'undak', 'marmer', true, true, 'bingkai') }
  pasang(O, B, T, T + 0.42, 0, 0.2); pasang(O - 0.13, O, T - 0.13, T, 0, 0.12)
  const L = [[O - 0.13, T - 0.13, 0.03], [O - 0.32, T - 0.36, -0.1], [O - 0.52, T - 0.6, -0.24]] as const
  L.forEach(([x, y, z], i) => { const x0 = (L[i + 1] ?? [O - 0.66, 0])[0], y0 = (L[i + 1] ?? [0, T - 0.76])[1]; pasang(x0, x, y0, y, z - 0.16, z) })
  const zb = -0.4, Xb = O - 0.66, Yb = T - 0.76, a = pintu(0, QD.relung, QD.awal, QD.puncak); q.berlubang('marmer', [[-Xb, 0], ...[...a].reverse(), [Xb, 0], [Xb, Yb], [-Xb, Yb]], [], zb, 'bingkai')
  // lantai relung, supaya pelataran di bawahnya tidak terlihat
  q.empat([[-O, 0.12, 0.05], [O, 0.12, 0.05], [O, 0.12, -1.5], [-O, 0.12, -1.5]], [0, 1, 0], 'ceruk')
  // lis marmer antara karpet dan dinding
  q.empat([[-D, 0.115, 0], [D, 0.115, 0], [D, 0.115, 0.42], [-D, 0.115, 0.42]], [0, 1, 0], 'ceruk')
  // relung setengah tabung, lalu setengah kubah yang mengikuti lengkung mukanya
  const n = 10, zc = zb - 0.02, P = (r: number, y: number, i: number): V3 => { const t = (i / n) * Math.PI; return [r * Math.cos(t), y, zc - r * Math.sin(t)] }, prof: V2[] = [[QD.relung, 0], [QD.relung, 0.9], ...lancip(QD.relung, QD.puncak - QD.awal, QD.awal, BAGI).slice(0, BAGI.length)]
  for (let j = 1; j < prof.length; j++) for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) * Math.PI; q.empat([P(...prof[j - 1], i), P(...prof[j - 1], i + 1), P(...prof[j], i + 1), P(...prof[j], i)], [-Math.cos(t), -0.2, Math.sin(t)], j === 1 ? 'ceruk2' : 'ceruk', undefined, [i, i + 1, i + 1, i].map((k): V3 => [-Math.cos((k / n) * Math.PI), 0, Math.sin((k / n) * Math.PI)])) }
  sarangTawon(q, ['putih', 'krem', 'teduh'], 0.12, Math.PI - 0.12, 3.15, 4.05, 9, 3, 0, 0.07, true, (u, v, d) => [(QD.relung - 0.01 - d) * Math.cos(u), v, zc - (QD.relung - 0.01 - d) * Math.sin(u)])
  for (const s of [-1, 1]) q.putar(s * 1.12, zb + 0.09, [[0.15, 0], [0.15, 0.18], [0.09, 0.3], [0.085, 3.2], [0.1, 3.24], [0.09, 3.3], [0.17, 3.55], [0.17, 3.62]], 8, 'putih')
  q.gambar('ukir', -Xb + 0.05, Xb - 0.05, Yb - 0.5, Yb - 0.14, zb + 0.01)
  // bidang kaligrafi dari atas ke bawah
  medali(q, 'medali', 0, 9.95, 0.62); bidang(q, 'panjang', 0, 8.45, 5.6, 0.62)
  q.rata([[-1.5, 9.12], [1.5, 9.12], [1.1, 9.2], [0.7, 9.22], [0.35, 9.36], [0, 9.4], [-0.35, 9.36], [-0.7, 9.22], [-1.1, 9.2]], 0.07, 'emas')
  bidang(q, 'panjang2', 0, 7.35, 4.5, 0.55, true); for (const s of [-1, 1]) { bidang(q, 'pendek', s * 3.62, 7.4, 1.2, 0.4, true); medali(q, 'medali2', s * 3.55, 6.1, 0.66); bidang(q, 'pendek', s * 3.75, 4.55, 1.25, 0.4, true) }
  for (const s of [-1, 1]) { const c = s * sisi; medali(q, 'medali2', c, 8.4, 0.75); bidang(q, 'panjang2', c, 6.4, 3.4, 0.45, true) }
  return { gambar: q.geometri() }
}

function mimbar(q: Kumpul) {
  const { half: w, panjang: L, lantai: F, atap: A } = QD.mimbar, r = q.r, zp = L - 0.55, zl = 1.2
  q.kotak(-w, w, 0, 0.25, 0, L, 'putih', 'marmer')
  // gapura pintu di depan: dua pilar, pintu ukir, bidang di atasnya, tritisan, dan mahkota
  for (const s of [-1, 1]) { q.kotak(s > 0 ? 0.42 : -w + 0.03, s > 0 ? w - 0.03 : -0.42, 0.25, 3.05, zp, L - 0.06, 'putih', undefined, false, false); if (r < 2) q.putar(s * 0.58, L - 0.03, [[0.1, 0.25], [0.1, 0.42], [0.06, 0.55], [0.055, 2.6], [0.12, 2.9], [0.12, 3.02]], r ? 5 : 8, 'putih') }
  q.gambar('pintu', -0.42, 0.42, 0.25, 3.05, L - 0.2); q.empat([[-0.42, 0.25, zp], [0.42, 0.25, zp], [0.42, 3.05, zp], [-0.42, 3.05, zp]], [0, 0, -1], 'kayuTua'); q.kotak(-w + 0.03, w - 0.03, 3.05, 3.68, zp, L - 0.04, 'putih'); q.gambar('ukir', -0.6, 0.6, 3.18, 3.56, L - 0.03)
  q.kotak(-w - 0.06, w + 0.06, 3.68, 3.8, zp - 0.05, L + 0.04, 'pelipit'); q.kotak(-w - 0.12, w + 0.12, 3.8, 3.95, zp - 0.1, L + 0.1, 'pelipit')
  for (const [a, b, n] of [[[-w - 0.1, L + 0.08], [w + 0.1, L + 0.08], [0, 0, 1]], [[-w - 0.1, zp - 0.08], [-w - 0.1, L + 0.08], [-1, 0, 0]], [[w + 0.1, zp - 0.08], [w + 0.1, L + 0.08], [1, 0, 0]]] as [V2, V2, V3][]) q.gerigi(a, b, 3.95, 0.26, 0.17, n, 'putih')
  // badan tangga: dinding miring berpanil di kedua sisi, pegangan kayu, dan pintu kecil di bawah lantai atas
  const y1 = 1.25, S: V2[] = [[0, 0.25], [zp, 0.25], [zp, y1], [zl, F + 0.72], [0, F + 0.72]], X = w - 0.09
  for (const s of [-1, 1]) for (const [x, n] of [[s * X, s], [s * (X - 0.12), -s]] as const) {
    q.pola('marmer', S, 0, 'putih', (z, y) => [x, y, z], [n, 0, 0])
    if (n !== s || r === 2) continue
    const g = (l: V2[], d: number, c: Warna) => { for (let i = 2; i < l.length; i++) q.segitiga([l[0], l[i - 1], l[i]].map(([z, y]): V3 => [s * (X + d), y, z]), [q.polos, q.polos, q.polos], [s, 0, 0], c) }, m = (F + 0.72 - y1) / (zp - zl), at = (z: number, t: number) => y1 + (zp - z) * m - t
    // bidang segitiga besar di bawah, deret kotak miring di sepanjang pegangan
    g([[zl + 0.12, 0.42], [zp - 0.14, 0.42], [zp - 0.14, at(zp - 0.14, 0.95)], [zl + 0.12, at(zl + 0.12, 0.95)]], 0.012, 'ceruk2'); g([[zl + 0.22, 0.52], [zp - 0.24, 0.52], [zp - 0.24, at(zp - 0.24, 1.08)], [zl + 0.22, at(zl + 0.22, 1.08)]], 0.022, 'krem')
    for (let i = 0; i < 4; i++) { const a = zl + 0.1 + (i * (zp - zl - 0.2)) / 4, b = a + (zp - zl - 0.2) / 4 - 0.07; g([[a, at(a, 0.8)], [b, at(b, 0.8)], [b, at(b, 0.16)], [a, at(a, 0.16)]], 0.012, 'ceruk2'); g([[a + 0.05, at(a + 0.05, 0.72)], [b - 0.05, at(b - 0.05, 0.72)], [b - 0.05, at(b - 0.05, 0.24)], [a + 0.05, at(a + 0.05, 0.24)]], 0.022, 'krem') }
    g([[0.28, 0.25], [0.92, 0.25], [0.92, 2.1], [0.8, 2.3], [0.6, 2.42], [0.4, 2.3], [0.28, 2.1]], 0.012, 'gelap'); g([[0.12, 2.75], [1.08, 2.75], [1.08, F + 0.6], [0.12, F + 0.6]], 0.012, 'ceruk2'); g([[0.18, 2.82], [1.02, 2.82], [1.02, F + 0.54], [0.18, F + 0.54]], 0.022, 'krem')
  }
  for (const s of [-1, 1]) { const x0 = s * (X - 0.14), x1 = s * (X + 0.02), a: V3 = [x0, y1, zp], b: V3 = [x1, y1, zp], c: V3 = [x1, F + 0.72, zl], d: V3 = [x0, F + 0.72, zl], t = (v: V3, k: number): V3 => [v[0], v[1] + k, v[2]]; q.empat([t(a, 0.09), t(b, 0.09), t(c, 0.09), t(d, 0.09)], [0, 1, 0.6], 'kayuTua'); q.empat([b, c, t(c, 0.09), t(b, 0.09)], [s, 0, 0], 'kayuTua'); q.empat([a, d, t(d, 0.09), t(a, 0.09)], [-s, 0, 0], 'kayuTua'); q.kotak(Math.min(x0, x1), Math.max(x0, x1), F + 0.72, F + 0.78, 0, zl, 'putih') }
  // anak tangga dan lantai atas
  const m = r ? 1 : 9, h = (F - 0.25) / m, e = (zp - zl) / m; for (let i = 0; i < m; i++) { const z = zp - i * e, y = 0.25 + i * h; if (r) q.empat([[-X, 0.25, zp], [X, 0.25, zp], [X, F, zl], [-X, F, zl]], [0, 1, 0.5], 'krem'); else { q.empat([[-X, y, z], [X, y, z], [X, y + h, z], [-X, y + h, z]], [0, 0, 1], 'krem'); q.empat([[-X, y + h, z], [X, y + h, z], [X, y + h, z - e], [-X, y + h, z - e]], [0, 1, 0], 'putih') } }
  q.empat([[-X, F, zl], [X, F, zl], [X, F, 0], [-X, F, 0]], [0, 1, 0], 'putih')
  // empat tiang, lengkung bergerigi, atap, dan kubah bawang berusuk
  for (const x of [-0.58, 0.58]) for (const z of [0.12, 1.08]) q.putar(x, z, [[0.12, F + 0.76], [0.12, F + 0.9], [0.06, F + 1.02], [0.055, A - 0.5], [0.12, A - 0.28], [0.12, A - 0.2]], r === 2 ? 4 : r ? 5 : 8, 'putih')
  const busur = (a: number, b: number): V2[] => { const k = 6, o: V2[] = [[a, A], [a, A - 0.42]]; for (let i = 1; i < k * 2; i++) { const t = i / (k * 2); o.push([a + (b - a) * t, A - 0.4 + 0.34 * Math.sin(Math.PI * t) - (i % 2 ? 0.05 : 0)]) } return [...o, [b, A - 0.42], [b, A]] }
  for (const z of [0.05, 1.15]) for (const n of [1, -1] as const) q.rata(busur(-0.62, 0.62), z + n * 0.03, 'putih', n)
  for (const x of [-0.65, 0.65]) for (const n of [1, -1]) { const l = busur(0.05, 1.15); for (const t of THREE.ShapeUtils.triangulateShape(l.map(([a, b]) => new THREE.Vector2(a, b)), [])) q.segitiga(t.map((i): V3 => [x + n * 0.03, l[i][1], l[i][0]]), [q.polos, q.polos, q.polos], [n, 0, 0], 'putih') }
  q.kotak(-0.76, 0.76, A, A + 0.14, -0.02, 1.3, 'putih'); for (const [a, b, n] of [[[-0.75, 1.28], [0.75, 1.28], [0, 0, 1]], [[-0.75, 0], [-0.75, 1.28], [-1, 0, 0]], [[0.75, 0], [0.75, 1.28], [1, 0, 0]]] as [V2, V2, V3][]) q.gerigi(a, b, A + 0.14, 0.2, 0.16, n, 'putih')
  const c = 0.62, y = A + 0.14; q.putar(0, c, [[0.4, y], [0.4, y + 0.1], [0.27, y + 0.24], [0.3, y + 0.38], [0.44, y + 0.62], [0.5, y + 0.9], [0.44, y + 1.18], [0.25, y + 1.42], [0.07, y + 1.56]], r === 2 ? 8 : r ? 12 : 24, 'putih', 0.13)
  q.putar(0, c, [[0.05, y + 1.54], [0.08, y + 1.62], [0.03, y + 1.7], [0.07, y + 1.78], [0.015, y + 1.88]], 6, 'emas')
  // bulan sabit
  const k = 10, R = (a: number, s: number): V3 => [s * Math.cos(a), y + 2 + s * Math.sin(a), c]; for (let i = 0; i < k; i++) { const u = Math.PI * (0.62 + (1.76 * i) / k), v = Math.PI * (0.62 + (1.76 * (i + 1)) / k); for (const n of [1, -1]) q.empat([R(u, 0.08), R(v, 0.08), R(v, 0.115), R(u, 0.115)], [0, 0, n], 'emas') }
}

/** lampu gantung dua lingkaran berpita kerawang dengan tabung kaca, dan kipas di tengahnya. `rendah`: gantungannya pendek dan tanpa kipas, untuk di bawah balkon */
function lampu(q: Kumpul, c: Kumpul, rendah: boolean) {
  const { gantung: G, atas, bawah, r: [R1, R2], tabung } = QD.lampu, r = q.r, y1 = rendah ? -0.62 : atas, y2 = rendah ? -1.35 : bawah, hub = rendah ? 0 : G, n = [28, 16, 8][r]
  const cincin = (R: number, y: number, banyak: number) => {
    const t = 0.26, uv = (i: number): [number, number, number, number] => { const a = uvSat('pita', (i % 4) / 4, 0), b = uvSat('pita', (i % 4) / 4 + 0.25, 1); return [a[0], a[1], b[0], b[1]] }, P = (k: number, h: number, i: number): V3 => { const a = (i / n) * 2 * Math.PI; return [k * Math.cos(a), h, k * Math.sin(a)] }
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * 2 * Math.PI, m: V3 = [Math.cos(a), 0, Math.sin(a)]
      for (const [k, s] of [[R, 1], [R - 0.04, -1]] as const) q.empat([P(k, y, i), P(k, y, i + 1), P(k, y + t, i + 1), P(k, y + t, i)], [s * m[0], 0, s * m[2]], 'polos', uv(i))
      // piringan menyala di bawah pitanya
      c.empat([P(R - 0.02, y + 0.03, i), P(R - 0.02, y + 0.03, i + 1), P(R - 0.24, y + 0.03, i + 1), P(R - 0.24, y + 0.03, i)], [0, -1, 0], 'kaca')
    }
    if (r === 2) { c.putar(0, 0, [[R - 0.16, y - tabung], [R - 0.02, y]], n, 'kaca'); return }
    const s = r ? 4 : 6; for (let i = 0; i < banyak; i++) { const a = ((i + 0.5) / banyak) * 2 * Math.PI, x = (R - 0.11) * Math.cos(a), z = (R - 0.11) * Math.sin(a), b = 0.075; c.putar(x, z, r ? [[0.01, y - tabung], [b, y - tabung * 0.8], [b, y]] : [[0.005, y - tabung], [b * 0.7, y - tabung * 0.93], [b, y - tabung * 0.76], [b, y - 0.06], [b * 0.55, y]], s, 'kaca') }
  }
  cincin(R1, y1, r ? 9 : 16); cincin(R2, y2, r ? 13 : 24)
  const tali = (a: V3, b: V3, t: number) => { const d = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(d[0], d[1]) || 1, s: V3 = l > 0.01 ? [(-d[1] / l) * t, 0, (d[0] / l) * t] : [t, 0, 0]; for (const k of [1, -1]) q.empat([[a[0] - s[0], a[1], a[2] - s[2]], [a[0] + s[0], a[1], a[2] + s[2]], [b[0] + s[0], b[1], b[2] + s[2]], [b[0] - s[0], b[1], b[2] - s[2]]], [k * d[0], 0.5 * k, k * d[1]], 'perunggu') }
  if (r < 2) { const m = r ? 4 : 10; for (let i = 0; i < m; i++) { const a = (i / m) * 2 * Math.PI, k = [Math.cos(a), Math.sin(a)]; tali([0.06 * k[0], hub - (rendah ? 0 : 0.5), 0.06 * k[1]], [(R1 - 0.02) * k[0], y1 + 0.26, (R1 - 0.02) * k[1]], 0.012); if (i % 2 === 0) tali([(R1 - 0.02) * k[0], y1, (R1 - 0.02) * k[1]], [(R2 - 0.02) * k[0], y2 + 0.26, (R2 - 0.02) * k[1]], 0.012) } }
  if (rendah) return
  q.putar(0, 0, [[0.025, hub], [0.025, 0]], r ? 3 : 5, 'perunggu'); q.putar(0, 0, [[0.03, hub - 0.75], [0.12, hub - 0.6], [0.16, hub - 0.3], [0.1, hub], [0.18, hub + 0.05], [0.03, hub + 0.1]], r ? 5 : 10, 'perunggu')
  if (r === 2) return
  const yk = bawah - 0.05; q.putar(0, 0, [[0.02, yk + 0.3], [0.02, hub - 0.7]], 4, 'perunggu'); q.putar(0, 0, [[0.05, yk - 0.14], [0.17, yk - 0.08], [0.2, yk + 0.04], [0.11, yk + 0.1], [0.11, yk + 0.34], [0.02, yk + 0.36]], r ? 6 : 12, 'kipas')
  for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * Math.PI + 0.5, u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]], P = (l: number, s: number, y: number): V3 => [u[0] * l + v[0] * s, y, u[1] * l + v[1] * s]; for (const k of [1, -1]) q.empat([P(0.18, -0.06, yk - 0.01), P(0.95, -0.09, yk - 0.02), P(0.95, 0.09, yk + 0.02), P(0.18, 0.06, yk + 0.01)], [0, k, 0], 'kipas') }
}

function lemari(q: Kumpul) {
  const { lebar, h, tebal: t } = LEMARI, w = lebar / 2
  q.kotak(-w, w, 0, 0.14, 0, t, 'kayuTua'); q.kotak(-w + 0.02, w - 0.02, 0.14, h - 0.24, 0, t - 0.04, 'kayu', 'lemari', false, false); q.kotak(-w, w, h - 0.3, h - 0.2, 0, t + 0.02, 'kayuTua'); if (q.r < 2) q.gerigi([-w, t - 0.02], [w, t - 0.02], h - 0.2, 0.24, 0.17, [0, 0, 1], 'kayu')
  if (q.r) return
  for (const x of [-w + 0.03, w - 0.13]) q.kotak(x, x + 0.1, 0.14, h - 0.3, t - 0.05, t, 'kayu', undefined, false, false)
  q.kotak(-w + 0.13, w - 0.13, 2.02, 2.09, t - 0.05, t - 0.01, 'kayuTua'); q.kotak(-w + 0.13, w - 0.13, 0.78, 0.86, t - 0.05, t + 0.02, 'kayuTua')
}
/** satu petak pagar balkon di antara dua tiang, menghadap halaman */
function balkon(q: Kumpul) {
  const w = QUBA_BAY / 2 - QUBA_PIER + 0.02, y = BALKON.y1, t = y + BALKON.pagar
  q.kotak(-w, w, BALKON.y0 - 0.12, y, -0.1, 0.12, 'putih', undefined, true, true); q.kotak(-w, w, y, t, -0.02, 0.06, 'kayu', 'balkon', false, false); q.empat([[-w, y, -0.02], [w, y, -0.02], [w, t, -0.02], [-w, t, -0.02]], [0, 0, -1], 'kayu'); q.kotak(-w, w, t, t + 0.09, -0.06, 0.1, 'kayuTua')
}
/** langit-langit kubah besar di atas jendelanya, sedikit di dalam kubah polosnya: [jari-jari, tinggi] dari berkas model dikurangi 7 cm */
const KUBAH_DALAM: Record<'qd_kubah_besar' | 'qd_kubah_utama', V2[]> = {
  qd_kubah_besar: [[4.99, 14], [4.71, 14.85], [4.3, 15.62], [3.79, 16.31], [3.17, 16.9], [2.45, 17.37], [1.7, 17.68], [0.85, 17.85], [0, 17.9]],
  qd_kubah_utama: [[5.01, 19.2], [4.94, 19.76], [4.74, 20.56], [4.35, 21.37], [3.86, 22.11], [3.25, 22.76], [2.53, 23.23], [1.72, 23.64], [0.85, 23.82], [0, 23.87]],
}
function langit(q: Kumpul, p: V2[]) {
  const n = [32, 20, 12][q.r], L = p.filter((_, i) => q.r < 2 || i % 2 === 0 || i === p.length - 1), jumlah = L.map((_, i) => L.slice(0, i + 1).reduce((s, v, k) => (k ? s + Math.hypot(v[0] - L[k - 1][0], v[1] - L[k - 1][1]) : 0), 0)), semua = jumlah[jumlah.length - 1]
  const P = (j: number, i: number): V3 => { const a = (i / n) * 2 * Math.PI; return [L[j][0] * Math.cos(a), L[j][1], L[j][0] * Math.sin(a)] }, T = (j: number, i: number): V2 => { const a = (i / n) * 2 * Math.PI, k = 0.5 * (1 - jumlah[j] / semua); return uvSat('kubah', 0.5 + k * Math.cos(a), 0.5 + k * Math.sin(a)) }
  for (let j = 1; j < L.length; j++) for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 2 * Math.PI, m: V3 = [-Math.cos(a), -0.6, -Math.sin(a)]; q.segitiga([P(j - 1, i), P(j - 1, i + 1), P(j, i + 1)], [T(j - 1, i), T(j - 1, i + 1), T(j, i + 1)], m); q.segitiga([P(j - 1, i), P(j, i + 1), P(j, i)], [T(j - 1, i), T(j, i + 1), T(j, i)], m) }
}

export type QdName = 'qd_mimbar' | 'qd_lampu' | 'qd_lampu_rendah' | 'qd_lemari' | 'qd_balkon' | 'qd_kubah_besar' | 'qd_kubah_utama'
export const NAMA_QD: QdName[] = ['qd_mimbar', 'qd_lampu', 'qd_lampu_rendah', 'qd_lemari', 'qd_balkon', 'qd_kubah_besar', 'qd_kubah_utama']
export function bentukQuba(n: QdName, r: Tingkat): Dua {
  const q = new Kumpul(r), c = new Kumpul(r)
  if (n === 'qd_mimbar') mimbar(q); else if (n === 'qd_lampu') lampu(q, c, false); else if (n === 'qd_lampu_rendah') lampu(q, c, true); else if (n === 'qd_lemari') lemari(q); else if (n === 'qd_balkon') balkon(q); else langit(q, KUBAH_DALAM[n])
  return { gambar: q.geometri(), ...(c.pos.length && { nyala: c.geometri() }) }
}
