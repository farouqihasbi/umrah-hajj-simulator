import { GATES, HH, KA_EXT, MAIN_OUTER, MINARETS, distPoly, distSeg } from './haram'
import { gateFrame } from './haramGates'

/**
 * Menara Masjidil Haram (docs/RISET-MENARA.md). Letak dan tinggi dari peta (config/haram.ts `MINARETS`); bentuk dan pembagian tingginya dari foto. Badannya persegi, sejajar gerbang di dekatnya
 * atau dinding terdekat. Menara yang seluruhnya di dalam garis dinding digambar mulai dari atap, supaya tidak menelan tiang dan jalur di ruang salat; yang menonjol ke luar beralas sampai tanah.
 */
export const MENARA_W = { kecil: 4.4, besar: 4.68 } as const
export interface Menara { x: number; z: number; h: number; ry: number; /** setengah lebar badan */ w: number; /** tinggi atap tempat badannya mulai */ atap: number; /** beralas sampai tanah */ alas: boolean }
export const MENARA: Menara[] = MINARETS.map((m) => {
  const besar = m.h > 100, poly = besar ? KA_EXT : MAIN_OUTER, w = besar ? MENARA_W.besar : MENARA_W.kecil
  const g = GATES.filter((q) => q.on === (besar ? 'utara' : 'main')).find((q) => Math.hypot(q.pos[0] - m.x, q.pos[1] - m.z) < 30)
  const [a, b] = poly.map((p, i) => [p, poly[(i + 1) % poly.length]] as const).reduce((p, q) => (distSeg(m.x, m.z, ...q) < distSeg(m.x, m.z, ...p) ? q : p))
  return { ...m, ry: g ? gateFrame(g).ry : -Math.atan2(b[1] - a[1], b[0] - a[0]), w, atap: besar ? HH.ka : HH.main, alas: besar || distPoly(m.x, m.z, poly) < w - 0.2 }
})
/** titik (x, z) di dalam badan menara yang menyentuh lantai setinggi `y`, dengan kelonggaran `pad` */
export const diMenara = (x: number, z: number, y: number, pad = 0) => MENARA.some((m) => {
  if (y < m.atap - 0.5 && !m.alas) return false
  const dx = x - m.x, dz = z - m.z, c = Math.cos(m.ry), s = Math.sin(m.ry)
  return Math.abs(dx * c - dz * s) < m.w + pad && Math.abs(dx * s + dz * c) < m.w + pad
})
