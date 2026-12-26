import type { ModSpec } from './modules'

/** Modul interior Perluasan Raja Abdullah di public/assets/buildings/abdullah.glb (tools/blender/build_abdullah.py). Penataannya di data/perluasan.ts */
export type PerluasanModName = 'ra_tiang' | 'ra_lengkung' | 'ra_pintu' | 'ra_plafon' | 'ra_lampu' | 'ra_dinding' | 'ra_layar' | 'ra_kaca' | 'ra_kubah' | 'ra_medali'
export const PERLUASAN_MODULES: Record<PerluasanModName, ModSpec> = {
  ra_tiang: { lod: [16, 45], r: 4.8, cy: 4.6, far: 150 }, ra_lengkung: { lod: [15, 40], r: 5.6, cy: 7, far: 130 }, ra_pintu: { lod: [22, 60], r: 7, cy: 4.6, far: 200 },
  ra_plafon: { lod: [16, 42], r: 5.8, cy: 8.9, far: 95 }, ra_lampu: { lod: [14, 38], r: 2.3, cy: -1.3, far: 120 }, ra_dinding: { lod: [14, 40], r: 5.3, cy: 4.6, far: 130 },
  ra_layar: { lod: [24, 60], r: 6.3, cy: 5.6, far: 150 }, ra_kaca: { lod: [50, 110], r: 16.2, cy: 2 }, ra_kubah: { lod: [50, 110], r: 29, cy: 12, far: 260 }, ra_medali: { lod: [40, 90], r: 15, cy: 0, far: 150 },
}
