import { GATES, HH } from './haram'
import { gateFrame, gatePoint, gateSpec } from './haramGates'
import type { KotakAtap } from './atapLama'
import { MENARA } from './menaraHaram'

/**
 * Puncak keempat gerbang besar dan balkon menara menurut gambar F11 kiriman pemilik (docs/RISET-FASAD.md, "Puncak gerbang dan balkon menara"). Di antara kedua menara tiap gerbang ada pelataran berubin setinggi
 * puncak gerbang, dikelilingi pagar putih berukir; di bawahnya badan gerbang menebal ke arah atap. Hanya dilihat dari bawah, tidak bisa dinaiki. UKURANNYA PERKIRAAN, kerangka lokal gerbang: x sepanjang dinding, +z ke luar.
 */
export const PUNCAK = { /** setengah lebar di antara kedua menara */ half: 11.55, /** muka belakang badannya, dan punggung gerbang yang disambungnya */ belakang: -10.2, punggung: -3, /** garis pagar depan */ depan: 3.22, /** tinggi pelataran dan pagarnya */ y: 30, pagar: 1.75 } as const
export const gerbangPuncak = () => GATES.filter((g) => gateSpec(g).tiga)
/** badan gerbang yang berdiri di lantai atap */
export const badanPuncak = (): KotakAtap[] => gerbangPuncak().map((g) => { const f = gateFrame(g), [x, z] = gatePoint(f, 0, (PUNCAK.belakang + PUNCAK.punggung) / 2); return { x, z, ry: f.ry, hw: PUNCAK.half, hd: (PUNCAK.punggung - PUNCAK.belakang) / 2 } })
export const TINGGI_PUNCAK = PUNCAK.y - HH.main

/** balkon tiap jenis menara: lantai balkon, tinggi sampai tritisannya, dan apotema pagarnya; sama dengan `MENARA` di tools/blender/build_fasad_haram.py */
export const BALKON = { 89: [[38.3, 6.5, 5.35], [69.4, 5.8, 4.4]], 137: [[58.7, 7.8, 5.9], [89.7, 7.3, 5.1], [116.7, 6.1, 4.4]] } as const
/** semua balkon menara: letak dan skala bentuknya terhadap balkon pertama menara 89 m */
export const balkonMenara = () => MENARA.flatMap((m) => BALKON[m.h > 100 ? 137 : 89].map(([y, h, a]) => ({ p: [m.x, y, m.z] as [number, number, number], ry: m.ry, s: [a / 5.35, h / 6.5, a / 5.35] as [number, number, number] })))
