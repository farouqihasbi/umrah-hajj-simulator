import * as THREE from 'three'

/**
 * Bentuk muka luar Mas'a, ujung Safa dan ujung Marwah, digambar sendiri dari susunan yang terlihat di gambar acuan F12 (docs/RISET-FASAD.md, "Muka luar Mas'a 2026-12-31").
 * Kerangka lokal tiap modul: x sepanjang dinding (0 = tengah), y dari tanah, z ke luar dari garis dinding. Tinggi tiap bagian diukur dari gambar dengan pembanding tinggi dinding 30 m: PERKIRAAN.
 * Satu bahan dan satu lembar gambar (`masaaLuarTexture`) untuk semua modul.
 */
export type V2 = [number, number]
export type V3 = [number, number, number]
/** muka bidang putih berukir di depan, batu lengkung, bidang kisi paling dalam, pilar biru di belakang tiang; lalu tinggi tiap bagian */
export const ML = {
  depan: 1.2, lapis: 0.85, kaca: 0.12, pilar: 0.4, alas: 1.1, kaki: 14.4, blok: 17.1, puncak: 24, pita: 24.8, lis: 26.4, pagar: 26.9, topi: 29.2, atas: 30.12, ro: 4.2, ri: 3.5, tiang: { z: 1, r: 0.52, bulat: 0.76 },
  /** ujung Marwah dua tingkat: bagian lengkungnya dipendekkan, lalu satu deret jendela bertiga di atasnya */ marwah: 0.847,
} as const
/** jarak terjauh ke luar garis dinding pada setinggi orang (kaki tiang) */
export const MAJU_KAKI = 1.8

/** lembar gambar 2048 × 1024: tiga jalur berulang mendatar setinggi 192 (100 piksel per meter; 8 piksel di tepi atas dan bawahnya ulangan, supaya dari jauh jalur sebelahnya tidak merembes), lalu gambar satuan */
export const LEMBAR = [2048, 1024] as const, JALUR = 192, PINGGIR = 8, PPM = 100
export const ULANG = { biru: 0, timbul: 1, kisi: 2 } as const
export const SATUAN = { kotak: [0, 576, 512, 366], balkon: [512, 576, 480, 438], pagar: [992, 576, 640, 176], bintang: [992, 752, 384, 88], ceruk: [992, 840, 512, 96], belang: [992, 936, 512, 50], gigi: [1632, 576, 416, 40], mawar: [1632, 616, 96, 232], putih: [1632, 860, 64, 64] } as const
type Ulang = keyof typeof ULANG
type Satuan = keyof typeof SATUAN
type Uv = [number, number, number, number]
const G = Object.fromEntries(Object.entries(SATUAN).map(([k, [x, y, w, h]]) => [k, [(x + 1) / LEMBAR[0], 1 - (y + h - 1) / LEMBAR[1], (x + w - 1) / LEMBAR[0], 1 - (y + 1) / LEMBAR[1]]])) as Record<Satuan, Uv>
const POLOS: V2 = [(G.putih[0] + G.putih[2]) / 2, (G.putih[1] + G.putih[3]) / 2]
const TJ = (JALUR - 2 * PINGGIR) / PPM
const W = { polos: '#ffffff', putih: '#e8e6df', krem: '#cdc8ba', teduh: '#b9b5a8', hitam: '#1b1c20', granit: '#17181c', biru: '#5d6577', hijau: '#2f8f68', bata: '#96513b', emas: '#d2a43c', /** warna rata-rata pola ukiran dan kisi */ ukiran: '#d3d0c7', kisi: '#1a1e1e' } as const
type Warna = keyof typeof W
const RGB = Object.fromEntries(Object.entries(W).map(([k, v]) => [k, new THREE.Color(v).toArray()])) as unknown as Record<Warna, V3>
/** tingkat rincian: 0 dekat, 1 sedang, 2 jauh */
export type Tingkat = 0 | 1 | 2

export class Kumpul {
  pos: number[] = []; uv: number[] = []; nor: number[] = []; col: number[] = []; dx = 0
  constructor(public r: Tingkat) {}
  segitiga(p: V3[], t: V2[], n: V3, w: Warna = 'polos', halus?: V3[]) {
    const [a, b, c] = p, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    let m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(m[0], m[1], m[2])
    if (l < 1e-9) return
    const balik = m[0] * n[0] + m[1] * n[1] + m[2] * n[2] < 0; m = m.map((k) => ((balik ? -1 : 1) * k) / l)
    for (const i of balik ? [0, 2, 1] : [0, 1, 2]) { this.pos.push(p[i][0] + this.dx, p[i][1], p[i][2]); this.uv.push(...t[i]); this.nor.push(...(halus?.[i] ?? (m as V3))); this.col.push(...RGB[w]) }
  }
  empat(p: [V3, V3, V3, V3], n: V3, w: Warna, uv?: Uv, h?: V3[]) {
    const t: V2[] = uv ? [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]] : [POLOS, POLOS, POLOS, POLOS]
    for (const k of [[0, 1, 2], [0, 2, 3]]) this.segitiga(k.map((i) => p[i]), k.map((i) => t[i]), n, w, h && k.map((i) => h[i]))
  }
  /** bidang datar menghadap ke luar berpola berulang; dipotong tiap batas jalur gambarnya */
  pola(g: Ulang, luar: V2[], z: number, w: Warna = 'polos') {
    // dari jauh ukiran dan kisinya tinggal satu warna rata, jadi tidak perlu dipotong per jalur
    if (this.r === 2 && g !== 'biru') { for (let i = 2; i < luar.length; i++) this.segitiga([luar[0], luar[i - 1], luar[i]].map(([x, y]): V3 => [x, y, z]), [POLOS, POLOS, POLOS], [0, 0, 1], g === 'timbul' ? 'ukiran' : 'kisi'); return }
    const ys = luar.map((p) => p[1]), k0 = Math.floor(Math.min(...ys) / TJ + 1e-6), k1 = Math.ceil(Math.max(...ys) / TJ - 1e-6)
    const v0 = 1 - ((ULANG[g] + 1) * JALUR - PINGGIR) / LEMBAR[1], dv = (JALUR - 2 * PINGGIR) / LEMBAR[1]
    for (let k = k0; k < k1; k++) {
      const a = k * TJ, b = a + TJ, s = potong(potong(luar, a, 1), b, -1)
      for (let i = 2; i < s.length; i++) { const t = [s[0], s[i - 1], s[i]]; this.segitiga(t.map(([x, y]): V3 => [x, y, z]), t.map(([x, y]): V2 => [((x + this.dx) * PPM) / LEMBAR[0], v0 + (dv * (y - a)) / TJ]), [0, 0, 1], w) }
    }
  }
  kotakPola(g: Ulang, x0: number, x1: number, y0: number, y1: number, z: number, w: Warna = 'polos') { if (x1 > x0 && y1 > y0) this.pola(g, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z, w) }
  /** bidang berpola dengan lubang */
  berlubang(g: Ulang, luar: V2[], lubang: V2[][], z: number, w: Warna = 'polos') {
    const v = (l: V2[]) => l.map(([x, y]) => new THREE.Vector2(x, y)), semua = [...luar, ...lubang.flat()]
    for (const t of THREE.ShapeUtils.triangulateShape(v(luar), lubang.map(v))) this.pola(g, t.map((i) => semua[i]), z, w)
  }
  gambar(g: Satuan, x0: number, x1: number, y0: number, y1: number, z: number, n = 1, w: Warna = 'polos') { for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n; this.empat([[a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]], [0, 0, 1], w, G[g]) } }
  /** balok menempel di dinding; `muka` = gambar atau pola muka depannya */
  balok(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, w: Warna, muka?: Ulang | Satuan, n = 1) {
    if (!muka) this.empat([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], w)
    else if (muka in ULANG) this.kotakPola(muka as Ulang, x0, x1, y0, y1, z1); else this.gambar(muka as Satuan, x0, x1, y0, y1, z1, n)
    if (this.r === 2 && z1 - z0 < 0.6) return
    this.empat([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], w); if (y0 > 0.01) this.empat([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], w)
    if (this.r === 0) for (const [x, s] of [[x0, -1], [x1, 1]] as const) this.empat([[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], [s, 0, 0], w)
  }
  geometri() {
    const g = new THREE.BufferGeometry()
    for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['uv', this.uv, 2], ['color', this.col, 3]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n))
    g.computeBoundingSphere(); return g
  }
}
/** bagian poligon cembung di atas (s = 1) atau di bawah (s = −1) garis mendatar `y` */
function potong(l: V2[], y: number, s: 1 | -1): V2[] {
  const out: V2[] = []
  l.forEach((p, i) => { const q = l[(i + 1) % l.length], a = s * (p[1] - y), b = s * (q[1] - y); if (a >= -1e-9) out.push(p); if ((a > 1e-9 && b < -1e-9) || (a < -1e-9 && b > 1e-9)) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, y]) } })
  return out
}

/** lengkung lancip berpusat dua dari kaki kanan ke kaki kiri; `bagi` = letak titiknya (0 = kaki, 1 = puncak) */
const lancip = (r: number, h: number, ys: number, bagi: number[]): V2[] => {
  const c = Math.max(0, (h * h - r * r) / (2 * r)), R = r + c, A = Math.acos(c / R), kanan = bagi.map((t): V2 => [R * Math.cos(A * t) - c, ys + R * Math.sin(A * t)])
  return [...kanan, ...kanan.slice(0, -1).reverse().map(([x, y]): V2 => [-x, y])]
}
/** batas batu lengkung: 13 batu, batu puncaknya tepat di tengah */
const BATU = [0, 1, 2, 3, 4, 5, 6, 6.5].map((i) => i / 6.5), JARANG = [0, 0.35, 0.7, 1]

/** jendela bertingkat: lebar di bawah, menyempit berundak, lalu bulat di puncaknya */
export function bertingkat(cx: number, hw: number, y0: number, y1: number, r: Tingkat): V2[] {
  const H = y1 - y0, e = 0.46 * hw, yb = y1 - e, kanan: V2[] = r === 0
    ? [[hw, y0], [hw, y0 + 0.42 * H], [0.82 * hw, y0 + 0.42 * H], [0.82 * hw, y0 + 0.55 * H], [0.64 * hw, y0 + 0.55 * H], [0.64 * hw, y0 + 0.67 * H], [e, y0 + 0.67 * H], [e, yb], [e * 0.8, yb + e * 0.6], [e * 0.45, yb + e * 0.89]]
    : [[hw, y0], [hw, y0 + 0.45 * H], [e, y0 + 0.67 * H], [e, yb]]
  return [...kanan, [0, y1] as V2, ...kanan.slice().reverse().map(([x, y]): V2 => [-x, y])].map(([x, y]): V2 => [x + cx, y])
}
/** bidang putih berukir dengan jendela kisi di belakangnya. Dekat: lubang sungguhan berketebalan; jauh: kisinya ditempel di muka */
function berjendela(q: Kumpul, x0: number, x1: number, y0: number, y1: number, z: number, J: V2[][]) {
  const luar: V2[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
  if (q.r) { q.pola('timbul', luar, z); for (const j of J) q.berlubang('kisi', j, [], z + 0.05 * q.r); return }
  // kaki jendelanya sedikit di atas tepi bidang, supaya lubangnya tidak menyentuh garis luarnya
  q.berlubang('timbul', luar, J, z)
  for (const j of J) {
    const xs = j.map((p) => p[0]), ys = j.map((p) => p[1]); q.kotakPola('kisi', Math.min(...xs) - 0.05, Math.max(...xs) + 0.05, Math.min(...ys) - 0.05, Math.max(...ys) + 0.05, ML.kaca)
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2
    j.forEach((p, i) => { const s = j[(i + 1) % j.length]; q.empat([[p[0], p[1], ML.kaca], [s[0], s[1], ML.kaca], [s[0], s[1], z], [p[0], p[1], z]], [cx - (p[0] + s[0]) / 2, cy - (p[1] + s[1]) / 2, 0], 'krem') })
  }
}

/** pita biru, lis bergigi, tembok atap berukir berbukaan empat, dan penutup biru */
function mahkota(q: Kumpul, lebar: number, polos = false, y0: number = ML.pita, zb: number = ML.depan) {
  const w = lebar / 2, z = zb, k = Math.max(1, Math.round(lebar / 2.4))
  q.kotakPola('biru', -w, w, y0, ML.lis, z + 0.05); q.balok(-w, w, ML.lis, ML.pagar, z, z + 0.32, 'putih', 'gigi', k)
  if (polos) q.kotakPola('biru', -w, w, ML.pagar, ML.topi, z + 0.12)
  else {
    q.gambar('pagar', -w + 0.35, w - 0.35, ML.pagar, ML.topi, z, Math.max(1, Math.round((lebar - 0.7) / 9)))
    for (const s of [-1, 1]) { const [a, b] = s < 0 ? [-w, -w + 0.35] : [w - 0.35, w]; q.kotakPola('biru', a, b, ML.pagar, ML.topi, z + 0.14); if (q.r === 0) q.empat([[s * (w - 0.35), ML.pagar, z], [s * (w - 0.35), ML.pagar, z + 0.14], [s * (w - 0.35), ML.topi, z + 0.14], [s * (w - 0.35), ML.topi, z]], [-s, 0, 0], 'biru') }
    if (q.r < 2) putar(q, -w, z - 0.1, [[0.2, 30.1], [0.14, 30.35], [0.24, 30.6], [0.2, 30.95], [0, 31.05]], q.r ? 4 : 6, 'putih')
  }
  penutup(q, w, z)
}
function penutup(q: Kumpul, w: number, z: number, y: number = ML.topi) {
  q.kotakPola('biru', -w, w, y, ML.atas, z + 0.24); q.empat([[-w, ML.atas, -0.4], [w, ML.atas, -0.4], [w, ML.atas, z + 0.24], [-w, ML.atas, z + 0.24]], [0, 1, 0], 'biru')
  if (q.r < 2) { q.empat([[-w, y, z], [w, y, z], [w, y, z + 0.24], [-w, y, z + 0.24]], [0, -1, 0], 'biru'); q.empat([[-w, 26, -0.4], [w, 26, -0.4], [w, ML.atas, -0.4], [-w, ML.atas, -0.4]], [0, 0, -1], 'krem') }
}
/** benda putar tegak: profil [jari-jari, tinggi] dari bawah ke atas */
function putar(q: Kumpul, cx: number, cz: number, P: V2[], n: number, w: Warna, mulai = 0, halus = n > 5) {
  for (let i = 1; i < P.length; i++) {
    const [r0, y0] = P[i - 1], [r1, y1] = P[i], ny = (r0 - r1) / Math.max(1e-6, Math.hypot(r0 - r1, y1 - y0))
    for (let j = 0; j < n; j++) {
      const [a, b] = [j, j + 1].map((k) => mulai + (k / n) * 2 * Math.PI), at = (r: number, y: number, t: number): V3 => [cx + r * Math.sin(t), y, cz + r * Math.cos(t)], nn = (t: number): V3 => { const l = Math.sqrt(Math.max(0, 1 - ny * ny)); return [l * Math.sin(t), ny, l * Math.cos(t)] }, m = nn((a + b) / 2)
      q.empat([at(r0, y0, a), at(r0, y0, b), at(r1, y1, b), at(r1, y1, a)], m, w, undefined, halus ? [nn(a), nn(b), nn(b), nn(a)] : undefined)
    }
  }
}

/** tingkat atas satu petak (kaki sampai pita): bidang putih berukir, lengkung batu belang di atas dua kaki, blok berbunga, ambang ceruk dan jendela kisi */
function lengkungAtas(q: Kumpul, lebar: number, ro: number, ri: number, opsi: { ambang?: boolean; y0?: number } = {}) {
  const w = lebar / 2, ho = ro * 1.07, hi = ho - (ro - ri), ys = ML.puncak - ho, y0 = opsi.y0 ?? ML.kaki, bagi = q.r === 2 ? JARANG : BATU, O = lancip(ro, ho, ys, bagi), I = lancip(ri, hi, ys, bagi), yk = opsi.ambang === false ? y0 : 17.4, { depan: F, lapis: L, kaca: K } = ML
  // bidang depan: kiri, kanan, dan di atas lengkung
  for (const s of [-1, 1]) q.pola('timbul', s > 0 ? [[ro, y0], [w, y0], [w, ys], [ro, ys]] : [[-w, y0], [-ro, y0], [-ro, ys], [-w, ys]], F)
  q.berlubang('timbul', [[w, ys], [w, ML.pita], [-w, ML.pita], [-w, ys], ...O.slice().reverse()], [], F)
  // batu lengkung berselang gelap dan terang, juga di kakinya
  for (let i = 1; i < O.length; i++) {
    const p = O[i - 1], s = O[i], a = I[i - 1], b = I[i], m: V3 = [-(p[0] + s[0]) / 2, ys - (p[1] + s[1]) / 2, 0], ke = Math.min(i - 1, O.length - 1 - i), c: Warna = ke % 2 ? 'putih' : 'hitam'
    q.empat([[p[0], p[1], L], [s[0], s[1], L], [b[0], b[1], L], [a[0], a[1], L]], [0, 0, 1], c)
    if (q.r === 2) continue
    q.empat([[a[0], a[1], K], [b[0], b[1], K], [b[0], b[1], L], [a[0], a[1], L]], m, c); q.empat([[p[0], p[1], L], [s[0], s[1], L], [s[0], s[1], F], [p[0], p[1], F]], m, 'hitam')
  }
  const n = q.r === 2 ? 2 : Math.max(2, Math.round((ys - y0) / 1.3))
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const a = ys - ((ys - y0) * i) / n, b = ys - ((ys - y0) * (i + 1)) / n, c: Warna = i % 2 ? 'hitam' : 'putih', [x0, x1] = s > 0 ? [ri, ro] : [-ro, -ri]
    q.empat([[x0, b, L], [x1, b, L], [x1, a, L], [x0, a, L]], [0, 0, 1], c)
    if (q.r < 2) { q.empat([[s * ri, b, K], [s * ri, b, L], [s * ri, a, L], [s * ri, a, K]], [-s, 0, 0], c); q.empat([[s * ro, b, L], [s * ro, b, F], [s * ro, a, F], [s * ro, a, L]], [-s, 0, 0], 'hitam') }
  }
  // lis putih tipis di tepi lengkung dan bola di puncaknya
  if (q.r === 0) {
    const T = lancip(ro + 0.12, ho + 0.13, ys, bagi)
    for (let i = 1; i < O.length; i++) { const [p, s, a, b] = [O[i - 1], O[i], T[i - 1], T[i]]; q.empat([[p[0], p[1], F + 0.04], [s[0], s[1], F + 0.04], [b[0], b[1], F + 0.04], [a[0], a[1], F + 0.04]], [0, 0, 1], 'krem') }
    if (ro > 2) for (let i = 0; i < 8; i++) { const [a, b] = [i, i + 1].map((k) => (k / 8) * 2 * Math.PI); q.segitiga([[0, 24.4, F + 0.22], [0.27 * Math.cos(a), 24.4 + 0.27 * Math.sin(a), F + 0.02], [0.27 * Math.cos(b), 24.4 + 0.27 * Math.sin(b), F + 0.02]], [POLOS, POLOS, POLOS], [0, 0, 1], 'krem') }
  }
  // blok berbunga di atas kepala tiang
  if (w - ro > 0.3) for (const s of [-1, 1]) q.gambar('mawar', s > 0 ? ro + 0.02 : -w, s > 0 ? w : -ro - 0.02, y0, y0 + 2.7, F + 0.05)
  if (q.r < 2) for (const s of [-1, 1]) q.empat([[s * ri, y0, K], [s * w, y0, K], [s * w, y0, F], [s * ri, y0, F]], [0, -1, 0], 'krem')
  // jendela kisi, ambang berceruk, dan bidang gelap berbintang di bawahnya
  q.berlubang('kisi', [...lancip(ri + 0.02, hi + 0.02, ys, q.r ? JARANG : BATU), [-ri - 0.02, yk], [ri + 0.02, yk]], [], K)
  if (opsi.ambang !== false) { q.balok(-ri, ri, 16, 17.4, K, 0.8, 'putih', 'ceruk', Math.max(1, Math.round(ri / 1.75))); q.balok(-ri, ri, y0, 16, K, 0.5, 'krem'); if (q.r < 2) q.gambar('bintang', -ri * 0.8, ri * 0.8, 14.65, 15.8, 0.53) }
}

/** alas granit, pilar biru di belakang tiang, dan muka dalam pilarnya */
function dasar(q: Kumpul, w: number, h: number, z: number = ML.pilar, y1: number = ML.kaki, bolong = 0) {
  for (const s of [-1, 1]) { const [a, b] = s > 0 ? [h, w] : [-w, -h]; q.kotakPola('biru', a, b, ML.alas, y1, z); if (q.r < 2) q.empat([[s * h, ML.alas, ML.kaca], [s * h, ML.alas, z], [s * h, y1, z], [s * h, y1, ML.kaca]], [-s, 0, 0], 'biru') }
  if (bolong) { for (const s of [-1, 1]) q.balok(s > 0 ? bolong : -w, s > 0 ? w : -bolong, 0, ML.alas, 0, z + 0.1, 'granit') } else q.balok(-w, w, 0, ML.alas, 0, ML.depan, 'granit')
}
/** tiga (atau satu) jendela bertingkat di bidang putih berukir di atas `y0` */
function tigaJendela(q: Kumpul, h: number, y0: number, satu = false) { const c = (2 * h) / 3; berjendela(q, -h, h, y0, ML.kaki, ML.pilar, satu ? [bertingkat(0, h * 0.62, y0 + 0.06, 13.1, q.r)] : [[-1, 12.3], [0, 13.1], [1, 12.3]].map(([i, y]) => bertingkat(i * c, i ? c * 0.34 : c * 0.42, y0 + 0.06, y, q.r))) }

/** petak sisi panjang: jendela bertingkat di atas, pintu kisi tinggi di bawah, dipisah balok putih berpita belang */
function lengkung(q: Kumpul) {
  const w = 9.85 / 2, h = ML.ri; dasar(q, w, h); q.kotakPola('kisi', -h, h, ML.alas, 7.2, ML.kaca); tigaJendela(q, h, 8.7)
  q.balok(-h, h, 7.9, 8.7, ML.kaca, 0.55, 'putih'); q.gambar('belang', -h, h, 7.2, 7.9, 0.42, 1); if (q.r < 2) for (const x of [-1.17, 1.17]) q.balok(x - 0.13, x + 0.13, ML.alas, 9.6, ML.kaca, 0.58, 'krem')
  lengkungAtas(q, 9.85, ML.ro, h); mahkota(q, 9.85)
}
/** petak ujung Safa: di tingkat bawahnya jendela lebar berbingkai batu belang */
function kotak(q: Kumpul) {
  const w = 9.85 / 2, h = ML.ri; dasar(q, w, h); q.kotakPola('kisi', -h, h, ML.alas, 3.2, ML.kaca); tigaJendela(q, h, 8.2); q.balok(-h, h, 3.2, 8.2, ML.kaca, 0.75, 'putih', 'kotak'); lengkungAtas(q, 9.85, ML.ro, h); mahkota(q, 9.85)
}
export const L_SEMPIT = 5.2
/** relung sempit di antara lengkung ujung Safa: bingkai persegi batu belang, jendela lancip di dalamnya */
function sempit(q: Kumpul) {
  const w = L_SEMPIT / 2, h = 1.6, o = 1.95, { depan: F, lapis: L, kaca: K } = ML, y1 = 23.9, y2 = 22.8
  dasar(q, w, h); q.kotakPola('kisi', -h, h, ML.alas, 3.2, K); tigaJendela(q, h, 8.2, true); q.balok(-h, h, 3.2, 8.2, K, 0.75, 'putih', 'kotak')
  q.kotakPola('timbul', -w, -o, ML.kaki, ML.pita, F); q.kotakPola('timbul', o, w, ML.kaki, ML.pita, F); q.kotakPola('timbul', -o, o, y1, ML.pita, F)
  const n = q.r === 2 ? 3 : 7, d = 1.45
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const a = ML.kaki + ((y2 - ML.kaki) * i) / n, b = ML.kaki + ((y2 - ML.kaki) * (i + 1)) / n, c: Warna = i % 2 ? 'putih' : 'hitam'; q.empat([[s * d, a, L], [s * o, a, L], [s * o, b, L], [s * d, b, L]], [0, 0, 1], c); if (q.r < 2) q.empat([[s * d, a, K], [s * d, a, L], [s * d, b, L], [s * d, b, K]], [-s, 0, 0], c) }
  for (let i = 0; i < 7; i++) { const a = -1 + (2 * i) / 7, b = -1 + (2 * (i + 1)) / 7; q.empat([[a * d, y2, L], [b * d, y2, L], [b * o, y1, L], [a * o, y1, L]], [0, 0, 1], i % 2 ? 'putih' : 'hitam') }
  if (q.r < 2) { for (const s of [-1, 1]) { q.empat([[s * o, ML.kaki, L], [s * o, ML.kaki, F], [s * o, y1, F], [s * o, y1, L]], [-s, 0, 0], 'hitam'); q.empat([[s * d, ML.kaki, K], [s * w, ML.kaki, K], [s * w, ML.kaki, F], [s * d, ML.kaki, F]], [0, -1, 0], 'krem') } q.empat([[-o, y1, L], [o, y1, L], [o, y1, F], [-o, y1, F]], [0, -1, 0], 'hitam'); q.empat([[-d, y2, K], [d, y2, K], [d, y2, L], [-d, y2, L]], [0, -1, 0], 'putih') }
  const J: V2[] = [...lancip(0.95, 1.25, 20.8, q.r ? JARANG : BATU), [-0.95, 17.6], [0.95, 17.6]]; berjendela(q, -d, d, 17.4, y2, 0.35, [J])
  q.balok(-d, d, 16, 17.4, K, 0.8, 'putih', 'ceruk'); q.balok(-d, d, ML.kaki, 16, K, 0.5, 'krem'); if (q.r < 2) q.gambar('bintang', -1.2, 1.2, 14.8, 15.6, 0.53); mahkota(q, L_SEMPIT)
}

/** kanopi genting hijau di atas dua konsol putih; sisi bawahnya di `y` */
function kanopi(q: Kumpul, h: number, y: number, z0: number, z1: number) {
  const e = h + 0.35, a: V3 = [-e, y + 0.35, z1], b: V3 = [e, y + 0.35, z1], c: V3 = [h * 0.7, y + 1.15, z0], d: V3 = [-h * 0.7, y + 1.15, z0]
  q.empat([a, b, c, d], [0, 1, 1], 'hijau'); for (const s of [-1, 1]) q.segitiga([[s * e, y + 0.35, z1], [s * e, y + 0.35, z0], [s * h * 0.7, y + 1.15, z0]], [POLOS, POLOS, POLOS], [s, 1, 0], 'hijau')
  q.balok(-e, e, y, y + 0.35, z0, z1, 'putih'); if (q.r < 2) for (const s of [-1, 1]) { q.balok(s * h - 0.09, s * h + 0.09, y - 0.25, y, z0, z1 - 0.25, 'putih'); q.balok(s * h - 0.09, s * h + 0.09, y - 0.8, y - 0.25, z0, z0 + 0.45, 'putih') }
}
export const L_SISI = 3.4
/** petak tepi ujung Marwah: lengkung sempit di atas pintu berkanopi (pintunya hiasan, tertutup) */
function sisiMarwah(q: Kumpul) {
  const w = L_SISI / 2, h = 1.05; dasar(q, w, h); q.kotakPola('kisi', -h, h, ML.alas, 5.6, ML.kaca); berjendela(q, -h, h, 5.6, ML.kaki, ML.pilar, [bertingkat(-0.5, 0.36, 8.6, 13, q.r), bertingkat(0.5, 0.36, 8.6, 13, q.r)])
  kanopi(q, 1.15, 5.6, ML.pilar, 1.7); lengkungAtas(q, L_SISI, 1.45, h); atasMarwah(q, L_SISI, 2)
}
/** ujung Marwah: seluruh bagian di bawah pita dipendekkan, lalu pita, lis, deret jendela dan penutup biru */
function atasMarwah(q: Kumpul, lebar: number, jendela: number) {
  const k = ML.marwah, w = lebar / 2, y0 = ML.pita * k, y1 = 22.4, y2 = 22.9, y3 = 28.4, z = ML.depan
  for (let i = 1; i < q.pos.length; i += 3) q.pos[i] *= k
  q.kotakPola('biru', -w, w, y0, y1, z + 0.05); q.balok(-w, w, y1, y2, z, z + 0.32, 'putih', 'gigi', Math.max(1, Math.round(lebar / 2.4)))
  if (jendela) {
    const c = Math.min(1.75, (lebar - 0.5) / jendela), J = Array.from({ length: jendela }, (_, i): V2[] => { const x = (i - (jendela - 1) / 2) * c, r = c * 0.36, tengah = jendela === 3 && i === 1; return [...lancip(r, r * 1.35, 26 + (tengah ? 0.4 : 0), q.r ? JARANG : BATU), [-r, 23.5], [r, 23.5]].map(([a, b]): V2 => [a + x, b]) })
    berjendela(q, -w, w, y2, y3, z, []); for (const j of J) { q.berlubang('kisi', j, [], z + 0.04); if (q.r === 0) for (let i = 1; i < j.length - 2; i++) { const [a, b] = [j[i - 1], j[i]], cx = (j[0][0] + j[j.length - 3][0]) / 2, l = ([x, y]: V2): V3 => [cx + (x - cx) * 1.2, 26 + (y - 26) * 1.16, z + 0.08]; q.empat([[a[0], a[1], z + 0.08], [b[0], b[1], z + 0.08], l(b), l(a)], [0, 0, 1], i % 2 ? 'hitam' : 'putih') } }
  } else q.kotakPola('biru', -w, w, y2, y3, z + 0.1)
  penutup(q, w, z, y3)
}
export const L_UJUNG = 8.9
/** lengkung utama ujung Marwah: jendela kisi, bidang biru, lalu balkon putih berjendela tiga di atas pintu yang gelap */
function ujung(q: Kumpul) {
  const w = L_UJUNG / 2, ro = 3.85, h = 3.2; dasar(q, w, h); q.kotakPola('kisi', -h, h, ML.alas, 4.4, ML.kaca); q.kotakPola('biru', -h, h, 11.8, 16.6, ML.pilar); q.balok(-h, h, 16.6, 17.4, ML.kaca, 0.65, 'biru', 'biru')
  q.balok(-h, h, 4.4, 11.8, ML.kaca, 0.8, 'putih', 'balkon'); lengkungAtas(q, L_UJUNG, ro, h, { ambang: false, y0: ML.kaki }); atasMarwah(q, L_UJUNG, 3)
}
/** kedua sisi tebal satu petak, terlihat bila petak sebelahnya lebih masuk */
function samping(q: Kumpul, w: number, z: number, y0 = 0, y1: number = ML.pita) { for (const s of [-1, 1]) q.empat([[s * w, y0, 0], [s * w, y0, z], [s * w, y1, z], [s * w, y1, 0]], [s, 0, 0], 'biru') }
/** pilar biru polos setinggi dinding */
function polos(q: Kumpul) { samping(q, 0.5, ML.depan); q.kotakPola('biru', -0.5, 0.5, ML.alas, ML.pita, ML.depan); q.balok(-0.5, 0.5, 0, ML.alas, 0, ML.depan + 0.1, 'granit'); mahkota(q, 1, true) }
function polosMarwah(q: Kumpul) { samping(q, 0.5, ML.depan); q.kotakPola('biru', -0.5, 0.5, ML.alas, ML.pita, ML.depan); q.balok(-0.5, 0.5, 0, ML.alas, 0, ML.depan + 0.1, 'granit'); atasMarwah(q, 1, 0) }
/** lajur sempit di antara pilar biru dan petak pertama; tiang pertamanya berdiri di depan lajur ini */
function tepi(q: Kumpul) { q.kotakPola('biru', -0.5, 0.5, ML.alas, ML.kaki, ML.pilar); q.balok(-0.5, 0.5, 0, ML.alas, 0, ML.depan, 'granit'); q.kotakPola('timbul', -0.5, 0.5, ML.kaki, ML.pita, ML.depan); q.gambar('mawar', -0.5, 0.5, ML.kaki, ML.blok, ML.depan + 0.06); q.empat([[-0.5, ML.kaki, 0], [0.5, ML.kaki, 0], [0.5, ML.kaki, ML.depan], [-0.5, ML.kaki, ML.depan]], [0, -1, 0], 'krem'); mahkota(q, 1, true) }
/** mahkota saja, di atas atap masjid */
function atas(q: Kumpul) { q.kotakPola('biru', -9.85 / 2, 9.85 / 2, 20.4, ML.pita, ML.depan); mahkota(q, 9.85) }
/** pilar sudut persegi, asalnya tepat di sudut garis dinding */
export const SUDUT = 1.28
function sudut(q: Kumpul) {
  const muka = (g: (q: Kumpul) => void) => { const s = new Kumpul(q.r); g(s); for (let k = 0; k < 4; k++) { const [c, d] = [[1, 0], [0, 1], [-1, 0], [0, -1]][k]; for (let i = 0; i < s.pos.length; i += 3) { const [x, z, nx, nz] = [s.pos[i], s.pos[i + 2], s.nor[i], s.nor[i + 2]]; q.pos.push(x * c + z * d, s.pos[i + 1], -x * d + z * c); q.nor.push(nx * c + nz * d, s.nor[i + 1], -nx * d + nz * c) } q.uv.push(...s.uv); q.col.push(...s.col) } }
  const R = SUDUT, e = R + 0.32
  muka((s) => { s.kotakPola('biru', -R, R, ML.alas, ML.lis, R); s.kotakPola('biru', -R - 0.08, R + 0.08, ML.pagar, ML.topi, R + 0.08); s.balok(-R - 0.05, R + 0.05, 0, ML.alas, 0, R + 0.05, 'granit'); s.balok(-e, e, ML.lis, ML.pagar, 0, e, 'putih', 'gigi'); s.kotakPola('biru', -R - 0.24, R + 0.24, ML.topi, ML.atas, R + 0.24); s.segitiga([[-R - 0.24, ML.atas, R + 0.24], [R + 0.24, ML.atas, R + 0.24], [0, ML.atas, 0]], [POLOS, POLOS, POLOS], [0, 1, 0], 'biru') })
  if (q.r < 2) putar(q, 0, 0, [[0.3, 30.1], [0.2, 30.45], [0.34, 30.8], [0.28, 31.25], [0, 31.4]], 6, 'putih')
}
/** tiang bulat berkaki gembung: alas granit, kaki gembung, badan, dan kepala beralur; tingginya sampai blok berbunga */
function tiang(q: Kumpul) {
  const { z, r, bulat: B } = ML.tiang, n = [14, 8, 5][q.r], a = Math.PI / n
  q.balok(-0.82, 0.82, 0, ML.alas, 0, z + 0.8, 'granit')
  const P: V2[] = q.r === 2 ? [[B, ML.alas], [B, 3.6], [r, 4.6], [r, 12.6], [0.85, ML.kaki]] : q.r === 1 ? [[0.78, ML.alas], [0.62, 1.7], [B, 3], [0.55, 4.3], [r, 4.8], [r, 12.5], [0.58, 13.4], [0.86, ML.kaki]]
    : [[0.8, ML.alas], [0.8, 1.45], [0.6, 1.7], [0.62, 2.1], [B, 2.9], [0.74, 3.5], [0.58, 4.1], [0.68, 4.3], [0.68, 4.6], [r, 4.8], [r, 12.2], [0.6, 12.3], [0.6, 12.5], [0.54, 12.6], [0.6, 13.5], [0.86, 14.1], [0.86, ML.kaki]]
  putar(q, 0, z, P, n, 'krem', a)
  if (q.r === 0) for (let i = 0; i < 14; i++) { const t = (i / 14) * 2 * Math.PI, s = Math.sin(t), c = Math.cos(t), at = (rr: number, y: number, d: number): V3 => [rr * s + d * c, y, z + rr * c - d * s]; if (c > -0.5) q.empat([at(0.56, 12.62, -0.05), at(0.56, 12.62, 0.05), at(0.63, 13.5, 0.05), at(0.63, 13.5, -0.05)], [s, 0, c], 'teduh') }
}

/** bukaan yang bisa dilewati: [setengah lebar, bawah, atas] di petak pintu dan mezanin; sama dengan config/pintuMasaa.ts (dijaga tes) */
export const BUKAAN = { pintu: [1.4, 0, 4.2], mezanin: [1.4, 5.25, 8.85] } as const
/** petak pintu bernomor: relung dangkal berkanopi, satu jendela bertingkat, dan lengkung sempit di atasnya */
function petakPintu(q: Kumpul, [h, a, b]: readonly [number, number, number], berkanopi: boolean) {
  const w = 2.25, z = 0.26, x = 1.9, y1 = berkanopi ? 8 : 11; samping(q, w, 0.8, 0, ML.kaki)
  for (const s of [-1, 1]) { q.kotakPola('biru', s > 0 ? x : -w, s > 0 ? w : -x, ML.alas, ML.kaki, 0.8); q.balok(s > 0 ? x : -w, s > 0 ? w : -x, 0, ML.alas, 0, 0.9, 'granit'); q.empat([[s * x, 0, z], [s * x, 0, 0.8], [s * x, y1, 0.8], [s * x, y1, z]], [-s, 0, 0], 'biru'); q.kotakPola('biru', s > 0 ? h : -x, s > 0 ? x : -h, 0, y1, z); q.empat([[s * h, a, -0.5], [s * h, a, z], [s * h, b, z], [s * h, b, -0.5]], [-s, 0, 0], 'putih'); if (q.r < 2) q.balok(s > 0 ? h : -h - 0.16, s > 0 ? h + 0.16 : -h, a, b, z, z + 0.08, 'putih') }
  q.kotakPola('biru', -h, h, b, y1, z); if (a) q.kotakPola('biru', -h, h, 0, a, z); q.empat([[-h, b, -0.5], [h, b, -0.5], [h, b, z], [-h, b, z]], [0, -1, 0], 'putih'); if (q.r < 2) q.balok(-h - 0.16, h + 0.16, b, b + 0.16, z, z + 0.08, 'putih')
  q.balok(-x, x, y1 - 0.3, y1, z, 0.85, 'putih'); berjendela(q, -x, x, y1, ML.kaki, 0.7, berkanopi ? [bertingkat(0, 0.85, y1 + 0.3, 13.6, q.r)] : []); q.empat([[-w, ML.kaki, 0.7], [w, ML.kaki, 0.7], [w, ML.kaki, ML.depan], [-w, ML.kaki, ML.depan]], [0, -1, 0], 'krem')
  if (berkanopi) kanopi(q, 1.7, 6, z, 1.75); lengkungAtas(q, 4.5, 1.75, 1.2); mahkota(q, 4.5)
}
/** petak sempit untuk ruas yang terlalu pendek bagi lengkung besar: jendela bertingkat di atas jendela lebar berbingkai belang */
export const L_SEDANG = 4.5
function sedang(q: Kumpul) {
  const w = L_SEDANG / 2, h = 1.4; dasar(q, w, h, 0.9); q.kotakPola('kisi', -h, h, ML.alas, 3.2, ML.kaca); q.balok(-h, h, 3.2, 8.2, ML.kaca, 0.75, 'putih', 'kotak'); berjendela(q, -h, h, 8.2, ML.kaki, ML.pilar, [bertingkat(0, 0.85, 8.6, 13.4, q.r)])
  q.empat([[-w, ML.kaki, 0.3], [w, ML.kaki, 0.3], [w, ML.kaki, ML.depan], [-w, ML.kaki, ML.depan]], [0, -1, 0], 'krem'); lengkungAtas(q, L_SEDANG, 1.75, 1.2); mahkota(q, L_SEDANG)
}
/** gerbang Bab As-Salam dan An-Nabi: bukaan lancip 10 m berbatu belang, tiga lengkung di atasnya */
export const GERBANG = { half: 5, kaki: 4.4, puncak: 8.6, w: 17 } as const
/** muka masuk bangunan naik */
export const MUKA = { half: 5.3, h: 5, w: 13 } as const
function tigaAtas(q: Kumpul, lebar: number, ro: number) { for (const i of [-1, 0, 1]) { const s = new Kumpul(q.r); s.dx = (i * lebar) / 3; lengkungAtas(s, lebar / 3, ro, ro - 0.55); q.pos.push(...s.pos); q.uv.push(...s.uv); q.nor.push(...s.nor); q.col.push(...s.col) } q.empat([[-lebar / 2, ML.kaki, 0.8], [lebar / 2, ML.kaki, 0.8], [lebar / 2, ML.kaki, ML.depan], [-lebar / 2, ML.kaki, ML.depan]], [0, -1, 0], 'krem') }
function gerbang(q: Kumpul) {
  const { half: r, kaki: ys, puncak, w: L } = GERBANG, w = L / 2, h = puncak - ys, bagi = q.r === 2 ? JARANG : BATU, I = lancip(r, h, ys, bagi), O = lancip(r + 0.85, h + 1, ys, bagi), z = 0.8, D = -0.5; samping(q, w, z, 0, ML.kaki)
  for (const s of [-1, 1]) { q.kotakPola('biru', s > 0 ? r : -w, s > 0 ? w : -r, ML.alas, ys, z); q.balok(s > 0 ? r : -w, s > 0 ? w : -r, 0, ML.alas, 0, z + 0.1, 'granit'); q.empat([[s * r, 0, D], [s * r, 0, z], [s * r, ys, z], [s * r, ys, D]], [-s, 0, 0], 'krem'); if (q.r < 2) for (const x of [6.9]) { q.balok(s * x - 0.7, s * x + 0.7, 2.6, 8.4, z, z + 0.06, 'putih', 'timbul'); q.pola('kisi', bertingkat(s * x, 0.5, 2.9, 8, q.r === 0 ? 1 : q.r), z + 0.1) } }
  q.berlubang('biru', [[w, ys], [w, ML.kaki], [-w, ML.kaki], [-w, ys], ...I.slice().reverse()], [], z)
  for (let i = 1; i < I.length; i++) {
    const [a, b, c, d] = [I[i - 1], I[i], O[i], O[i - 1]], ke = Math.min(i - 1, I.length - 1 - i)
    q.empat([[a[0], a[1], z + 0.1], [b[0], b[1], z + 0.1], [c[0], c[1], z + 0.1], [d[0], d[1], z + 0.1]], [0, 0, 1], ke % 2 ? 'putih' : 'hitam'); q.empat([[a[0], a[1], D], [b[0], b[1], D], [b[0], b[1], z + 0.1], [a[0], a[1], z + 0.1]], [-(a[0] + b[0]) / 2, ys - (a[1] + b[1]) / 2, 0], ke % 2 ? 'putih' : 'krem')
    // muka dalam di atas bukaan, terlihat dari ruang Mas'a
    if (Math.abs(b[0] - a[0]) > 1e-4) q.empat([[a[0], a[1], D], [b[0], b[1], D], [b[0], 12, D], [a[0], 12, D]], [0, 0, -1], 'krem')
  }
  tigaAtas(q, L, 2); mahkota(q, L)
}
function muka(q: Kumpul) {
  const { half: h, h: y, w: L } = MUKA, w = L / 2, z = 0.8; samping(q, w, z, 0, ML.kaki)
  for (const s of [-1, 1]) { q.kotakPola('biru', s > 0 ? h : -w, s > 0 ? w : -h, ML.alas, y, z); q.balok(s > 0 ? h : -w, s > 0 ? w : -h, 0, ML.alas, 0, z + 0.1, 'granit'); q.empat([[s * h, 0, -0.2], [s * h, 0, z], [s * h, y, z], [s * h, y, -0.2]], [-s, 0, 0], 'krem') }
  q.empat([[-h, y, -0.2], [h, y, -0.2], [h, y, z], [-h, y, z]], [0, -1, 0], 'krem'); q.balok(-h, h, y, y + 0.7, z, z + 0.1, 'putih', 'belang', 2); q.kotakPola('biru', -w, w, y, 8.9, z); q.balok(-w, w, 8.9, 9.3, z, z + 0.25, 'putih')
  berjendela(q, -w, w, 9.3, ML.kaki, z, []); for (const i of [-1, 0, 1]) for (const k of [-0.75, 0.75]) q.berlubang('kisi', bertingkat((i * L) / 3 + k, 0.5, 9.7, 13.6, q.r === 0 ? 0 : 1), [], z + 0.05); tigaAtas(q, L, 1.75); mahkota(q, L)
}

/** kubah landai ujung Safa di atas leher terbuka bertiang; asalnya di atap Mas'a. Ukurannya dari `UJUNG` */
function kubahSafa(q: Kumpul, u: { kubah: number; leher: number; puncak: number }) {
  const R = u.kubah, H = u.leher, n = [48, 28, 16][q.r], N = 12, a0 = Math.PI / n
  putar(q, 0, 0, [[R - 0.3, 0], [R - 0.3, 0.7], [R - 1.9, 0.7]], n, 'putih', a0)
  // tiang persegi berkepala lebar
  for (let i = 0; i < N; i++) { const t = (i / N) * 2 * Math.PI, s = Math.sin(t), c = Math.cos(t), kot = (e: number, y0: number, y1: number, w: Warna) => { const P: [number, number][] = [[-e, -e], [e, -e], [e, e], [-e, e]], at = ([x, z]: [number, number], y: number): V3 => [(R - 1.1 + z) * s + x * c, y, (R - 1.1 + z) * c - x * s]; P.forEach((p, k) => { const o = P[(k + 1) % 4], m = [(p[0] + o[0]) / 2, (p[1] + o[1]) / 2]; q.empat([at(p, y0), at(o, y0), at(o, y1), at(p, y1)], [m[1] * s + m[0] * c, 0, m[1] * c - m[0] * s], w) }) }; kot(0.5, 0.7, 2.6, 'krem'); if (q.r < 2) kot(0.72, 2.2, 2.6, 'putih') }
  // langit-langit, balok cincin, pelipit bergigi, dan kubahnya
  putar(q, 0, 0, [[R - 1.9, 2.6], [R - 0.35, 2.6]], n, 'krem', a0); for (let j = 0; j < n; j++) { const [a, b] = [j, j + 1].map((k) => a0 + (k / n) * 2 * Math.PI), r = R - 1.9; q.segitiga([[r * Math.sin(a), 2.6, r * Math.cos(a)], [r * Math.sin(b), 2.6, r * Math.cos(b)], [0, 3.6, 0]], [POLOS, POLOS, POLOS], [0, -1, 0], 'putih') }
  putar(q, 0, 0, [[R - 0.35, 2.6], [R - 0.35, 3.2]], n, 'putih', a0)
  for (let j = 0; j < n; j++) { const [a, b] = [j, j + 1].map((k) => a0 + (k / n) * 2 * Math.PI), at = (r: number, y: number, t: number): V3 => [r * Math.sin(t), y, r * Math.cos(t)]; q.empat([at(R - 0.35, 3.2, a), at(R - 0.35, 3.2, b), at(R, H - 0.25, b), at(R, H - 0.25, a)], [Math.sin((a + b) / 2), -0.3, Math.cos((a + b) / 2)], 'polos', G.gigi) }
  putar(q, 0, 0, [[R, H - 0.25], [R, H], [R - 0.9, H + 0.25]], n, 'putih', a0)
  // busur landai dari cucuran sampai puncaknya
  const r = R - 0.9, h = u.puncak - H - 0.25, B = (r * r + h * h) / (2 * h), k = [9, 5, 3][q.r]
  putar(q, 0, 0, Array.from({ length: k + 1 }, (_, i): V2 => { const t = Math.asin(r / B) * (1 - i / k); return [B * Math.sin(t), u.puncak - B + B * Math.cos(t)] }), n, 'bata', a0)
  if (q.r < 2) putar(q, 0, 0, [[0.5, u.puncak - 0.1], [0.3, u.puncak + 0.4], [0.55, u.puncak + 0.9], [0.14, u.puncak + 1.4], [0.32, u.puncak + 1.8], [0.07, u.puncak + 2.2], [0, u.puncak + 3.2]], 8, 'emas')
}

export type NamaBentuk = 'ms_lengkung' | 'ms_kotak' | 'ms_sempit' | 'ms_ujung' | 'ms_ujung_sisi' | 'ms_ujung_polos' | 'ms_polos' | 'ms_tepi' | 'ms_atas' | 'ms_sudut' | 'ms_tiang' | 'ms_pintu' | 'ms_mezanin' | 'ms_sedang' | 'ms_gerbang' | 'ms_muka'
const BUAT: Record<NamaBentuk, (q: Kumpul) => void> = {
  ms_lengkung: lengkung, ms_kotak: kotak, ms_sempit: sempit, ms_ujung: ujung, ms_ujung_sisi: sisiMarwah, ms_ujung_polos: polosMarwah, ms_polos: polos, ms_tepi: tepi, ms_atas: atas, ms_sudut: sudut, ms_tiang: tiang,
  ms_pintu: (q) => petakPintu(q, BUKAAN.pintu, true), ms_mezanin: (q) => petakPintu(q, BUKAAN.mezanin, false), ms_sedang: sedang, ms_gerbang: gerbang, ms_muka: muka,
}
export const NAMA_BENTUK = Object.keys(BUAT) as NamaBentuk[]
export function bentukMasaa(n: NamaBentuk, r: Tingkat) { const q = new Kumpul(r); BUAT[n](q); return q.geometri() }
export function bentukKubahSafa(u: { kubah: number; leher: number; puncak: number }, r: Tingkat) { const q = new Kumpul(r); kubahSafa(q, u); return q.geometri() }
/** atap ruang di balik dinding ujung Safa: garis luarnya relatif terhadap tengah dinding selatan */
export function bentukAtapSafa(garis: V2[]) { const q = new Kumpul(0); for (let i = 1; i < garis.length; i++) { const [a, b] = [garis[i - 1], garis[i]]; q.segitiga([[0, 29.95, 0], [a[0], 29.95, a[1]], [b[0], 29.95, b[1]]], [POLOS, POLOS, POLOS], [0, 1, 0], 'putih') } return q.geometri() }
