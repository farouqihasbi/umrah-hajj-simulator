import { AIR_BASEMEN, BASEMEN_POLY, DERET_PINTU, HALAQAH, dindingBasemen, halaqah, inRuangBasemen, tiangBasemen } from '../config/basemenFahd'
import { FAHD, MATAF_Y, fromFahd } from '../config/fahd'
import { along, type Mod } from '../render/haram/modules'
import { WALL_BAY } from './lantaiMataf'

/** Penataan modul basemen sayap Raja Fahd (render/haram/BasemenFahd.tsx) dalam koordinat dunia; bentuk ruangnya di config/basemenFahd.ts */
export const basemenTiang = (): Mod[] => tiangBasemen().map(([x, z]) => ({ p: [x, MATAF_Y, z], ry: -FAHD.ang }))
/** petak dinding; mukanya (+z) menghadap ke dalam ruang */
export const basemenDinding = (): Mod[] => along(dindingBasemen().filter(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]) > 1), WALL_BAY, MATAF_Y, 1, BASEMEN_POLY).map((m) => ({ ...m, ry: (m.ry ?? 0) + Math.PI }))
export const basemenPintu = (): Mod[] => DERET_PINTU.map(({ at, ry }) => ({ p: [at[0], MATAF_Y, at[1]], ry }))
/** saluran udara sejajar fasad, di tengah setiap petak kisi kedua, hanya di petak yang utuh di dalam ruang */
export function basemenSaluran(): Mod[] {
  const out: Mod[] = []
  for (let k = 0; k < 15; k += 2) for (let a = -95; a <= 95; a += FAHD.step) for (const b of [FAHD.row0 - (k + 0.5) * FAHD.step, ...(k > 0 && k <= 6 ? [FAHD.row0 + (k - 0.5) * FAHD.step] : [])]) {
    if ([[-2.5, -1], [2.5, -1], [2.5, 1], [-2.5, 1]].every(([p, q]) => inRuangBasemen(...fromFahd(a + p, b + q)))) { const [x, z] = fromFahd(a, b); out.push({ p: [x, MATAF_Y, z], ry: -FAHD.ang }) }
  }
  return out
}
export const basemenRehal = (): Mod[] => halaqah().flatMap(([x, z]) => Array.from({ length: HALAQAH.n }, (_, i): Mod => { const t = (i / HALAQAH.n) * Math.PI * 2; return { p: [x + Math.sin(t) * HALAQAH.rehal, MATAF_Y + 0.04, z + Math.cos(t) * HALAQAH.rehal], ry: t } }))
export const basemenAir = (): Mod[] => [{ p: [AIR_BASEMEN.at[0], MATAF_Y, AIR_BASEMEN.at[1]], ry: AIR_BASEMEN.ry }]
