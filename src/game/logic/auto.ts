/** kecepatan jalan dan lari kecil (m/detik); lari kecil sengaja di bawah kecepatan lari bebas */
export const PACE = { walk: 3.2, jog: 4.6 } as const
/** jarak terdekat ke pusat Ka'bah untuk jalan otomatis: di luar Hijir Ismail dan Maqam Ibrahim */
export const AUTO_MIN_R = 19.5

/**
 * Lari kecil otomatis. Hanya untuk laki-laki: tiga putaran pertama tawaf (ramal) dan di antara dua lampu hijau saat sa'i.
 * Perempuan selalu berjalan biasa. Keterangan ini mengikuti yang umum diajarkan dalam manasik dan PERLU DITINJAU pembimbing.
 */
export function ritualPace(o: { phase: string; male: boolean; laps: number; inGreen: boolean; autoJog: boolean }): 'walk' | 'jog' {
  if (!o.autoJog || !o.male) return 'walk'
  if (o.phase === 'tawaf') return o.laps < 3 ? 'jog' : 'walk'
  if (o.phase === 'sai') return o.inGreen ? 'jog' : 'walk'
  return 'walk'
}

/**
 * Kecepatan jalan otomatis saat tawaf: menyinggung lingkaran berlawanan arah jarum jam (Ka'bah di kiri) pada jari-jari
 * tempat pemain berada, dengan koreksi pelan supaya tidak mendekat lebih dari `minR` dan tidak keluar dari `maxR`.
 */
export function autoTawafVelocity(x: number, z: number, speed: number, minR = AUTO_MIN_R, maxR = 60): [number, number] {
  const r = Math.hypot(x, z) || 1, want = Math.min(Math.max(r, minR), maxR), k = Math.max(-speed, Math.min(speed, (want - r) * 0.8))
  // arah singgung berlawanan arah jarum jam dilihat dari atas (sumbu z ke selatan): (z, -x) / r
  let vx = (z / r) * speed + (x / r) * k, vz = (-x / r) * speed + (z / r) * k
  const v = Math.hypot(vx, vz)
  if (v > speed) { vx *= speed / v; vz *= speed / v }
  return [vx, vz]
}
