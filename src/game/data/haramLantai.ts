import { FAHD, MAIN_OUTER, MATAF_POLY, RING, RING_SIDES, hallCells, inPoly, ringDepth, type Pt } from '../config/haram'
import { DECOR, hallLamps } from './haramDecor'
import { aisleLamps, hallCoffers } from './haramInterior'

/**
 * Lantai ruang salat lantai dasar: pola ubin satu petak tiang yang lurus dengan deret tiangnya, dan peta kecil (dilihat dari atas) berisi
 * letak lampu plafon dan tiang, dipakai render/haram/lantaiKilap.ts untuk pantulan lantai marmer. Data murni tanpa React.
 */
/** satuan UV satu petak (tekstur lantai dan plafon diulang tiap 9 satuan, lihat render/haram/geo.ts) */
export const BAY_UV = DECOR.grid

/** potongan segitiga yang dikuasai sisi cincin `k`: batas antarsisi adalah garis bagi sudut, sama dengan batas deret tiangnya (config/haram.ts, ringSide) */
export function clipToSide(k: number, tri: Pt[]): Pt[] {
  let poly = tri
  for (const m of RING_SIDES) {
    if (m.k === k || !poly.length) continue
    const f = ([x, z]: Pt) => ringDepth(k, x, z) - ringDepth(m.k, x, z), out: Pt[] = []
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length], a = f(p), b = f(q)
      if (a >= 0) out.push(p)
      if (a >= 0 !== b >= 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]) }
    })
    poly = out
  }
  return poly
}
/** UV lantai bangunan lama di sisi cincin `k`: tiang tepat di sudut gambar */
export function sideUv(k: number, [x, z]: Pt): Pt {
  const s = RING_SIDES[k]
  return [(((x - s.a[0]) * s.u[0] + (z - s.a[1]) * s.u[1]) / s.step) * BAY_UV, (ringDepth(k, x, z) / RING.row) * BAY_UV]
}

/** bidang persegi yang dicakup peta pantulan: seluruh bangunan utama dengan sedikit kelonggaran */
export const FLOOR_MAP = (() => {
  const xs = MAIN_OUTER.map((p) => p[0]), zs = MAIN_OUTER.map((p) => p[1]), x = Math.min(...xs) - 4, z = Math.min(...zs) - 4
  return { x, z, size: Math.max(Math.max(...xs) - x, Math.max(...zs) - z) + 4 }
})()
/** jari-jari tiang di peta */
export const FLOOR_COL = 0.6
/**
 * Peta pantulan n × n: kanal R = terang plafon di atas titik itu (lajur lampu petak berceruk paling terang), kanal G = ada tiang.
 * Lampu gantung digambar sebagai bulatan terang. Pelataran Mataf terbuka ke langit.
 */
export function floorMap(n: number): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(n * n * 2), { x: x0, z: z0, size } = FLOOR_MAP, k = n / size
  const each = (cx: number, cz: number, r: number, f: (dx: number, dz: number, at: number) => void) => {
    const i0 = Math.max(0, Math.floor((cx - r - x0) * k)), i1 = Math.min(n - 1, Math.ceil((cx + r - x0) * k)), j0 = Math.max(0, Math.floor((cz - r - z0) * k)), j1 = Math.min(n - 1, Math.ceil((cz + r - z0) * k))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f((i + 0.5) / k + x0 - cx, (j + 0.5) / k + z0 - cz, (j * n + i) * 2)
  }
  // plafon datar (lorong, petak sudut) redup; langit di atas Mataf terang. Cukup dihitung tiap 8 titik
  for (let j = 0; j < n; j += 8) for (let i = 0; i < n; i += 8) {
    const x = (i + 4) / k + x0, z = (j + 4) / k + z0, v = inPoly(x, z, MATAF_POLY) ? 200 : inPoly(x, z, MAIN_OUTER) ? 62 : 0
    if (v) for (let b = j; b < Math.min(n, j + 8); b++) for (let a = i; a < Math.min(n, i + 8); a++) out[(b * n + a) * 2] = v
  }
  for (const c of hallCoffers()) {
    const w = (c.g ? FAHD.step : DECOR.grid * c.s![0]) / 2, d = (c.g ? FAHD.step : DECOR.grid * c.s![2]) / 2, co = Math.cos(c.ry!), si = Math.sin(c.ry!)
    each(c.p[0], c.p[2], Math.hypot(w, d), (dx, dz, at) => {
      const u = Math.abs(dx * co - dz * si) / w, v = Math.abs(dx * si + dz * co) / d, m = Math.max(u, v)
      if (m > 1) return
      // balok, pelipit, bidang miring, lajur lampu, bidang tengah yang meredup ke tengah
      out[at] = m > 0.8 ? 24 : m > 0.73 ? 60 : m > 0.63 ? 130 : m > 0.55 ? 255 : 80 + 90 * (m / 0.55) ** 2
    })
  }
  for (const [x, z] of [...hallLamps(), ...aisleLamps().map(({ p }): Pt => [p[0], p[2]])]) each(x, z, 1.5, (dx, dz, at) => { const r = Math.hypot(dx, dz); if (r < 1.5 && (r > 1 || r < 0.4)) out[at] = 255 })
  for (const { p: [x, z], g } of hallCells()) { const r = g ? 0.5 : FLOOR_COL; each(x, z, r + 1 / k, (dx, dz, at) => { out[at + 1] = Math.max(out[at + 1], Math.round(255 * Math.min(1, Math.max(0, (r - Math.hypot(dx, dz)) * k + 0.5)))) }) }
  return out
}
/** nilai peta di sebuah titik dunia (untuk uji) */
export function sampleFloorMap(m: Uint8Array, n: number, x: number, z: number): [number, number] {
  const i = Math.floor(((x - FLOOR_MAP.x) / FLOOR_MAP.size) * n), j = Math.floor(((z - FLOOR_MAP.z) / FLOOR_MAP.size) * n), at = (j * n + i) * 2
  return [m[at], m[at + 1]]
}
