import { FASAD_H, HH, KA_EXT, MAIN_OUTER, MATAF_POLY, MINARETS, RING_OUTER, RING_ROOF, F2_BAY, hallColumns, arcadeColumns, floor2Columns, inPoly, ringRuns, type Pt } from '../../config/haram'
import { DECOR, hallLamps } from '../../data/haramDecor'
import { UPPER_Y } from '../../data/interior'

/**
 * Penataan modul masjid (public/assets/buildings/masjid.glb, tools/blender/build_tahap2.py) di sepanjang poligon OpenStreetMap.
 * Data murni tanpa React, supaya bisa diuji. Tabrakan TIDAK berasal dari sini, tetapi tetap dari config/haram.ts.
 */
export interface Mod { p: [number, number, number]; ry?: number; s?: [number, number, number] }
/** jarak kamera (m) mulai memakai tingkat detail 1 dan 2, dan jari-jari pembungkus modul dari titik tengahnya beserta tinggi titik itu */
export interface ModSpec { lod: [number, number]; r: number; cy: number; /** lewat jarak ini tidak digambar */ far?: number }
export type ModName = 'tiang' | 'tiang2' | 'lengkung' | 'lengkung2' | 'pagar' | 'bola' | 'lentera' | 'fasad' | 'menara89' | 'menara137' | 'kubah' | 'kubah_putih'
export const MODULES: Record<ModName, ModSpec> = {
  tiang: { lod: [13, 34], r: 4.8, cy: 4.5 }, tiang2: { lod: [13, 34], r: 6, cy: 5.7 },
  lengkung: { lod: [34, 85], r: 5.8, cy: 4.75 }, lengkung2: { lod: [40, 95], r: 7.6, cy: 5.75 },
  pagar: { lod: [22, 60], r: 3.2, cy: 0.8 }, bola: { lod: [18, 50], r: 0.7, cy: 0.5 }, lentera: { lod: [13, 32], r: 1.6, cy: 0.5 },
  fasad: { lod: [30, 100], r: 6, cy: 5.25 }, menara89: { lod: [70, 190], r: 47, cy: 45 }, menara137: { lod: [90, 240], r: 72, cy: 69 },
  kubah: { lod: [6, 16], r: 1.8, cy: 0.8 }, kubah_putih: { lod: [6, 16], r: 1.8, cy: 0.8 },
}
export const BAY = 5.6, FASAD_W = 4.5

/** petak-petak selebar ±`bay` di sepanjang ruas; lebar modul disesuaikan sedikit supaya jumlahnya bulat */
export function along(runs: [Pt, Pt][], bay: number, y: number, sy = 1, outward?: Pt[]): Mod[] {
  const out: Mod[] = []
  for (const [a, b] of runs) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / bay)), w = len / n, ang = Math.atan2(b[1] - a[1], b[0] - a[0])
    // +z lokal menghadap (-sin, cos); dibalik bila itu ternyata ke dalam bangunan
    const mx = (a[0] + b[0]) / 2 - Math.sin(ang) * 1.5, mz = (a[1] + b[1]) / 2 + Math.cos(ang) * 1.5
    const ry = -ang + (outward && inPoly(mx, mz, outward) ? Math.PI : 0)
    for (let k = 0; k < n; k++) out.push({ p: [a[0] + Math.cos(ang) * (k + 0.5) * w, y, a[1] + Math.sin(ang) * (k + 0.5) * w], ry, s: [w / bay, sy, 1] })
  }
  return out
}
const loop = (poly: Pt[]): [Pt, Pt][] => poly.map((a, i) => [a, poly[(i + 1) % poly.length]])
const has = (poly: Pt[], p: Pt) => poly.some((q) => q[0] === p[0] && q[1] === p[1])
const notMataf = ([a, b]: [Pt, Pt]) => !(has(MATAF_POLY, a) && has(MATAF_POLY, b))

/** serambi Mataf: lengkung dan lentera yang tergantung di tengahnya */
export const arcade = () => along(loop(MATAF_POLY), BAY, 0)
export const arcadeLamps = (): Mod[] => arcade().map(({ p }) => ({ p: [p[0], 6.2, p[2]] }))
/** pagar tepi teras (di atas serambi) dan tepi atap utama; satu pagar per sisi, tidak bertumpuk */
export const terraceRail = () => along(loop(MATAF_POLY), BAY, HH.ring)
export const roofRail = () => along(loop(RING_OUTER), BAY, HH.main)
/** tepi teras yang tidak berimpit dengan Mataf, dan balkon lantai 2 yang tidak berimpit dengan Mataf */
export const terraceEnds = () => along(loop(RING_ROOF).filter((r) => notMataf(r) && !(has(RING_OUTER, r[0]) && has(RING_OUTER, r[1]))), BAY, UPPER_Y)
export const balconyRail = () => along(ringRuns().balcony.filter(notMataf), BAY, UPPER_Y)
/** lampu bola di atas tiang pagar, tiap dua petak; tiang pagar berada di ujung kiri modul */
export const railLamps = (rail: Mod[]): Mod[] => rail.filter((_, i) => i % 2 === 0).map(({ p, ry = 0, s }) => { const h = (BAY / 2) * (s?.[0] ?? 1); return { p: [p[0] - Math.cos(ry) * h, p[1] + 1.6, p[2] + Math.sin(ry) * h] } })
export const arcade2 = () => along(loop(RING_OUTER), F2_BAY, UPPER_Y)

const stand = (pts: Pt[], y: number): Mod[] => pts.map(([x, z]) => ({ p: [x, y, z] }))
export const groundColumns = () => stand([...arcadeColumns(), ...hallColumns()], 0)
export const upperColumns = () => stand(floor2Columns(), UPPER_Y)
export const hallLanterns = () => stand(hallLamps(), DECOR.lampY)

/** dinding luar: satu modul per petak per lantai; ruas yang lebih pendek dari 1,5 m dibiarkan polos */
export function facade(runs: [Pt, Pt][], poly: Pt[], height: number, tiers: number): Mod[] {
  const h = height / tiers, long = runs.filter(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]) > 1.5)
  return Array.from({ length: tiers }, (_, t) => along(long, FASAD_W, t * h, h / FASAD_H, poly)).flat()
}
export const mainFacade = (runs: [Pt, Pt][]) => facade(runs, MAIN_OUTER, HH.main, 2)
export const extFacade = () => facade(loop(KA_EXT), KA_EXT, HH.ka, 3)
export const minarets = (tall: boolean): Mod[] => MINARETS.filter((m) => m.h > 100 === tall).map((m) => ({ p: [m.x, 0, m.z] }))
