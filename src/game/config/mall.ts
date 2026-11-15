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
  // Masjidil Haram: lantai dasar ⇄ teras di atas serambi (9,5 m); lihat data/interior.ts
  { zone: 'makkah', level: 0, on: [-87.5, -84.3, 8.4, 11.8], from: [-85.5, 0.05, 10], to: [-85.5, 9.55, -12], seconds: 7 },
  { zone: 'makkah', level: 1, on: [-84.2, -81, -11.8, -8.4], from: [-83, 9.55, -10], to: [-83, 0.05, 12], seconds: 7 },
]
/** tinggi lantai atas tiap zona bertingkat (meter) */
export const floorH = (zone: string) => (zone === 'makkah' ? 9.5 : 6)
export const levelOf = (y: number) => (y > 3 ? 1 : 0)
