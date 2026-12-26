import { BASEMEN, FAHD, MATAF_Y, fromFahd, mezWall, tanggaBasemen, toFahd } from './fahd'
import { FAHD_HALL, distPoly, distSeg, hallColumns, inPoly, type Pt } from './haram'
import { TURUN_BASEMEN, holeStart, rect, runOf } from './haramStairs'

/**
 * Basemen Perluasan Raja Fahd (−1), dengan Pintu 75, 76, 77 di utara gerbang dan 81, 82, 83 di selatannya (docs/RISET-INTERIOR-HARAM.md, temuan 3).
 *  - Luas 18.000 m² dan tinggi 4,30 m: Saudipedia. Lantainya jadi tepat setinggi lantai Mataf (−4,9 m).
 *  - Pintu dan dua tangga luarnya: OpenStreetMap (config/fahd.ts `BASEMEN`).
 *  - BENTUKNYA PERKIRAAN: garis luar sayap di atasnya, dipotong di sisi dalam (`batas`) sampai luasnya 18.000 m². Tiangnya diteruskan dari lantai dasar.
 *  - TIDAK disambungkan ke lorong Mataf: belum ada sumber yang menyebut sambungannya. Di antara keduanya tetap ada dinding dan ±30 m tanah.
 *  - Isinya (lingkaran tahfiz, air minum) dari sumber; LETAKNYA PERKIRAAN.
 */
export const LUAS_BASEMEN = 18000
/** batas dalam ruang: jarak dari garis Gerbang Raja Fahd ke arah Ka'bah */
const batas = 106.4
/** garis luar ruang basemen */
export const BASEMEN_POLY: Pt[] = (() => {
  const out: Pt[] = [], P = FAHD_HALL.map(([x, z]) => toFahd(x, z))
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length], masuk = p[1] <= batas
    if (masuk) out.push(p)
    if (masuk !== q[1] <= batas) { const t = (batas - p[1]) / (q[1] - p[1]); out.push([p[0] + (q[0] - p[0]) * t, batas]) }
  })
  return out.map(([a, b]) => fromFahd(a, b))
})()

/** enam pintu, dari utara ke selatan: titik di garis dinding dan putaran yang mengarahkan +z ke luar */
export interface PintuBasemen { no: string; s: 1 | -1; at: Pt; ry: number }
export const RY = (() => { const [ax, az] = fromFahd(0, 0), [bx, bz] = fromFahd(0, -1); return Math.atan2(bx - ax, bz - az) })()
const dinding = (a: number) => mezWall(a < 0 ? -1 : 1, Math.abs(a))
export const PINTU_BAWAH: PintuBasemen[] = ([-1, 1] as const).flatMap((s) => [-1, 0, 1].map((k, i): PintuBasemen => { const a = s * BASEMEN.u + k * BASEMEN.jarak; return { no: `${(s < 0 ? 75 : 81) + i}`, s, at: fromFahd(a, dinding(a)), ry: RY } }))
/** titik tengah tiap deret tiga pintu */
export const DERET_PINTU = ([-1, 1] as const).map((s) => ({ s, at: fromFahd(s * BASEMEN.u, dinding(s * BASEMEN.u)), ry: RY }))
/** setengah lebar satu deret (modul `bf_pintu`) dan setengah lebar pilar di antara pintunya */
export const DERET_HALF = 3.5, PILAR_HALF = BASEMEN.jarak / 2 - BASEMEN.half

/** dinding ruang: sekelilingnya, terbuka selebar deret pintu di kedua sisi gerbang */
export function dindingBasemen(): [Pt, Pt][] {
  return BASEMEN_POLY.flatMap((p, i): [Pt, Pt][] => {
    const q = BASEMEN_POLY[(i + 1) % BASEMEN_POLY.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), at = (s: number): Pt => [p[0] + ((q[0] - p[0]) * s) / L, p[1] + ((q[1] - p[1]) * s) / L]
    const d = DERET_PINTU.find((k) => distSeg(k.at[0], k.at[1], p, q) < 0.1)
    if (!d) return [[p, q]]
    const s = ((d.at[0] - p[0]) * (q[0] - p[0]) + (d.at[1] - p[1]) * (q[1] - p[1])) / L
    return [[p, at(s - DERET_HALF)], [at(s + DERET_HALF), q]]
  })
}
/** pilar di antara dan di kedua tepi pintu, sebagai ruas pendek di garis dinding */
export const pilarPintu = (): [Pt, Pt][] => DERET_PINTU.flatMap(({ s }) => ([[-DERET_HALF, -BASEMEN.jarak - BASEMEN.half], [-BASEMEN.jarak / 2 - PILAR_HALF, -BASEMEN.jarak / 2 + PILAR_HALF], [BASEMEN.jarak / 2 - PILAR_HALF, BASEMEN.jarak / 2 + PILAR_HALF], [BASEMEN.jarak + BASEMEN.half, DERET_HALF]] as const)
  .map(([u, v]): [Pt, Pt] => [fromFahd(s * BASEMEN.u + u, dinding(s * BASEMEN.u + u)), fromFahd(s * BASEMEN.u + v, dinding(s * BASEMEN.u + v))]))

/** ruang tangga di luar dinding: dari garis pintu sampai puncak tangga, `t1` = bagian tangga yang ikut (1 = seluruhnya) */
const lebar = BASEMEN.width / 2 + 0.15
function ruangTangga(s: 1 | -1, t1: number): Pt[] {
  const i = TURUN_BASEMEN.find((q) => q.id === tanggaBasemen(s).id)!, r = rect(i, 0, t1, 0.15), w = (u: number) => fromFahd(s * BASEMEN.u + u, dinding(s * BASEMEN.u + u))
  // sudut `rect`: kaki kiri, atas kiri, atas kanan, kaki kanan; kakinya diganti garis dinding
  const dekat = (p: Pt) => { const [a] = toFahd(...p); return w(a > s * BASEMEN.u ? lebar : -lebar) }
  return [dekat(r[0]), r[1], r[2], dekat(r[3])]
}
/** plafon ruang tangga: sampai lubang di pelataran mulai */
export const plafonTangga = () => TURUN_BASEMEN.map((i, k) => ruangTangga(k ? -1 : 1, holeStart(i)))
/** lantai di kaki tangga, sampai anak tangga pertama */
export const lantaiTangga = () => ([1, -1] as const).map((s) => ruangTangga(s, 0.03))
/** dinding kedua sisi ruang tangga, dan dinding di bawah puncaknya */
export const sisiTangga = (): [Pt, Pt][] => ([1, -1] as const).flatMap((s): [Pt, Pt][] => { const [a, b, c, d] = ruangTangga(s, 1); return [[a, b], [d, c], [b, c]] })

/** ruang tangga dilebihkan 0,2 m ke dalam garis dinding, supaya tidak ada celah di ambang pintu */
const luarTangga = ([1, -1] as const).map((s) => { const [a, b, c, d] = ruangTangga(s, 1), geser = ([x, z]: Pt): Pt => { const [p, q] = toFahd(x, z); return fromFahd(p, q + 0.2) }; return [geser(a), b, c, geser(d)] })
export const inRuangBasemen = (x: number, z: number) => inPoly(x, z, BASEMEN_POLY)
/** di ruang basemen atau di ruang tangganya */
export const inBasemenFahd = (x: number, z: number) => inRuangBasemen(x, z) || luarTangga.some((p) => inPoly(x, z, p))
/** pemain di dalam ruang basemen: bangunan di atasnya tidak perlu digambar */
export const diBasemen = (x: number, y: number, z: number) => y < MATAF_Y + 1.5 && inRuangBasemen(x, z)
/** isi basemen digambar bila pemain di dalamnya, di tangganya, atau cukup dekat untuk melihat ke bawah lewat lubang tangga */
export const basemenTampak = (x: number, y: number, z: number) => (y < -0.5 && inBasemenFahd(x, z)) || (y < 3 && DERET_PINTU.some(({ s }) => { const [a, b] = toFahd(x, z); return Math.abs(a - s * BASEMEN.u) < 14 && b > -22 && b < 6 }))

let COLS: Pt[] | null = null
/** tiang: menerus dari tiang lantai dasar sayap di atasnya */
export const tiangBasemen = (): Pt[] => (COLS ??= hallColumns().filter(([x, z]) => inRuangBasemen(x, z) && distPoly(x, z, BASEMEN_POLY) > 1.2))

/** petak kisi 5 m yang keempat sudutnya bertiang: tengahnya di a = kelipatan 5, b = row0 + (k + ½)·5 */
const petak = (a: number, k: number): Pt => fromFahd(a, FAHD.row0 - (k + 0.5) * FAHD.step)
/** lingkaran tahfiz (R1), masing-masing di tengah satu petak; `r` jari-jari karpet, `rehal` jarak rehal dari tengah. Letak dan jumlahnya perkiraan */
export const HALAQAH = { r: 2, rehal: 1.15, n: 8 } as const
export const halaqah = (): Pt[] => ([-1, 1] as const).flatMap((s) => ([[35, 8], [45, 8], [50, 9], [30, 7], [45, 6], [35, 6]] as const).map(([u, k]) => petak(s * u, k)))
/** air minum (O1): satu kereta wadah Zamzam di sebelah kanan pintu selatan, membelakangi dinding */
export const AIR_BASEMEN = { at: fromFahd(50, 11), stand: fromFahd(50, 13.4), ry: RY + Math.PI } as const

/** alasan titik di lantai basemen tidak boleh ditempati, atau null; dipanggil `blockedAt` untuk titik di dalam `inBasemenFahd` */
const DINDING = dindingBasemen(), PILAR = pilarPintu(), SISI = sisiTangga()
export function basemenBlocked(x: number, z: number, wall: number, col: number): string | null {
  if (DINDING.some(([a, b]) => distSeg(x, z, a, b) < wall)) return 'dinding basemen'
  if (PILAR.some(([a, b]) => distSeg(x, z, a, b) < wall)) return 'pilar pintu basemen'
  if (SISI.some(([a, b]) => distSeg(x, z, a, b) < wall)) return 'dinding tangga basemen'
  if (TURUN_BASEMEN.some((i) => inPoly(x, z, rect(i, 0.08, 1, 0.3)))) return 'tangga basemen'
  if (tiangBasemen().some(([a, b]) => Math.hypot(a - x, b - z) < col)) return 'tiang'
  if (Math.hypot(AIR_BASEMEN.at[0] - x, AIR_BASEMEN.at[1] - z) < 1.3) return 'kereta wadah Zamzam'
  return null
}
/** simpul jalan satu sisi: di pelataran, puncak dan kaki tangga, lalu ruang di balik pintu */
export function jalanBasemen(s: 1 | -1) {
  const i = TURUN_BASEMEN.find((q) => q.id === tanggaBasemen(s).id)!, run = runOf(i), ux = (i.top[0] - i.bottom[0]) / run, uz = (i.top[1] - i.bottom[1]) / run
  return { depan: [i.top[0] + ux * 3, i.top[1] + uz * 3] as Pt, puncak: i.top, kaki: i.bottom, lorong: petak(s * BASEMEN.u, 12), halaqah: petak(s * BASEMEN.u, 8), tengah: petak(s * BASEMEN.u, 2) }
}
