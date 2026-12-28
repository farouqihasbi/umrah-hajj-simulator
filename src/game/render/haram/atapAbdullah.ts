import type { Pt } from '../../config/haram'
import { COURTS, KA_DOME, KA_SMALL, KA_Y, kaRy, kutub } from '../../config/perluasanDasar'
import type { Mod, ModSpec } from './modules'

/**
 * Bangunan di atas atap Perluasan Raja Abdullah, 42 m (public/assets/buildings/atap_abdullah.glb, tools/blender/build_atap_abdullah.py; sumber bentuknya docs/RISET-FASAD.md).
 *  - DARI PETA: letak dan tapak atap kaca serta kubah, tinggi kubah, dan arah keempat bangunan panjang (garis luar atap di `KA_TOP` menjulur tepat di keempat poros itu).
 *  - PERKIRAAN: tinggi bangunan lainnya, lebar dan panjang tepat bangunan panjangnya, letak rangka geser.
 * Hanya gambar: tidak ada jalan naik ke atap ini. Data murni.
 */
export type AtapAbdullahModName = 'aa_kaca' | 'aa_bingkai' | 'aa_kubah' | 'aa_kubah_kecil' | 'aa_serambi' | 'aa_lorong' | 'aa_ujung'
const L = (r: number, cy: number, jauh = 170): ModSpec => ({ lod: [28, jauh], r, cy })
/** tingkat lengkap hanya dipakai kamera di atas atap: dari pelataran jaraknya selalu lebih dari 40 m */
export const ATAP_ABDULLAH_MODULES: Record<AtapAbdullahModName, ModSpec> = {
  aa_kaca: L(17.8, 3), aa_bingkai: L(17, 2), aa_kubah: L(27, 5, 220), aa_kubah_kecil: L(12, 3.5, 200), aa_serambi: L(46, 2.3), aa_lorong: L(6.6, 3), aa_ujung: L(15.2, 3.4),
}
/** setengah ukuran tapak (u melintang, v sepanjang jari-jari), sama dengan skrip pembuatnya */
export const AA = { kaca: { u: 14.6, v: 8.3 }, bingkai: { u: 14.6, v: 7.6 }, lorong: { half: 4, len: 8 }, ujung: { half: 9.5, len: 21 }, serambi: { x: 19, z0: 8, z2: 41 } } as const
/** keempat bangunan panjang: sudut porosnya, dan jarak ujung-ujungnya dari Ka'bah. Yang di tepi mulai lebih dekat, mengikuti garis luar atapnya */
export const PANJANG_AA = [{ a: -34.9, r0: 226, r1: 389 }, { a: -14.9, r0: 257, r1: 389 }, { a: 14.9, r0: 257, r1: 389 }, { a: 34.9, r0: 226, r1: 389 }] as const
/** celah atap kaca dan rangkanya */
const CELAH = 0.4
/** jarak rangka geser dari Ka'bah untuk satu halaman: di sisi Ka'bah, kecuali halaman luar di sayap yang sisi itunya ditempati kubah kecil */
export const rangka = (a: number, r: number) => r + (r > 300 && Math.abs(a) > 15 ? 1 : -1) * (AA.kaca.v + CELAH + AA.bingkai.v + 0.55)

const di = (r: number, a: number, s?: Mod['s']): Mod => { const [x, z] = kutub(r, a); return { p: [x, KA_Y.top, z], ry: kaRy(a), s } }
export function atapAbdullah(): Record<AtapAbdullahModName, Mod[]> {
  return {
    aa_kaca: COURTS.map((c) => di(c.r, c.a)), aa_bingkai: COURTS.map((c) => di(rangka(c.a, c.r), c.a)),
    aa_kubah: [di(KA_DOME.r, 0)], aa_serambi: [di(KA_DOME.r, 0)], aa_kubah_kecil: KA_SMALL.map((c) => di(c.r, c.a)),
    aa_lorong: PANJANG_AA.flatMap(({ a, r0, r1 }) => { const L = r1 - AA.ujung.len - r0, n = Math.round(L / AA.lorong.len), w = L / n; return Array.from({ length: n }, (_, i) => di(r0 + (i + 0.5) * w, a, [1, 1, w / AA.lorong.len])) }),
    aa_ujung: PANJANG_AA.map(({ a, r1 }) => di(r1 - AA.ujung.len / 2, a)),
  }
}
/** tapak semua bangunan sebagai segi empat [nama, titik sudut] */
export function tapakAtap(): [string, Pt[]][] {
  const kotak = (r: number, a: number, u: number, v: number): Pt[] => [kutub(r - v, a, -u), kutub(r - v, a, u), kutub(r + v, a, u), kutub(r + v, a, -u)], K = KA_DOME.R
  return [
    ...COURTS.flatMap((c): [string, Pt[]][] => [[`kaca ${c.a} ${c.r}`, kotak(c.r, c.a, AA.kaca.u, AA.kaca.v)], [`rangka ${c.a} ${c.r}`, kotak(rangka(c.a, c.r), c.a, AA.bingkai.u, AA.bingkai.v)]]),
    ...KA_SMALL.map((c): [string, Pt[]] => [`kubah ${c.a}`, kotak(c.r, c.a, 8.3, 8.3)]),
    ['kubah utama', kotak(KA_DOME.r + (K - AA.serambi.z2) / 2, 0, K, (K + AA.serambi.z2) / 2)],
    ...PANJANG_AA.flatMap(({ a, r0, r1 }): [string, Pt[]][] => [[`panjang ${a}`, kotak((r0 + r1 - AA.ujung.len) / 2, a, AA.lorong.half, (r1 - AA.ujung.len - r0) / 2)], [`ujung ${a}`, kotak(r1 - AA.ujung.len / 2, a, AA.ujung.half, AA.ujung.len / 2)]]),
  ]
}
