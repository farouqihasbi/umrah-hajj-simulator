import { hallCells, type Pt } from '../config/haram'
import { MEN_ROWS, PRAYER_SECTORS, SAF_GAP, WOMEN_FROM, sectorAngle, sectorHalf, type PrayerSector } from '../config/haramPrayer'
import type { Placed } from './haramInterior'

/**
 * Karpet ruang salat lantai dasar: lembaran lepas, satu deret per saf, dengan lantai marmer terlihat di antaranya (foto haram-05).
 * Ukuran lembarnya dari sumber (docs/UKURAN.md); LETAKNYA PENATAAN SIMULASI. Gambar motifnya dibuat tools/blender/build_perlengkapan_haram.py.
 * Warna diganti di dua tempat: `WARNA_KARPET` di sini dan di skrip itu (uji haramKarpet.test.ts memeriksa keduanya sama).
 */
export const WARNA_KARPET = 'hijau' as 'merah' | 'hijau'
export const KARPET = { w: 1.2, long: 4, short: 3, h: 0.016, /** celah antarlembar dalam satu saf */ gap: 0.06, /** jarak tepi lembar dari sumbu tiang (alas tiang 0,75) */ col: 0.82,
  /** warna polos untuk tampilan jauh dan karpet lantai atas */ polos: WARNA_KARPET === 'merah' ? '#7d1f2b' : '#1f6a4a' } as const

const COLS = hallCells().map((c) => c.p)
/** jarak titik (cx, cz) ke lembar karpet berpusat (x, z), panjang `len` ke arah garis singgung pada sudut `t` */
export function rectGap(x: number, z: number, t: number, len: number, [cx, cz]: Pt) {
  const dx = cx - x, dz = cz - z, u = Math.abs(-Math.sin(t) * dx - Math.cos(t) * dz), v = Math.abs(Math.cos(t) * dx - Math.sin(t) * dz)
  return Math.hypot(Math.max(0, u - len / 2), Math.max(0, v - KARPET.w / 2))
}
/** saf yang berkarpet: saf pria, lalu saf wanita */
export const carpetRows = (s: PrayerSector) => Array.from({ length: s.rows }, (_, r) => r).filter((r) => r < MEN_ROWS || r >= WOMEN_FROM)
export interface Carpet extends Placed { zone: string; row: number; len: number }
/** lembar 4 m dan 3 m disusun dari satu ujung saf ke ujung lain; di dekat tiang lembarnya digeser atau dipendekkan supaya tidak tertindih alas tiang */
export function layCarpets(sectors: PrayerSector[], cols: Pt[], colGap: number): Carpet[] {
  const out: Carpet[] = []
  for (const s of sectors) for (const row of carpetRows(s)) {
    const r = s.r0 + row * SAF_GAP, a = sectorAngle(s), half = sectorHalf(s) * r + 0.6, near = cols.filter(([x, z]) => Math.abs(Math.hypot(x, z) - r) < 3)
    for (let d = -half; d < half - KARPET.short / 2; ) {
      const fit = [KARPET.long, KARPET.short].find((len) => {
        const t = a + (d + len / 2) / r, x = Math.cos(t) * r, z = -Math.sin(t) * r
        return d + len <= half + 0.9 && near.every((c) => rectGap(x, z, t, len, c) > colGap)
      })
      if (!fit) { d += 0.1; continue }
      const t = a + (d + fit / 2) / r
      out.push({ zone: s.id, row, len: fit, p: [Math.cos(t) * r, 0, -Math.sin(t) * r], ry: t + Math.PI / 2 }); d += fit + KARPET.gap
    }
  }
  return out
}
let cache: Carpet[] | null = null
/** karpet bangunan utama (dihitung sekali) */
export const carpets = (): Carpet[] => (cache ??= layCarpets(PRAYER_SECTORS, COLS, KARPET.col))
/** titik (x, z) berada di atas karpet */
export const onCarpet = (x: number, z: number, pad = 0, list = carpets()) => list.some((c) => rectGap(c.p[0], c.p[2], c.ry! - Math.PI / 2, c.len, [x, z]) <= pad)
