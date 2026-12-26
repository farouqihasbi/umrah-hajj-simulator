import type { ModSpec } from './modules'

/** Modul lorong lantai Mataf di public/assets/buildings/lantai_mataf.glb (tools/blender/build_lantai_mataf.py). Penataannya di data/lantaiMataf.ts */
export type LantaiMatafModName = 'lm_tiang' | 'lm_lengkung' | 'lm_dinding' | 'bf_pintu' | 'bf_saluran' | 'bf_rehal'
export const LANTAI_MATAF_MODULES: Record<LantaiMatafModName, ModSpec> = {
  lm_tiang: { lod: [11, 28], r: 2.5, cy: 2.15, far: 130 }, lm_lengkung: { lod: [22, 60], r: 3.9, cy: 2.5 }, lm_dinding: { lod: [12, 34], r: 3.4, cy: 2.15, far: 110 },
  // basemen sayap Raja Fahd (data/basemenFahd.ts)
  bf_pintu: { lod: [14, 36], r: 4.2, cy: 2.15, far: 90 }, bf_saluran: { lod: [10, 26], r: 2.7, cy: 4.05, far: 60 }, bf_rehal: { lod: [6, 14], r: 0.35, cy: 0.15, far: 30 },
}
