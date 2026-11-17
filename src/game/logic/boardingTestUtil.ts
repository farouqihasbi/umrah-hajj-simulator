import type { Pt } from './mission'

/**
 * Alat uji: dinding kawasan Bir Ali yang relevan untuk lintasan rombongan (`render/madinah/BirAli.tsx`): dinding selatan
 * halaman di z = -10 dengan gerbang selebar 13 m di tengah, dinding barat dan timur, dan bangunan masjid di utara.
 * Mengembalikan titik pertama lintasan yang berada di dalam dinding, atau null.
 */
const WALLS: [number, number, number, number][] = [[-26, -10, 38, 3], [26, -10, 38, 3], [-8.5, -10, 4, 5], [8.5, -10, 4, 5], [-46.5, -45, 3, 73], [46.5, -45, 3, 73], [0, -67, 86, 22]]
export function blockedPath(path: Pt[], margin = 0.9): Pt | null {
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1], [bx, bz] = path[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25)
    for (let k = 0; k <= n; k++) {
      const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n
      if (WALLS.some(([cx, cz, w, d]) => Math.abs(x - cx) < w / 2 + margin && Math.abs(z - cz) < d / 2 + margin)) return [x, z]
    }
  }
  return null
}
