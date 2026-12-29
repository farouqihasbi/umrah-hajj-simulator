import * as THREE from 'three'
import type { Pt } from '../../config/haram'
import { BELOKAN, BLOK, DINDING_TENGAH, GEDUNG, HALAMAN, HELIPAD, JEMBATAN, KIPAS, POROS, SAYAP, TANGGA_UTARA, TEPI_UTARA, UNDAK, bagianKipas, batasKipas, susunanBaris, undakR, undakY } from '../../config/kompleksUtara'
import { kutub } from '../../config/perluasanDasar'

/** Bentuk kompleks bertingkat di utara Perluasan Raja Abdullah (config/kompleksUtara.ts), digambar sendiri. Tiap bagian menjadi satu geometri dinding dan satu geometri kaca */
export type V3 = [number, number, number]
const WARNA = { krem: '#d9cfb6', terang: '#ebe5d6', putih: '#efece3', gelap: '#8f8a7e', selang: '#8d7f6c', pita: '#a08a78', lantai: '#e8e5dc', hijau: '#1f6a4e', hijauTua: '#185441', biru: '#7f95cf', garis: '#f4f4f0', kaca: '#1f2a2c', kacaBiru: '#46658a', kacaHijau: '#1d6b4b', kisi: '#77766f', batu: '#8d98a8', batuMuda: '#a3acb8', batuTua: '#77839a', mawar: '#c2a08c', kayu: '#7d3d1f', teralis: '#2e2820', genteng: '#3f9a72', gentengTua: '#2f7f5d', emas: '#c9983a', pijak: '#b8b4aa' } as const
export type Warna = keyof typeof WARNA
const C = Object.fromEntries(Object.entries(WARNA).map(([k, v]) => [k, new THREE.Color(v)])) as Record<Warna, THREE.Color>

/** bentuk sederhana untuk kualitas rendah; hanya berlaku selama `bagianUtara` berjalan */
let HEMAT = false
export class Badan {
  pos: number[] = []; warna: number[] = []
  /** segi empat p-q-r-t; `n` = arah luar, menentukan urutan titiknya */
  muka(p: V3, q: V3, r: V3, t: V3, n: V3, c: Warna) {
    // dari kedua diagonalnya, jadi tetap benar bila dua titiknya berimpit
    const a = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], b = [t[0] - q[0], t[1] - q[1], t[2] - q[2]], x = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
    if (x[0] * n[0] + x[1] * n[1] + x[2] * n[2] > 0) this.pos.push(...p, ...q, ...r, ...p, ...r, ...t); else this.pos.push(...p, ...r, ...q, ...p, ...t, ...r)
    const w = C[c]; for (let i = 0; i < 6; i++) this.warna.push(w.r, w.g, w.b)
  }
  geometri() { const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)).setAttribute('color', new THREE.Float32BufferAttribute(this.warna, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); return g }
}
export interface Bagian { badan: Badan; kaca: Badan }
export const baru = (): Bagian => ({ badan: new Badan(), kaca: new Badan() })
const d3 = (p: Pt, y: number): V3 => [p[0], y, p[1]]

/** bidang tegak dari A ke B (dilihat dari luar), dengan sumbu sendiri: t sepanjang dinding, y tinggi, d keluar (+) atau masuk (−) */
class Dinding {
  L: number; private u: Pt; private n: Pt
  constructor(private b: Bagian, private A: Pt, B: Pt, luar: Pt) {
    this.L = Math.hypot(B[0] - A[0], B[1] - A[1]); this.u = [(B[0] - A[0]) / this.L, (B[1] - A[1]) / this.L]
    const m: Pt = [-this.u[1], this.u[0]]; this.n = m[0] * luar[0] + m[1] * luar[1] > 0 ? m : [-m[0], -m[1]]
  }
  p(t: number, y: number, d = 0): V3 { return [this.A[0] + this.u[0] * t + this.n[0] * d, y, this.A[1] + this.u[1] * t + this.n[1] * d] }
  private get N(): V3 { return [this.n[0], 0, this.n[1]] }
  bidang(t0: number, t1: number, y0: number, y1: number, d: number, c: Warna, kaca = false) { (kaca ? this.b.kaca : this.b.badan).muka(this.p(t0, y0, d), this.p(t1, y0, d), this.p(t1, y1, d), this.p(t0, y1, d), this.N, c) }
  /** lis tipis di puncak dinding: hanya muka depan, bawah dan atas */
  lis(t0: number, t1: number, y0: number, y1: number, d: number, c: Warna) {
    this.bidang(t0, t1, y0, y1, d, c); this.b.badan.muka(this.p(t0, y1, -0.15), this.p(t1, y1, -0.15), this.p(t1, y1, d), this.p(t0, y1, d), [0, 1, 0], c)
  }
  /** balok menempel di dinding, tanpa muka belakang */
  balok(t0: number, t1: number, y0: number, y1: number, d0: number, d1: number, c: Warna) {
    const q = this.b.badan, U: V3 = [this.u[0], 0, this.u[1]], V: V3 = [-U[0], 0, -U[2]]
    this.bidang(t0, t1, y0, y1, d1, c)
    if (HEMAT) return
    q.muka(this.p(t0, y1, d0), this.p(t1, y1, d0), this.p(t1, y1, d1), this.p(t0, y1, d1), [0, 1, 0], c); q.muka(this.p(t0, y0, d0), this.p(t1, y0, d0), this.p(t1, y0, d1), this.p(t0, y0, d1), [0, -1, 0], c)
    q.muka(this.p(t0, y0, d0), this.p(t0, y0, d1), this.p(t0, y1, d1), this.p(t0, y1, d0), V, c); q.muka(this.p(t1, y0, d0), this.p(t1, y0, d1), this.p(t1, y1, d1), this.p(t1, y1, d0), U, c)
  }
  /** bukaan persegi masuk sedalam `m`, berisi kaca */
  jendela(t0: number, t1: number, y0: number, y1: number, a0: number, a1: number, b0: number, b1: number, m: number, c: Warna, k: Warna) {
    if (HEMAT) { this.bidang(t0, t1, y0, y1, 0, c); this.bidang(a0, a1, b0, b1, 0.04, k, true); return }
    this.bidang(t0, t1, y0, b0, 0, c); this.bidang(t0, t1, b1, y1, 0, c); this.bidang(t0, a0, b0, b1, 0, c); this.bidang(a1, t1, b0, b1, 0, c)
    const q = this.b.badan, U: V3 = [this.u[0], 0, this.u[1]], V: V3 = [-U[0], 0, -U[2]]
    q.muka(this.p(a0, b0), this.p(a0, b0, -m), this.p(a0, b1, -m), this.p(a0, b1), U, 'gelap'); q.muka(this.p(a1, b0), this.p(a1, b0, -m), this.p(a1, b1, -m), this.p(a1, b1), V, 'gelap')
    q.muka(this.p(a0, b0), this.p(a1, b0), this.p(a1, b0, -m), this.p(a0, b0, -m), [0, 1, 0], 'terang'); q.muka(this.p(a0, b1), this.p(a1, b1), this.p(a1, b1, -m), this.p(a0, b1, -m), [0, -1, 0], 'gelap')
    this.bidang(a0, a1, b0, b1, -m, k, true)
  }
  /** satu lengkung lancip di tengah ruas: `w` lebar bukaan, `s` awal lengkung, `h` puncak, `m` dalam; `isi` kaca, atau tembus bila kosong. `selang` = batu gelap-terang */
  lengkung(t0: number, t1: number, y0: number, y1: number, w: number, dasar: number, s: number, h: number, m: number, c: Warna, isi: Warna | null, selang = false, ruas = 4) {
    if (HEMAT) { ruas = 2; if (isi) { const x = (t0 + t1) / 2, a = this.p(x - w / 2, s, 0.04), b = this.p(x + w / 2, s, 0.04), t = this.p(x, h, 0.04); this.bidang(t0, t1, y0, y1, 0, c); this.bidang(x - w / 2, x + w / 2, dasar, s, 0.04, isi, true); this.b.kaca.muka(a, b, t, t, this.N, isi); return } }
    const cx = (t0 + t1) / 2, r = w / 2, q = this.b.badan, U: V3 = [this.u[0], 0, this.u[1]], V: V3 = [-U[0], 0, -U[2]]
    const kiri = Array.from({ length: ruas + 1 }, (_, i): [number, number] => { const t = (i / ruas) * Math.acos(0.3 / 1.3), H = Math.sqrt(1.6); return [-(1.3 * Math.cos(t) - 0.3) * r, (1.3 * Math.sin(t) * (h - s)) / H] })
    const L = [...kiri, ...kiri.slice(0, -1).reverse().map(([x, y]): [number, number] => [-x, y])].map(([x, y]): [number, number] => [cx + x, s + y])
    if (dasar > y0) this.bidang(cx - r, cx + r, y0, dasar, 0, c)
    this.bidang(t0, cx - r, y0, y1, 0, c); this.bidang(cx + r, t1, y0, y1, 0, c)
    q.muka(this.p(cx - r, dasar), this.p(cx - r, dasar, -m), this.p(cx - r, s, -m), this.p(cx - r, s), U, 'gelap'); q.muka(this.p(cx + r, dasar), this.p(cx + r, dasar, -m), this.p(cx + r, s, -m), this.p(cx + r, s), V, 'gelap')
    if (isi) this.bidang(cx - r, cx + r, dasar, s, -m, isi, true)
    for (let i = 1; i < L.length; i++) {
      const [a, b] = [L[i - 1], L[i]], k = 1.14, o = (e: [number, number]): [number, number] => [cx + (e[0] - cx) * k, s + (e[1] - s) * k + 0.02], [P, Q] = [o(a), o(b)]
      q.muka(this.p(a[0], a[1]), this.p(b[0], b[1]), this.p(b[0], y1), this.p(a[0], y1), this.N, c)
      q.muka(this.p(a[0], a[1]), this.p(b[0], b[1]), this.p(b[0], b[1], -m), this.p(a[0], a[1], -m), [(cx - (a[0] + b[0]) / 2) * U[0], -1, (cx - (a[0] + b[0]) / 2) * U[2]], 'gelap')
      if (selang) q.muka(this.p(a[0], a[1], 0.05), this.p(b[0], b[1], 0.05), this.p(Q[0], Q[1], 0.05), this.p(P[0], P[1], 0.05), this.N, i % 2 ? 'selang' : 'terang')
      if (isi) this.b.kaca.muka(this.p(a[0], s, -m), this.p(b[0], s, -m), this.p(b[0], b[1], -m), this.p(a[0], a[1], -m), this.N, isi)
    }
  }
}
/** pelat datar dari empat titik denah */
const datar = (b: Bagian, P: [Pt, Pt, Pt, Pt], y: number, c: Warna, naik = true) => b.badan.muka(d3(P[0], y), d3(P[1], y), d3(P[2], y), d3(P[3], y), [0, naik ? 1 : -1, 0], c)
const ruas = (x0: number, x1: number, lebar: number) => { const n = Math.max(1, Math.round((x1 - x0) / lebar)); return Array.from({ length: n }, (_, i): [number, number] => [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n]) }
/** arah ke Ka'bah di sudut `a` */
const keKabah = (a: number): Pt => { const p = kutub(1, a); return [-p[0], -p[1]] }
/** arah ke barat (+s) di sudut `a` */
const keBarat = (a: number): Pt => { const p = kutub(0, a, 1); return p }
const balik = (p: Pt): Pt => [-p[0], -p[1]]
/** empat dinding persegi panjang di kerangka radial: [dinding, sisi] dengan sisi k = ke Ka'bah, u = utara, b = barat, t = timur */
const empat = (b: Bagian, a: number, r0: number, r1: number, h: number, s = 0): Record<'k' | 'u' | 'b' | 't', Dinding> => ({
  k: new Dinding(b, kutub(r0, a, s - h), kutub(r0, a, s + h), keKabah(a)), u: new Dinding(b, kutub(r1, a, s - h), kutub(r1, a, s + h), balik(keKabah(a))),
  b: new Dinding(b, kutub(r0, a, s + h), kutub(r1, a, s + h), keBarat(a)), t: new Dinding(b, kutub(r0, a, s - h), kutub(r1, a, s - h), balik(keBarat(a))),
})
const alas = (a: number, r0: number, r1: number, h: number): [Pt, Pt, Pt, Pt] => [kutub(r0, a, -h), kutub(r0, a, h), kutub(r1, a, h), kutub(r1, a, -h)]
const polos = (b: Bagian, a: number, r0: number, r1: number, h: number, y0: number, y1: number, c: Warna, atap: Warna = c) => { const E = empat(b, a, r0, r1, h); for (const w of Object.values(E)) w.bidang(0, w.L, y0, y1, 0, c); datar(b, alas(a, r0, r1, h), y1, atap); return E }

/** jembatan beratap hijau di poros `a`: di atas pilar, berlengkung kaca biru di kedua sisi */
export function jembatan(a: number): Bagian {
  const b = baru(), J = JEMBATAN, E = empat(b, a, J.r0, J.r1, J.half), w = (J.r1 - J.r0 - 2 * J.pilar) / J.n
  for (const s of [E.b, E.t]) {
    for (let i = 0; i < J.n; i++) s.lengkung(J.pilar + i * w, J.pilar + (i + 1) * w, J.bawah, J.atas, w - 3.4, 11.6, 16.8, 21.8, 0.7, 'krem', 'kacaBiru', true)
    for (const [t0, t1] of [[0, J.pilar], [s.L - J.pilar, s.L]]) s.bidang(t0, t1, J.bawah, J.atas, 0, 'krem')
    for (const [y0, y1, d] of [[J.bawah, J.bawah + 0.7, 0.25], [22.6, 23, 0.15], [J.atas - 0.7, J.atas, 0.35]]) s.balok(0, s.L, y0, y1, 0, d, 'terang')
    for (let i = 0; i <= J.n; i++) s.balok(J.pilar + i * w - 0.55, J.pilar + i * w + 0.55, J.bawah + 0.7, 22.6, 0, 0.2, 'terang')
  }
  datar(b, alas(a, J.r0, J.r1, J.half), J.bawah, 'gelap', false); datar(b, alas(a, J.r0, J.r1, J.half), J.atas, 'lantai')
  // pilar berselang gelap-terang, beralas gelap
  for (let i = 0; i <= J.n; i++) for (const k of [-1, 1]) {
    const r = J.r0 + J.pilar + i * w, P = empat(b, a, r - J.pilar, r + J.pilar, J.tebalPilar, k * (J.half - J.tebalPilar))
    for (const q of Object.values(P)) { q.bidang(0, q.L, 1.3, J.bawah, 0, 'krem'); q.balok(-0.12, q.L + 0.12, 0, 1.3, 0, 0.12, 'gelap'); for (const y of [2.6, 4.4, 6.2]) q.bidang(0, q.L, y, y + 0.8, 0.02, 'selang') }
  }
  // atap pelana hijau di atas deret tiang
  const h = J.half + 0.6, r0 = J.r0 + 2, r1 = J.r1 + 6, kaki = J.atas + 2.6, W = keBarat(a)
  for (const k of [-1, 1]) {
    const e = [kutub(r0, a, k * h), kutub(r1, a, k * h)], t = [kutub(r0, a), kutub(r1, a)]
    b.badan.muka(d3(e[0], kaki), d3(e[1], kaki), d3(t[1], J.bubung), d3(t[0], J.bubung), [W[0] * k * 0.4, 1, W[1] * k * 0.4], 'hijau')
    b.badan.muka(d3(e[0], kaki), d3(e[1], kaki), d3(t[1], J.bubung), d3(t[0], J.bubung), [-W[0] * k * 0.4, -1, -W[1] * k * 0.4], 'hijauTua')
    const s = new Dinding(b, kutub(r0, a, k * h), kutub(r1, a, k * h), k > 0 ? W : balik(W)); s.balok(0, s.L, kaki - 0.45, kaki, -0.3, 0.06, 'hijauTua')
    for (let i = 0; i <= J.n * 2; i++) { const t0 = (s.L - 6) * (i / (J.n * 2)); s.balok(t0, t0 + 0.35, J.atas, kaki - 0.45, -0.7, -0.35, 'hijauTua') }
  }
  for (const [r, n] of [[r0, keKabah(a)], [r1, balik(keKabah(a))]] as const) b.badan.muka(d3(kutub(r, a, -h), kaki), d3(kutub(r, a, h), kaki), d3(kutub(r, a), J.bubung), d3(kutub(r, a), J.bubung), [n[0], 0, n[1]], 'hijauTua')
  return b
}
/** dinding putih berjendela hijau; `mulai` tinggi baris jendela pertama */
function jendelaHijau(w: Dinding, t0: number, t1: number, mulai: number, atas: number) {
  for (const [p, q] of ruas(t0, t1, 5.6)) {
    const c = (p + q) / 2
    for (let y = mulai; y + 4.4 < atas - 4; y += 4.7) { w.bidang(c - 1.45, c + 1.45, y - 0.15, y + 3.15, 0.05, 'krem'); w.bidang(c - 1.2, c + 1.2, y, y + 3, 0.09, 'kacaHijau', true) }
    w.bidang(c - 1.6, c + 1.6, atas - 3, atas - 1.9, 0.06, 'kaca', true)
  }
  w.balok(t0, t1, atas - 0.7, atas, 0, 0.3, 'terang')
}
/** gedung layanan radial di poros ke-`i`, dengan kepala berhelipad di dua poros tengah */
export function gedung(i: number): Bagian {
  const b = baru(), a = POROS[i], G = GEDUNG, luar: 't' | 'b' | null = i === 0 ? 't' : i === 3 ? 'b' : null
  const K = polos(b, a, G.r0, G.kepala, G.halfKepala, G.dasar, G.h, 'putih', 'lantai'), B = polos(b, a, G.kepala, luar ? BELOKAN.r0 : G.r1, G.half, 0, G.h, 'putih', 'lantai')
  for (const k of ['k', 'b', 't'] as const) {
    const w = K[k]
    for (const [p, q] of ruas(0, w.L, 8.4)) w.lengkung(p, q, 0, G.dasar, q - p - 2.6, 0, 8.6, 13.2, 1.1, 'krem', 'kacaBiru', true)
    w.balok(-0.3, w.L + 0.3, G.dasar - 1.1, G.dasar, 0, 0.5, 'terang'); w.balok(-0.15, w.L + 0.15, 0, 1.1, 0, 0.15, 'gelap'); jendelaHijau(w, 1, w.L - 1, G.dasar + 2.2, G.h)
  }
  for (const k of ['b', 't'] as const) jendelaHijau(B[k], 2, B[k].L, k === luar ? 6 : G.dasar + 2.2, G.h)
  if (luar) {
    // belokan ke arah dalam: blok melintang di belakang leher, lengan sempit ke belakang, dan pengisi di antara lengan dan sisi luarnya
    const L = BELOKAN, S = SAYAP, n1 = luar === 'b' ? 1 : -1, dlm = luar === 'b' ? ('t' as const) : ('b' as const), timur = i === 0
    /** kotak dari `s0` sampai `s1` (jarak ke arah luar dari poros), dengan muka yang disebut saja */
    const kotak = (r0: number, r1: number, s0: number, s1: number, y1: number, muka: ('k' | 'u' | 'b' | 't')[], dasar: ('k' | 'u' | 'b' | 't')[], atap: Warna) => {
      const W = empat(b, a, r0, r1, (s1 - s0) / 2, (n1 * (s0 + s1)) / 2)
      for (const q of muka) {
        const w = W[q], d = dasar.includes(q); w.bidang(0, w.L, d ? G.dasar : 0, y1, 0, y1 === G.h ? 'putih' : 'krem')
        if (d) { for (const [p, t] of ruas(0, w.L, 8.4)) w.lengkung(p, t, 0, G.dasar, t - p - 2.6, 0, 8.6, 13.2, 1.1, 'krem', 'kacaBiru', true); w.balok(-0.3, w.L + 0.3, G.dasar - 1.1, G.dasar, 0, 0.5, 'terang'); w.balok(-0.15, w.L + 0.15, 0, 1.1, 0, 0.15, 'gelap') }
        jendelaHijau(w, 1, w.L - 1, d ? G.dasar + 2.2 : q === luar || q === 'u' ? L.rendah + 1.5 : 25, y1)
      }
      datar(b, [kutub(r0, a, n1 * s0), kutub(r0, a, n1 * s1), kutub(r1, a, n1 * s1), kutub(r1, a, n1 * s0)], y1, atap)
    }
    kotak(L.r0, L.r1, -L.dalam, G.half, G.h, ['k', dlm, ...(timur ? [] : ['u' as const]), luar], [luar], 'lantai')
    kotak(L.r1, G.r1, -L.dalam, L.lengan - L.dalam, G.h, [dlm, 'u', ...(timur ? [] : [luar])], ['u'], 'lantai')
    if (timur) kotak(S.r0, S.r1, L.lengan - L.dalam, G.half + S.lebar, G.h, ['k', 'u', luar], ['u', luar], 'lantai')
    else {
      // sisi barat: atap rendah berwarna krem, dengan satu bagian yang lebih rendah lagi di tepi luarnya
      kotak(L.r1, G.r1, L.lengan - L.dalam, 0, L.rendah, ['u', luar], ['u'], 'krem'); kotak(L.r1 + 8, G.r1 - 10, 0, G.half, L.rendah - 6, ['k', 'u', luar], ['u', luar], 'krem')
    }
  }
  if ((HELIPAD.poros as readonly number[]).includes(a)) {
    const H = HELIPAD, c = kutub(H.r, a), n = 28, at = (R: number, k: number, y: number): V3 => { const t = (k / n) * 2 * Math.PI; return [c[0] + Math.cos(t) * R, y, c[1] + Math.sin(t) * R] }
    polos(b, a, H.r - 9, H.r + 9, 9, G.h, H.y - 1.2, 'kaca')
    for (let k = 0; k < n; k++) {
      const N = at(1, k + 0.5, 0), q = b.badan; q.muka([c[0], H.y, c[1]], at(H.jari, k, H.y), at(H.jari, k + 1, H.y), at(H.jari, k + 1, H.y), [0, 1, 0], 'biru')
      q.muka(at(9, k, H.y - 1.2), at(H.jari, k, H.y - 0.8), at(H.jari, k + 1, H.y - 0.8), at(9, k + 1, H.y - 1.2), [0, -1, 0], 'gelap')
      q.muka(at(H.jari, k, H.y - 0.8), at(H.jari, k + 1, H.y - 0.8), at(H.jari, k + 1, H.y), at(H.jari, k, H.y), [N[0] - c[0], 0, N[2] - c[1]], 'terang')
      for (const [R0, R1] of [[16.6, 17.2], [9.2, 9.8]]) q.muka(at(R0, k, H.y + 0.05), at(R1, k, H.y + 0.05), at(R1, k + 1, H.y + 0.05), at(R0, k + 1, H.y + 0.05), [0, 1, 0], 'garis')
    }
    for (const [s0, s1, r0, r1] of [[-3, -2, -3.6, 3.6], [2, 3, -3.6, 3.6], [-2, 2, -0.5, 0.5]]) datar(b, [kutub(H.r + r0, a, s0), kutub(H.r + r0, a, s1), kutub(H.r + r1, a, s1), kutub(H.r + r1, a, s0)], H.y + 0.06, 'garis')
  }
  return b
}
/** gapura persegi berlengkung di sudut `a`, dari jarak r0 ke r1 */
const gapura = (b: Bagian, a: number, r0: number, r1: number, h: number, y0: number, y1: number, isi: Warna | null) => {
  const E = empat(b, a, r0, r1, h), s = y1 - y0 - 1.6
  E.k.lengkung(0, E.k.L, y0, y1, h * 1.25, y0, y0 + s * 0.6, y0 + s, 0.8, 'krem', isi, true)
  for (const w of [E.b, E.t]) w.lengkung(0, w.L, y0, y1, Math.min(w.L * 0.6, h * 1.25), y0, y0 + s * 0.6, y0 + s, 0.4, 'krem', isi, false, 2)
  E.u.bidang(0, E.u.L, y0, y1, 0, 'krem'); datar(b, alas(a, r0, r1, h), y1, 'terang')
  for (const w of Object.values(E)) w.balok(-0.25, w.L + 0.25, y1 - 0.6, y1 + 0.35, 0, 0.25, 'terang')
}
const kubah = (b: Bagian, c: Pt, R: number, y: number) => {
  const n = 12, m = 4, P = (i: number, j: number): V3 => { const t = (i / n) * 2 * Math.PI, f = (j / m) * (Math.PI / 2); return [c[0] + Math.cos(t) * Math.cos(f) * R, y + Math.sin(f) * R, c[1] + Math.sin(t) * Math.cos(f) * R] }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const o = P(i + 0.5, j + 0.5); b.badan.muka(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), [o[0] - c[0], o[1] - y, o[2] - c[1]], 'terang') }
}
/** dinding tengah lantai dasar yang menjorok, bersisi serong; `rs` = dinding rumah sakit berpanel, selain itu lengkung buta */
function dindingTengah(b: Bagian, a: number, rs: boolean) {
  const D = DINDING_TENGAH, r = UNDAK.r0, y1 = undakY(0), top = y1 + 0.95, F = [kutub(r, a, -D.half - D.serong), kutub(r - D.maju, a, -D.half), kutub(r - D.maju, a, D.half), kutub(r, a, D.half + D.serong)] as const
  const K = keKabah(a), W = keBarat(a), muka = new Dinding(b, F[1], F[2], K)
  if (rs) {
    muka.bidang(0, muka.L, 0, top, 0, 'krem')
    // panel ukir abu-abu bertingkat tiga di dalam bingkai putih; papan namanya dipasang di KompleksUtara.tsx
    muka.balok(2.9, 10.1, 0.7, 6.3, 0, 0.14, 'terang')
    for (const [q0, q1] of [[1.0, 1.7], [2.0, 5.0], [5.3, 6.0]]) { muka.bidang(3.3, 9.7, q0, q1, 0.18, 'kisi'); if (!HEMAT) for (let x = 3.7; x < 9.5; x += 0.8) for (const s of [0, 1]) { const m = Math.min(q1 - q0 - 0.2, 0.55); for (let y = q0 + 0.1; y + m < q1; y += 0.7) muka.bidang(x + s * 0.3, x + s * 0.3 + 0.12, y, y + m, 0.2, 'terang') } }
  } else muka.lengkung(0, muka.L, 0, top, 7.2, 0.6, 4.2, 6.6, 0.4, 'krem', 'terang', true)
  for (const [p, q, n] of [[F[0], F[1], -1], [F[2], F[3], 1]] as const) new Dinding(b, p, q, [K[0] * 0.5 + W[0] * n, K[1] * 0.5 + W[1] * n]).bidang(0, Math.hypot(q[0] - p[0], q[1] - p[1]), 0, top, 0, 'krem')
  datar(b, [F[0], F[1], F[2], F[3]], y1, 'lantai'); new Dinding(b, F[1], F[2], K).lis(-0.1, muka.L + 0.1, top - 0.3, top, 0.2, 'terang')
}
/** halaman bertangga di kipas tengah: anak tangga lebar di antara kedua poros tangga, dengan dua bordes */
function halamanTangga(b: Bagian, k: (typeof KIPAS)[number]) {
  const H = HALAMAN, half = TANGGA_UTARA.half + 0.05, [t0, t1] = k.tangga, a = (t0 + t1) / 2, r0 = undakR(H.dari), r1 = undakR(H.sampai), y0 = undakY(H.dari - 1), y1 = undakY(H.sampai), bordes = 5, n = HEMAT ? 4 : 11, lari = (r1 - r0 - 2 * bordes) / 3, naik = (y1 - y0) / 3
  const P = (r: number): [Pt, Pt] => [kutub(r, t0, half), kutub(r, t1, -half)]
  for (let f = 0; f < 3; f++) {
    const ra = r0 + f * (lari + bordes), ya = y0 + f * naik
    for (let i = 0; i < n; i++) { const r = ra + (lari * i) / n, q = ra + (lari * (i + 1)) / n, y = ya + (naik * i) / n, z = ya + (naik * (i + 1)) / n, [A, B] = P(r), [C, D] = P(q); new Dinding(b, A, B, keKabah(a)).bidang(0, Math.hypot(B[0] - A[0], B[1] - A[1]), y, z, 0, 'pijak'); datar(b, [A, B, D, C], z, 'lantai') }
    if (f < 2) { const [A, B] = P(ra + lari), [C, D] = P(ra + lari + bordes); datar(b, [A, B, D, C], ya + naik, 'terang') }
  }
  // dinding di kedua sisinya, sampai setinggi lorong tangga
  for (const [t, s] of [[t0, half], [t1, -half]] as const) for (let j: number = H.dari; j < H.sampai; j++) {
    const w = new Dinding(b, kutub(undakR(j), t, s), kutub(undakR(j + 1), t, s), s > 0 ? keBarat(t) : balik(keBarat(t))), y = undakY(j) + 3.6
    w.bidang(0, w.L, y0, y - 3.4, 0, 'krem'); for (const [p, q] of ruas(0, w.L, 3.6)) w.lengkung(p, q, y - 3.4, y, (q - p) * 0.55, y - 3, y - 1.7, y - 0.8, 0.3, 'krem', 'kaca', false, 2)
  }
}
/** satu kipas teras berundak beserta poros tangganya dan serambi di tepi belakang */
export function kipas(i: number): Bagian {
  const b = baru(), k = KIPAS[i], U = UNDAK, T = TANGGA_UTARA, tangga = (j: number, m: number) => i === HALAMAN.kipas && m === HALAMAN.bagian && j >= HALAMAN.dari
  /** satu petak muka teras: gambar di antara dua sudut, menurut undakannya */
  const petak = (w: Dinding, j: number, y0: number, y1: number) => {
    const L = w.L
    if (j === 0) { w.lengkung(0, L, 0, y1 - 3.4, L * 0.72, 0, 2.4, 4, 0.8, 'krem', 'kisi'); w.lengkung(0, L, y1 - 3.4, y1, L * 0.5, y1 - 2.9, y1 - 1.7, y1 - 0.9, 0.4, 'krem', 'kaca', false, 3) }
    else if (j === 1 || j === 6) w.lengkung(0, L, y0, y1, L * 0.62, y0 + 0.9, y0 + 2.9, y1 - 0.9, 0.35, 'krem', 'kisi', false, j < 3 ? 3 : 2)
    else if (j < 4) w.jendela(0, L, y0, y1, L * 0.12, L * 0.88, y0 + 0.5, y1 - 0.9, 0.5, 'krem', 'kaca')
    else { w.bidang(0, L, y0, y1, 0, 'krem'); w.bidang(L * 0.12, L * 0.88, y0 + 0.5, y1 - 0.9, 0.05, 'kaca', true) }
  }
  /** pembatas tepi teras: pita gelap di antara dua lis terang, dan punggungnya */
  const pembatas = (A: Pt, B: Pt, luar: Pt, y: number) => { const w = new Dinding(b, A, B, luar); w.lis(0, w.L, y - 0.25, y + 0.95, 0.25, 'terang'); w.bidang(0.15, w.L - 0.15, y + 0.1, y + 0.6, 0.28, 'pita'); new Dinding(b, A, B, balik(luar)).bidang(0, w.L, y, y + 0.95, 0.15, 'terang') }
  for (let j = 0; j < U.n; j++) {
    const r = undakR(j), y0 = undakY(j - 1), y1 = undakY(j), rb = j < U.n - 1 ? undakR(j + 1) : TEPI_UTARA.r0, rf = r - BLOK.maju, depan = bagianKipas(k, r), belakang = bagianKipas(k, rb, r < BELOKAN.r0)
    for (let m = 0; m < 3; m++) {
      const [s0, s1] = depan[m], [e0, e1] = belakang[m], c = (s0 + s1) / 2, tengah = j === 0 && m === 1
      if (!tangga(j, m) || j === HALAMAN.sampai) { const n = Math.max(2, Math.round(((s1 - s0) * Math.PI * r) / 180 / 12)), f = (p: number, q: number, t: number) => p + ((q - p) * t) / n; for (let q = 0; q < n; q++) datar(b, [kutub(r, f(s0, s1, q)), kutub(r, f(s0, s1, q + 1)), kutub(rb, f(e0, e1, q + 1)), kutub(rb, f(e0, e1, q))], y1, 'lantai') }
      if (tangga(j, m)) continue
      if (tengah) {
        // lantai dasar bagian tengah: bukaan gelap yang lebar di kedua sisi dinding tengah, deret lengkung di atasnya
        const h = ((DINDING_TENGAH.half + DINDING_TENGAH.serong) * 180) / Math.PI / r
        for (const [p, q] of [[s0, c - h], [c + h, s1]]) { const w = new Dinding(b, kutub(r, p), kutub(r, q), keKabah((p + q) / 2)), t = m === 1 && p === s0 ? [T.half + 0.4, w.L - 0.4] : [0.4, w.L - T.half - 0.4]; w.jendela(0, w.L, 0, y1 - 3.6, t[0], t[1], 0.02, y1 - 4.2, 3, 'krem', 'kaca'); for (const [u, v] of ruas(0, w.L, 2.7)) w.lengkung(u, v, y1 - 3.6, y1, (v - u) * 0.58, y1 - 2.9, y1 - 1.6, y1 - 0.8, 0.4, 'krem', 'kaca', false, 3); pembatas(kutub(r, p), kutub(r, q), keKabah((p + q) / 2), y1) }
        dindingTengah(b, c, i === HALAMAN.kipas); continue
      }
      for (const q of susunanBaris(k, m, r)) {
        const R = q.blok ? rf : r, n = q.blok ? Math.max(2, Math.round(((q.a1 - q.a0) * Math.PI * r) / 180 / U.petak)) : 1, da = (q.a1 - q.a0) / n
        for (let u = 0; u < n; u++) {
          const p0 = q.a0 + u * da, p1 = p0 + da, K = keKabah((p0 + p1) / 2), A = kutub(R, p0), B = kutub(R, p1), w = new Dinding(b, A, B, K)
          if (q.blok) { petak(w, j, y0, y1); datar(b, [A, B, kutub(r, p1), kutub(r, p0)], y1, 'lantai') } else w.bidang(0, w.L, y0, y1, 0, 'krem')
          pembatas(A, B, K, y1)
        }
        if (!q.blok) continue
        for (const [e, n1] of [[q.a0, -1], [q.a1, 1]] as const) { const W = keBarat(e), A = kutub(rf, e), B = kutub(r, e), N: Pt = [W[0] * n1, W[1] * n1]; new Dinding(b, A, B, N).bidang(0, BLOK.maju, y0, y1, 0, 'krem'); pembatas(A, B, N, y1) }
        // lubang cahaya berbibir putih di depan blok
        if (j) { const g = 57.3 / r, l0 = q.a0 + g, l1 = q.a1 - g, r0 = rf - 3.4, r1 = rf - 0.6; datar(b, [kutub(r0, l0), kutub(r0, l1), kutub(r1, l1), kutub(r1, l0)], y0 + 0.06, 'gelap'); const w = new Dinding(b, kutub(r0, l0), kutub(r0, l1), keKabah((l0 + l1) / 2)); w.balok(0, w.L, y0, y0 + 0.75, -0.3, 0, 'terang') }
      }
      for (const q of susunanBaris(k, m, r)) if (q.gapura) gapura(b, (q.a0 + q.a1) / 2, r - 2.6, r + 3, 3.6, y0, y1 + 2.6, 'kaca')
    }
    // poros tangga: menara gapura di tiap undakan, dihubungkan lorong beratap datar yang berjendela lengkung
    for (const t of k.tangga) { if (j) gapura(b, t, r - 5, r + 1.5, T.half, y0, y1 + T.h - 1.2, 'kaca'); const s = j ? r + 1.5 : r; if (j < U.n - 1) polos(b, t, s, rb - 5, T.half - 0.7, y1, y1 + 3.6, 'krem', 'terang') }
  }
  if (i === HALAMAN.kipas) { halamanTangga(b, k); gapura(b, (k.tangga[0] + k.tangga[1]) / 2, TEPI_UTARA.r0 - 1.5, TEPI_UTARA.r1 + 0.6, 5.5, undakY(U.n - 1), TEPI_UTARA.h + 6, null) }
  // kaki poros tangga: kios berkubah di pelataran dengan anak tangga di dalamnya
  for (const t of k.tangga) {
    const y1 = undakY(0), r1 = U.r0; gapura(b, t, T.r0, T.r0 + 8, T.half, 0, 11, null); kubah(b, kutub(T.r0 + 4, t), 2.9, 11.3); polos(b, t, T.r0 + 8, r1, T.half - 0.7, y1 - 0.6, y1 + 3.6, 'krem', 'terang')
    for (let s = 0; s < 14; s++) { const p = T.r0 + 1.5 + s * 1.2, h = ((s + 1) * y1) / 14, w = new Dinding(b, kutub(p, t, -2.2), kutub(p, t, 2.2), keKabah(t)); w.bidang(0, w.L, h - y1 / 14, h, 0, 'gelap'); datar(b, alas(t, p, p + 1.2, 2.2), h, 'terang') }
    for (const q of [-1, 1]) { const w = new Dinding(b, kutub(T.r0 + 8, t, q * (T.half - 0.7)), kutub(r1, t, q * (T.half - 0.7)), q > 0 ? keBarat(t) : balik(keBarat(t))); w.lengkung(0, w.L, 0, y1 - 0.6, w.L * 0.6, 0, 4, 6.4, 0.5, 'krem', 'kaca') }
  }
  // serambi terbuka di tepi belakang; di kedua ujungnya tertutup, dengan jendela hijau di sisi luar
  const E = TEPI_UTARA, y = undakY(U.n - 1), [a0, a1] = batasKipas(k, E.r0), n = Math.round((((a1 - a0) * Math.PI) / 180) * E.r0 / 6.4), da = (a1 - a0) / n, ujung = 4
  for (let q = 0; q < n; q++) {
    const p0 = a0 + q * da, p1 = p0 + da, c = (p0 + p1) / 2, tutup = q < ujung || q >= n - ujung, w = new Dinding(b, kutub(E.r0, p0), kutub(E.r0, p1), keKabah(c)), z = new Dinding(b, kutub(E.r1, p0), kutub(E.r1, p1), balik(keKabah(c)))
    if (i === HALAMAN.kipas && Math.abs(c) * E.r0 < 5 * 57.3) continue
    w.lengkung(0, w.L, y, E.h, w.L * 0.7, y, y + 4.2, y + 7, 1.2, 'krem', tutup ? 'kaca' : null, false, 3); w.balok(0, w.L, E.h - 0.8, E.h, 0, 0.4, 'terang')
    if (tutup) { z.bidang(0, z.L, y, E.h, 0, 'putih'); z.bidang(0.7, z.L - 0.7, y + 2, y + 7.4, 0.1, 'kacaHijau', true); z.bidang(z.L / 2 - 0.12, z.L / 2 + 0.12, y + 2, y + 7.4, 0.16, 'terang') } else z.lengkung(0, z.L, y, E.h, z.L * 0.7, y, y + 4.2, y + 7, 1.2, 'krem', null, false, 2)
    datar(b, [kutub(E.r0, p0), kutub(E.r0, p1), kutub(E.r1, p1), kutub(E.r1, p0)], y, 'lantai'); datar(b, [kutub(E.r0, p0), kutub(E.r0, p1), kutub(E.r1, p1), kutub(E.r1, p0)], E.h, 'lantai'); datar(b, [kutub(E.r0, p0), kutub(E.r0, p1), kutub(E.r1, p1), kutub(E.r1, p0)], E.h - 1.4, 'gelap', false)
  }
  // dinding luarnya: deret lengkung besar berkaca biru di bawah, menjorok; dinding polos berpelipit di atasnya
  const [z0, z1] = batasKipas(k, E.r1), nz = Math.round((((z1 - z0) * Math.PI) / 180) * E.r1 / 10.4), dz = (z1 - z0) / nz, L1 = 26, R2 = E.r1 + 3
  for (let q = 0; q < nz; q++) {
    const p0 = z0 + q * dz, p1 = p0 + dz, N = balik(keKabah((p0 + p1) / 2)), w = new Dinding(b, kutub(R2, p0), kutub(R2, p1), N), v = new Dinding(b, kutub(E.r1, p0), kutub(E.r1, p1), N)
    w.lengkung(0, w.L, 0, L1, w.L * 0.62, 0, 13.5, 19.5, 1.2, 'krem', 'kacaBiru', true); w.balok(0, w.L, L1 - 1.2, L1, 0, 0.5, 'terang'); w.balok(0, w.L, 21.6, 22, 0, 0.25, 'terang')
    for (const [t0, t1] of [[0, w.L * 0.19], [w.L * 0.81, w.L]]) { w.balok(t0, t1, 0, 1.6, 0, 0.2, 'gelap'); w.bidang(t0, t1, 3, 4, 0.05, 'selang') }
    v.bidang(0, v.L, L1, y, 0, 'krem'); v.balok(0, v.L, y - 1.2, y + 0.9, 0, 0.6, 'terang'); datar(b, [kutub(E.r1, p0), kutub(E.r1, p1), kutub(R2, p1), kutub(R2, p0)], L1, 'lantai')
  }
  for (const [e, n1] of [[z0, -1], [z1, 1]] as const) { const W = keBarat(e), w = new Dinding(b, kutub(E.r1, e), kutub(R2, e), [W[0] * n1, W[1] * n1]); w.bidang(0, w.L, 0, L1, 0, 'krem') }
  return b
}
/** bagian-bagian yang digambar terpisah supaya yang di luar pandangan tidak ikut digambar */
export function bagianUtara(hemat = false): Bagian[] { HEMAT = hemat; try { return [...POROS.map(jembatan), ...POROS.map((_, i) => gedung(i)), ...KIPAS.map((_, i) => kipas(i))] } finally { HEMAT = false } }
