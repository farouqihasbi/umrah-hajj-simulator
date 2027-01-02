import type * as THREE from 'three'
import { GERBANG_TIGA as T } from '../../config/haramGates'
import { Rakit, potongUv } from './lorongMatafGeo'
import type { Tingkat } from './kumpul'

/**
 * Muka belakang keempat gerbang besar Masjidil Haram, yang terlihat dari ruang salat, menurut gambar F12 (docs/RISET-FASAD.md, "Serambi gerbang besar"): marmer putih berpanel, pita berukir, dan tiga bidang hijau di atas pintunya.
 * Serambi di sisi luarnya (pintu berbingkai emas, jendela kembar, langit-langit) ada di modul `fs_gerbang` menurut foto F9 dan F10. Digambar sendiri; UKURANNYA PERKIRAAN.
 * Kerangka lokal gerbang: x sepanjang dinding, y dari lantai, +z ke luar bangunan. Tabrakan daun pintunya di config/haramGates.ts (`padatGerbang`).
 */
type V3 = [number, number, number]
type Uv = readonly [number, number, number, number]
const px = (x: number, y: number, w: number, h: number): Uv => [(x + 1.5) / 1024, 1 - (y + h - 1.5) / 1024, (x + w - 1.5) / 1024, 1 - (y + 1.5) / 1024]
/** petak gambar 1024 × 1024 (serambiGerbangTex.ts): [x, y, lebar, tinggi] piksel */
export const PETAK_SG = {
  panel: [0, 0, 256, 512], kaca: [256, 0, 384, 512], pintu: [640, 0, 128, 512], hijau: [768, 0, 256, 512], plafon: [0, 512, 384, 384], belang: [384, 512, 384, 128], marmer: [384, 640, 256, 256], lebar: [640, 640, 384, 256], pita: [0, 896, 1024, 64],
  granit: [0, 960, 200, 64], zamrud: [200, 960, 200, 64], emas: [400, 960, 200, 64], putih: [600, 960, 200, 64], cokelat: [800, 960, 224, 64], fris: [768, 512, 256, 128],
} as const
/** petak yang sama dalam koordinat gambar 0..1; dipakai juga mezanin (mezaninGeo.ts) */
export const UV_SG = Object.fromEntries(Object.entries(PETAK_SG).map(([k, [x, y, w, h]]) => [k, px(x, y, w, h)])) as unknown as Record<keyof typeof PETAK_SG, Uv>
const G = UV_SG

/** muka bidang emas di atas pintu (`depan`, tempat papan nama) dan kulit belakang dinding berpintu tiga; tinggi bagian-bagiannya dari lantai */
export const SERAMBI = { depan: T.dindingZ + T.tebal / 2 + 0.17, belakang: T.dindingZ - T.tebal / 2 - 0.12, alas: 0.55, ambang: [T.pintuH, 5.58], tinggiBelakang: 10.6, hijau: [5.95, 9.2] } as const
const S = SERAMBI, AS = [-2 * T.tiang, 0, 2 * T.tiang] as const

/** bentuk muka belakang; `l` = tingkat rincian (0 paling rinci) */
export function serambiGerbang(l: Tingkat): THREE.BufferGeometry {
  const q = new Rakit()
  /** bidang tegak menghadap luar (h = 1) atau dalam (h = −1); gambarnya tidak terbalik dari kedua arah */
  const muka = (x0: number, x1: number, y0: number, y1: number, z: number, uv: Uv, h: 1 | -1 = 1) => { const [a, b] = h > 0 ? [x0, x1] : [x1, x0]; q.muka([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], uv, [0, 0, h]) }
  /** bidang tegak lurus dinding di x tetap, menghadap s */
  const samping = (x: number, z0: number, z1: number, y0: number, y1: number, uv: Uv, s: 1 | -1) => q.muka([x, y0, s > 0 ? z1 : z0], [x, y0, s > 0 ? z0 : z1], [x, y1, s > 0 ? z0 : z1], [x, y1, s > 0 ? z1 : z0], uv, [s, 0, 0])
  const datar = (x0: number, x1: number, z0: number, z1: number, y: number, uv: Uv, s: 1 | -1) => q.muka([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], uv, [0, s, 0])
  /** balok menempel di dinding: muka depan, lalu keempat sisinya selama cukup dekat untuk terlihat */
  const balok = (x0: number, x1: number, y0: number, y1: number, z: number, t: number, uv: Uv, h: 1 | -1 = 1, tepi: Uv = G.putih) => {
    muka(x0, x1, y0, y1, z + h * t, uv, h); if (l) return
    const [a, b] = h > 0 ? [z, z + t] : [z - t, z]; samping(x0, a, b, y0, y1, tepi, -1); samping(x1, a, b, y0, y1, tepi, 1); datar(x0, x1, a, b, y1, tepi, 1); datar(x0, x1, a, b, y0, tepi, -1)
  }
  /** pita memanjang: gambarnya berulang tiap `p` meter, ditarik supaya pas */
  const pita = (x0: number, x1: number, y0: number, y1: number, z: number, t: number, h: 1 | -1, uv: Uv = G.pita, p = 4.7) => { const n = l === 2 ? 1 : Math.max(1, Math.round((x1 - x0) / p)); for (let i = 0; i < n; i++) balok(x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n, y0, y1, z, t, uv, h) }
  const b = S.belakang, dw = T.pintu, t = T.tiang

  // dinding belakang, terlihat dari ruang salat: pilar marmer, pita di atas pintu, dan tiga bidang hijau berbingkai putih
  const y1 = S.tinggiBelakang, tepi = T.pintu + 2 * t
  for (const [x0, x1] of [[-7, -tepi], [AS[0] + dw, -dw], [dw, AS[2] - dw], [tepi, 7]]) { muka(x0, x1, S.alas, S.ambang[0], b, potongUv(G.panel, 0.3, 0.7), -1); balok(x0, x1, 0, S.alas, b, 0.05, G.granit, -1, G.granit) }
  pita(-7, 7, ...S.ambang, b, 0.1, -1)
  const w = 1.95
  for (const cx of AS) {
    balok(cx - w, cx + w, ...S.hijau, b, 0.04, G.hijau, -1, G.emas)
    for (const s of [-1, 1]) balok(cx + s * (w + 0.06) - 0.06, cx + s * (w + 0.06) + 0.06, S.hijau[0] - 0.12, S.hijau[1] + 0.12, b, 0.1, G.putih, -1)
    balok(cx - w, cx + w, S.hijau[1], S.hijau[1] + 0.12, b, 0.1, G.putih, -1); balok(cx - w, cx + w, S.hijau[0] - 0.12, S.hijau[0], b, 0.1, G.putih, -1)
  }
  for (const [x0, x1] of [[-7, AS[0] - w - 0.12], [AS[0] + w + 0.12, -w - 0.12], [w + 0.12, AS[2] - w - 0.12], [AS[2] + w + 0.12, 7]]) muka(x0, x1, S.ambang[1], S.hijau[1] + 0.12, b, potongUv(G.panel, 0.4, 0.6), -1)
  for (const cx of AS) muka(cx - w - 0.12, cx + w + 0.12, S.ambang[1], S.hijau[0] - 0.12, b, potongUv(G.marmer, 0, 1, 0, 0.07), -1)
  muka(-7, 7, S.hijau[1] + 0.12, 9.5, b, potongUv(G.marmer, 0, 1, 0, 0.05), -1); pita(-7, 7, 9.5, y1, b, 0.1, -1, G.fris, 2)
  // punggung kedua menara pengapit, sampai plafon lantai dasar; kulitnya ikut membelok ke dinding berpintu
  for (const s of [-1, 1] as const) {
    const [x0, x1] = s > 0 ? [6.94, 12] : [-12, -6.94], z = -3.1, n = 2
    for (let i = 0; i < n; i++) { const p = x0 + ((x1 - x0) * i) / n, r = p + (x1 - x0) / n; muka(p, r, S.alas, S.ambang[0], z, G.panel, -1); muka(p, r, S.ambang[1], 9.5, z, G.panel, -1) }
    balok(x0, x1, 0, S.alas, z, 0.05, G.granit, -1, G.granit); pita(x0, x1, ...S.ambang, z, 0.1, -1); pita(x0, x1, 9.5, y1, z, 0.1, -1, G.fris, 2)
    samping(s * 6.96, z, b, 0, y1, potongUv(G.marmer, 0, 0.2), -s as 1 | -1)
  }
  return q.geometri()
}
