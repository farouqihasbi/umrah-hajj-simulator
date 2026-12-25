import type { ModSpec } from './modules'

/** Modul perlengkapan ruang salat di public/assets/buildings/perlengkapan_haram.glb (tools/blender/build_perlengkapan_haram.py). Penataannya di data/haramPerlengkapan.ts */
export type PerlengkapanModName = 'pl_lampu' | 'pl_kipas' | 'pl_rak' | 'pl_kereta' | 'pl_pagar'
export const PERLENGKAPAN_MODULES: Record<PerlengkapanModName, ModSpec> = {
  pl_lampu: { lod: [11, 32], r: 2.4, cy: -1.4, far: 150 },
  pl_kipas: { lod: [12, 30], r: 1.5, cy: -1.2, far: 60 }, pl_rak: { lod: [9, 22], r: 1.1, cy: 1.55, far: 55 }, pl_kereta: { lod: [12, 30], r: 1.6, cy: 0.5, far: 80 }, pl_pagar: { lod: [9, 24], r: 1.3, cy: 0.7, far: 80 },
}
