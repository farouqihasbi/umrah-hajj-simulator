import type { ModSpec } from './modules'

/**
 * Modul interior Masjidil Haram di public/assets/buildings/interior_haram.glb (tools/rhino/interior.py → tools/blender/build_interior_haram.py).
 * Nama simpul berawalan `ih_`. Cahayanya sudah di-bake ke warna titik dan tekstur lantai, jadi modul ini tidak menjatuhkan bayangan.
 * Penataannya di data/haramInterior.ts.
 */
export type InteriorModName = 'ih_riwaq' | 'ih_riwaq5' | 'ih_riwaq5a' | 'ih_kubah' | 'ih_plafon5' | 'ih_lorong' | 'ih_kapital' | 'ih_plafon' | 'ih_kepala' | 'ih_kepala5' | 'ih_balok' | 'ih_sekat' | 'ih_kaca' | 'ih_tonggak' | 'ih_papan'
export const INTERIOR_MODULES: Record<InteriorModName, ModSpec> = {
  // lantai dasar dua gaya: `ih_riwaq`, `ih_kepala`, `ih_plafon`, `ih_balok` = perluasan Saudi pertama; `ih_riwaq5`, `ih_kepala5`, `ih_plafon5` = sayap Raja Fahd.
  // Tiangnya tiap ±5 m di kedua bangunan, jadi pergantian detailnya dekat supaya jumlah segitiga per layar terjaga
  ih_riwaq: { lod: [10, 26], r: 3.4, cy: 7.9, far: 62 }, ih_kepala: { lod: [7, 20], r: 3, cy: 7.1, far: 66 }, ih_kepala5: { lod: [7, 20], r: 3.4, cy: 6.7, far: 66 }, ih_balok: { lod: [30, 60], r: 2.7, cy: 9.65, far: 62 },
  ih_riwaq5: { lod: [10, 26], r: 3.4, cy: 7.9, far: 62 }, ih_plafon5: { lod: [9, 22], r: 3, cy: 9.65, far: 55 }, ih_lorong: { lod: [26, 60], r: 8, cy: 5, far: 130 },
  // lantai atas sayap: lengkung setinggi ruang lantai atas, dan sisi dalam kubah (garis tengah 14,2 m, tinggi 10 m dari plafon)
  ih_riwaq5a: { lod: [10, 26], r: 3.6, cy: 8.6, far: 62 }, ih_kubah: { lod: [34, 80], r: 11.5, cy: 4.5, far: 170 },
  ih_kapital: { lod: [8, 22], r: 1.6, cy: 6.15, far: 66 }, ih_plafon: { lod: [9, 22], r: 3, cy: 9.65, far: 55 },
  ih_sekat: { lod: [30, 60], r: 1.6, cy: 0.8, far: 90 },
  ih_kaca: { lod: [30, 60], r: 1.3, cy: 0.6, far: 130 }, ih_tonggak: { lod: [30, 60], r: 0.6, cy: 0.5, far: 70 }, ih_papan: { lod: [30, 60], r: 3, cy: 2.35, far: 110 },
}
/** modul bertingkat detail (tiga bentuk berbeda); sisanya benda kecil yang memakai satu bentuk di semua tingkat */
export const INTERIOR_LOD: InteriorModName[] = ['ih_riwaq', 'ih_riwaq5', 'ih_riwaq5a', 'ih_kubah', 'ih_plafon5', 'ih_lorong', 'ih_kapital', 'ih_plafon', 'ih_kepala', 'ih_kepala5']
