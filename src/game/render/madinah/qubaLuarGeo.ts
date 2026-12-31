import * as THREE from 'three'
import { QUBA_LINES, qrow, qx, qz } from '../../config/quba'
import { GERBANG_SISI, GERBANG_UTARA, JENDELA_SISI, JENDELA_UTARA, KUBAH_BESAR, KUBAH_KECIL, LUAR, PINTU_KIBLAT, PINTU_SISI, type JenisKubah } from '../../config/qubaLuar'

/** Bentuk luar Masjid Quba (config/qubaLuar.ts), digambar sendiri: dinding, gerbang lengkung tiga, gapura utara, mahkota tembok, kubah dan menara */
type V2 = [number, number]
type V3 = [number, number, number]
type Uv = readonly [number, number, number, number]
/** petak gambar di `qubaLuarTexture` (render/textures.ts), dalam piksel dari 1024: [x, y, lebar, tinggi] */
export const PETAK = {
  putih: [0, 0, 64, 56], kubah: [0, 64, 128, 448], jendela: [128, 64, 128, 256], cokelat: [256, 64, 128, 256], kayu: [384, 64, 128, 256], ukir: [512, 64, 256, 384], ambang: [768, 64, 256, 64], kisi: [768, 128, 256, 512],
  ceruk: [0, 512, 128, 512], panel: [128, 512, 128, 128], medali: [256, 512, 128, 256], lentera: [384, 512, 128, 128], pagar: [128, 864, 512, 64], gigi: [128, 928, 512, 32],
} as const
const px = (k: keyof typeof PETAK): Uv => { const [x, y, w, h] = PETAK[k]; return [(x + 1) / 1024, 1 - (y + h - 1) / 1024, (x + w - 1) / 1024, 1 - (y + 1) / 1024] }
const G = Object.fromEntries(Object.keys(PETAK).map((k) => [k, px(k as keyof typeof PETAK)])) as Record<keyof typeof PETAK, Uv>
/** sebagian petak gambar (pecahan 0..1) */
const potong = ([u0, v0, u1, v1]: Uv, a: number, b: number, c = 0, d = 1): Uv => [u0 + (u1 - u0) * a, v0 + (v1 - v0) * c, u0 + (u1 - u0) * b, v0 + (v1 - v0) * d]
const C = { putih: '#f4f3ef', teduh: '#e6e5e0', bingkai: '#7c786f', gelap: '#23262a', perunggu: '#6a5b3e', polos: '#ffffff', sarang: '#c3c3c1', pengeras: '#d8d8d4', kolom: '#5d5c5b' } as const
type Warna = keyof typeof C
const RGB = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, new THREE.Color(v).toArray()])) as Record<Warna, V3>

/** pengumpul segitiga bertekstur dan berwarna; `n` = arah kira-kira muka depannya, `halus` = garis tegak per titik */
export class Kumpul {
  pos: number[] = []; uv: number[] = []; nor: number[] = []; col: number[] = []
  segitiga(p: V3[], t: V2[], n: V3, w: Warna = 'polos', halus?: V3[]) {
    const [a, b, c] = p, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    let m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(m[0], m[1], m[2])
    if (l < 1e-9) return
    const balik = m[0] * n[0] + m[1] * n[1] + m[2] * n[2] < 0; m = m.map((k) => ((balik ? -1 : 1) * k) / l)
    for (const i of balik ? [0, 2, 1] : [0, 1, 2]) { this.pos.push(...p[i]); this.uv.push(...t[i]); this.nor.push(...(halus?.[i] ?? (m as V3))); this.col.push(...RGB[w]) }
  }
  muka(p: V3, q: V3, r: V3, s: V3, [u0, v0, u1, v1]: Uv, n: V3, w: Warna = 'polos', h?: V3[]) { this.segitiga([p, q, r], [[u0, v0], [u1, v0], [u1, v1]], n, w, h && [h[0], h[1], h[2]]); this.segitiga([p, r, s], [[u0, v0], [u1, v1], [u0, v1]], n, w, h && [h[0], h[2], h[3]]) }
  geometri() {
    const g = new THREE.BufferGeometry()
    for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['uv', this.uv, 2], ['color', this.col, 3]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n))
    g.computeBoundingSphere(); return g
  }
}

/** satu sisi bangunan: titik (u sepanjang dinding, y, o keluar dari muka dinding) ke koordinat dunia */
interface Sisi { at: (u: number, y: number, o?: number) => V3; n: V3; u: V3 }
const SISI: Record<'barat' | 'timur' | 'utara' | 'selatan', Sisi> = {
  barat: { at: (u, y, o = 0) => [qx(-LUAR.x - o), y, qz(u)], n: [-1, 0, 0], u: [0, 0, -1] }, timur: { at: (u, y, o = 0) => [qx(LUAR.x + o), y, qz(u)], n: [1, 0, 0], u: [0, 0, -1] },
  utara: { at: (u, y, o = 0) => [qx(u), y, qz(LUAR.utara + o)], n: [0, 0, -1], u: [1, 0, 0] }, selatan: { at: (u, y, o = 0) => [qx(u), y, qz(LUAR.selatan - o)], n: [0, 0, 1], u: [1, 0, 0] },
}
const minus = (v: V3): V3 => [-v[0], -v[1], -v[2]], ATAS: V3 = [0, 1, 0], BAWAH: V3 = [0, -1, 0]
/** batu: gambar berulang tiap 4,8 × 3,84 m */
const uvBatu = (u0: number, u1: number, y0: number, y1: number): Uv => [u0 / 4.8, y0 / 3.84, u1 / 4.8, y1 / 3.84]
/** dua wadah: `b` berbatu berulang, `a` memakai lembar gambar */
interface Dua { a: Kumpul; b: Kumpul }

function petak(q: Kumpul, s: Sisi, u0: number, u1: number, y0: number, y1: number, o: number, uv: Uv, w: Warna = 'polos') { q.muka(s.at(u0, y0, o), s.at(u1, y0, o), s.at(u1, y1, o), s.at(u0, y1, o), uv, s.n, w) }
/** balok yang menempel di dinding: muka depan, atas, bawah dan dua sisi */
function balok(q: Kumpul, s: Sisi, u0: number, u1: number, y0: number, y1: number, o0: number, o1: number, uv: Uv, w: Warna) {
  petak(q, s, u0, u1, y0, y1, o1, uv, w)
  q.muka(s.at(u0, y1, o0), s.at(u1, y1, o0), s.at(u1, y1, o1), s.at(u0, y1, o1), G.putih, ATAS, w); if (y0 > 0) q.muka(s.at(u0, y0, o0), s.at(u1, y0, o0), s.at(u1, y0, o1), s.at(u0, y0, o1), G.putih, BAWAH, w)
  for (const [u, n] of [[u0, minus(s.u)], [u1, s.u]] as const) q.muka(s.at(u, y0, o0), s.at(u, y0, o1), s.at(u, y1, o1), s.at(u, y1, o0), G.putih, n, w)
}
/** bidang rata berbentuk bebas di sebuah sisi */
function bentuk(q: Kumpul, s: Sisi, luar: V2[], lubang: V2[][], o: number, uv: (p: V2) => V2, w: Warna = 'polos') {
  const v = (l: V2[]) => l.map(([x, y]) => new THREE.Vector2(x, y)), semua = [...luar, ...lubang.flat()]
  for (const t of THREE.ShapeUtils.triangulateShape(v(luar), lubang.map(v))) q.segitiga(t.map((i) => s.at(semua[i][0], semua[i][1], o)), t.map((i) => uv(semua[i])), s.n, w)
}
const isi = ([u0, v0, u1, v1]: Uv, x0: number, x1: number, y0: number, y1: number) => ([x, y]: V2): V2 => [u0 + ((u1 - u0) * (x - x0)) / (x1 - x0), v0 + ((v1 - v0) * (y - y0)) / (y1 - y0)]
const rata = (): V2 => [(G.putih[0] + G.putih[2]) / 2, (G.putih[1] + G.putih[3]) / 2]
/** pita di antara dua garis yang titiknya sama banyak */
function pita(q: Kumpul, p: V3[], r: V3[], uv: Uv, n: (i: number) => V3, w: Warna) { for (let i = 1; i < p.length; i++) q.muka(p[i - 1], p[i], r[i], r[i - 1], uv, n(i), w) }

/** garis lengkung tiga dari kanan bawah ke kiri bawah; `t` = tebal bingkai ke luar */
export function lengkungTiga(t = 0): V2[] {
  const h = LUAR.gerbang.half, y0 = LUAR.batu, c1: V2 = [h - 1.05, y0 + 0.05], c2: V2 = [0, y0 + 1.7], r1 = 1.05 + t, r2 = 1.45 + t, dx = c1[0] - c2[0], dy = c1[1] - c2[1], d = Math.hypot(dx, dy)
  const a = (r2 * r2 - r1 * r1 + d * d) / (2 * d), k = Math.sqrt(r2 * r2 - a * a), T: V2 = [c2[0] + (a * dx) / d - (k * dy) / d, c2[1] + (a * dy) / d + (k * dx) / d]
  const s1 = Math.atan2(T[1] - c1[1], T[0] - c1[0]), s2 = Math.atan2(T[1] - c2[1], T[0] - c2[0]), kanan: V2[] = [[h + t, y0]]
  for (let i = 0; i <= 6; i++) kanan.push([c1[0] + r1 * Math.cos((s1 * i) / 6), c1[1] + r1 * Math.sin((s1 * i) / 6)])
  for (let i = 1; i <= 7; i++) { const e = s2 + ((Math.PI / 2 - s2) * i) / 7; kanan.push([c2[0] + r2 * Math.cos(e), c2[1] + r2 * Math.sin(e)]) }
  return [...kanan, ...kanan.slice(0, -1).reverse().map(([x, y]): V2 => [-x, y])]
}
/** gerbang lengkung tiga: relung pintu sedalam `dalam`, bingkai batu yang menonjol sejauh `tampil`, tiang tipis, dan pintu berukir di dinding belakangnya. Muqarnas di dalam lengkungnya modul qb_gerbang (quba.glb) */
function gerbang({ a, b }: Dua, s: Sisi, c: number, buka: boolean) {
  const P = LUAR.gerbang, h = P.half, o = -P.dalam, t = P.tampil, y0 = LUAR.batu, dalam = lengkungTiga().map(([u, y]): V2 => [u + c, y]), luar = lengkungTiga(P.bingkai).map(([u, y]): V2 => [u + c, y]), D = P.pintu, h2 = h + P.bingkai
  // dinding putih di sekeliling lengkung, sepetak penuh
  const w = 2.92; bentuk(a, s, [...dalam, [c - w, y0], [c - w, LUAR.h], [c + w, LUAR.h], [c + w, y0]], [], 0, rata, 'putih')
  pita(a, dalam.map(([u, y]) => s.at(u, y, t)), luar.map(([u, y]) => s.at(u, y, t)), G.putih, () => s.n, 'bingkai')
  pita(a, luar.map(([u, y]) => s.at(u, y, t)), luar.map(([u, y]) => s.at(u, y, 0)), G.putih, (i) => { const [u, y] = luar[i]; return [s.u[0] * (u - c), y - y0 - 0.5, s.u[2] * (u - c)] }, 'bingkai')
  pita(a, dalam.map(([u, y]) => s.at(u, y, t)), dalam.map(([u, y]) => s.at(u, y, 0.1)), G.putih, (i) => { const [u, y] = dalam[i]; return [-s.u[0] * (u - c), y0 + 0.5 - y, -s.u[2] * (u - c)] }, 'bingkai')
  for (const k of [-1, 1]) {
    const e = k > 0 ? s.u : minus(s.u), u0 = Math.min(c + k * h, c + k * h2), u1 = Math.max(c + k * h, c + k * h2)
    // pilar batu di kiri kanan: muka, sisi luar, dan sisi relung pintunya
    petak(b, s, u0, u1, 0, y0, t - 0.04, uvBatu(u0, u1, 0, y0)); b.muka(s.at(c + k * h2, 0, 0), s.at(c + k * h2, 0, t - 0.04), s.at(c + k * h2, y0, t - 0.04), s.at(c + k * h2, y0, 0), uvBatu(0, t, 0, y0), e)
    a.muka(s.at(u0, y0, 0), s.at(u1, y0, 0), s.at(u1, y0, t), s.at(u0, y0, t), G.putih, BAWAH, 'bingkai')
    b.muka(s.at(c + k * h, 0, t - 0.04), s.at(c + k * h, 0, o), s.at(c + k * h, y0, o), s.at(c + k * h, y0, t - 0.04), uvBatu(0, P.dalam + t, 0, y0), minus(e))
    petak(b, s, k > 0 ? c + D : c - h, k > 0 ? c + h : c - D, 0, y0, o, uvBatu(k > 0 ? c + D : c - h, k > 0 ? c + h : c - D, 0, y0))
    tiangTipis(a, { ...s, at: (u, y, z = 0) => s.at(u, y, z + t - 0.12) }, c + k * (h + 0.25), 4.35)
  }
  petak(b, s, c - D, c + D, P.ambang, y0, o, uvBatu(c - D, c + D, P.ambang, y0))
  // sisi bawah ambang relung
  a.muka(s.at(c - h, y0, o), s.at(c + h, y0, o), s.at(c + h, y0, t - 0.06), s.at(c - h, y0, t - 0.06), G.putih, BAWAH, 'bingkai'); petak(a, s, c - h, c + h, y0, y0 + 0.012, t - 0.06, G.putih, 'teduh')
  petak(a, s, c - D, c + D, P.pintuH, P.ambang, o + 0.02, G.ambang)
  if (!buka) { petak(a, s, c - D, c + D, 0, P.pintuH, o + 0.02, G.ukir); return }
  kusen(a, s, c, o, P.pintuH)
  // daun pintu terbuka ke dalam, rapat ke kusennya
  for (const k of [-1, 1]) {
    const u = c + k * (D - 0.05), g: V3[] = [s.at(u, 0, -0.98), s.at(u - k * 0.12, 0, -2.3), s.at(u - k * 0.12, P.pintuH, -2.3), s.at(u, P.pintuH, -0.98)], uv = potong(G.ukir, k > 0 ? 0.5 : 0, k > 0 ? 1 : 0.5)
    for (const n of [s.u, minus(s.u)]) a.muka(g[0], g[1], g[2], g[3], uv, n)
  }
}
/** sisi lubang pintu di tebal dinding */
function kusen(a: Kumpul, s: Sisi, c: number, o: number, y1: number) {
  const D = LUAR.gerbang.pintu, o2 = -0.98
  for (const k of [-1, 1]) a.muka(s.at(c + k * D, 0, o), s.at(c + k * D, 0, o2), s.at(c + k * D, y1, o2), s.at(c + k * D, y1, o), G.putih, k > 0 ? minus(s.u) : s.u, 'teduh')
  a.muka(s.at(c - D, y1, o), s.at(c + D, y1, o), s.at(c + D, y1, o2), s.at(c - D, y1, o2), G.putih, BAWAH, 'teduh')
  petak(a, { ...s, n: minus(s.n) }, c - D, c + D, y1, LUAR.gerbang.ambang, o2, G.ambang)
}
function tiangTipis(a: Kumpul, s: Sisi, u: number, h: number) {
  const keliling = (r: number, y: number) => Array.from({ length: 5 }, (_, i) => { const t = (i / 4) * Math.PI; return s.at(u + r * Math.cos(t), y, r * Math.sin(t)) })
  const arah = (i: number): V3 => { const t = ((i - 0.5) / 4) * Math.PI; return [s.u[0] * Math.cos(t) + s.n[0] * Math.sin(t), 0, s.u[2] * Math.cos(t) + s.n[2] * Math.sin(t)] }
  for (const [r0, y0, r1, y1] of [[0.2, 0, 0.2, 0.3], [0.13, 0.3, 0.13, h - 0.4], [0.13, h - 0.4, 0.22, h]]) pita(a, keliling(r0, y0), keliling(r1, y1), G.putih, arah, 'kolom')
}
/** jendela lengkung berkisi dengan bingkai tipis */
function jendela(a: Kumpul, s: Sisi, c: number, y0: number, w: number, h: number, uv: Uv, w2: Warna = 'polos', t = 0.09) {
  const r = w / 2, busur = (k: number): V2[] => [[c + r + k, y0], ...Array.from({ length: 7 }, (_, i): V2 => { const e = (i / 6) * Math.PI; return [c + (r + k) * Math.cos(e), y0 + h - r * 0.75 + (r * 0.75 + k) * Math.sin(e)] }), [c - r - k, y0]]
  const p = busur(0), l = busur(t); bentuk(a, s, p, [], 0.015, isi(uv, c - r, c + r, y0, y0 + h), w2)
  pita(a, p.map(([u, y]) => s.at(u, y, 0.07)), l.map(([u, y]) => s.at(u, y, 0.07)), G.putih, () => s.n, 'putih'); pita(a, p.map(([u, y]) => s.at(u, y, 0.07)), p.map(([u, y]) => s.at(u, y, 0)), G.putih, (i) => [-s.u[0] * (p[i][0] - c), y0 + h / 2 - p[i][1], -s.u[2] * (p[i][0] - c)], 'teduh')
  balok(a, s, c - r - t, c + r + t, y0 - 0.1, y0, 0, 0.1, G.putih, 'putih')
}
function pintuKayu(a: Kumpul, s: Sisi, c: number) {
  petak(a, s, c - 0.85, c + 0.85, 0, 3.5, 0.02, G.kayu)
  for (const k of [-1, 1]) balok(a, s, c + k * 0.92 - 0.07, c + k * 0.92 + 0.07, 0, 3.64, 0, 0.09, G.putih, 'bingkai'); balok(a, s, c - 0.85, c + 0.85, 3.5, 3.64, 0, 0.09, G.putih, 'bingkai')
}

/** satu keping mahkota: daun runcing berlubang wajik, bersambung di kakinya; ukuran dalam satuan jarak dan tinggi mahkota */
const DAUN: V2[] = [[0.5, 0], [0.5, 0.1], [0.22, 0.28], [0.42, 0.54], [0.18, 0.8], [0, 1], [-0.18, 0.8], [-0.42, 0.54], [-0.22, 0.28], [-0.5, 0.1], [-0.5, 0]], WAJIK: V2[] = [[0, 0.3], [-0.16, 0.52], [0, 0.74], [0.16, 0.52]]
const v2 = (l: V2[]) => l.map(([x, y]) => new THREE.Vector2(x, y))
const KEPING = { rinci: THREE.ShapeUtils.triangulateShape(v2(DAUN), [v2(WAJIK)]), ringan: THREE.ShapeUtils.triangulateShape(v2(DAUN), []) }
/** deret mahkota dari A ke B (x, d) di tinggi y */
function mahkota(q: Kumpul, [ax, ad]: V2, [bx, bd]: V2, y: number, rinci: boolean) {
  const M = LUAR.mahkota, l = Math.hypot(bx - ax, bd - ad), n = Math.max(1, Math.round(l / M.jarak)), e = l / n, ux = (bx - ax) / l, ud = (bd - ad) / l, semua = [...DAUN, ...WAJIK]
  const at = (s: number, h: number, o: number): V3 => [qx(ax + ux * s - ud * o), y + h * M.h, qz(ad + ud * s + ux * o)]
  for (let i = 0; i < n; i++) {
    const c = (i + 0.5) * e
    for (const k of [-1, 1]) { const nn: V3 = [-ud * k, 0, -ux * k]; for (const t of rinci ? KEPING.rinci : KEPING.ringan) q.segitiga(t.map((j) => at(c + semua[j][0] * e, semua[j][1], (k * M.tebal) / 2)), [rata(), rata(), rata()], nn, 'putih') }
    // tepi atas tiap keping, supaya tebalnya terlihat dari bawah dan samping
    if (rinci) for (let j = 3; j < 7; j++) { const [p, r] = [DAUN[j], DAUN[j + 1]], m = (p[0] + r[0]) / 2; q.muka(at(c + p[0] * e, p[1], -M.tebal / 2), at(c + r[0] * e, r[1], -M.tebal / 2), at(c + r[0] * e, r[1], M.tebal / 2), at(c + p[0] * e, p[1], M.tebal / 2), G.putih, [ux * m, 0.4, -ud * m], 'teduh') }
  }
}

const wadah = (): Dua => ({ a: new Kumpul(), b: new Kumpul() }), jadi = ({ a, b }: Dua) => ({ gambar: a.geometri(), batu: b.geometri() })
/** ruas di antara bukaan-bukaan selebar 2w di titik c */
function ruas(u0: number, u1: number, c: readonly number[], w: number): V2[] { const out: V2[] = []; let k = u0; for (const g of [...c].sort((p, q) => p - q)) { out.push([k, g - w]); k = g + w } out.push([k, u1]); return out.filter(([p, q]) => q - p > 1e-3) }
/** pita bergigi merah bata di bawah mahkota */
function pitaGigi(a: Kumpul, s: Sisi, u0: number, u1: number, y = LUAR.h) { const n = Math.max(1, Math.round((u1 - u0) / 5.84)); for (let i = 0; i < n; i++) balok(a, s, u0 + ((u1 - u0) * i) / n, u0 + ((u1 - u0) * (i + 1)) / n, y - 0.3, y - 0.12, 0, 0.07, G.gigi, 'polos') }

/** dinding luar satu sisi beserta gerbang, pintu, jendela dan mahkotanya */
export function sisiQuba(nama: keyof typeof SISI, rinci: boolean) {
  const q = wadah(), s = SISI[nama], { a, b } = q, L = LUAR, B = L.batu, w = 2.92
  if (nama === 'barat' || nama === 'timur') {
    const k = nama === 'barat' ? -1 : 1, u0 = L.selatan - L.sudut, u1 = L.utara, c = GERBANG_SISI.map((g) => g.d)
    for (const [p, r] of ruas(u0, u1, c, L.gerbang.half)) petak(b, s, p, r, 0, B, 0, uvBatu(p, r, 0, B)); for (const [p, r] of ruas(u0, u1, c, w)) petak(a, s, p, r, B, L.h, 0, G.putih, 'putih')
    for (const g of GERBANG_SISI) gerbang(q, s, g.d, g.buka)
    for (const d of JENDELA_SISI) jendela(a, s, d, B + 0.3, 1.25, 2.5, G.jendela); for (const d of PINTU_SISI) pintuKayu(a, s, d)
    pitaGigi(a, s, u0, u1); mahkota(a, [k * (L.x - 0.12), u0], [k * (L.x - 0.12), u1], L.h, rinci)
  } else if (nama === 'utara') {
    const P = L.gapura
    for (const [p, r] of ruas(-L.x, L.x, GERBANG_UTARA, L.gerbang.half).flatMap(([p, r]): V2[] => (p < 0 && r > 0 ? [[p, -P.half], [P.half, r]] : [[p, r]]))) petak(b, s, p, r, 0, B, 0, uvBatu(p, r, 0, B))
    for (const [p, r] of ruas(-L.x, L.x, GERBANG_UTARA, w).flatMap(([p, r]): V2[] => (p < 0 && r > 0 ? [[p, -P.half], [P.half, r]] : [[p, r]]))) { petak(a, s, p, r, B, L.h, 0, G.putih, 'putih'); pitaGigi(a, s, p, r) }
    for (const x of GERBANG_UTARA) gerbang(q, s, x, false)
    for (const x of JENDELA_UTARA) jendela(a, s, x, B + 0.3, 1.25, 2.5, G.jendela)
    gapura(q, s); for (const k of [-1, 1]) mahkota(a, [k * P.half, L.utara - 0.12], [k * L.x, L.utara - 0.12], L.h, rinci)
  } else {
    const T = L.x - L.menara.alas, D = L.sudut, M = L.mihrab
    petak(b, s, -T, T, 0, B, 0, uvBatu(-T, T, 0, B)); petak(a, s, -T, T, B, L.h, 0, G.putih, 'putih'); pitaGigi(a, s, -T, T)
    for (const x of PINTU_KIBLAT) pintuKayu(a, s, x)
    // langkan sampai dinding atas ruang kubah besar, yang berdiri sedikit di belakang
    a.muka(s.at(-T, L.h, 0), s.at(T, L.h, 0), s.at(T, L.h, -L.hall.d0), s.at(-T, L.h, -L.hall.d0), G.putih, ATAS, 'teduh')
    petak(a, s, -T, T, L.h, L.balai, -L.hall.d0, G.putih, 'putih'); mahkota(a, [-T, L.hall.d0 + 0.12], [T, L.hall.d0 + 0.12], L.balai, rinci)
    for (const k of [-1, 1]) {
      const p = k > 0 ? T : -L.x, r = k > 0 ? L.x : -T
      petak(b, s, p, r, 0, B, D, uvBatu(p, r, 0, B)); petak(a, s, p, r, B, L.h, D, G.putih, 'putih'); pitaGigi(a, { ...s, at: (u, y, o = 0) => s.at(u, y, o + D) }, p, r)
      b.muka(s.at(k * T, 0, 0), s.at(k * T, 0, D), s.at(k * T, B, D), s.at(k * T, B, 0), uvBatu(0, D, 0, B), [-k, 0, 0]); a.muka(s.at(k * T, B, 0), s.at(k * T, B, D), s.at(k * T, L.h, D), s.at(k * T, L.h, 0), G.putih, [-k, 0, 0], 'putih')
      mahkota(a, [p, -D + 0.12], [r, -D + 0.12], L.h, rinci)
    }
    // penopang mihrab: batu di bawah, putih di atas, punggungnya miring sampai dinding atas
    const m = M.half, o = M.maju, yo = B + 1.5, belakang = -L.hall.d0
    petak(b, s, -m, m, 0, B, o, uvBatu(-m, m, 0, B)); petak(a, s, -m, m, B, yo, o, G.putih, 'putih')
    a.muka(s.at(-m, yo, o), s.at(m, yo, o), s.at(m, L.balai - 0.3, belakang), s.at(-m, L.balai - 0.3, belakang), G.putih, [0, 1, 1], 'putih')
    for (const k of [-1, 1]) { b.muka(s.at(k * m, 0, 0), s.at(k * m, 0, o), s.at(k * m, B, o), s.at(k * m, B, 0), uvBatu(0, o, 0, B), [k, 0, 0]); a.segitiga([s.at(k * m, B, belakang), s.at(k * m, B, o), s.at(k * m, yo, o)], [rata(), rata(), rata()], [k, 0, 0], 'putih'); a.segitiga([s.at(k * m, B, belakang), s.at(k * m, yo, o), s.at(k * m, L.balai - 0.3, belakang)], [rata(), rata(), rata()], [k, 0, 0], 'putih') }
  }
  return jadi(q)
}

/** tepi relung gapura: lengkung lebar di bawah, lalu lengkung runcing sempit di atasnya; `k` 0..1 = makin dalam makin rendah */
function relungGapura(k: number): V2[] {
  const r = LUAR.gapura.relung, y0 = LUAR.batu + 0.3, a = 3 - 2.1 * k, puncak = 5.3 - 3.8 * k, r2 = 1.12 - 0.35 * k, kanan: V2[] = [[r, y0]]
  for (let i = 0; i <= 5; i++) { const e = (i / 5) * 1.12; kanan.push([r - (r - r2) * (1 - Math.cos(e)) / (1 - Math.cos(1.12)), y0 + a * Math.sin(e)]) }
  const y1 = kanan.at(-1)![1]; for (let i = 1; i <= 6; i++) { const t = i / 6; kanan.push([r2 * Math.cos((t * Math.PI) / 2), y1 + (y0 + puncak - y1) * Math.sin((t * Math.PI) / 2)]) }
  kanan[kanan.length - 1][0] = 0
  return [...kanan, ...kanan.slice(0, -1).reverse().map(([x, y]): V2 => [-x, y])]
}
/** gapura utara: bidang putih yang maju dan lebih tinggi dari dinding, relung bertingkat polos, dan layar kisi putih berpintu */
function gapura({ a, b }: Dua, s: Sisi) {
  const P = LUAR.gapura, h = P.half, o = P.maju, B = LUAR.batu, r = P.relung, D = LUAR.gerbang.pintu, belakang = -LUAR.gerbang.dalam, y0 = B + 0.3, H = 3.2
  for (const k of [-1, 1]) {
    const [p, q] = k > 0 ? [r, h] : [-h, -r]; petak(b, s, p, q, 0, B, o, uvBatu(p, q, 0, B)); petak(a, s, p, q, B, y0, o, G.putih, 'putih')
    b.muka(s.at(k * h, 0, 0), s.at(k * h, 0, o), s.at(k * h, B, o), s.at(k * h, B, 0), uvBatu(0, o, 0, B), [k, 0, 0]); a.muka(s.at(k * h, B, -1.2), s.at(k * h, B, o), s.at(k * h, P.h, o), s.at(k * h, P.h, -1.2), G.putih, [k, 0, 0], 'putih')
    b.muka(s.at(k * r, 0, belakang), s.at(k * r, 0, o), s.at(k * r, B, o), s.at(k * r, B, belakang), uvBatu(0, o - belakang, 0, B), [-k, 0, 0]); a.muka(s.at(k * r, B, belakang), s.at(k * r, B, o), s.at(k * r, y0, o), s.at(k * r, y0, belakang), G.putih, [-k, 0, 0], 'putih')
    balok(a, s, k > 0 ? h - 0.42 : -h + 0.3, k > 0 ? h - 0.3 : -h + 0.42, B, P.h - 0.4, o, o + 0.06, G.putih, 'teduh')
  }
  a.muka(s.at(-h, P.h, -1.2), s.at(h, P.h, -1.2), s.at(h, P.h, o), s.at(-h, P.h, o), G.putih, ATAS, 'putih'); petak(a, { ...s, n: minus(s.n) }, -h, h, LUAR.h, P.h, -1.2, G.putih, 'putih'); balok(a, s, -h + 0.3, h - 0.3, P.h - 0.42, P.h - 0.3, o, o + 0.06, G.putih, 'teduh')
  // penutup di tebal dinding, supaya matahari dari selatan tidak menembus sela relung
  petak(a, { ...s, n: minus(s.n) }, -h, h, y0, LUAR.h + 0.5, -0.9, G.putih, 'putih')
  const tepi = [0, 0.3, 0.6, 1].map(relungGapura), dalam = [o, o * 0.55, o * 0.1, belakang + 0.25]
  bentuk(a, s, [...tepi[0], [-h, y0], [-h, P.h], [h, P.h], [h, y0]], [], o, rata, 'putih')
  for (let i = 0; i < 4; i++) {
    const p = tepi[i], n = p.length - 1, o2 = i < 3 ? dalam[i + 1] : belakang + 0.03
    // langit-langit tiap susun, lalu muka tegak sampai susun berikutnya
    for (let j = 1; j <= n; j++) a.muka(s.at(p[j - 1][0], p[j - 1][1], dalam[i]), s.at(p[j][0], p[j][1], dalam[i]), s.at(p[j][0], p[j][1], o2), s.at(p[j - 1][0], p[j - 1][1], o2), G.putih, [-p[j][0], y0 - 0.2 - p[j][1], 0], 'sarang')
    if (i < 3) { const t = tepi[i + 1]; for (let j = 1; j <= n; j++) a.muka(s.at(t[j - 1][0], t[j - 1][1], o2), s.at(t[j][0], t[j][1], o2), s.at(p[j][0], p[j][1], o2), s.at(p[j - 1][0], p[j - 1][1], o2), G.putih, s.n, 'teduh') } else bentuk(a, s, p, [], o2, rata, 'teduh')
  }
  const uv = (u0: number, u1: number, y2: number, y3: number) => potong(G.kisi, (u0 + r) / (2 * r), (u1 + r) / (2 * r), y2 / y0, y3 / y0), z = belakang + 0.03
  petak(a, s, -r, -D, 0, y0, z, uv(-r, -D, 0, y0)); petak(a, s, D, r, 0, y0, z, uv(D, r, 0, y0)); petak(a, s, -D, D, H, y0, z, uv(-D, D, H, y0))
  for (const k of [-1, 1]) balok(a, s, k * (D + 0.08) - 0.08, k * (D + 0.08) + 0.08, 0, H + 0.16, z, z + 0.08, G.putih, 'putih'); balok(a, s, -D, D, H, H + 0.16, z, z + 0.08, G.putih, 'putih')
  kusen(a, s, 0, belakang, H)
}

/** bidang putar: tiap baris [jari-jari, tinggi], garis tegaknya halus; `petal` = berapa kali petak gambar diulang keliling */
function putar(q: Kumpul, [cx, cz]: V2, baris: V2[], n: number, w: Warna, uv: Uv = G.putih, petal = 1, awal = 0) {
  const tinggi = baris.at(-1)![1] - baris[0][1], garis = baris.map((_, i): V2 => { const p = baris[Math.max(0, i - 1)], r = baris[Math.min(baris.length - 1, i + 1)], l = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1; return [(r[1] - p[1]) / l, -(r[0] - p[0]) / l] })
  for (let j = 0; j < n; j++) {
    const t = [j, j + 1].map((k) => awal + (k / n) * 2 * Math.PI), f = (j * petal) / n, f0 = f - Math.floor(f + 1e-6), f1 = Math.min(1, f0 + petal / n)
    for (let i = 1; i < baris.length; i++) {
      const P = (k: number, m: number): V3 => [cx + baris[k][0] * Math.cos(t[m]), baris[k][1], cz + baris[k][0] * Math.sin(t[m])], N = (k: number, m: number): V3 => [garis[k][0] * Math.cos(t[m]), garis[k][1], garis[k][0] * Math.sin(t[m])]
      const v0 = (baris[i - 1][1] - baris[0][1]) / tinggi, v1 = (baris[i][1] - baris[0][1]) / tinggi, m = (t[0] + t[1]) / 2, e: V2 = [(garis[i - 1][0] + garis[i][0]) / 2, (garis[i - 1][1] + garis[i][1]) / 2]
      q.muka(P(i - 1, 0), P(i - 1, 1), P(i, 1), P(i, 0), petal > 1 ? potong(uv, f0, f1, v0, v1) : uv, [e[0] * Math.cos(m), e[1], e[0] * Math.sin(m)], w, [N(i - 1, 0), N(i - 1, 1), N(i, 1), N(i, 0)])
    }
  }
}
/** segi banyak bertingkat bermuka rata: jarak tengah ke muka (r) dan tinggi bawah atas; `uv` satu petak gambar tiap muka */
function segi(q: Kumpul, [cx, cz]: V2, n: number, r0: number, y0: number, r1: number, y1: number, w: Warna, uv: Uv = G.putih, bagi = 1) {
  const c = Math.cos(Math.PI / n)
  for (let i = 0; i < n; i++) {
    const [a, b] = [i - 0.5, i + 0.5].map((k) => (k / n) * 2 * Math.PI), P = (r: number, y: number, e: number): V3 => [cx + (r / c) * Math.cos(e), y, cz + (r / c) * Math.sin(e)], m = (a + b) / 2, naik = r0 - r1
    q.muka(P(r0, y0, a), P(r0, y0, b), P(r1, y1, b), P(r1, y1, a), bagi > 1 ? potong(uv, (i % bagi) / bagi, ((i % bagi) + 1) / bagi) : uv, [Math.cos(m) * (Math.abs(y1 - y0) + 1e-3), y1 > y0 ? naik : 1, Math.sin(m) * (Math.abs(y1 - y0) + 1e-3)], w)
  }
}
/** hiasan puncak gelap: piringan, gagang berbonggol, dan bulan sabit berbentuk cincin dengan paku di tengahnya */
function puncak(q: Kumpul, [cx, cz]: V2, y: number, h: number, rinci: boolean) {
  const n = rinci ? 8 : 5, r = h * 0.17, k = y + h - r * 1.05
  putar(q, [cx, cz], [[h * 0.13, 0], [h * 0.05, 0.04], [h * 0.035, 0.12], [h * 0.075, 0.22], [h * 0.03, 0.34], [h * 0.06, 0.44], [h * 0.025, 0.56], [h * 0.045, 0.62], [0.001, 0.86]].map(([a, b]): V2 => [a, y + b * h]), n, 'gelap')
  // cincin tegak menghadap utara selatan, tebal di bawah dan menipis ke atas
  const m = rinci ? 14 : 8, T = (i: number, j: number): V3 => { const e = (i / m) * 2 * Math.PI, t = r * (0.13 - 0.08 * Math.sin(e)), g = (j / 4) * 2 * Math.PI, s = r + t * Math.cos(g); return [cx + s * Math.cos(e), k + s * Math.sin(e), cz + t * 1.2 * Math.sin(g)] }
  for (let i = 0; i < m; i++) for (let j = 0; j < 4; j++) { const e = ((i + 0.5) / m) * 2 * Math.PI, g = ((j + 0.5) / 4) * 2 * Math.PI; q.muka(T(i, j), T(i + 1, j), T(i + 1, j + 1), T(i, j + 1), G.putih, [Math.cos(g) * Math.cos(e), Math.cos(g) * Math.sin(e), Math.sin(g)], 'gelap') }
}
/** lengkung kubah agak runcing dari pangkal (r, y0) ke puncak y1 */
const lengkungKubah = (r: number, y0: number, y1: number, n: number, runcing = 0.06): V2[] => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * (Math.PI / 2), s = Math.cos(t); return [i === n ? 0.001 : r * s, y0 + (y1 - y0) * ((1 - runcing) * Math.sin(t) + runcing * (1 - s))] })

/** ukuran kubah besar: jari-jari, kaki, puncak; tambur bersegi delapan [jarak ke muka, bawah, atas] di atas alas persegi */
export const BENTUK_KUBAH: Record<JenisKubah, { r: number; kaki: number; puncak: number; hias: number; tambur?: { alas: number; r: number; y0: number; y1: number; jendela: [number, number, number] } }> = {
  utama: { r: 6.9, kaki: 18.9, puncak: 26.1, hias: 3.4, tambur: { alas: 7.5, r: 7.25, y0: 15.9, y1: 18.9, jendela: [16.4, 1.3, 2.1] } },
  samping: { r: 5.25, kaki: 15.9, puncak: 20.1, hias: 2.6, tambur: { alas: 5.95, r: 5.7, y0: 14.3, y1: 15.9, jendela: [14.5, 0.8, 1.15] } },
  belakang: { r: 5.95, kaki: 13.9, puncak: 20.1, hias: 2.6 },
}
/** enam kubah besar beserta tamburnya; `nyala` = jendela tambur yang menyala di malam hari */
export function kubahBesar(rinci: boolean) {
  const q = new Kumpul(), nyala = new Kumpul(), Y = LUAR.balai
  for (const { x, d, jenis } of KUBAH_BESAR) {
    const K = BENTUK_KUBAH[jenis], c: V2 = [qx(x), qz(d)], n = rinci ? 32 : 16, t = K.tambur
    if (t) {
      // alas persegi yang berubah menjadi segi delapan, seperti limas terpotong
      const o = Array.from({ length: 8 }, (_, i): V2 => { const e = ((i + 0.5) / 8) * 2 * Math.PI, s = t.r / Math.cos(Math.PI / 8); return [c[0] + s * Math.cos(e), c[1] + s * Math.sin(e)] }), p: V2[] = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => [c[0] + a * t.alas, c[1] + b * t.alas])
      const seg = (l: V3[]) => q.segitiga(l, [rata(), rata(), rata()], [l[0][0] + l[1][0] + l[2][0] - 3 * c[0], 0.5, l[0][2] + l[1][2] + l[2][2] - 3 * c[1]], 'putih')
      for (let i = 0; i < 4; i++) { const a = o[2 * i], b = o[2 * i + 1], e = o[(2 * i + 2) % 8], P = p[i], R = p[(i + 1) % 4], A = (v: V2, y: number): V3 => [v[0], y, v[1]]; seg([A(P, Y), A(a, t.y0), A(b, t.y0)]); seg([A(P, Y), A(b, t.y0), A(R, Y)]); seg([A(R, Y), A(b, t.y0), A(e, t.y0)]) }
      segi(q, c, 8, t.r, t.y0, t.r, t.y1, 'putih'); segi(q, c, 8, t.r + 0.12, t.y1 - 0.2, t.r + 0.12, t.y1, 'putih'); segi(q, c, 8, t.r + 0.12, t.y1, K.r - 0.1, t.y1 + 0.01, 'teduh')
      for (let i = 0; i < 8; i++) { const e = (i / 8) * 2 * Math.PI, N: V3 = [Math.cos(e), 0, Math.sin(e)], U: V3 = [-Math.sin(e), 0, Math.cos(e)], s: Sisi = { n: N, u: U, at: (u, y, k = 0) => [c[0] + N[0] * (t.r + k) + U[0] * u, y, c[1] + N[2] * (t.r + k) + U[2] * u] }; jendela(nyala, s, 0, t.jendela[0], t.jendela[1], t.jendela[2], G.cokelat) }
      putar(q, c, lengkungKubah(K.r, K.kaki, K.puncak, rinci ? 9 : 6), n, 'putih', G.kubah, 16)
    } else putar(q, c, [[K.r, Y - 0.05], ...lengkungKubah(K.r, K.kaki, K.puncak, rinci ? 9 : 6)], n, 'putih', G.kubah, 16)
    puncak(q, c, K.puncak - 0.08, K.hias, rinci)
  }
  return { gambar: q.geometri(), nyala: nyala.geometri() }
}

const lingkar = (x: number, d: number, r: number, n: number): V2[] => Array.from({ length: n }, (_, i) => [qx(x) + r * Math.cos((i / n) * 2 * Math.PI), qz(d) + r * Math.sin((i / n) * 2 * Math.PI)])
/** atap datar berlubang di bawah tiap kubah, ruang kubah besar yang lebih tinggi, 56 kubah kecil, dan mahkota di sekeliling halaman */
export function atapQuba(rinci: boolean) {
  const q = new Kumpul(), L = LUAR, H = L.hall, s = 0.48, X = QUBA_LINES[2], X3 = QUBA_LINES[3] + s, k0 = qrow(6), k1 = qrow(1), T = L.x - L.menara.alas
  const datar = (luar: V2[], lubang: V2[][], y: number, w: Warna) => { const semua = [...luar, ...lubang.flat()]; for (const t of THREE.ShapeUtils.triangulateShape(v2(luar), lubang.map(v2))) q.segitiga(t.map((i): V3 => [semua[i][0], y, semua[i][1]]), [rata(), rata(), rata()], ATAS, w) }
  const at = (l: V2[]) => l.map(([x, d]): V2 => [qx(x), qz(d)])
  // halaman, serambi di selatannya, dan ruang kubah besar menjadi satu lubang
  const tengah = at([[-X, k0], [X, k0], [X, k1 + s], [X3, k1 + s], [X3, H.d1], [H.x, H.d1], [H.x, H.d0], [-H.x, H.d0], [-H.x, H.d1], [-X3, H.d1], [-X3, k1 + s], [-X, k1 + s]])
  datar(at([[-L.x, L.selatan], [-L.x, L.utara], [L.x, L.utara], [L.x, L.selatan]]), [tengah, ...KUBAH_KECIL.map(([x, d]) => lingkar(x, d, 2.42, 12))], L.h - 0.02, 'teduh')
  for (const k of [-1, 1]) { const [a, b] = k > 0 ? [T, L.x] : [-L.x, -T]; datar(at([[a, -L.sudut], [a, 0], [b, 0], [b, -L.sudut]]), [], L.h - 0.02, 'teduh') }
  datar(at([[-X3, H.d1 - 0.1], [-X3, k1 + s], [X3, k1 + s], [X3, H.d1 - 0.1]]), [], 11.83, 'teduh')
  // atap ruang kubah besar: dua sudut utaranya terpotong miring
  const p = H.potong, luar: V2[] = [[-H.x, H.d0], [H.x, H.d0], [H.x, H.d1 - p], [H.x - p, H.d1], [-H.x + p, H.d1], [-H.x, H.d1 - p]], kaki: V2[] = [[-H.x, H.d0], [H.x, H.d0], [H.x, H.d1], [H.x, H.d1], [-H.x, H.d1], [-H.x, H.d1]]
  datar(at(luar), KUBAH_BESAR.map((k) => lingkar(k.x, k.d, 5.62, 24)), L.balai, 'teduh')
  for (let i = 1; i < 6; i++) { const j = (i + 1) % 6, A = (v: V2, y: number): V3 => [qx(v[0]), y, qz(v[1])], n: V3 = [luar[i][0] + luar[j][0], 0.3, -(luar[i][1] + luar[j][1] - 2 * 17.7)]; q.muka(A(kaki[i], L.h - 0.1), A(kaki[j], L.h - 0.1), A(luar[j], L.balai), A(luar[i], L.balai), G.putih, n, 'putih') }
  const K = L.kubahKecil, n = rinci ? 16 : 9
  for (const [x, d] of KUBAH_KECIL) putar(q, [qx(x), qz(d)], [[K.r, L.h - 0.05], ...lengkungKubah(K.r, L.h + 0.6, K.puncak, rinci ? 6 : 4, 0.22)], n, 'putih')
  const m = X - 0.1
  mahkota(q, [-m, k0], [m, k0], L.h, rinci); for (const x of [-m, m]) mahkota(q, [x, k0], [x, k1], L.h, rinci); for (const k of [-1, 1]) mahkota(q, [k * 7.19, k1], [k * m, k1], 11.83, rinci)
  // tembok polos yang lebih tinggi di atas lengkung besar halaman
  const P = (x: number, y: number, o: number): V3 => [qx(x), y, qz(k1 + o)], M = 7.19, yp = 13.6
  for (const o of [-1, 1]) q.muka(P(-M, 11.8, o * s), P(M, 11.8, o * s), P(M, yp, o * s), P(-M, yp, o * s), G.putih, [0, 0, -o], 'putih')
  for (const k of [-1, 1]) q.muka(P(k * M, 11.8, -s), P(k * M, 11.8, s), P(k * M, yp, s), P(k * M, yp, -s), G.putih, [k, 0, 0], 'putih')
  q.muka(P(-M, yp, -s), P(M, yp, -s), P(M, yp, s), P(-M, yp, s), G.putih, ATAS, 'putih')
  return q.geometri()
}

/** satu menara, titik tengahnya di (0, 0): alas persegi, badan segi delapan, dua balkon berpagar kisi, lentera, dan tutup perunggu */
export function menaraQuba(rinci: boolean) {
  const q = new Kumpul(), nyala = new Kumpul(), [B1, B2] = LUAR.menara.balkon, c: V2 = [0, 0], a = LUAR.menara.alas / 2, y0 = LUAR.h - 0.1, S = (r0: number, y: number, r1: number, z: number, w: Warna, uv?: Uv, n = 8) => segi(q, c, n, r0, y, r1, z, w, uv)
  for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const [b, t, k] of [[y0, 13.5, 0], [13.5, 13.62, -0.07], [13.62, 14.4, 0]]) { const r = a + k, P = (e: number, y: number): V3 => [u * r - v * e * r, y, v * r + u * e * r]; q.muka(P(-1, b), P(1, b), P(1, t), P(-1, t), G.putih, [u, 0, v], k ? 'gelap' : 'putih') }
  // persegi menyempit menjadi segi delapan
  const R = 2.02, o = Array.from({ length: 8 }, (_, i): V3 => { const e = ((i + 0.5) / 8) * 2 * Math.PI, s = R / Math.cos(Math.PI / 8); return [s * Math.cos(e), 15.9, s * Math.sin(e)] }), p: V3[] = [[a, 14.4, a], [-a, 14.4, a], [-a, 14.4, -a], [a, 14.4, -a]]
  const seg = (l: V3[]) => q.segitiga(l, [rata(), rata(), rata()], [l[0][0] + l[1][0] + l[2][0], 1, l[0][2] + l[1][2] + l[2][2]], 'putih')
  for (let i = 0; i < 4; i++) { seg([p[i], o[2 * i], o[2 * i + 1]]); seg([p[i], o[2 * i + 1], p[(i + 1) % 4]]); seg([p[(i + 1) % 4], o[2 * i + 1], o[(2 * i + 2) % 8]]) }
  S(R, 15.9, R, 17.9, 'putih'); S(R + 0.03, 17.9, R + 0.03, 18.02, 'gelap'); S(R, 18.02, R, 24.6, 'putih', G.ceruk); S(R + 0.07, 24.6, R + 0.07, 24.8, 'putih'); S(R + 0.07, 24.8, R, 24.81, 'teduh'); S(R, 24.8, R, 26.7, 'putih', G.panel)
  /** balkon: lantai dan pagar kisi bertiang; konsol muqarnas di bawahnya modul qb_balkon (quba.glb) */
  const balkon = (r1: number, y: number, h: number, pagar: number, dalam: number, tiang: number) => {
    S(r1 + 0.05, y + h, r1 + 0.05, y + h + 0.14, 'putih'); S(r1 + 0.05, y + h + 0.14, dalam, y + h + 0.15, 'teduh'); S(r1, y + h + 0.14, r1, y + h + pagar, 'polos', potong(G.pagar, 0, 0.5))
    for (let i = 0; i < 8; i++) { const e = [i + 0.5, i - 0.5].map((t) => (t / 8) * 2 * Math.PI), s = (r1 - 0.06) / Math.cos(Math.PI / 8); q.muka(...(e.map((t): V3 => [s * Math.cos(t), y + h + 0.14, s * Math.sin(t)]) as [V3, V3]), ...([e[1], e[0]].map((t): V3 => [s * Math.cos(t), y + h + pagar, s * Math.sin(t)]) as [V3, V3]), potong(G.pagar, 0, 0.5), [-Math.cos((i / 8) * 2 * Math.PI), 0, -Math.sin((i / 8) * 2 * Math.PI)]) }
    if (rinci) for (let i = 0; i < tiang; i++) { const e = ((i + 0.5) / tiang) * 2 * Math.PI, f = Math.abs(((e / (Math.PI / 4) + 0.5) % 1) - 0.5) * (Math.PI / 4), s = r1 / Math.cos(f); putar(q, [s * Math.cos(e), s * Math.sin(e)], [[0.07, y + h + 0.1], [0.07, y + h + pagar + 0.06], [0.12, y + h + pagar + 0.16], [0.001, y + h + pagar + 0.32]], 4, 'putih') }
  }
  /** pengeras suara corong, dua susun */
  const corong = (r: number, y: number, n: number) => { if (rinci) for (let i = 0; i < n; i++) for (const k of [0, 0.75]) { const e = ((i + 0.5) / n) * 2 * Math.PI, u: V3 = [Math.cos(e), 0, Math.sin(e)], w: V3 = [-u[2], 0, u[0]], P = (l: number, s: number, t: number): V3 => [u[0] * (r + l) + w[0] * s * Math.cos(t), y + k + s * Math.sin(t), u[2] * (r + l) + w[2] * s * Math.cos(t)]
    for (let j = 0; j < 6; j++) { const t = [j, j + 1].map((m) => (m / 6) * 2 * Math.PI), m = (t[0] + t[1]) / 2; q.muka(P(0, 0.07, t[0]), P(0, 0.07, t[1]), P(0.5, 0.26, t[1]), P(0.5, 0.26, t[0]), G.putih, [w[0] * Math.cos(m), Math.sin(m), w[2] * Math.cos(m)], 'pengeras'); q.segitiga([P(0.2, 0.02, 0), P(0.5, 0.26, t[0]), P(0.5, 0.26, t[1])], [rata(), rata(), rata()], u, 'gelap') } } }
  balkon(B1.a, B1.y, B1.h, 1.55, 1.65, 16); S(1.65, 28.2, 1.65, 33.6, 'polos', G.medali); S(1.72, 33.6, 1.72, 33.8, 'putih'); corong(1.65, 30.3, 8)
  balkon(B2.a, B2.y, B2.h, 1.3, 1.36, 12); putar(q, c, [[1.36, 35], [1.36, 37.8], [1.5, 37.95], [1.36, 38.1]], 16, 'putih'); corong(1.36, 36.4, 4)
  putar(nyala, c, [[1.38, 38.1], [1.38, 40.1]], 16, 'polos', G.lentera, 16)
  putar(q, c, [[1.38, 40.1], [1.55, 40.25], [1.55, 40.42], [1.34, 40.5]], 16, 'putih'); putar(q, c, [[1.32, 40.45], [1.46, 40.95], [1.48, 41.5], [1.36, 42.1], [1.02, 43], [0.6, 44], [0.12, 45]], rinci ? 16 : 8, 'perunggu')
  puncak(q, c, 44.9, LUAR.menara.puncak - 44.9, rinci)
  return { gambar: q.geometri(), nyala: nyala.geometri() }
}
