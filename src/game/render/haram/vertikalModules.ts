import type { ModSpec } from './modules'

/** Modul lift, tangga dan eskalator di public/assets/buildings/vertikal_haram.glb (tools/blender/build_vertikal_haram.py). Penataannya di data/haramVertikal.ts */
export type VertikalModName = 'vt_naik' | 'vt_turun' | 'vt_badan' | 'vt_kaki' | 'vt_puncak' | 'vt_anak' | 'vt_pagar' | 'vt_tiang' | 'vt_portal' | 'vt_dinding' | 'vt_mahkota'
export const VERTIKAL_MODULES: Record<VertikalModName, ModSpec> = {
  vt_naik: { lod: [10, 26], r: 0.8, cy: 0, far: 70 }, vt_turun: { lod: [10, 26], r: 0.8, cy: 0, far: 70 },
  vt_badan: { lod: [10, 30], r: 2, cy: 0.7, far: 110 }, vt_kaki: { lod: [9, 26], r: 1.8, cy: 0.5, far: 90 }, vt_puncak: { lod: [9, 26], r: 1.8, cy: 0.5, far: 90 },
  vt_anak: { lod: [11, 30], r: 1.8, cy: 0, far: 110 }, vt_pagar: { lod: [7, 24], r: 1.1, cy: 0.3, far: 110 }, vt_tiang: { lod: [8, 24], r: 1, cy: 0.5, far: 90 },
  vt_portal: { lod: [12, 34], r: 2.3, cy: 1.6, far: 130 }, vt_dinding: { lod: [12, 34], r: 2.3, cy: 1.6, far: 130 }, vt_mahkota: { lod: [14, 40], r: 2.4, cy: 0.2, far: 130 },
}
