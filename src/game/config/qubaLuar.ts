import type { Pt } from './madinah'
import { QUBA_BAY, QUBA_BIG, QUBA_LINES, qrow, qx, qz } from './quba'

/**
 * Bagian luar Masjid Quba menurut gambar kiriman pemilik proyek (31 gambar, 2026-12-31; dilihat saja, tidak disimpan): dinding batu kelabu dan putih, gerbang lengkung tiga,
 * menara bersegi delapan di atas sudut bangunan, dan 56 kubah kecil. Letaknya mengikuti kisi tiang di config/quba.ts; ukurannya diskala dari gambar, jadi PERKIRAAN.
 * `d` = jarak (m) dari muka selatan ke utara, `x` = jarak dari sumbu tengah.
 */
export const LUAR = {
  /** muka luar dinding: barat dan timur ±x, utara, selatan, dan seberapa jauh dua sudut selatan maju */
  x: 26.85, utara: 92.8, selatan: 0, sudut: 0.8,
  /** tinggi batu kelabu, tinggi dinding (kaki mahkota), dan tinggi atap ruang kubah besar */
  batu: 6.3, h: 10.95, balai: 13.1,
  /** ruang kubah besar yang lebih tinggi: setengah lebar, sisi selatan dan utara, dan potongan sudutnya */
  hall: { x: 20.7, d0: 1, d1: 34.4, potong: 3.2 },
  /** `tampil` = bingkai batu yang menonjol dari dinding; relung bermuqarnas di atasnya: modul qb_gerbang */
  gerbang: { half: 2.4, bingkai: 0.5, tampil: 0.3, dalam: 0.53, pintu: 1.4, pintuH: 3.9, ambang: 4.7 },
  /** gapura utara: setengah lebar, maju dari dinding, tinggi, setengah lebar relung */
  gapura: { half: 3.5, maju: 1.05, h: 12.7, relung: 2.3 },
  /** penopang mihrab di dinding selatan */
  mihrab: { half: 2.5, maju: 1.8 },
  mahkota: { jarak: 0.74, h: 1.4, tebal: 0.18 },
  /** `balkon`: alas konsol muqarnas, tingginya, dan apotema pagarnya */
  menara: { alas: 5.5, puncak: 47.6, balkon: [{ y: 26.7, h: 1.5, a: 2.62 }, { y: 33.8, h: 1.2, a: 2.1 }] },
  kubahKecil: { r: 2.5, puncak: 14.6 },
} as const

const kisi = (k: number) => k * QUBA_BAY, tengah = (k: number) => qrow(k + 0.5)
/** gerbang lengkung tiga di sisi barat dan timur: yang utara dibuka (jalan masuk pemain), yang selatan tertutup */
export const GERBANG_SISI = [{ d: tengah(5), buka: true }, { d: tengah(0), buka: false }] as const
/** gerbang lengkung tiga di dua ujung dinding utara, keduanya tertutup */
export const GERBANG_UTARA = [-kisi(4), kisi(4)] as const
/** pintu kayu polos: empat di antara dua gerbang dan satu di sisi ruang kubah besar; dua di dinding kiblat */
export const PINTU_SISI = [tengah(1), tengah(2), tengah(3), tengah(4), 18.2] as const
export const PINTU_KIBLAT = [-10.6, 10.6] as const
export const JENDELA_SISI = [8.05, 13.98, 22.42, 28.36, tengah(1), tengah(2), tengah(3), tengah(4), tengah(6), tengah(7), tengah(8)] as const
export const JENDELA_UTARA = [-3, -2, -1, 1, 2, 3].map(kisi)

const dua = (x: number) => [-x, x]
/** 56 petak berkubah kecil [x, d, panjang petak pada arah d]; petak di depan gerbang dan di bawah menara utara beratap datar */
export const KUBAH_KECIL: [number, number, number][] = [
  ...[8.045, 13.975, 22.425, 28.355].flatMap((d) => dua(QUBA_LINES[3] + QUBA_BAY / 2).map((x): [number, number, number] => [x, d, 5.93])),
  ...[1, 2, 3, 4].flatMap((k) => [3, 4].flatMap((i) => dua(kisi(i)).map((x): [number, number, number] => [x, tengah(k), QUBA_BAY]))),
  ...[6, 7, 8, 9].flatMap((k) => [0, ...[1, 2, 3, ...(k < 8 ? [4] : [])].flatMap((i) => dua(kisi(i)))].map((x): [number, number, number] => [x, tengah(k), QUBA_BAY])),
]
export type JenisKubah = 'utama' | 'samping' | 'belakang'
/** enam kubah besar: utama di depan mihrab, dua di kiri kanannya bertambur jendela, tiga di belakang tanpa tambur */
export const KUBAH_BESAR = QUBA_BIG.d.flatMap((d, i) => QUBA_BIG.x.map((x) => ({ x, d, jenis: (i ? 'belakang' : x ? 'samping' : 'utama') as JenisKubah })))
/** titik tengah empat menara, rata dengan sudut dinding */
export const MENARA: Pt[] = dua(LUAR.x - LUAR.menara.alas / 2).flatMap((x) => [LUAR.utara - LUAR.menara.alas / 2, LUAR.selatan - LUAR.sudut + LUAR.menara.alas / 2].map((d): Pt => [qx(x), qz(d)]))
/** kotak tabrakan bagian luar yang menonjol dari dinding (x, z, setengah lebar, setengah dalam) */
export function kotakLuar(): [number, number, number, number][] {
  const G = LUAR.gapura, M = LUAR.mihrab, P = LUAR.gerbang, lebar = LUAR.menara.alas / 2, t = P.tampil / 2, pilar = dua(P.half + P.bingkai / 2)
  return [
    ...dua((G.half + G.relung) / 2).map((x): [number, number, number, number] => [qx(x), qz(LUAR.utara + G.maju / 2), (G.half - G.relung) / 2, G.maju / 2]),
    [qx(0), qz(LUAR.selatan - M.maju / 2), M.half, M.maju / 2],
    // pilar batu di kiri kanan tiap gerbang lengkung tiga
    ...GERBANG_SISI.flatMap((g) => dua(LUAR.x + t).flatMap((x) => pilar.map((d): [number, number, number, number] => [qx(x), qz(g.d + d), t, P.bingkai / 2]))),
    ...GERBANG_UTARA.flatMap((x) => pilar.map((u): [number, number, number, number] => [qx(x + u), qz(LUAR.utara + t), P.bingkai / 2, t])),
    ...dua(LUAR.x - lebar).map((x): [number, number, number, number] => [qx(x), qz(LUAR.selatan - LUAR.sudut / 2), lebar, LUAR.sudut / 2]),
  ]
}
