import { MAIN_OUTER, MATAF_POLY, hallCells, inPoly, type Pt } from '../config/haram'
import { petakLangit, pilarLorong, pilarDalam } from '../config/lorongMataf'
import { DECOR, hallLamps } from './haramDecor'
import { SPAN, aisleLamps, hallCoffers } from './haramInterior'

/**
 * Peta kecil lantai dasar Masjidil Haram yang dilihat dari atas: letak plafon berlampu, lampu gantung, dan tiang. Dipakai
 * render/haram/lantaiKilap.ts untuk pantulan lantai marmer tanpa menggambar adegan dua kali. Data murni tanpa React.
 */
/** bidang persegi yang dicakup peta: seluruh bangunan utama dengan sedikit kelonggaran */
export const PETA_LANTAI = (() => {
  const xs = MAIN_OUTER.map((p) => p[0]), zs = MAIN_OUTER.map((p) => p[1]), x = Math.min(...xs) - 4, z = Math.min(...zs) - 4
  return { x, z, size: Math.max(Math.max(...xs) - x, Math.max(...zs) - z) + 4 }
})()
/** jari-jari tiang di peta: bangunan lama, sayap Raja Fahd (sedikit lebih lebar daripada batangnya karena alasnya ikut terpantul) */
export const TIANG_PETA = [0.45, 0.55] as const
/** terang plafon di peta (0 sampai 255) */
export const TERANG = { langit: 90, datar: 62, balok: 24, pelipit: 60, celah: 255, ukir: 90, bintang: 130 } as const
/** letak celah lampu di petak plafon bangunan lama, sebagai bagian dari setengah lebar petak (bukaan 3,59 dari bentang 5,03; docs/UKURAN.md) */
export const CELAH = { luar: 0.7, dalam: 0.6 } as const

/**
 * Peta pantulan n × n, dua angka per titik: terang plafon di atas titik itu, dan ada tidaknya tiang. Plafon bangunan lama bercelah lampu, plafon sayap
 * Raja Fahd berukir tanpa celah, sama dengan modul `ih_plafon` dan `ih_plafon5`. Lampu gantung digambar sebagai bulatan terang.
 */
export function petaPantulan(n: number): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(n * n * 2), { x: x0, z: z0, size } = PETA_LANTAI, k = n / size
  const tiap = (cx: number, cz: number, r: number, f: (dx: number, dz: number, at: number) => void) => {
    const i0 = Math.max(0, Math.floor((cx - r - x0) * k)), i1 = Math.min(n - 1, Math.ceil((cx + r - x0) * k)), j0 = Math.max(0, Math.floor((cz - r - z0) * k)), j1 = Math.min(n - 1, Math.ceil((cz + r - z0) * k))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f((i + 0.5) / k + x0 - cx, (j + 0.5) / k + z0 - cz, (j * n + i) * 2)
  }
  // plafon datar di lorong dan petak sudut; cukup dihitung tiap 8 titik
  for (let j = 0; j < n; j += 8) for (let i = 0; i < n; i += 8) {
    const x = (i + 4) / k + x0, z = (j + 4) / k + z0, v = inPoly(x, z, MATAF_POLY) ? TERANG.langit : inPoly(x, z, MAIN_OUTER) ? TERANG.datar : 0
    if (v) for (let b = j; b < Math.min(n, j + 8); b++) for (let a = i; a < Math.min(n, i + 8); a++) out[(b * n + a) * 2] = v
  }
  for (const c of hallCoffers()) {
    const w = (c.g ? SPAN[1] : DECOR.grid * c.s![0]) / 2, d = (c.g ? SPAN[1] : DECOR.grid * c.s![2]) / 2, co = Math.cos(c.ry!), si = Math.sin(c.ry!)
    tiap(c.p[0], c.p[2], Math.hypot(w, d), (dx, dz, at) => {
      const m = Math.max(Math.abs(dx * co - dz * si) / w, Math.abs(dx * si + dz * co) / d)
      if (m <= 1) out[at] = m > CELAH.luar + 0.03 ? TERANG.balok : c.g ? TERANG.ukir : m > CELAH.luar ? TERANG.pelipit : m > CELAH.dalam ? TERANG.celah : TERANG.ukir
    })
  }
  // lorong di bawah teras: bidang bintangnya terang, bingkainya lebih teduh; pilar lebarnya ikut terpantul
  for (const p of petakLangit()) tiap(p.x, p.z, Math.hypot(p.hw, p.hd), (dx, dz, at) => {
    const u = p.hw - Math.abs(dx * Math.cos(p.ry) - dz * Math.sin(p.ry)), v = p.hd - Math.abs(dx * Math.sin(p.ry) + dz * Math.cos(p.ry)), m = Math.min(u, v)
    if (m >= 0) out[at] = m > 1 ? TERANG.bintang : TERANG.balok
  })
  for (const p of [...pilarLorong(), ...pilarDalam()]) tiap(p.x, p.z, Math.hypot(p.hw, p.hd), (dx, dz, at) => { if (Math.abs(dx * Math.cos(p.ry) - dz * Math.sin(p.ry)) < p.hw && Math.abs(dx * Math.sin(p.ry) + dz * Math.cos(p.ry)) < p.hd) out[at + 1] = 255 })
  for (const [x, z] of [...hallLamps(), ...aisleLamps().map(({ p }): Pt => [p[0], p[2]])]) tiap(x, z, 0.6, (dx, dz, at) => { if (Math.hypot(dx, dz) < 0.6) out[at] = TERANG.celah })
  for (const { p: [x, z], g } of hallCells()) { const r = TIANG_PETA[g]; tiap(x, z, r + 1 / k, (dx, dz, at) => { out[at + 1] = Math.max(out[at + 1], Math.round(255 * Math.min(1, Math.max(0, (r - Math.hypot(dx, dz)) * k + 0.5)))) }) }
  return out
}
/** isi peta di sebuah titik dunia: [terang plafon, tiang] */
export function bacaPeta(m: Uint8Array, n: number, x: number, z: number): [number, number] {
  const i = Math.floor(((x - PETA_LANTAI.x) / PETA_LANTAI.size) * n), j = Math.floor(((z - PETA_LANTAI.z) / PETA_LANTAI.size) * n), at = (j * n + i) * 2
  return [m[at], m[at + 1]]
}
