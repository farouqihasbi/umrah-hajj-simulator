import { jamSaudi, matahari, waktuMatahari } from '../logic/matahari'
import { type HaramAtmos, TIME_INFO, type TimeInfo, type TimeOfDay, haramAtmos } from './timeOfDay'

/** campuran dua suasana: angka dan warna '#rrggbb' bergeser sedikit demi sedikit, yang lain berganti di tengah jalan */
export function campur<T>(a: T, b: T, f: number): T {
  if (typeof a === 'number' && typeof b === 'number') return (a + (b - a) * f) as T
  if (typeof a === 'string' && typeof b === 'string' && a[0] === '#' && b[0] === '#') return `#${[1, 3, 5].map((i) => Math.round(campur(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), f)).toString(16).padStart(2, '0')).join('')}` as T
  if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => campur(v, b[i], f)) as T
  if (a && b && typeof a === 'object' && typeof b === 'object') return Object.fromEntries(Object.keys(a).map((k) => [k, campur(a[k as keyof T], b[k as keyof T], f)])) as T
  return f < 0.5 ? a : b
}
/** dua suasana yang mengapit saat `d` dan letaknya di antara keduanya; tiap suasana penuh pada satu jam yang ikut bergeser menurut matahari */
export function antara(d: Date): [TimeOfDay, TimeOfDay, number] {
  const w = waktuMatahari(d), j = jamSaudi(d)
  const penuh: [number, TimeOfDay][] = [[-2, 'malam'], [w.fajar - 0.2, 'malam'], [w.terbit - 0.5, 'subuh'], [w.terbit + 0.8, 'pagi'], [w.zawal - 2, 'siang'], [w.asar, 'siang'], [w.terbenam - 0.6, 'sore'], [w.terbenam, 'magrib'], [w.terbenam + 1, 'isya'], [21.5, 'isya'], [22.5, 'malam'], [26, 'malam']]
  const i = penuh.findIndex(([m]) => m > j), [m0, a] = penuh[i - 1], [m1, b] = penuh[i]
  return [a, b, (j - m0) / (m1 - m0)]
}
/** di atas tinggi ini cahaya datang dari letak matahari yang sebenarnya; di bawahnya sisa cahaya langit atau bulan */
const RENDAH = 0
/** langit dan cahaya Masjidil Haram pada saat `d` */
export function langitHaram(d: Date): HaramAtmos {
  const [a, b, f] = antara(d), A = haramAtmos(a), B = haramAtmos(b), s = matahari(d), k = campur({ ...A, sky: null }, { ...B, sky: null }, f) as HaramAtmos
  if (s.tinggi < RENDAH) return { ...k, sun: { ...k.sun, shadow: false } }
  return { ...k, sky: s.arah.map((v) => v * 200) as [number, number, number], sun: { ...k.sun, offset: arah(s.arah), shadow: true } }
}
/** sama, untuk dunia Madinah dan hotel; letak matahari Makkah dipakai juga di sana (selisihnya kurang dari 4°) */
export function langitMadinah(d: Date): TimeInfo {
  const [a, b, f] = antara(d), s = matahari(d), k = campur(TIME_INFO[a], TIME_INFO[b], f)
  return { ...k, sky: s.tinggi >= RENDAH, dir: s.tinggi < RENDAH ? k.dir : arah(s.arah) }
}
/** arah cahaya sejauh 100 m; tingginya tidak kurang dari 9 m supaya bayangan tidak memanjang keluar dari peta bayangan */
const arah = ([x, y, z]: [number, number, number]): [number, number, number] => [x * 100, Math.max(9, y * 100), z * 100]
