import type { Pt } from '../config/airport'
// Penumpang bandara yang berjalan: berjalan ke ujung jalurnya, berdiri di sana, lalu kembali ke awal hanya saat tidak terlihat pemain.

export interface JejakJalur { titik: Pt[]; /** jarak kumulatif tiap titik */ at: number[]; panjang: number }
export function jejak(titik: Pt[]): JejakJalur {
  const at = [0]
  for (let i = 1; i < titik.length; i++) at.push(at[i - 1] + Math.hypot(titik[i][0] - titik[i - 1][0], titik[i][1] - titik[i - 1][1]))
  return { titik, at, panjang: at[at.length - 1] }
}
/** letak dan arah hadap (0 = +z) pada jarak `s` dari awal jalur */
export function diJejak({ titik, at, panjang }: JejakJalur, s: number, out: { x: number; z: number; ry: number }) {
  const d = Math.max(0, Math.min(panjang, s))
  let i = 1
  while (i < at.length - 1 && at[i] < d) i++
  const [ax, az] = titik[i - 1], [bx, bz] = titik[i], t = (d - at[i - 1]) / (at[i] - at[i - 1])
  out.x = ax + (bx - ax) * t; out.z = az + (bz - az) * t; out.ry = Math.atan2(bx - ax, bz - az)
  return out
}
/** orang sejauh ini (m) sudah sangat kecil di layar */
export const JAUH = 34
/** titik (x, z) tidak terlihat dari kamera di (cx, cz) yang menghadap (hx, hz): jauh, atau di luar sudut pandang */
export function takTerlihat(x: number, z: number, cx: number, cz: number, hx: number, hz: number) {
  const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz), h = Math.hypot(hx, hz)
  if (d > JAUH) return true
  // kamera yang hampir tegak lurus ke bawah melihat ke segala arah
  return d > 2.5 && h > 0.35 && (dx * hx + dz * hz) / (d * h) < 0.2
}
/** arah hadap yang berputar halus menuju `ke` lewat sisi terdekat */
export function putar(dari: number, ke: number, k: number) {
  const d = Math.atan2(Math.sin(ke - dari), Math.cos(ke - dari))
  return dari + d * Math.min(1, k)
}
