import type * as THREE from 'three'
import { GERBANG_TIGA as T, PINTU_DAUN as D } from '../../config/haramGates'
import { Rakit, potongUv } from './lorongMatafGeo'
import type { Tingkat } from './kumpul'

/**
 * Serambi keempat gerbang besar Masjidil Haram menurut gambar acuan F12 (docs/RISET-FASAD.md, "Serambi gerbang besar"): dinding marmer putih berpanel, tiga pintu hijau dengan kaca kerawang tinggi di atasnya,
 * langit-langit berukir, dan dinding belakang ke arah Mataf dengan tiga bidang hijau. Digambar sendiri dan menutup permukaan serambi modul `fs_gerbang`; UKURANNYA PERKIRAAN.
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

/** muka kulit depan dan belakang dinding berpintu tiga; tinggi bagian-bagiannya dari lantai */
export const SERAMBI = {
  depan: T.dindingZ + T.tebal / 2 + 0.24, belakang: T.dindingZ - T.tebal / 2 - 0.12, /** batas luar: punggung muka berlengkung */ luar: 2.05, sisi: 6.9,
  alas: 0.55, ambang: [T.pintuH, 5.58], belang: [5.58, 7.4], kaca: [7.75, 12.5], fris: [13.1, 13.9], atap: 14.25, tinggiBelakang: 10.6, hijau: [5.95, 9.2],
} as const
/** muka gambar datar `fs_gerbang` dari jauh ada di z = 2,75 */
const T_JAUH = 2.79
/** lengkung hampir bulat dari kaki kanan lewat puncak ke kaki kiri */
const lengkung = (r: number, kaki: number, puncak: number, n = 8): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * Math.PI; return [r * Math.cos(t), kaki + (puncak - kaki) * Math.sin(t)] })
const S = SERAMBI, AS = [-2 * T.tiang, 0, 2 * T.tiang] as const

/** bentuk serambi; `l` = tingkat rincian (0 paling rinci). Dari jauh hanya dinding depannya, karena yang lain tidak terlihat dari pelataran */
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
  const f = S.depan, b = S.belakang, dw = T.pintu, t = T.tiang, H = S.atap

  // dinding depan: pilar di antara pintu, ambang berukir, batu belang, kaca kerawang, dan fris di bawah langit-langit
  const pilar: [number, number][] = [[-S.sisi, AS[0] - dw], [AS[0] + dw, -dw], [dw, AS[2] - dw], [AS[2] + dw, S.sisi]]
  for (const [x0, x1] of pilar) { const sempit = potongUv(G.panel, x1 - x0 > 0.6 ? 0 : 0.42, x1 - x0 > 0.6 ? 1 : 0.58); muka(x0, x1, S.alas, S.ambang[0], f, sempit); balok(x0, x1, 0, S.alas, f, 0.05, G.granit, 1, G.granit) }
  pita(-S.sisi, S.sisi, ...S.ambang, f, 0.1, 1)
  for (const cx of AS) {
    balok(cx - dw, cx + dw, ...S.belang, f, 0.03, G.belang, 1); const w = 1.72
    for (const s of [-1, 1]) { const a = cx + s * dw, c = cx + s * t; muka(Math.min(a, c), Math.max(a, c), S.belang[0], S.belang[1], f, potongUv(G.marmer, 0, 0.3)); const u = cx + s * w; muka(Math.min(u, c), Math.max(u, c), S.belang[1], S.fris[0], f, potongUv(G.panel, 0.4, 0.6)) }
    muka(cx - w, cx + w, S.kaca[0] - 0.12, S.kaca[1] + 0.1, f + 0.01, G.kaca); muka(cx - w, cx + w, S.belang[1], S.kaca[0] - 0.12, f, potongUv(G.marmer, 0, 1, 0, 0.1)); muka(cx - w, cx + w, S.kaca[1] + 0.1, S.fris[0], f, potongUv(G.marmer, 0, 1, 0, 0.16))
    balok(cx - w - 0.06, cx + w + 0.06, S.kaca[0] - 0.24, S.kaca[0] - 0.08, f, 0.2, G.putih)
    for (const s of [-1, 1]) balok(cx + s * w - 0.07, cx + s * w + 0.07, S.kaca[0] - 0.08, S.kaca[1] + 0.06, f, 0.12, G.putih)
    balok(cx - w - 0.07, cx + w + 0.07, S.kaca[1] + 0.06, S.kaca[1] + 0.2, f, 0.14, G.putih)
  }
  pita(-S.sisi, S.sisi, ...S.fris, f, 0.12, 1, G.fris, 1.72); muka(-S.sisi, S.sisi, S.fris[1], H, f, potongUv(G.marmer, 0, 1, 0, 0.05))
  if (l === 2) {
    // dari jauh modul gerbangnya menjadi gambar datar di muka lengkung (`fs_gerbang` tingkat 1 dan 2); isi lengkungnya ditaruh tepat di depan gambar itu
    const z = T_JAUH, R = 1.67, L = lengkung(R, T.kaki, T.puncak), y0 = T.pintuH
    /** bidang berpuncak lengkung, dengan petak gambar [x0, x1, y0, y1] dalam meter */
    const isi = (cx: number, dari: number, zz: number, uv: Uv, [a, b, c, d]: readonly [number, number, number, number]) => {
      const p: [number, number][] = [[-R, dari], [R, dari], ...L], t = (x: number, y: number): [number, number] => [uv[0] + ((uv[2] - uv[0]) * (x - a)) / (b - a), uv[1] + ((uv[3] - uv[1]) * Math.min(1, (y - c) / (d - c)))]
      for (let i = 1; i < p.length - 1; i++) q.segitiga([p[0], p[i], p[i + 1]].map(([x, y]): V3 => [cx + x, y, zz]), [p[0], p[i], p[i + 1]].map(([x, y]) => t(x, y)), [0, 0, 1])
    }
    for (const cx of AS) { isi(cx, y0, z, G.marmer, [-R, R, y0, T.puncak]); isi(cx, S.belang[1], z + 0.03, G.kaca, [-1.72, 1.72, S.belang[1], 12.5]); muka(cx - R, cx + R, ...S.ambang, z + 0.03, potongUv(G.pita, 0, 0.7)); muka(cx - R, cx + R, ...S.belang, z + 0.03, G.belang) }
    return q.geometri()
  }

  // kusen pintu: kulit zamrud dari muka depan sampai muka belakang, dan daun pintu hijau yang terlipat terbuka ke dalam
  for (const cx of AS) {
    datar(cx - dw, cx + dw, b, f, T.pintuH - 0.02, G.zamrud, -1)
    for (const s of [-1, 1] as const) {
      const x = cx + s * (dw - D.kusen); samping(x, b, f, 0, T.pintuH, potongUv(G.zamrud, 0, 0.5), s > 0 ? -1 : 1)
      const [x0, x1] = s > 0 ? [x, x + D.tebal] : [x - D.tebal, x], z0 = b - D.panjang, dalam = s > 0 ? x0 : x1, luar = s > 0 ? x1 : x0
      samping(dalam, z0, b, D.bawah, D.h, G.pintu, s > 0 ? -1 : 1); samping(luar, z0, b, D.bawah, D.h, G.pintu, s > 0 ? 1 : -1)
      muka(x0, x1, D.bawah, D.h, z0, potongUv(G.zamrud, 0, 0.1), -1); datar(x0, x1, z0, b, D.h, potongUv(G.zamrud, 0, 0.1), 1)
    }
  }
  // dinding samping serambi, dua tingkat panel di antara pita
  for (const s of [-1, 1] as const) {
    const x = s * S.sisi, n = -s as 1 | -1, sisi = (y0: number, y1: number, uv: Uv, maju = 0) => samping(x + n * maju, f, S.luar, y0, y1, uv, n)
    sisi(0, S.alas, G.granit, 0.04); sisi(S.alas, S.ambang[0], G.lebar); sisi(...S.ambang, potongUv(G.pita, 0, 0.75), 0.06); sisi(S.ambang[1], 9.4, G.lebar); sisi(9.4, S.fris[0], G.lebar); sisi(...S.fris, G.fris, 0.06); sisi(S.fris[1], H, potongUv(G.marmer, 0, 1, 0, 0.05))
  }
  // langit-langit: tiga petak berukir di antara balok emas-putih, masing-masing turun dua undak
  for (const cx of AS) {
    const x0 = Math.max(-S.sisi, cx - t), x1 = Math.min(S.sisi, cx + t), undak = l ? [[0.3, 0]] : [[0.22, 0], [0.3, 0.14], [0.2, 0.26]]
    let [a, c, e, g] = [x0, x1, f, S.luar], y = H - 0.3
    for (const [lebar, naik] of undak) {
      const Y = H - 0.3 + naik
      if (Y > y) { samping(a, e, g, y, Y, G.emas, 1); samping(c, e, g, y, Y, G.emas, -1); muka(a, c, y, Y, e, G.emas, 1); muka(a, c, y, Y, g, G.emas, -1) }
      datar(a, c, e, e + lebar, Y, potongUv(G.pita, 0, 1), -1); datar(a, c, g - lebar, g, Y, potongUv(G.pita, 0, 1), -1)
      for (const [p, r] of [[a, a + lebar], [c - lebar, c]]) datar(p, r, e + lebar, g - lebar, Y, G.putih, -1)
      a += lebar; c -= lebar; e += lebar; g -= lebar; y = Y
    }
    const atas = l ? y : H; if (!l) { samping(a, e, g, y, atas, G.putih, 1); samping(c, e, g, y, atas, G.putih, -1); muka(a, c, y, atas, e, G.putih, 1); muka(a, c, y, atas, g, G.putih, -1) }
    datar(a, c, e, g, atas, G.plafon, -1)
  }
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
