// Pemeriksaan kemampuan perangkat dan aturan penghematan gambar (tanpa rendering).
import type { Quality } from '../state/store'

export interface DeviceFacts {
  /** grafis 3D peramban (WebGL 2) tersedia */
  webgl2: boolean
  /** layar sentuh atau layar sempit: diperlakukan sebagai HP */
  phone: boolean
  /** RAM (GB) menurut peramban; hanya Chrome dan sejenisnya yang memberi tahu, dan angkanya dibulatkan */
  memory?: number
  /** jumlah inti prosesor menurut peramban */
  cores?: number
}
/** `tidak` = tidak bisa dimainkan; `pas` = bisa, dengan tampilan paling sederhana; `cukup` = tampilan biasa */
export type DeviceTier = 'tidak' | 'pas' | 'cukup'

/** HP dengan RAM terbaca 2 GB ke bawah atau empat inti ke bawah dianggap pas-pasan (perkiraan, belum diuji di banyak HP) */
export function deviceTier(f: DeviceFacts): DeviceTier {
  if (!f.webgl2) return 'tidak'
  if (f.phone && ((f.memory !== undefined && f.memory <= 2) || (f.cores !== undefined && f.cores <= 4))) return 'pas'
  return 'cukup'
}
/** kualitas awal sebelum pemain memilih sendiri */
export const startQuality = (f: DeviceFacts): Quality => (!f.phone ? 'medium' : deviceTier(f) === 'pas' ? 'lite' : 'low')

/** kualitas yang dipakai HP: tanpa bayangan, tanpa cahaya lingkungan */
export const isThrifty = (q: Quality) => q === 'low' || q === 'lite'

/** gambar permukaan dan papan nama: di HP dipakai setengah ukuran, kecuali yang memang sudah kecil */
export const TEX_MIN = 128
export const texScale = (q: Quality, w: number, h: number) => (isThrifty(q) && Math.max(w, h) > TEX_MIN * 2 && Math.min(w, h) >= TEX_MIN ? 0.5 : 1)

/** benda yang tampak lebih kecil dari ini (jari-jari dibagi jarak) tidak digambar */
export const SMALL: Record<Quality, number> = { lite: 0.012, low: 0.006, medium: 0.002, high: 0.0015, ultra: 0.001 }
/** `was` = sedang digambar: batasnya sedikit dilonggarkan supaya benda tidak berkedip saat pemain berdiri di batas */
export const tooSmall = (r: number, d: number, q: Quality, was: boolean) => r < d * SMALL[q] * (was ? 0.85 : 1)

/** batas 30 gambar per detik */
export const CAP_FPS = 30
/** toleransi (ms) supaya layar 60, 90, 120 dan 144 Hz jatuh tepat di sekitar 30, bukan 20 atau 24 */
const SLACK = 5
export const frameDue = (now: number, last: number) => now - last >= 1000 / CAP_FPS - SLACK
