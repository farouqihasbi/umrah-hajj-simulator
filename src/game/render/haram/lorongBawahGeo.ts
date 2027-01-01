import * as THREE from 'three'
import type { Pt } from '../../config/haram'
import { LORONG_BAWAH as B, PLAFON_LORONG as Y, dindingJauh, petakTepi, rangkaLorong } from '../../config/lorongBawah'
import { BASEMENT_H } from '../../config/lantaiMataf'
import { KAABA_CORNERS } from '../../config/world'
import { MATAF_Y } from '../../config/turunMataf'
import { GAMBAR, Rakit, potongUv } from './lorongMatafGeo'

/** Bentuk lorong lantai Mataf (config/lorongBawah.ts), digambar sendiri dengan gambar `lorongTexture` dan `langitMatafTexture` */
type V3 = [number, number, number]
const G = GAMBAR, C8 = Math.cos(Math.PI / 8)
/** delapan titik segi delapan berapotema `r` setinggi y; `siku` 0..1 menggeser titiknya ke sudut persegi */
export const segi8 = (r: number, y: number, siku = 0): V3[] => Array.from({ length: 8 }, (_, i) => {
  const t = ((i + 0.5) / 8) * 2 * Math.PI, x = (r * Math.cos(t)) / C8, z = (r * Math.sin(t)) / C8, kx = Math.sign(x) * r, kz = Math.sign(z) * r
  return [x + (kx - x) * siku, y, z + (kz - z) * siku]
})
/**
 * Tiang segi delapan: alas granit hitam dua tingkat, badan marmer berpanel, kalung tipis, kepala sarang tawon tiga susun yang melebar menjadi persegi,
 * lalu balok penumpu sampai balok langit-langit. `l` = tingkat detail (0 paling rinci); puncaknya `BASEMENT_H`.
 */
export function tiangLorong(l: 0 | 1 | 2): THREE.BufferGeometry {
  const q = new Rakit(), r = B.tiang, H = BASEMENT_H, kepala = 3.02
  const ruas = (a: V3[], b: V3[], uv: typeof G.badan) => { for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; q.muka(a[i], a[j], b[j], b[i], uv, [(a[i][0] + a[j][0]) / 2, 0.01, (a[i][2] + a[j][2]) / 2]) } }
  // di dalam bingkai pilar besar: susunan batu dengan nat mendatar saja
  const badan = potongUv(G.badan, 0.35, 0.65, 0.16, 0.6), hitam = potongUv(G.hitam, 0, 0.06), putih = potongUv(G.batu, 0, 0.05), krem = potongUv(G.krem, 0, 0.05)
  if (l === 2) {
    // dari jauh: badan dan kepala segi delapan, alas dan balok penumpu cukup kotak empat sisi
    const kotak = (k: number, y0: number, y1: number, uv: typeof G.badan) => ([[-k, -k], [k, -k], [k, k], [-k, k]] as Pt[]).forEach(([x, z], i, t) => { const [x1, z1] = t[(i + 1) % 4]; q.muka([x, y0, z], [x1, y0, z1], [x1, y1, z1], [x, y1, z], uv, [(x + x1) / 2, 0, (z + z1) / 2]) })
    kotak(r + 0.08, 0, 0.6, hitam); ruas(segi8(r, 0.6), segi8(r, kepala), badan); ruas(segi8(r, kepala), segi8(r + 0.31, kepala + 0.72), potongUv(G.kepala, 0, 0.5)); kotak(0.72, kepala + 0.72, H, krem)
    return q.geometri()
  }
  ruas(segi8(r + 0.16, 0), segi8(r + 0.16, 0.42), hitam); ruas(segi8(r + 0.16, 0.42), segi8(r + 0.07, 0.5), hitam); ruas(segi8(r + 0.07, 0.5), segi8(r + 0.07, 0.62), hitam); ruas(segi8(r + 0.07, 0.62), segi8(r, 0.68), putih)
  ruas(segi8(r, 0.68), segi8(r, kepala - 0.16), badan)
  ruas(segi8(r + 0.05, kepala - 0.16), segi8(r + 0.05, kepala - 0.04), krem); ruas(segi8(r + 0.05, kepala - 0.04), segi8(r, kepala), krem)
  const n = l ? 1 : 3, tinggi = 0.72
  for (let i = 0; i < n; i++) {
    const f = (k: number) => r + 0.03 + k * 0.28, a = i / n, b = (i + 1) / n, y0 = kepala + tinggi * a, y1 = kepala + tinggi * (a + (b - a) * 0.72), y2 = kepala + tinggi * b
    ruas(segi8(f(a), y0, a), segi8(f(a) + 0.03, y1, a), potongUv(G.kepala, 0, 0.5, a, b)); ruas(segi8(f(a) + 0.03, y1, a), segi8(f(b), y2, b), putih)
  }
  ruas(segi8(0.76, kepala + tinggi, 1), segi8(0.76, kepala + tinggi + 0.1, 1), krem); ruas(segi8(0.7, kepala + tinggi + 0.1, 1), segi8(0.7, H, 1), krem)
  // sisi bawah balok penumpu yang menjorok
  const t = segi8(0.76, kepala + tinggi, 1), d = segi8(r + 0.31, kepala + tinggi, 1); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; q.muka(d[i], d[j], t[j], t[i], krem, [0, -1, 0]) }
  return q.geometri()
}

const sela = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
/** petak gambar di `langitMatafTexture`: kotak kerawang, pita balok, krem polos */
export const LANGIT = { kotak: [0.002, 0.252, 0.748, 0.998], pita: [0.002, 0.13, 0.998, 0.245], polos: [0.78, 0.5, 0.97, 0.97] } as const
/** balok dan kotak kerawang langit-langit, dibagi empat kuadran supaya yang di luar pandangan tidak digambar */
export function langitLorong(): THREE.BufferGeometry[] {
  const { petak, balok } = rangkaLorong(), Q = Array.from({ length: 4 }, () => new Rakit()), di = (x: number, z: number) => Q[(x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)]
  const batang = (a: Pt, b: Pt, w: number, h: number, dari: number, uv: readonly [number, number, number, number]) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Pt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n: Pt = [-u[1] * w, u[0] * w], A: Pt = [a[0] + u[0] * dari, a[1] + u[1] * dari], C: Pt = [b[0] - u[0] * dari, b[1] - u[1] * dari], q = di((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    const p = (c: Pt, s: number, y: number): V3 => [c[0] + n[0] * s, y, c[1] + n[1] * s]
    q.muka(p(A, -1, Y - h), p(C, -1, Y - h), p(C, 1, Y - h), p(A, 1, Y - h), uv as never, [0, -1, 0])
    for (const s of [-1, 1]) q.muka(p(A, s, Y - h), p(C, s, Y - h), p(C, s, Y), p(A, s, Y), LANGIT.polos as never, [n[0] * s, 0, n[1] * s])
  }
  for (const [a, b] of balok) batang(a, b, B.balok[0], B.balok[1], 0.5, LANGIT.pita)
  for (const [a, b, c, d] of petak) {
    batang(sela(a, b, 0.5), sela(d, c, 0.5), B.anak[0], B.anak[1], B.balok[0], LANGIT.polos); batang(sela(a, d, 0.5), sela(b, c, 0.5), B.anak[0], B.anak[1], B.balok[0], LANGIT.polos)
    // empat kotak kerawang, 2 cm di bawah langit-langit supaya tidak berebut dengan bidang polosnya
    const q = di((a[0] + c[0]) / 2, (a[1] + c[1]) / 2), P = (s: number, t: number): V3 => { const [x, z] = sela(sela(a, b, s), sela(d, c, s), t); return [x, Y - 0.02, z] }
    for (const i of [0, 1]) for (const j of [0, 1]) q.muka(P(i / 2, j / 2), P((i + 1) / 2, j / 2), P((i + 1) / 2, (j + 1) / 2), P(i / 2, (j + 1) / 2), LANGIT.kotak as never, [0, -1, 0])
  }
  for (const [a, b, c, d] of petakTepi()) { const t = ([x, z]: Pt): V3 => [x, Y - 0.02, z]; di((a[0] + c[0]) / 2, (a[1] + c[1]) / 2).muka(t(a), t(b), t(c), t(d), LANGIT.kotak as never, [0, -1, 0]) }
  return Q.map((q) => q.geometri())
}
/** dinding polos bergambar relung di belakang petak dindingnya; u berulang tiap 4,9 m */
export function belakangLorong(): THREE.BufferGeometry {
  const q = new Rakit()
  for (const [a, b] of dindingJauh()) { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4.9)); q.muka([a[0], MATAF_Y, a[1]], [b[0], MATAF_Y, b[1]], [b[0], Y, b[1]], [a[0], Y, a[1]], [0, 0, n, 1], [-(a[0] + b[0]), 0, -(a[1] + b[1])]) }
  return q.geometri()
}

/** nat batu syadzarwan di kaki Ka'bah: garis tipis melintang tiap ±1,3 m di muka miringnya, dalam kerangka Ka'bah (profilnya sama dengan `kaaba()` di tools/blender/build_tahap1.py) */
export function natSyadzarwan(): THREE.BufferGeometry {
  const q = new Rakit(), prof = [[0.55, 0], [0.55, 0.07], [0.52, 0.1], [0.12, 0.4], [0.08, 0.42]] as const, e = 0.008, w = 0.011, uv = potongUv(G.hitam, 0, 0.02), [aswad, utara, barat, yamani] = KAABA_CORNERS
  // [awal sisi, akhir sisi, celah tanpa syadzarwan di bawah pintu (m dari awal)]; sisi Hijr hanya ambang rendah
  const sisi: [Pt, Pt, [number, number] | null][] = [[aswad, utara, [1.355, 4.355]], [yamani, aswad, null], [barat, yamani, null]]
  for (const [a, b, celah] of sisi) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Pt = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], t: Pt = [u[1], -u[0]], k = t[0] * a[0] + t[1] * a[1] > 0 ? 1 : -1, n: Pt = [t[0] * k, t[1] * k], banyak = Math.round(L / 1.3)
    for (let i = 1; i < banyak; i++) {
      const s = (L * i) / banyak; if (celah && s > celah[0] - 0.05 && s < celah[1] + 0.05) continue
      for (let m = 1; m < prof.length; m++) {
        const p = ([d, y]: readonly [number, number], o: number): V3 => [a[0] + n[0] * (d + e) + u[0] * (s + o), y + e, a[1] + n[1] * (d + e) + u[1] * (s + o)]
        q.muka(p(prof[m - 1], -w), p(prof[m - 1], w), p(prof[m], w), p(prof[m], -w), uv, [n[0], 1, n[1]])
      }
    }
  }
  return q.geometri()
}
