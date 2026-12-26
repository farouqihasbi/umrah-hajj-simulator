import { UPPER_H } from './fahd'
import { MATAF_Y } from './turunMataf'

// Abraj Al-Bait Mall (interior). Tata ruang ini REKONSTRUKSI INTERPRETATIF, bukan denah resmi:
// satu atrium dua lantai, dua toko, food court, eskalator naik dan turun, satu lift kaca.
export const MALL = { hx: 30, hz: 20, floor: 6, top: 12, hole: { x0: -18.5, x1: 10, z0: -6.5, z1: 8 } } as const

export interface Ride {
  zone: string
  /** lantai tempat pemain menginjak eskalator */
  level: number
  /** area pijakan [x0, x1, z0, z1] */
  on: [number, number, number, number]
  from: [number, number, number]
  to: [number, number, number]
  seconds: number
}
/** eskalator: pemain yang menginjak area pijakan dibawa otomatis ke ujung satunya */
export const RIDES: Ride[] = [
  { zone: 'mall', level: 0, on: [-14.9, -10.6, 5, 12], from: [-13, 0.05, 9], to: [-13, 6.05, -7.4], seconds: 4 },
  { zone: 'mall', level: 1, on: [-18.4, -14.4, -10, -5.5], from: [-16, 6.05, -7], to: [-16, 0.05, 9.6], seconds: 4 },
]
/** tinggi lantai atas tiap zona bertingkat (meter) */
export const floorH = (zone: string) => (zone === 'makkah' ? UPPER_H : 6)
/** tinggi sebuah lantai; −1 hanya ada di Masjidil Haram (Mataf) */
export const levelY = (zone: string, level: number) => (level < 0 ? MATAF_Y : level * floorH(zone))
export const levelOf = (y: number) => (y > 3 ? 1 : y < MATAF_Y / 2 ? -1 : 0)
