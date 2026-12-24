import { ARCADE, CLOCK, PORTAL, arcadeRuns, outward, runsOf } from '../config/abraj'
import type { Mod, ModSpec } from './haram/modules'

/**
 * Penataan modul kompleks Abraj Al-Bait (public/assets/buildings/abraj.glb, tools/blender/build_abraj.py). Data murni tanpa React.
 * `petak`: muka utama podium selebar 7,4 m; `sayap`: petak sayap barat berkanopi; `gapura`: gapura utama; `kepala`: Menara Jam di atas 356 m.
 */
export type AbrajModName = 'petak' | 'sayap' | 'gapura' | 'kepala'
export const ABRAJ_MODULES: Record<AbrajModName, ModSpec> = {
  petak: { lod: [45, 110], r: 17, cy: 15.5 }, sayap: { lod: [70, 130], r: 18.5, cy: 15 }, gapura: { lod: [90, 400], r: 34, cy: 27.5 }, kepala: { lod: [230, 700], r: 135, cy: 478 },
}
/** simpul badan yang selalu digambar bila terlihat: podium, menara barat, menara timur, dan batang Menara Jam beserta jembatannya */
export const ABRAJ_BODY = ['badan_podium', 'badan_barat', 'badan_timur', 'badan_jam'] as const

/** petak-petak di sepanjang muka podium; ruas sayap barat (30 m) memakai modul berkanopi */
export function bays(): { petak: Mod[]; sayap: Mod[] } {
  const out = { petak: [] as Mod[], sayap: [] as Mod[] }
  for (const r of arcadeRuns()) {
    const [a, b] = r, l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / ARCADE.bay + 0.1)), o = outward(r), ry = Math.atan2(o[0], o[1])
    // sayap barat adalah satu-satunya bagian di barat garis x = −135 yang menghadap pelataran
    const wing = Math.max(a[0], b[0]) <= -135
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; out[wing ? 'sayap' : 'petak'].push({ p: [a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t], ry, s: [l / n / ARCADE.bay, 1, 1] }) }
  }
  return out
}
/** gapura di tengah muka utaranya, searah garis dinding di peta */
export function gateway(): Mod[] {
  const [a, b] = runsOf(PORTAL.p).find((r) => outward(r)[1] < -0.9)!, o = outward([a, b])
  return [{ p: [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2], ry: Math.atan2(o[0], o[1]) }]
}
export const clockHead = (): Mod[] => [{ p: [CLOCK.x, 0, CLOCK.z] }]
