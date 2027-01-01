/** jarak kamera (m) pergantian tingkat detail orang kerumunan: di bawah [0] dekat, di bawah [1] sedang, di bawah [2] jauh, sesudahnya sangat jauh */
export const CROWD_LOD = [6.5, 16, 34] as const
/** pengali jarak menurut pilihan kualitas */
export const CROWD_LOD_FACTOR = { lite: 0.4, low: 0.6, medium: 0.9, high: 0.9 } as const
/** kelonggaran supaya orang yang berjalan tepat di batas tidak berganti model bolak-balik */
const SLACK = 1.12
/** tingkat detail pada jarak `d`; `prev` = tingkat yang sedang dipakai (-1 = belum ada) */
export function crowdLod(d: number, prev: number, factor = 1): 0 | 1 | 2 | 3 {
  for (let l = 0; l < 3; l++) if (d < CROWD_LOD[l] * factor * (prev >= 0 && prev <= l ? SLACK : 1)) return l as 0 | 1 | 2
  return 3
}
/** kawasan Masjidil Haram: orang sejauh ini (m) tingginya tinggal 6 titik di layar 720 baris dan hampir selalu di balik dinding, jadi tidak digambar. Dari udara (kamera foto di atas `sky`) Mataf terbuka, jadi semuanya tetap digambar */
export const CROWD_FAR = { d: 240, sky: 25 } as const
export const crowdSeen = (d: number, camY: number) => d < CROWD_FAR.d || camY > CROWD_FAR.sky
