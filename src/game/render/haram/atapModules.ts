import type { ModSpec } from './modules'

/** Modul lantai atap Masjidil Haram di public/assets/buildings/atap_haram.glb (tools/blender/build_atap_haram.py). Penataannya di data/haramAtap.ts */
export type AtapModName = 'at_kanopi' | 'at_kereta' | 'at_loket'
export const ATAP_MODULES: Record<AtapModName, ModSpec> = {
  at_kanopi: { lod: [16, 45], r: 5.4, cy: 2, far: 220 }, at_kereta: { lod: [10, 30], r: 2.9, cy: 1, far: 160 }, at_loket: { lod: [14, 40], r: 2.5, cy: 1.4, far: 160 },
}
