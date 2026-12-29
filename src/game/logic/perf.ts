// Pengukur kelancaran dan penurunan kualitas otomatis (tanpa rendering).
import type { Quality } from '../state/store'

/** target proyek (CLAUDE.md): minimal 30 FPS di HP kelas menengah */
export const TARGET_FPS = 30
/** saat dibatasi 30 gambar per detik, hasil ukurnya selalu sedikit di bawah 30; baru dianggap lambat di bawah angka ini */
export const CAPPED_SLOW = 27
/** lama satu pengukuran (detik) */
export const WINDOW = 5
/** detik pertama sesudah dunia dimuat tidak diukur: model dan shader masih disiapkan */
export const WARMUP = 8
/** turun satu tingkat setelah sekian pengukuran lambat berturut-turut */
export const SLOW_WINDOWS = 2

export interface Meter { age: number; t: number; frames: number; slow: number; fps: number | null; min: number | null }
export const newMeter = (): Meter => ({ age: 0, t: 0, frames: 0, slow: 0, fps: null, min: null })
/**
 * Satu frame selama `dt` detik. Mengembalikan true bila kualitas perlu diturunkan.
 * Jeda lebih dari satu detik (layar dikunci, pindah aplikasi) membuang pengukuran berjalan, bukan dihitung lambat.
 */
export function tick(m: Meter, dt: number, capped = false): boolean {
  if (dt > 1) { m.t = 0; m.frames = 0; m.slow = 0; return false }
  m.age += dt
  if (m.age < WARMUP) return false
  m.t += dt; m.frames++
  if (m.t < WINDOW) return false
  m.fps = Math.round(m.frames / m.t); m.min = Math.min(m.min ?? Infinity, m.fps)
  m.t = 0; m.frames = 0
  m.slow = m.fps < (capped ? CAPPED_SLOW : TARGET_FPS) ? m.slow + 1 : 0
  if (m.slow < SLOW_WINDOWS) return false
  m.slow = 0
  return true
}
/** kualitas satu tingkat di bawahnya; null = sudah paling rendah. Tidak pernah naik sendiri, supaya tidak naik-turun bolak-balik */
export const lowerQuality = (q: Quality): Quality | null => (q === 'ultra' ? 'high' : q === 'high' ? 'medium' : q === 'medium' ? 'low' : q === 'low' ? 'lite' : null)
/** hasil ukur terakhir untuk layar `?stats=1` dan laporan masalah */
export const perf = newMeter()
