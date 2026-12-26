import { fromFahd } from './fahd'
import { MAIN_OUTER, distSeg, inPoly, type Pt } from './haram'
import { ESC, ESC_BLOCKS, escA } from './haramEscalators'

/**
 * Pintu bernomor Perluasan Raja Fahd selain Gerbang 79 (config/haram.ts) serta Pintu 78 dan 80 di mezanin (config/fahd.ts).
 *  - Nomor dan letak: OpenStreetMap (docs/peta/gerbang-osm.json, © kontributor OpenStreetMap, ODbL), diproyeksikan ke dinding permainan (selisih paling besar 1 m,
 *    kecuali Pintu 64 yang digeser 2 m dari sudut bangunan).
 *  - Pintu landai: daftar otoritas masjid (docs/RISET-INTERIOR-HARAM.md, [R2]). Lantai sayap di permainan setinggi pelataran, jadi SEMUA pintunya tanpa anak tangga;
 *    pintu landai hanya dibedakan papannya.
 *  - Bentuk dari foto haram-26 (luar) dan haram-23 (dalam): bukaan tinggi berpelat emas, kisi emas di bawah lengkung, kanopi genting hijau. UKURANNYA PERKIRAAN.
 *  - Pintu 65, 66, 91, 92 menurut peta berada di kedua ujung dua bangunan eskalator; lorong di dalamnya dari 65 dan 92 ke kaki eskalator PERKIRAAN.
 * Pintu 75 sampai 77 dan 81 sampai 83 ada di lantai −1 (basemen sayap) dan belum dibangun.
 */
export const PINTU = { /** setengah lebar dan tinggi bukaan */ half: 1.4, h: 4.2, /** jarak terkecil sumbu pintu dari sudut dinding */ sudut: 2.4, /** lebar satu kanopi */ kanopi: 5 } as const
export const PINTU_BASEMEN = ['75', '76', '77', '81', '82', '83'] as const

export interface PintuSayap {
  no: string
  /** titik tengah di garis dinding */ at: Pt
  /** putaran yang mengarahkan +z lokal ke luar bangunan */ ry: number
  landai: boolean
  /** di dinding sayap, atau di muka depan dan belakang bangunan eskalator */ jenis: 'dinding' | 'depan' | 'belakang'
}
const PETA: [string, number, number, boolean?][] = [
  ['64', -172.8, -7.1], ['67', -191.3, 4.9], ['68', -209, 16.5, true], ['69', -223.6, 26], ['70', -233.5, 41.9], ['71', -234.6, 47.3], ['72', -238.6, 65.8], ['73', -239.9, 72], ['74', -237.2, 89.4, true],
  ['84', -181.6, 174.9, true], ['85', -165.9, 184.3], ['86', -161.1, 185.3], ['87', -141.3, 189.5], ['88', -136.2, 190.5], ['89', -117.7, 187.6, true], ['90', -100.8, 176.5, true], ['93', -83.8, 165.2, true], ['94', -66.8, 154.6, true],
]
/** pintu di dinding: titik peta diproyeksikan ke sisi garis luar yang terdekat, sedikitnya `PINTU.sudut` dari kedua sudutnya */
function diDinding([no, x, z, landai = false]: (typeof PETA)[number]): PintuSayap {
  const sisi = MAIN_OUTER.map((a, i): [Pt, Pt] => [a, MAIN_OUTER[(i + 1) % MAIN_OUTER.length]])
  const [a, b] = sisi.reduce((p, q) => (distSeg(x, z, ...q) < distSeg(x, z, ...p) ? q : p)), L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L
  const s = Math.min(L - PINTU.sudut, Math.max(PINTU.sudut, (x - a[0]) * ux + (z - a[1]) * uz)), at: Pt = [a[0] + ux * s, a[1] + uz * s], ry = -Math.atan2(uz, ux)
  return { no, at, ry: inPoly(at[0] + Math.sin(ry) * 2, at[1] + Math.cos(ry) * 2, MAIN_OUTER) ? ry + Math.PI : ry, landai, jenis: 'dinding' }
}
export const PINTU_DINDING: PintuSayap[] = PETA.map(diDinding)

/** lorong lantai dasar bangunan eskalator di bawah galerinya: dari pintu belakang (65, 92) ke kaki eskalator. `c`: sumbunya dari muka dalam, tepat di tengah petak fasad pertama */
export const LORONG_BLOK = { h: 4.6, bukaan: 3.2, tepi: 0.3 } as const
export const lorongBlok = (k: (typeof ESC_BLOCKS)[number]) => ({ c: k.width / 6, half: PINTU.half * (k.width / 3 / 4.5) })
const NO_BLOK = { selatan: ['91', '92'], utara: ['66', '65'] } as const
export const PINTU_BLOK: PintuSayap[] = ESC_BLOCKS.flatMap((k): PintuSayap[] => {
  const [ax, az] = fromFahd(0, 0), [bx, bz] = fromFahd(0, 1), ry = Math.atan2(bx - ax, bz - az), [depan, belakang] = NO_BLOK[k.id]
  return [{ no: depan, at: fromFahd(escA(k, (ESC.gallery + 0.15 + k.width - 0.5) / 2), k.b0), ry: ry + Math.PI, landai: false, jenis: 'depan' }, { no: belakang, at: fromFahd(escA(k, lorongBlok(k).c), k.b1), ry, landai: false, jenis: 'belakang' }]
})
export const PINTU_SAYAP: PintuSayap[] = [...PINTU_DINDING, ...PINTU_BLOK].sort((p, q) => +p.no - +q.no)
/** titik `keluar` meter di luar pintu (negatif: ke dalam) */
export const depanPintu = (p: PintuSayap, keluar: number): Pt => [p.at[0] + Math.sin(p.ry) * keluar, p.at[1] + Math.cos(p.ry) * keluar]
/** lebar kanopi: dua pintu yang berdekatan (70–71, 72–73, 85–86, 87–88) berbagi satu kanopi, seperti di foto */
export const lebarKanopi = (p: PintuSayap): number => { const d = Math.min(...PINTU_DINDING.filter((q) => q !== p).map((q) => Math.hypot(q.at[0] - p.at[0], q.at[1] - p.at[1]))); return d < 7 ? d : PINTU.kanopi }
