import { FAHD, ROOF_H, UPPER_H, fromFahd } from './fahd'
import type { Pt } from './haram'

/**
 * Layanan untuk lansia, penyandang disabilitas dan wanita di Masjidil Haram (docs/RISET-INTERIOR-HARAM.md, temuan 4):
 *  - ruang salat wanita (lansia dan disabilitas) di Pintu 88 lantai dasar dan Pintu 65 lantai pertama sayap Raja Fahd [shafaq-e.sa/320611, shahdnow.sa/241006];
 *  - lima titik kereta listrik: jembatan Marwah (25), tangga Al-Arqam (16), jembatan dan eskalator Ajyad (5), jembatan Shubaikah (66) [sumber yang sama];
 *  - tempat wudu di atap perluasan Raja Fahd, dicapai lewat eskalator dan lift [shahdnow.sa/301847].
 * Yang bersumber hanya keberadaan dan pintunya. LETAK PERSIS, UKURAN DAN SUSUNANNYA PERKIRAAN.
 */
export type Jenis = 'pria' | 'wanita'
/** satu panel sekat kisi: lebar kisinya dan jarak antarpanel */
export const PANEL = 2.5
export interface Bilik {
  id: string; /** yang boleh masuk */ untuk: Jenis; /** lantai: 0 dasar, 1 atas, 2 atap */ lantai: 0 | 1 | 2; y: number
  /** pusat dalam kerangka sayap Raja Fahd, dan sisi sayapnya */ a: number; b: number; s: 1 | -1
  /** jumlah panel pada sisi depan (sejajar deret tiang) dan sisi samping */ na: number; nb: number
  /** jarak sekat penutup pandangan di belakang bukaan */ tabir: number; /** skala tinggi sekat */ tinggi: number; papan: [string, string]
}
/** ruang salat menempati petak 5 m di antara deret tiang: sisinya tepat di tengah dua tiang, bukaannya segaris dengan jalan di antara tiang */
export const BILIK: Bilik[] = [
  { id: 'rw88', untuk: 'wanita', lantai: 0, y: 0, a: 83.75, b: 46.2, s: 1, na: 6, nb: 4, tabir: 2.5, tinggi: 1.2, papan: ['MUSALA WANITA', 'مصلى النساء'] },
  { id: 'rw65', untuk: 'wanita', lantai: 1, y: UPPER_H, a: -83.75, b: 96.2, s: -1, na: 6, nb: 4, tabir: 2.5, tinggi: 1.2, papan: ['MUSALA WANITA', 'مصلى النساء'] },
  { id: 'wudu_pria', untuk: 'pria', lantai: 2, y: ROOF_H, a: 35, b: 42, s: 1, na: 5, nb: 4, tabir: 1.6, tinggi: 1.3, papan: ['WUDU PRIA', 'وضوء الرجال'] },
  { id: 'wudu_wanita', untuk: 'wanita', lantai: 2, y: ROOF_H, a: -35, b: 42, s: -1, na: 5, nb: 4, tabir: 1.6, tinggi: 1.3, papan: ['WUDU WANITA', 'وضوء النساء'] },
]
export const bilik = (id: string) => BILIK.find((k) => k.id === id)!
/** titik lokal (u sepanjang sisi depan, v dari sisi depan ke arah Ka'bah) menjadi titik dunia */
export const diBilik = (k: Bilik, u: number, v: number): Pt => fromFahd(k.a + u, k.b - (k.nb * PANEL) / 2 + v)
/** letak bukaan di sisi depan: panel tengah, atau panel di sebelah tengah bila jumlahnya genap */
export const bukaan = (k: Bilik) => (k.na % 2 ? 0 : (k.s * PANEL) / 2)
/** putaran benda yang mukanya menghadap ke luar sisi depan */
export const RY_DEPAN = -FAHD.ang
/** tempat berdiri di depan bukaan */
export const depanBilik = (k: Bilik): Pt => diBilik(k, bukaan(k), -1.9)

/** deret wudu `at_wudu`: panjang, lebar, tinggi dindingnya, dan jumlah keran per muka */
export const WUDU = { w: 7.2, d: 2.45, h: 1.15, keran: 6 } as const
/** kereta listrik `at_listrik` dan kursi salat `at_kursi` */
export const LISTRIK = { w: 0.74, d: 1.4, h: 1.08, jarak: 1.15, n: 3 } as const
export const KURSI = { w: 0.46, d: 0.52, h: 0.84, jarak: 1, n: 4 } as const

export interface TitikKereta { id: string; name: string; pos: Pt; /** arah hadap kereta */ ry: number; /** simpul navigasi tempat ia disambung */ simpul: string }
/** arah luar dinding di Pintu 5 */
const N5: Pt = [0.568, 0.823], T5: Pt = [0.823, -0.568], di5 = (t: number, d: number): Pt => [68 + T5[0] * t + N5[0] * d, 132 + T5[1] * t + N5[1] * d]
/** titik belok di depan Pintu 5, di luar pilar gerbangnya yang menjorok */
export const DEPAN_5 = di5(0, 7.5)
export const TITIK_KERETA: TitikKereta[] = [
  { id: 'listrik_ajyad', name: 'Jembatan Ajyad (Pintu 5)', pos: di5(15.5, 3), ry: Math.atan2(N5[0], N5[1]), simpul: 'ajyad5_depan' },
  { id: 'listrik_ajyad_esk', name: 'Eskalator Ajyad (Pintu 5)', pos: di5(22, 3), ry: Math.atan2(N5[0], N5[1]), simpul: 'f_listrik_ajyad' },
  { id: 'listrik_arqam', name: 'Tangga Al-Arqam (Pintu 16)', pos: [166.1, 3.1], ry: -Math.PI / 2, simpul: 'arqam' },
  { id: 'listrik_marwah', name: 'Jembatan Marwah (Pintu 25)', pos: [122, -317], ry: 0, simpul: 'tangga_marwah' },
  { id: 'listrik_shubaikah', name: 'Jembatan Shubaikah (Pintu 66)', pos: [-231, -1], ry: Math.PI / 2, simpul: 'esk_utara_depan' },
]
export const depanKereta = (t: TitikKereta): Pt => [t.pos[0] + Math.sin(t.ry) * 2.3, t.pos[1] + Math.cos(t.ry) * 2.3]
