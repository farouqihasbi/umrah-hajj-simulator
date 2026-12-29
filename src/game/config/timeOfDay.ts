/**
 * Tujuh waktu (master prompt V2 bagian 12): Subuh, Pagi, Zuhur, Asar, Magrib, Isya, Larut malam.
 * INI SUASANA, BUKAN JADWAL SHALAT. Suara adzan diatur terpisah (logic/adzan.ts), dari perhitungan matahari. Suasana mengikuti jam Arab Saudi yang sebenarnya (logic/suasana.ts; peralihan halusnya di
 * config/langit.ts) kecuali pemain memilih sendiri. Jadwal shalat baru ditambahkan setelah pemilik proyek memberi jadwal yang tervalidasi. Kunci lama (`siang`, `sore`, `malam`) dipertahankan supaya simpanan
 * pemain tetap terbaca; yang tampil ke pemain adalah `label`.
 */
export type TimeOfDay = 'subuh' | 'pagi' | 'siang' | 'sore' | 'magrib' | 'isya' | 'malam'
export const TIMES: TimeOfDay[] = ['subuh', 'pagi', 'siang', 'sore', 'magrib', 'isya', 'malam']

export interface TimeInfo {
  label: string; icon: string
  /** warna langit, warna dan kekuatan cahaya matahari atau bulan, arah datangnya (x, tinggi, z), cahaya lingkungan, warna pantulan tanah */
  bg: string; sun: string; power: number; dir: [number, number, number]; hemi: number; ground: string
  /** langit siang (shader langit dengan matahari); selain itu langit berwarna rata */ sky: boolean
  /** gelap: lampu jalan dan lampu kamar menyala (dipakai dunia Madinah) */ dark: boolean
  /** lampu masjid dan lampu halaman Masjidil Haram menyala terang */ lamps: boolean
  /**
   * kepadatan jamaah relatif (1 = paling ramai). PERKIRAAN SUASANA untuk permainan, bukan data kepadatan:
   * dibuat lebih ramai di sekitar waktu shalat malam dan lebih lengang pada larut malam dan pagi.
   */ crowd: number
  /**
   * bagian jamaah yang berada di zona shalat (shalat sunnah sendiri-sendiri atau duduk). PERKIRAAN SUASANA, bukan jadwal:
   * tidak ada shalat berjamaah di permainan ini; adzan (logic/adzan.ts) hanya suara dan tidak mengubah jamaah.
   */ pray: number
}
export const TIME_INFO: Record<TimeOfDay, TimeInfo> = {
  subuh: { label: 'Subuh', icon: '🌄', bg: '#2a3350', sun: '#b9c4ff', power: 0.6, dir: [80, 30, 30], hemi: 0.5, ground: '#3a3a48', sky: false, dark: true, lamps: true, crowd: 0.8, pray: 0.1 },
  pagi: { label: 'Pagi', icon: '🌅', bg: '#bfdcf3', sun: '#ffe2b8', power: 2.0, dir: [70, 45, 30], hemi: 1.2, ground: '#e0d2b4', sky: true, dark: false, lamps: false, crowd: 0.6, pray: 0.04 },
  siang: { label: 'Zuhur', icon: '☀️', bg: '#9ccbf2', sun: '#fff3dc', power: 2.5, dir: [-40, 90, 35], hemi: 1.5, ground: '#e9dcc0', sky: true, dark: false, lamps: false, crowd: 0.8, pray: 0.1 },
  sore: { label: 'Asar', icon: '🌇', bg: '#f3c9a2', sun: '#ffc48f', power: 1.8, dir: [-80, 34, 30], hemi: 1.0, ground: '#b89c80', sky: false, dark: false, lamps: false, crowd: 0.7, pray: 0.08 },
  magrib: { label: 'Magrib', icon: '🌆', bg: '#c9805a', sun: '#ff9d6b', power: 1.1, dir: [-90, 16, 30], hemi: 0.5, ground: '#6a5648', sky: false, dark: false, lamps: true, crowd: 1, pray: 0.12 },
  isya: { label: 'Isya', icon: '🌃', bg: '#141a38', sun: '#9db4ff', power: 0.5, dir: [-60, 60, 30], hemi: 0.5, ground: '#2c2c3c', sky: false, dark: true, lamps: true, crowd: 1, pray: 0.12 },
  malam: { label: 'Larut malam', icon: '🌙', bg: '#0b1026', sun: '#9db4ff', power: 0.45, dir: [30, 80, 30], hemi: 0.5, ground: '#2a2a3a', sky: false, dark: true, lamps: true, crowd: 0.45, pray: 0.05 },
}
export const timeInfo = (t: TimeOfDay): TimeInfo => TIME_INFO[t] ?? TIME_INFO.siang
/** jumlah jamaah yang digambar pada waktu `t`, dari jumlah dasar menurut kualitas grafis */
export const crowdAt = (base: number, t: TimeOfDay) => (base <= 0 ? 0 : Math.max(1, Math.round(base * timeInfo(t).crowd)))
/** pilihan "Sepi": paling banyak sejumlah malam hari di kualitas Rendah (susunan paling kecil yang masih lengkap: petugas, saf shalat, orang tawaf) */
export const SEPI = 27
export const crowdFor = (base: number, t: TimeOfDay, sepi: boolean) => (sepi ? Math.min(crowdAt(base, t), Math.round(SEPI * Math.min(1, base / 60))) : crowdAt(base, t))

/** suasana dunia Masjidil Haram (mesin utama). Zuhur memakai angka yang sama dengan tampilan sebelum ada pilihan waktu. */
export interface HaramAtmos { bg: string; fog: string; sky: [number, number, number] | null; hemi: [string, string, number]; fill: number; sun: { color: string; power: number; offset: [number, number, number]; shadow: boolean } }
export function haramAtmos(t: TimeOfDay): HaramAtmos {
  const k = timeInfo(t)
  if (t === 'siang') return { bg: k.bg, fog: '#d3e6f6', sky: [-120, 160, 90], hemi: ['#e6f1ff', '#e9dcc0', 1.5], fill: 0.9, sun: { color: k.sun, power: k.power, offset: [-60, 90, 45], shadow: true } }
  return { bg: k.bg, fog: k.bg, sky: k.sky ? [k.dir[0] * 2, k.dir[1] * 2, k.dir[2] * 2] : null, hemi: [k.bg, k.ground, k.hemi], fill: k.power * 0.35, sun: { color: k.sun, power: k.power, offset: k.dir, shadow: k.power >= 1 } }
}
