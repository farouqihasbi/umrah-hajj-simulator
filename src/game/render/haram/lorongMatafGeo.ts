import * as THREE from 'three'
import { DINDING } from '../../config/dindingMataf'
import { HH, RING_SIDES, type Pt } from '../../config/haram'
import { LORONG_MATAF as L, diPetak, garisHitam, garisLorong, lantaiLorong, petakLangit, pilarDalam, pilarLorong, type PetakLangit, type PilarLorong } from '../../config/lorongMataf'
import { pagarLorong } from '../../data/haramVertikal'
import { capGeo } from './geo'

/** Bentuk lorong di bawah teras (config/lorongMataf.ts), digambar sendiri: pilar lebar berkepala sarang tawon, langit-langit petak bintang, lantai marmer dan garis hitamnya */
type V3 = [number, number, number]
type Uv = readonly [number, number, number, number]
/** petak gambar di `lorongTexture` (render/textures.ts): [u0, v0, u1, v1] */
const px = (x: number, y: number, w: number, h: number): Uv => [(x + 1) / 1024, 1 - (y + h - 1) / 1024, (x + w - 1) / 1024, 1 - (y + 1) / 1024]
export const GAMBAR = {
  bintang: px(0, 0, 512, 512), badan: px(512, 0, 256, 512), kepala: px(768, 0, 256, 256), kubah: px(768, 256, 256, 256),
  kerawang: px(0, 512, 1024, 64), sulur: px(0, 576, 1024, 64), celah: px(0, 640, 1024, 32), krem: px(0, 680, 1024, 100), batu: px(0, 790, 1024, 100), hitam: px(0, 900, 1024, 56), panel: px(0, 960, 512, 64),
} as const

/** pengumpul segi empat bertekstur dalam koordinat dunia; `n` = arah kira-kira muka depannya */
export class Rakit {
  pos: number[] = []; uv: number[] = []; nor: number[] = []
  segitiga(p: V3[], t: [number, number][], n: V3) {
    const [a, b, c] = p, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    let m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(m[0], m[1], m[2])
    if (l < 1e-9) return
    const balik = m[0] * n[0] + m[1] * n[1] + m[2] * n[2] < 0; m = m.map((k) => ((balik ? -1 : 1) * k) / l)
    for (const i of balik ? [0, 2, 1] : [0, 1, 2]) { this.pos.push(...p[i]); this.uv.push(...t[i]); this.nor.push(m[0], m[1], m[2]) }
  }
  muka(p: V3, q: V3, r: V3, t: V3, [u0, v0, u1, v1]: Uv, n: V3) { this.segitiga([p, q, r], [[u0, v0], [u1, v0], [u1, v1]], n); this.segitiga([p, r, t], [[u0, v0], [u1, v1], [u0, v1]], n) }
  geometri() {
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    g.computeBoundingSphere(); return g
  }
}
/** potongan mendatar petak gambar */
export const potongUv = ([u0, v0, u1, v1]: Uv, a: number, b: number, c = 0, d = 1): Uv => [u0 + (u1 - u0) * a, v0 + (v1 - v0) * c, u0 + (u1 - u0) * b, v0 + (v1 - v0) * d]

/** pilar bersudut terpotong: alas hitam, badan berbingkai, kepala sarang tawon tiga susun yang melebar, lalu balok penumpu */
function pilar(q: Rakit, p: PilarLorong) {
  const { potong: c, alas, kepala } = L.pilar, atas = L.bawah, h = atas - 0.55 - kepala
  /** delapan titik keliling: setengah lebar w, setengah tebal d, potongan sudut k */
  const keliling = (w: number, d: number, k: number, y: number): V3[] => ([[-w + k, d], [w - k, d], [w, d - k], [w, -d + k], [w - k, -d], [-w + k, -d], [-w, -d + k], [-w, d - k]] as const).map(([u, v]) => { const [x, z] = diPetak(p, u, v); return [x, y, z] })
  const ruas = (a: V3[], b: V3[], lebar: Uv, sudut: Uv) => { for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, n: V3 = [(a[i][0] + a[j][0]) / 2 - p.x, 0, (a[i][2] + a[j][2]) / 2 - p.z]; q.muka(a[i], a[j], b[j], b[i], i % 2 ? sudut : lebar, n) } }
  const { hw: w, hd: d } = p, G = GAMBAR, tipis = potongUv(G.badan, 0.01, 0.12)
  ruas(keliling(w + 0.06, d + 0.06, c, 0), keliling(w + 0.06, d + 0.06, c, alas), potongUv(G.hitam, 0, 0.25), potongUv(G.hitam, 0, 0.05))
  ruas(keliling(w + 0.06, d + 0.06, c, alas), keliling(w, d, c, alas + 0.05), potongUv(G.hitam, 0, 0.25), potongUv(G.hitam, 0, 0.05))
  ruas(keliling(w, d, c, alas + 0.05), keliling(w, d, c, kepala), G.badan, tipis)
  // tiap susun: tegak bergambar relung, lalu melebar; potongan sudutnya mengecil sampai siku
  for (let i = 0; i < 3; i++) {
    const e = 0.02 + i * 0.1, f = e + 0.1, k = c * (1 - i / 3), k2 = c * (1 - (i + 1) / 3) + 0.001, y0 = kepala + (h * i) / 3, y1 = kepala + (h * (i + 0.8)) / 3, y2 = kepala + (h * (i + 1)) / 3, r = [i / 3, (i + 1) / 3] as const
    ruas(keliling(w + e, d + e, k, y0), keliling(w + e + 0.03, d + e + 0.03, k, y1), potongUv(G.kepala, 0, 1, ...r), potongUv(G.kepala, 0, 0.25, ...r))
    ruas(keliling(w + e + 0.03, d + e + 0.03, k, y1), keliling(w + f, d + f, k2, y2), potongUv(G.batu, 0, 0.2), potongUv(G.batu, 0, 0.05))
  }
  ruas(keliling(w + 0.34, d + 0.34, 0.001, kepala + h), keliling(w + 0.34, d + 0.34, 0.001, atas + 0.02), potongUv(G.krem, 0, 0.25), potongUv(G.krem, 0, 0.02))
}

/** bingkai bertingkat petak langit-langit: [masuk dari tepi, tinggi, gambar ruas menuju titik ini] */
const TANGGA: [number, number, keyof typeof GAMBAR][] = [[0, L.bawah, 'krem'], [0, L.bawah + 0.26, 'krem'], [0.34, L.bawah + 0.26, 'kerawang'], [0.34, L.bawah + 0.4, 'celah'], [0.72, L.bawah + 0.4, 'krem'], [0.72, L.panel - 0.1, 'krem'], [0.98, L.panel, 'sulur']]
/** satu petak: bingkai bertingkat, lalu bidang bintang dari ubin ±4 m yang masing-masing berkubah kecil sungguhan di tengahnya; `ringan` = kubahnya hanya gambar datar */
function petak(q: Rakit, p: PetakLangit, ringan = false) {
  const at = (u: number, v: number, y: number): V3 => { const [x, z] = diPetak(p, u, v); return [x, y, z] }, bawah: V3 = [0, -1, 0]
  const sisi = (e0: number, y0: number, e1: number, y1: number, uv: Uv) => {
    for (const [a, b, l, w] of [[1, 0, p.hw, p.hd], [0, 1, p.hd, p.hw]] as const) for (const s of [-1, 1]) {
      const n = Math.max(1, Math.round((2 * l) / 8)), t = (k: number, e: number, y: number) => { const g = -(l - e) + (2 * (l - e) * k) / n, o = s * (w - e); return at(a ? g : o, a ? o : g, y) }, i = at(0, 0, 0), o = at(b * s, a * s, 0)
      const m: V3 = [(i[0] - o[0]) * 0.8, -1, (i[2] - o[2]) * 0.8]
      for (let k = 0; k < n; k++) q.muka(t(k, e0, y0), t(k + 1, e0, y0), t(k + 1, e1, y1), t(k, e1, y1), potongUv(uv, 0, Math.min(1, (2 * l) / n / 8)), m)
    }
  }
  for (let i = 1; i < TANGGA.length; i++) sisi(TANGGA[i - 1][0], TANGGA[i - 1][1], TANGGA[i][0], TANGGA[i][1], GAMBAR[TANGGA[i][2]])
  // pita kerawang di balok, sejajar tepi petak
  sisi(-0.62, L.bawah - 0.012, -0.24, L.bawah - 0.012, GAMBAR.kerawang)
  const e = TANGGA.at(-1)![0], W = p.hw - e, D = p.hd - e, nx = Math.max(1, Math.round((2 * W) / 4.1)), nz = Math.max(1, Math.round((2 * D) / 4.1)), a = W / nx, b = D / nz, y: number = L.panel, [u0, v0, u1, v1] = GAMBAR.bintang, [k0, l0, k1, l1] = GAMBAR.kubah
  const uv = (s: number, t: number): [number, number] => [u0 + ((u1 - u0) * (s + 1)) / 2, v0 + ((v1 - v0) * (t + 1)) / 2]
  // lubang segi delapan di tengah ubin (0,3 dari setengah lebarnya), sama dengan yang digambar
  const R = 0.3, segi = Array.from({ length: 8 }, (_, i): Pt => { const t = ((i + 0.5) / 8) * 2 * Math.PI; return [(R * Math.cos(t)) / Math.cos(Math.PI / 8), (R * Math.sin(t)) / Math.cos(Math.PI / 8)] }), pojok: Pt[] = [[1, 1], [-1, 1], [-1, -1], [1, -1]]
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const cx = -W + (2 * i + 1) * a, cz = -D + (2 * j + 1) * b, T = (s: number, t: number, h = y): V3 => at(cx + s * a, cz + t * b, h), t3 = (...l: Pt[]) => q.segitiga(l.map(([s, t]) => T(s, t)), l.map(([s, t]) => uv(s, t)), bawah)
    for (let k = 0; k < 4; k++) { const c = pojok[k], A = segi[2 * k], B = segi[2 * k + 1], C = segi[(2 * k + 2) % 8]; t3(c, A, B); t3(c, B, C); t3(c, C, pojok[(k + 1) % 4]) }
    // kubah kecil: dua susun, lalu tutup datar
    const susun = [[1, 0], [0.82, 0.24], [0.4, 0.4]] as const, d = (i: number, r: number): [number, number] => [k0 + ((k1 - k0) * (1 + (segi[i][0] / R) * r * 0.92)) / 2, l0 + ((l1 - l0) * (1 + (segi[i][1] / R) * r * 0.92)) / 2]
    if (ringan) { for (let m = 1; m < 7; m++) q.segitiga([0, m, m + 1].map((i) => T(segi[i][0], segi[i][1])), [0, m, m + 1].map((i) => d(i, 1)), bawah); continue }
    for (let m = 0; m < 8; m++) {
      const o = (m + 1) % 8, P = (i: number, k: number): V3 => T(segi[i][0] * susun[k][0], segi[i][1] * susun[k][0], y + susun[k][1])
      for (let k = 0; k < 2; k++) { const r0 = susun[k][0], r1 = susun[k + 1][0]; q.segitiga([P(m, k), P(o, k), P(o, k + 1)], [d(m, r0), d(o, r0), d(o, r1)], bawah); q.segitiga([P(m, k), P(o, k + 1), P(m, k + 1)], [d(m, r0), d(o, r1), d(m, r1)], bawah) }
      if (m && m < 7) q.segitiga([P(0, 2), P(m, 2), P(o, 2)], [d(0, 0.4), d(m, 0.4), d(o, 0.4)], bawah)
    }
  }
}

/** bidang datar berlubang; UV-nya koordinat dunia dibagi `ubin` */
function bidang(luar: Pt[], lubang: Pt[][], y: number, naik: boolean, ubin: number) {
  const g = capGeo(luar, lubang, y, naik), pos = g.getAttribute('position'), uv = g.getAttribute('uv')
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / ubin, pos.getZ(i) / ubin)
  return g
}
/** sisi tegak di sekeliling sebuah garis luar (bibir langit-langit, dan lubang di atas tangga) */
function tegak(q: Rakit, garis: Pt[], y0: number, y1: number, keluar: boolean) {
  const cx = garis.reduce((t, p) => t + p[0], 0) / garis.length, cz = garis.reduce((t, p) => t + p[1], 0) / garis.length, k = keluar ? 1 : -1
  garis.forEach((a, i) => { const b = garis[(i + 1) % garis.length], n: V3 = [k * ((a[0] + b[0]) / 2 - cx), 0, k * ((a[1] + b[1]) / 2 - cz)]; q.muka([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], potongUv(GAMBAR.krem, 0, 1), n) })
}

/** pagar lubang tangga: tiang dan bibir batu putih di atas ambang kelabu (`q`), dan panel kaca gelap berhias garis di antaranya (`kaca`) */
function pagar(q: Rakit, kaca: Rakit, [a, b]: [Pt, Pt]) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Pt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = Math.max(1, Math.round(l / 2)), G = GAMBAR
  const kotak = (s0: number, s1: number, y0: number, y1: number, t: number, uv: Uv, atas = true, r = q) => {
    const at = (s: number, y: number, d: number): V3 => [a[0] + u[0] * s - u[1] * d, y, a[1] + u[1] * s + u[0] * d]
    for (const k of [-1, 1]) r.muka(at(k > 0 ? s0 : s1, y0, k * t), at(k > 0 ? s1 : s0, y0, k * t), at(k > 0 ? s1 : s0, y1, k * t), at(k > 0 ? s0 : s1, y1, k * t), uv, [-u[1] * k, 0, u[0] * k])
    if (!atas) return
    q.muka(at(s0, y1, -t), at(s1, y1, -t), at(s1, y1, t), at(s0, y1, t), uv, [0, 1, 0])
    for (const [s, k] of [[s0, -1], [s1, 1]] as const) q.muka(at(s, y0, -t), at(s, y0, t), at(s, y1, t), at(s, y1, -t), uv, [u[0] * k, 0, u[1] * k])
  }
  const putih = potongUv(G.batu, 0, 0.2)
  kotak(0, l, 0, 0.16, 0.09, putih); kotak(0, l, 0.94, 1.06, 0.08, putih)
  for (let i = 0; i <= n; i++) { const s = (l * i) / n; kotak(s - 0.09, s + 0.09, 0, 1.14, 0.11, putih); if (i < n) kotak(s + 0.09, s + l / n - 0.09, 0.16, 0.94, 0.02, G.panel, false, kaca) }
}

/** kelompok sisi cincin yang digambar bersama: barat, utara, selatan, barat daya */
export const KELOMPOK_LORONG = [[13, 0, 1], [2, 3, 4], [8, 9, 10, 11], [12]] as const
const sisiTerdekat = (x: number, z: number) => { let k = 0, d = Infinity; for (const s of RING_SIDES) { const v = Math.hypot((s.a[0] + s.b[0]) / 2 - x, (s.a[1] + s.b[1]) / 2 - z); if (v < d) { d = v; k = s.k } } return k }
/** pilar dan petak langit-langit satu kelompok */
export function lorongKelompok(sisi: readonly number[]) {
  const badan = new Rakit(), langit = new Rakit(), jauh = new Rakit(), kaca = new Rakit()
  for (const p of [...pilarLorong(), ...pilarDalam()]) if (sisi.includes(sisiTerdekat(p.x, p.z))) pilar(badan, p)
  for (const r of pagarLorong()) if (sisi.includes(sisiTerdekat((r[0][0] + r[1][0]) / 2, (r[0][1] + r[1][1]) / 2))) pagar(badan, kaca, r)
  for (const p of petakLangit()) if (sisi.includes(p.k)) { petak(langit, p); petak(jauh, p, true) }
  // `jauh` dipakai bagi pemain di lantai Mataf, yang hanya melihatnya lewat bukaan dinding
  return { badan: badan.geometri(), langit: langit.geometri(), jauh: jauh.geometri(), kaca: kaca.geometri() }
}
/** bidang yang menyambung di seluruh lorong: langit-langit polos di antara petak beserta bibirnya, lantai, dan garis hitam di lantai */
export function lorongDatar() {
  const luar = garisLorong(DINDING.tebal, 1.35), petak4 = petakLangit().map((p) => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => diPetak(p, a * p.hw, b * p.hd)))
  const bibir = new Rakit(); tegak(bibir, luar, L.bawah, HH.ceil, true)
  const garis = new Rakit(), y = L.lantai + 0.006
  for (const d of L.garis.d) for (const r of garisHitam(d)) {
    const tepi = r.map((p, i): [V3, V3] => { const a = r[Math.max(0, i - 1)], b = r[Math.min(r.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Pt = [(-(b[1] - a[1]) / l) * L.garis.hw, ((b[0] - a[0]) / l) * L.garis.hw]; return [[p[0] + n[0], y, p[1] + n[1]], [p[0] - n[0], y, p[1] - n[1]]] })
    for (let i = 1; i < tepi.length; i++) garis.muka(tepi[i - 1][0], tepi[i][0], tepi[i][1], tepi[i - 1][1], [0, 0, 1, 1], [0, 1, 0])
  }
  return { polos: bidang(luar, petak4, L.bawah, false, 6), bibir: bibir.geometri(), lantai: bidang(lantaiLorong(), [], L.lantai, true, 3), garis: garis.geometri() }
}
