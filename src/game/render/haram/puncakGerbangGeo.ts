import type * as THREE from 'three'
import { HH, RING_OUTER, type Pt } from '../../config/haram'
import { PUNCAK as P } from '../../config/puncakGerbang'
import type { Tingkat } from './kumpul'
import { Rakit, potongUv } from './lorongMatafGeo'
import { segi8 } from './lorongBawahGeo'
import { di } from './mezaninGeo'

/** Bentuk puncak gerbang besar, balkon menara, dan pagar tepi atap di atas Mataf menurut gambar F11 (config/puncakGerbang.ts), digambar sendiri. `pagar` = bidang tembus pandang (alphaTest), sisanya padat */
type V3 = [number, number, number]
type Uv = readonly [number, number, number, number]
const px = (x: number, y: number, w: number, h: number): Uv => [(x + 1.5) / 1024, 1 - (y + h - 1.5) / 1024, (x + w - 1.5) / 1024, 1 - (y + 1.5) / 1024]
/** petak gambar 1024 × 1024 (puncakGerbangTex.ts): [x, y, lebar, tinggi] piksel */
export const PETAK_PG = {
  pagar: [0, 0, 512, 256], biru: [512, 0, 512, 256], lantai: [0, 256, 256, 256], ubin: [256, 256, 256, 256], pintu: [512, 256, 128, 256], alur: [640, 256, 256, 128], roset: [640, 384, 256, 128], kisi: [896, 256, 128, 256],
  ring: [0, 512, 512, 128], tiang: [512, 512, 64, 128], krem: [576, 512, 128, 64], putih: [704, 512, 128, 64],
} as const
export const UV_PG = Object.fromEntries(Object.entries(PETAK_PG).map(([k, [x, y, w, h]]) => [k, px(x, y, w, h)])) as unknown as Record<keyof typeof PETAK_PG, Uv>
const G = UV_PG
export interface Bentuk { padat: THREE.BufferGeometry; pagar: THREE.BufferGeometry }

/** pelataran puncak satu gerbang, dalam kerangka lokal gerbang dan tinggi dari tanah */
export function puncakGerbang(l: Tingkat): Bentuk {
  const q = new Rakit(), g = new Rakit(), h = P.half, y = P.y, b = P.belakang, atap = HH.main
  const zx = (x0: number, x1: number, y0: number, y1: number, z: number, uv: Uv, s: 1 | -1, r = q) => { const [a, c] = s > 0 ? [x0, x1] : [x1, x0]; r.muka([a, y0, z], [c, y0, z], [c, y1, z], [a, y1, z], uv, [0, 0, s]) }
  const zz = (z0: number, z1: number, y0: number, y1: number, x: number, uv: Uv, s: 1 | -1, r = q) => { const [a, c] = s > 0 ? [z1, z0] : [z0, z1]; r.muka([x, y0, a], [x, y0, c], [x, y1, c], [x, y1, a], uv, [s, 0, 0]) }
  const datar = (x0: number, x1: number, z0: number, z1: number, t: number, uv: Uv, s: 1 | -1 = 1) => q.muka([x0, t, z0], [x1, t, z0], [x1, t, z1], [x0, t, z1], uv, [0, s, 0])
  const ulang = (a: number, c: number, n: number, f: (u: number, v: number) => void) => { for (let i = 0; i < n; i++) f(a + ((c - a) * i) / n, a + ((c - a) * (i + 1)) / n) }
  // badan di belakang gerbang: marmer biru, jendela kisi ramping, pintu kayu, dan pita beralur di bawah pelatarannya
  ulang(-h, h, l === 2 ? 2 : 4, (u, v) => { zx(u, v, atap, y - 1.35, b, potongUv(G.biru, 0, 0.9), -1) })
  for (const s of [-1, 1] as const) { zz(b, P.punggung, atap, y - 1.35, s * h, G.biru, s); zz(b, P.punggung, y - 1.35, y, s * (h + 0.05), potongUv(G.alur, 0, 1), s) }
  ulang(-h, h, l === 2 ? 2 : 6, (u, v) => zx(u, v, y - 1.35, y - 0.35, b - 0.1, G.alur, -1)); zx(-h - 0.2, h + 0.2, y - 0.35, y + 0.28, b - 0.2, G.putih, -1); datar(-h, h, b - 0.1, b, y - 1.35, G.putih, -1)
  for (const x of [-8.6, -5, 5, 8.6]) { zx(x - 0.62, x + 0.62, atap + 1.7, y - 2.5, b - 0.06, G.putih, -1); zx(x - 0.45, x + 0.45, atap + 1.9, y - 2.7, b - 0.1, G.kisi, -1) }
  zx(-1.35, 1.35, atap, atap + 3.25, b - 0.08, G.putih, -1); zx(-1, 1, atap, atap + 2.9, b - 0.12, G.pintu, -1)
  // pelataran berubin krem
  ulang(-h - 0.3, h + 0.3, l === 2 ? 1 : 3, (u, v) => { datar(u, v, b, (b + P.depan) / 2, y + 0.03, G.lantai); datar(u, v, (b + P.depan) / 2, P.depan, y + 0.03, G.lantai) })
  // pagar di keempat sisinya: batu dasar, bidang berukir di antara tiang-tiangnya, dan kuncup di puncak tiang
  const y0 = y + 0.28, y1 = y0 + P.pagar, T = 0.17, sisi = h + 0.32, panjang: [Pt, Pt][] = [[[-sisi, P.depan], [sisi, P.depan]], [[sisi, b - 0.1], [-sisi, b - 0.1]], [[sisi, P.depan], [sisi, b]], [[-sisi, b], [-sisi, P.depan]]]
  zx(-sisi - 0.1, sisi + 0.1, y - 0.35, y0, P.depan + 0.12, G.putih, 1); datar(-sisi - 0.1, sisi + 0.1, P.depan - 0.6, P.depan + 0.12, y - 0.35, G.putih, -1)
  for (const [a, c] of panjang) {
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(L / 3.9)), u: Pt = [(c[0] - a[0]) / L, (c[1] - a[1]) / L], m: V3 = [u[1], 0, -u[0]]
    for (let i = 0; i < n; i++) { const p = di(a, c, i / n), r = di(a, c, (i + 1) / n); g.muka([p[0], y0 - 0.25, p[1]], [r[0], y0 - 0.25, r[1]], [r[0], y1, r[1]], [p[0], y1, p[1]], G.pagar, m) }
    if (l === 2) continue
    for (let i = 0; i < n; i++) {
      const [x, z] = di(a, c, i / n), t = y1 - 0.1
      ;([[1, 0], [0, 1], [-1, 0], [0, -1]] as Pt[]).forEach(([e, f]) => q.muka([x + T * (e + f), y0 - 0.1, z + T * (f - e)], [x + T * (e - f), y0 - 0.1, z + T * (f + e)], [x + T * (e - f), t, z + T * (f + e)], [x + T * (e + f), t, z + T * (f - e)], G.putih, [e, 0, f]))
      const N = l ? 4 : 6, ring = (r0: number, v: number): V3[] => Array.from({ length: N }, (_, k) => { const o = (k / N) * 2 * Math.PI; return [x + r0 * Math.cos(o), v, z + r0 * Math.sin(o)] }), K = l ? [ring(0.24, t), ring(0.02, t + 0.75)] : [ring(0.12, t), ring(0.27, t + 0.28), ring(0.2, t + 0.52), ring(0.01, t + 0.85)]
      for (let k = 1; k < K.length; k++) for (let o = 0; o < N; o++) { const w = (o + 1) % N, M = K[k - 1]; q.muka(M[o], M[w], K[k][w], K[k][o], G.krem, [(M[o][0] + M[w][0]) / 2 - x, 0.1, (M[o][2] + M[w][2]) / 2 - z]) }
    }
  }
  return { padat: q.geometri(), pagar: g.geometri() }
}

/** pelapis satu balkon menara (ukuran balkon pertama menara 89 m; lantainya di y = 0): dinding ubin cokelat muda, pintu kayu, pagar beroset, tiang marmer biru, dan lisplang beralur di bawah tritisannya */
export function balkonHias(l: Tingkat): THREE.BufferGeometry {
  const q = new Rakit(), A = 5.35, H = 6.5, D = 3.19
  const ruas = (r0: number, y0: number, r1: number, y1: number, uv: Uv, dalam = false) => { const a = segi8(r0, y0), b = segi8(r1, y1); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, k = dalam ? -1 : 1; q.muka(a[i], a[j], b[j], b[i], uv, [(k * (a[i][0] + a[j][0])) / 2, 0, (k * (a[i][2] + a[j][2])) / 2]) } }
  ruas(D, 0.12, D, H - 0.05, G.ubin); ruas(A + 0.03, 0.34, A + 0.03, 1.29, G.roset); ruas(A - 0.03, H - 1.15, A - 0.03, H - 0.02, G.alur)
  if (l === 2) return q.geometri()
  for (let i = 0; i < 4; i++) { const t = (i * Math.PI) / 2, n: Pt = [Math.cos(t), Math.sin(t)], u: Pt = [-n[1], n[0]], f = (s: number, y: number): V3 => [n[0] * (D + 0.05) + u[0] * s, y, n[1] * (D + 0.05) + u[1] * s]; q.muka(f(-0.7, 0.12), f(0.7, 0.12), f(0.7, 2.9), f(-0.7, 2.9), G.pintu, [n[0], 0, n[1]]) }
  ruas(A - 0.5, H - 1.15, A - 0.5, H - 0.02, G.krem, true)
  const a = segi8(A - 0.03, H - 1.15), b = segi8(A - 0.5, H - 1.15); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; q.muka(a[i], a[j], b[j], b[i], G.krem, [0, -1, 0]) }
  const R = (A - 0.28) / Math.cos(Math.PI / 8), N = l ? 4 : 6, r = 0.24
  for (let i = 0; i < 8; i++) { const t = ((i + 0.5) / 4) * Math.PI, x = R * Math.cos(t), z = R * Math.sin(t); for (let k = 0; k < N; k++) { const o = (k / N) * 2 * Math.PI, w = ((k + 1) / N) * 2 * Math.PI, c = (v: number, y: number): V3 => [x + r * Math.cos(v), y, z + r * Math.sin(v)]; q.muka(c(o, 1.55), c(w, 1.55), c(w, H - 1.1), c(o, H - 1.1), G.tiang, [Math.cos((o + w) / 2), 0, Math.sin((o + w) / 2)]) } }
  return q.geometri()
}

/** pagar tepi atap di atas Mataf: panel biru berpuncak bundar dengan tepi putih, di garis cincin */
export function pagarCincin(): Bentuk {
  const g = new Rakit(), q = new Rakit(), y = HH.main, h = 1.55
  RING_OUTER.forEach((a, i) => {
    const b = RING_OUTER[(i + 1) % RING_OUTER.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 6.2)), m: V3 = [(b[1] - a[1]) / L, 0, -(b[0] - a[0]) / L], e = 0.14
    for (let k = 0; k < n; k++) { const p = di(a, b, k / n), r = di(a, b, (k + 1) / n); g.muka([p[0], y, p[1]], [r[0], y, r[1]], [r[0], y + h, r[1]], [p[0], y + h, p[1]], G.ring, m) }
    for (const s of [-1, 1]) { const o: Pt = [m[0] * e * s, m[2] * e * s]; q.muka([a[0] + o[0], y, a[1] + o[1]], [b[0] + o[0], y, b[1] + o[1]], [b[0] + o[0], y + 0.3, b[1] + o[1]], [a[0] + o[0], y + 0.3, a[1] + o[1]], G.putih, [m[0] * s, 0, m[2] * s]) }
    q.muka([a[0] - m[0] * e, y + 0.3, a[1] - m[2] * e], [b[0] - m[0] * e, y + 0.3, b[1] - m[2] * e], [b[0] + m[0] * e, y + 0.3, b[1] + m[2] * e], [a[0] + m[0] * e, y + 0.3, a[1] + m[2] * e], G.putih, [0, 1, 0])
  })
  return { padat: q.geometri(), pagar: g.geometri() }
}
