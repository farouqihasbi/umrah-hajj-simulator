// Lokasi sejarah Makkah (Expansion Pack modul 3): Jabal Nur (Gua Hira) dan Jabal Tsur (Gua Tsur).
// Tiap lokasi adalah kawasan kecil tersendiri yang dicapai dengan bus dari depan hotel; satuan meter, +X timur, +Z selatan.
// Bentuk bukit, jalur daki dan gua adalah rancangan interpretatif berskala kecil, BUKAN bentuk gunung yang sebenarnya.
export type Pt = [number, number]

/** halte bus ziarah di pelataran depan hotel Tower Zamzam (zona `makkah`): titik interaksi, titik turun, dan letak bus yang diparkir */
export const MK_STOP = { at: [-153, 300] as Pt, arrive: [-150, 298] as Pt, bus: [-160, 306] as Pt }

/** satu bukit: papan sejarah di kaki, jalur daki lurus ke teras, dan gua di teras */
export const HILL = {
  /** papan sejarah di kaki bukit */
  board: [5, 42] as Pt,
  /** jalur daki: dari kaki (z besar) ke puncak (z kecil); lebar dan tinggi yang didaki */
  foot: [0, 30] as Pt, top: [0, -30] as Pt, width: 5, rise: 12,
  /** teras di puncak (pusat dan ukuran) dan mulut gua di sisi utaranya */
  terrace: { x: 0, z: -39, w: 18, d: 18 },
  cave: [0, -41] as Pt,
} as const
/** panjang jalur di tanah dan sudut tanjakannya (radian) */
export const HILL_RUN = HILL.foot[1] - HILL.top[1]
export const HILL_ANGLE = Math.atan2(HILL.rise, HILL_RUN)
/** tinggi lantai (meter) di titik (x, z): 0 di tanah, naik di jalur daki, `rise` di teras */
export function hillHeight(x: number, z: number): number {
  const t = HILL.terrace
  if (Math.abs(x - t.x) <= t.w / 2 && Math.abs(z - t.z) <= t.d / 2) return HILL.rise
  if (Math.abs(x) <= HILL.width / 2 && z <= HILL.foot[1] && z >= HILL.top[1]) return ((HILL.foot[1] - z) / HILL_RUN) * HILL.rise
  return 0
}
