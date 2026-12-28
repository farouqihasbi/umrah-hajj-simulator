import { RY } from './basemenFahd'
import { fromFahd, type Pt } from './haram'

/**
 * Tempat minum di pelataran barat, di antara Gerbang Raja Fahd dan tangga luar Pintu 78 (docs/RISET-TANGGA.md F1): tembok marmer putih bermotif bintang segi delapan dari garis hitam,
 * pijakan rendah di depannya, dan sandaran berkeran di belakang bibirnya. Sebelumnya tembok ini diduga tembok lubang tangga basemen; keran di foto menunjukkan ia tempat minum.
 * Semua ukuran PERKIRAAN dari satu foto dengan tinggi orang sebagai penggaris. Letaknya juga: di foto sedikit lebih dekat ke fasad, di sini digeser ke luar supaya jalan ke Pintu 78 tetap terbuka.
 *  - n, petak: jumlah pelat dan lebarnya (satu bintang per pelat); tanpaKeran: pelat di kiri yang di foto tidak berkeran
 *  - pijak: tinggi dan dalam pijakan; h: tinggi bibir; sandaran: tinggi tepi atas sandaran; keran: jarak antarkeran
 */
export const MINUM = { n: 7, petak: 1.3, tanpaKeran: 2, tebal: 1.1, pijak: { h: 0.28, d: 0.42 }, h: 1.12, sandaran: 1.5, keran: 0.55 } as const
export const LEBAR_MINUM = MINUM.n * MINUM.petak
/** pusat tembok dalam kerangka sayap Raja Fahd (u dari sumbu gerbang, b dari garis dinding) */
export const AT_MINUM = { u: -21, b: -20.3 } as const
export const POS_MINUM: Pt = fromFahd(AT_MINUM.u, AT_MINUM.b)
/** putaran: +z lokal ke luar (barat), +x ke kanan orang yang menghadap kerannya */
export const RY_MINUM = RY
/** letak keran di sepanjang tembok (x lokal) */
export const keranMinum = (): number[] => {
  const x0 = -LEBAR_MINUM / 2 + MINUM.tanpaKeran * MINUM.petak, L = LEBAR_MINUM / 2 - x0, n = Math.floor(L / MINUM.keran)
  return Array.from({ length: n }, (_, k) => x0 + ((k + 0.5) * L) / n)
}
/** titik lokal → dunia */
export const duniaMinum = (x: number, z: number): Pt => { const c = Math.cos(RY_MINUM), s = Math.sin(RY_MINUM); return [POS_MINUM[0] + x * c + z * s, POS_MINUM[1] - x * s + z * c] }
/** tepi depan pijakan (z lokal), dan tempat pemain berdiri di depan deret keran */
export const DEPAN_MINUM = MINUM.tebal / 2 + MINUM.pijak.d
export const BERDIRI_MINUM: Pt = duniaMinum(MINUM.tanpaKeran * MINUM.petak / 2, DEPAN_MINUM + 0.9)
/** titik di dalam tapak tembok dan pijakannya, dengan kelonggaran `pad` */
export function diTempatMinum(x: number, z: number, pad = 0): boolean {
  const dx = x - POS_MINUM[0], dz = z - POS_MINUM[1], c = Math.cos(RY_MINUM), s = Math.sin(RY_MINUM), lx = dx * c - dz * s, lz = dx * s + dz * c
  return Math.abs(lx) < LEBAR_MINUM / 2 + pad && lz > -MINUM.tebal / 2 - pad && lz < DEPAN_MINUM + pad
}
