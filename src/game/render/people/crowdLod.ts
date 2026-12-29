/** jarak kamera (m) pergantian tingkat detail orang kerumunan: di bawah [0] tingkat dekat, di bawah [1] sedang, sesudahnya jauh */
export const CROWD_LOD = [9, 30] as const
/** pengali jarak menurut pilihan kualitas */
export const CROWD_LOD_FACTOR = { lite: 0.4, low: 0.6, medium: 1, high: 1.4, ultra: 1.8 } as const
/** kelonggaran supaya orang yang berjalan tepat di batas tidak berganti model bolak-balik */
const SLACK = 1.12
/** tingkat detail pada jarak `d`; `prev` = tingkat yang sedang dipakai (-1 = belum ada) */
export function crowdLod(d: number, prev: number, factor = 1): 0 | 1 | 2 {
  const a = CROWD_LOD[0] * factor * (prev === 0 ? SLACK : 1), b = CROWD_LOD[1] * factor * (prev >= 0 && prev < 2 ? SLACK : 1)
  return d < a ? 0 : d < b ? 1 : 2
}
/** kawasan Masjidil Haram: orang sejauh ini (m) tingginya tinggal 6 titik di layar 720 baris dan hampir selalu di balik dinding, jadi tidak digambar. Dari udara (kamera foto di atas `sky`) Mataf terbuka, jadi semuanya tetap digambar */
export const CROWD_FAR = { d: 240, sky: 25 } as const
export const crowdSeen = (d: number, camY: number) => d < CROWD_FAR.d || camY > CROWD_FAR.sky
