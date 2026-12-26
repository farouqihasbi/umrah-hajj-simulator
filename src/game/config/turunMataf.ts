import type { Pt } from './haram'

/**
 * Jalan turun dari lantai dasar (0) ke lantai Mataf (tingkat −1). Data murni; geometri lorongnya di config/lantaiMataf.ts.
 *  - Sumber tingkatnya: Makkah Newspaper 62399 dan Al-Watan 159795 (rencana perluasan Mataf): lantai serambi diturunkan sama tinggi dengan pelataran dan
 *    tersambung ke basemen, jadi jamaah masuk dan keluar Mataf tanpa memotong orang di lantai dasar.
 *  - LETAK, ARAH DAN PANJANGNYA DARI PETA (OpenStreetMap, docs/peta/lift-tangga-osm.json, benda bertingkat "-1;0" dan "0;-1"): lima tangga tepat di sumbu lorong
 *    lima gerbang, 6 sampai 20 m dari tepi Mataf, dan lingkar luar yang semua kakinya 13 m di luar garis serambi. Hampir semua sepanjang ±14,3 m.
 *  - MATAF_DROP PERKIRAAN: belum ada sumber yang menyebut beda tingginya dalam meter. 4,9 m = tinggi basemen sayap Raja Fahd 4,30 m (docs/UKURAN.md) ditambah
 *    pelat 0,6 m; dengan panjang tangga di peta kemiringannya 19°, wajar untuk tangga umum.
 *  - PERKIRAAN lain: lebar tangga, kemiringan eskalator 30° (di tengah garis peta), dan arah jalan eskalator (peta tidak menyebutnya; dibuat berselang-seling).
 *  - PENEMPATAN SIMULASI: kelompok `timur`. Peta tidak menggambar apa pun antara Mataf dan Mas'a di tingkat −1.
 */
export const MATAF_DROP = 4.9
/** tinggi lantai Mataf dan lorong di sekelilingnya */
export const MATAF_Y = -MATAF_DROP

export interface Turun { id: `turun_${string}`; name: string; /** way OpenStreetMap; 0 = penempatan simulasi */ osm: number; foot: Pt; top: Pt; width: number; /** eskalator: arah jalannya (kosong = tangga) */ arah?: 'naik' | 'turun' }
/** lebar tangga di lorong gerbang, tangga lingkar luar (= modul anak tangga), dan lajur eskalator beserta tepinya */
const W = { lorong: 5, luar: 3.2, esk: 2.1 } as const
const t = (id: string, name: string, osm: number, foot: Pt, top: Pt, width: number = W.luar): Turun => ({ id: `turun_${id}`, name, osm, foot, top, width })
/** eskalator 30° di tengah garis peta; sisanya lantai datar di kedua ujung */
function e(id: string, name: string, osm: number, a: Pt, b: Pt, arah: 'naik' | 'turun'): Turun {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = (L - MATAF_DROP / Math.tan(Math.PI / 6)) / 2 / L, at = (u: number): Pt => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
  return { id: `turun_${id}`, name, osm, foot: at(k), top: at(1 - k), width: W.esk, arah }
}
/** lima tangga di lorong gerbang: orang dari gerbang berjalan lurus, turun, dan tiba di Mataf */
export const LORONG_TURUN = ['umrah', 'quds', 'fath', 'fahd', 'abdulaziz'] as const
export const TURUN: Turun[] = [
  t('umrah', 'Tangga Mataf lorong Gerbang Umrah', 948830356, [-83, -19.2], [-96.7, -22.3], W.lorong),
  t('quds', 'Tangga Mataf lorong Gerbang Al-Quds', 948830355, [-44.2, -67], [-52, -78.5], W.lorong),
  t('fath', 'Tangga Mataf lorong Gerbang Al-Fath', 948830354, [14.2, -83], [17.1, -97.3], W.lorong),
  t('fahd', 'Tangga Mataf lorong Gerbang Raja Fahd', 948830357, [-66, 39], [-77.5, 46.5], W.lorong),
  t('abdulaziz', 'Tangga Mataf lorong Gerbang Raja Abdulaziz', 949057311, [-19.1, 76.8], [-22.2, 90.7], W.lorong),
  // lingkar luar, searah jarum jam dari barat daya
  t('bd_a', 'Tangga lingkar barat daya', 948830344, [-73.8, 75.5], [-85.7, 83.5]), e('bd_e', 'Eskalator lingkar barat daya', 948830345, [-71.6, 78.7], [-83.5, 86.6], 'naik'), t('bd_b', 'Tangga lingkar barat daya', 948830346, [-69.5, 81.7], [-81.4, 89.6]),
  t('b_a', 'Tangga lingkar barat', 948830353, [-102.7, 30.8], [-114.6, 38.8]), e('b_e', 'Eskalator lingkar barat', 948830351, [-104.8, 27.8], [-116.7, 35.7], 'turun'), t('b_b', 'Tangga lingkar barat', 948830352, [-107, 24.7], [-118.9, 32.7]),
  t('b_c', 'Tangga lingkar barat (tengah)', 949057263, [-112.6, -8.5], [-126, -11]),
  e('bl_e', 'Eskalator lingkar barat laut', 949057258, [-105.8, -40.3], [-119.8, -43.2], 'naik'), t('bl_a', 'Tangga lingkar barat laut', 949057259, [-105, -43.9], [-119.1, -46.7]),
  t('ub_a', 'Tangga lingkar utara barat', 949057266, [-87.5, -70.1], [-95.5, -81.9]), e('ub_e', 'Eskalator lingkar utara barat', 949057272, [-84.5, -72.2], [-92.5, -84], 'turun'), t('ub_b', 'Tangga lingkar utara barat', 949057271, [-81.3, -74.4], [-89.4, -86.2]),
  t('u_a', 'Tangga lingkar utara', 949057275, [-36.4, -103.2], [-44.4, -115]), e('u_e', 'Eskalator lingkar utara', 949057276, [-33.4, -105.3], [-41.4, -117.1], 'naik'), t('u_b', 'Tangga lingkar utara', 949057277, [-30.2, -107.5], [-38.3, -119.3]),
  t('ut_a', 'Tangga lingkar utara timur', 949057290, [0.5, -113.5], [3.5, -127.5]), e('ut_e', 'Eskalator lingkar utara timur', 949057289, [4.1, -112.8], [7.1, -126.8], 'turun'),
  t('tl_a', 'Tangga lingkar timur laut', 949057287, [36.2, -106.5], [39.2, -119.7]),
  t('tg_a', 'Tangga lingkar tenggara', 949057297, [38.8, 93], [46.6, 105]), e('tg_e', 'Eskalator lingkar tenggara', 949057298, [42, 90.9], [49.8, 102.9], 'naik'), t('tg_b', 'Tangga lingkar tenggara', 949057299, [45.1, 88.8], [52.8, 100.8]),
  t('s_a', 'Tangga lingkar selatan', 949057307, [-6, 107.2], [-8.8, 121.1]), e('s_e', 'Eskalator lingkar selatan', 949057306, [-9.6, 106.4], [-12.5, 120.5], 'turun'),
  t('s_b', 'Tangga lingkar selatan barat', 949057309, [-41.7, 100.3], [-44.6, 113.6]),
  // jalan ke Mas'a: penempatan simulasi di lorong timur
  t('timur', "Tangga Mas'a di lorong timur", 0, [70, 0], [84.3, 0], W.lorong), e('timur_n', "Eskalator Mas'a", 0, [70, 4.6], [84.3, 4.6], 'naik'), e('timur_t', "Eskalator Mas'a", 0, [70, -4.6], [84.3, -4.6], 'turun'),
]
export const turun = (id: string) => TURUN.find((q) => q.id === `turun_${id}`)!
/** lift sisi timur (PENEMPATAN SIMULASI): titik tengah poros dan titik tunggunya, supaya kursi roda sampai ke Mas'a tanpa memutar */
export const LIFT_TIMUR = { at: [75, 13] as Pt, door: [0, -1] as Pt, stand: [75, 10.2] as Pt } as const
