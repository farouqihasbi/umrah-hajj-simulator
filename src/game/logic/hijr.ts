// Hijir Ismail sebagai aturan (tanpa rendering): bagian dalamnya, dan potongan dinding untuk tabrakan.
// Ukuran dari config/world.ts, sama dengan modelnya (tools/blender/build_tahap1.py): dinding setengah lonjong dengan celah di kedua ujungnya.
import { HIJR, KAABA } from '../config/world'

/** setengah sumbu garis tengah dinding: melintang, dan memanjang menjauhi Ka'bah (diukur dari ujung celah) */
export const HIJR_A = HIJR.halfWidth, HIJR_B = HIJR.depth + HIJR.wallThickness / 2 - HIJR.gap
const C = Math.cos(KAABA.yaw), S = Math.sin(KAABA.yaw)

/**
 * Di dalam Hijir Ismail: antara dinding Ka'bah dan garis tengah dinding setengah lonjong, termasuk ruang di kedua celahnya.
 * Orang yang berjalan di luar dinding tidak pernah dianggap di dalam.
 */
export function insideHijr(x: number, z: number): boolean {
  const lx = x * C - z * S, d = -(x * S + z * C + KAABA.sizeZ / 2)
  if (d < 0 || Math.abs(lx) >= HIJR_A) return false
  const e = Math.max(0, d - HIJR.gap) / HIJR_B
  return (lx / HIJR_A) ** 2 + e * e < 1
}

export interface WallSegment { /** pusat dalam kerangka lokal Ka'bah */ x: number; z: number; /** putaran terhadap Y */ ry: number; /** setengah panjang */ half: number }
/** dinding lengkung sebagai `n` balok lurus untuk mesin fisika; celah di kedua ujungnya dibiarkan terbuka */
export function hijrWall(n = 14): WallSegment[] {
  const p = (i: number): [number, number] => { const t = (Math.PI * i) / n; return [HIJR_A * Math.cos(t), -(KAABA.sizeZ / 2 + HIJR.gap + HIJR_B * Math.sin(t))] }
  return Array.from({ length: n }, (_, i) => {
    const [x0, z0] = p(i), [x1, z1] = p(i + 1), dx = x1 - x0, dz = z1 - z0
    return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, ry: Math.atan2(-dz, dx), half: Math.hypot(dx, dz) / 2 }
  })
}
