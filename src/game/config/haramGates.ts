import { GATES, KA_EXT, MAIN_OUTER, distSeg, inPoly, type Gate, type Pt } from './haram'
import { MASAA } from './world'

/**
 * Ukuran portal tiap gerbang (meter), dalam sumbu lokal gerbang: x sepanjang dinding, y ke atas, +z ke LUAR bangunan.
 * Empat gerbang utama (master prompt V2 bagian 7) punya model balok sendiri (`url`, dibuat tools/blender/build_haram_gates.py);
 * angka di sini HARUS sama dengan tabel GATES di skrip itu (dijaga uji render/gateModels.test.ts).
 * Bentuknya model simulasi gaya balok mainan: letak dari OpenStreetMap, ukuran dan hiasan adalah pendekatan, BUKAN replika resmi.
 */
export interface GateSpec {
  /** setengah lebar bukaan */ half: number
  /** lebar tiap pilar di kiri dan kanan bukaan */ pier: number
  /** tinggi portal */ h: number
  /** tonjolan ke luar dan ke dalam dari garis dinding */ front: number; back: number
  /** tinggi bebas bukaan (puncak lengkung) dan tinggi awal lengkung */ clear: number; spring: number
  /** bisa dilewati? false = pintu tertutup karena zona di belakangnya belum dibuka (data/haramAccess.ts) */ open: boolean
  /** model balok; tanpa ini gerbang hanya punya portal prosedural */ url?: string
}
const MAIN: GateSpec = { half: 7, pier: 5, h: 30, front: 3, back: 3, clear: 10.1, spring: 4.6, open: true }
const MINOR: GateSpec = { ...MAIN, h: 25 }
const MASAA_GATE: GateSpec = { half: 5, pier: 3.5, h: 31, front: 3, back: 0.5, clear: 8.6, spring: 4.4, open: true }
const url = (id: string) => `/assets/buildings/gate_${id}.glb`

export const GATE_SPECS: Record<string, GateSpec> = {
  abdulaziz: { ...MAIN, url: url('abdulaziz') },
  fahd: { ...MAIN, url: url('fahd') },
  abdullah: { half: 10, pier: 7, h: 44, front: 6, back: 0, clear: 16, spring: 8, open: false, url: url('abdullah') },
  salam: { ...MASAA_GATE, url: url('salam') },
}
/** empat gerbang yang punya model balok */
export const BRICK_GATES = Object.keys(GATE_SPECS)
export const gateSpec = (g: Gate): GateSpec => GATE_SPECS[g.id] ?? (g.on === 'masaa' ? MASAA_GATE : g.major ? MAIN : MINOR)

/** letak dan arah portal di dunia: `ry` memutar sumbu lokal sehingga +z lokal menghadap ke luar bangunan */
export interface GateFrame { x: number; z: number; ry: number }
export function gateFrame(g: Gate): GateFrame {
  // gerbang Mas'a berada di dinding timur Mas'a (sejajar sumbu z), menghadap timur
  if (g.on === 'masaa') return { x: MASAA.x1 + 0.5, z: g.pos[1], ry: Math.PI / 2 }
  const poly = g.on === 'sign' ? KA_EXT : MAIN_OUTER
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

/** model balok dipakai selama kamera lebih dekat dari ini ke gerbang; berkasnya baru diunduh saat kamera masuk jarak `GATE_FETCH` */
export const GATE_NEAR = 140
export const GATE_BAND = 15
export const GATE_FETCH = 220
