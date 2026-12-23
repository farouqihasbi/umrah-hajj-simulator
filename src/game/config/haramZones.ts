import { MAIN_OUTER, distPoly, inPoly } from './haram'
import { MASAA, toMasaa } from './world'

/**
 * Zona interior Masjidil Haram. Interior (public/assets/buildings/interior_haram.glb) tidak ikut muatan awal: berkasnya baru diunduh
 * saat pemain mendekati bangunan, dan isinya dipasang per zona di sekitar pemain. Berkas ini hanya menghitung zona (data murni).
 * Pembagian ini penataan permainan, bukan pembagian resmi masjid.
 */
export type ZoneId = 'selatan' | 'barat' | 'utara' | 'timur' | 'masaa'
export interface HaramZone { id: ZoneId; name: string; /** juring dari Ka'bah, derajat: 0 = timur, 90 = selatan, 180 = barat, 270 = utara */ from?: number; to?: number }
export const HARAM_ZONES: HaramZone[] = [
  { id: 'selatan', name: 'Ruang salat selatan (Gerbang Raja Abdulaziz)', from: 45, to: 125 },
  { id: 'barat', name: 'Ruang salat barat (Gerbang Raja Fahd dan Gerbang Umrah)', from: 125, to: 215 },
  { id: 'utara', name: 'Ruang salat utara (Gerbang Al-Fath)', from: 215, to: 315 },
  { id: 'timur', name: "Ruang salat timur (jalan ke Mas'a)", from: 315, to: 405 },
  { id: 'masaa', name: "Mas'a (tempat sa'i)" },
]
/** zona dipasang saat pemain sedekat ini (meter), dan baru dilepas setelah sejauh `KEEP` supaya tidak berkedip di batas zona */
export const ZONE_LOAD = 70, ZONE_KEEP = 90
/** interior sama sekali tidak dimuat bila pemain lebih jauh dari ini dari bangunan */
export const ZONE_NEAR = 45

const RAD = Math.PI / 180
const inMasaaBox = (x: number, z: number, pad = 0) => { const [mx, mz] = toMasaa(x, z); return mx > MASAA.x0 - 1 - pad && mx < MASAA.x1 + 1 + pad && mz > MASAA.marwahZ - 11 - pad && mz < MASAA.safaZ + 11 + pad }
/** jarak ke kotak Mas'a (0 di dalamnya) */
function masaaDist(x: number, z: number) {
  const [mx, mz] = toMasaa(x, z)
  return Math.hypot(Math.max(0, MASAA.x0 - 1 - mx, mx - MASAA.x1 - 1), Math.max(0, MASAA.marwahZ - 11 - mz, mz - MASAA.safaZ - 11))
}
/** sudut titik dari Ka'bah, 0..360 */
const angle = (x: number, z: number) => ((Math.atan2(z, x) / RAD) % 360 + 360) % 360
const inWedge = (a: number, from: number, to: number) => ((a - from) % 360 + 360) % 360 < to - from
/** jarak titik ke sinar dari pusat pada sudut `deg` */
function rayDist(x: number, z: number, deg: number) {
  const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD), t = x * c + z * s
  return t <= 0 ? Math.hypot(x, z) : Math.abs(-x * s + z * c)
}

/** zona tempat titik (x, z) berada: Mas'a bila di dalam kotaknya, selain itu juring menurut arahnya dari Ka'bah */
export function zoneOf(x: number, z: number): ZoneId {
  if (inMasaaBox(x, z)) return 'masaa'
  const a = angle(x, z)
  return HARAM_ZONES.find((q) => q.from !== undefined && inWedge(a, q.from, q.to!))!.id
}
/** jarak titik ke zona (0 bila di dalamnya) */
export function zoneDist(id: ZoneId, x: number, z: number): number {
  if (id === 'masaa') return masaaDist(x, z)
  const q = HARAM_ZONES.find((v) => v.id === id)!
  return inWedge(angle(x, z), q.from!, q.to!) ? 0 : Math.min(rayDist(x, z, q.from!), rayDist(x, z, q.to!))
}
/** pemain cukup dekat dengan bangunan utama atau Mas'a sehingga interior perlu ada */
export const nearInterior = (x: number, z: number, pad = ZONE_NEAR) => inPoly(x, z, MAIN_OUTER) || distPoly(x, z, MAIN_OUTER) < pad || masaaDist(x, z) < pad

/**
 * Zona yang harus terpasang untuk pemain di (x, z). `prev` = zona yang sedang terpasang: zona baru masuk pada jarak `ZONE_LOAD`,
 * zona lama bertahan sampai `ZONE_KEEP` (histeresis). Urutannya tetap menurut `HARAM_ZONES`.
 */
export function activeZones(x: number, z: number, prev: readonly ZoneId[] = []): ZoneId[] {
  const far = !nearInterior(x, z, prev.length ? ZONE_NEAR + (ZONE_KEEP - ZONE_LOAD) : ZONE_NEAR)
  if (far) return []
  return HARAM_ZONES.filter((q) => zoneDist(q.id, x, z) < (prev.includes(q.id) ? ZONE_KEEP : ZONE_LOAD)).map((q) => q.id)
}
export const sameZones = (a: readonly ZoneId[], b: readonly ZoneId[]) => a.length === b.length && a.every((v, i) => v === b[i])
