import type { ModSpec } from './modules'

/**
 * Modul interior Masjidil Haram di public/assets/buildings/interior_haram.glb (tools/rhino/interior.py → tools/blender/build_interior_haram.py).
 * Nama simpul berawalan `ih_`. Cahayanya sudah di-bake ke warna titik dan tekstur lantai, jadi modul ini tidak menjatuhkan bayangan.
 * Penataannya di data/haramInterior.ts.
 */
export type InteriorModName = 'ih_riwaq' | 'ih_riwaq5' | 'ih_riwaq5a' | 'ih_kubah' | 'ih_plafon5' | 'ih_lorong' | 'ih_kapital' | 'ih_plafon' | 'ih_lampu' | 'ih_sekat' | 'ih_kaca' | 'ih_tonggak' | 'ih_papan'
export const INTERIOR_MODULES: Record<InteriorModName, ModSpec> = {
  ih_riwaq: { lod: [16, 42], r: 5.2, cy: 7.05, far: 95 },
  // modul bentang 5 m sayap Raja Fahd: tiangnya tiga kali lebih rapat, jadi pergantian detailnya lebih dekat supaya jumlah segitiga per layar tetap terjaga
  ih_riwaq5: { lod: [10, 26], r: 3.4, cy: 7.05, far: 62 }, ih_plafon5: { lod: [9, 22], r: 3, cy: 8.95, far: 55 }, ih_lorong: { lod: [26, 60], r: 8, cy: 4.5, far: 130 },
  // lantai atas sayap: lengkung setinggi ruang lantai atas, dan sisi dalam kubah (garis tengah 14,2 m, tinggi 10 m dari plafon)
  ih_riwaq5a: { lod: [10, 26], r: 3.6, cy: 8.6, far: 62 }, ih_kubah: { lod: [34, 80], r: 11.5, cy: 4.5, far: 170 },
  ih_kapital: { lod: [11, 28], r: 1.2, cy: 4.4, far: 80 }, ih_plafon: { lod: [14, 36], r: 5, cy: 8.95, far: 95 },
  // `ih_lampu` tidak dipasang lagi: diganti `pl_lampu` (perlengkapanModules.ts); dibuang dari berkasnya saat interior dibuat ulang lewat Rhino
  ih_lampu: { lod: [14, 40], r: 2, cy: -1.25, far: 120 }, ih_sekat: { lod: [30, 60], r: 1.6, cy: 0.8, far: 90 },
  ih_kaca: { lod: [30, 60], r: 1.3, cy: 0.6, far: 130 }, ih_tonggak: { lod: [30, 60], r: 0.6, cy: 0.5, far: 70 }, ih_papan: { lod: [30, 60], r: 3, cy: 2.35, far: 110 },
}
/** modul bertingkat detail (tiga bentuk berbeda); sisanya benda kecil yang memakai satu bentuk di semua tingkat */
export const INTERIOR_LOD: InteriorModName[] = ['ih_riwaq', 'ih_riwaq5', 'ih_riwaq5a', 'ih_kubah', 'ih_plafon5', 'ih_lorong', 'ih_kapital', 'ih_plafon', 'ih_lampu']
