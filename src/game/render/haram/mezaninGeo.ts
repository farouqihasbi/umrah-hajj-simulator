import type * as THREE from 'three'
import { HH, type Pt } from '../../config/haram'
import { DECOR } from '../../data/haramDecor'
import { FAHD, FAHD_ESC, FAHD_STAIR, MEZ, UPPER_H, fromFahd, mezanin } from '../../config/fahd'
import { ESC } from '../../config/haramEscalators'
import { MEZ15 } from '../../config/pintuMasaa'
import { MASAA } from '../../config/world'
import { segi8 } from './lorongBawahGeo'
import { Rakit, potongUv } from './lorongMatafGeo'
import { UV_SG as G } from './serambiGerbangGeo'

/**
 * Pelapis mezanin Masjidil Haram: dinding marmer berpanel, tepi lantai berukir, langit-langit berkotak dengan lampu, tiang segi delapan, dan bingkai pintu. Digambar sendiri dengan
 * gambar serambi gerbang (serambiGerbangTex.ts) supaya menyatu dengan gerbang besar di sebelahnya. RANCANGAN SIMULASI: tidak ditemukan foto mezanin ini, jadi hiasan dan ukurannya PERKIRAAN;
 * letak lantai, pintu, tangga dan eskalatornya tetap dari peta (config/fahd.ts, config/pintuMasaa.ts). Semuanya hanya gambar; tabrakannya di Inclines.tsx dan MasaaPintu.tsx.
 */
type V3 = [number, number, number]
type Uv = typeof G.panel
export const MZ = {
  /** muka kulit dinding dari garis tengah dinding (tebal dinding 1,2 m) */ kulit: 0.63,
  /** dinding dilapisi dari dekat menara gerbang sampai melewati kaki eskalator (jarak dari sumbu gerbang) */ u: [21.2, 44] as const,
  /** setengah lebar badan tiang, dan setengah sisi kepalanya; sama dengan tabrakannya */ tiang: 0.28, kepala: 0.44,
  /** tebal pelat (Inclines.tsx `LAND_T`), dan balok tepi di bawah muka lantainya */ pelat: 0.35, balok: 0.8,
  /** setengah lebar bersih dan tinggi pintunya */ pintu: ESC.door - 0.24, h: MEZ.doorH,
  /** tinggi plafon lantai dasar dan lantai atas di atas lantainya masing-masing */ plafon: [HH.ceil - 0.02, DECOR.ceil2 - UPPER_H - 0.01] as const,
} as const
/** papan nomor pintu di sisi dalam (lebar `w`; tinggi dua barisnya 224/512 kali lebar; tengahnya di atas lantai mezanin): menutup pita ambang tanpa menembus plafon, dan di Pintu 15 duduk di atas pitanya */
export const PAPAN_MEZ = { w: 2.5, t: (2.5 * 224) / 512, fahd: MEZ.doorH + 0.4, masaa: MEZ15.h + 1.23 } as const
const granit = potongUv(G.granit, 0.1, 0.9), emas = G.emas, putih = G.putih, tipis = potongUv(G.marmer, 0, 1, 0, 0.1)

/** garis muka dinding sisi `s` dalam kerangka sayap (jarak dari sumbu gerbang, masuk ke arah Ka'bah): awal, belokan, akhir */
export function mukaDinding(s: 1 | -1): [Pt, Pt, Pt] {
  const [p, q, r] = MEZ.wall[s], arah = (a: readonly [number, number], b: readonly [number, number]): Pt => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }
  const d = arah(p, q), e = arah(q, r), k = MZ.kulit, n: Pt = [-d[1] * k, d[0] * k], m: Pt = [-e[1] * k, e[0] * k], lin = (o: readonly [number, number], t: Pt, g: Pt, u: number): Pt => [u, o[1] + g[1] + ((u - o[0] - g[0]) * t[1]) / t[0]]
  // titik temu kedua garis yang sudah digeser
  const a1 = d[1] / d[0], a2 = e[1] / e[0], b1 = p[1] + n[1] - a1 * (p[0] + n[0]), b2 = q[1] + m[1] - a2 * (q[0] + m[0]), u = (b2 - b1) / (a1 - a2)
  return [lin(p, d, n, MZ.u[0]), [u, a1 * u + b1], lin(q, e, m, MZ.u[1])]
}
/** letak pintu di sepanjang ruas dinding pertama: titik tengahnya (di muka kulit), arah sepanjang dinding, dan arah ke dalam */
export function pintuMez(s: 1 | -1): { c: Pt; t: Pt; n: Pt } {
  const [p, q] = mukaDinding(s), l = Math.hypot(q[0] - p[0], q[1] - p[1]), t: Pt = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n: Pt = [-t[1], t[0]], [w0, w1] = MEZ.wall[s], u = MEZ.pintu, b = w0[1] + ((w1[1] - w0[1]) * (u - w0[0])) / (w1[0] - w0[0])
  return { c: [u + n[0] * MZ.kulit, b + n[1] * MZ.kulit], t, n }
}
/** alat menggambar bidang dan bilah di atas denah; `at` mengubah titik denah ke dunia */
export const pelapis = (q: Rakit, at: (p: Pt) => Pt) => {
  const P = ([x, z]: Pt, y: number): V3 => { const [a, b] = at([x, z]); return [a, y, b] }
  const arah = (o: Pt, n: Pt): V3 => { const a = at(o), b = at([o[0] + n[0], o[1] + n[1]]); return [b[0] - a[0], 0, b[1] - a[1]] }
  const geser = (p: Pt, n: Pt, k: number): Pt => [p[0] + n[0] * k, p[1] + n[1] * k]
  /** bidang tegak dari a ke b */
  const tegak = (a: Pt, b: Pt, n: Pt, y0: number, y1: number, uv: Uv, maju = 0) => { const c = geser(a, n, maju), d = geser(b, n, maju); q.muka(P(c, y0), P(d, y0), P(d, y1), P(c, y1), uv, arah(a, n)) }
  /** bidang mendatar */
  const datar = (a: Pt, b: Pt, c: Pt, d: Pt, y: number, uv: Uv, ke: 1 | -1) => q.muka(P(a, y), P(b, y), P(c, y), P(d, y), uv, [0, ke, 0])
  /** bilah menonjol `t` m: muka depan, sisi atas dan bawah, dan ujungnya ([awal, akhir]) bila terlihat */
  const bilah = (a: Pt, b: Pt, n: Pt, y0: number, y1: number, t: number, uv: Uv, tepi: Uv = putih, [awal, akhir] = [true, true]) => {
    tegak(a, b, n, y0, y1, uv, t); const c = geser(a, n, t), d = geser(b, n, t); datar(a, b, d, c, y1, tepi, 1); datar(a, b, d, c, y0, tepi, -1)
    const g: Pt = [b[0] - a[0], b[1] - a[1]]; if (awal) tegak(a, c, [-g[0], -g[1]], y0, y1, tepi); if (akhir) tegak(b, d, g, y0, y1, tepi)
  }
  /** pita yang gambarnya berulang tiap `p` meter */
  const pita = (a: Pt, b: Pt, n: Pt, y0: number, y1: number, t: number, uv: Uv, p: number, [awal, akhir] = [true, true]) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(l / p)), i = (f: number): Pt => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], muat = l < p * 0.75 ? potongUv(uv, 0, l / p) : uv
    for (let j = 0; j < k; j++) bilah(i(j / k), i((j + 1) / k), n, y0, y1, t, muat, putih, [awal && !j, akhir && j === k - 1])
  }
  return { P, tegak, datar, bilah, pita }
}
export const di = (a: Pt, b: Pt, f: number): Pt => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]

/** susunan dinding dari lantai asal `h` (bawah, di atas lantai mezanin): [bawah, atas, gambar, tonjolan, lebar satu gambar]. Tonjolan 0 = bidang rata */
type Baris = [number, number, Uv, number, number]
const BAWAH: Baris[] = [[0, 0.45, granit, 0.05, 9], [0.45, 3.25, G.panel, 0, 1.9], [3.25, 3.6, G.pita, 0.07, 4.7], [3.6, 4.85, tipis, 0, 4], [4.85, 5.25, G.pita, 0.05, 4.7]]
const atasPelat = (plafon: number): Baris[] => [[5.25, 5.62, granit, 0.05, 9], [5.62, 8.25, G.panel, 0, 1.9], [8.25, 8.6, G.pita, 0.07, 4.7], [8.6, 9.2, tipis, 0, 4], [9.2, 9.7, G.fris, 0.06, 1.72], [9.7, plafon, putih, 0, 9]]

/** kedua ruas tepi lantai yang terbuka, tanpa mulut tangga dan eskalator: [jarak dari sumbu gerbang, arah keluar, dari b, sampai b] */
export function tepiMez(s: 1 | -1): { u: number; n: 1 | -1; b0: number; b1: number }[] {
  const [, sudut] = mukaDinding(s), b9 = MEZ.back[s], S = FAHD_STAIR, w = S.width / 2 + 0.1, [e1, e2] = FAHD_ESC.b[s], k = FAHD_ESC.half + FAHD_ESC.lane / 2 + 0.1, kiri = pintuMez(s), b0 = kiri.c[1] + ((MEZ.u0 - kiri.c[0]) * kiri.t[1]) / kiri.t[0]
  return [
    { u: MEZ.u0, n: -1 as const, b0, b1: S.b1 - w }, { u: MEZ.u0, n: -1 as const, b0: S.b1 + w, b1: S.b2 - w }, { u: MEZ.u0, n: -1 as const, b0: S.b2 + w, b1: b9 },
    { u: MEZ.u1, n: 1 as const, b0: sudut[1], b1: e2 - k }, { u: MEZ.u1, n: 1 as const, b0: e2 + k, b1: e1 - k }, { u: MEZ.u1, n: 1 as const, b0: e1 + k, b1: b9 },
  ].filter((r) => r.b1 - r.b0 > 0.15)
}
/** kotak langit-langit di bawah pelat: titik tengah dan setengah sisinya; hanya yang utuh di dalam dinding miringnya */
export function kotakLangit(s: 1 | -1): { u: number; b: number; hu: number; hb: number }[] {
  const [p, q] = mukaDinding(s), b9 = MEZ.back[s] - 0.32, u0 = MEZ.u0 + 0.15, hu = (MEZ.u1 - MEZ.u0 - 0.3) / 6, dinding = (u: number) => (u < q[0] ? p[1] + ((q[1] - p[1]) * (u - p[0])) / (q[0] - p[0]) : q[1]), out = []
  for (let i = 0; i < 3; i++) { const a = u0 + i * 2 * hu, atas = Math.max(dinding(a), dinding(a + 2 * hu)) + 0.12, n = Math.max(1, Math.round((b9 - atas) / (2 * hu))), hb = (b9 - atas) / n / 2; for (let j = 0; j < n; j++) out.push({ u: a + hu, b: b9 - (2 * j + 1) * hb, hu, hb }) }
  return out
}
/** tiang segi delapan dari lantai `y0` sampai balok atau pelat `y1`: alas granit, badan berpanel, kalung emas, kepala dua susun yang melebar menjadi persegi */
function tiang(q: Rakit, [x, z]: Pt, y0: number, y1: number, putar: number) {
  const c = Math.cos(putar), t = Math.sin(putar), r = MZ.tiang, K = MZ.kepala, geser = (p: V3[]): V3[] => p.map(([a, y, b]) => [x + a * c - b * t, y, z + a * t + b * c])
  const ruas = (a: V3[], b: V3[], uv: Uv) => { const A = geser(a), B = geser(b); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; q.muka(A[i], A[j], B[j], B[i], uv, [(A[i][0] + A[j][0]) / 2 - x, 0.01, (A[i][2] + A[j][2]) / 2 - z]) } }
  const y = y1 - 0.72, badan = potongUv(G.panel, 0.3, 0.7), fris = potongUv(G.fris, 0, 0.5)
  ruas(segi8(r + 0.08, y0), segi8(r + 0.08, y0 + 0.4), granit); ruas(segi8(r + 0.08, y0 + 0.4), segi8(r, y0 + 0.5), granit); ruas(segi8(r, y0 + 0.5), segi8(r, y - 0.12), badan)
  ruas(segi8(r + 0.035, y - 0.12), segi8(r + 0.035, y), emas)
  for (const [i, a, b] of [[0, 0, 0.5], [1, 0.5, 1]] as const) { const w = (k: number) => r + 0.01 + k * (K - r - 0.02), h = y + i * 0.3; ruas(segi8(w(a), h, a), segi8(w(a) + 0.01, h + 0.2, a), fris); ruas(segi8(w(a) + 0.01, h + 0.2, a), segi8(w(b), h + 0.3, b), putih) }
  ruas(segi8(K, y + 0.6, 1), segi8(K, y1, 1), putih)
}
/** cakram lampu segi delapan menghadap ke bawah */
function lampu(q: Rakit, [x, z]: Pt, y: number, r: number) { const p = segi8(r, y).map(([a, , b]): V3 => [x + a, y, z + b]); for (let i = 1; i < 7; i++) q.segitiga([p[0], p[i], p[i + 1]], [[0, 0], [0, 0], [0, 0]], [0, -1, 0]) }

/** pelapis satu sisi (`s` = 1 selatan, −1 utara) mezanin Gerbang Raja Fahd di atas lantai setinggi `h0`; `mid` tinggi lantai mezaninnya. Hanya lantai bawah yang berpintu */
export function mezaninFahd(s: 1 | -1, h0: number, mid: number): { badan: THREE.BufferGeometry; lampu: THREE.BufferGeometry } {
  const q = new Rakit(), L = new Rakit(), at = ([u, b]: Pt): Pt => fromFahd(s * u, b), { tegak, datar, bilah, pita } = pelapis(q, at), D = mukaDinding(s), pintu = pintuMez(s), berpintu = h0 === 0, b9 = MEZ.back[s], { u0, u1 } = MEZ, yb = mid - MZ.pelat, ATAS = atasPelat(MZ.plafon[berpintu ? 0 : 1])
  // ---------- dinding
  const arahRuas = (a: Pt, b: Pt) => Math.atan2(b[1] - a[1], b[0] - a[0]), siku = Math.tan((arahRuas(D[0], D[1]) - arahRuas(D[1], D[2])) / 2)
  const isi = (a: Pt, b: Pt, n: Pt, baris: Baris[]) => /* di belokan dinding, bilah yang menonjol dipanjangkan sampai bertemu (`siku`), jadi ujungnya tidak digambar */ { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 0.02) for (const [y0, y1, uv, t, p] of baris) { if (t) { const e = (t * siku) / l, v: Pt = [(b[0] - a[0]) * e, (b[1] - a[1]) * e]; pita(a === D[1] ? [a[0] - v[0], a[1] - v[1]] : a, b === D[1] ? [b[0] + v[0], b[1] + v[1]] : b, n, h0 + y0, h0 + y1, t, uv, p, [a !== D[1], b !== D[1]]) } else { const k = Math.max(1, Math.round(l / p)), u = uv === G.panel && l < 1.2 ? potongUv(uv, 0.3, 0.7) : uv; for (let j = 0; j < k; j++) tegak(di(a, b, j / k), di(a, b, (j + 1) / k), n, h0 + y0, h0 + y1, u) } } }
  for (const [a, b] of [[D[0], D[1]], [D[1], D[2]]] as const) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t: Pt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n: Pt = [-t[1], t[0]]
    isi(a, b, n, BAWAH)
    if (!berpintu || a !== D[0]) { isi(a, b, n, ATAS); continue }
    // pintu di lantai mezanin: kiri, kanan, dan ambang di atasnya
    const w = MZ.pintu + 0.5, p: Pt = [pintu.c[0] - t[0] * w, pintu.c[1] - t[1] * w], r: Pt = [pintu.c[0] + t[0] * w, pintu.c[1] + t[1] * w], m = mid - h0 + MZ.h
    isi(a, p, n, ATAS); isi(r, b, n, ATAS); isi(p, r, n, [[m + 0.42, 9.2, tipis, 0, 4.6], ATAS[4], ATAS[5]])
  }
  // ---------- bingkai pintu: daun hijau terlipat di tebal dinding, pilaster marmer, dan pita di ambangnya
  if (berpintu) {
    const { c, t, n } = pintu, k = (x: number, z: number): Pt => [c[0] + t[0] * x + n[0] * z, c[1] + t[1] * x + n[1] * z], P = MZ.pintu, H = mid + MZ.h - 0.24, dalam = -2 * MZ.kulit
    for (const g of [-1, 1] as const) {
      const ke: Pt = [-g * t[0], -g * t[1]]; tegak(k(g * P, dalam), k(g * P, 0), ke, mid, H, G.pintu)
      const [x0, x1] = g > 0 ? [P, P + 0.5] : [-P - 0.5, -P]; bilah(k(x0, 0), k(x1, 0), n, mid, mid + 0.4, 0.13, granit, granit); bilah(k(x0, 0), k(x1, 0), n, mid + 0.4, H, 0.1, potongUv(G.panel, 0.25, 0.75)); tegak(k(x0, dalam), k(x1, dalam), [-n[0], -n[1]], mid, H, emas)
    }
    datar(k(-P, dalam), k(P, dalam), k(P, 0), k(-P, 0), H, G.zamrud, -1); bilah(k(-P - 0.5, 0), k(P + 0.5, 0), n, H, H + 0.66, 0.12, potongUv(G.pita, 0, 0.9)); tegak(k(-P - 0.5, dalam), k(P + 0.5, dalam), [-n[0], -n[1]], H, H + 0.24, emas)
  }
  // ---------- tepi lantai: balok berukir di sisi dalam, pita tipis di kiri kanan mulut tangga dan eskalator
  const A: Pt = [u0 - 0.04, b9], B: Pt = [u1 + 0.04, b9], keluar: Pt = [0, 1], y = mid - 0.01
  pita(A, B, keluar, y - 0.34, y, 0.05, G.pita, 4.7); pita(A, B, keluar, y - MZ.balok, y - 0.34, 0.03, G.fris, 1.72)
  tegak([A[0], b9 - 0.3], [B[0], b9 - 0.3], [0, -1], mid - MZ.balok, yb, putih); datar(A, B, [B[0], b9 - 0.3], [A[0], b9 - 0.3], mid - MZ.balok, potongUv(G.pita, 0, 1), -1)
  for (const [u, n] of [[A[0], -1], [B[0], 1]] as const) tegak([u, b9 - 0.3], [u, b9], [n, 0], mid - MZ.balok, yb, putih)
  for (const r of tepiMez(s)) pita([r.u, r.b0], [r.u, r.b1], [r.n, 0], yb, y, 0.03, G.pita, 4.7)
  // ---------- langit-langit di bawah pelat: bidang putih, kotak berukir berbingkai, dan lampu di tengahnya
  const tepi = (u: number): number => (u < D[1][0] ? D[0][1] + ((D[1][1] - D[0][1]) * (u - D[0][0])) / (D[1][0] - D[0][0]) : D[1][1]), yl = yb - 0.012, k9 = b9 - 0.3
  for (const [a, b] of [[u0, D[1][0]], [D[1][0], u1]]) datar([a, tepi(a)], [b, tepi(b)], [b, k9], [a, k9], yl, putih, -1)
  for (const { u, b, hu, hb } of kotakLangit(s)) {
    const g = 0.09, d = 0.1, [x0, x1, z0, z1] = [u - hu + g, u + hu - g, b - hb + g, b + hb - g]; datar([x0, z0], [x1, z0], [x1, z1], [x0, z1], yl - 0.01, G.plafon, -1)
    // rusuk di keliling kotaknya
    for (const [a, c, n] of [[[x0, z0], [x1, z0], [0, 1]], [[x1, z1], [x0, z1], [0, -1]], [[x0, z1], [x0, z0], [1, 0]], [[x1, z0], [x1, z1], [-1, 0]]] as [Pt, Pt, Pt][]) { tegak(a, c, n, yl - d, yl, emas); const o: Pt = [a[0] - n[0] * 2 * g, a[1] - n[1] * 2 * g], w: Pt = [c[0] - n[0] * 2 * g, c[1] - n[1] * 2 * g]; datar(a, c, w, o, yl - d, putih, -1) }
    lampu(L, at([u, b]), yl - 0.03, 0.2)
  }
  // ---------- tiang, dan garis batu di lantai
  mezanin(s).posts.forEach((p, i) => tiang(q, p, h0, i < 2 ? mid - MZ.balok : yl, FAHD.ang))
  const garis = (a: Pt, b: Pt, n: Pt, w: number, uv: Uv) => datar(a, b, [b[0] + n[0] * w, b[1] + n[1] * w], [a[0] + n[0] * w, a[1] + n[1] * w], mid + 0.006, uv, 1), m = 0.55
  const sudut: Pt[] = [[u0 + m, tepi(u0 + m) + m], [D[1][0], D[1][1] + m], [u1 - m, D[1][1] + m], [u1 - m, b9 - m], [u0 + m, b9 - m]]
  sudut.forEach((a, i) => { const b = sudut[(i + 1) % sudut.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Pt = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; garis(a, b, n, 0.14, granit); garis([a[0] + n[0] * 0.2, a[1] + n[1] * 0.2], [b[0] + n[0] * 0.2, b[1] + n[1] * 0.2], n, 0.05, emas) })
  return { badan: q.geometri(), lampu: L.geometri() }
}

/** pelapis mezanin Pintu 15 dalam kerangka Mas'a: tepi lantai, langit-langit, konsol berundak, dan dinding di bawah dan di atas pintunya */
export function mezaninMasaa(): { badan: THREE.BufferGeometry; lampu: THREE.BufferGeometry } {
  const q = new Rakit(), L = new Rakit(), M = MEZ15, { tegak, datar, bilah, pita, P } = pelapis(q, (p) => p), X1 = MASAA.x1, x0 = M.x0, { z0, z1 } = M, yb = M.y - M.slab, y = M.y - 0.01
  // tepi lantai
  const A: Pt = [x0 - 0.02, z0], B: Pt = [x0 - 0.02, z1]; pita(A, B, [-1, 0], y - 0.34, y, 0.05, G.pita, 4.7); bilah(A, B, [-1, 0], yb - 0.06, y - 0.34, 0.03, emas, emas)
  for (const [z, n] of [[z0 - 0.02, -1], [z1 + 0.02, 1]] as const) pita([x0, z], [X1, z], [0, n], y - 0.34, y, 0.04, G.pita, 4.7)
  // langit-langit: dua baris kotak di antara konsol
  const yl = yb - 0.01; datar([x0, z0], [X1, z0], [X1, z1], [x0, z1], yl, putih, -1)
  const konsol = KONSOL_15, batas = [z0, ...konsol.slice(1, -1), z1]
  for (let i = 0; i < batas.length - 1; i++) {
    const a = batas[i] + (i ? 0.25 : 0.62), c = batas[i + 1] - (i < batas.length - 2 ? 0.25 : 0.62), n = Math.max(1, Math.round((c - a) / 2)), d = (c - a) / n
    for (let j = 0; j < n; j++) for (const k of [0, 1]) { const g = 0.08, xa = x0 + 0.2 + k * 2 + g, xb = xa + 2 - 2 * g, za = a + j * d + g, zb = a + (j + 1) * d - g; datar([xa, za], [xb, za], [xb, zb], [xa, zb], yl - 0.012, G.plafon, -1); if ((j + k) % 2 === 0) lampu(L, [(xa + xb) / 2, (za + zb) / 2], yl - 0.03, 0.17) }
  }
  // konsol berundak: makin dalam makin tinggi, ujungnya berlis emas
  for (const z of konsol) {
    const undak = [[x0 + 0.25, 0.22], [x0 + 1.5, 0.45], [x0 + 2.9, 0.75], [X1, 0.75]] as const, h = 0.19
    for (let i = 0; i < 3; i++) {
      const [xa, t] = undak[i], xb = undak[i + 1][0], t0 = i ? undak[i - 1][1] : 0; for (const n of [-1, 1] as const) tegak([xa, z + n * h], [xb, z + n * h], [0, n], yl - t, yl, potongUv(G.fris, 0, Math.min(1, (xb - xa) / 1.7)))
      datar([xa, z - h], [xb, z - h], [xb, z + h], [xa, z + h], yl - t, putih, -1); q.muka(P([xa, z - h], yl - t), P([xa, z + h], yl - t), P([xa, z + h], yl - t0), P([xa, z - h], yl - t0), emas, [-1, 0, 0])
    }
  }
  // dinding petak pintu: panel marmer di bawah lantai, pilaster dan pita di sekeliling pintunya
  const X = MUKA_15, n: Pt = [-1, 0], w = M.half + 0.22, tepi = 2.2, a = (z: number): Pt => [X, z], H = M.y + M.h + 0.24, batu = potongUv(G.cokelat, 0.05, 0.95)
  bilah(a(M.z - tepi), a(M.z + tepi), n, 0, 0.9, 0.05, batu, batu); for (const i of [0, 1]) tegak(a(M.z - tepi + i * tepi), a(M.z - tepi + (i + 1) * tepi), n, 0.9, 3.6, G.panel); pita(a(M.z - tepi), a(M.z + tepi), n, 3.6, 3.95, 0.06, G.pita, 4.7); tegak(a(M.z - tepi), a(M.z + tepi), n, 3.95, yl, tipis)
  for (const g of [-1, 1] as const) { const [u, v] = g > 0 ? [M.z + w, M.z + tepi] : [M.z - tepi, M.z - w]; bilah(a(u), a(v), n, M.y, M.y + 0.4, 0.1, batu, batu); bilah(a(u), a(v), n, M.y + 0.4, H, 0.08, potongUv(G.panel, 0.25, 0.75)) }
  pita(a(M.z - tepi), a(M.z + tepi), n, H, H + 0.36, 0.1, G.pita, 4.7)
  return { badan: q.geometri(), lampu: L.geometri() }
}
/** konsol penyangga mezanin Pintu 15 (z kerangka Mas'a): di kedua tepi dan di kedua tiang yang dilaluinya */
export const KONSOL_15 = [MEZ15.z0 + 0.3, 12, 20, MEZ15.z1 - 0.3]
/** muka dalam dinding timur Mas'a di petak pintunya */
export const MUKA_15 = MASAA.x1 - 0.06
