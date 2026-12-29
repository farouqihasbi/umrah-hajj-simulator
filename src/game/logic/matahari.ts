/**
 * Matahari di Makkah, dihitung di perangkat tanpa internet (rumus ringkas Astronomical Almanac, galat sekitar 1 menit dan 0,1°).
 * Dipakai untuk suasana siang dan malam, dan untuk perkiraan saat adzan (logic/adzan.ts); BUKAN jadwal shalat resmi.
 */
export interface Tempat { lat: number; lon: number }
export const MAKKAH: Tempat = { lat: 21.4225, lon: 39.8262 }, MADINAH: Tempat = { lat: 24.4672, lon: 39.6112 }
const LAT = MAKKAH.lat, R = Math.PI / 180
const sin = (d: number) => Math.sin(d * R), cos = (d: number) => Math.cos(d * R), mod = (a: number, n: number) => ((a % n) + n) % n
/** waktu Arab Saudi selalu UTC+3, tanpa waktu musim panas */
export const jamSaudi = (d: Date) => mod(d.getTime() / 3600000 + 3, 24)
export const teksJam = (d: Date) => { const m = Math.floor(jamSaudi(d) * 60 + 1e-6); return `${String(Math.floor(m / 60)).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}` }

function surya(d: Date, LON = MAKKAH.lon) {
  const n = d.getTime() / 86400000 - 10957.5, g = 357.528 + 0.9856003 * n, l = 280.46 + 0.9856474 * n + 1.915 * sin(g) + 0.02 * sin(2 * g), e = 23.439
  const ra = Math.atan2(cos(e) * sin(l), cos(l)) / R, dek = Math.asin(sin(e) * sin(l)) / R
  /** sudut jam (derajat): 0 = tepat di garis bujur, negatif = pagi */
  return { dek, h: mod((18.697374558 + 24.06570982441908 * n) * 15 + LON - ra + 180, 360) - 180 }
}
/** tinggi matahari (derajat di atas ufuk) dan arah satuannya di sumbu permainan: +x timur, +y atas, +z selatan */
export function matahari(d: Date): { tinggi: number; arah: [number, number, number] } {
  const { dek, h } = surya(d), y = sin(LAT) * sin(dek) + cos(LAT) * cos(dek) * cos(h)
  return { tinggi: Math.asin(y) / R, arah: [-cos(dek) * sin(h), y, -(sin(dek) * cos(LAT) - cos(dek) * cos(h) * sin(LAT))] }
}
export interface WaktuMatahari { fajar: number; terbit: number; zawal: number; asar: number; terbenam: number; isya: number }
/** jam Saudi peristiwa matahari pada hari itu. Fajar 18,5° dan isya 90 menit setelah terbenam (cara Umm al-Qura), asar saat bayangan = panjang benda + bayangan zawal */
export function waktuMatahari(d: Date, { lat: LAT, lon }: Tempat = MAKKAH): WaktuMatahari {
  const { dek, h } = surya(d, lon), zawal = mod(jamSaudi(d) - h / 15, 24)
  const sudut = (t: number) => Math.acos((sin(t) - sin(LAT) * sin(dek)) / (cos(LAT) * cos(dek))) / R / 15
  const asar = Math.atan(1 / (1 + Math.tan(Math.abs(LAT - dek) * R))) / R, terbenam = zawal + sudut(-0.833)
  return { fajar: zawal - sudut(-18.5), terbit: zawal - sudut(-0.833), zawal, asar: zawal + sudut(asar), terbenam, isya: terbenam + 1.5 }
}
