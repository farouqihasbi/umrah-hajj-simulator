import { GATES, GATE_HALF, KA_EXT, MAIN_OUTER, distSeg, inPoly, type Gate, type Pt } from './haram'
import { UPPER_H } from './fahd'
import { KA_GATE } from './perluasan'
import { MASAA, MASAA_ANGLE, fromMasaa, toMasaa } from './world'

/**
 * Ukuran portal tiap gerbang (meter), dalam sumbu lokal gerbang: x sepanjang dinding, y ke atas, +z ke LUAR bangunan.
 * Bentuknya dibuat render/haram/gateGeo.ts dari angka di sini. Letak dari OpenStreetMap; ukuran dan hiasan adalah pendekatan, BUKAN replika resmi.
 */
export interface GateSpec {
  /** setengah lebar bukaan */ half: number
  /** lebar tiap pilar di kiri dan kanan bukaan */ pier: number
  /** tinggi portal */ h: number
  /** tonjolan ke luar dan ke dalam dari garis dinding */ front: number; back: number
  /** tinggi bebas bukaan (puncak lengkung) dan tinggi awal lengkung */ clear: number; spring: number
  /** tinggi lantai tempat gerbang berdiri (kosong = lantai dasar); `h`, `clear` dan `spring` dihitung dari sini */ y?: number
  /** bisa dilewati? false = pintu tertutup karena zona di belakangnya belum dibuka (data/haramAccess.ts) */ open: boolean
}
const MAIN: GateSpec = { half: 7, pier: 5, h: 30, front: 3, back: 3, clear: 10.1, spring: 4.6, open: true }
const MINOR: GateSpec = { ...MAIN, h: 25 }
/** gerbang di lantai atas: puncaknya setinggi gerbang kecil lain */
const ATAS: GateSpec = { ...MINOR, y: UPPER_H, h: MINOR.h - UPPER_H, clear: 8, spring: 4.2 }
const MASAA_GATE: GateSpec = { half: 5, pier: 3.5, h: 31, front: 3, back: 0.5, clear: 8.6, spring: 4.4, open: true }

export const GATE_SPECS: Record<string, GateSpec> = {
  abdulaziz: { ...MAIN },
  fahd: { ...MAIN },
  abdullah: { half: KA_GATE.half, pier: 7, h: 44, front: 6, back: 1, clear: 16, spring: 8, open: true },
  salam: { ...MASAA_GATE },
}
/** empat gerbang utama */
export const MAIN_GATES = Object.keys(GATE_SPECS)
export const gateSpec = (g: Gate): GateSpec => GATE_SPECS[g.id] ?? (g.on === 'masaa' ? MASAA_GATE : g.major ? MAIN : g.atas ? ATAS : MINOR)

/** letak dan arah portal di dunia: `ry` memutar sumbu lokal sehingga +z lokal menghadap ke luar bangunan */
export interface GateFrame { x: number; z: number; ry: number }
export function gateFrame(g: Gate): GateFrame {
  // gerbang Mas'a berada di dinding timur Mas'a , menghadap keluar (timur, ikut miring)
  if (g.on === 'masaa') { const [x, z] = fromMasaa(MASAA.x1 + 0.5, toMasaa(...g.pos)[1]); return { x, z, ry: Math.PI / 2 + MASAA_ANGLE } }
  const poly = g.on === 'utara' ? KA_EXT : MAIN_OUTER
  let best = 0, bd = Infinity
  poly.forEach((a, i) => { const d = distSeg(g.pos[0], g.pos[1], a, poly[(i + 1) % poly.length]); if (d < bd) { bd = d; best = i } })
  const a = poly[best], b = poly[(best + 1) % poly.length], ry = -Math.atan2(b[1] - a[1], b[0] - a[0])
  const out = outward(ry)
  return { x: g.pos[0], z: g.pos[1], ry: inPoly(g.pos[0] + out[0] * 4, g.pos[1] + out[1] * 4, poly) ? ry + Math.PI : ry }
}
/** arah +z lokal di dunia untuk putaran `ry` */
export const outward = (ry: number): Pt => [Math.sin(ry), Math.cos(ry)]
/** titik lokal gerbang (x sepanjang dinding, z ke luar) → titik dunia */
export function gatePoint(f: GateFrame, lx: number, lz: number): Pt {
  return [f.x + lx * Math.cos(f.ry) + lz * Math.sin(f.ry), f.z - lx * Math.sin(f.ry) + lz * Math.cos(f.ry)]
}
export const gateById = (id: string) => GATES.find((g) => g.id === id)!
/** dinding yang menutup lantai dasar di bawah gerbang lantai atas, di garis dinding luar */
export const dindingBawah = (): [Pt, Pt][] => GATES.filter((g) => g.atas).map((g): [Pt, Pt] => {
  const i = MAIN_OUTER.map((a, k) => distSeg(...g.pos, a, MAIN_OUTER[(k + 1) % MAIN_OUTER.length])).reduce((b, d, k, all) => (d < all[b] ? k : b), 0), a = MAIN_OUTER[i], b = MAIN_OUTER[(i + 1) % MAIN_OUTER.length]
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Pt = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], t = (g.pos[0] - a[0]) * u[0] + (g.pos[1] - a[1]) * u[1], at = (d: number): Pt => [a[0] + u[0] * (t + d), a[1] + u[1] * (t + d)]
  return [at(-GATE_HALF), at(GATE_HALF)]
})
