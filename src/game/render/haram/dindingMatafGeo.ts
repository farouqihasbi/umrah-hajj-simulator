import * as THREE from 'three'
import { DASAR_DINDING, DINDING, SISI_MATAF, type SisiMataf } from '../../config/dindingMataf'

/** Bentuk dinding di sekeliling Mataf (config/dindingMataf.ts), digambar sendiri. Satu geometri berwarna per kelompok sisi, jadi satu panggilan gambar per kelompok */
type V3 = [number, number, number]
const WARNA = { batu: '#bdbab3', terang: '#d2cfc7', nat: '#a29f97', hijau: '#4d8f7c', medali: '#efe9d6', krem: '#d8ccae', logam: '#8b8b86' } as const
type Warna = keyof typeof WARNA
/** ruas lengkung per setengah bentang */
const RUAS = 12
/** lengkung lancip dua pusat, diregangkan ke bentang `r` dan tinggi `h`: titik (x, y) dari kaki kiri ke kaki kanan */
export function lengkungLancip(r: number, h: number): [number, number][] {
  const c = 0.3, R = 1 + c, H = Math.sqrt(R * R - c * c), akhir = Math.acos(c / R)
  const kiri = Array.from({ length: RUAS + 1 }, (_, i): [number, number] => { const t = (i / RUAS) * akhir; return [-(R * Math.cos(t) - c) * r, (R * Math.sin(t) * h) / H] })
  return [...kiri, ...kiri.slice(0, -1).reverse().map(([x, y]): [number, number] => [-x, y])]
}

/** pengumpul segitiga dalam sumbu sisi: s memanjang, y tinggi, d ke arah Mataf */
class Rakit {
  pos: number[] = []; warna: number[] = []
  private k!: SisiMataf
  sisi(k: SisiMataf) { this.k = k; return this }
  /** ujung sisi dibuat serong supaya dua sisi yang bertemu di sudut menyambung tanpa celah */
  private titik([s, y, d]: V3): V3 {
    const { a, u, n, L, serong } = this.k, w = DINDING.pilar, geser = d * (serong[0] * Math.max(0, 1 - s / w) - serong[1] * Math.max(0, 1 - (L - s) / w)), t = s + geser
    return [a[0] + u[0] * t + n[0] * d, y, a[1] + u[1] * t + n[1] * d]
  }
  muka(p: V3, q: V3, r: V3, t: V3, c: Warna) {
    const [P, Q, R, T] = [p, q, r, t].map((v) => this.titik(v)), w = new THREE.Color(WARNA[c])
    // sumbu (s, y, d) bertangan kiri di dunia, jadi urutannya dibalik
    this.pos.push(...P, ...R, ...Q, ...P, ...T, ...R)
    for (let i = 0; i < 6; i++) this.warna.push(w.r, w.g, w.b)
  }
  /** balok; `tanpa` = muka yang tidak digambar karena menempel: b belakang, a atas, w bawah, u ujung-ujungnya */
  balok(s0: number, s1: number, y0: number, y1: number, d0: number, d1: number, c: Warna, tanpa = '') {
    this.muka([s0, y0, d1], [s1, y0, d1], [s1, y1, d1], [s0, y1, d1], c)
    if (!tanpa.includes('b')) this.muka([s1, y0, d0], [s0, y0, d0], [s0, y1, d0], [s1, y1, d0], c)
    if (!tanpa.includes('a')) this.muka([s0, y1, d1], [s1, y1, d1], [s1, y1, d0], [s0, y1, d0], c)
    if (!tanpa.includes('w')) this.muka([s0, y0, d0], [s1, y0, d0], [s1, y0, d1], [s0, y0, d1], c)
    if (!tanpa.includes('u')) { this.muka([s1, y0, d1], [s1, y0, d0], [s1, y1, d0], [s1, y1, d1], c); this.muka([s0, y0, d0], [s0, y0, d1], [s0, y1, d1], [s0, y1, d0], c) }
  }
  geometri() {
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)).setAttribute('color', new THREE.Float32BufferAttribute(this.warna, 3))
    g.computeVertexNormals(); g.computeBoundingSphere(); return g
  }
}

function pilar(q: Rakit, k: SisiMataf, s: number) {
  const { pilar: w, tebal: T, awal, medali: M } = DINDING, s0 = Math.max(0, s - w), s1 = Math.min(k.L, s + w), tengah = s > 0 && s < k.L, y0 = DASAR_DINDING
  const pinggir = (e: number): [number, number] => [s0 > 0 ? s0 - e : 0, s1 < k.L ? s1 + e : k.L]
  const [a0, a1] = pinggir(0.12), [b0, b1] = pinggir(0.1)
  q.balok(s0, s1, y0, awal, -T, T, 'batu', 'aw')
  q.balok(a0, a1, y0, y0 + 0.95, -T - 0.1, T + 0.1, 'nat', 'w') // umpak
  q.balok(b0, b1, awal - 0.22, awal + 0.1, -T - 0.08, T + 0.08, 'terang') // pelipit di awal lengkung
  if (!tengah) return
  // bidang timbul di muka pilar, di bawah dan di atas balok lantai dasar
  for (const [lo, hi] of [[y0 + 1.4, DINDING.balok.y0 - 0.3], [DINDING.balok.y1 + 0.35, awal - 0.55]]) q.balok(s - w + 0.35, s + w - 0.35, lo, hi, T, T + 0.05, 'terang', 'b')
  medali(q, s, T + 0.02, M.r, M.y)
}
/** medali bundar kosong bergelang hijau */
function medali(q: Rakit, s: number, d: number, r: number, y: number) {
  const n = 20, at = (R: number, i: number, dd: number): V3 => { const t = (i / n) * 2 * Math.PI; return [s + Math.cos(t) * R, y + Math.sin(t) * R, dd] }
  for (let i = 0; i < n; i++) {
    q.muka(at(r * 0.8, i, d + 0.05), at(r, i, d + 0.05), at(r, i + 1, d + 0.05), at(r * 0.8, i + 1, d + 0.05), 'hijau')
    q.muka(at(r, i, d + 0.05), at(r, i, d - 0.02), at(r, i + 1, d - 0.02), at(r, i + 1, d + 0.05), 'hijau')
  }
  for (let i = 0; i < n; i += 2) q.muka([s, y, d + 0.03], at(r * 0.8, i, d + 0.03), at(r * 0.8, i + 1, d + 0.03), at(r * 0.8, i + 2, d + 0.03), 'medali')
}
/** satu bentang di antara dua pilar: badan lengkung, bingkainya, dan balok lantai dasar beserta pegangannya */
function bentang(q: Rakit, a: number, b: number) {
  const { pilar: w, tebal: T, awal, puncak, atas, balok: B } = DINDING, c = (a + b) / 2, r = (b - a) / 2 - w
  const L = lengkungLancip(r, puncak - awal).map(([x, y]): [number, number] => [c + x, awal + y]), luar = lengkungLancip(r + 0.5, puncak - awal + 0.5).map(([x, y]): [number, number] => [c + x, awal + y])
  for (const [s0, s1] of [[a, a + w], [b - w, b]]) { q.muka([s0, awal, T], [s1, awal, T], [s1, atas, T], [s0, atas, T], 'batu'); q.muka([s1, awal, -T], [s0, awal, -T], [s0, atas, -T], [s1, atas, -T], 'batu') }
  for (let i = 1; i < L.length; i++) {
    const [p, t] = [L[i - 1], L[i]], [P, Q] = [luar[i - 1], luar[i]], e = T + 0.08
    q.muka([p[0], p[1], T], [t[0], t[1], T], [t[0], atas, T], [p[0], atas, T], 'batu')
    q.muka([t[0], t[1], -T], [p[0], p[1], -T], [p[0], atas, -T], [t[0], atas, -T], 'batu')
    q.muka([t[0], t[1], e], [p[0], p[1], e], [p[0], p[1], -T], [t[0], t[1], -T], 'terang')
    q.muka([p[0], p[1], e], [t[0], t[1], e], [Q[0], Q[1], e], [P[0], P[1], e], 'terang')
    q.muka([P[0], P[1], e], [Q[0], Q[1], e], [Q[0], Q[1], T], [P[0], P[1], T], 'terang')
  }
  const s0 = a + w, s1 = b - w, len = s1 - s0
  q.balok(s0, s1, B.y0, B.y1, -B.tebal, B.tebal, 'batu', 'u')
  q.balok(s0, s1, B.y1 - 0.14, B.y1 + 0.02, -B.tebal - 0.07, B.tebal + 0.07, 'terang', 'u'); q.balok(s0, s1, -0.22, -0.06, B.tebal, B.tebal + 0.07, 'terang', 'ub')
  // panel timbul: satu panjang di tengah, dua pendek di tepi
  for (const [f0, f1] of [[0.02, 0.2], [0.23, 0.77], [0.8, 0.98]]) q.balok(s0 + len * f0, s0 + len * f1, 0.1, 0.66, B.tebal, B.tebal + 0.05, 'terang', 'b')
  q.balok(s0, s1, B.pegangan - 0.03, B.pegangan + 0.03, -0.03, 0.03, 'logam', 'u')
  const n = Math.max(2, Math.round(len / 2.4)); for (let i = 1; i < n; i++) { const s = s0 + (len * i) / n; q.balok(s - 0.025, s + 0.025, B.y1 + 0.02, B.pegangan - 0.03, -0.025, 0.025, 'logam', 'aw') }
}
/** talang: bidang miring ke arah Mataf lalu bibir tegak setinggi teras, ditopang konsol di tiap pilar */
function talang(q: Rakit, k: SisiMataf) {
  const { tebal: T, atas, talang: G } = DINDING, P: [number, number][] = [[G.y0, T], [G.y0, G.dalam], [G.y1, G.luar], [atas + 0.02, G.luar], [atas + 0.02, 0]]
  for (let i = 1; i < P.length; i++) { const [y0, d0] = P[i - 1], [y1, d1] = P[i]; q.muka([0, y0, d0], [k.L, y0, d0], [k.L, y1, d1], [0, y1, d1], i === 3 ? 'terang' : 'krem') }
  for (const s of k.batas) if (s > 0 && s < k.L) q.balok(s - 0.3, s + 0.3, G.y0 - 0.35, G.y1 - 0.05, T, G.luar - 0.45, 'krem', 'ab')
}

/** sisi-sisi yang digambar bersama: utara, barat, selatan, timur */
export const KELOMPOK_DINDING = [[0, 1, 2, 3], [4, 5], [6, 7, 8, 9], [10]] as const
export const dindingMataf = (sisi: readonly number[]) => { const q = new Rakit(); for (const i of sisi) { const k = SISI_MATAF[i]; q.sisi(k); k.batas.forEach((s, j) => { pilar(q, k, s); if (j) bentang(q, k.batas[j - 1], s) }); talang(q, k) } return q.geometri() }
