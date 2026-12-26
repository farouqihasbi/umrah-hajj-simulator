import type { ModSpec } from './modules'

/** Modul lantai atap Masjidil Haram, serta kereta listrik dan kursi salat untuk lansia (data/haramLayanan.ts), di public/assets/buildings/atap_haram.glb (tools/blender/build_atap_haram.py). Penataannya di data/haramAtap.ts */
export type AtapModName = 'at_kanopi' | 'at_kereta' | 'at_loket' | 'at_wudu' | 'at_listrik' | 'at_kursi'
export const ATAP_MODULES: Record<AtapModName, ModSpec> = {
  at_kanopi: { lod: [16, 45], r: 5.4, cy: 2, far: 220 }, at_kereta: { lod: [10, 30], r: 2.9, cy: 1, far: 160 }, at_loket: { lod: [14, 40], r: 2.5, cy: 1.4, far: 160 },
  at_wudu: { lod: [10, 30], r: 3.9, cy: 0.6, far: 160 }, at_listrik: { lod: [7, 20], r: 1, cy: 0.5, far: 90 }, at_kursi: { lod: [5, 14], r: 0.6, cy: 0.4, far: 45 },
}
